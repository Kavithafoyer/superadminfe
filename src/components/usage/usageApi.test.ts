import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  filterProductMaster,
  getApiUsageOverview,
  getProductMasterDropdownList,
  getProductUsageOverview,
  getResourceUsageOverview,
  getTenantUsageOverview,
  getUsageOverview,
  getUsageTrend,
  getUserActivityOverview,
  invalidateUsageCache,
} from '../../service/api/usageApi';
import {
  formatCompactNumber,
  formatMonitoringLabel,
  formatMs,
  formatPercent,
  formatStorageGb,
  getMonitoringBadgeClass,
} from './usageUtils';

const mockFetchFromApi = vi.fn().mockResolvedValue({ Status: 'Success' });

vi.mock('../../service/apiClient', () => ({
  fetchFromApi: (...args: unknown[]) => mockFetchFromApi(...args),
}));

describe('usageApi endpoints, query serialization, and deduplication', () => {
  beforeEach(() => {
    invalidateUsageCache();
    mockFetchFromApi.mockClear();
  });

  it('calls UsageOverview and ResourceUsageOverview without query params', async () => {
    await getUsageOverview();
    await getResourceUsageOverview();
    expect(mockFetchFromApi).toHaveBeenNthCalledWith(1, 'superadmin/UsageOverview/');
    expect(mockFetchFromApi).toHaveBeenNthCalledWith(2, 'superadmin/ResourceUsageOverview/');
  });

  it('sends the trend product and only the dates for a custom window', async () => {
    await getUsageTrend({ duration: '7d', Product_Id: 'all' });
    await getUsageTrend({
      Product_Id: 'Education',
      duration: 'custom',
      start_date: '2026-12-01',
      end_date: '2026-12-03',
    });
    expect(mockFetchFromApi).toHaveBeenNthCalledWith(1, 'superadmin/UsageTrend/?duration=7d');
    expect(mockFetchFromApi).toHaveBeenNthCalledWith(
      2,
      'superadmin/UsageTrend/?Product_Id=Education&start_date=2026-12-01&end_date=2026-12-03'
    );
  });

  it('serializes ProductUsageOverview, TenantUsageOverview, UserActivityOverview, and APIUsageOverview filters cleanly', async () => {
    await getProductUsageOverview({ Product_Id: 'Education', duration: '7d', search: 'crm' });
    await getProductUsageOverview({
      duration: 'custom',
      start_date: '2026-12-01',
      end_date: '2026-12-03',
    });
    await getTenantUsageOverview({ Product_Id: 'all', status: 'active', search: 'demo' });
    await getUserActivityOverview({ Product_Id: 'IT', Instance_Id: 42, duration: '90d' });
    await getApiUsageOverview({ Product_Id: 'HRM', duration: '24h' });

    expect(mockFetchFromApi).toHaveBeenNthCalledWith(
      1,
      'superadmin/ProductUsageOverview/?Product_Id=Education&search=crm&duration=7d'
    );
    expect(mockFetchFromApi).toHaveBeenNthCalledWith(
      2,
      'superadmin/ProductUsageOverview/?duration=custom&start_date=2026-12-01&end_date=2026-12-03'
    );
    expect(mockFetchFromApi).toHaveBeenNthCalledWith(
      3,
      'superadmin/TenantUsageOverview/?status=active&search=demo'
    );
    expect(mockFetchFromApi).toHaveBeenNthCalledWith(
      4,
      'superadmin/UserActivityOverview/?Product_Id=IT&Instance_Id=42&duration=90d'
    );
    expect(mockFetchFromApi).toHaveBeenNthCalledWith(
      5,
      'superadmin/APIUsageOverview/?duration=24h&Product_Id=HRM'
    );
  });

  it('deduplicates concurrent calls and allows force refresh bypass', async () => {
    await Promise.all([getUsageOverview(), getUsageOverview()]);
    expect(mockFetchFromApi).toHaveBeenCalledTimes(1);

    await getUsageOverview({ force: true });
    expect(mockFetchFromApi).toHaveBeenCalledTimes(2);
  });

  it('preserves a literal all search while omitting the all-products filter', async () => {
    await getProductUsageOverview({ Product_Id: 'all', search: 'all' });
    expect(mockFetchFromApi).toHaveBeenCalledWith(
      'superadmin/ProductUsageOverview/?search=all'
    );
  });

  it('keeps refreshed data when an invalidated request finishes later', async () => {
    let finishOldRequest!: (response: { Status: string; Total_Tenants: number }) => void;
    mockFetchFromApi.mockReturnValueOnce(
      new Promise((resolve) => { finishOldRequest = resolve; })
    );
    const oldRequest = getUsageOverview();
    invalidateUsageCache();

    mockFetchFromApi.mockResolvedValueOnce({ Status: 'Success', Total_Tenants: 18 });
    const refreshed = await getUsageOverview();
    finishOldRequest({ Status: 'Success', Total_Tenants: 12 });
    await oldRequest;

    expect(refreshed.Total_Tenants).toBe(18);
    expect((await getUsageOverview()).Total_Tenants).toBe(18);
    expect(mockFetchFromApi).toHaveBeenCalledTimes(2);
  });

  it('normalizes ProductMasterdropdownlist options and filters inactive/deleted entries', async () => {
    mockFetchFromApi.mockResolvedValueOnce([
      { id: 13, Product_Code: 'boltMM', Product_Name: 'BoltMM', Is_Active: true, Is_Deleted: false },
      { id: 3, Product_Code: 'Education', Product_Name: 'CRM education', Is_Active: true, Is_Deleted: false },
      { id: 99, Product_Code: 'OLD', Product_Name: 'Deleted Product', Is_Active: true, Is_Deleted: true },
      { id: 98, Product_Code: 'INACT', Product_Name: 'Inactive', Is_Active: false, Is_Deleted: false },
    ]);
    const options = await getProductMasterDropdownList();
    expect(mockFetchFromApi).toHaveBeenCalledWith('superadmin/ProductMasterdropdownlist/');
    expect(options).toEqual([
      { Product_Id: 'boltMM', Product_Name: 'BoltMM' },
      { Product_Id: 'Education', Product_Name: 'CRM education' },
    ]);
  });

  it('posts search payload to ProductMasterFilter and normalizes matches', async () => {
    mockFetchFromApi.mockResolvedValueOnce([
      { id: 8, Product_Code: 'Retail', Product_Name: 'CRM Retails', Is_Active: true, Is_Deleted: false },
    ]);
    const options = await filterProductMaster({ search: 'CRM' });
    expect(mockFetchFromApi).toHaveBeenCalledWith('superadmin/ProductMasterFilter/', {
      method: 'POST',
      body: JSON.stringify({ search: 'CRM' }),
    });
    expect(options).toEqual([{ Product_Id: 'Retail', Product_Name: 'CRM Retails' }]);
  });
});

describe('usageUtils formatting and null telemetry safety', () => {
  it('formats null and undefined telemetry values cleanly as N/A', () => {
    expect(formatCompactNumber(null)).toBe('N/A');
    expect(formatStorageGb(undefined)).toBe('N/A');
    expect(formatPercent(null)).toBe('N/A');
    expect(formatMs(undefined)).toBe('N/A');
    expect(formatCompactNumber(0)).toBe('0');
    expect(formatPercent(0)).toBe('0%');
  });

  it('formats numbers, storage TB conversion, percentages, and monitoring labels', () => {
    expect(formatCompactNumber(1500)).toBe('1.5 K');
    expect(formatCompactNumber(2500000)).toBe('2.5 M');
    expect(formatStorageGb(2048)).toBe('2 TB');
    expect(formatStorageGb(512)).toBe('512 GB');
    expect(formatPercent(99.5)).toBe('99.5%');
    expect(formatMs(42.3)).toBe('42.3 ms');
    expect(formatMs(42.346)).toBe('42.35 ms');
    expect(formatMs(15884.16)).toBe('15.88 s');
    expect(formatMonitoringLabel('Stale_Data')).toBe('Stale Data');
    expect(getMonitoringBadgeClass('Unavailable')).toContain('rose');
    expect(getMonitoringBadgeClass('Available')).toContain('emerald');
  });
});
