'use client';

import React, { useState, useMemo } from 'react';
import {
  ClipboardList,
  Users,
  ShieldCheck,
  AlertTriangle,
  Download,
  Settings,
  Filter,
  RotateCcw,
  CheckCircle2,
  XCircle,
  UserPlus,
  Pencil,
  KeyRound,
  LogIn,
  Trash2,
  FileDown,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  X,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  useGetAdminActivityLogsQuery,
  useLazyGetAdminActivityLogByIdQuery,
  useGetAdminActivityLogDashboardQuery,
  useGetAdminActivityTrendQuery,
  useGetAdminActivityByModuleQuery,
  useGetRecentCriticalActionsQuery,
  useGetAdminActivityLogFilterOptionsQuery,
  exportAdminActivityLogsCsv,
  type AdminActivityLogQueryParams,
  type AdminActivityLogRecord,
} from '@/service/api/adminActivityLogsApi';

type DateRangeOption = '30' | '7' | '1' | 'all';

interface FilterState {
  dateRange: DateRangeOption;
  activity: string;
  userId: string;
  module: string;
  status: string;
  isCritical: boolean;
  search: string;
}

const DEFAULT_FILTERS: FilterState = {
  dateRange: '30',
  activity: '',
  userId: '',
  module: '',
  status: '',
  isCritical: false,
  search: '',
};

const AVATAR_TONES = [
  'bg-purple-100 text-purple-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-sky-100 text-sky-700',
  'bg-violet-100 text-violet-700',
  'bg-indigo-100 text-indigo-700',
];

const DONUT_COLORS = [
  { stroke: '#7c3aed', dot: 'bg-violet-600' },
  { stroke: '#2563eb', dot: 'bg-blue-600' },
  { stroke: '#16a34a', dot: 'bg-emerald-600' },
  { stroke: '#f59e0b', dot: 'bg-amber-500' },
  { stroke: '#ec4899', dot: 'bg-pink-500' },
  { stroke: '#0ea5e9', dot: 'bg-sky-500' },
];

function toLocalIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDateRangeParams(dateRange: DateRangeOption): { From_Date?: string; To_Date?: string } {
  if (dateRange === 'all') return {};
  const today = new Date();
  const days = Number(dateRange);
  const start = new Date(today);
  start.setDate(today.getDate() - (days - 1));
  return {
    From_Date: toLocalIsoDate(start),
    To_Date: toLocalIsoDate(today),
  };
}

function toApiParams(filters: FilterState): AdminActivityLogQueryParams {
  const { From_Date, To_Date } = getDateRangeParams(filters.dateRange);
  return {
    From_Date,
    To_Date,
    Activity: filters.activity || undefined,
    User_Id: filters.userId || undefined,
    Module: filters.module || undefined,
    Status: filters.status || undefined,
    Is_Critical: filters.isCritical ? 'true' : undefined,
    search: filters.search.trim() || undefined,
  };
}

function getInitials(name?: string | null): string {
  if (!name) return 'AD';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

function getAvatarTone(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

function getActivityIcon(activity: string): React.ElementType {
  const lower = activity.toLowerCase();
  if (lower.includes('create') || lower.includes('add')) return UserPlus;
  if (lower.includes('update') || lower.includes('edit') || lower.includes('modif')) return Pencil;
  if (lower.includes('delete') || lower.includes('remove')) return Trash2;
  if (lower.includes('failed') || lower.includes('block')) return XCircle;
  if (lower.includes('login')) return LogIn;
  if (lower.includes('export') || lower.includes('download')) return FileDown;
  if (lower.includes('access') || lower.includes('role') || lower.includes('permission')) return KeyRound;
  return ClipboardList;
}

function formatTimestamp(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function buildPageNumbers(current: number, totalPages: number): Array<number | '...'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | '...'> = [1];
  if (current > 3) pages.push('...');
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < totalPages - 2) pages.push('...');
  pages.push(totalPages);
  return pages;
}

export function AdminActivityLogsScreen() {
  const [draftFilters, setDraftFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [detailLog, setDetailLog] = useState<AdminActivityLogRecord | null>(null);

  const filterParams = useMemo(() => toApiParams(appliedFilters), [appliedFilters]);
  const listParams = useMemo(
    () => ({ ...filterParams, page, page_size: pageSize }),
    [filterParams, page, pageSize]
  );

  const trendDays = appliedFilters.dateRange === '7' ? 7 : appliedFilters.dateRange === '1' ? 1 : 30;

  const {
    data: logsData,
    isLoading: isLogsLoading,
    isFetching: isLogsFetching,
    isError: isLogsError,
    refetch: refetchLogs,
  } = useGetAdminActivityLogsQuery(listParams);

  const { data: dashboardData } = useGetAdminActivityLogDashboardQuery(filterParams);
  const { data: trendData } = useGetAdminActivityTrendQuery({ days: trendDays });
  const { data: moduleData } = useGetAdminActivityByModuleQuery(filterParams);
  const { data: criticalData } = useGetRecentCriticalActionsQuery({ limit: 3 });
  const { data: filterOptions } = useGetAdminActivityLogFilterOptionsQuery();

  const [fetchLogDetail, { isFetching: isDetailLoading }] = useLazyGetAdminActivityLogByIdQuery();

  const logs = useMemo(() => logsData?.results ?? [], [logsData]);
  const totalCount = logsData?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startRow = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRow = Math.min(page * pageSize, totalCount);

  const allVisibleSelected =
    logs.length > 0 && logs.every((l) => selectedIds.includes(l.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(logs.map((l) => l.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...logs.map((l) => l.id)])));
    }
  };

  const toggleSelectRow = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleApplyFilters = () => {
    setAppliedFilters(draftFilters);
    setPage(1);
    setSelectedIds([]);
  };

  const handleResetFilters = () => {
    setDraftFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setPage(1);
    setSelectedIds([]);
  };

  const handleViewAllCritical = () => {
    const next: FilterState = { ...draftFilters, isCritical: true };
    setDraftFilters(next);
    setAppliedFilters(next);
    setPage(1);
    setSelectedIds([]);
  };

  const handleOpenDetail = async (log: AdminActivityLogRecord) => {
    setDetailLog(log);
    try {
      const full = await fetchLogDetail(log.id).unwrap();
      setDetailLog(full);
    } catch {
      // Keep the list summary data if detail fetch fails
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const ok = await exportAdminActivityLogsCsv({
        ...filterParams,
        ids: selectedIds.length > 0 ? selectedIds : undefined,
      });
      if (ok) {
        toast.success(
          selectedIds.length > 0
            ? `Exported ${selectedIds.length} selected log(s)`
            : 'Exported activity logs CSV'
        );
      } else {
        toast.error('Failed to export activity logs');
      }
    } finally {
      setIsExporting(false);
    }
  };

  // Build SVG trend chart points from live API
  const trendChart = useMemo(() => {
    const points = trendData?.Activity_Trend ?? [];
    if (points.length === 0) {
      return { linePath: '', areaPath: '', coords: [] as Array<{ x: number; y: number; label: string; count: number }> };
    }
    const maxVal = Math.max(1, ...points.map((p) => p.Total_Activities));
    const width = 280;
    const height = 52;
    const padX = 10;
    const padY = 10;
    const coords = points.map((p, idx) => {
      const x =
        points.length === 1
          ? padX + width / 2
          : padX + (idx / (points.length - 1)) * width;
      const y = padY + height - (p.Total_Activities / maxVal) * height;
      return {
        x: Number(x.toFixed(1)),
        y: Number(y.toFixed(1)),
        label: p.Date,
        count: p.Total_Activities,
      };
    });
    const linePath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
      .join(' ');
    const last = coords[coords.length - 1];
    const first = coords[0];
    const areaPath = `${linePath} L ${last.x} 68 L ${first.x} 68 Z`;
    return { linePath, areaPath, coords };
  }, [trendData]);

  // Build SVG donut segments from live module breakdown
  const donutSegments = useMemo(() => {
    const items = moduleData?.Activity_By_Module ?? [];
    const circumference = 2 * Math.PI * 14; // ~87.96
    let offset = 0;
    return items.slice(0, 6).map((item, idx) => {
      const segLen = (item.Percentage / 100) * circumference;
      const currentOffset = offset;
      offset += segLen;
      const color = DONUT_COLORS[idx % DONUT_COLORS.length];
      return {
        ...item,
        dashArray: `${segLen.toFixed(2)} ${circumference.toFixed(2)}`,
        dashOffset: `-${currentOffset.toFixed(2)}`,
        stroke: color.stroke,
        dot: color.dot,
      };
    });
  }, [moduleData]);

  const pageNumbers = useMemo(() => buildPageNumbers(page, totalPages), [page, totalPages]);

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
            value={(dashboardData?.Total_Activities ?? 0).toLocaleString()}
            icon={ClipboardList}
            tone="purple"
          />
          <KpiTile
            label="Admin Users"
            value={dashboardData?.Admin_Users ?? 0}
            icon={Users}
            tone="green"
          />
          <KpiTile
            label="Critical Actions"
            value={(dashboardData?.Critical_Actions ?? 0).toLocaleString()}
            icon={ShieldCheck}
            tone="blue"
          />
          <KpiTile
            label="Failed / Blocked"
            value={(dashboardData?.Failed_Blocked ?? 0).toLocaleString()}
            icon={AlertTriangle}
            tone="amber"
          />
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3.5 flex flex-col justify-between">
          <div className="text-xs font-bold text-slate-900 mb-1">
            Activity Trend (Last {trendDays} {trendDays === 1 ? 'Day' : 'Days'})
          </div>
          {trendChart.coords.length > 0 ? (
            <svg viewBox="0 0 300 72" className="w-full h-16">
              <defs>
                <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6222cc" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#6222cc" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <path d={trendChart.areaPath} fill="url(#trendGrad)" />
              <path d={trendChart.linePath} fill="none" stroke="#6222cc" strokeWidth="2" />
              {trendChart.coords.map((pt, i) => (
                <circle
                  key={i}
                  cx={pt.x}
                  cy={pt.y}
                  r="2.2"
                  fill="#ffffff"
                  stroke="#6222cc"
                  strokeWidth="1.5"
                >
                  <title>{`${pt.label}: ${pt.count} activities`}</title>
                </circle>
              ))}
            </svg>
          ) : (
            <div className="h-16 flex items-center justify-center text-[11px] text-slate-400">
              No trend data available
            </div>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3 flex flex-wrap items-center gap-2.5 text-xs">
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={draftFilters.search}
            onChange={(e) => setDraftFilters((f) => ({ ...f, search: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleApplyFilters();
            }}
            placeholder="Search user, details, IP..."
            className="h-9 w-48 rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-3 font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20"
          />
        </div>
        <select
          value={draftFilters.dateRange}
          onChange={(e) =>
            setDraftFilters((f) => ({ ...f, dateRange: e.target.value as DateRangeOption }))
          }
          className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700"
        >
          <option value="30">Last 30 Days</option>
          <option value="7">Last 7 Days</option>
          <option value="1">Today</option>
          <option value="all">All Time</option>
        </select>
        <select
          value={draftFilters.activity}
          onChange={(e) => setDraftFilters((f) => ({ ...f, activity: e.target.value }))}
          className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700"
        >
          <option value="">All Activities</option>
          {(filterOptions?.Activities ?? []).map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
        <select
          value={draftFilters.userId}
          onChange={(e) => setDraftFilters((f) => ({ ...f, userId: e.target.value }))}
          className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700"
        >
          <option value="">All Admin Users</option>
          {(filterOptions?.Users ?? []).map((u) => (
            <option key={u.id} value={String(u.id)}>
              {u.name}
            </option>
          ))}
        </select>
        <select
          value={draftFilters.module}
          onChange={(e) => setDraftFilters((f) => ({ ...f, module: e.target.value }))}
          className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700"
        >
          <option value="">All Modules</option>
          {(filterOptions?.Modules ?? []).map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <select
          value={draftFilters.status}
          onChange={(e) => setDraftFilters((f) => ({ ...f, status: e.target.value }))}
          className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700"
        >
          <option value="">All Status</option>
          <option value="Success">Success</option>
          <option value="Failed">Failed</option>
          <option value="Blocked">Blocked</option>
        </select>
        <label className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-slate-200 bg-slate-50/70 font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={draftFilters.isCritical}
            onChange={(e) => setDraftFilters((f) => ({ ...f, isCritical: e.target.checked }))}
            className="rounded border-slate-300 accent-[#6222cc]"
          />
          Critical Only
        </label>
        <Button
          type="button"
          size="sm"
          onClick={handleApplyFilters}
          className="h-9 bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5"
        >
          <Filter className="h-3.5 w-3.5" /> Apply Filters
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleResetFilters}
          className="h-9 gap-1.5"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </Button>
      </div>

      {/* Bottom Grid: Logs Table + Breakdown & Critical Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[#6222cc]" /> Activity Logs (
              {totalCount.toLocaleString()})
              {isLogsFetching && !isLogsLoading && (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
              )}
            </h2>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExport}
                disabled={isExporting}
                className="h-8 text-xs gap-1.5"
              >
                {isExporting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                {selectedIds.length > 0 ? `Export (${selectedIds.length})` : 'Export Logs'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toast.info('Log retention: 365 days')}
                className="h-8 text-xs gap-1.5"
              >
                <Settings className="h-3.5 w-3.5" /> Log Settings
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                  <th className="py-2.5 px-2 w-8">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAll}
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
                  <th className="py-2.5 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLogsLoading ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-500">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                        Loading activity logs...
                      </span>
                    </td>
                  </tr>
                ) : isLogsError ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-rose-600">
                      <div className="flex flex-col items-center gap-2">
                        <span>Failed to load admin activity logs.</span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => refetchLogs()}
                          className="h-8 text-xs gap-1.5"
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Retry
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-500">
                      No activity logs found matching your filters.
                    </td>
                  </tr>
                ) : (
                  logs.map((l) => {
                    const Icon = getActivityIcon(l.Activity);
                    const userName = l.User_Name || 'System Admin';
                    const initials = getInitials(userName);
                    const tone = getAvatarTone(userName);
                    const isSuccess = l.Status === 'Success';
                    return (
                      <tr key={l.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-2">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(l.id)}
                            onChange={() => toggleSelectRow(l.id)}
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
                                tone
                              )}
                            >
                              {initials}
                            </span>
                            <span className="font-semibold text-slate-900 whitespace-nowrap">
                              {userName}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                            <Icon className="h-3.5 w-3.5 text-[#6222cc]" />
                            {l.Activity}
                            {l.Is_Critical && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 text-[9px] font-bold">
                                Critical
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="py-2.5 px-2">
                          <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-semibold">
                            {l.Module}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-slate-600 max-w-xs truncate" title={l.Details ?? ''}>
                          {l.Details || '—'}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-slate-600">
                          {l.IP_Address || '—'}
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold',
                              isSuccess
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            )}
                          >
                            {isSuccess ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <XCircle className="h-3 w-3" />
                            )}
                            {l.Status}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(l)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[#6222cc] hover:bg-indigo-50"
                          >
                            <Eye className="h-3 w-3" /> View
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(1)}
                className="h-6 w-6 rounded-md flex items-center justify-center hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronsLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-6 w-6 rounded-md flex items-center justify-center hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              {pageNumbers.map((p, idx) =>
                p === '...' ? (
                  <span key={`ellipsis-${idx}`} className="h-6 px-1.5 flex items-center text-slate-400">
                    ...
                  </span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={cn(
                      'h-6 min-w-6 px-1.5 rounded-md flex items-center justify-center font-semibold',
                      p === page ? 'bg-[#6222cc] text-white' : 'hover:bg-slate-100 text-slate-600'
                    )}
                  >
                    {p}
                  </button>
                )
              )}
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-6 w-6 rounded-md flex items-center justify-center hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage(totalPages)}
                className="h-6 w-6 rounded-md flex items-center justify-center hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronsRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span>
                Showing {startRow}–{endRow} of {totalCount.toLocaleString()} logs
              </span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="px-2 py-0.5 rounded border border-slate-200 bg-white font-semibold text-slate-700"
              >
                <option value={8}>8 per page</option>
                <option value={10}>10 per page</option>
                <option value={20}>20 per page</option>
                <option value={50}>50 per page</option>
              </select>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-4">
          {/* Activity by Module Donut */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <ClipboardList className="h-4 w-4 text-[#6222cc]" /> Activity by Module
            </h3>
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
                {donutSegments.length === 0 ? (
                  <div className="text-slate-400">No module data</div>
                ) : (
                  donutSegments.map((m) => (
                    <div key={m.Module} className="flex items-center justify-between gap-1">
                      <span className="flex items-center gap-1.5 text-slate-700 truncate">
                        <span className={cn('h-2 w-2 rounded-full shrink-0', m.dot)} />
                        <span className="truncate">{m.Module}</span>
                      </span>
                      <span className="font-semibold text-slate-900">{m.Percentage}%</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Recent Critical Actions */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-rose-600" /> Recent Critical Actions
              </h3>
              <button
                type="button"
                onClick={handleViewAllCritical}
                className="text-[11px] font-semibold text-[#6222cc] hover:underline"
              >
                View All &rarr;
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {(criticalData?.Recent_Critical_Actions ?? []).length === 0 ? (
                <div className="p-3 rounded-lg bg-slate-50 text-slate-400 text-center text-[11px]">
                  No recent critical actions
                </div>
              ) : (
                (criticalData?.Recent_Critical_Actions ?? []).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenDetail(item)}
                    className="w-full text-left p-2 rounded-lg bg-rose-50/60 border border-rose-100 hover:bg-rose-50 transition-colors"
                  >
                    <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                      <span className="truncate">
                        {item.Activity}
                        {item.Details ? `: ${item.Details}` : ''}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 ml-5">
                      {formatTimestamp(item.Created_Date)}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Activity Log Detail Modal */}
      {detailLog && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-[#6222cc]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Activity Log #{detailLog.id}
                </h3>
                {isDetailLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />}
              </div>
              <button
                type="button"
                onClick={() => setDetailLog(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-slate-400 text-[11px]">Timestamp</div>
                  <div className="font-semibold text-slate-800">{formatTimestamp(detailLog.Created_Date)}</div>
                </div>
                <div>
                  <div className="text-slate-400 text-[11px]">Admin User</div>
                  <div className="font-semibold text-slate-800">{detailLog.User_Name || '—'}</div>
                </div>
                <div>
                  <div className="text-slate-400 text-[11px]">Activity</div>
                  <div className="font-semibold text-slate-800">{detailLog.Activity}</div>
                </div>
                <div>
                  <div className="text-slate-400 text-[11px]">Module</div>
                  <div className="font-semibold text-slate-800">{detailLog.Module}</div>
                </div>
                <div>
                  <div className="text-slate-400 text-[11px]">IP Address</div>
                  <div className="font-mono text-slate-800">{detailLog.IP_Address || '—'}</div>
                </div>
                <div>
                  <div className="text-slate-400 text-[11px]">Status</div>
                  <div className="font-semibold text-slate-800">
                    {detailLog.Status} {detailLog.Is_Critical ? '(Critical)' : ''}
                  </div>
                </div>
                {detailLog.Record_Id && (
                  <div className="col-span-2">
                    <div className="text-slate-400 text-[11px]">Record ID</div>
                    <div className="font-mono text-slate-800">{detailLog.Record_Id}</div>
                  </div>
                )}
              </div>
              <div>
                <div className="text-slate-400 text-[11px] mb-1">Details</div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
                  {detailLog.Details || '—'}
                </div>
              </div>
              {detailLog.Old_Data != null && (
                <div>
                  <div className="text-slate-400 text-[11px] mb-1">Previous Data</div>
                  <pre className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] overflow-x-auto text-slate-700">
                    {JSON.stringify(detailLog.Old_Data, null, 2)}
                  </pre>
                </div>
              )}
              {detailLog.New_Data != null && (
                <div>
                  <div className="text-slate-400 text-[11px] mb-1">New Data</div>
                  <pre className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] overflow-x-auto text-slate-700">
                    {JSON.stringify(detailLog.New_Data, null, 2)}
                  </pre>
                </div>
              )}
            </div>
            <div className="px-5 py-3 border-t border-slate-100 flex justify-end">
              <Button type="button" size="sm" variant="outline" onClick={() => setDetailLog(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </UserAccessShell>
  );
}
