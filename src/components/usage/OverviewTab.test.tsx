import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { getApiUsageOverview, getTenantUsageOverview, getUsageTrend } from '@/service/api/usageApi';
import type { TenantUsageDetailItem } from '@/service/api/usageApi';
import { OverviewTab } from './OverviewTab';
import { exportRowsToCsv } from './usageUtils';

vi.mock('@/service/api/usageApi', () => ({
  getApiUsageOverview: vi.fn(),
  getTenantUsageOverview: vi.fn(),
  getUsageTrend: vi.fn(),
  invalidateUsageCache: vi.fn(),
}));

vi.mock('./usageUtils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./usageUtils')>()),
  exportRowsToCsv: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const tenant: TenantUsageDetailItem = {
  id: 1,
  Tenant_Id: 'T1',
  Tenant_Name: 'Education tenant',
  Domain_Name: 'education-test',
  Customer_Id: null,
  Product_Id: 'Education',
  Product_Name: 'Education CRM',
  Subscription_Id: null,
  Subscription_Status: null,
  Plan_Id: null,
  Plan_Name: null,
  Base_Users: null,
  Additional_Users: null,
  Allocated_Users: null,
  Base_Storage: null,
  Additional_Storage: null,
  Allocated_Storage: null,
  Active_Users: null,
  Storage_Used: null,
  Total_API_Requests: null,
  Failed_API_Requests: null,
  Error_Rate: null,
  Average_Response_Time_ms: null,
  Monitoring_Status: 'Unavailable',
  Tenant_Status: 'active',
};

it('scopes Overview filters correctly and clears the export when no tenants match', async () => {
  vi.mocked(getTenantUsageOverview).mockImplementation(async (filters) => {
    const matches = filters?.search ? [] : [tenant];
    return {
      Status: 'Success',
      Total_Tenants: matches.length,
      Active_Tenants: matches.length,
      Inactive_Tenants: 0,
      Suspended_Tenants: 0,
      Filtered_Count: matches.length,
      Tenant_Details: matches,
    };
  });
  vi.mocked(getApiUsageOverview).mockImplementation(async (filters) => ({
    Status: 'Success',
    Duration: '24h',
    Product_Id: filters?.Product_Id ?? null,
    Total_API_Requests: null,
    Successful_API_Requests: null,
    Failed_API_Requests: null,
    Success_Rate: null,
    Failure_Rate: null,
    Error_Rate: null,
    Average_Response_Time_ms: null,
    P95_Response_Time_ms: null,
    Top_API_Routes: [],
    Product_Breakdown: [],
  }));
  vi.mocked(getUsageTrend).mockImplementation(async (filters) => ({
    Status: 'Success',
    Product_Id: filters.Product_Id ?? null,
    Start_Date: '2026-11-04',
    End_Date: '2026-12-03',
    Points: [],
  }));

  let exporter: (() => void) | null = null;
  const register = vi.fn((callback: (() => void) | null) => { exporter = callback; });
  render(
    <OverviewTab
      overview={null}
      overviewLoading={false}
      overviewError={null}
      onRetryOverview={vi.fn()}
      products={[{ Product_Id: 'Education', Product_Name: 'Education CRM' }]}
      onNavigateTab={vi.fn()}
      onRegisterExport={register}
      refreshSignal={0}
    />
  );

  expect(await screen.findByText('No subscription')).toBeTruthy();
  expect(exporter).toBeTypeOf('function');
  (exporter as (() => void) | null)?.();
  expect(exportRowsToCsv).toHaveBeenCalledWith(
    expect.stringContaining('overview-tenants'),
    expect.arrayContaining(['Allocated Users', 'Allocated Storage (GB)']),
    [expect.arrayContaining(['T1', 'N/A'])],
  );

  fireEvent.change(screen.getByRole('combobox', { name: 'Overview product' }), {
    target: { value: 'Education' },
  });
  await waitFor(() => expect(getUsageTrend).toHaveBeenLastCalledWith({ Product_Id: 'Education', duration: '30d' }));
  expect(getApiUsageOverview).toHaveBeenLastCalledWith({ Product_Id: 'Education', duration: '24h' }, { force: false });

  fireEvent.change(screen.getByRole('combobox', { name: 'Overview tenant status' }), {
    target: { value: 'active' },
  });
  fireEvent.change(screen.getByPlaceholderText('Tenant name or domain...'), {
    target: { value: 'does-not-match' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Apply Search' }));

  expect(await screen.findByText('No tenants match your filters')).toBeTruthy();
  expect(getTenantUsageOverview).toHaveBeenLastCalledWith(
    { Product_Id: 'Education', status: 'active', search: 'does-not-match' },
    { force: false },
  );
  expect(getApiUsageOverview).toHaveBeenLastCalledWith({ Product_Id: 'Education', duration: '24h' }, { force: false });
  expect(exporter).toBeNull();
});
