import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { getApiUsageOverview } from '@/service/api/usageApi';
import type { ApiUsageOverviewResponse } from '@/service/api/usageApi';
import { ApiUsageTab } from './ApiUsageTab';

vi.mock('@/service/api/usageApi', () => ({ getApiUsageOverview: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

it('applies the product immediately and requests a custom window only after Apply', async () => {
  const response: ApiUsageOverviewResponse = {
    Status: 'Success',
    Product_Id: null,
    Duration: '1h',
    Total_API_Requests: null,
    Successful_API_Requests: null,
    Failed_API_Requests: null,
    Other_API_Requests: null,
    Success_Rate: null,
    Failure_Rate: null,
    Error_Rate: null,
    Average_Response_Time_ms: null,
    P95_Response_Time_ms: null,
    Top_API_Routes: [],
    Product_Breakdown: [],
  };
  const getUsage = vi.mocked(getApiUsageOverview);
  getUsage
    .mockResolvedValueOnce(response)
    .mockResolvedValueOnce({ ...response, Product_Id: 'Education' })
    .mockResolvedValueOnce({
      ...response,
      Product_Id: 'Education',
      Duration: '2026-12-02 to 2026-12-03',
      Total_API_Requests: 4,
      Successful_API_Requests: 2,
      Failed_API_Requests: 1,
      Other_API_Requests: 1,
    });

  render(
    <ApiUsageTab
      products={[{ Product_Id: 'Education', Product_Name: 'Education' }]}
      onRegisterExport={vi.fn()}
      refreshSignal={0}
    />
  );
  await screen.findByText('Requests (1h):');

  fireEvent.change(screen.getByRole('combobox', { name: 'Product' }), {
    target: { value: 'Education' },
  });
  await waitFor(() => expect(getUsage).toHaveBeenLastCalledWith(
    expect.objectContaining({ Product_Id: 'Education', duration: '1h' }),
    { force: false },
  ));

  fireEvent.change(screen.getByRole('combobox', { name: 'API Metrics Duration' }), {
    target: { value: 'custom' },
  });
  fireEvent.change(screen.getByLabelText('To Date'), { target: { value: '2026-12-03' } });
  fireEvent.change(screen.getByLabelText('From Date'), { target: { value: '2026-12-02' } });
  expect(getUsage).toHaveBeenCalledTimes(2);

  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  expect(await screen.findByText('Requests (2026-12-02 to 2026-12-03):')).toBeTruthy();
  expect(screen.getByText('(2 ok / 1 fail / 1 other)')).toBeTruthy();
  expect(getUsage).toHaveBeenLastCalledWith(
    {
      Product_Id: 'Education',
      duration: 'custom',
      start_date: '2026-12-02',
      end_date: '2026-12-03',
    },
    { force: false },
  );
});
