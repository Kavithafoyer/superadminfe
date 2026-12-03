'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Boxes,
  Building2,
  Database,
  Filter,
  Search,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { getProductBadgeStyle } from '@/components/Purchase & Activation/purchaseActivationUtils';
import {
  ApiDuration,
  filterProductMaster,
  getProductUsageOverview,
  ProductUsageOverviewResponse,
} from '@/service/api/usageApi';
import {
  MonitoringStatusBadge,
  PaginationBar,
  ProductOption,
  SectionPillTabs,
  UsageEmptyState,
  UsageErrorState,
  UsageLoadingState,
} from './UsageShared';
import {
  exportRowsToCsv,
  formatApiWindowLabel,
  formatCompactNumber,
  formatMs,
  formatNumber,
  formatPercent,
  formatStorageGb,
  getDaysAgoIsoDate,
  getTodayIsoDate,
} from './usageUtils';

interface ProductUsageTabProps {
  products: ProductOption[];
  onRegisterExport: (exporter: (() => void) | null) => void;
  refreshSignal: number;
}

type ProductSection = 'table' | 'charts';
const PAGE_SIZE = 7;

/**
 * Product Usage tab powered by `GET superadmin/ProductUsageOverview/`.
 * Combines live DB tenant/subscription counts with Prometheus API metrics per product.
 */
export function ProductUsageTab({
  products,
  onRegisterExport,
  refreshSignal,
}: ProductUsageTabProps) {
  const [selectedProduct, setSelectedProduct] = useState<string>('all');
  const [duration, setDuration] = useState<ApiDuration>('24h');
  const [startDateInput, setStartDateInput] = useState<string>(() => getDaysAgoIsoDate(7));
  const [endDateInput, setEndDateInput] = useState<string>(() => getTodayIsoDate());
  const [appliedStartDate, setAppliedStartDate] = useState<string>(() => getDaysAgoIsoDate(7));
  const [appliedEndDate, setAppliedEndDate] = useState<string>(() => getTodayIsoDate());
  const [searchInput, setSearchInput] = useState<string>('');
  const [appliedSearch, setAppliedSearch] = useState<string>('');
  const [activeSection, setActiveSection] = useState<ProductSection>('table');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [data, setData] = useState<ProductUsageOverviewResponse | null>(null);
  const [matchedSearchCodes, setMatchedSearchCodes] = useState<string[] | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const activeWindowLabel = useMemo(
    () =>
      duration === 'custom'
        ? formatApiWindowLabel('custom', appliedStartDate, appliedEndDate)
        : duration,
    [duration, appliedStartDate, appliedEndDate]
  );

  const loadData = useCallback(
    async (force = false, isCancelled?: () => boolean) => {
      setLoading(true);
      setError(null);
      try {
        const trimmedSearch = appliedSearch.trim();
        const [res, filterRes] = await Promise.all([
          getProductUsageOverview(
            {
              Product_Id: selectedProduct !== 'all' ? selectedProduct : undefined,
              duration,
              start_date: duration === 'custom' ? appliedStartDate : undefined,
              end_date: duration === 'custom' ? appliedEndDate : undefined,
            },
            { force }
          ),
          trimmedSearch
            ? filterProductMaster({ search: trimmedSearch })
            : Promise.resolve(null),
        ]);
        if (!isCancelled?.()) {
          setData(res);
          setMatchedSearchCodes(
            filterRes ? filterRes.map((p) => p.Product_Id.toLowerCase()) : null
          );
          setCurrentPage(1);
        }
      } catch (err) {
        if (!isCancelled?.()) {
          setError(
            err instanceof Error ? err.message : 'Failed to load Product Usage data.'
          );
        }
      } finally {
        if (!isCancelled?.()) {
          setLoading(false);
        }
      }
    },
    [selectedProduct, duration, appliedStartDate, appliedEndDate, appliedSearch]
  );

  useEffect(() => {
    let cancelled = false;
    loadData(false, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadData, refreshSignal]);

  const productList = useMemo(() => {
    const base = data?.Product_Details ?? [];
    if (matchedSearchCodes === null) return base;
    const codeSet = new Set(matchedSearchCodes);
    return base.filter((p) => codeSet.has((p.Product_Id || '').toLowerCase()));
  }, [data, matchedSearchCodes]);
  const paginatedProducts = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(productList.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return productList.slice(start, start + PAGE_SIZE);
  }, [productList, currentPage]);

  useEffect(() => {
    onRegisterExport(() => {
      exportRowsToCsv(
        `superadmin-product-usage-${duration}-${new Date().toISOString().slice(0, 10)}.csv`,
        [
          'Product ID',
          'Product Name',
          'Status',
          'Total Tenants',
          'Active Tenants',
          'Inactive Tenants',
          'Suspended Tenants',
          'Active Subscriptions',
          'Trial Subscriptions',
          'Expired Subscriptions',
          'Cancelled Subscriptions',
          'Missing Subscriptions',
          'Allocated Users',
          'Allocated Storage (GB)',
          'API Requests',
          'Success Rate (%)',
          'Failure Rate (%)',
          'Avg Latency (ms)',
          'P95 Latency (ms)',
          'Monitoring Status',
        ],
        productList.map((p) => [
          p.Product_Id,
          p.Product_Name,
          p.Product_Status,
          p.Total_Tenants,
          p.Active_Tenants,
          p.Inactive_Tenants,
          p.Suspended_Tenants,
          p.Active_Subscriptions,
          p.Trial_Subscriptions,
          p.Expired_Subscriptions,
          p.Cancelled_Subscriptions,
          p.Missing_Subscriptions,
          p.Total_Allocated_Users,
          p.Total_Allocated_Storage,
          p.Total_API_Requests ?? 'N/A',
          p.Success_Rate ?? 'N/A',
          p.Failure_Rate ?? 'N/A',
          p.Average_Response_Time_ms ?? 'N/A',
          p.P95_Response_Time_ms ?? 'N/A',
          p.Monitoring_Status,
        ])
      );
    });
    return () => onRegisterExport(null);
  }, [onRegisterExport, productList, duration]);

  const chartData = useMemo(
    () =>
      productList.map((p) => ({
        name: p.Product_Id,
        Tenants: p.Total_Tenants,
        API_Requests: p.Total_API_Requests ?? 0,
      })),
    [productList]
  );

  const apiTrafficChartData = useMemo(
    () => chartData.filter((d) => d.API_Requests > 0),
    [chartData]
  );

  const dropdownOptions = useMemo(() => {
    if (products.length > 0) return products;
    return productList.map((p) => ({
      Product_Id: p.Product_Id,
      Product_Name: p.Product_Name,
    }));
  }, [products, productList]);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (duration === 'custom') {
      if (!startDateInput || !endDateInput) {
        toast.error('Select both From Date and To Date.');
        return;
      }
      if (startDateInput > endDateInput) {
        toast.error('From Date cannot be after To Date.');
        return;
      }
      setAppliedStartDate(startDateInput);
      setAppliedEndDate(endDateInput);
    }
    setAppliedSearch(searchInput.trim());
    setCurrentPage(1);
  };

  const handleReset = () => {
    const defaultStart = getDaysAgoIsoDate(7);
    const defaultEnd = getTodayIsoDate();
    setSelectedProduct('all');
    setDuration('24h');
    setStartDateInput(defaultStart);
    setEndDateInput(defaultEnd);
    setAppliedStartDate(defaultStart);
    setAppliedEndDate(defaultEnd);
    setSearchInput('');
    setAppliedSearch('');
    setCurrentPage(1);
  };

  const todayIso = getTodayIsoDate();

  return (
    <div className="space-y-4">
      {/* Valid Filter Bar */}
      <form
        onSubmit={handleApply}
        className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-sm"
      >
        <div className="flex flex-wrap xl:flex-nowrap items-end gap-3">
          <div className="w-full sm:flex-1 min-w-[180px]">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Search Product
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Product name or code..."
                className="w-full h-9 rounded-lg border border-gray-200 pl-9 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
              />
            </div>
          </div>

          <div className="w-full sm:w-[calc(50%-6px)] lg:flex-1 min-w-[165px]">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Product
            </label>
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 pr-7 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
            >
              <option value="all">All Products</option>
              {dropdownOptions.map((p) => (
                <option key={p.Product_Id} value={p.Product_Id}>
                  {p.Product_Name} ({p.Product_Id})
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-[calc(50%-6px)] lg:flex-1 min-w-[165px]">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              API Metrics Duration
            </label>
            <select
              value={duration}
              onChange={(e) => {
                const next = e.target.value as ApiDuration;
                setDuration(next);
              }}
              className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 pr-7 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
            >
              <option value="1h">Last 1 Hour</option>
              <option value="24h">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </div>

          {duration === 'custom' && (
            <>
              <div className="w-[calc(50%-6px)] sm:w-[148px] shrink-0">
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={startDateInput}
                  max={endDateInput || todayIso}
                  onChange={(e) => setStartDateInput(e.target.value)}
                  className="w-full h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
                />
              </div>
              <div className="w-[calc(50%-6px)] sm:w-[148px] shrink-0">
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={endDateInput}
                  min={startDateInput}
                  max={todayIso}
                  onChange={(e) => setEndDateInput(e.target.value)}
                  className="w-full h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
                />
              </div>
            </>
          )}

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <Button
              type="submit"
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white h-9 px-4 flex-1 sm:flex-initial"
            >
              <Filter className="w-3.5 h-3.5 mr-1.5" />
              Apply
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              className="h-9 px-3.5 border-gray-200 text-gray-600"
            >
              Reset
            </Button>
          </div>
        </div>
      </form>

      {loading ? (
        <UsageLoadingState rows={2} />
      ) : error ? (
        <UsageErrorState
          title="Product Usage failed to load"
          message={error}
          onRetry={() => loadData(true)}
        />
      ) : data ? (
        <>
          {/* Compact Summary Bar + Section Pill Switcher */}
          <div className="bg-white rounded-xl border border-gray-200 px-4 py-3 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                <Boxes className="w-4 h-4 text-[#6222cc]" />
                <strong className="text-gray-900">
                  {formatNumber(matchedSearchCodes !== null ? productList.length : data.Total_Products)}
                </strong>{' '}
                Products (
                {formatNumber(
                  matchedSearchCodes !== null
                    ? productList.filter((p) => p.Product_Status === 'Active').length
                    : data.Active_Products
                )}{' '}
                Active)
              </span>
              <span className="text-gray-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                <Building2 className="w-4 h-4 text-blue-600" />
                <strong className="text-gray-900">
                  {formatNumber(
                    matchedSearchCodes !== null
                      ? productList.reduce((acc, p) => acc + p.Total_Tenants, 0)
                      : data.Total_Tenants
                  )}
                </strong>{' '}
                Mapped Tenants
              </span>
              <span className="text-gray-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                <Users className="w-4 h-4 text-emerald-600" />
                <strong className="text-gray-900">
                  {formatNumber(
                    matchedSearchCodes !== null
                      ? productList.reduce((acc, p) => acc + p.Total_Allocated_Users, 0)
                      : data.Total_Allocated_Users
                  )}
                </strong>{' '}
                Seats
              </span>
              <span className="text-gray-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                <Database className="w-4 h-4 text-amber-600" />
                <strong className="text-gray-900">
                  {formatStorageGb(
                    matchedSearchCodes !== null
                      ? productList.reduce((acc, p) => acc + p.Total_Allocated_Storage, 0)
                      : data.Total_Allocated_Storage
                  )}
                </strong>
              </span>
              {(matchedSearchCodes !== null
                ? productList.reduce((acc, p) => acc + p.Missing_Subscriptions, 0)
                : data.Missing_Subscriptions) > 0 && (
                <>
                  <span className="text-gray-300">|</span>
                  <span className="inline-flex items-center gap-1 text-rose-700 font-medium">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {formatNumber(
                      matchedSearchCodes !== null
                        ? productList.reduce((acc, p) => acc + p.Missing_Subscriptions, 0)
                        : data.Missing_Subscriptions
                    )}{' '}
                    Unmapped
                  </span>
                </>
              )}
            </div>

            <SectionPillTabs<ProductSection>
              value={activeSection}
              onChange={setActiveSection}
              options={[
                { id: 'table', label: 'Product Breakdown', count: productList.length },
                { id: 'charts', label: 'Comparison Charts' },
              ]}
            />
          </div>

          {activeSection === 'table' && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">Product Breakdown</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Subscription status counts, allocated entitlements, and Prometheus API SLA ({activeWindowLabel})
                  </p>
                </div>
                <span className="text-xs font-medium text-gray-500">
                  {formatNumber(productList.length)} products
                </span>
              </div>

              {paginatedProducts.length === 0 ? (
                <UsageEmptyState
                  title="No products found"
                  description="Try clearing the search query or selecting All Products."
                />
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-50/80 border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                          <th className="py-2.5 px-4">Product</th>
                          <th className="py-2.5 px-4">Status</th>
                          <th className="py-2.5 px-4 text-right">Tenants</th>
                          <th className="py-2.5 px-4 text-right">Subscriptions</th>
                          <th className="py-2.5 px-4 text-right">Quota (Seats / Storage)</th>
                          <th className="py-2.5 px-4 text-right">
                            API Req ({duration === 'custom' ? 'Custom' : duration})
                          </th>
                          <th className="py-2.5 px-4 text-right">Success / Fail</th>
                          <th
                            className="py-2.5 px-4 text-right"
                            title="Average API response speed and time within which 95% of requests finish"
                          >
                            Response Time
                          </th>
                          <th className="py-2.5 px-4">Telemetry</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-xs">
                        {paginatedProducts.map((item) => (
                          <tr key={item.Product_Id} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-4">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${getProductBadgeStyle(
                                  item.Product_Name || item.Product_Id
                                )}`}
                              >
                                {item.Product_Name}
                              </span>
                              <div className="text-[11px] text-gray-500 mt-0.5 font-mono">
                                {item.Product_Id} • {formatPercent(item.Tenant_Distribution_Percentage)} share
                              </div>
                            </td>
                            <td className="py-2.5 px-4">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                                  item.Product_Status === 'Active'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                {item.Product_Status}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <div className="font-semibold text-gray-900">
                                {formatNumber(item.Total_Tenants)}
                              </div>
                              <div className="text-[11px] text-gray-500">
                                {formatNumber(item.Active_Tenants)} active
                                {item.Suspended_Tenants > 0
                                  ? ` • ${formatNumber(item.Suspended_Tenants)} suspended`
                                  : ''}
                              </div>
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              {item.Active_Subscriptions === 0 &&
                              item.Trial_Subscriptions === 0 &&
                              item.Expired_Subscriptions === 0 &&
                              item.Cancelled_Subscriptions === 0 &&
                              item.Missing_Subscriptions === 0 ? (
                                <span className="text-gray-400">—</span>
                              ) : (
                                <div className="flex flex-col items-end gap-0.5">
                                  <div className="flex flex-wrap justify-end gap-1 text-[11px]">
                                    {item.Active_Subscriptions > 0 && (
                                      <span className="text-emerald-700 font-semibold">
                                        {item.Active_Subscriptions} active
                                      </span>
                                    )}
                                    {item.Trial_Subscriptions > 0 && (
                                      <span className="text-blue-600 font-medium">
                                        {item.Trial_Subscriptions} trial
                                      </span>
                                    )}
                                    {item.Expired_Subscriptions > 0 && (
                                      <span className="text-amber-600 font-medium">
                                        {item.Expired_Subscriptions} expired
                                      </span>
                                    )}
                                    {item.Cancelled_Subscriptions > 0 && (
                                      <span className="text-slate-600 font-medium">
                                        {item.Cancelled_Subscriptions} cancelled
                                      </span>
                                    )}
                                  </div>
                                  {item.Missing_Subscriptions > 0 && (
                                    <span className="text-[10px] text-rose-600 font-medium">
                                      {item.Missing_Subscriptions} unmapped
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <div className="font-semibold text-gray-900">
                                {formatNumber(item.Total_Allocated_Users)} seats
                              </div>
                              <div className="text-[11px] text-gray-500">
                                {formatStorageGb(item.Total_Allocated_Storage)}
                              </div>
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              {item.Total_API_Requests != null ? (
                                <>
                                  <div className="font-semibold text-gray-900">
                                    {formatCompactNumber(item.Total_API_Requests)}
                                  </div>
                                  <div className="text-[11px] text-gray-500">
                                    {formatNumber(item.Successful_API_Requests, '0')} ok •{' '}
                                    {formatNumber(item.Failed_API_Requests, '0')} fail
                                  </div>
                                </>
                              ) : (
                                <span className="text-gray-400">—</span>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              {item.Success_Rate != null ? (
                                <>
                                  <div className="text-emerald-700 font-medium">
                                    {formatPercent(item.Success_Rate)}
                                  </div>
                                  <div className="text-[11px] text-rose-600">
                                    {formatPercent(item.Failure_Rate, '0%')} fail
                                  </div>
                                </>
                              ) : (
                                <span className="text-gray-400">—</span>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-right text-gray-700">
                              {item.Average_Response_Time_ms != null ? (
                                <>
                                  <div className="font-medium text-gray-900">
                                    Avg: {formatMs(item.Average_Response_Time_ms)}
                                  </div>
                                  {item.P95_Response_Time_ms != null && (
                                    <div
                                      className="text-[11px] text-gray-500"
                                      title="95% of API calls completed within this response time"
                                    >
                                      95% under: {formatMs(item.P95_Response_Time_ms)}
                                    </div>
                                  )}
                                </>
                              ) : (
                                <span className="text-gray-400">—</span>
                              )}
                            </td>
                            <td className="py-2.5 px-4">
                              <MonitoringStatusBadge status={item.Monitoring_Status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {productList.length > PAGE_SIZE && (
                    <PaginationBar
                      totalItems={productList.length}
                      pageSize={PAGE_SIZE}
                      currentPage={currentPage}
                      onPageChange={setCurrentPage}
                      itemLabel="products"
                    />
                  )}
                </>
              )}
            </div>
          )}

          {activeSection === 'charts' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                <div className="mb-3">
                  <h3 className="text-sm font-semibold text-gray-900">Tenants per Product</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Provisioned tenant footprint by product code
                  </p>
                </div>
                {chartData.length === 0 ? (
                  <UsageEmptyState title="No products to chart" />
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis
                          dataKey="name"
                          interval={0}
                          tick={{ fontSize: 11, fill: '#64748b' }}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                        <Tooltip
                          formatter={(val) => [formatNumber(Number(val ?? 0)), 'Tenants']}
                        />
                        <Bar
                          dataKey="Tenants"
                          fill="#6222cc"
                          maxBarSize={42}
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">
                      API Requests by Product ({activeWindowLabel})
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Live Prometheus traffic volume across services
                    </p>
                  </div>
                  <Activity className="w-4 h-4 text-[#6222cc]" />
                </div>
                {apiTrafficChartData.length === 0 ? (
                  <UsageEmptyState
                    title={`No API requests recorded (${activeWindowLabel})`}
                    description="Try selecting a longer duration window or generate traffic on product backends."
                  />
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={apiTrafficChartData}
                        margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis
                          dataKey="name"
                          interval={0}
                          tick={{ fontSize: 11, fill: '#64748b' }}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                        <Tooltip
                          formatter={(val) => [formatNumber(Number(val ?? 0)), 'API Requests']}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar
                          dataKey="API_Requests"
                          name="API Requests"
                          fill="#2563eb"
                          maxBarSize={42}
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
