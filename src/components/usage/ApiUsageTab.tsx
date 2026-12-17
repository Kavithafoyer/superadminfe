'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  Filter,
  Gauge,
  Search,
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
  ApiUsageOverviewResponse,
  getApiUsageOverview,
} from '@/service/api/usageApi';
import {
  PaginationBar,
  ProductOption,
  SectionPillTabs,
  UsageEmptyState,
  UsageErrorState,
  UsageLoadingState,
} from './UsageShared';
import {
  exportRowsToCsv,
  formatMs,
  formatNumber,
  formatPercent,
  getDaysAgoIsoDate,
  getTodayIsoDate,
} from './usageUtils';

interface ApiUsageTabProps {
  products: ProductOption[];
  onRegisterExport: (exporter: (() => void) | null) => void;
  refreshSignal: number;
}

type ApiSection = 'overview' | 'breakdown';
const ROUTE_PAGE_SIZE = 10;
const BREAKDOWN_PAGE_SIZE = 10;

/**
 * API Usage tab powered by `GET superadmin/APIUsageOverview/`.
 * Uses compact summary bar + section pills + paginated routes/tables to avoid whole-page scrolling.
 */
export function ApiUsageTab({
  products,
  onRegisterExport,
  refreshSignal,
}: ApiUsageTabProps) {
  const [duration, setDuration] = useState<ApiDuration>('1h');
  const [appliedDuration, setAppliedDuration] = useState<ApiDuration>('1h');
  const [startDateInput, setStartDateInput] = useState<string>(() => getDaysAgoIsoDate(7));
  const [endDateInput, setEndDateInput] = useState<string>(() => getTodayIsoDate());
  const [appliedStartDate, setAppliedStartDate] = useState<string>(() => getDaysAgoIsoDate(7));
  const [appliedEndDate, setAppliedEndDate] = useState<string>(() => getTodayIsoDate());
  const [selectedProduct, setSelectedProduct] = useState<string>('all');
  const [routeSearch, setRouteSearch] = useState<string>('');
  const [activeSection, setActiveSection] = useState<ApiSection>('overview');
  const [routePage, setRoutePage] = useState<number>(1);
  const [breakdownPage, setBreakdownPage] = useState<number>(1);

  const [data, setData] = useState<ApiUsageOverviewResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const activeWindowLabel = data?.Duration ?? '';

  const loadData = useCallback(
    async (force = false, isCancelled?: () => boolean) => {
      setLoading(true);
      setError(null);
      try {
        const res = await getApiUsageOverview(
          {
            duration: appliedDuration,
            Product_Id: selectedProduct !== 'all' ? selectedProduct : undefined,
            start_date: appliedDuration === 'custom' ? appliedStartDate : undefined,
            end_date: appliedDuration === 'custom' ? appliedEndDate : undefined,
          },
          { force }
        );
        if (res.Status !== 'Success' || !Array.isArray(res.Product_Breakdown) || !Array.isArray(res.Top_API_Routes)) {
          throw new Error('The API returned an invalid API Usage response.');
        }
        if (!isCancelled?.()) {
          setData(res);
          setRoutePage(1);
          setBreakdownPage(1);
        }
      } catch (err) {
        if (!isCancelled?.()) {
          setError(
            err instanceof Error ? err.message : 'Failed to load API Usage telemetry.'
          );
        }
      } finally {
        if (!isCancelled?.()) {
          setLoading(false);
        }
      }
    },
    [appliedDuration, appliedStartDate, appliedEndDate, selectedProduct]
  );

  useEffect(() => {
    let cancelled = false;
    loadData(false, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadData, refreshSignal]);

  const productOptions = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => map.set(p.Product_Id, p.Product_Name));
    (data?.Product_Breakdown ?? []).forEach((b) => {
      if (!map.has(b.Product_Id)) {
        map.set(b.Product_Id, b.Product_Id);
      }
    });
    return Array.from(map.entries()).map(([Product_Id, Product_Name]) => ({
      Product_Id,
      Product_Name,
    }));
  }, [products, data]);

  const filteredRoutes = useMemo(() => {
    const routes = data?.Top_API_Routes ?? [];
    const q = routeSearch.trim().toLowerCase();
    if (!q) return routes;
    return routes.filter((r) => r.Route.toLowerCase().includes(q));
  }, [data, routeSearch]);

  const paginatedRoutes = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredRoutes.length / ROUTE_PAGE_SIZE));
    const safePage = Math.min(routePage, totalPages);
    const start = (safePage - 1) * ROUTE_PAGE_SIZE;
    return filteredRoutes.slice(start, start + ROUTE_PAGE_SIZE);
  }, [filteredRoutes, routePage]);

  const breakdown = useMemo(() => data?.Product_Breakdown ?? [], [data]);
  const paginatedBreakdown = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(breakdown.length / BREAKDOWN_PAGE_SIZE));
    const safePage = Math.min(breakdownPage, totalPages);
    const start = (safePage - 1) * BREAKDOWN_PAGE_SIZE;
    return breakdown.slice(start, start + BREAKDOWN_PAGE_SIZE);
  }, [breakdown, breakdownPage]);

  const chartData = useMemo(
    () =>
      breakdown.map((b) => ({
        Product: b.Product_Id,
        Successful: b.Successful_API_Requests,
        Failed: b.Failed_API_Requests,
        Other: b.Other_API_Requests,
      })),
    [breakdown]
  );

  useEffect(() => {
    if (loading || error || !data || (breakdown.length === 0 && filteredRoutes.length === 0)) return;
    onRegisterExport(() => {
      const scope = data.Product_Id || 'all-products';
      const window = data.Duration.replaceAll(' ', '-');
      if (breakdown.length > 0) {
        exportRowsToCsv(
          `superadmin-api-usage-${scope}-${window}-${new Date()
            .toISOString()
            .slice(0, 10)}.csv`,
          [
            'Product ID',
            'Metric Source',
            'Total Requests',
            'Successful Requests',
            'Failed Requests',
            'Other HTTP Responses',
            'Success Rate (%)',
            'Failure Rate (%)',
            'Avg Response Time (ms)',
            'P95 Response Time (ms)',
          ],
          breakdown.map((b) => [
            b.Product_Id,
            b.Metric_Source,
            b.Total_API_Requests,
            b.Successful_API_Requests,
            b.Failed_API_Requests,
            b.Other_API_Requests ?? 'N/A',
            b.Success_Rate ?? 'N/A',
            b.Failure_Rate ?? 'N/A',
            b.Average_Response_Time_ms ?? 'N/A',
            b.P95_Response_Time_ms ?? 'N/A',
          ])
        );
        return;
      }
      exportRowsToCsv(
        `superadmin-api-routes-${scope}-${window}-${new Date()
          .toISOString()
          .slice(0, 10)}.csv`,
        ['Route', 'Total Requests'],
        filteredRoutes.map((r) => [r.Route, r.Total_Requests])
      );
    });
    return () => onRegisterExport(null);
  }, [onRegisterExport, breakdown, filteredRoutes, data, loading, error]);

  const handleApplyCustom = () => {
    if (duration === 'custom') {
      if (!startDateInput || !endDateInput) {
        toast.error('Select both From Date and To Date.');
        return;
      }
      if (startDateInput > endDateInput) {
        toast.error('From Date cannot be after To Date.');
        return;
      }
      if (appliedDuration !== 'custom' || appliedStartDate !== startDateInput || appliedEndDate !== endDateInput) {
        setAppliedStartDate(startDateInput);
        setAppliedEndDate(endDateInput);
        setAppliedDuration('custom');
        return;
      }
    }
    loadData(true);
  };

  const handleReset = () => {
    const defaultStart = getDaysAgoIsoDate(7);
    const defaultEnd = getTodayIsoDate();
    setDuration('1h');
    setAppliedDuration('1h');
    setStartDateInput(defaultStart);
    setEndDateInput(defaultEnd);
    setAppliedStartDate(defaultStart);
    setAppliedEndDate(defaultEnd);
    setSelectedProduct('all');
    setRouteSearch('');
    setRoutePage(1);
    setBreakdownPage(1);
  };

  const todayIso = getTodayIsoDate();

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-sm">
        <div className="flex flex-wrap xl:flex-nowrap items-end gap-3">
          <div className="w-full sm:flex-1 min-w-[180px]">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Search Routes
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={routeSearch}
                onChange={(e) => {
                  setRouteSearch(e.target.value);
                  setRoutePage(1);
                }}
                placeholder="Filter by URL path..."
                className="w-full h-9 rounded-lg border border-gray-200 pl-9 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
              />
            </div>
          </div>

          <div className="w-full sm:w-[calc(50%-6px)] lg:flex-1 min-w-[165px]">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Product
            </label>
            <select
              aria-label="Product"
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 pr-7 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
            >
              <option value="all">All Products</option>
              {productOptions.map((p) => (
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
              aria-label="API Metrics Duration"
              value={duration}
              onChange={(e) => {
                const next = e.target.value as ApiDuration;
                setDuration(next);
                if (next !== 'custom') setAppliedDuration(next);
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
                  aria-label="From Date"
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
                  aria-label="To Date"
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
              type="button"
              onClick={handleApplyCustom}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white h-9 px-4 flex-1 sm:flex-initial"
            >
              <Filter className="w-3.5 h-3.5 mr-1.5" />
              {duration === 'custom' ? 'Apply' : 'Refresh'}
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
      </div>

      {loading ? (
        <UsageLoadingState rows={2} />
      ) : error ? (
        <UsageErrorState
          title="Prometheus API Telemetry Unavailable"
          message={error}
          onRetry={() => loadData(true)}
        />
      ) : data ? (
        <>
          <div className="bg-white rounded-xl border border-gray-200 px-4 py-3 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                <Activity className="w-4 h-4 text-[#6222cc]" />
                Requests ({activeWindowLabel}):{' '}
                <strong className="text-gray-900">
                  {formatNumber(data.Total_API_Requests)}
                </strong>
                {data.Successful_API_Requests != null && data.Failed_API_Requests != null && (
                  <span className="text-gray-500">
                    ({formatNumber(data.Successful_API_Requests)} ok /{' '}
                    {formatNumber(data.Failed_API_Requests)} fail
                    {(data.Other_API_Requests ?? 0) > 0 && ` / ${formatNumber(data.Other_API_Requests)} other`})
                  </span>
                )}
              </span>
              <span className="text-gray-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                Success: <strong>{formatPercent(data.Success_Rate, '—')}</strong>
              </span>
              <span className="text-gray-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                <Clock className="w-4 h-4 text-blue-600" />
                Avg Response:{' '}
                <strong className="text-gray-900">
                  {formatMs(data.Average_Response_Time_ms, '—')}
                </strong>
              </span>
              <span className="text-gray-300">|</span>
              <span
                className="inline-flex items-center gap-1.5 font-medium text-gray-700"
                title="95% of requests completed within this response time"
              >
                <Gauge className="w-4 h-4 text-amber-600" />
                95% Under:{' '}
                <strong className="text-gray-900">
                  {formatMs(data.P95_Response_Time_ms, '—')}
                </strong>
              </span>
            </div>

            <SectionPillTabs<ApiSection>
              value={activeSection}
              onChange={setActiveSection}
              options={[
                { id: 'overview', label: 'Traffic & Top Routes', count: filteredRoutes.length },
                { id: 'breakdown', label: 'Product Performance Table', count: breakdown.length },
              ]}
            />
          </div>

          {activeSection === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-6 bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                <div className="mb-3">
                  <h3 className="text-sm font-semibold text-gray-900">
                    Successful vs Failed Requests by Product
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    HTTP 2xx, 4xx/5xx, and other responses ({activeWindowLabel})
                  </p>
                </div>
                {chartData.length === 0 ? (
                  <UsageEmptyState
                    title="No API requests in this window"
                    description="No Prometheus API request samples were found for the selected filter."
                  />
                ) : (
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis
                          dataKey="Product"
                          interval={0}
                          tick={{ fontSize: 11, fill: '#64748b' }}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                        <Tooltip
                          formatter={(val) => [formatNumber(typeof val === 'number' ? val : null), 'Requests']}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar
                          dataKey="Successful"
                          stackId="req"
                          fill="#059669"
                          maxBarSize={42}
                          radius={[0, 0, 0, 0]}
                        />
                        <Bar
                          dataKey="Failed"
                          stackId="req"
                          fill="#e11d48"
                          maxBarSize={42}
                        />
                        <Bar dataKey="Other" stackId="req" fill="#64748b" maxBarSize={42} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="lg:col-span-6 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">
                      Top API Routes ({activeWindowLabel})
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Highest-volume endpoint paths scraped from Prometheus
                    </p>
                  </div>
                  <span className="text-xs text-gray-500">
                    {formatNumber(filteredRoutes.length)} routes
                  </span>
                </div>

                {paginatedRoutes.length === 0 ? (
                  <UsageEmptyState
                    title="No route telemetry recorded"
                    description="Try increasing the duration window or clearing the route filter."
                  />
                ) : (
                  <>
                    <div className="p-4 space-y-2.5">
                      {paginatedRoutes.map((route) => {
                        const maxReq = filteredRoutes[0]?.Total_Requests || 1;
                        const widthPct = Math.max(
                          4,
                          Math.min(100, (route.Total_Requests / maxReq) * 100)
                        );
                        return (
                          <div
                            key={route.Route}
                            className="p-2.5 rounded-lg border border-gray-100 bg-slate-50/60"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                              <span
                                className="font-mono text-gray-800 truncate"
                                title={route.Route}
                              >
                                {route.Route}
                              </span>
                              <span className="font-semibold text-gray-900 shrink-0">
                                {formatNumber(route.Total_Requests)} req
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#6222cc]"
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {filteredRoutes.length > ROUTE_PAGE_SIZE && (
                      <PaginationBar
                        totalItems={filteredRoutes.length}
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
          )}

          {activeSection === 'breakdown' && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">
                    Product API Performance Breakdown
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Prometheus request counts and response times by product
                  </p>
                </div>
                <span className="text-xs text-gray-500">
                  {formatNumber(breakdown.length)} products
                </span>
              </div>

              {paginatedBreakdown.length === 0 ? (
                <UsageEmptyState
                  title="No product API metrics found"
                  description="Send requests to instrumented product backends or widen the duration window."
                />
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-50/80 border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                          <th className="py-2.5 px-4">Product</th>
                          <th className="py-2.5 px-4">Metric Source</th>
                          <th className="py-2.5 px-4 text-right">Total Req</th>
                          <th className="py-2.5 px-4 text-right">Success Req</th>
                          <th className="py-2.5 px-4 text-right">Failed Req</th>
                          <th className="py-2.5 px-4 text-right">Other Responses</th>
                          <th className="py-2.5 px-4 text-right">Success Rate</th>
                          <th className="py-2.5 px-4 text-right">Failure Rate</th>
                          <th className="py-2.5 px-4 text-right">Avg Response</th>
                          <th
                            className="py-2.5 px-4 text-right"
                            title="95% of API calls finished within this response time"
                          >
                            95% Under
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-xs">
                        {paginatedBreakdown.map((row) => (
                          <tr
                            key={`${row.Product_Id}-${row.Metric_Source}`}
                            className="hover:bg-slate-50/70"
                          >
                            <td className="py-2.5 px-4">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${getProductBadgeStyle(
                                  row.Product_Id
                                )}`}
                              >
                                {row.Product_Id}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 font-mono text-[11px] text-gray-600">
                              {row.Metric_Source}
                            </td>
                            <td className="py-2.5 px-4 text-right font-semibold text-gray-900">
                              {formatNumber(row.Total_API_Requests)}
                            </td>
                            <td className="py-2.5 px-4 text-right text-emerald-700 font-medium">
                              {formatNumber(row.Successful_API_Requests)}
                            </td>
                            <td className="py-2.5 px-4 text-right text-rose-600 font-medium">
                              {formatNumber(row.Failed_API_Requests)}
                            </td>
                            <td className="py-2.5 px-4 text-right text-gray-700">
                              {formatNumber(row.Other_API_Requests)}
                            </td>
                            <td className="py-2.5 px-4 text-right text-emerald-700 font-semibold">
                              {formatPercent(row.Success_Rate, '—')}
                            </td>
                            <td className="py-2.5 px-4 text-right text-rose-600 font-semibold">
                              {formatPercent(row.Failure_Rate, '—')}
                            </td>
                            <td className="py-2.5 px-4 text-right text-gray-700">
                              {formatMs(row.Average_Response_Time_ms, '—')}
                            </td>
                            <td className="py-2.5 px-4 text-right text-gray-700">
                              {formatMs(row.P95_Response_Time_ms, '—')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {breakdown.length > BREAKDOWN_PAGE_SIZE && (
                    <PaginationBar
                      totalItems={breakdown.length}
                      pageSize={BREAKDOWN_PAGE_SIZE}
                      currentPage={breakdownPage}
                      onPageChange={setBreakdownPage}
                      itemLabel="products"
                    />
                  )}
                </>
              )}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
