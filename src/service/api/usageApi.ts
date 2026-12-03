import { fetchFromApi } from '../apiClient';

export type ApiDuration = '1h' | '24h' | '7d' | '30d' | 'custom';
export type ActivityDuration = '7d' | '30d' | '90d';
export type UsageTrendDuration = '7d' | '30d' | '90d' | 'custom';

export interface UsageTrendFilters {
  Product_Id?: string;
  duration: UsageTrendDuration;
  start_date?: string;
  end_date?: string;
}

export interface UsageTrendResponse {
  Status: string;
  Product_Id: string | null;
  Start_Date: string;
  End_Date: string;
  Points: { Date: string; API_Requests: number | null }[];
}
export type TenantStatusFilter = 'active' | 'inactive' | 'suspended';

export interface UsageProductDistributionItem {
  Product_Id: string;
  Product_Name: string;
  Total_Tenants: number;
  Active_Tenants: number;
  Allocated_Users: number;
  Allocated_Storage: number;
  Percentage: number;
}

export interface ApiProductBreakdownItem {
  Product_Id: string;
  Metric_Source: string;
  Total_API_Requests: number;
  Successful_API_Requests: number;
  Failed_API_Requests: number;
  Other_API_Requests?: number | null;
  Success_Rate: number | null;
  Failure_Rate: number | null;
  Error_Rate: number | null;
  Average_Response_Time_ms: number | null;
  P95_Response_Time_ms: number | null;
}

export interface UsageOverviewResponse {
  Status: string;
  Last_Updated: string;
  Total_Products: number;
  Active_Products: number;
  Inactive_Products: number;
  Total_Tenants: number;
  Active_Tenants: number;
  Inactive_Tenants: number;
  Suspended_Tenants: number;
  Unmapped_Tenants: number;
  Total_Allocated_Users: number;
  Total_Registered_Users: number | null;
  Active_Users: number | null;
  Recorded_Monthly_Active_Users: number;
  Total_Tracked_Users: number;
  Total_Activity_Records: number;
  Total_Allocated_Storage: number;
  Total_Storage_Used: number | null;
  Unavailable_Subscriptions: number;
  Compute_Usage: number | null;
  Average_CPU_Usage: number | null;
  Average_Memory_Usage: number | null;
  Average_Disk_Usage: number | null;
  Database_Usage: number | null;
  API_Calls_This_Month: number | null;
  Successful_API_Calls_This_Month: number | null;
  Failed_API_Calls_This_Month: number | null;
  API_Success_Rate: number | null;
  API_Error_Rate: number | null;
  Average_Response_Time_ms: number | null;
  API_Metric_Scope: string;
  API_Period_Start: string;
  Product_Distribution: UsageProductDistributionItem[];
  Product_API_Breakdown: ApiProductBreakdownItem[];
  User_Activity_Status: 'No_Data' | 'Stale_Data' | 'Recent_Data' | string;
  Prometheus_Status: 'Unavailable' | 'Partial_Data' | 'Available' | string;
  Unavailable_Metrics: string[];
}

export interface ProductUsageFilterParams {
  Product_Id?: string;
  search?: string;
  duration?: ApiDuration;
  start_date?: string;
  end_date?: string;
}

export interface ProductUsageDetailItem {
  Product_Id: string;
  Product_Name: string;
  Product_Status: 'Active' | 'Inactive' | string;
  Total_Tenants: number;
  Active_Tenants: number;
  Inactive_Tenants: number;
  Suspended_Tenants: number;
  Active_Subscriptions: number;
  Trial_Subscriptions: number;
  Expired_Subscriptions: number;
  Cancelled_Subscriptions: number;
  Total_Allocated_Users: number;
  Total_Allocated_Storage: number;
  Missing_Subscriptions: number;
  Active_Users: number | null;
  Storage_Used: number | null;
  Total_API_Requests: number | null;
  Successful_API_Requests: number | null;
  Failed_API_Requests: number | null;
  Success_Rate: number | null;
  Failure_Rate: number | null;
  Error_Rate: number | null;
  Average_Response_Time_ms: number | null;
  P95_Response_Time_ms: number | null;
  Monitoring_Status: 'Available' | 'Unavailable' | string;
  Tenant_Distribution_Percentage: number;
}

export interface ProductUsageOverviewResponse {
  Status: string;
  Duration: string;
  Telemetry_Status?: 'Available' | 'Partial_Data' | 'No_Data' | 'Unavailable';
  Total_Products: number;
  Active_Products: number;
  Inactive_Products: number;
  Total_Tenants: number;
  Active_Tenants: number;
  Total_Allocated_Users: number;
  Total_Allocated_Storage: number;
  Missing_Subscriptions: number;
  Product_Details: ProductUsageDetailItem[];
}

export interface TenantUsageFilterParams {
  Product_Id?: string;
  status?: TenantStatusFilter | '';
  search?: string;
}

export interface TenantUsageDetailItem {
  id: number;
  Tenant_Id: string | number | null;
  Tenant_Name: string | null;
  Domain_Name: string | null;
  Customer_Id: string | number | null;
  Product_Id: string | null;
  Product_Name: string | null;
  Subscription_Id: string | number | null;
  Subscription_Status: string | null;
  Plan_Id: string | number | null;
  Plan_Name: string | null;
  Base_Users: number | null;
  Additional_Users: number | null;
  Allocated_Users: number | null;
  Base_Storage: number | null;
  Additional_Storage: number | null;
  Allocated_Storage: number | null;
  Active_Users: number | null;
  Storage_Used: number | null;
  Total_API_Requests: number | null;
  Failed_API_Requests: number | null;
  Error_Rate: number | null;
  Average_Response_Time_ms: number | null;
  Monitoring_Status: string;
  Tenant_Status: string;
}

export interface TenantUsageOverviewResponse {
  Status: string;
  Total_Tenants: number;
  Active_Tenants: number;
  Inactive_Tenants: number;
  Suspended_Tenants: number;
  Filtered_Count: number;
  Tenant_Details: TenantUsageDetailItem[];
}

export interface UserActivityFilterParams {
  Product_Id?: string;
  Instance_Id?: string | number;
  duration?: ActivityDuration;
}

export interface DailyActivityTrendPoint {
  Date: string;
  Active_Users: number;
}

export interface MonthlyActivityTrendPoint {
  Month: string;
  Active_Users: number;
}

export interface FeatureUsageItem {
  action: string;
  Total_Actions: number;
}

export interface TopActiveUserItem {
  Instance_Id: number;
  Tenant_Id: string | number;
  Tenant_Name: string;
  Domain_Name: string;
  Product_Id: string;
  Product_Name: string;
  User_Id: string | number;
  Total_Actions: number;
  Last_Activity: string | null;
}

export interface TenantActivityItem {
  Instance_Id: number;
  Tenant_Id: string | number;
  Tenant_Name: string;
  Domain_Name: string;
  Product_Id: string;
  Product_Name: string;
  Active_Users: number;
  Total_Actions: number;
  Last_Activity: string | null;
}

export interface ProductActivityItem {
  Product_Id: string;
  Product_Name: string;
  Total_Tenants: number;
  Active_Users: number;
  Total_Actions: number;
}

export interface RecentActivityItem {
  Instance_Id: number;
  Tenant_Id: string | number;
  Tenant_Name: string;
  Domain_Name: string;
  Product_Id: string;
  Product_Name: string;
  User_Id: string | number;
  Action: string;
  Activity_Date: string;
}

export interface UserActivityOverviewResponse {
  Status: string;
  Duration: ActivityDuration | string;
  Total_Tenants: number;
  Total_Allocated_Users: number;
  Unavailable_Subscriptions: number;
  Total_Registered_Users: number | null;
  Inactive_Users: number | null;
  Total_Tracked_Users: number;
  Daily_Active_Users: number;
  Weekly_Active_Users: number;
  Monthly_Active_Users: number;
  Total_Activity_Records: number;
  Period_Activity_Records: number;
  Total_Login_Records: number;
  Last_Activity: string | null;
  Monitoring_Status: 'No_Data' | 'Stale_Data' | 'Recent_Data' | string;
  Daily_Activity_Trend: DailyActivityTrendPoint[];
  Monthly_Activity_Trend: MonthlyActivityTrendPoint[];
  Feature_Usage: FeatureUsageItem[];
  Top_Active_Users: TopActiveUserItem[];
  Tenant_Activity: TenantActivityItem[];
  Product_Activity: ProductActivityItem[];
  Recent_Activities: RecentActivityItem[];
}

export interface ServerResourceDetailItem {
  Server_Name: string;
  CPU_Usage: number | null;
  Memory_Usage: number | null;
  Disk_Usage: number | null;
  Status: 'Up' | 'Down' | 'Unknown' | string;
}

export interface ResourceUsageOverviewResponse {
  Status: string;
  Total_Servers: number;
  Active_Servers: number;
  Inactive_Servers: number;
  Average_CPU_Usage: number | null;
  Average_Memory_Usage: number | null;
  Average_Disk_Usage: number | null;
  Server_Details: ServerResourceDetailItem[];
}

export interface ApiUsageFilterParams {
  duration?: ApiDuration;
  Product_Id?: string;
  start_date?: string;
  end_date?: string;
}

export interface TopApiRouteItem {
  Route: string;
  Total_Requests: number;
}

export interface ApiUsageOverviewResponse {
  Status: string;
  Duration: ApiDuration | string;
  Product_Id: string | null;
  Total_API_Requests: number | null;
  Successful_API_Requests: number | null;
  Failed_API_Requests: number | null;
  Other_API_Requests?: number | null;
  Success_Rate: number | null;
  Failure_Rate: number | null;
  Error_Rate: number | null;
  Average_Response_Time_ms: number | null;
  P95_Response_Time_ms: number | null;
  Top_API_Routes: TopApiRouteItem[];
  Product_Breakdown: ApiProductBreakdownItem[];
}

export interface UsageRequestOptions {
  force?: boolean;
}

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

const USAGE_CACHE_TTL_MS = 15_000;
const inFlightRequests = new Map<string, Promise<unknown>>();
const responseCache = new Map<string, CacheEntry>();

/**
 * Clears cached usage responses so the next fetch hits the backend directly.
 */
export function invalidateUsageCache(endpointPrefix?: string): void {
  if (!endpointPrefix) {
    responseCache.clear();
    inFlightRequests.clear();
    return;
  }
  for (const entries of [responseCache, inFlightRequests]) {
    for (const key of entries.keys()) {
      if (key.startsWith(endpointPrefix)) entries.delete(key);
    }
  }
}

async function fetchUsageEndpoint<T>(
  endpoint: string,
  options?: UsageRequestOptions
): Promise<T> {
  const force = Boolean(options?.force);

  if (!force) {
    const cached = responseCache.get(endpoint);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    const pending = inFlightRequests.get(endpoint);
    if (pending) {
      return pending as Promise<T>;
    }
  }

  const requestPromise = fetchFromApi<T>(endpoint)
    .then((data) => {
      if (inFlightRequests.get(endpoint) === requestPromise) {
        responseCache.set(endpoint, {
          data,
          expiresAt: Date.now() + USAGE_CACHE_TTL_MS,
        });
      }
      return data;
    })
    .finally(() => {
      if (inFlightRequests.get(endpoint) === requestPromise) {
        inFlightRequests.delete(endpoint);
      }
    });

  inFlightRequests.set(endpoint, requestPromise);
  return requestPromise;
}

function buildQuery(params?: Record<string, string | number | undefined | null>): string {
  if (!params) return '';
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      const trimmed = String(value).trim();
      if (trimmed !== '' && (key !== 'Product_Id' || trimmed !== 'all')) {
        searchParams.set(key, trimmed);
      }
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export interface ProductMasterDropdownItem {
  id: number;
  Product_Code: string | null;
  Product_Name: string | null;
  Is_Active?: boolean;
  Is_Deleted?: boolean;
}

export interface ProductDropdownOption {
  Product_Id: string;
  Product_Name: string;
}

export interface ProductMasterFilterParams {
  search?: string;
  Product_Code?: string;
  Product_Name?: string;
}

function normalizeProductMasterList(items: unknown): ProductDropdownOption[] {
  const seen = new Set<string>();
  const result: ProductDropdownOption[] = [];

  for (const item of Array.isArray(items) ? (items as ProductMasterDropdownItem[]) : []) {
    if (item.Is_Deleted || item.Is_Active === false) continue;
    const code = (item.Product_Code || '').trim();
    const name = (item.Product_Name || code).trim();
    if (!code || seen.has(code)) continue;
    seen.add(code);
    result.push({
      Product_Id: code,
      Product_Name: name,
    });
  }

  return result;
}

/**
 * Fetches live active products from ProductMasterdropdownlist for all usage dropdown filters.
 */
export async function getProductMasterDropdownList(
  options?: UsageRequestOptions
): Promise<ProductDropdownOption[]> {
  const items = await fetchUsageEndpoint<ProductMasterDropdownItem[]>(
    'superadmin/ProductMasterdropdownlist/',
    options
  );
  return normalizeProductMasterList(items);
}

/**
 * Filters ProductMaster records via POST superadmin/ProductMasterFilter/ using search text.
 */
export async function filterProductMaster(
  params: ProductMasterFilterParams
): Promise<ProductDropdownOption[]> {
  const items = await fetchFromApi<ProductMasterDropdownItem[]>(
    'superadmin/ProductMasterFilter/',
    {
      method: 'POST',
      body: JSON.stringify(params),
    }
  );
  return normalizeProductMasterList(items);
}

/**
 * Fetches platform-wide overview usage metrics from SuperAdmin backend.
 */
export function getUsageOverview(
  options?: UsageRequestOptions
): Promise<UsageOverviewResponse> {
  return fetchUsageEndpoint<UsageOverviewResponse>('superadmin/UsageOverview/', options);
}

export function getUsageTrend(filters: UsageTrendFilters, options?: UsageRequestOptions) {
  const custom = filters.duration === 'custom';
  const query = buildQuery({
    Product_Id: filters.Product_Id,
    duration: custom ? undefined : filters.duration,
    start_date: custom ? filters.start_date : undefined,
    end_date: custom ? filters.end_date : undefined,
  });
  return fetchUsageEndpoint<UsageTrendResponse>(`superadmin/UsageTrend/${query}`, options);
}

/**
 * Fetches per-product subscription allocations and Prometheus API metrics.
 */
export function getProductUsageOverview(
  params?: ProductUsageFilterParams,
  options?: UsageRequestOptions
): Promise<ProductUsageOverviewResponse> {
  const isCustom = params?.duration === 'custom';
  const qs = buildQuery({
    Product_Id: params?.Product_Id,
    search: params?.search,
    duration: params?.duration,
    start_date: isCustom ? params?.start_date : undefined,
    end_date: isCustom ? params?.end_date : undefined,
  });
  return fetchUsageEndpoint<ProductUsageOverviewResponse>(
    `superadmin/ProductUsageOverview/${qs}`,
    options
  );
}

/**
 * Fetches tenant-wise subscription, user, and storage allocation usage details.
 */
export function getTenantUsageOverview(
  params?: TenantUsageFilterParams,
  options?: UsageRequestOptions
): Promise<TenantUsageOverviewResponse> {
  const qs = buildQuery({
    Product_Id: params?.Product_Id,
    status: params?.status,
    search: params?.search,
  });
  return fetchUsageEndpoint<TenantUsageOverviewResponse>(
    `superadmin/TenantUsageOverview/${qs}`,
    options
  );
}

/**
 * Fetches DAU/WAU/MAU trends, feature usage, and recent user activities.
 */
export function getUserActivityOverview(
  params?: UserActivityFilterParams,
  options?: UsageRequestOptions
): Promise<UserActivityOverviewResponse> {
  const qs = buildQuery({
    Product_Id: params?.Product_Id,
    Instance_Id: params?.Instance_Id,
    duration: params?.duration,
  });
  return fetchUsageEndpoint<UserActivityOverviewResponse>(
    `superadmin/UserActivityOverview/${qs}`,
    options
  );
}

/**
 * Fetches host CPU, memory, and disk utilization from Prometheus exporters.
 */
export function getResourceUsageOverview(
  options?: UsageRequestOptions
): Promise<ResourceUsageOverviewResponse> {
  return fetchUsageEndpoint<ResourceUsageOverviewResponse>(
    'superadmin/ResourceUsageOverview/',
    options
  );
}

/**
 * Fetches aggregated API request volume, success/failure rates, latency, and top routes.
 */
export function getApiUsageOverview(
  params?: ApiUsageFilterParams,
  options?: UsageRequestOptions
): Promise<ApiUsageOverviewResponse> {
  const isCustom = params?.duration === 'custom';
  const qs = buildQuery({
    duration: params?.duration,
    Product_Id: params?.Product_Id,
    start_date: isCustom ? params?.start_date : undefined,
    end_date: isCustom ? params?.end_date : undefined,
  });
  return fetchUsageEndpoint<ApiUsageOverviewResponse>(
    `superadmin/APIUsageOverview/${qs}`,
    options
  );
}
