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
import { DonutBreakdownCard, exportRowsToCsv } from './SupportDashboardShared';

const DAILY_TREND = [
  { day: 'Nov 1', created: 52, resolved: 44 },
  { day: 'Nov 5', created: 68, resolved: 60 },
  { day: 'Nov 10', created: 66, resolved: 58 },
  { day: 'Nov 15', created: 64, resolved: 54 },
  { day: 'Nov 20', created: 62, resolved: 50 },
  { day: 'Nov 25', created: 80, resolved: 69 },
  { day: 'Nov 30', created: 60, resolved: 53 },
];

const STATUS_SLICES = [
  { name: 'Resolved', value: 1156, color: '#6d28d9', labelText: 'Resolved – 1,156 (92.6%)' },
  { name: 'In Progress', value: 62, color: '#3b82f6', labelText: 'In Progress – 62 (5.0%)' },
  { name: 'On Hold', value: 18, color: '#facc15', labelText: 'On Hold – 18 (1.4%)' },
  { name: 'Reopened', value: 12, color: '#ef4444', labelText: 'Reopened – 12 (1.0%)' },
];

const SLA_TREND = [
  { day: 'Nov 1', sla: 92.0 },
  { day: 'Nov 5', sla: 92.8 },
  { day: 'Nov 10', sla: 94.7 },
  { day: 'Nov 15', sla: 94.9 },
  { day: 'Nov 20', sla: 95.1 },
  { day: 'Nov 25', sla: 96.0 },
  { day: 'Nov 30', sla: 96.2 },
];

const CATEGORY_BREAKDOWN = [
  { name: 'Technical Issue', pct: 32, count: 399, color: 'bg-[#6d28d9]' },
  { name: 'How To / Usage', pct: 20, count: 250, color: 'bg-[#8b5cf6]' },
  { name: 'Bug / Defect', pct: 16, count: 200, color: 'bg-[#a78bfa]' },
  { name: 'Configuration', pct: 12, count: 150, color: 'bg-[#a78bfa]' },
  { name: 'Product Query', pct: 10, count: 125, color: 'bg-[#c4b5fd]' },
  { name: 'Others', pct: 10, count: 124, color: 'bg-[#c4b5fd]' },
];

const TEAM_ROWS = [
  { initials: 'KR', bg: 'bg-purple-100 text-[#6222cc]', name: 'Karthik R', assigned: 286, resolved: 272, avgRes: '4.1 hrs', sla: '97.2%' },
  { initials: 'PS', bg: 'bg-indigo-100 text-indigo-700', name: 'Priya S', assigned: 248, resolved: 235, avgRes: '4.5 hrs', sla: '96.8%' },
  { initials: 'SM', bg: 'bg-rose-100 text-rose-700', name: 'Suresh M', assigned: 231, resolved: 214, avgRes: '4.9 hrs', sla: '95.7%' },
  { initials: 'AV', bg: 'bg-amber-100 text-amber-700', name: 'Anitha V', assigned: 180, resolved: 169, avgRes: '4.6 hrs', sla: '96.1%' },
  { initials: 'VP', bg: 'bg-purple-100 text-[#6222cc]', name: 'Vignesh P', assigned: 142, resolved: 134, avgRes: '4.8 hrs', sla: '95.1%' },
];

const INSIGHTS = [
  { prefix: 'SLA compliance at ', bold: '96.2%', suffix: ' (↑ 2.8 pp)' },
  { prefix: 'Average resolution time ', bold: 'improved by 32%', suffix: '' },
  { prefix: 'Ticket volume increased by ', bold: '12%', suffix: ' vs. previous period' },
  { prefix: '', bold: '92.6%', suffix: ' of tickets resolved within SLA' },
  { prefix: '', bold: 'Technical Issues', suffix: ' is the top category (32%)' },
];

export function SupportPerformanceDashboardScreen() {
  const [period, setPeriod] = useState('Last 30 Days');
  const [product, setProduct] = useState('All Products');
  const [group, setGroup] = useState('All Groups');

  const handleExport = () => {
    exportRowsToCsv(
      'support-performance.csv',
      ['Agent', 'Assigned', 'Resolved', 'Avg. Resolution', 'SLA %'],
      TEAM_ROWS.map((r) => [r.name, r.assigned, r.resolved, r.avgRes, r.sla])
    );
    toast.success('Support Performance exported to CSV');
  };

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

        <div className="flex flex-wrap items-end gap-2.5 shrink-0">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-semibold text-slate-500">Period</span>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <option value="Last 30 Days">Last 30 Days</option>
              <option value="Last 7 Days">Last 7 Days</option>
              <option value="Last 90 Days">Last 90 Days</option>
            </select>
          </div>

          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-semibold text-slate-500">Product</span>
            <select
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <option value="All Products">All Products</option>
              <option value="Education">Education</option>
              <option value="CRM">CRM</option>
              <option value="Retail">Retail</option>
            </select>
          </div>

          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-semibold text-slate-500">Support Group</span>
            <select
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <option value="All Groups">All Groups</option>
              <option value="Tier 1">Tier 1</option>
              <option value="Tier 2">Tier 2</option>
              <option value="Implementation">Implementation</option>
            </select>
          </div>

          <Button
            type="button"
            onClick={handleExport}
            className="h-9 px-4 text-xs font-semibold bg-[#6222cc] hover:bg-[#5219b0] text-white gap-1.5 rounded-lg cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>
        </div>
      </div>

      {/* Row 1: 6 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            icon: <Folder className="h-4 w-4 text-[#6222cc]" />,
            label: 'Total Tickets',
            value: '1,248',
            pill: '↑ +12%',
            pillClass: 'bg-emerald-100 text-emerald-700',
          },
          {
            icon: <CheckCircle2 className="h-4 w-4 text-[#6222cc]" />,
            label: 'Resolved',
            value: '1,156',
            pill: '↑ +15%',
            pillClass: 'bg-emerald-100 text-emerald-700',
          },
          {
            icon: <RefreshCw className="h-4 w-4 text-[#6222cc]" />,
            label: 'In Progress',
            value: '62',
            pill: '↓ -8%',
            pillClass: 'bg-rose-100 text-rose-700',
          },
          {
            icon: <Clock className="h-4 w-4 text-[#6222cc]" />,
            label: 'Avg. First Response',
            value: '18 min',
            pill: '↓ -28%',
            pillClass: 'bg-emerald-100 text-emerald-700',
          },
          {
            icon: <CheckCircle2 className="h-4 w-4 text-[#6222cc]" />,
            label: 'Avg. Resolution Time',
            value: '4.6 hrs',
            pill: '↓ -32%',
            pillClass: 'bg-emerald-100 text-emerald-700',
          },
          {
            icon: <Target className="h-4 w-4 text-[#6222cc]" />,
            label: 'SLA Compliance',
            value: '96.2%',
            pill: '↑ +2.8 pp',
            pillClass: 'bg-emerald-100 text-emerald-700',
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
              <BarChart data={DAILY_TREND} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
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
          centerValue="1,248"
          centerSubtitle="Tickets"
          slices={STATUS_SLICES}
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
              96.2%
            </span>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={SLA_TREND} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="slaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  domain={[90, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip formatter={(v: any) => [`${v}%`, 'SLA Compliance']} contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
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
            {CATEGORY_BREAKDOWN.map((cat) => (
              <div key={cat.name} className="grid grid-cols-12 items-center gap-2 text-xs">
                <span className="col-span-4 font-medium text-slate-700 dark:text-slate-300 truncate">
                  {cat.name}
                </span>
                <div className="col-span-5 h-3.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={cn('h-full rounded-full', cat.color)}
                    style={{ width: `${Math.min(100, cat.pct * 2.8)}%` }}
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
                {TEAM_ROWS.map((agent) => (
                  <tr key={agent.name} className="hover:bg-purple-50/25">
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0',
                            agent.bg
                          )}
                        >
                          {agent.initials}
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
                      {agent.avgRes}
                    </td>
                    <td className="py-2.5 text-right">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                        {agent.sla}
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
            {INSIGHTS.map((ins, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <p className="leading-snug">
                  {ins.prefix}
                  <strong className="text-slate-900 dark:text-slate-100">{ins.bold}</strong>
                  {ins.suffix}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
