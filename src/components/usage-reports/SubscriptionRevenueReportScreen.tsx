'use client';

import React, { useState } from 'react';
import {
  BarChart3,
  Calendar,
  CreditCard,
  GraduationCap,
  Layers,
  RefreshCw,
  TrendingUp,
  UserMinus,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DateRangeOption,
  DonutChartWithLegend,
  DonutSegment,
  exportCsv,
  KpiTile,
  ReportCard,
  ReportsHeader,
} from './ReportsShell';

const MRR_ARR_TREND = [
  { month: 'Dec', mrr: 14.2, arr: 1.7 },
  { month: 'Jan', mrr: 15.8, arr: 1.9 },
  { month: 'Feb', mrr: 17.5, arr: 2.1 },
  { month: 'Mar', mrr: 19.2, arr: 2.3 },
  { month: 'Apr', mrr: 21.0, arr: 2.52 },
  { month: 'May', mrr: 22.8, arr: 2.74 },
  { month: 'Jun', mrr: 24.4, arr: 2.93 },
  { month: 'Jul', mrr: 26.2, arr: 3.14 },
  { month: 'Aug', mrr: 28.0, arr: 3.36 },
  { month: 'Sep', mrr: 29.8, arr: 3.58 },
  { month: 'Oct', mrr: 31.6, arr: 3.79 },
  { month: 'Nov', mrr: 33.5, arr: 4.02 },
];

const PLAN_SEGMENTS: DonutSegment[] = [
  { label: 'Free Core', value: 820, displayValue: '820', percentLabel: '56.5%', color: '#2563eb' },
  { label: 'Basic', value: 210, displayValue: '210', percentLabel: '14.5%', color: '#8b5cf6' },
  { label: 'Professional', value: 302, displayValue: '302', percentLabel: '20.8%', color: '#22c55e' },
  { label: 'Enterprise', value: 120, displayValue: '120', percentLabel: '8.3%', color: '#f59e0b' },
];

const PRODUCT_MRR_BARS = [
  { name: 'Education', value: 13.4, label: '₹13.4 L', color: '#3b82f6' },
  { name: 'IT', value: 6.7, label: '₹6.7 L', color: '#8b5cf6' },
  { name: 'People', value: 5.0, label: '₹5.0 L', color: '#22c55e' },
  { name: 'Retail', value: 5.0, label: '₹5.0 L', color: '#f59e0b' },
  { name: 'Real Estate', value: 3.4, label: '₹3.4 L', color: '#ec4899' },
];

const LIFECYCLE_FUNNEL = [
  { label: 'Sign-ups', value: '1,452', width: '100%', bg: 'from-violet-600 to-purple-600' },
  { label: 'Trials Started', value: '332 (22.9%)', width: '86%', bg: 'from-violet-500 to-purple-500' },
  { label: 'Converted to Paid', value: '300 (20.7%)', width: '74%', bg: 'from-sky-500 to-blue-500' },
  { label: 'Renewed', value: '1,035 (92.4%)', width: '64%', bg: 'from-emerald-500 to-green-500' },
  { label: 'Upgraded', value: '142 (12.7%)', width: '54%', bg: 'from-emerald-300 to-teal-300 text-slate-900' },
];

const RECENT_SUBS = [
  {
    rank: 1,
    customer: 'Sunrise School',
    product: 'Education',
    plan: 'Professional',
    type: 'Subscription',
    amount: '48,000',
    startDate: '01 Nov 2026',
    nextRenewal: '01 Nov 2027',
    status: 'Active',
  },
  {
    rank: 2,
    customer: 'Bright IT Services',
    product: 'IT',
    plan: 'Enterprise',
    type: 'Upgrade',
    amount: '1,20,000',
    startDate: '20 Oct 2026',
    nextRenewal: '20 Oct 2027',
    status: 'Active',
  },
  {
    rank: 3,
    customer: 'Metro Retail',
    product: 'Retail',
    plan: 'Basic',
    type: 'Renewal',
    amount: '24,000',
    startDate: '15 Oct 2026',
    nextRenewal: '15 Oct 2027',
    status: 'Active',
  },
  {
    rank: 4,
    customer: 'Greenfield Realty',
    product: 'Real Estate',
    plan: 'Professional',
    type: 'New Subscription',
    amount: '72,000',
    startDate: '10 Oct 2026',
    nextRenewal: '10 Oct 2027',
    status: 'Active',
  },
];

export function SubscriptionRevenueReportScreen() {
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_12_months');

  const handleExport = () => {
    exportCsv(
      'subscription-revenue-report.csv',
      ['#', 'Customer / Tenant', 'Product', 'Plan', 'Type', 'Amount (INR)', 'Start Date', 'Next Renewal', 'Status'],
      RECENT_SUBS.map((r) => [
        r.rank,
        r.customer,
        r.product,
        r.plan,
        r.type,
        r.amount,
        r.startDate,
        r.nextRenewal,
        r.status,
      ])
    );
    toast.success('Subscription & Revenue report exported');
  };

  return (
    <div className="space-y-4">
      <ReportsHeader
        icon={<Layers className="h-5 w-5" />}
        title="Subscription & Revenue"
        subtitle="Track subscriptions, recurring revenue, renewals, upgrades and overall revenue performance."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onExport={handleExport}
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiTile
          label="MRR (Monthly Recurring Revenue)"
          value="₹33.5 L"
          delta="+18%"
          tone="violet"
          icon={<Layers className="h-5 w-5" />}
        />
        <KpiTile
          label="ARR (Annual Recurring Revenue)"
          value="₹4.02 Cr"
          delta="+20%"
          tone="emerald"
          icon={<Calendar className="h-5 w-5" />}
        />
        <KpiTile
          label="Active Subscriptions"
          value="1,120"
          delta="+14%"
          tone="sky"
          icon={<Users className="h-5 w-5" />}
        />
        <KpiTile
          label="Renewal Rate"
          value="92.4%"
          delta="+2.8 pp"
          tone="amber"
          icon={<RefreshCw className="h-5 w-5" />}
        />
        <KpiTile
          label="Subscription Revenue"
          value="₹36.8 L"
          delta="+19%"
          tone="rose"
          icon={<GraduationCap className="h-5 w-5" />}
        />
      </div>

      {/* Row 1 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard
          title="MRR & ARR Trend"
          info
          className="xl:col-span-5"
          rightSlot={
            <div className="flex items-center gap-3 text-[11px] text-slate-600">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#6222cc]" />
                MRR
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-violet-300" />
                ARR
              </span>
            </div>
          }
        >
          <div className="h-48 w-full pt-2">
            <svg viewBox="0 0 420 155" className="h-full w-full overflow-visible">
              {[0, 1, 2, 3, 4].map((i) => (
                <line
                  key={i}
                  x1="28"
                  x2="405"
                  y1={20 + i * 28}
                  y2={20 + i * 28}
                  stroke="#f1f5f9"
                  strokeWidth="1"
                />
              ))}
              {MRR_ARR_TREND.map((d, idx) => {
                const x = 36 + idx * 31;
                const h = (d.mrr / 40) * 90;
                const y = 132 - h;
                return (
                  <g key={d.month}>
                    <rect x={x} y={y} width="16" height={h} rx="3" fill="#7c3aed" />
                    <text
                      x={x + 8}
                      y="148"
                      textAnchor="middle"
                      className="fill-slate-500 text-[9px]"
                    >
                      {d.month}
                    </text>
                  </g>
                );
              })}
              <polyline
                fill="none"
                stroke="#8b5cf6"
                strokeWidth="2"
                points={MRR_ARR_TREND.map((d, idx) => {
                  const x = 44 + idx * 31;
                  const y = 122 - (d.arr / 4.5) * 95;
                  return `${x},${y}`;
                }).join(' ')}
              />
              {MRR_ARR_TREND.map((d, idx) => {
                const x = 44 + idx * 31;
                const y = 122 - (d.arr / 4.5) * 95;
                return (
                  <circle
                    key={d.month}
                    cx={x}
                    cy={y}
                    r="2.8"
                    fill="#fff"
                    stroke="#8b5cf6"
                    strokeWidth="1.6"
                  />
                );
              })}
              <rect x="358" y="4" width="48" height="16" rx="4" fill="#a855f7" />
              <text x="382" y="15" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                ₹4.02 Cr
              </text>
              <rect x="362" y="42" width="44" height="16" rx="4" fill="#6d28d9" />
              <text x="384" y="53" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                ₹33.5 L
              </text>
            </svg>
          </div>
        </ReportCard>

        <ReportCard title="Subscriptions by Plan" className="xl:col-span-4">
          <DonutChartWithLegend
            segments={PLAN_SEGMENTS}
            centerPrimary="1,120"
            centerSecondary="Active Subs"
          />
        </ReportCard>

        <ReportCard title="Revenue by Product (MRR)" className="xl:col-span-3">
          <div className="flex h-44 items-end justify-between gap-2 px-1 pt-6">
            {PRODUCT_MRR_BARS.map((bar) => (
              <div key={bar.name} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-800">{bar.label}</span>
                <div className="flex h-28 w-full items-end justify-center">
                  <div
                    className="w-8 rounded-t-md"
                    style={{
                      height: `${(bar.value / 14) * 100}%`,
                      backgroundColor: bar.color,
                    }}
                  />
                </div>
                <span className="truncate text-[10px] font-medium text-slate-600">{bar.name}</span>
              </div>
            ))}
          </div>
        </ReportCard>
      </div>

      {/* Row 2 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Subscription Lifecycle (Last 12 Months)" className="xl:col-span-4">
          <div className="space-y-2 pt-1">
            {LIFECYCLE_FUNNEL.map((step) => (
              <div key={step.label} className="flex items-center gap-3">
                <div className="flex-1 flex justify-center">
                  <div
                    className={`rounded-md bg-gradient-to-r py-1.5 text-center text-xs font-semibold text-white shadow-sm ${step.bg}`}
                    style={{ width: step.width }}
                  >
                    {step.label}
                  </div>
                </div>
                <span className="w-24 shrink-0 text-right text-xs font-bold text-slate-800">
                  {step.value}
                </span>
              </div>
            ))}
          </div>
        </ReportCard>

        <ReportCard
          title="Revenue Trend by Type"
          className="xl:col-span-5"
          rightSlot={
            <div className="flex items-center gap-3 text-[11px] text-slate-600">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#6222cc]" />
                Subscription Revenue
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-purple-300" />
                Add-on Revenue
              </span>
            </div>
          }
        >
          <div className="h-44 w-full">
            <svg viewBox="0 0 420 140" className="h-full w-full overflow-visible">
              {[0, 1, 2, 3, 4].map((i) => (
                <line
                  key={i}
                  x1="28"
                  x2="405"
                  y1={18 + i * 26}
                  y2={18 + i * 26}
                  stroke="#f1f5f9"
                  strokeWidth="1"
                />
              ))}
              <polyline
                fill="none"
                stroke="#6d28d9"
                strokeWidth="2.2"
                points={MRR_ARR_TREND.map((d, idx) => {
                  const x = 36 + idx * 33;
                  const y = 122 - (d.mrr / 40) * 95;
                  return `${x},${y}`;
                }).join(' ')}
              />
              <polyline
                fill="none"
                stroke="#a855f7"
                strokeWidth="2"
                points={MRR_ARR_TREND.map((_, idx) => {
                  const x = 36 + idx * 33;
                  const addon = 2.0 + idx * 0.69;
                  const y = 122 - (addon / 40) * 95;
                  return `${x},${y}`;
                }).join(' ')}
              />
              {MRR_ARR_TREND.map((d, idx) => {
                const x = 36 + idx * 33;
                const y = 122 - (d.mrr / 40) * 95;
                return (
                  <g key={d.month}>
                    <circle cx={x} cy={y} r="2.8" fill="#fff" stroke="#6d28d9" strokeWidth="1.6" />
                    <text x={x} y="136" textAnchor="middle" className="fill-slate-500 text-[9px]">
                      {d.month}
                    </text>
                  </g>
                );
              })}
              <rect x="364" y="14" width="44" height="16" rx="4" fill="#6d28d9" />
              <text x="386" y="25" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                ₹33.5 L
              </text>
              <rect x="366" y="72" width="40" height="16" rx="4" fill="#a855f7" />
              <text x="386" y="83" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                ₹9.6 L
              </text>
            </svg>
          </div>
        </ReportCard>

        <ReportCard title="Key Subscription Metrics" className="xl:col-span-3">
          <div className="divide-y divide-slate-100 text-xs">
            {[
              { icon: <CreditCard className="h-3.5 w-3.5 text-[#6222cc]" />, label: 'Active Subscriptions', value: '1,120', delta: '↑ +14%', pos: true },
              { icon: <RefreshCw className="h-3.5 w-3.5 text-[#6222cc]" />, label: 'Renewal Rate', value: '92.4%', delta: '↑ +2.8 pp', pos: true },
              { icon: <TrendingUp className="h-3.5 w-3.5 text-[#6222cc]" />, label: 'Upgrade Rate', value: '12.7%', delta: '↑ +3.1 pp', pos: true },
              { icon: <UserMinus className="h-3.5 w-3.5 text-[#6222cc]" />, label: 'Churn Rate', value: '2.6%', delta: '↓ -0.4 pp', pos: false },
              { icon: <BarChart3 className="h-3.5 w-3.5 text-[#6222cc]" />, label: 'ARPU (per Customer)', value: '₹23,100', delta: '↑ +15%', pos: true },
            ].map((m) => (
              <div key={m.label} className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-violet-50">
                    {m.icon}
                  </div>
                  <span className="truncate font-medium text-slate-700">{m.label}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-bold text-slate-900">{m.value}</span>
                  <span className={`font-semibold ${m.pos ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {m.delta}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </ReportCard>
      </div>

      {/* Row 3: Recent Subscriptions & Renewals */}
      <ReportCard
        title="Recent Subscriptions & Renewals"
        rightSlot={<span className="text-xs font-semibold text-[#6222cc]">View All →</span>}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Customer / Tenant</th>
                <th className="py-2 pr-2">Product</th>
                <th className="py-2 pr-2">Plan</th>
                <th className="py-2 pr-2">Type</th>
                <th className="py-2 pr-2 text-right">Amount (₹)</th>
                <th className="py-2 pr-2">Start Date</th>
                <th className="py-2 pr-2">Next Renewal</th>
                <th className="py-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {RECENT_SUBS.map((row) => (
                <tr key={row.rank} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-2 font-medium text-slate-500">{row.rank}</td>
                  <td className="py-2.5 pr-2 font-semibold text-[#6222cc]">{row.customer}</td>
                  <td className="py-2.5 pr-2 text-slate-700">{row.product}</td>
                  <td className="py-2.5 pr-2 text-slate-700">{row.plan}</td>
                  <td className="py-2.5 pr-2 text-slate-700">{row.type}</td>
                  <td className="py-2.5 pr-2 text-right font-semibold text-slate-900">
                    {row.amount}
                  </td>
                  <td className="py-2.5 pr-2 text-slate-600">{row.startDate}</td>
                  <td className="py-2.5 pr-2 text-slate-600">{row.nextRenewal}</td>
                  <td className="py-2.5 text-right">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ReportCard>
    </div>
  );
}
