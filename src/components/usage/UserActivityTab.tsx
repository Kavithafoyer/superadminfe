'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  Clock,
  Filter,
  LogIn,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { getProductBadgeStyle } from '@/components/Purchase & Activation/purchaseActivationUtils';
import {
  ActivityDuration,
  getTenantUsageOverview,
  getUserActivityOverview,
  UserActivityOverviewResponse,
} from '@/service/api/usageApi';
import {
  MonitoringStatusBadge,
  PaginationBar,
  ProductOption,
  SectionPillTabs,
  TenantOption,
  UsageEmptyState,
  UsageErrorState,
  UsageLoadingState,
} from './UsageShared';
import {
  exportRowsToCsv,
  formatDateTime,
  formatNumber,
  formatShortDate,
} from './usageUtils';

interface UserActivityTabProps {
  products: ProductOption[];
  onRegisterExport: (exporter: (() => void) | null) => void;
  refreshSignal: number;
}

type ActivitySection = 'trends' | 'breakdown' | 'logs';
const TABLE_PAGE_SIZE = 10;

/**
 * User Activity tab powered by `GET superadmin/UserActivityOverview/`.
 * Uses compact summary pills, section tabs, and paginated tables so all views fit without whole-page scrolling.
 */
export function UserActivityTab({
  products,
  onRegisterExport,
  refreshSignal,
}: UserActivityTabProps) {
  const [selectedProduct, setSelectedProduct] = useState<string>('all');
  const [selectedInstanceId, setSelectedInstanceId] = useState<string>('all');
  const [duration, setDuration] = useState<ActivityDuration>('30d');
  const [activeSection, setActiveSection] = useState<ActivitySection>('trends');

  const [tenantSearch, setTenantSearch] = useState<string>('');
  const [tenantPage, setTenantPage] = useState<number>(1);
  const [topUsersPage, setTopUsersPage] = useState<number>(1);
  const [recentPage, setRecentPage] = useState<number>(1);

  const [tenantOptions, setTenantOptions] = useState<TenantOption[]>([]);
  const [data, setData] = useState<UserActivityOverviewResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getTenantUsageOverview()
      .then((res) => {
        if (!cancelled) {
          setTenantOptions(
            res.Tenant_Details.map((t) => ({
              Instance_Id: t.id,
              Tenant_Name: [t.Tenant_Name, t.Tenant_Id && `(${t.Tenant_Id})`].filter(Boolean).join(' ') || t.Domain_Name || `Instance ${t.id}`,
              Product_Id: t.Product_Id,
            }))
          );
        }
      })
      .catch(() => {
        // Relies on Tenant_Activity options if TenantUsageOverview lookup fails.
      });
    return () => {
      cancelled = true;
    };
  }, [refreshSignal]);

  const filteredTenantOptions = useMemo(() => {
    const base =
      tenantOptions.length > 0
        ? tenantOptions
        : (data?.Tenant_Activity ?? []).flatMap((t) => t.Instance_Id == null ? [] : [{
            Instance_Id: t.Instance_Id,
            Tenant_Name: t.Tenant_Name || t.Domain_Name || `Instance ${t.Instance_Id}`,
            Product_Id: t.Product_Id,
          }]);
    if (selectedProduct === 'all') return base;
    return base.filter((t) => t.Product_Id === selectedProduct);
  }, [tenantOptions, data, selectedProduct]);

  const loadData = useCallback(
    async (force = false, isCancelled?: () => boolean) => {
      setLoading(true);
      setError(null);
      try {
        const res = await getUserActivityOverview(
          {
            Product_Id: selectedProduct !== 'all' ? selectedProduct : undefined,
            Instance_Id: selectedInstanceId !== 'all' ? selectedInstanceId : undefined,
            duration,
          },
          { force }
        );
        if (res.Status !== 'Success' || !Array.isArray(res.Recent_Activities)) {
          throw new Error('The API returned an invalid User Activity response.');
        }
        if (!isCancelled?.()) {
          setData(res);
          setTenantPage(1);
          setTopUsersPage(1);
          setRecentPage(1);
        }
      } catch (err) {
        if (!isCancelled?.()) {
          setError(
            err instanceof Error ? err.message : 'Failed to load User Activity metrics.'
          );
        }
      } finally {
        if (!isCancelled?.()) {
          setLoading(false);
        }
      }
    },
    [selectedProduct, selectedInstanceId, duration]
  );

  useEffect(() => {
    let cancelled = false;
    loadData(false, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadData, refreshSignal]);

  useEffect(() => {
    if (loading || error || !data?.Recent_Activities.length) return;
    onRegisterExport(() => {
      const recent = data.Recent_Activities;
      exportRowsToCsv(
        `superadmin-user-activity-${data.Duration}-${new Date().toISOString().slice(0, 10)}.csv`,
        [
          'Instance ID',
          'Tenant ID',
          'Tenant Name',
          'Domain',
          'Product',
          'User ID',
          'Action',
          'Activity Date',
        ],
        recent.map((r) => [
          r.Instance_Id,
          r.Tenant_Id,
          r.Tenant_Name,
          r.Domain_Name,
          r.Product_Name || r.Product_Id,
          r.User_Id,
          r.Action,
          r.Activity_Date,
        ])
      );
    });
    return () => onRegisterExport(null);
  }, [onRegisterExport, data, loading, error]);

  const dailySeries = useMemo(
    () =>
      (data?.Daily_Activity_Trend ?? []).map((pt) => ({
        date: formatShortDate(pt.Date) || pt.Date,
        Active_Users: pt.Active_Users,
      })),
    [data]
  );

  const monthlySeries = useMemo(
    () =>
      (data?.Monthly_Activity_Trend ?? []).map((pt) => ({
        month: pt.Month,
        Active_Users: pt.Active_Users,
      })),
    [data]
  );

  const filteredTenantActivity = useMemo(() => {
    const list = data?.Tenant_Activity ?? [];
    const q = tenantSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (t) =>
        t.Tenant_Name?.toLowerCase().includes(q) ||
        t.Product_Name?.toLowerCase().includes(q) ||
        String(t.Tenant_Id).toLowerCase().includes(q)
    );
  }, [data, tenantSearch]);

  const paginatedTenantActivity = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredTenantActivity.length / TABLE_PAGE_SIZE));
    const safePage = Math.min(tenantPage, totalPages);
    const start = (safePage - 1) * TABLE_PAGE_SIZE;
    return filteredTenantActivity.slice(start, start + TABLE_PAGE_SIZE);
  }, [filteredTenantActivity, tenantPage]);

  const topUsers = useMemo(() => data?.Top_Active_Users ?? [], [data]);
  const paginatedTopUsers = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(topUsers.length / TABLE_PAGE_SIZE));
    const safePage = Math.min(topUsersPage, totalPages);
    const start = (safePage - 1) * TABLE_PAGE_SIZE;
    return topUsers.slice(start, start + TABLE_PAGE_SIZE);
  }, [topUsers, topUsersPage]);

  const recentActivities = useMemo(() => data?.Recent_Activities ?? [], [data]);
  const paginatedRecent = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(recentActivities.length / TABLE_PAGE_SIZE));
    const safePage = Math.min(recentPage, totalPages);
    const start = (safePage - 1) * TABLE_PAGE_SIZE;
    return recentActivities.slice(start, start + TABLE_PAGE_SIZE);
  }, [recentActivities, recentPage]);

  const handleReset = () => {
    setSelectedProduct('all');
    setSelectedInstanceId('all');
    setDuration('30d');
    setTenantSearch('');
    setTenantPage(1);
  };

  return (
    <div className="space-y-4">
      {/* Compact Filter Bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Product
            </label>
            <select
              value={selectedProduct}
              onChange={(e) => {
                setSelectedProduct(e.target.value);
                setSelectedInstanceId('all');
              }}
              className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
            >
              <option value="all">All Products</option>
              {products.map((p) => (
                <option key={p.Product_Id} value={p.Product_Id}>
                  {p.Product_Name} ({p.Product_Id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Tenant Instance
            </label>
            <select
              value={selectedInstanceId}
              onChange={(e) => setSelectedInstanceId(e.target.value)}
              className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
            >
              <option value="all">All Tenant Instances</option>
              {filteredTenantOptions.map((t) => (
                <option key={t.Instance_Id} value={String(t.Instance_Id)}>
                  {t.Tenant_Name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Time Window
            </label>
            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value as ActivityDuration)}
              className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={() => loadData(true)}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white h-9 px-4 flex-1"
            >
              <Filter className="w-3.5 h-3.5 mr-1.5" />
              Refresh
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              className="h-9 px-3 border-gray-200 text-gray-600"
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
          title="User Activity failed to load"
          message={error}
          onRetry={() => loadData(true)}
        />
      ) : data ? (
        <>
          {/* Compact Activity Metrics Summary Ribbon + Section Switcher */}
          <div className="bg-white rounded-xl border border-gray-200 px-4 py-3 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                <UserCheck className="w-4 h-4 text-[#6222cc]" />
                Today <strong className="text-gray-900">{formatNumber(data.Daily_Active_Users)}</strong> •
                Last 7 days <strong className="text-gray-900">{formatNumber(data.Weekly_Active_Users)}</strong> •
                This month <strong className="text-gray-900">{formatNumber(data.Monthly_Active_Users)}</strong>
              </span>
              <span className="text-gray-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                <Users className="w-4 h-4 text-emerald-600" />
                <strong className="text-gray-900">{formatNumber(data.Total_Tracked_Users)}</strong> Tracked users (all time)
              </span>
              <span className="text-gray-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                <Activity className="w-4 h-4 text-blue-600" />
                <strong className="text-gray-900">{formatNumber(data.Period_Activity_Records)}</strong> Events ({data.Duration})
                <span className="text-gray-600">• {formatNumber(data.Total_Login_Records)} logins (all time)</span>
              </span>
              <span className="text-gray-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                <Clock className="w-4 h-4 text-amber-600" />
                Last: <strong className="text-gray-900">{formatDateTime(data.Last_Activity)}</strong>
              </span>
              <MonitoringStatusBadge status={data.Monitoring_Status} />
            </div>

            <SectionPillTabs<ActivitySection>
              value={activeSection}
              onChange={setActiveSection}
              options={[
                { id: 'trends', label: 'Trends & Features' },
                {
                  id: 'breakdown',
                  label: 'Tenant & Product Rollup',
                  count: data.Tenant_Activity.length,
                },
                {
                  id: 'logs',
                  label: 'Users & Activity Log',
                  count: data.Recent_Activities.length,
                },
              ]}
            />
          </div>

          {(data.Monitoring_Status === 'No_Data' ||
            data.Monitoring_Status === 'Stale_Data') && (
            <div className="bg-amber-50/80 border border-amber-200 rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong className="font-semibold">
                  {data.Monitoring_Status.replace(/_/g, ' ')}:
                </strong>{' '}
                {data.Monitoring_Status === 'No_Data'
                  ? 'No user activity logs exist yet for this filter.'
                  : `Latest recorded activity was ${formatDateTime(data.Last_Activity)}.`}
              </span>
            </div>
          )}

          {/* VIEW 1: Trends & Features (Fits 1 viewport cleanly) */}
          {activeSection === 'trends' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-4 bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">Daily Activity Trend</h3>
                    <p className="text-xs text-gray-500">Distinct users per day ({data.Duration})</p>
                  </div>
                  <Calendar className="w-4 h-4 text-[#6222cc]" />
                </div>
                {data.Period_Activity_Records === 0 || dailySeries.length === 0 ? (
                  <UsageEmptyState title="No activity recorded in this period" />
                ) : (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dailySeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                        <defs>
                          <linearGradient id="dauArea" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6222cc" stopOpacity={0.28} />
                            <stop offset="95%" stopColor="#6222cc" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                        <Tooltip
                          formatter={(val) => [formatNumber(typeof val === 'number' ? val : null), 'Active Users']}
                        />
                        <Area
                          type="monotone"
                          dataKey="Active_Users"
                          stroke="#6222cc"
                          strokeWidth={2}
                          fillOpacity={1}
                          fill="url(#dauArea)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="lg:col-span-4 bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">Monthly Activity Trend</h3>
                    <p className="text-xs text-gray-500">Distinct users by month within {data.Duration}</p>
                  </div>
                  <LogIn className="w-4 h-4 text-blue-600" />
                </div>
                {monthlySeries.length === 0 ? (
                  <UsageEmptyState title="No monthly activity points" />
                ) : (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlySeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="month" interval={0} tick={{ fontSize: 10, fill: '#64748b' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                        <Tooltip
                          formatter={(val) => [formatNumber(typeof val === 'number' ? val : null), 'Active Users']}
                        />
                        <Bar dataKey="Active_Users" fill="#2563eb" maxBarSize={42} radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="lg:col-span-4 bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                <h3 className="text-sm font-semibold text-gray-900">Feature Usage</h3>
                <p className="text-xs text-gray-500 mb-3">Top tracked actions in window</p>
                {data.Feature_Usage.length === 0 ? (
                  <UsageEmptyState title="No feature events recorded" />
                ) : (
                  <div className="space-y-3">
                    {data.Feature_Usage.slice(0, 6).map((f) => {
                      const maxVal = data.Feature_Usage[0]?.Total_Actions || 1;
                      const pct = Math.max(4, Math.min(100, (f.Total_Actions / maxVal) * 100));
                      return (
                        <div key={f.action} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-gray-800">{f.action}</span>
                            <span className="font-semibold text-gray-900">
                              {formatNumber(f.Total_Actions)} actions
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#6222cc]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW 2: Tenant & Product Rollup (Paginated, aligned top-to-top) */}
          {activeSection === 'breakdown' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-5 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-gray-100">
                  <h3 className="text-sm font-semibold text-gray-900">Product Activity Rollup</h3>
                  <p className="text-xs text-gray-500">
                    Active users and recorded actions by product
                  </p>
                </div>
                {data.Product_Activity.length === 0 ? (
                  <UsageEmptyState title="No product activity recorded" />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-50/80 border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                          <th className="py-2.5 px-3">Product</th>
                          <th className="py-2.5 px-3 text-right">Tenants</th>
                          <th className="py-2.5 px-3 text-right">Users</th>
                          <th className="py-2.5 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-xs">
                        {data.Product_Activity.map((pa) => (
                          <tr key={pa.Product_Id} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-3">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${getProductBadgeStyle(
                                  pa.Product_Name || pa.Product_Id
                                )}`}
                              >
                                {pa.Product_Name}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right text-gray-700">
                              {formatNumber(pa.Total_Tenants)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-medium">
                              {formatNumber(pa.Active_Users)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-semibold text-[#6222cc]">
                              {formatNumber(pa.Total_Actions)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">Tenant Activity</h3>
                    <p className="text-xs text-gray-500">
                      Per-tenant user engagement ({filteredTenantActivity.length} tenants)
                    </p>
                  </div>
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={tenantSearch}
                      onChange={(e) => {
                        setTenantSearch(e.target.value);
                        setTenantPage(1);
                      }}
                      placeholder="Filter tenant..."
                      className="w-full h-8 rounded-lg border border-gray-200 pl-8 pr-2.5 text-xs text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
                    />
                  </div>
                </div>
                {paginatedTenantActivity.length === 0 ? (
                  <UsageEmptyState title="No matching tenant activity" />
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-gray-50/80 border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                            <th className="py-2.5 px-4">Tenant</th>
                            <th className="py-2.5 px-4">Product</th>
                            <th className="py-2.5 px-4 text-right">Users</th>
                            <th className="py-2.5 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-xs">
                          {paginatedTenantActivity.map((ta) => (
                            <tr key={ta.Instance_Id} className="hover:bg-slate-50/70">
                              <td className="py-2.5 px-4">
                                <div className="font-medium text-gray-900">{ta.Tenant_Name}</div>
                                <div className="text-[11px] text-gray-500">
                                  Last: {formatDateTime(ta.Last_Activity)}
                                </div>
                              </td>
                              <td className="py-2.5 px-4 text-gray-700">{ta.Product_Name}</td>
                              <td className="py-2.5 px-4 text-right font-medium">
                                {formatNumber(ta.Active_Users)}
                              </td>
                              <td className="py-2.5 px-4 text-right font-semibold text-gray-900">
                                {formatNumber(ta.Total_Actions)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <PaginationBar
                      totalItems={filteredTenantActivity.length}
                      pageSize={TABLE_PAGE_SIZE}
                      currentPage={tenantPage}
                      onPageChange={setTenantPage}
                      itemLabel="tenants"
                    />
                  </>
                )}
              </div>
            </div>
          )}

          {/* VIEW 3: Top Active Users & Recent Activity Stream (Paginated side-by-side) */}
          {activeSection === 'logs' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-5 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-gray-100">
                  <h3 className="text-sm font-semibold text-gray-900">Top Active Users</h3>
                  <p className="text-xs text-gray-500">
                    Ranked by tracked actions in window
                  </p>
                </div>
                {paginatedTopUsers.length === 0 ? (
                  <UsageEmptyState title="No top active users recorded" />
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-gray-50/80 border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                            <th className="py-2.5 px-3">User</th>
                            <th className="py-2.5 px-3">Tenant / Product</th>
                            <th className="py-2.5 px-3 text-right">Actions</th>
                            <th className="py-2.5 px-3 text-right">Last Seen</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-xs">
                          {paginatedTopUsers.map((u, idx) => (
                            <tr
                              key={`${u.Instance_Id}-${u.User_Id}-${idx}`}
                              className="hover:bg-slate-50/70"
                            >
                              <td className="py-2.5 px-3 font-mono font-semibold text-[#6222cc]">
                                #{u.User_Id}
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="font-medium text-gray-900">{u.Tenant_Name}</div>
                                <div className="text-[11px] text-gray-500">{u.Product_Name}</div>
                              </td>
                              <td className="py-2.5 px-3 text-right font-semibold text-gray-900">
                                {formatNumber(u.Total_Actions)}
                              </td>
                              <td className="py-2.5 px-3 text-right text-gray-500">
                                {formatDateTime(u.Last_Activity)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <PaginationBar
                      totalItems={topUsers.length}
                      pageSize={TABLE_PAGE_SIZE}
                      currentPage={topUsersPage}
                      onPageChange={setTopUsersPage}
                      itemLabel="users"
                    />
                  </>
                )}
              </div>

              <div className="lg:col-span-7 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">Recent Activity Stream</h3>
                    <p className="text-xs text-gray-500">
                      Latest recorded events in the selected {data.Duration} window
                    </p>
                  </div>
                  <span className="text-xs text-gray-500">
                    {formatNumber(recentActivities.length)} entries
                  </span>
                </div>
                {paginatedRecent.length === 0 ? (
                  <UsageEmptyState title="No recent activities recorded" />
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-gray-50/80 border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                            <th className="py-2.5 px-4">Timestamp</th>
                            <th className="py-2.5 px-4">User ID</th>
                            <th className="py-2.5 px-4">Action</th>
                            <th className="py-2.5 px-4">Tenant</th>
                            <th className="py-2.5 px-4">Product</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-xs">
                          {paginatedRecent.map((act, idx) => (
                            <tr
                              key={`${act.Instance_Id}-${act.User_Id}-${act.Activity_Date}-${idx}`}
                              className="hover:bg-slate-50/70"
                            >
                              <td className="py-2.5 px-4 text-gray-600">
                                {formatDateTime(act.Activity_Date)}
                              </td>
                              <td className="py-2.5 px-4 font-mono text-[#6222cc] font-medium">
                                #{act.User_Id}
                              </td>
                              <td className="py-2.5 px-4">
                                <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-gray-800 font-medium">
                                  {act.Action}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 font-medium text-gray-900">
                                {act.Tenant_Name}
                              </td>
                              <td className="py-2.5 px-4 text-gray-600">{act.Product_Name}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <PaginationBar
                      totalItems={recentActivities.length}
                      pageSize={TABLE_PAGE_SIZE}
                      currentPage={recentPage}
                      onPageChange={setRecentPage}
                      itemLabel="events"
                    />
                  </>
                )}
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
