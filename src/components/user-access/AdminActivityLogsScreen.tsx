'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  Eye,
  FileDown,
  Filter,
  KeyRound,
  Loader2,
  LogIn,
  Pencil,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { extractTicketApiError } from '@/service/api/ticketManagementApi';
import {
  AdminActivityLogItem,
  AdminActivityQueryParams,
  useGetAdminActivityByModuleQuery,
  useGetAdminActivityFilterOptionsQuery,
  useGetAdminActivityLogDashboardQuery,
  useGetAdminActivityLogDetailQuery,
  useGetAdminActivityLogsListQuery,
  useGetAdminActivityTrendQuery,
  useGetRecentCriticalActionsQuery,
} from '@/service/api/adminActivityLogsApi';

const AVATAR_TONES = [
  'bg-purple-100 text-purple-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-sky-100 text-sky-700',
  'bg-indigo-100 text-indigo-700',
];

const DONUT_COLORS = ['#7c3aed', '#2563eb', '#16a34a', '#f59e0b', '#ec4899', '#64748b'];
const DOT_COLORS = ['bg-violet-600', 'bg-blue-600', 'bg-emerald-600', 'bg-amber-500', 'bg-pink-500', 'bg-slate-500'];

function formatIsoDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getDateRangeBounds(rangeKey: string): { From_Date?: string; To_Date?: string; days: number } {
  const today = new Date();
  const toDate = formatIsoDate(today);
  if (rangeKey === 'today') {
    return { From_Date: toDate, To_Date: toDate, days: 1 };
  }
  if (rangeKey === '7d') {
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    return { From_Date: formatIsoDate(start), To_Date: toDate, days: 7 };
  }
  if (rangeKey === '90d') {
    const start = new Date(today);
    start.setDate(start.getDate() - 89);
    return { From_Date: formatIsoDate(start), To_Date: toDate, days: 90 };
  }
  if (rangeKey === '30d') {
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    return { From_Date: formatIsoDate(start), To_Date: toDate, days: 30 };
  }
  return { days: 30 };
}

function getInitials(name?: string | null): string {
  const clean = (name || '').trim();
  if (!clean) return 'SY';
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

function getToneForName(name?: string | null): string {
  const str = name || 'system';
  let sum = 0;
  for (let i = 0; i < str.length; i += 1) sum += str.charCodeAt(i);
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

function getActivityIcon(activity: string): React.ElementType {
  const lower = (activity || '').toLowerCase();
  if (lower.includes('create') || lower.includes('add')) return UserPlus;
  if (lower.includes('update') || lower.includes('modify') || lower.includes('edit')) return Pencil;
  if (lower.includes('revoke') || lower.includes('delete') || lower.includes('remove')) return Trash2;
  if (lower.includes('access') || lower.includes('assign') || lower.includes('role')) return KeyRound;
  if (lower.includes('login')) return LogIn;
  if (lower.includes('export')) return FileDown;
  if (lower.includes('fail') || lower.includes('block')) return XCircle;
  return Settings;
}

function formatTimestamp(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('access') || sessionStorage.getItem('access') || null;
}

export function AdminActivityLogsScreen() {
  // Draft filter inputs
  const [dateRange, setDateRange] = useState('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [activityFilter, setActivityFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [criticalOnly, setCriticalOnly] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Applied filters sent to backend
  const [appliedFilters, setAppliedFilters] = useState<AdminActivityQueryParams>(() => {
    const b = getDateRangeBounds('30d');
    return { From_Date: b.From_Date, To_Date: b.To_Date };
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isExporting, setIsExporting] = useState(false);

  // Modals
  const [detailLogId, setDetailLogId] = useState<number | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const queryParams: AdminActivityQueryParams = useMemo(
    () => ({
      ...appliedFilters,
      search: debouncedSearch || undefined,
      page,
      page_size: pageSize,
    }),
    [appliedFilters, debouncedSearch, page, pageSize],
  );

  const filterSummaryParams: AdminActivityQueryParams = useMemo(
    () => ({
      ...appliedFilters,
      search: debouncedSearch || undefined,
    }),
    [appliedFilters, debouncedSearch],
  );

  const trendDays = useMemo(() => {
    if (dateRange === '7d') return 7;
    if (dateRange === 'today') return 1;
    if (dateRange === '90d') return 90;
    return 30;
  }, [dateRange]);

  const {
    data: dashboardData,
    isLoading: isDashboardLoading,
    isError: isDashboardError,
    refetch: refetchDashboard,
  } = useGetAdminActivityLogDashboardQuery(filterSummaryParams);

  const { data: trendData, isLoading: isTrendLoading } = useGetAdminActivityTrendQuery({ days: trendDays });
  const { data: moduleData, isLoading: isModuleLoading } = useGetAdminActivityByModuleQuery(filterSummaryParams);
  const { data: criticalData, isLoading: isCriticalLoading } = useGetRecentCriticalActionsQuery({ limit: 5 });
  const { data: filterOptions } = useGetAdminActivityFilterOptionsQuery();

  const {
    data: logsData,
    isLoading: isLogsLoading,
    isError: isLogsError,
    error: logsError,
    refetch: refetchLogs,
  } = useGetAdminActivityLogsListQuery(queryParams);

  const { data: detailData, isLoading: isDetailLoading } = useGetAdminActivityLogDetailQuery(
    detailLogId ?? skipToken,
  );

  const logs = logsData?.results || [];
  const totalCount = logsData?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  useEffect(() => {
    setSelectedIds([]);
  }, [page, pageSize, appliedFilters, debouncedSearch]);

  const handleApplyFilters = () => {
    if (dateRange === 'custom') {
      if (customFrom && customTo && customFrom > customTo) {
        toast.error('From Date cannot be greater than To Date.');
        return;
      }
      setAppliedFilters({
        From_Date: customFrom || undefined,
        To_Date: customTo || undefined,
        Activity: activityFilter || undefined,
        User_Id: userFilter || undefined,
        Module: moduleFilter || undefined,
        Status: statusFilter || undefined,
        Is_Critical: criticalOnly || undefined,
      });
    } else {
      const bounds = getDateRangeBounds(dateRange);
      setAppliedFilters({
        From_Date: bounds.From_Date,
        To_Date: bounds.To_Date,
        Activity: activityFilter || undefined,
        User_Id: userFilter || undefined,
        Module: moduleFilter || undefined,
        Status: statusFilter || undefined,
        Is_Critical: criticalOnly || undefined,
      });
    }
    setPage(1);
  };

  const handleResetFilters = () => {
    setDateRange('30d');
    setCustomFrom('');
    setCustomTo('');
    setActivityFilter('');
    setUserFilter('');
    setModuleFilter('');
    setStatusFilter('');
    setCriticalOnly('');
    setSearchInput('');
    setDebouncedSearch('');
    const bounds = getDateRangeBounds('30d');
    setAppliedFilters({ From_Date: bounds.From_Date, To_Date: bounds.To_Date });
    setPage(1);
  };

  const handleShowCriticalOnly = () => {
    setCriticalOnly('true');
    setAppliedFilters((prev) => ({ ...prev, Is_Critical: 'true' }));
    setPage(1);
  };

  const handleToggleAllOnPage = (checked: boolean) => {
    if (checked) {
      setSelectedIds(logs.map((l) => l.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleRow = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleExport = async () => {
    try {
      setIsExporting(true);
      const baseUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
      const qs = new URLSearchParams();
      if (appliedFilters.From_Date) qs.set('From_Date', appliedFilters.From_Date);
      if (appliedFilters.To_Date) qs.set('To_Date', appliedFilters.To_Date);
      if (appliedFilters.Activity) qs.set('Activity', appliedFilters.Activity);
      if (appliedFilters.User_Id) qs.set('User_Id', String(appliedFilters.User_Id));
      if (appliedFilters.Module) qs.set('Module', appliedFilters.Module);
      if (appliedFilters.Status) qs.set('Status', appliedFilters.Status);
      if (appliedFilters.Is_Critical) qs.set('Is_Critical', appliedFilters.Is_Critical);
      if (debouncedSearch) qs.set('search', debouncedSearch);
      if (selectedIds.length > 0) qs.set('ids', selectedIds.join(','));

      const token = getAccessToken();
      const resp = await fetch(`${baseUrl}/superadmin/AdminActivityLogExport/?${qs.toString()}`, {
        method: 'GET',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!resp.ok) {
        const errText = await resp.text();
        throw new Error(errText || `Export failed (${resp.status})`);
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `admin-activity-logs-${formatIsoDate(new Date())}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(
        selectedIds.length > 0
          ? `Exported ${selectedIds.length} selected log(s)`
          : 'Exported filtered activity logs CSV',
      );
    } catch (err: any) {
      toast.error(err?.message || 'Failed to export activity logs.');
    } finally {
      setIsExporting(false);
    }
  };

  // Build SVG sparkline from real trend data
  const trendChart = useMemo(() => {
    const pts = trendData?.Activity_Trend || [];
    if (pts.length === 0) {
      return { linePath: '', areaPath: '', circles: [] as { cx: number; cy: number; date: string; count: number }[] };
    }
    const maxVal = Math.max(1, ...pts.map((p) => p.Total_Activities));
    const width = 280;
    const startX = 10;
    const minY = 12;
    const maxY = 62;
    const step = pts.length > 1 ? width / (pts.length - 1) : 0;

    const coords = pts.map((p, idx) => {
      const cx = pts.length === 1 ? 150 : startX + idx * step;
      const cy = maxY - ((p.Total_Activities / maxVal) * (maxY - minY));
      return { cx: Number(cx.toFixed(1)), cy: Number(cy.toFixed(1)), date: p.Date, count: p.Total_Activities };
    });

    const linePath = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.cx} ${c.cy}`).join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].cx} 68 L ${coords[0].cx} 68 Z`;
    return { linePath, areaPath, circles: coords };
  }, [trendData]);

  // Build SVG donut segments from real module breakdown
  const donutSegments = useMemo(() => {
    const items = (moduleData?.Activity_By_Module || []).slice(0, 6);
    const circumference = 2 * Math.PI * 14; // ~87.96
    let offset = 0;
    return items.map((item, idx) => {
      const segLen = (item.Percentage / 100) * circumference;
      const seg = {
        ...item,
        stroke: DONUT_COLORS[idx % DONUT_COLORS.length],
        dot: DOT_COLORS[idx % DOT_COLORS.length],
        dashArray: `${segLen.toFixed(2)} ${circumference.toFixed(2)}`,
        dashOffset: (-offset).toFixed(2),
      };
      offset += segLen;
      return seg;
    });
  }, [moduleData]);

  const startIndex = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIndex = Math.min(page * pageSize, totalCount);

  return (
    <UserAccessShell
      activeTab="admin-activity-logs"
      title="Admin Activity Logs"
      description="Track and monitor all administrative activities, changes and critical actions in the system."
    >
      {/* Top KPI + Trend Chart Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiTile
            label="Total Activities"
            value={isDashboardLoading ? '...' : isDashboardError ? '—' : (dashboardData?.Total_Activities ?? 0).toLocaleString()}
            icon={ClipboardList}
            tone="purple"
          />
          <KpiTile
            label="Admin Users"
            value={isDashboardLoading ? '...' : isDashboardError ? '—' : (dashboardData?.Admin_Users ?? 0)}
            icon={Users}
            tone="green"
          />
          <KpiTile
            label="Critical Actions"
            value={isDashboardLoading ? '...' : isDashboardError ? '—' : (dashboardData?.Critical_Actions ?? 0)}
            icon={ShieldCheck}
            tone="blue"
          />
          <KpiTile
            label="Failed / Blocked"
            value={isDashboardLoading ? '...' : isDashboardError ? '—' : (dashboardData?.Failed_Blocked ?? 0)}
            icon={AlertTriangle}
            tone="amber"
          />
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-slate-900">
              Activity Trend ({dateRange === 'today' ? 'Today' : dateRange === '7d' ? 'Last 7 Days' : dateRange === '90d' ? 'Last 90 Days' : 'Last 30 Days'})
            </span>
            {isTrendLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />}
          </div>
          {trendChart.circles.length === 0 ? (
            <div className="h-16 flex items-center justify-center text-[11px] text-slate-400">
              No trend data for selected period
            </div>
          ) : (
            <svg viewBox="0 0 300 72" className="w-full h-16">
              <defs>
                <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6222cc" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#6222cc" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <path d={trendChart.areaPath} fill="url(#trendGrad)" />
              <path d={trendChart.linePath} fill="none" stroke="#6222cc" strokeWidth="2" />
              {trendChart.circles.length <= 31 &&
                trendChart.circles.map((c, i) => (
                  <circle key={i} cx={c.cx} cy={c.cy} r="2.2" fill="#ffffff" stroke="#6222cc" strokeWidth="1.5">
                    <title>{`${c.date}: ${c.count} activities`}</title>
                  </circle>
                ))}
            </svg>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3 flex flex-wrap items-center gap-2.5 text-xs">
        <div className="relative w-52">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search user, details, IP..."
            className="h-9 pl-8 text-xs rounded-lg bg-slate-50/70 border-slate-200"
          />
        </div>

        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700"
        >
          <option value="30d">Last 30 Days</option>
          <option value="7d">Last 7 Days</option>
          <option value="today">Today</option>
          <option value="90d">Last 90 Days</option>
          <option value="all">All Time</option>
          <option value="custom">Custom Range</option>
        </select>

        {dateRange === 'custom' && (
          <>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 text-slate-700"
            />
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 text-slate-700"
            />
          </>
        )}

        <select
          value={activityFilter}
          onChange={(e) => setActivityFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700"
        >
          <option value="">All Activities</option>
          {(filterOptions?.Activities || []).map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>

        <select
          value={userFilter}
          onChange={(e) => setUserFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700"
        >
          <option value="">All Admin Users</option>
          {(filterOptions?.Users || []).map((u) => (
            <option key={u.id} value={String(u.id)}>
              {u.name}
            </option>
          ))}
        </select>

        <select
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700"
        >
          <option value="">All Modules</option>
          {(filterOptions?.Modules || []).map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700"
        >
          <option value="">All Status</option>
          <option value="Success">Success</option>
          <option value="Failed">Failed</option>
          <option value="Blocked">Blocked</option>
        </select>

        <select
          value={criticalOnly}
          onChange={(e) => setCriticalOnly(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700"
        >
          <option value="">All Severity</option>
          <option value="true">Critical Only</option>
          <option value="false">Non-Critical</option>
        </select>

        <Button
          type="button"
          size="sm"
          onClick={handleApplyFilters}
          className="h-9 bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5"
        >
          <Filter className="h-3.5 w-3.5" /> Apply Filters
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={handleResetFilters} className="h-9 gap-1.5">
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </Button>
      </div>

      {/* Bottom Grid: Logs Table + Breakdown & Critical Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[#6222cc]" /> Activity Logs ({totalCount.toLocaleString()})
            </h2>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isExporting || totalCount === 0}
                onClick={handleExport}
                className="h-8 text-xs gap-1.5"
              >
                {isExporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                {selectedIds.length > 0 ? `Export Selected (${selectedIds.length})` : 'Export Logs'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSettingsOpen(true)}
                className="h-8 text-xs gap-1.5"
              >
                <Settings className="h-3.5 w-3.5" /> Log Settings
              </Button>
            </div>
          </div>

          {isLogsLoading ? (
            <div className="py-14 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
              Loading activity logs...
            </div>
          ) : isLogsError ? (
            <div className="py-12 text-center space-y-2">
              <AlertCircle className="h-6 w-6 text-rose-500 mx-auto" />
              <p className="text-xs font-medium text-slate-700">
                {extractTicketApiError(logsError, 'Failed to load admin activity logs.')}
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  refetchLogs();
                  refetchDashboard();
                }}
                className="h-8 text-xs"
              >
                Retry
              </Button>
            </div>
          ) : logs.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl space-y-1">
              <ClipboardList className="h-6 w-6 text-slate-300 mx-auto" />
              <p className="text-xs font-medium text-slate-600">No activity logs found for the selected filters.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                    <th className="py-2.5 px-2 w-8">
                      <input
                        type="checkbox"
                        checked={logs.length > 0 && selectedIds.length === logs.length}
                        onChange={(e) => handleToggleAllOnPage(e.target.checked)}
                        className="rounded border-slate-300 accent-[#6222cc]"
                      />
                    </th>
                    <th className="py-2.5 px-2">Timestamp</th>
                    <th className="py-2.5 px-2">User</th>
                    <th className="py-2.5 px-2">Activity</th>
                    <th className="py-2.5 px-2">Module</th>
                    <th className="py-2.5 px-2">Details</th>
                    <th className="py-2.5 px-2">IP Address</th>
                    <th className="py-2.5 px-2">Status</th>
                    <th className="py-2.5 px-2 text-right">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((l) => {
                    const Icon = getActivityIcon(l.Activity);
                    const displayUser = l.User_Name || 'System';
                    return (
                      <tr key={l.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-2">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(l.id)}
                            onChange={() => handleToggleRow(l.id)}
                            className="rounded border-slate-300 accent-[#6222cc]"
                          />
                        </td>
                        <td className="py-2.5 px-2 text-slate-600 whitespace-nowrap">
                          {formatTimestamp(l.Created_Date)}
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                'h-6 w-6 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0',
                                getToneForName(displayUser),
                              )}
                            >
                              {getInitials(displayUser)}
                            </span>
                            <span className="font-semibold text-slate-900 whitespace-nowrap">{displayUser}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                            <Icon className="h-3.5 w-3.5 text-[#6222cc]" /> {l.Activity}
                            {l.Is_Critical && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 text-[9px] font-bold">
                                Critical
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="py-2.5 px-2">
                          <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-semibold whitespace-nowrap">
                            {l.Module}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-slate-600 max-w-xs truncate" title={l.Details || ''}>
                          {l.Details || '-'}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-slate-600 whitespace-nowrap">
                          {l.IP_Address || '-'}
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold',
                              l.Status === 'Success'
                                ? 'bg-emerald-50 text-emerald-700'
                                : l.Status === 'Blocked'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-rose-50 text-rose-700',
                            )}
                          >
                            {l.Status === 'Success' ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : l.Status === 'Blocked' ? (
                              <ShieldAlert className="h-3 w-3" />
                            ) : (
                              <XCircle className="h-3 w-3" />
                            )}
                            {l.Status}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <button
                            type="button"
                            onClick={() => setDetailLogId(l.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#6222cc] hover:bg-purple-50"
                            title="View Audit Details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-7 w-7 p-0"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <span className="px-2 font-medium text-slate-700">
                Page {page} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-7 w-7 p-0"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <span>
                Showing {startIndex}–{endIndex} of {totalCount.toLocaleString()} logs
              </span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="px-2 py-0.5 rounded border border-slate-200 bg-white font-semibold text-slate-700"
              >
                <option value={10}>10 per page</option>
                <option value={25}>25 per page</option>
                <option value={50}>50 per page</option>
              </select>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-4">
          {/* Activity by Module Donut */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ClipboardList className="h-4 w-4 text-[#6222cc]" /> Activity by Module
              </h3>
              {isModuleLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />}
            </div>
            {donutSegments.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">No module activity recorded.</div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="relative h-24 w-24 shrink-0">
                  <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                    <circle cx="18" cy="18" r="14" fill="none" stroke="#e2e8f0" strokeWidth="4" />
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.Module}
                        cx="18"
                        cy="18"
                        r="14"
                        fill="none"
                        stroke={seg.stroke}
                        strokeWidth="4"
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-xs font-bold text-slate-900">
                      {(moduleData?.Total_Activities ?? 0).toLocaleString()}
                    </span>
                    <span className="text-[9px] text-slate-500">Activities</span>
                  </div>
                </div>
                <div className="flex-1 space-y-1 text-[11px]">
                  {donutSegments.map((m) => (
                    <div key={m.Module} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-slate-700 truncate">
                        <span className={cn('h-2 w-2 rounded-full shrink-0', m.dot)} />
                        <span className="truncate">{m.Module}</span>
                      </span>
                      <span className="font-semibold text-slate-900 shrink-0">{m.Percentage}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Recent Critical Actions */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-rose-600" /> Recent Critical Actions
              </h3>
              <button
                type="button"
                onClick={handleShowCriticalOnly}
                className="text-[11px] font-semibold text-[#6222cc] hover:underline"
              >
                View All &rarr;
              </button>
            </div>
            {isCriticalLoading ? (
              <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                Loading...
              </div>
            ) : (criticalData?.Recent_Critical_Actions || []).length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">No critical actions recorded.</div>
            ) : (
              <div className="space-y-2 text-xs">
                {(criticalData?.Recent_Critical_Actions || []).map((c: AdminActivityLogItem) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setDetailLogId(c.id)}
                    className="w-full text-left p-2 rounded-lg bg-rose-50/60 border border-rose-100 hover:bg-rose-50 transition-colors"
                  >
                    <div className="font-semibold text-slate-900 flex items-center gap-1.5 truncate">
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                      <span className="truncate">{c.Activity}: {c.Details || c.Module}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 ml-5">
                      {formatTimestamp(c.Created_Date)} &bull; {c.User_Name || 'System'}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Log Detail Modal */}
      {detailLogId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Audit Log Details</h3>
                <p className="text-xs text-slate-500">Log ID #{detailLogId}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailLogId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isDetailLoading || !detailData ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                Loading log details...
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-xl p-3 border border-slate-200/70">
                  <div>
                    <span className="text-slate-500 block">Timestamp</span>
                    <span className="font-semibold text-slate-900">{formatTimestamp(detailData.Created_Date)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Admin User</span>
                    <span className="font-semibold text-slate-900">{detailData.User_Name || 'System'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Activity / Module</span>
                    <span className="font-semibold text-slate-900">{detailData.Activity} ({detailData.Module})</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">IP Address / Status</span>
                    <span className="font-semibold text-slate-900">
                      {detailData.IP_Address || '-'} &bull; {detailData.Status}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="font-semibold text-slate-700 block mb-1">Details</span>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-700">
                    {detailData.Details || '-'}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="font-semibold text-slate-700 block mb-1">Previous Data (Old)</span>
                    <pre className="p-2.5 rounded-xl bg-slate-900 text-slate-100 text-[11px] overflow-x-auto">
                      {JSON.stringify(detailData.Old_Data || {}, null, 2)}
                    </pre>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700 block mb-1">Updated Data (New)</span>
                    <pre className="p-2.5 rounded-xl bg-slate-900 text-slate-100 text-[11px] overflow-x-auto">
                      {JSON.stringify(detailData.New_Data || {}, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Log Settings Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Audit Log Configuration</h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-slate-600">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span>Audit Trail Retention</span>
                <span className="font-semibold text-slate-900">365 Days (Immutable)</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span>Critical Actions Flagged</span>
                <span className="font-semibold text-slate-900">Role Changes, Revocations, Deletions</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span>CSV Export Formula Protection</span>
                <span className="font-semibold text-emerald-700">Enabled</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span>Organization Isolation</span>
                <span className="font-semibold text-emerald-700">Enforced</span>
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="button" size="sm" onClick={() => setSettingsOpen(false)} className="bg-[#6222cc] text-white">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </UserAccessShell>
  );
}
