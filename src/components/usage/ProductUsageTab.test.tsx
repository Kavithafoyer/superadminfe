import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { getProductUsageOverview } from '@/service/api/usageApi';
import type { ProductUsageDetailItem, ProductUsageOverviewResponse } from '@/service/api/usageApi';
import { ProductUsageTab } from './ProductUsageTab';

vi.mock('@/service/api/usageApi', () => ({ getProductUsageOverview: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

function response(count: number, duration: string): ProductUsageOverviewResponse {
  const products = Array.from({ length: count }, (_, index): ProductUsageDetailItem => ({
    Product_Id: `P${index + 1}`,
    Product_Name: `Product ${index + 1}`,
    Product_Status: 'Active',
    Total_Tenants: 1,
    Active_Tenants: 1,
    Inactive_Tenants: 0,
    Suspended_Tenants: 0,
    Active_Subscriptions: 0,
    Trial_Subscriptions: 0,
    Expired_Subscriptions: 0,
    Cancelled_Subscriptions: 0,
    Total_Allocated_Users: 5,
    Total_Allocated_Storage: 10,
    Missing_Subscriptions: 1,
    Active_Users: null,
    Storage_Used: null,
    Total_API_Requests: index === 0 ? 0 : null,
    Successful_API_Requests: null,
    Failed_API_Requests: null,
    Success_Rate: null,
    Failure_Rate: null,
    Error_Rate: null,
    Average_Response_Time_ms: null,
    P95_Response_Time_ms: null,
    Monitoring_Status: index === 0 ? 'Available' : 'Unavailable',
    Tenant_Distribution_Percentage: 100 / count,
  }));

  return {
    Status: 'Success',
    Duration: duration,
    Total_Products: count,
    Active_Products: count,
    Inactive_Products: 0,
    Total_Tenants: count,
    Active_Tenants: count,
    Total_Allocated_Users: count * 5,
    Total_Allocated_Storage: count * 10,
    Missing_Subscriptions: count,
    Product_Details: products,
  };
}

it('paginates by ten, applies preset durations immediately, and submits search', async () => {
  const getUsage = vi.mocked(getProductUsageOverview);
  getUsage
    .mockResolvedValueOnce(response(11, '24h'))
    .mockResolvedValueOnce(response(11, '7d'))
    .mockResolvedValueOnce(response(1, '7d'));
  render(<ProductUsageTab products={[]} onRegisterExport={vi.fn()} refreshSignal={0} />);

  const page = await screen.findByText('Showing 1-10 of 11 products');
  expect(screen.getAllByRole('row')).toHaveLength(11);
  expect(screen.queryByText('Product 11')).toBeNull();
  expect(screen.getByText('0')).toBeTruthy();
  expect(screen.getAllByText('Unavailable')).toHaveLength(9);

  const controls = page.parentElement!.querySelectorAll('button');
  fireEvent.click(controls[1]);
  expect(screen.getByText('Showing 11-11 of 11 products')).toBeTruthy();
  expect(screen.getAllByRole('row')).toHaveLength(2);
  expect(screen.getByRole('cell', { name: /Product 11/ })).toBeTruthy();

  fireEvent.change(screen.getByRole('combobox', { name: 'API Metrics Duration' }), {
    target: { value: '7d' },
  });
  expect(await screen.findByRole('columnheader', { name: 'API Requests (7d)' })).toBeTruthy();
  fireEvent.change(screen.getByPlaceholderText('Product name or code...'), {
    target: { value: 'P1' },
  });
  expect(getUsage).toHaveBeenCalledTimes(2);

  fireEvent.click(screen.getByRole('button', { name: 'Apply Filters' }));
  await waitFor(() => expect(getUsage).toHaveBeenLastCalledWith(
    expect.objectContaining({ duration: '7d', search: 'P1' }),
    { force: false },
  ));
  expect(await screen.findByText('Showing 1-1 of 1 products')).toBeTruthy();
  expect(screen.getByRole('columnheader', { name: 'API Requests (7d)' })).toBeTruthy();
});

it.each([
  ['Unavailable', 'API monitoring is unavailable.'],
  ['No_Data', 'No API metrics were collected for these products in this period.'],
] as const)('explains missing metrics when telemetry is %s', async (telemetryStatus, message) => {
  const payload = response(1, '24h');
  payload.Telemetry_Status = telemetryStatus;
  payload.Product_Details[0].Total_API_Requests = null;
  payload.Product_Details[0].Monitoring_Status = telemetryStatus;
  vi.mocked(getProductUsageOverview).mockResolvedValueOnce(payload);

  render(<ProductUsageTab products={[]} onRegisterExport={vi.fn()} refreshSignal={0} />);

  expect((await screen.findByRole('status')).textContent).toContain(message);
  expect(screen.getAllByText('N/A')).toHaveLength(3);
  expect(screen.getByText('5 seats')).toBeTruthy();
});
