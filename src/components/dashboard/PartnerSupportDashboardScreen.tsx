'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  Calendar,
  Plus,
  Handshake,
  CheckCircle2,
  Hourglass,
  AlertTriangle,
  PauseCircle,
  Clock,
  ShieldCheck,
  TrendingUp,
  Layers,
  AlertCircle,
  ArrowRight,
  BookOpen,
  PlayCircle,
  Zap,
  Eye,
  SquarePen,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  BarLineTrendCard,
  DonutBreakdownCard,
  KpiTintCard,
  SlaRingCard,
} from './SupportDashboardShared';
import {
  getSummaryMetric,
  usePartnerSupportDashboardQuery,
  usePartnerSupportTicketListQuery,
  type SupportDateFilter,
  type SupportTicketFilter,
} from '@/service/api/supportDashboardsApi';

const CATEGORY_COLORS = ['#3b82f6', '#22c55e', '#eab308', '#ec4899', '#8b5cf6', '#7dd3fc'];
const BAR_COLORS = ['bg-[#8b5cf6]', 'bg-blue-400', 'bg-amber-400', 'bg-emerald-300', 'bg-indigo-200'];
const PRIORITY_COLORS: Record<string, string> = {
  'P0-Critical': '#ef4444',
  'P1-High': '#f97316',
  'P2-Medium': '#eab308',
  'P3-Low': '#22c55e',
};

const MONTH_FMT = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });
const DATETIME_FMT = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function formatStatus(status: string): string {
  if (status === 'Fixed') return 'Resolved';
  if (status === 'Pending') return 'On Hold';
  return status;
}

function formatPriority(priority: string): string {
  if (priority === 'P0-Critical') return 'Critical';
  if (priority === 'P1-High') return 'High';
  if (priority === 'P2-Medium') return 'Medium';
  if (priority === 'P3-Low') return 'Low';
  return priority;
}

function formatMonth(ym: string): string {
  const [y, m] = ym.split('-');
  if (!y || !m) return ym;
  return MONTH_FMT.format(new Date(Date.UTC(Number(y), Number(m) - 1, 1)));
}

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : DATETIME_FMT.format(d);
}

function formatDelta(pct?: number | null, suffix = 'vs prev'): string | undefined {
  if (pct === null || pct === undefined) return undefined;
  const arrow = pct >= 0 ? '▲' : '▼';
  return `${arrow} ${pct >= 0 ? '+' : ''}${pct}% ${suffix}`;
}

export function PartnerSupportDashboardScreen() {
  const router = useRouter();
  const [dateFilter, setDateFilter] = useState<SupportDateFilter>('this_month');
  const [ticketFilter, setTicketFilter] = useState<SupportTicketFilter>('recent');
  const [page, setPage] = useState(1);

  const dashboardQuery = usePartnerSupportDashboardQuery({ date_filter: dateFilter });
  const ticketsQuery = usePartnerSupportTicketListQuery({
    date_filter: dateFilter,
    ticket_filter: ticketFilter,
    page,
    page_size: 5,
  });

  const dashboard = dashboardQuery.data;
  const summary = dashboard?.summary;
  const total = getSummaryMetric(summary, 'Total Tickets');
  const resolved = getSummaryMetric(summary, 'Resolved (Fixed)');
  const inProgress = getSummaryMetric(summary, 'In Progress');
  const newTickets = getSummaryMetric(summary, 'New Tickets');
  const open = getSummaryMetric(summary, 'Open Tickets') + newTickets;
  const onHold = getSummaryMetric(summary, 'Pending');
  const avgResponse = getSummaryMetric(summary, 'Avg Response Time (Hours)');
  const avgResolution = getSummaryMetric(summary, 'Avg Resolution Time (Hours)');
  const slaMet = getSummaryMetric(summary, 'SLA Met');
  const slaBreached = getSummaryMetric(summary, 'SLA Breached');
  const slaEvaluated = slaMet + slaBreached;
  const slaCompliance = getSummaryMetric(summary, 'SLA Compliance Percentage');
  const resPct = getSummaryMetric(summary, 'Resolution Percentage');

  const pctOf = (count: number) => (total ? ((count / total) * 100).toFixed(1) : '0.0');

  const trendData = useMemo(
    () =>
      (dashboard?.ticket_trend ?? []).map((t) => ({
        month: formatMonth(t.Month),
        primary: t.Created,
        secondary: t.Resolved,
      })),
    [dashboard?.ticket_trend],
  );

  const trendMax = useMemo(() => {
    const m = Math.max(10, ...trendData.flatMap((d) => [d.primary, d.secondary]));
    return Math.ceil(m * 1.2);
  }, [trendData]);

  const categorySlices = useMemo(
    () =>
      (dashboard?.tickets_by_category ?? [])
        .filter((c) => c.Count > 0)
        .map((c, idx) => ({
          name: c.Category,
          value: c.Count,
          color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
          labelText: `${c.Category} – ${pctOf(c.Count)}% (${c.Count})`,
        })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dashboard?.tickets_by_category, total],
  );

  const prioritySlices = useMemo(
    () =>
      (dashboard?.tickets_by_priority ?? [])
        .filter((p) => p.Count > 0)
        .map((p) => {
          const label = formatPriority(p.Priority);
          return {
            name: label,
            value: p.Count,
            color: PRIORITY_COLORS[p.Priority] ?? '#64748b',
            labelText: `${label} – ${pctOf(p.Count)}% (${p.Count})`,
          };
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dashboard?.tickets_by_priority, total],
  );

  const topicBars = useMemo(() => {
    const sorted = [...(dashboard?.tickets_by_category ?? [])].sort((a, b) => b.Count - a.Count);
    const maxCount = Math.max(1, ...sorted.map((c) => c.Count));
    return sorted.slice(0, 5).map((c, idx) => ({
      name: c.Category,
      count: c.Count,
      pct: total ? Number(((c.Count / total) * 100).toFixed(1)) : 0,
      widthPct: Math.min(100, (c.Count / maxCount) * 100),
      color: BAR_COLORS[idx % BAR_COLORS.length],
    }));
  }, [dashboard?.tickets_by_category, total]);

  const tickets = ticketsQuery.data?.data ?? [];
  const totalTicketCount = ticketsQuery.data?.count ?? 0;

  return (
    <div className="flex flex-col gap-4 w-full pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] dark:bg-purple-950/60 text-[#6222cc] flex items-center justify-center shrink-0">
            <Users className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Partner Support Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Support for implementation partners, product issues, training and operations.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative flex items-center">
            <Calendar className="h-3.5 w-3.5 text-slate-500 absolute left-3 pointer-events-none" />
            <select
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value as SupportDateFilter);
                setPage(1);
              }}
              className="h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="this_week">This Week</option>
              <option value="this_month">This Month</option>
              <option value="this_year">This Year</option>
            </select>
          </div>
          <Button
            type="button"
            onClick={() => router.push('/ticket-management/partner-support?action=create')}
            className="h-9 px-4 text-xs font-semibold bg-[#6222cc] hover:bg-[#5219b0] text-white gap-1.5 rounded-lg cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create Ticket
          </Button>
        </div>
      </div>

      {/* Row 1: 8 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        <KpiTintCard
          bgClass="bg-[#f5f2ff] dark:bg-purple-950/25"
          iconBgClass="bg-purple-100 text-[#6222cc]"
          icon={<Handshake className="h-4 w-4" />}
          value={dashboardQuery.isLoading ? '…' : total.toLocaleString()}
          label="Total Tickets"
          delta={formatDelta(dashboard?.period_comparison?.Total_Change_Percentage) ?? ''}
        />
        <KpiTintCard
          bgClass="bg-[#ecfdf5] dark:bg-emerald-950/25"
          iconBgClass="bg-emerald-100 text-emerald-600"
          icon={<CheckCircle2 className="h-4 w-4" />}
          value={dashboardQuery.isLoading ? '…' : resolved.toLocaleString()}
          label={`Resolved (${resPct}%)`}
          delta={formatDelta(dashboard?.period_comparison?.Resolved_Change_Percentage) ?? ''}
        />
        <KpiTintCard
          bgClass="bg-[#fffbeb] dark:bg-amber-950/25"
          iconBgClass="bg-amber-100 text-amber-600"
          icon={<Hourglass className="h-4 w-4" />}
          value={dashboardQuery.isLoading ? '…' : inProgress.toLocaleString()}
          label={`In Progress (${pctOf(inProgress)}%)`}
          delta=""
        />
        <KpiTintCard
          bgClass="bg-[#fff1f2] dark:bg-rose-950/25"
          iconBgClass="bg-rose-100 text-rose-600"
          icon={<AlertTriangle className="h-4 w-4" />}
          value={dashboardQuery.isLoading ? '…' : open.toLocaleString()}
          label={`Open / New (${pctOf(open)}%)`}
          delta=""
        />
        <KpiTintCard
          bgClass="bg-[#f5f3ff] dark:bg-purple-950/25"
          iconBgClass="bg-purple-100 text-[#6222cc]"
          icon={<PauseCircle className="h-4 w-4" />}
          value={dashboardQuery.isLoading ? '…' : onHold.toLocaleString()}
          label={`On Hold (${pctOf(onHold)}%)`}
          delta=""
        />
        <KpiTintCard
          bgClass="bg-[#eff6ff] dark:bg-blue-950/25"
          iconBgClass="bg-blue-100 text-blue-600"
          icon={<Clock className="h-4 w-4" />}
          value={dashboardQuery.isLoading ? '…' : total > 0 ? `${avgResponse} hrs` : '—'}
          label="Avg. Response Time"
          delta=""
        />
        <KpiTintCard
          bgClass="bg-[#ecfdf5] dark:bg-emerald-950/25"
          iconBgClass="bg-emerald-100 text-emerald-600"
          icon={<CheckCircle2 className="h-4 w-4" />}
          value={dashboardQuery.isLoading ? '…' : resolved > 0 ? `${avgResolution} hrs` : '—'}
          label="Avg. Resolution Time"
          delta=""
        />
        <KpiTintCard
          bgClass="bg-[#f5f2ff] dark:bg-purple-950/25"
          iconBgClass="bg-purple-100 text-[#6222cc]"
          icon={<ShieldCheck className="h-4 w-4" />}
          value={dashboardQuery.isLoading ? '…' : slaEvaluated > 0 ? `${slaCompliance}%` : '—'}
          label="SLA Compliance"
          delta=""
        />
      </div>

      {/* Row 2: 3 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <BarLineTrendCard
          title="Ticket Trend"
          icon={<TrendingUp className="h-4 w-4 text-[#6222cc]" />}
          primaryLabel="Tickets Created"
          secondaryLabel="Tickets Resolved"
          data={trendData}
          yDomain={[0, trendMax]}
        />
        <DonutBreakdownCard
          title="Tickets by Category"
          icon={<Layers className="h-4 w-4 text-[#6222cc]" />}
          centerValue={String(total)}
          centerSubtitle="Tickets"
          slices={categorySlices}
        />
        <DonutBreakdownCard
          title="Tickets by Priority"
          icon={<AlertCircle className="h-4 w-4 text-[#6222cc]" />}
          centerValue={String(total)}
          centerSubtitle="Tickets"
          slices={prioritySlices}
        />
      </div>

      {/* Row 3: SLA Performance + Top Support Topics + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SlaRingCard
          percentage={slaEvaluated > 0 ? slaCompliance : 0}
          metCount={slaMet.toLocaleString()}
          breachedCount={slaBreached.toLocaleString()}
          complianceText={slaEvaluated > 0 ? `${slaCompliance}%` : '—'}
        />

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <Layers className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Top Support Topics
            </h3>
          </div>
          <div className="space-y-3 flex-1 justify-center flex flex-col">
            {topicBars.length === 0 ? (
              <p className="text-xs text-slate-500 text-center">No topic data for this period.</p>
            ) : (
              topicBars.map((item) => (
                <div key={item.name} className="grid grid-cols-12 items-center gap-2 text-xs">
                  <span className="col-span-5 font-medium text-slate-700 dark:text-slate-300 truncate">
                    {item.name}
                  </span>
                  <div className="col-span-4 h-3.5 bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
                    <div
                      className={cn('h-full rounded-sm', item.color)}
                      style={{ width: `${item.widthPct}%` }}
                    />
                  </div>
                  <span className="col-span-3 text-right font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                    {item.count} ({item.pct}%)
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Quick Actions</h3>
          </div>
          <div className="grid grid-cols-2 gap-2.5 flex-1">
            <button
              type="button"
              onClick={() => router.push('/ticket-management/partner-support?action=create')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Plus className="h-5 w-5 text-[#6222cc]" />
              <span>Create Ticket</span>
            </button>
            <button
              type="button"
              onClick={() => router.push('/ticket-management/partner-support?action=create&category=Service%20Request')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Layers className="h-5 w-5 text-[#6222cc]" />
              <span>Service Request</span>
            </button>
            <button
              type="button"
              onClick={() => router.push('/knowledge-base')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <BookOpen className="h-5 w-5 text-[#6222cc]" />
              <span>Knowledge Base</span>
            </button>
            <button
              type="button"
              onClick={() => toast.info('Opening Training & Videos')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <PlayCircle className="h-5 w-5 text-[#6222cc]" />
              <span>Training & Videos</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 4: Recent Tickets */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Recent Tickets ({totalTicketCount})
          </h3>
          <div className="flex items-center gap-2">
            <select
              value={ticketFilter}
              onChange={(e) => {
                setTicketFilter(e.target.value as SupportTicketFilter);
                setPage(1);
              }}
              className="h-7 rounded-md border border-slate-200 bg-white px-2 text-xs"
            >
              <option value="recent">Recent</option>
              <option value="overdue">Overdue</option>
              <option value="critical">Critical</option>
              <option value="unassigned">Unassigned</option>
            </select>
            <button
              type="button"
              onClick={() => router.push('/ticket-management/partner-support')}
              className="text-xs font-semibold text-[#6222cc] hover:underline flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
              <tr>
                <th className="p-3 font-bold">#</th>
                <th className="p-3 font-bold">Ticket ID</th>
                <th className="p-3 font-bold">Subject</th>
                <th className="p-3 font-bold">Partner</th>
                <th className="p-3 font-bold">Category</th>
                <th className="p-3 font-bold">Priority</th>
                <th className="p-3 font-bold">Status</th>
                <th className="p-3 font-bold">Assigned To</th>
                <th className="p-3 font-bold text-center">SLA</th>
                <th className="p-3 font-bold">Updated On</th>
                <th className="p-3 font-bold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {ticketsQuery.isFetching ? (
                <tr>
                  <td colSpan={11} className="p-6 text-center text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin inline mr-2 text-[#6222cc]" />
                    Loading tickets...
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={11} className="p-6 text-center text-slate-500">
                    No partner tickets found.
                  </td>
                </tr>
              ) : (
                tickets.map((t, idx) => {
                  const pLabel = formatPriority(t.Priority);
                  const sLabel = formatStatus(t.Ticket_Status);
                  return (
                    <tr key={t.id} className="hover:bg-purple-50/25 dark:hover:bg-purple-950/20">
                      <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">
                        {(page - 1) * 5 + idx + 1}
                      </td>
                      <td className="p-3 font-bold text-[#6222cc]">{t.TicketManagement_Id}</td>
                      <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                        {t.Subject || t.Related_Module || '—'}
                      </td>
                      <td className="p-3 font-medium text-slate-800 dark:text-slate-200">
                        {t.Partner_Name || '—'}
                      </td>
                      <td className="p-3 font-medium text-slate-800 dark:text-slate-200">
                        {t.Category || 'Unspecified'}
                      </td>
                      <td className="p-3">
                        <span
                          className={cn(
                            'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                            pLabel === 'Critical' || pLabel === 'High'
                              ? 'bg-rose-100 text-rose-700'
                              : pLabel === 'Medium'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-emerald-100 text-emerald-700',
                          )}
                        >
                          {pLabel}
                        </span>
                      </td>
                      <td className="p-3">
                        <span
                          className={cn(
                            'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                            sLabel === 'Open' || sLabel === 'New'
                              ? 'bg-rose-100 text-rose-700'
                              : sLabel === 'In Progress'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-emerald-100 text-emerald-700',
                          )}
                        >
                          {sLabel}
                        </span>
                      </td>
                      <td className="p-3 font-medium text-slate-800 dark:text-slate-200">
                        {t.Assigned_To_Name || 'Unassigned'}
                      </td>
                      <td className="p-3 text-center">
                        {t.SLA_Status === 'on_track' ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 inline" />
                        ) : (
                          <Clock
                            className={cn(
                              'h-4 w-4 inline',
                              t.SLA_Status === 'breached' ? 'text-rose-500' : 'text-amber-500',
                            )}
                          />
                        )}
                      </td>
                      <td className="p-3 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatDateTime(t.Updated_Date || t.Created_Date)}
                      </td>
                      <td className="p-3 text-center whitespace-nowrap">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => router.push('/ticket-management/partner-support')}
                            className="p-1 text-slate-900 dark:text-slate-100 hover:text-[#6222cc] cursor-pointer shrink-0"
                          >
                            <Eye className="h-4 w-4 stroke-[2.2] shrink-0" />
                          </button>
                          <button
                            type="button"
                            onClick={() => router.push('/ticket-management/partner-support')}
                            className="p-1 text-slate-900 dark:text-slate-100 hover:text-[#6222cc] cursor-pointer shrink-0"
                          >
                            <SquarePen className="h-4 w-4 stroke-[2.2] shrink-0" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {totalTicketCount > 5 && (
          <div className="flex items-center justify-between px-4 py-2 border-t border-slate-100 text-[11px] text-slate-500">
            <span>Page {page} · {totalTicketCount} total</span>
            <div className="flex gap-1.5">
              <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
              <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={page * 5 >= totalTicketCount} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
