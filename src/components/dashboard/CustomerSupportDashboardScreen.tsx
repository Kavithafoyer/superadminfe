'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Headphones,
  Calendar,
  Download,
  Settings,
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
  Plus,
  BookOpen,
  BarChart3,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  BarLineTrendCard,
  DonutBreakdownCard,
  exportRowsToCsv,
  KpiTintCard,
  SlaRingCard,
} from './SupportDashboardShared';

const TREND_DATA = [
  { month: 'Jun', primary: 180, secondary: 165 },
  { month: 'Jul', primary: 195, secondary: 182 },
  { month: 'Aug', primary: 210, secondary: 198 },
  { month: 'Sep', primary: 228, secondary: 215 },
  { month: 'Oct', primary: 236, secondary: 226 },
  { month: 'Nov', primary: 248, secondary: 242 },
];

const STATUS_SLICES = [
  { name: 'Resolved', value: 982, color: '#22c55e', labelText: 'Resolved – 78.7% (982)' },
  { name: 'In Progress', value: 142, color: '#3b82f6', labelText: 'In Progress – 11.4% (142)' },
  { name: 'Open', value: 68, color: '#ec4899', labelText: 'Open – 5.4% (68)' },
  { name: 'On Hold', value: 56, color: '#8b5cf6', labelText: 'On Hold – 4.5% (56)' },
];

const PRIORITY_SLICES = [
  { name: 'High', value: 178, color: '#ef4444', labelText: 'High – 14.3% (178)' },
  { name: 'Medium', value: 702, color: '#eab308', labelText: 'Medium – 56.3% (702)' },
  { name: 'Low', value: 318, color: '#22c55e', labelText: 'Low – 25.4% (318)' },
  { name: 'Critical', value: 50, color: '#0ea5e9', labelText: 'Critical – 4.0% (50)' },
];

const CATEGORY_BARS = [
  { name: 'Product Support', pct: 42.7, count: 532, color: 'bg-[#8b5cf6]' },
  { name: 'Implementation', pct: 21.8, count: 272, color: 'bg-blue-400' },
  { name: 'Billing & Payments', pct: 9.8, count: 122, color: 'bg-amber-400' },
  { name: 'Technical Issue', pct: 8.6, count: 107, color: 'bg-emerald-300' },
  { name: 'Others', pct: 17.1, count: 215, color: 'bg-indigo-200' },
];

const TOP_ISSUES = [
  { rank: 1, title: 'User access / login issues', count: 128 },
  { rank: 2, title: 'Data sync / integration', count: 96 },
  { rank: 3, title: 'Report generation', count: 82 },
  { rank: 4, title: 'Feature configuration', count: 68 },
  { rank: 5, title: 'Invoice / billing related', count: 54 },
];

const RECENT_TICKETS = [
  {
    no: 1,
    id: 'TKT-2026-0458',
    subject: 'Unable to generate admission report',
    customer: 'Sunrise School',
    priority: 'High',
    status: 'In Progress',
    sla: 'on_track',
    updatedOn: '30 Nov 2026 11:24 AM',
  },
  {
    no: 2,
    id: 'TKT-2026-0457',
    subject: 'CRM leads not sync with website',
    customer: 'ABC Solutions',
    priority: 'Medium',
    status: 'Open',
    sla: 'at_risk',
    updatedOn: '30 Nov 2026 10:40 AM',
  },
  {
    no: 3,
    id: 'TKT-2026-0456',
    subject: 'POS not printing invoice in retail',
    customer: 'Indra Store',
    priority: 'High',
    status: 'In Progress',
    sla: 'on_track',
    updatedOn: '29 Nov 2026 06:15 PM',
  },
  {
    no: 4,
    id: 'TKT-2026-0455',
    subject: 'Payroll calculation mismatch',
    customer: 'GreenField Group',
    priority: 'Medium',
    status: 'Resolved',
    sla: 'on_track',
    updatedOn: '29 Nov 2026 03:20 PM',
  },
  {
    no: 5,
    id: 'TKT-2026-0454',
    subject: 'Need help with user activation',
    customer: 'TechNova Systems',
    priority: 'Low',
    status: 'Resolved',
    sla: 'on_track',
    updatedOn: '29 Nov 2026 11:05 AM',
  },
];

export function CustomerSupportDashboardScreen() {
  const router = useRouter();
  const [dateRange, setDateRange] = useState('01 Nov 2026 – 30 Nov 2026');

  const handleExport = () => {
    exportRowsToCsv(
      'customer-support-dashboard.csv',
      ['#', 'Ticket ID', 'Subject', 'Customer', 'Priority', 'Status', 'Updated On'],
      RECENT_TICKETS.map((r) => [r.no, r.id, r.subject, r.customer, r.priority, r.status, r.updatedOn])
    );
    toast.success('Customer Support Dashboard exported');
  };

  return (
    <div className="flex flex-col gap-4 w-full pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] dark:bg-purple-950/60 text-[#6222cc] flex items-center justify-center shrink-0">
            <Headphones className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Customer Support Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Real-time view of support requests, SLA, and service performance.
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
            >
              <option value="01 Nov 2026 – 30 Nov 2026">01 Nov 2026 – 30 Nov 2026</option>
              <option value="Last 7 Days">Last 7 Days</option>
              <option value="Last 90 Days">Last 90 Days</option>
            </select>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleExport}
            className="h-9 px-3.5 text-xs font-medium bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 gap-1.5 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            Export
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => toast.info('Customer Support settings opened')}
            className="h-9 px-3.5 text-xs font-medium bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 gap-1.5 cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5 text-slate-500" />
            Settings
          </Button>
        </div>
      </div>

      {/* Row 1: 8 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        <KpiTintCard
          bgClass="bg-[#f5f2ff] dark:bg-purple-950/25"
          iconBgClass="bg-purple-100 text-[#6222cc]"
          icon={<Handshake className="h-4 w-4" />}
          value="1,248"
          label="Total Tickets"
          delta="▲ +12.6% MoM"
        />
        <KpiTintCard
          bgClass="bg-[#ecfdf5] dark:bg-emerald-950/25"
          iconBgClass="bg-emerald-100 text-emerald-600"
          icon={<CheckCircle2 className="h-4 w-4" />}
          value="982"
          label="Resolved (78.7%)"
          delta="▲ +15.4%"
        />
        <KpiTintCard
          bgClass="bg-[#fffbeb] dark:bg-amber-950/25"
          iconBgClass="bg-amber-100 text-amber-600"
          icon={<Hourglass className="h-4 w-4" />}
          value="142"
          label="In Progress (11.4%)"
          delta="▲ -6.2%"
        />
        <KpiTintCard
          bgClass="bg-[#fff1f2] dark:bg-rose-950/25"
          iconBgClass="bg-rose-100 text-rose-600"
          icon={<AlertTriangle className="h-4 w-4" />}
          value="68"
          label="Open (5.4%)"
          delta="▲ -18.1%"
        />
        <KpiTintCard
          bgClass="bg-[#f5f3ff] dark:bg-purple-950/25"
          iconBgClass="bg-purple-100 text-[#6222cc]"
          icon={<PauseCircle className="h-4 w-4" />}
          value="56"
          label="On Hold (4.5%)"
          delta="▲ -9.7%"
        />
        <KpiTintCard
          bgClass="bg-[#eff6ff] dark:bg-blue-950/25"
          iconBgClass="bg-blue-100 text-blue-600"
          icon={<Clock className="h-4 w-4" />}
          value="6.8 hrs"
          label="Avg. Response Time"
          delta="▼ -28.4%"
        />
        <KpiTintCard
          bgClass="bg-[#ecfdf5] dark:bg-emerald-950/25"
          iconBgClass="bg-emerald-100 text-emerald-600"
          icon={<CheckCircle2 className="h-4 w-4" />}
          value="18.6 hrs"
          label="Avg. Resolution Time"
          delta="▼ -32.1%"
        />
        <KpiTintCard
          bgClass="bg-[#f5f2ff] dark:bg-purple-950/25"
          iconBgClass="bg-purple-100 text-[#6222cc]"
          icon={<ShieldCheck className="h-4 w-4" />}
          value="95.4%"
          label="SLA Compliance"
          delta="▲ +2.8 pp"
        />
      </div>

      {/* Row 2: 3 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <BarLineTrendCard
          title="Ticket Trend"
          icon={<TrendingUp className="h-4 w-4 text-[#6222cc]" />}
          primaryLabel="Tickets Created"
          secondaryLabel="Tickets Resolved"
          data={TREND_DATA}
          yDomain={[0, 300]}
        />
        <DonutBreakdownCard
          title="Tickets by Status"
          icon={<Layers className="h-4 w-4 text-[#6222cc]" />}
          centerValue="1,248"
          centerSubtitle="Tickets"
          slices={STATUS_SLICES}
        />
        <DonutBreakdownCard
          title="Tickets by Priority"
          icon={<AlertCircle className="h-4 w-4 text-[#6222cc]" />}
          centerValue="1,248"
          centerSubtitle="Tickets"
          slices={PRIORITY_SLICES}
        />
      </div>

      {/* Row 3: SLA Performance + Tickets by Category + Top Issues */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SlaRingCard
          percentage={95.4}
          metCount="1,190"
          breachedCount="58"
          complianceText="95.4%"
        />

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <Layers className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Tickets by Category
            </h3>
          </div>
          <div className="space-y-3 flex-1 justify-center flex flex-col">
            {CATEGORY_BARS.map((item) => (
              <div key={item.name} className="grid grid-cols-12 items-center gap-2 text-xs">
                <span className="col-span-4 font-medium text-slate-700 dark:text-slate-300 truncate">
                  {item.name}
                </span>
                <div className="col-span-5 h-3.5 bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
                  <div
                    className={cn('h-full rounded-sm', item.color)}
                    style={{ width: `${Math.min(100, (item.pct / 45) * 100)}%` }}
                  />
                </div>
                <span className="col-span-3 text-right font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                  {item.pct}% ({item.count})
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Top Issues (Last 30 Days)
            </h3>
          </div>
          <div className="space-y-2.5 flex-1">
            {TOP_ISSUES.map((issue) => (
              <div
                key={issue.rank}
                className="flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-slate-800 last:border-0"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-[#6222cc] font-bold flex items-center justify-center text-[11px]">
                    {issue.rank}
                  </span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {issue.title}
                  </span>
                </div>
                <span className="font-bold text-slate-900 dark:text-slate-100">{issue.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 4: Recent Tickets + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-9 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Recent Tickets</h3>
            <button
              type="button"
              onClick={() => router.push('/ticket-management/customer-support')}
              className="text-xs font-semibold text-[#6222cc] hover:underline flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
                <tr>
                  <th className="p-3 font-bold">#</th>
                  <th className="p-3 font-bold">Ticket ID</th>
                  <th className="p-3 font-bold">Subject</th>
                  <th className="p-3 font-bold">Customer</th>
                  <th className="p-3 font-bold">Priority</th>
                  <th className="p-3 font-bold">Status</th>
                  <th className="p-3 font-bold text-center">SLA</th>
                  <th className="p-3 font-bold">Updated On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {RECENT_TICKETS.map((t) => (
                  <tr key={t.id} className="hover:bg-purple-50/25 dark:hover:bg-purple-950/20">
                    <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{t.no}</td>
                    <td className="p-3 font-bold text-[#6222cc]">{t.id}</td>
                    <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">{t.subject}</td>
                    <td className="p-3 font-medium text-slate-800 dark:text-slate-200">{t.customer}</td>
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
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      {t.sla === 'on_track' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 inline" />
                      ) : (
                        <Clock className="h-4 w-4 text-amber-500 inline" />
                      )}
                    </td>
                    <td className="p-3 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {t.updatedOn}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Quick Actions</h3>
          </div>
          <div className="grid grid-cols-2 gap-2.5 flex-1">
            <button
              type="button"
              onClick={() => router.push('/ticket-management/customer-support')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer transition-colors"
            >
              <Plus className="h-5 w-5 text-[#6222cc]" />
              <span>Create Ticket</span>
            </button>
            <button
              type="button"
              onClick={() => toast.info('Opening Service Request')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer transition-colors"
            >
              <Layers className="h-5 w-5 text-[#6222cc]" />
              <span>Service Request</span>
            </button>
            <button
              type="button"
              onClick={() => toast.info('Opening Knowledge Base')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer transition-colors"
            >
              <BookOpen className="h-5 w-5 text-[#6222cc]" />
              <span>Knowledge Base</span>
            </button>
            <button
              type="button"
              onClick={() => router.push('/dashboard/support-performance')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer transition-colors"
            >
              <BarChart3 className="h-5 w-5 text-[#6222cc]" />
              <span>Reports</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
