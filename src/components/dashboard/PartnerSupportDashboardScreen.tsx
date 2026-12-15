'use client';

import React, { useState } from 'react';
import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  Calendar,
  Plus,
  RefreshCw,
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
  MoreVertical,
  BarChart3,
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
  usePartnerSupportAgentPerformanceQuery,
  usePartnerSupportPartnerWiseCountQuery,
  usePartnerSupportResolutionRateQuery,
  usePartnerSupportSummaryQuery,
  usePartnerSupportTeamMemberCountQuery,
  usePartnerSupportTicketListQuery,
  usePartnerSupportTicketsByCategoryQuery,
  usePartnerSupportTicketsByPriorityQuery,
  usePartnerSupportTicketsByStatusQuery,
  usePartnerSupportTicketTrendQuery,
  usePartnerSupportTopPartnersQuery,
  type SupportDateFilter,
} from '@/service/api/supportDashboardsApi';

const TREND_DATA = [
  { month: 'Jun', primary: 120, secondary: 112 },
  { month: 'Jul', primary: 138, secondary: 130 },
  { month: 'Aug', primary: 162, secondary: 152 },
  { month: 'Sep', primary: 174, secondary: 165 },
  { month: 'Oct', primary: 196, secondary: 186 },
  { month: 'Nov', primary: 214, secondary: 204 },
];
const CATEGORY_COLORS = ['#3b82f6', '#22c55e', '#eab308', '#ec4899', '#8b5cf6', '#7dd3fc'];
const PRIORITY_COLORS: Record<string, string> = {
  'P0-Critical': '#ef4444',
  'P1-High': '#f97316',
  'P2-Medium': '#eab308',
  'P3-Low': '#22c55e',
};
const BAR_COLORS = ['bg-[#8b5cf6]', 'bg-blue-400', 'bg-amber-400', 'bg-emerald-300', 'bg-indigo-300'];

const CATEGORY_SLICES = [
  { name: 'Implementation', value: 164, color: '#3b82f6', labelText: 'Implementation – 38.3% (164)' },
  { name: 'Product Issue', value: 105, color: '#22c55e', labelText: 'Product Issue – 24.5% (105)' },
  { name: 'Training & Certification', value: 60, color: '#eab308', labelText: 'Training & Certification – 14.0% (60)' },
  { name: 'Account & Access', value: 38, color: '#ec4899', labelText: 'Account & Access – 8.9% (38)' },
  { name: 'Billing & Commission', value: 29, color: '#8b5cf6', labelText: 'Billing & Commission – 6.8% (29)' },
  { name: 'Others', value: 32, color: '#7dd3fc', labelText: 'Others – 7.5% (32)' },
];
function formatDateTime(value?: string | null) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const PRIORITY_SLICES = [
  { name: 'Critical', value: 24, color: '#ef4444', labelText: 'Critical – 5.6% (24)' },
  { name: 'High', value: 79, color: '#f97316', labelText: 'High – 18.5% (79)' },
  { name: 'Medium', value: 191, color: '#eab308', labelText: 'Medium – 44.6% (191)' },
  { name: 'Low', value: 134, color: '#22c55e', labelText: 'Low – 31.3% (134)' },
];
function formatMonth(month: string) {
  const [y, m] = month.split('-').map(Number);
  if (!y || !m) return month;
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
}

const TOPIC_BARS = [
  { name: 'Implementation Support', count: 164, pct: 38.3, color: 'bg-[#8b5cf6]' },
  { name: 'Product Issues / Bugs', count: 105, pct: 24.5, color: 'bg-blue-400' },
  { name: 'Training & Usage', count: 60, pct: 14.0, color: 'bg-amber-400' },
  { name: 'Access & User Mgmt', count: 38, pct: 8.9, color: 'bg-emerald-300' },
  { name: 'Billing & Commissions', count: 29, pct: 6.8, color: 'bg-indigo-200' },
];
function formatDelta(pct?: number | null) {
  if (pct === null || pct === undefined) return '';
  return `${pct >= 0 ? '▲' : '▼'} ${pct >= 0 ? '+' : ''}${pct}% vs prev`;
}

const RECENT_TICKETS = [
  {
    no: 1,
    id: 'PS-2026-0874',
    subject: 'Unable to configure admission module',
    partner: 'BrightSolutions',
    category: 'Implementation',
    priority: 'High',
    status: 'In Progress',
    assignedTo: 'Arun K',
    sla: 'on_track',
    updatedOn: '30 Nov 2026 11:24 AM',
  },
  {
    no: 2,
    id: 'PS-2026-0873',
    subject: 'Error in student fee report',
    partner: 'EduTech Partners',
    category: 'Product Issue',
    priority: 'Medium',
    status: 'Open',
    assignedTo: 'Priya S',
    sla: 'at_risk',
    updatedOn: '30 Nov 2026 10:40 AM',
  },
  {
    no: 3,
    id: 'PS-2026-0872',
    subject: 'Need partner training – CRM',
    partner: 'Nexus IT',
    category: 'Training',
    priority: 'Medium',
    status: 'In Progress',
    assignedTo: 'Ravi M',
    sla: 'on_track',
    updatedOn: '29 Nov 2026 06:15 PM',
  },
  {
    no: 4,
    id: 'PS-2026-0871',
    subject: 'Add new team member access',
    partner: 'SmartDeploy',
    category: 'Account & Access',
    priority: 'Low',
    status: 'Resolved',
    assignedTo: 'Anitha V',
    sla: 'on_track',
    updatedOn: '29 Nov 2026 03:20 PM',
  },
  {
    no: 5,
    id: 'PS-2026-0870',
    subject: 'Commission not updated in portal',
    partner: 'SkyConsulting',
    category: 'Billing & Commission',
    priority: 'High',
    status: 'Resolved',
    assignedTo: 'Vignesh P',
    sla: 'on_track',
    updatedOn: '29 Nov 2026 11:05 AM',
  },
];

export function PartnerSupportDashboardScreen() {
  const router = useRouter();
  const [dateRange, setDateRange] = useState('01 Nov 2026 – 30 Nov 2026');
  const [dateFilter, setDateFilter] = useState<SupportDateFilter | ''>('this_month');
  const [ticketFilter, setTicketFilter] = useState<'recent' | 'overdue' | 'critical' | 'unassigned'>('recent');
  const [page, setPage] = useState(1);

  const filters = useMemo(
    () => (dateFilter ? { date_filter: dateFilter } : undefined),
    [dateFilter],
  );

  // All 11 Partner Support Dashboard APIs
  const summaryQuery = usePartnerSupportSummaryQuery(filters);
  const statusQuery = usePartnerSupportTicketsByStatusQuery(filters);
  const priorityQuery = usePartnerSupportTicketsByPriorityQuery(filters);
  const categoryQuery = usePartnerSupportTicketsByCategoryQuery(filters);
  const trendQuery = usePartnerSupportTicketTrendQuery(filters);
  const partnerWiseQuery = usePartnerSupportPartnerWiseCountQuery(filters);
  const teamMemberQuery = usePartnerSupportTeamMemberCountQuery(filters);
  const topPartnersQuery = usePartnerSupportTopPartnersQuery(filters);
  const agentQuery = usePartnerSupportAgentPerformanceQuery(filters);
  const resolutionRateQuery = usePartnerSupportResolutionRateQuery(filters);
  const listQuery = usePartnerSupportTicketListQuery({
    ...(filters || {}),
    ticket_filter: ticketFilter,
    page,
    page_size: 10,
  });

  const metricMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of summaryQuery.data?.data ?? []) map.set(item.Metric, item.Value);
    return map;
  }, [summaryQuery.data]);

  const total = metricMap.get('Total Tickets') ?? 0;
  const resolved = metricMap.get('Resolved (Fixed)') ?? 0;
  const inProgress = metricMap.get('In Progress') ?? 0;
  const open = metricMap.get('Open Tickets') ?? 0;
  const pending = metricMap.get('Pending') ?? 0;
  const avgResponse = metricMap.get('Avg Response Time (Hours)') ?? 0;
  const avgResolution = metricMap.get('Avg Resolution Time (Hours)') ?? 0;
  const resolutionPct = metricMap.get('Resolution Percentage') ?? 0;
  const slaMet = metricMap.get('SLA Met') ?? 0;
  const slaBreached = metricMap.get('SLA Breached') ?? 0;
  const slaCompliance = metricMap.get('SLA Compliance Percentage') ?? 0;
  const totalDelta = formatDelta(summaryQuery.data?.period_comparison?.Total_Change_Percentage);
  const resolvedDelta = formatDelta(summaryQuery.data?.period_comparison?.Resolved_Change_Percentage);

  const pct = (count: number) => (total ? ((count / total) * 100).toFixed(1) : '0.0');

  const trendData = useMemo(
    () => (trendQuery.data ?? []).map((t) => ({ month: formatMonth(t.Month), primary: t.Created, secondary: t.Resolved })),
    [trendQuery.data],
  );
  const trendMax = Math.max(10, ...trendData.flatMap((d) => [d.primary, d.secondary]));

  const categorySlices = useMemo(
    () =>
      (categoryQuery.data ?? []).map((c, idx) => ({
        name: c.Category,
        value: c.Count,
        color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
        labelText: `${c.Category} – ${pct(c.Count)}% (${c.Count})`,
      })),
    [categoryQuery.data, total],
  );

  const prioritySlices = useMemo(
    () =>
      (priorityQuery.data ?? [])
        .filter((p) => p.Count > 0)
        .map((p) => ({
          name: p.Priority,
          value: p.Count,
          color: PRIORITY_COLORS[p.Priority] || '#6222cc',
          labelText: `${p.Priority} – ${pct(p.Count)}% (${p.Count})`,
        })),
    [priorityQuery.data, total],
  );

  const topicBars = useMemo(() => {
    const sorted = [...(categoryQuery.data ?? [])].sort((a, b) => b.Count - a.Count);
    const maxCount = Math.max(1, ...sorted.map((c) => c.Count));
    return sorted.slice(0, 5).map((c, idx) => ({
      name: c.Category,
      count: c.Count,
      pct: Number(pct(c.Count)),
      width: Math.min(100, (c.Count / maxCount) * 100),
      color: BAR_COLORS[idx % BAR_COLORS.length],
    }));
  }, [categoryQuery.data, total]);

  const statuses = statusQuery.data ?? [];
  const teamMemberSplit = teamMemberQuery.data ?? [];
  const topPartners = topPartnersQuery.data ?? partnerWiseQuery.data ?? [];
  const partnerRates = resolutionRateQuery.data ?? [];
  const agents = agentQuery.data ?? [];
  const tickets = listQuery.data?.data ?? [];
  const ticketsCount = listQuery.data?.count ?? 0;

  const handleRefresh = () => {
    summaryQuery.refetch();
    statusQuery.refetch();
    priorityQuery.refetch();
    categoryQuery.refetch();
    trendQuery.refetch();
    partnerWiseQuery.refetch();
    teamMemberQuery.refetch();
    topPartnersQuery.refetch();
    agentQuery.refetch();
    resolutionRateQuery.refetch();
    listQuery.refetch();
  };

  return (
    <div className="flex flex-col gap-4 w-full pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] dark:bg-purple-950/60 text-[#6222cc] flex items-center justify-center shrink-0">
          <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] text-[#6222cc] flex items-center justify-center shrink-0">
            <Users className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Partner Support Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            <p className="text-xs sm:text-sm text-slate-500">
              Support for implementation partners, product issues, training and operations.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative flex items-center">
            <Calendar className="h-3.5 w-3.5 text-slate-500 absolute left-3 pointer-events-none" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              value={dateFilter}
              onChange={(e) => { setDateFilter(e.target.value as SupportDateFilter | ''); setPage(1); }}
              className="h-9 pl-8 pr-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 cursor-pointer"
            >
              <option value="01 Nov 2026 – 30 Nov 2026">01 Nov 2026 – 30 Nov 2026</option>
              <option value="Last 7 Days">Last 7 Days</option>
              <option value="Last 90 Days">Last 90 Days</option>
              <option value="">All Time</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="this_week">This Week</option>
              <option value="this_month">This Month</option>
              <option value="this_year">This Year</option>
            </select>
          </div>
          <Button type="button" variant="outline" onClick={handleRefresh} className="h-9 px-3 text-xs font-medium gap-1.5">
            <RefreshCw className="h-3.5 w-3.5 text-slate-500" /> Refresh
          </Button>
          <Button
            type="button"
            onClick={() => router.push('/ticket-management/partner-support')}
            className="h-9 px-4 text-xs font-semibold bg-[#6222cc] hover:bg-[#5219b0] text-white gap-1.5 rounded-lg cursor-pointer"
            className="h-9 px-4 text-xs font-semibold bg-[#6222cc] hover:bg-[#5219b0] text-white gap-1.5 rounded-lg"
          >
            <Plus className="h-4 w-4" />
            Create Ticket
            <Plus className="h-4 w-4" /> Create Ticket
          </Button>
        </div>
      </div>

      {/* Row 1: 8 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        <KpiTintCard
          bgClass="bg-[#f5f2ff] dark:bg-purple-950/25"
          iconBgClass="bg-purple-100 text-[#6222cc]"
          icon={<Handshake className="h-4 w-4" />}
          value="428"
          label="Total Tickets"
          delta="▲ +18.4% MoM"
        />
        <KpiTintCard
          bgClass="bg-[#ecfdf5] dark:bg-emerald-950/25"
          iconBgClass="bg-emerald-100 text-emerald-600"
          icon={<CheckCircle2 className="h-4 w-4" />}
          value="320"
          label="Resolved (74.8%)"
          delta="▲ +21.5%"
        />
        <KpiTintCard
          bgClass="bg-[#fffbeb] dark:bg-amber-950/25"
          iconBgClass="bg-amber-100 text-amber-600"
          icon={<Hourglass className="h-4 w-4" />}
          value="56"
          label="In Progress (13.1%)"
          delta="▼ -8.2%"
        />
        <KpiTintCard
          bgClass="bg-[#fff1f2] dark:bg-rose-950/25"
          iconBgClass="bg-rose-100 text-rose-600"
          icon={<AlertTriangle className="h-4 w-4" />}
          value="24"
          label="Open (5.6%)"
          delta="▼ -20.0%"
        />
        <KpiTintCard
          bgClass="bg-[#f5f3ff] dark:bg-purple-950/25"
          iconBgClass="bg-purple-100 text-[#6222cc]"
          icon={<PauseCircle className="h-4 w-4" />}
          value="12"
          label="On Hold (2.8%)"
          delta="▼ -14.3%"
        />
        <KpiTintCard
          bgClass="bg-[#eff6ff] dark:bg-blue-950/25"
          iconBgClass="bg-blue-100 text-blue-600"
          icon={<Clock className="h-4 w-4" />}
          value="4.8 hrs"
          label="Avg. Response Time"
          delta="▼ -36.8%"
        />
        <KpiTintCard
          bgClass="bg-[#ecfdf5] dark:bg-emerald-950/25"
          iconBgClass="bg-emerald-100 text-emerald-600"
          icon={<CheckCircle2 className="h-4 w-4" />}
          value="14.2 hrs"
          label="Avg. Resolution Time"
          delta="▼ -33.5%"
        />
        <KpiTintCard
          bgClass="bg-[#f5f2ff] dark:bg-purple-950/25"
          iconBgClass="bg-purple-100 text-[#6222cc]"
          icon={<ShieldCheck className="h-4 w-4" />}
          value="97.4%"
          label="SLA Compliance"
          delta="▲ +1.9 pp"
        />
        <KpiTintCard bgClass="bg-[#f5f2ff]" iconBgClass="bg-purple-100 text-[#6222cc]" icon={<Handshake className="h-4 w-4" />} value={String(total)} label="Total Tickets" delta={totalDelta} />
        <KpiTintCard bgClass="bg-[#ecfdf5]" iconBgClass="bg-emerald-100 text-emerald-600" icon={<CheckCircle2 className="h-4 w-4" />} value={String(resolved)} label={`Resolved (${resolutionPct}%)`} delta={resolvedDelta} />
        <KpiTintCard bgClass="bg-[#fffbeb]" iconBgClass="bg-amber-100 text-amber-600" icon={<Hourglass className="h-4 w-4" />} value={String(inProgress)} label={`In Progress (${pct(inProgress)}%)`} delta="" />
        <KpiTintCard bgClass="bg-[#fff1f2]" iconBgClass="bg-rose-100 text-rose-600" icon={<AlertTriangle className="h-4 w-4" />} value={String(open)} label={`Open (${pct(open)}%)`} delta="" />
        <KpiTintCard bgClass="bg-[#f5f3ff]" iconBgClass="bg-purple-100 text-[#6222cc]" icon={<PauseCircle className="h-4 w-4" />} value={String(pending)} label={`On Hold (${pct(pending)}%)`} delta="" />
        <KpiTintCard bgClass="bg-[#eff6ff]" iconBgClass="bg-blue-100 text-blue-600" icon={<Clock className="h-4 w-4" />} value={`${avgResponse} hrs`} label="Avg. Response Time" delta="" />
        <KpiTintCard bgClass="bg-[#ecfdf5]" iconBgClass="bg-emerald-100 text-emerald-600" icon={<CheckCircle2 className="h-4 w-4" />} value={`${avgResolution} hrs`} label="Avg. Resolution Time" delta="" />
        <KpiTintCard bgClass="bg-[#f5f2ff]" iconBgClass="bg-purple-100 text-[#6222cc]" icon={<ShieldCheck className="h-4 w-4" />} value={`${slaCompliance}%`} label="SLA Compliance" delta="" />
      </div>

      {/* Row 2: 3 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <BarLineTrendCard
          title="Ticket Trend"
          icon={<TrendingUp className="h-4 w-4 text-[#6222cc]" />}
          primaryLabel="Tickets Created"
          secondaryLabel="Tickets Resolved"
          data={TREND_DATA}
          yDomain={[0, 250]}
          data={trendData}
          yDomain={[0, trendMax]}
        />
        <DonutBreakdownCard
          title="Tickets by Category"
          icon={<Layers className="h-4 w-4 text-[#6222cc]" />}
          centerValue="428"
          centerValue={String(total)}
          centerSubtitle="Tickets"
          slices={CATEGORY_SLICES}
          slices={categorySlices}
        />
        <DonutBreakdownCard
          title="Tickets by Priority"
          icon={<AlertCircle className="h-4 w-4 text-[#6222cc]" />}
          centerValue="428"
          centerValue={String(total)}
          centerSubtitle="Tickets"
          slices={PRIORITY_SLICES}
          slices={prioritySlices}
        />
      </div>

      {/* Row 3: SLA Performance + Top Support Topics + Quick Actions */}
      {/* Row 3: SLA Ring + Top Topics + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SlaRingCard
          percentage={97.4}
          metCount="417"
          breachedCount="11"
          complianceText="97.4%"
          percentage={slaCompliance}
          metCount={String(slaMet)}
          breachedCount={String(slaBreached)}
          complianceText={`${slaCompliance}%`}
        />

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col">
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-xs flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <Layers className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Top Support Topics (Last 30 Days)
            </h3>
            <h3 className="text-sm font-bold text-slate-900">Top Support Topics</h3>
          </div>
          <div className="space-y-3 flex-1 justify-center flex flex-col">
            {TOPIC_BARS.map((item) => (
            {topicBars.length === 0 ? (
              <p className="text-xs text-slate-500">No topic data for this period.</p>
            ) : topicBars.map((item) => (
              <div key={item.name} className="grid grid-cols-12 items-center gap-2 text-xs">
                <span className="col-span-5 font-medium text-slate-700 dark:text-slate-300 truncate">
                  {item.name}
                </span>
                <div className="col-span-4 h-3.5 bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
                  <div
                    className={cn('h-full rounded-sm', item.color)}
                    style={{ width: `${Math.min(100, (item.pct / 40) * 100)}%` }}
                  />
                <span className="col-span-5 font-medium text-slate-700 truncate">{item.name}</span>
                <div className="col-span-4 h-3.5 bg-slate-100 rounded-sm overflow-hidden">
                  <div className={cn('h-full rounded-sm', item.color)} style={{ width: `${item.width}%` }} />
                </div>
                <span className="col-span-3 text-right font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                <span className="col-span-3 text-right font-semibold text-slate-800 whitespace-nowrap">
                  {item.count} ({item.pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col">
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-xs flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Quick Actions</h3>
            <h3 className="text-sm font-bold text-slate-900">Quick Actions</h3>
          </div>
          <div className="grid grid-cols-2 gap-2.5 flex-1">
            <button
              type="button"
              onClick={() => router.push('/ticket-management/partner-support')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
            <button type="button" onClick={() => router.push('/ticket-management/partner-support')} className="rounded-xl border border-slate-200 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 cursor-pointer">
              <Plus className="h-5 w-5 text-[#6222cc]" />
              <span>Create Ticket</span>
            </button>
            <button
              type="button"
              onClick={() => toast.info('Opening Service Request')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
            <button type="button" onClick={() => router.push('/ticket-management/tickets')} className="rounded-xl border border-slate-200 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 cursor-pointer">
              <Layers className="h-5 w-5 text-[#6222cc]" />
              <span>Service Request</span>
              <span>All Tickets</span>
            </button>
            <button
              type="button"
              onClick={() => router.push('/knowledge-base')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
            <button type="button" onClick={() => router.push('/knowledge-base')} className="rounded-xl border border-slate-200 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 cursor-pointer">
              <BookOpen className="h-5 w-5 text-[#6222cc]" />
              <span>Knowledge Base</span>
            </button>
            <button
              type="button"
              onClick={() => toast.info('Opening Training & Videos')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
            <button type="button" onClick={() => router.push('/dashboard/support-performance')} className="rounded-xl border border-slate-200 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 cursor-pointer">
              <PlayCircle className="h-5 w-5 text-[#6222cc]" />
              <span>Training & Videos</span>
              <span>Reports</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 4: Recent Tickets */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Recent Tickets</h3>
          <button
            type="button"
            onClick={() => router.push('/ticket-management/partner-support')}
            className="text-xs font-semibold text-[#6222cc] hover:underline flex items-center gap-1 cursor-pointer"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </button>
      {/* Row 4: Top Partners + Requester Split + Status & Agent Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-xs overflow-x-auto">
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900">Top Partners &amp; Resolution Rate</h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="text-slate-500 border-b border-slate-100">
              <tr>
                <th className="pb-2">Partner</th>
                <th className="pb-2 text-right">Tickets</th>
                <th className="pb-2 text-right">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topPartners.length === 0 ? (
                <tr><td colSpan={3} className="py-4 text-center text-slate-500">No partner tickets yet.</td></tr>
              ) : topPartners.slice(0, 6).map((p) => {
                const rateRow = partnerRates.find((r) => r.Partner_Id === p.Partner_Id);
                return (
                  <tr key={String(p.Partner_Id)}>
                    <td className="py-1.5 font-medium text-slate-800">{p.Partner_Name || `Partner #${p.Partner_Id}`}</td>
                    <td className="py-1.5 text-right">{p.Count}</td>
                    <td className="py-1.5 text-right font-semibold">{rateRow?.Resolution_Percentage ?? 0}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">Requester Breakdown</h3>
            <div className="space-y-1.5 text-xs">
              {teamMemberSplit.map((t) => (
                <div key={t.Type} className="flex justify-between py-1 border-b border-slate-100 last:border-0">
                  <span className="text-slate-700 font-medium">{t.Type}</span>
                  <span className="font-bold text-slate-900">{t.Count}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">Status Breakdown</h3>
            <div className="flex flex-wrap gap-2 text-xs">
              {statuses.map((s) => (
                <span key={s.Status} className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                  {s.Status === 'Fixed' ? 'Resolved' : s.Status}: <strong>{s.Count}</strong>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-xs overflow-x-auto">
          <div className="flex items-center gap-2 mb-3">
            <Users className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900">Agent Performance</h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="text-slate-500 border-b border-slate-100">
              <tr>
                <th className="pb-2">Agent</th>
                <th className="pb-2 text-right">Total</th>
                <th className="pb-2 text-right">Fixed</th>
                <th className="pb-2 text-right">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {agents.length === 0 ? (
                <tr><td colSpan={4} className="py-4 text-center text-slate-500">No agent data.</td></tr>
              ) : agents.slice(0, 6).map((a) => (
                <tr key={a.Assigned_To}>
                  <td className="py-1.5 font-medium text-slate-800">{a.Agent}</td>
                  <td className="py-1.5 text-right">{a.Total}</td>
                  <td className="py-1.5 text-right text-emerald-700">{a.Resolved}</td>
                  <td className="py-1.5 text-right font-semibold">{a.Resolution_Percentage}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row 5: Recent Tickets */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">Recent Tickets ({ticketsCount})</h3>
          <div className="flex items-center gap-2">
            <select
              value={ticketFilter}
              onChange={(e) => { setTicketFilter(e.target.value as typeof ticketFilter); setPage(1); }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs"
            >
              <option value="recent">All Recent</option>
              <option value="overdue">Overdue</option>
              <option value="critical">Critical (P0)</option>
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
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-900 font-bold">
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
                <th className="p-3">#</th>
                <th className="p-3">Ticket ID</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Partner</th>
                <th className="p-3">Category</th>
                <th className="p-3">Priority</th>
                <th className="p-3">Status</th>
                <th className="p-3">Assigned To</th>
                <th className="p-3 text-center">SLA</th>
                <th className="p-3">Updated On</th>
                <th className="p-3 text-center">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {RECENT_TICKETS.map((t) => (
                <tr key={t.id} className="hover:bg-purple-50/25 dark:hover:bg-purple-950/20">
                  <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{t.no}</td>
                  <td className="p-3 font-bold text-[#6222cc]">{t.id}</td>
                  <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">{t.subject}</td>
                  <td className="p-3 font-medium text-slate-800 dark:text-slate-200">{t.partner}</td>
                  <td className="p-3 font-medium text-slate-800 dark:text-slate-200">{t.category}</td>
            <tbody className="divide-y divide-slate-100">
              {listQuery.isLoading ? (
                <tr><td colSpan={11} className="p-6 text-center text-slate-500">Loading tickets...</td></tr>
              ) : tickets.length === 0 ? (
                <tr><td colSpan={11} className="p-6 text-center text-slate-500">No partner tickets found.</td></tr>
              ) : tickets.map((t, i) => (
                <tr key={t.id} className="hover:bg-purple-50/25">
                  <td className="p-3 font-semibold text-slate-800">{(page - 1) * 10 + i + 1}</td>
                  <td className="p-3 font-bold text-[#6222cc]">{t.TicketManagement_Id}</td>
                  <td className="p-3 font-semibold text-slate-900">{t.Subject || t.Related_Module || '—'}</td>
                  <td className="p-3 font-medium text-slate-800">{t.Partner_Name || (t.Partner_Id ? `Partner #${t.Partner_Id}` : '—')}</td>
                  <td className="p-3 font-medium text-slate-800">{t.Category || 'Unspecified'}</td>
                  <td className="p-3">
                    <span
                      className={cn(
                        'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                        t.priority === 'High'
                          ? 'bg-rose-100 text-rose-700'
                          : t.priority === 'Medium'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-100 text-emerald-700'
                      )}
                    >
                      {t.priority}
                    <span className={cn(
                      'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                      t.Priority === 'P0-Critical' || t.Priority === 'P1-High'
                        ? 'bg-rose-100 text-rose-700'
                        : t.Priority === 'P2-Medium'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-emerald-100 text-emerald-700',
                    )}>
                      {t.Priority}
                    </span>
                  </td>
                  <td className="p-3">
                    <span
                      className={cn(
                        'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                        t.status === 'Open'
                          ? 'bg-rose-100 text-rose-700'
                          : t.status === 'In Progress'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-emerald-100 text-emerald-700'
                      )}
                    >
                      {t.status}
                    <span className={cn(
                      'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                      t.Ticket_Status === 'Open' || t.Ticket_Status === 'New'
                        ? 'bg-rose-100 text-rose-700'
                        : t.Ticket_Status === 'In Progress'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-emerald-100 text-emerald-700',
                    )}>
                      {t.Ticket_Status === 'Fixed' ? 'Resolved' : t.Ticket_Status === 'Pending' ? 'On Hold' : t.Ticket_Status}
                    </span>
                  </td>
                  <td className="p-3 font-medium text-slate-800 dark:text-slate-200">{t.assignedTo}</td>
                  <td className="p-3 font-medium text-slate-800">{t.Assigned_To_Name || 'Unassigned'}</td>
                  <td className="p-3 text-center">
                    {t.sla === 'on_track' ? (
                    {t.SLA_Status === 'breached' ? (
                      <AlertTriangle className="h-4 w-4 text-rose-600 inline" />
                    ) : t.SLA_Status === 'at_risk' ? (
                      <Clock className="h-4 w-4 text-amber-500 inline" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 inline" />
                    ) : (
                      <Clock className="h-4 w-4 text-amber-500 inline" />
                    )}
                  </td>
                  <td className="p-3 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {t.updatedOn}
                  <td className="p-3 font-medium text-slate-700 whitespace-nowrap">{formatDateTime(t.Updated_Date)}</td>
                  <td className="p-3 text-center">
                    <button
                      type="button"
                      onClick={() => router.push('/ticket-management/partner-support')}
                      className="p-1 text-slate-900 hover:text-[#6222cc] cursor-pointer"
                    >
                      <Eye className="h-4 w-4 stroke-[2.2]" />
                    </button>
                  </td>
                  <td className="p-3 text-center whitespace-nowrap min-w-[104px]">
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
                      <button
                        type="button"
                        onClick={() => router.push('/ticket-management/partner-support')}
                        className="p-1 text-slate-900 dark:text-slate-100 hover:text-[#6222cc] cursor-pointer shrink-0"
                      >
                        <MoreVertical className="h-4 w-4 stroke-[2.2] shrink-0" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-100 text-[11px] text-slate-500">
          <span>Page {page} · {ticketsCount} total</span>
          <div className="flex gap-1.5">
            <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
            <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={page * 10 >= ticketsCount} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
