'use client';

import React, { useState } from 'react';
import {
  BarChart3,
  Download,
  Folder,
  CheckCircle2,
  RefreshCw,
  Clock,
  Target,
  TrendingUp,
  Layers,
  Users,
  Lightbulb,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
} from 'recharts';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { DonutBreakdownCard } from './SupportDashboardShared';

import {
  useGetSupportPerformanceDashboardQuery,
  useGetSupportPerformanceFiltersQuery,
  useExportSupportPerformanceMutation,
  type PerformanceParams, type SupportFormat,
} from '@/service/api/supportDashboardsApi';

const field = 'h-9 max-w-48 rounded-lg border bg-white dark:bg-slate-900 px-2 text-xs';
const colors = ['#6d28d9', '#22c55e', '#eab308', '#2563eb', '#ec4899', '#0891b2', '#64748b'];

function range(days: number) {
  const end = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const start = new Date(end + 'T00:00:00Z');
  start.setUTCDate(start.getUTCDate() - days + 1);
  return { start_date: start.toISOString().slice(0, 10), end_date: end };
}

function display(value: number | null | undefined, unit = '') {
  return value == null ? '—' : value.toLocaleString('en-IN') + unit;
}

export function SupportPerformanceDashboardScreen() {
  const [period, setPeriod] = useState('30');
  const [filters, setFilters] = useState<PerformanceParams>(() => ({ ...range(30), support_type: 'all' }));
  const [format, setFormat] = useState<SupportFormat>('csv');
  const { start_date, end_date } = filters;
  const invalid = !start_date || !end_date || start_date < '1900-01-01' || start_date > end_date ||
    Date.parse(end_date) - Date.parse(start_date) > 3660 * 86400000;
  const options = useGetSupportPerformanceFiltersQuery();
  const dashboard = useGetSupportPerformanceDashboardQuery(filters, { skip: invalid, refetchOnMountOrArgChange: true });
  const [download, { isLoading: exporting }] = useExportSupportPerformanceMutation();
  const data = dashboard.currentData;

  async function handleExport() {
    try {
      await download({ ...filters, format }).unwrap();
    } catch {
      toast.error('Could not download support performance. Please retry.');
    }
  }

  function metric(key: keyof NonNullable<typeof data>['kpis'], unit = '') {
    const delta = data?.changes[key];
    const inverse = key === 'avg_assignment_minutes' || key === 'avg_resolution_hours';
    const neutral = !delta || key === 'total_tickets' || key === 'in_progress';
    return {
      value: display(data?.kpis[key], unit),
      pill: delta == null ? '—' : (delta > 0 ? '+' : '') + delta + (key === 'sla_compliance' ? ' pp' : '%'),
      pillClass: neutral ? 'bg-slate-100 text-slate-600' :
        (inverse ? delta < 0 : delta > 0) ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700',
    };
  }

  return (
    <div className="flex flex-col gap-4 w-full pb-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] dark:bg-purple-950/60 text-[#6222cc] flex items-center justify-center shrink-0">
            <BarChart3 className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Support Performance
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Measure support efficiency, SLA compliance and team performance.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Export format" className={field} value={format}
            onChange={e => setFormat(e.target.value as SupportFormat)}>
            <option value="csv">CSV</option>
            <option value="xlsx">Excel (.xlsx)</option>
            <option value="pdf">PDF</option>
          </select>
          <Button disabled={invalid || !data || dashboard.isError || exporting || dashboard.isFetching}
            onClick={handleExport} className="bg-[#6222cc] text-white">
            <Download className="h-4 w-4" /> {exporting ? 'Exporting…' : 'Export'}
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 p-3 border rounded-xl text-xs bg-white dark:bg-slate-900">
        <select aria-label="Period" className={field} value={period} onChange={e => {
          setPeriod(e.target.value);
          if (e.target.value) setFilters({ ...filters, ...range(Number(e.target.value)) });
        }}>
          {[7, 30, 90].map(days => <option key={days} value={days}>Last {days} days</option>)}
          <option value="">Custom dates</option>
        </select>
        {(['start_date', 'end_date'] as const).map(key => (
          <label key={key} className="flex items-center gap-2">
            {key === 'start_date' ? 'From' : 'To'}
            <input type="date" className={field} required value={filters[key]} min="1900-01-01"
              onChange={e => { setPeriod(''); setFilters({ ...filters, [key]: e.target.value }); }} />
          </label>
        ))}
        <select aria-label="Support type" className={field} value={filters.support_type}
          onChange={e => setFilters({ ...filters, support_type: e.target.value })}>
          <option value="all">All support</option>
          <option value="customer">Customer</option>
          <option value="partner">Partner</option>
        </select>
        {([
          ['product_id', 'Product', options.data?.products],
          ['group', 'Group', options.data?.groups.map(name => ({ id: name, name }))],
          ['agent_id', 'Agent', options.data?.agents],
        ] as const).map(([key, label, items]) => (
          <select key={key} aria-label={label} className={field} disabled={!items} value={filters[key] ?? ''}
            onChange={e => setFilters({ ...filters, [key]: e.target.value || undefined })}>
            <option value="">All {label.toLowerCase()}s</option>
            {items?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        ))}
        <Button variant="outline" onClick={() => {
          setFilters({ ...range(30), support_type: 'all' });
          setPeriod('30');
        }}>Reset</Button>
        {options.isError && <div role="alert">Could not load filters. <Button onClick={() => options.refetch()}>Retry</Button></div>}
      </div>
      {invalid ? <p role="alert">Choose valid dates in order, up to 3,661 days apart inclusive.</p>
        : dashboard.isError ? <p role="alert">Could not load support performance. <Button onClick={() => dashboard.refetch()}>Retry</Button></p>
        : !data ? <p role="status">Loading support performance…</p>
        : !data.kpis.total_tickets ? <p role="status">No tickets for these filters.</p>
        : <>
      <p className="text-xs text-slate-500">
        Tickets grouped by creation date. Changes compare the preceding period of equal length.
        SLA measures eligible fixed tickets closed by their due date.
      </p>
      {/* Row 1: 6 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            icon: <Folder className="h-4 w-4 text-[#6222cc]" />,
            label: 'Total Tickets',
            ...metric('total_tickets'),
          },
          {
            icon: <CheckCircle2 className="h-4 w-4 text-[#6222cc]" />,
            label: 'Resolved',
            ...metric('resolved'),
          },
          {
            icon: <RefreshCw className="h-4 w-4 text-[#6222cc]" />,
            label: 'In Progress',
            ...metric('in_progress'),
          },
          {
            icon: <Clock className="h-4 w-4 text-[#6222cc]" />,
            label: 'Avg. Assignment Time',
            ...metric('avg_assignment_minutes', ' min'),
          },
          {
            icon: <CheckCircle2 className="h-4 w-4 text-[#6222cc]" />,
            label: 'Avg. Resolution Time',
            ...metric('avg_resolution_hours', ' hrs'),
          },
          {
            icon: <Target className="h-4 w-4 text-[#6222cc]" />,
            label: 'SLA Compliance',
            ...metric('sla_compliance', '%'),
          },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-3.5 shadow-xs space-y-2.5"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span className="w-7 h-7 rounded-full bg-purple-100 dark:bg-purple-950/60 flex items-center justify-center shrink-0">
                {card.icon}
              </span>
              <span className="truncate">{card.label}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                {card.value}
              </span>
              <span className={cn('px-2 py-0.5 rounded-full text-[11px] font-bold', card.pillClass)}>
                {card.pill}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Row 2: 3 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Grouped Bar Chart */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#6222cc]" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Ticket Trend</h3>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#c4b5fd] inline-block" /> Created
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#6d28d9] inline-block" /> Resolved
              </span>
            </div>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.ticket_trend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Bar dataKey="created" name="Created" fill="#c4b5fd" radius={[3, 3, 0, 0]} barSize={12} />
                <Bar dataKey="resolved" name="Resolved" fill="#6d28d9" radius={[3, 3, 0, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Donut */}
        <DonutBreakdownCard
          title="Tickets by Status"
          icon={<Layers className="h-4 w-4 text-[#6222cc]" />}
          centerValue={display(data.kpis.total_tickets)}
          centerSubtitle="Tickets"
          slices={data.tickets_by_status.map((item, index) => ({
            ...item, color: colors[index % colors.length], labelText: item.name + ' · ' + display(item.value),
          }))}
        />

        {/* SLA Compliance Trend Area Chart */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#6222cc]" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                SLA Compliance Trend
              </h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
              {display(data.kpis.sla_compliance, '%')}
            </span>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.ticket_trend} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="slaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip formatter={(v) => [`${v}%`, 'SLA Compliance']} contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Area
                  type="monotone"
                  dataKey="sla"
                  stroke="#6d28d9"
                  strokeWidth={2}
                  fill="url(#slaGrad)"
                  dot={{ r: 3.5, fill: '#ffffff', stroke: '#6d28d9', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Tickets by Category + Support Team Performance + Key Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Tickets by Category */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <Layers className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Tickets by Category
            </h3>
          </div>
          <div className="space-y-3 flex-1 justify-center flex flex-col">
            {data.category_breakdown.map((cat, index) => (
              <div key={cat.name} className="grid grid-cols-12 items-center gap-2 text-xs">
                <span className="col-span-4 font-medium text-slate-700 dark:text-slate-300 truncate">
                  {cat.name}
                </span>
                <div className="col-span-5 h-3.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ backgroundColor: colors[index % colors.length], width: `${cat.pct}%` }}
                  />
                </div>
                <span className="col-span-3 text-right font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                  {cat.pct}% ({cat.count})
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Support Team Performance */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs overflow-hidden">
          <div className="flex items-center gap-2 mb-3">
            <Users className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Support Team Performance
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
                <tr>
                  <th className="py-2 font-bold">Agent</th>
                  <th className="py-2 font-bold text-center">Assigned</th>
                  <th className="py-2 font-bold text-center">Resolved</th>
                  <th className="py-2 font-bold text-center">Avg. Resolution</th>
                  <th className="py-2 font-bold text-right">SLA %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {!data.team_performance.length && <tr><td colSpan={5}>No assigned agents.</td></tr>}
                {data.team_performance.map((agent) => (
                  <tr key={agent.id} className="hover:bg-purple-50/25">
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0',
                            'bg-purple-100 text-purple-700'
                          )}
                        >
                          {agent.name.slice(0, 2).toUpperCase()}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {agent.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 text-center font-medium text-slate-800 dark:text-slate-200">
                      {agent.assigned}
                    </td>
                    <td className="py-2.5 text-center font-medium text-slate-800 dark:text-slate-200">
                      {agent.resolved}
                    </td>
                    <td className="py-2.5 text-center font-medium text-slate-800 dark:text-slate-200">
                      {display(agent.avg_resolution_hours, ' hrs')}
                    </td>
                    <td className="py-2.5 text-right">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                        {display(agent.sla, '%')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Key Insights */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Key Insights</h3>
          </div>
          <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
            {data.key_insights.map((ins, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <p className="leading-snug">
                  {ins}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
      </>}
    </div>
  );
}
