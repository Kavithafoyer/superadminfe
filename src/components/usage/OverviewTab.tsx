'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Code2,
  Database,
  Eye,
  Filter,
  Globe,
  RefreshCw,
  Search,
  Server,
} from 'lucide-react';
import {
  // Area,
  // AreaChart,
  // CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  // XAxis,
  // YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { OverviewUsageTrend } from './OverviewUsageTrend';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  getProductBadgeStyle,
  getStatusBadgeStyle,
} from '@/components/Purchase & Activation/purchaseActivationUtils';
import {
  // ActivityDuration,
  ApiUsageOverviewResponse,
  getApiUsageOverview,
  getTenantUsageOverview,
  // getUserActivityOverview,
  TenantStatusFilter,
  TenantUsageDetailItem,
  TenantUsageOverviewResponse,
  UsageOverviewResponse,
  // UserActivityOverviewResponse,
} from '@/service/api/usageApi';
import {
  MonitoringStatusBadge,
  PaginationBar,
  ProductOption,
  ResourceMeterBar,
  UsageEmptyState,
  UsageErrorState,
} from './UsageShared';
import {
  exportRowsToCsv,
  formatCompactNumber,
  formatMs,
  formatNumber,
  formatPercent,
  // formatShortDate,
  formatStorageGb,
  PRODUCT_CHART_COLORS,
} from './usageUtils';

interface OverviewTabProps {
  overview: UsageOverviewResponse | null;
  overviewLoading: boolean;
  overviewError: string | null;
  onRetryOverview: () => void;
  products: ProductOption[];
  onNavigateTab: (tab: string) => void;
  onRegisterExport: (exporter: (() => void) | null) => void;
  refreshSignal: number;
}

const TENANT_PAGE_SIZE = 10;
const ROUTE_PAGE_SIZE = 5;

/**
 * Platform-wide Overview tab displaying live Usage Trend, Usage by Product,
 * Tenant-wise Usage table, Product API Breakdown, Resource Utilization, and Top API Endpoints
 * simultaneously using real backend APIs.
 */
export function OverviewTab({
  overview,
  overviewLoading,
  overviewError,
  onRetryOverview,
  products,
  onNavigateTab,
  onRegisterExport,
  refreshSignal,
}: OverviewTabProps) {
  const [selectedProduct, setSelectedProduct] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<TenantStatusFilter | ''>('');
  // const [activityDuration, setActivityDuration] = useState<ActivityDuration>('30d');
  const [searchInput, setSearchInput] = useState<string>('');
  const [appliedSearch, setAppliedSearch] = useState<string>('');

  // const [activityData, setActivityData] = useState<UserActivityOverviewResponse | null>(null);
  // const [activityError, setActivityError] = useState<string | null>(null);
  // const [activityLoading, setActivityLoading] = useState<boolean>(true);

  const [tenantData, setTenantData] = useState<TenantUsageOverviewResponse | null>(null);
  const [tenantError, setTenantError] = useState<string | null>(null);
  const [tenantLoading, setTenantLoading] = useState<boolean>(true);

  const [apiData, setApiData] = useState<ApiUsageOverviewResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [apiLoading, setApiLoading] = useState<boolean>(true);

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [routePage, setRoutePage] = useState<number>(1);
  const [selectedTenant, setSelectedTenant] = useState<TenantUsageDetailItem | null>(null);

  const loadPanels = useCallback(
    async (force = false, isCancelled?: () => boolean) => {
      const productParam = selectedProduct !== 'all' ? selectedProduct : undefined;

      // setActivityLoading(true);
      setTenantLoading(true);
      setApiLoading(true);
      // setActivityError(null);
      setTenantError(null);
      setApiError(null);

      const [/* activityRes, */ tenantRes, apiRes] = await Promise.allSettled([
        // getUserActivityOverview(
          // { Product_Id: productParam, duration: activityDuration },
          // { force }
        // ),
        getTenantUsageOverview(
          {
            Product_Id: productParam,
            status: selectedStatus,
            search: appliedSearch,
          },
          { force }
        ),
        getApiUsageOverview({ Product_Id: productParam, duration: '24h' }, { force }),
      ]);

      if (isCancelled?.()) return;

      // if (activityRes.status === 'fulfilled') {
        // setActivityData(activityRes.value);
      // } else {
        // setActivityData(null);
        // setActivityError(
          // activityRes.reason instanceof Error
            // ? activityRes.reason.message
            // : 'Failed to load activity trend.'
        // );
      // }
      // setActivityLoading(false);

      if (tenantRes.status === 'fulfilled') {
        setTenantData(tenantRes.value);
      } else {
        setTenantData(null);
        setTenantError(
          tenantRes.reason instanceof Error
            ? tenantRes.reason.message
            : 'Failed to load tenant usage list.'
        );
      }
      setTenantLoading(false);

      if (apiRes.status === 'fulfilled') {
        setApiData(apiRes.value);
      } else {
        setApiData(null);
        setApiError(
          apiRes.reason instanceof Error
            ? apiRes.reason.message
            : 'Prometheus API usage metrics unavailable.'
        );
      }
      setApiLoading(false);
    },
    [selectedProduct, selectedStatus, /* activityDuration, */ appliedSearch]
  );

  useEffect(() => {
    let cancelled = false;
    loadPanels(false, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadPanels, refreshSignal]);

  const handleApplyFilters = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setCurrentPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleResetFilters = () => {
    setSelectedProduct('all');
    setSelectedStatus('');
    // setActivityDuration('30d');
    setSearchInput('');
    setAppliedSearch('');
    setCurrentPage(1);
    setRoutePage(1);
  };

  const tenants = useMemo(() => tenantData?.Tenant_Details ?? [], [tenantData]);
  const paginatedTenants = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(tenants.length / TENANT_PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * TENANT_PAGE_SIZE;
    return tenants.slice(start, start + TENANT_PAGE_SIZE);
  }, [tenants, currentPage]);

  const hasTenantApiCounts = tenants.some((tenant) => tenant.Total_API_Requests != null);

  // const trendSeries = useMemo(() => {
    // const list = activityData?.Daily_Activity_Trend ?? [];
    // return list.map((pt) => ({
      // date: formatShortDate(pt.Date) || pt.Date,
      // rawDate: pt.Date,
      // Active_Users: pt.Active_Users,
    // }));
  // }, [activityData]);

  const distribution = useMemo(() => overview?.Product_Distribution ?? [], [overview]);
  const tenantDistribution = useMemo(() => {
    const mapped = distribution.filter((product) => product.Total_Tenants > 0);
    if (!overview?.Unmapped_Tenants || !overview.Total_Tenants) return mapped;
    return [
      ...mapped,
      {
        Product_Id: '',
        Product_Name: 'Unmapped tenants',
        Total_Tenants: overview.Unmapped_Tenants,
        Percentage: (overview.Unmapped_Tenants / overview.Total_Tenants) * 100,
      },
    ];
  }, [distribution, overview]);
  const apiBreakdown = useMemo(
    () => apiData?.Product_Breakdown ?? [],
    [apiData]
  );
  const topRoutes = useMemo(() => apiData?.Top_API_Routes ?? [], [apiData]);
  const paginatedRoutes = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(topRoutes.length / ROUTE_PAGE_SIZE));
    const safePage = Math.min(routePage, totalPages);
    const start = (safePage - 1) * ROUTE_PAGE_SIZE;
    return topRoutes.slice(start, start + ROUTE_PAGE_SIZE);
  }, [topRoutes, routePage]);

  useEffect(() => {
    const hasTenantFilters = selectedProduct !== 'all' || selectedStatus !== '' || appliedSearch !== '';
    if (tenantLoading || tenantError ||
        (tenants.length === 0 && (hasTenantFilters || distribution.length === 0))) return;
    onRegisterExport(() => {
      if (tenants.length > 0) {
        exportRowsToCsv(
          `superadmin-usage-overview-tenants-${new Date().toISOString().slice(0, 10)}.csv`,
          [
            'Tenant ID',
            'Tenant Name',
            'Domain',
            'Product',
            'Plan',
            'Allocated Users',
            'Allocated Storage (GB)',
            'Subscription Status',
            'Tenant Status',
            'Monitoring Status',
          ],
          tenants.map((t) => [
            t.Tenant_Id,
            t.Tenant_Name,
            t.Domain_Name,
            t.Product_Name || t.Product_Id,
            t.Plan_Name || 'No Plan',
            t.Allocated_Users ?? 'N/A',
            t.Allocated_Storage ?? 'N/A',
            t.Subscription_Status || 'N/A',
            t.Tenant_Status,
            t.Monitoring_Status,
          ])
        );
        return;
      }
      if (distribution.length > 0) {
        exportRowsToCsv(
          `superadmin-usage-product-distribution-${new Date().toISOString().slice(0, 10)}.csv`,
          [
            'Product ID',
            'Product Name',
            'Total Tenants',
            'Active Tenants',
            'Allocated Users',
            'Allocated Storage (GB)',
            'Tenant Share (%)',
          ],
          distribution.map((p) => [
            p.Product_Id,
            p.Product_Name,
            p.Total_Tenants,
            p.Active_Tenants,
            p.Allocated_Users,
            p.Allocated_Storage,
            p.Percentage,
          ])
        );
      }
    });
    return () => onRegisterExport(null);
  }, [onRegisterExport, tenants, distribution, tenantLoading, tenantError, selectedProduct, selectedStatus, appliedSearch]);

  return (
    <div className="space-y-4">
      {overviewError && (
        <UsageErrorState
          title="Platform overview failed to load"
          message={overviewError}
          onRetry={onRetryOverview}
        />
      )}

      {overview &&
        (overview.Prometheus_Status === 'Unavailable' || overview.Prometheus_Status === 'Partial_Data' ||
          overview.Unavailable_Metrics.length > 0) && (
          <div className="bg-amber-50/80 border border-amber-200 rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
            <div className="flex items-start sm:items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                <strong className="font-semibold">
                  Monitoring Status: {overview.Prometheus_Status.replace(/_/g, ' ')}.
                </strong>{' '}
                {overview.Prometheus_Status === 'Unavailable'
                  ? 'CPU, memory, disk, and API metrics are unavailable.'
                  : overview.Unavailable_Metrics.length > 0
                    ? `Unavailable telemetry signals: ${overview.Unavailable_Metrics.join(', ')}`
                    : 'Some metrics returned no samples.'}
              </span>
            </div>
          </div>
        )}

      {/* Filter Bar mapped strictly to valid backend parameters */}
      <form
        onSubmit={handleApplyFilters}
        className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-sm"
      >
        <div className="flex flex-wrap xl:flex-nowrap items-end gap-3">
          <div className="w-full sm:flex-1 min-w-[180px]">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Search Tenant
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tenant name or domain..."
                className="w-full h-9 rounded-lg border border-gray-200 pl-9 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
              />
            </div>
          </div>

          <div className="w-full sm:w-[calc(33%-6px)] lg:flex-1 min-w-[155px]">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Product
            </label>
            <select
              aria-label="Overview product"
              value={selectedProduct}
              onChange={(e) => {
                setSelectedProduct(e.target.value);
                setCurrentPage(1);
                setRoutePage(1);
              }}
              className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 pr-7 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
            >
              <option value="all">All Products</option>
              {products.map((p) => (
                <option key={p.Product_Id} value={p.Product_Id}>
                  {p.Product_Name} ({p.Product_Id})
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-[calc(33%-6px)] lg:flex-1 min-w-[140px]">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Tenant Status
            </label>
            <select
              aria-label="Overview tenant status"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value as TenantStatusFilter | '');
                setCurrentPage(1);
              }}
              className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 pr-7 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>

          {/* Activity window temporarily disabled.
          <div className="w-full sm:w-[calc(33%-6px)] lg:flex-1 min-w-[145px]">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Activity Window
            </label>
            <select
              value={activityDuration}
              onChange={(e) => setActivityDuration(e.target.value as ActivityDuration)}
              className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 pr-7 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
            </select>
          </div>
          */}

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <Button
              type="submit"
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white h-9 px-4 flex-1 sm:flex-initial"
            >
              <Filter className="w-3.5 h-3.5 mr-1.5" />
              Apply Search
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleResetFilters}
              className="h-9 px-3.5 border-gray-200 text-gray-600"
            >
              Reset
            </Button>
          </div>
        </div>
        <p className="mt-2 text-xs text-gray-500">
          Product filters the usage trend, tenant table, and 24-hour API panels. Status and search filter the tenant table.
        </p>
      </form>

      {/* Main Two-Column Dashboard Layout:
          Left (8 cols): [Usage Trend + Usage by Product] above [Tenant-wise Usage table]
          Right (4 cols): [Product API Breakdown] + [Resource Utilization] + [Top API Endpoints] */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT 8 COLUMNS */}
        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
            <OverviewUsageTrend
              productId={selectedProduct === 'all' ? undefined : selectedProduct}
              refreshSignal={refreshSignal}
            />
            {/* Daily Active Users Usage Trend temporarily disabled.
            <div className="xl:col-span-7 bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">Usage Trend</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Daily active users ({activityDuration})
                    {selectedProduct !== 'all' ? ` • ${selectedProduct}` : ''}
                  </p>
                </div>
                {activityData && (
                  <MonitoringStatusBadge status={activityData.Monitoring_Status} />
                )}
              </div>

              <div className="h-48 w-full">
                {activityLoading ? (
                  <div className="h-full w-full rounded-lg bg-gray-50 animate-pulse" />
                ) : activityError ? (
                  <UsageErrorState
                    title="Activity trend unavailable"
                    message={activityError}
                    onRetry={() => loadPanels(true)}
                  />
                ) : trendSeries.length === 0 ? (
                  <UsageEmptyState
                    title="No activity trend recorded"
                    description="No user activity logs were recorded in the selected window."
                  />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={trendSeries}
                      margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="overviewDauGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6222cc" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#6222cc" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 10, fill: '#64748b' }}
                        tickLine={false}
                        axisLine={{ stroke: '#e2e8f0' }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 10, fill: '#64748b' }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        formatter={(val) => [formatNumber(typeof val === 'number' ? val : null), 'Active Users']}
                        contentStyle={{
                          fontSize: '12px',
                          borderRadius: '8px',
                          borderColor: '#e2e8f0',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="Active_Users"
                        stroke="#6222cc"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#overviewDauGradient)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>

              {activityData && (
                <div className="mt-2.5 pt-2.5 border-t border-gray-100 grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="text-[11px] text-gray-500">DAU</div>
                    <div className="text-sm font-bold text-gray-900">
                      {formatNumber(activityData.Daily_Active_Users)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-gray-500">WAU</div>
                    <div className="text-sm font-bold text-gray-900">
                      {formatNumber(activityData.Weekly_Active_Users)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-gray-500">MAU</div>
                    <div className="text-sm font-bold text-gray-900">
                      {formatNumber(activityData.Monthly_Active_Users)}
                    </div>
                  </div>
                </div>
              )}
            </div>
            */}

            {/* Usage by Product Donut */}
            <div className="min-w-0 xl:col-span-4 bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">Usage by Product</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Share of all platform tenants
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('Product Usage')}
                  className="text-xs font-medium text-[#6222cc] hover:underline"
                >
                  Details
                </button>
              </div>

              {overviewLoading ? (
                <div className="h-48 w-full rounded-lg bg-gray-50 animate-pulse" />
              ) : !overview?.Total_Tenants ? (
                <UsageEmptyState title="No tenant distribution available" />
              ) : (
                <div className="flex-1 flex flex-col justify-between gap-2">
                  <div className="relative h-36 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={tenantDistribution}
                          dataKey="Total_Tenants"
                          nameKey="Product_Name"
                          innerRadius={42}
                          outerRadius={60}
                          paddingAngle={2}
                        >
                          {tenantDistribution.map((entry, idx) => (
                            <Cell
                              key={entry.Product_Id}
                              fill={
                                entry.Product_Id
                                  ? PRODUCT_CHART_COLORS[idx % PRODUCT_CHART_COLORS.length]
                                  : '#94a3b8'
                              }
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val, _name, item) => {
                            const payload = item?.payload as
                              | UsageOverviewResponse['Product_Distribution'][number]
                              | undefined;
                            return [
                              `${formatNumber(typeof val === 'number' ? val : null)} tenants (${formatPercent(
                                payload?.Percentage
                              )})`,
                              payload?.Product_Name || 'Product',
                            ];
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[10px] text-gray-500">Total Tenants</span>
                      <span className="text-base font-bold text-gray-900">
                        {formatNumber(overview?.Total_Tenants)}
                      </span>
                    </div>
                  </div>

                  <div className="max-h-32 space-y-1 overflow-y-auto">
                    {tenantDistribution.map((item, idx) => (
                      <div
                        key={item.Product_Id}
                        className="flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{
                              backgroundColor: item.Product_Id
                                ? PRODUCT_CHART_COLORS[idx % PRODUCT_CHART_COLORS.length]
                                : '#94a3b8',
                            }}
                          />
                          <span className="truncate text-gray-700 font-medium">
                            {item.Product_Name}
                          </span>
                        </div>
                        <span className="font-semibold text-gray-900 shrink-0 ml-2">
                          {formatPercent(item.Percentage)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Tenant-wise Usage Table (Always Visible on Overview, Paginated 6 rows) */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Tenant-wise Usage</h3>
                <p className="text-xs text-gray-500">
                  Live tenant subscriptions & entitlements (
                  {formatNumber(tenantData?.Filtered_Count ?? tenants.length)} matching)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => loadPanels(true)}
                  className="h-7 text-xs border-gray-200"
                >
                  <RefreshCw className="w-3 h-3 mr-1" />
                  Refresh
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onNavigateTab('Tenant Usage')}
                  className="h-7 text-xs border-[#6222cc]/30 text-[#6222cc] hover:bg-[#6222cc]/5"
                >
                  Full View
                </Button>
              </div>
            </div>

            {tenantLoading ? (
              <div className="p-5 space-y-2.5 animate-pulse">
                {[1, 2, 3, 4].map((row) => (
                  <div key={row} className="h-9 bg-gray-100 rounded" />
                ))}
              </div>
            ) : tenantError ? (
              <div className="p-4">
                <UsageErrorState
                  title="Could not load tenant usage list"
                  message={tenantError}
                  onRetry={() => loadPanels(true)}
                />
              </div>
            ) : paginatedTenants.length === 0 ? (
              <UsageEmptyState
                title="No tenants match your filters"
                description="Adjust the Product, Tenant Status, or Search filter to see matching tenants."
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50/80 border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                        <th className="py-2.5 px-3">Tenant ID</th>
                        <th className="py-2.5 px-3">Tenant Name</th>
                        <th className="py-2.5 px-3">Product</th>
                        <th className="py-2.5 px-3">Plan / Edition</th>
                        <th className="py-2.5 px-3 text-right">
                          Allocated Users
                        </th>
                        <th className="py-2.5 px-3 text-right">
                          Allocated Storage
                        </th>
                        {hasTenantApiCounts && (
                          <th className="py-2.5 px-3 text-right">API Calls</th>
                        )}
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-xs">
                      {paginatedTenants.map((tenant) => (
                        <tr
                          key={`${tenant.id}-${tenant.Tenant_Id}`}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-2.5 px-3 font-mono text-[#6222cc] font-medium whitespace-nowrap">
                            {tenant.Tenant_Id}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-gray-900">{tenant.Tenant_Name}</div>
                            {tenant.Domain_Name && (
                              <div className="text-[11px] text-gray-500 flex items-center gap-1">
                                <Globe className="w-3 h-3" /> {tenant.Domain_Name}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${getProductBadgeStyle(
                                tenant.Product_Name || tenant.Product_Id || ''
                              )}`}
                            >
                              {tenant.Product_Name || tenant.Product_Id || '—'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-gray-700">
                            {tenant.Plan_Name || (tenant.Subscription_Id == null ? 'No subscription' : 'No plan recorded')}
                          </td>
                          <td className="py-2.5 px-3 text-right font-semibold text-gray-900 whitespace-nowrap">
                            {formatNumber(tenant.Allocated_Users)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-medium text-gray-700 whitespace-nowrap">
                            {formatStorageGb(tenant.Allocated_Storage)}
                          </td>
                          {hasTenantApiCounts && (
                            <td className="py-2.5 px-3 text-right font-medium text-gray-700 whitespace-nowrap">
                              {formatCompactNumber(tenant.Total_API_Requests, '—')}
                            </td>
                          )}
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${getStatusBadgeStyle(
                                tenant.Tenant_Status
                              )}`}
                            >
                              {tenant.Tenant_Status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => setSelectedTenant(tenant)}
                              className="p-1.5 rounded-md text-gray-500 hover:text-[#6222cc] hover:bg-[#6222cc]/10 transition-colors"
                              title="Inspect tenant allocation details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <PaginationBar
                  totalItems={tenants.length}
                  pageSize={TENANT_PAGE_SIZE}
                  currentPage={currentPage}
                  onPageChange={setCurrentPage}
                  itemLabel="tenants"
                />
              </>
            )}
          </div>
        </div>

        {/* RIGHT 4 COLUMNS */}
        <div className="lg:col-span-4 space-y-4">
          {/* Product API Breakdown Card */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Product API Traffic (24h)</h3>
                <p className="text-xs text-gray-500 mt-0.5">Requests, success rate, and average response time</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('API Usage')}
                className="text-xs font-medium text-[#6222cc] hover:underline"
              >
                Details
              </button>
            </div>

            {apiLoading && !overview ? (
              <div className="h-28 rounded-lg bg-gray-50 animate-pulse" />
            ) : apiError ? (
              <UsageErrorState
                title="API breakdown unavailable"
                message={apiError}
                onRetry={() => loadPanels(true)}
              />
            ) : apiBreakdown.length === 0 ? (
              <UsageEmptyState
                title="No API traffic recorded"
                description="Prometheus has not recorded product requests yet."
              />
            ) : (
              <div className="divide-y divide-gray-100">
                {apiBreakdown.slice(0, 5).map((row) => (
                  <div
                    key={`${row.Product_Id}-${row.Metric_Source}`}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${getProductBadgeStyle(
                          row.Product_Id
                        )}`}
                      >
                        {row.Product_Id}
                      </span>
                      <div className="text-[11px] text-gray-500 mt-0.5">
                        OK: {formatPercent(row.Success_Rate, '—')} • Avg:{' '}
                        {formatMs(row.Average_Response_Time_ms, '—')}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-bold text-gray-900">
                        {formatCompactNumber(row.Total_API_Requests)}
                      </div>
                      <div className="text-[10px] text-gray-500">requests</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Resource Utilization Card */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Resource Utilization</h3>
                <p className="text-xs text-gray-500 mt-0.5">Live host telemetry</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('Resource Usage')}
                className="text-xs font-medium text-[#6222cc] hover:underline"
              >
                Servers
              </button>
            </div>

            {overviewLoading ? (
              <div className="space-y-3 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-7 bg-gray-100 rounded" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <ResourceMeterBar
                  label="Average CPU Usage"
                  percentage={overview?.Average_CPU_Usage ?? overview?.Compute_Usage}
                />
                <ResourceMeterBar
                  label="Average Memory Usage"
                  percentage={overview?.Average_Memory_Usage}
                />
                <ResourceMeterBar
                  label="Average Disk Usage"
                  percentage={overview?.Average_Disk_Usage}
                />
                {overview?.Database_Usage != null && (
                  <ResourceMeterBar
                    label="Database Usage"
                    percentage={overview.Database_Usage}
                  />
                )}
              </div>
            )}

            {overview && (
              <div className="mt-3 pt-2.5 border-t border-gray-100 grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-50 rounded-lg p-2">
                  <div className="text-[10px] text-gray-500 flex items-center gap-1">
                    <Server className="w-3 h-3" /> Allocated Seats
                  </div>
                  <div className="font-bold text-gray-900 mt-0.5">
                    {formatNumber(overview.Total_Allocated_Users)}
                  </div>
                </div>
                <div className="bg-slate-50 rounded-lg p-2">
                  <div className="text-[10px] text-gray-500 flex items-center gap-1">
                    <Database className="w-3 h-3" /> Allocated Storage
                  </div>
                  <div className="font-bold text-gray-900 mt-0.5">
                    {formatStorageGb(overview.Total_Allocated_Storage)}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Top API Endpoints Card (Always Visible on Overview) */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Top API Endpoints</h3>
                <p className="text-xs text-gray-500 mt-0.5">Calls in last 24h</p>
              </div>
              <Activity className="w-4 h-4 text-[#6222cc]" />
            </div>

            {apiLoading ? (
              <div className="p-4 h-40 rounded-lg bg-gray-50 animate-pulse" />
            ) : apiError ? (
              <div className="p-4">
                <UsageErrorState
                  title="Endpoint metrics unavailable"
                  message={apiError}
                  onRetry={() => loadPanels(true)}
                />
              </div>
            ) : paginatedRoutes.length === 0 ? (
              <UsageEmptyState
                title="No endpoint traffic yet"
                description="Prometheus has not recorded requests for the selected product/window."
              />
            ) : (
              <>
                <div className="px-4 py-2 divide-y divide-gray-100">
                  {paginatedRoutes.map((routeItem) => (
                    <div
                      key={routeItem.Route}
                      className="py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-md bg-[#6222cc]/10 text-[#6222cc] flex items-center justify-center shrink-0">
                          <Code2 className="w-3.5 h-3.5" />
                        </span>
                        <span
                          className="font-mono text-gray-800 truncate"
                          title={routeItem.Route}
                        >
                          {routeItem.Route}
                        </span>
                      </div>
                      <span className="font-semibold text-gray-900 shrink-0">
                        {formatNumber(routeItem.Total_Requests)}
                      </span>
                    </div>
                  ))}
                </div>
                {topRoutes.length > ROUTE_PAGE_SIZE && (
                  <PaginationBar
                    totalItems={topRoutes.length}
                    pageSize={ROUTE_PAGE_SIZE}
                    currentPage={routePage}
                    onPageChange={setRoutePage}
                    itemLabel="routes"
                  />
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Tenant Inspection Dialog */}
      <Dialog
        open={Boolean(selectedTenant)}
        onOpenChange={(open) => {
          if (!open) setSelectedTenant(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedTenant?.Tenant_Name || 'Tenant Usage Details'}</DialogTitle>
            <DialogDescription>
              Live subscription entitlements for Tenant {selectedTenant?.Tenant_Id}
            </DialogDescription>
          </DialogHeader>
          {selectedTenant && (
            <div className="grid grid-cols-2 gap-3 text-xs mt-2">
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-gray-500">Product</div>
                <div className="font-semibold text-gray-900 mt-0.5">
                  {selectedTenant.Product_Name || '—'} ({selectedTenant.Product_Id || '—'})
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-gray-500">Domain</div>
                <div className="font-semibold text-gray-900 mt-0.5 break-all">
                  {selectedTenant.Domain_Name || 'N/A'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-gray-500">Subscription Plan</div>
                <div className="font-semibold text-gray-900 mt-0.5">
                  {selectedTenant.Plan_Name || 'Standard'} (
                  {selectedTenant.Subscription_Status || 'None'})
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-gray-500">Customer / Subscription ID</div>
                <div className="font-semibold text-gray-900 mt-0.5">
                  Cust #{selectedTenant.Customer_Id ?? 'N/A'} • Sub #
                  {selectedTenant.Subscription_Id ?? 'N/A'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-gray-500">Allocated Seats</div>
                <div className="font-semibold text-gray-900 mt-0.5">
                  {formatNumber(selectedTenant.Allocated_Users)} (Base{' '}
                  {formatNumber(selectedTenant.Base_Users)} + Add{' '}
                  {formatNumber(selectedTenant.Additional_Users)})
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-gray-500">Allocated Storage</div>
                <div className="font-semibold text-gray-900 mt-0.5">
                  {formatStorageGb(selectedTenant.Allocated_Storage)} (Base{' '}
                  {formatStorageGb(selectedTenant.Base_Storage)} + Add{' '}
                  {formatStorageGb(selectedTenant.Additional_Storage)})
                </div>
              </div>
              {(selectedTenant.Active_Users != null ||
                selectedTenant.Storage_Used != null) && (
                <div className="p-3 rounded-lg bg-slate-50 col-span-2 flex items-center justify-between">
                  <div>
                    <div className="text-gray-500">Per-Tenant Live Telemetry</div>
                    <div className="text-gray-700 mt-0.5">
                      {[
                        selectedTenant.Active_Users != null
                          ? `Active Users: ${formatNumber(selectedTenant.Active_Users)}`
                          : null,
                        selectedTenant.Storage_Used != null
                          ? `Storage Used: ${formatStorageGb(selectedTenant.Storage_Used)}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </div>
                  </div>
                  <MonitoringStatusBadge status={selectedTenant.Monitoring_Status} />
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
