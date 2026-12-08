'use client';

import React, { useState } from 'react';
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
  MoreVertical,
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

const TREND_DATA = [
  { month: 'Jun', primary: 120, secondary: 112 },
  { month: 'Jul', primary: 138, secondary: 130 },
  { month: 'Aug', primary: 162, secondary: 152 },
  { month: 'Sep', primary: 174, secondary: 165 },
  { month: 'Oct', primary: 196, secondary: 186 },
  { month: 'Nov', primary: 214, secondary: 204 },
];

const CATEGORY_SLICES = [
  { name: 'Implementation', value: 164, color: '#3b82f6', labelText: 'Implementation – 38.3% (164)' },
  { name: 'Product Issue', value: 105, color: '#22c55e', labelText: 'Product Issue – 24.5% (105)' },
  { name: 'Training & Certification', value: 60, color: '#eab308', labelText: 'Training & Certification – 14.0% (60)' },
  { name: 'Account & Access', value: 38, color: '#ec4899', labelText: 'Account & Access – 8.9% (38)' },
  { name: 'Billing & Commission', value: 29, color: '#8b5cf6', labelText: 'Billing & Commission – 6.8% (29)' },
  { name: 'Others', value: 32, color: '#7dd3fc', labelText: 'Others – 7.5% (32)' },
];

const PRIORITY_SLICES = [
  { name: 'Critical', value: 24, color: '#ef4444', labelText: 'Critical – 5.6% (24)' },
  { name: 'High', value: 79, color: '#f97316', labelText: 'High – 18.5% (79)' },
  { name: 'Medium', value: 191, color: '#eab308', labelText: 'Medium – 44.6% (191)' },
  { name: 'Low', value: 134, color: '#22c55e', labelText: 'Low – 31.3% (134)' },
];

const TOPIC_BARS = [
  { name: 'Implementation Support', count: 164, pct: 38.3, color: 'bg-[#8b5cf6]' },
  { name: 'Product Issues / Bugs', count: 105, pct: 24.5, color: 'bg-blue-400' },
  { name: 'Training & Usage', count: 60, pct: 14.0, color: 'bg-amber-400' },
  { name: 'Access & User Mgmt', count: 38, pct: 8.9, color: 'bg-emerald-300' },
  { name: 'Billing & Commissions', count: 29, pct: 6.8, color: 'bg-indigo-200' },
];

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
            onClick={() => router.push('/ticket-management/partner-support')}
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
        />
        <DonutBreakdownCard
          title="Tickets by Category"
          icon={<Layers className="h-4 w-4 text-[#6222cc]" />}
          centerValue="428"
          centerSubtitle="Tickets"
          slices={CATEGORY_SLICES}
        />
        <DonutBreakdownCard
          title="Tickets by Priority"
          icon={<AlertCircle className="h-4 w-4 text-[#6222cc]" />}
          centerValue="428"
          centerSubtitle="Tickets"
          slices={PRIORITY_SLICES}
        />
      </div>

      {/* Row 3: SLA Performance + Top Support Topics + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SlaRingCard
          percentage={97.4}
          metCount="417"
          breachedCount="11"
          complianceText="97.4%"
        />

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <Layers className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Top Support Topics (Last 30 Days)
            </h3>
          </div>
          <div className="space-y-3 flex-1 justify-center flex flex-col">
            {TOPIC_BARS.map((item) => (
              <div key={item.name} className="grid grid-cols-12 items-center gap-2 text-xs">
                <span className="col-span-5 font-medium text-slate-700 dark:text-slate-300 truncate">
                  {item.name}
                </span>
                <div className="col-span-4 h-3.5 bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
                  <div
                    className={cn('h-full rounded-sm', item.color)}
                    style={{ width: `${Math.min(100, (item.pct / 40) * 100)}%` }}
                  />
                </div>
                <span className="col-span-3 text-right font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                  {item.count} ({item.pct}%)
                </span>
              </div>
            ))}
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
              onClick={() => router.push('/ticket-management/partner-support')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Plus className="h-5 w-5 text-[#6222cc]" />
              <span>Create Ticket</span>
            </button>
            <button
              type="button"
              onClick={() => toast.info('Opening Service Request')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Layers className="h-5 w-5 text-[#6222cc]" />
              <span>Service Request</span>
            </button>
            <button
              type="button"
              onClick={() => toast.info('Opening Knowledge Base')}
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
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Recent Tickets</h3>
          <button
            type="button"
            onClick={() => router.push('/ticket-management/partner-support')}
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
              {RECENT_TICKETS.map((t) => (
                <tr key={t.id} className="hover:bg-purple-50/25 dark:hover:bg-purple-950/20">
                  <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{t.no}</td>
                  <td className="p-3 font-bold text-[#6222cc]">{t.id}</td>
                  <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">{t.subject}</td>
                  <td className="p-3 font-medium text-slate-800 dark:text-slate-200">{t.partner}</td>
                  <td className="p-3 font-medium text-slate-800 dark:text-slate-200">{t.category}</td>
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
                  <td className="p-3 font-medium text-slate-800 dark:text-slate-200">{t.assignedTo}</td>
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
      </div>
    </div>
  );
}
