'use client';

import React, { useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Clock,
  RefreshCw,
  TrendingUp,
  UserCheck,
  UserPlus,
  UserX,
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

const GROWTH_MONTHS = [
  { month: 'Dec', existing: 760, added: 260, total: 1020 },
  { month: 'Jan', existing: 800, added: 255, total: 1055 },
  { month: 'Feb', existing: 830, added: 265, total: 1095 },
  { month: 'Mar', existing: 865, added: 265, total: 1130 },
  { month: 'Apr', existing: 900, added: 270, total: 1170 },
  { month: 'May', existing: 935, added: 275, total: 1210 },
  { month: 'Jun', existing: 965, added: 280, total: 1245 },
  { month: 'Jul', existing: 1000, added: 285, total: 1285 },
  { month: 'Aug', existing: 1035, added: 290, total: 1325 },
  { month: 'Sep', existing: 1070, added: 295, total: 1365 },
  { month: 'Oct', existing: 1105, added: 300, total: 1405 },
  { month: 'Nov', existing: 1120, added: 332, total: 1452 },
];

const COHORT_ROWS = [
  { month: 'Dec 2025', values: [100, 98, 97, 96, 96, 95, 95, 94, 94, 93, 93, 92] },
  { month: 'Jan 2026', values: [100, 99, 98, 97, 97, 96, 95, 95, 94, 94, 93, null] },
  { month: 'Feb 2026', values: [100, 99, 98, 97, 96, 96, 95, 95, 94, 93, null, null] },
  { month: 'Mar 2026', values: [100, 99, 98, 97, 96, 96, 95, 94, 94, null, null, null] },
  { month: 'Apr 2026', values: [100, 98, 97, 97, 96, 95, 95, 94, null, null, null, null] },
  { month: 'May 2026', values: [100, 98, 97, 96, 95, 95, 94, null, null, null, null, null] },
];

const CHURN_SERIES = [
  { month: 'Dec', rate: 5.2 },
  { month: 'Jan', rate: 4.5 },
  { month: 'Feb', rate: 4.1 },
  { month: 'Mar', rate: 3.8 },
  { month: 'Apr', rate: 3.4 },
  { month: 'May', rate: 3.4 },
  { month: 'Jun', rate: 3.0 },
  { month: 'Jul', rate: 2.9 },
  { month: 'Aug', rate: 2.9 },
  { month: 'Sep', rate: 2.8 },
  { month: 'Oct', rate: 2.8 },
  { month: 'Nov', rate: 2.6 },
];

const PRODUCT_CUSTOMERS: DonutSegment[] = [
  { label: 'Education', value: 420, displayValue: '420', percentLabel: '28.9%', color: '#2563eb' },
  { label: 'IT', value: 210, displayValue: '210', percentLabel: '14.5%', color: '#8b5cf6' },
  { label: 'People (HRMS)', value: 160, displayValue: '160', percentLabel: '11.0%', color: '#22c55e' },
  { label: 'Retail', value: 160, displayValue: '160', percentLabel: '11.0%', color: '#f59e0b' },
  { label: 'Real Estate', value: 102, displayValue: '102', percentLabel: '7.0%', color: '#ec4899' },
  { label: 'CRM', value: 400, displayValue: '400', percentLabel: '27.6%', color: '#06b6d4' },
];

const SEGMENTS = [
  { name: 'Free Core', count: 820, pct: 56.5 },
  { name: 'Basic', count: 210, pct: 14.5 },
  { name: 'Professional', count: 302, pct: 20.8 },
  { name: 'Enterprise', count: 120, pct: 8.3 },
];

function cohortCellBg(v: number | null) {
  if (v === null) return 'bg-slate-50/40 text-transparent';
  if (v >= 99) return 'bg-emerald-500 text-white';
  if (v >= 97) return 'bg-emerald-400/90 text-slate-900';
  if (v >= 95) return 'bg-emerald-300/80 text-slate-900';
  return 'bg-emerald-200/80 text-slate-900';
}

export function CustomerGrowthRetentionScreen() {
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_12_months');

  const handleExport = () => {
    exportCsv(
      'customer-growth-retention.csv',
      ['Month', 'Existing Customers', 'New Customers', 'Total Customers', 'Churn Rate (%)'],
      GROWTH_MONTHS.map((m, idx) => [m.month, m.existing, m.added, m.total, CHURN_SERIES[idx].rate])
    );
    toast.success('Customer Growth & Retention report exported');
  };

  return (
    <div className="space-y-4">
      <ReportsHeader
        icon={<Users className="h-5 w-5" />}
        title="Customer Growth & Retention"
        subtitle="Track customer acquisition, retention, churn and lifetime value across all products."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onExport={handleExport}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiTile
          label="Total Customers"
          value="1,452"
          delta="+12%"
          tone="violet"
          icon={<Users className="h-5 w-5" />}
        />
        <KpiTile
          label="New Customers"
          value="332"
          delta="+18%"
          tone="emerald"
          icon={<UserPlus className="h-5 w-5" />}
        />
        <KpiTile
          label="Active Customers"
          value="1,120"
          delta="+14%"
          tone="sky"
          icon={<UserCheck className="h-5 w-5" />}
        />
        <KpiTile
          label="Churned Customers"
          value="120"
          delta="-6%"
          deltaPositive={false}
          tone="rose"
          icon={<UserX className="h-5 w-5" />}
        />
        <KpiTile
          label="Retention Rate"
          value="92.4%"
          delta="+2.8 pp"
          tone="amber"
          icon={<Award className="h-5 w-5" />}
        />
      </div>

      {/* Row 1: Customer Growth + Cohort Heatmap */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Customer Growth" info className="xl:col-span-5">
          <div className="h-48 w-full pt-2">
            <svg viewBox="0 0 420 155" className="h-full w-full overflow-visible">
              {[0, 1, 2, 3, 4].map((i) => (
                <line
                  key={i}
                  x1="28"
                  x2="405"
                  y1={22 + i * 27}
                  y2={22 + i * 27}
                  stroke="#f1f5f9"
                  strokeWidth="1"
                />
              ))}
              {GROWTH_MONTHS.map((m, idx) => {
                const x = 36 + idx * 31;
                const existingH = (m.existing / 1600) * 105;
                const addedH = (m.added / 1600) * 105;
                const yExisting = 132 - existingH;
                const yAdded = yExisting - addedH;
                return (
                  <g key={m.month}>
                    <rect x={x} y={yExisting} width="16" height={existingH} rx="2" fill="#7c3aed" />
                    <rect x={x} y={yAdded} width="16" height={addedH} rx="2" fill="#c4b5fd" />
                    <text
                      x={x + 8}
                      y="148"
                      textAnchor="middle"
                      className="fill-slate-500 text-[9px]"
                    >
                      {m.month}
                    </text>
                  </g>
                );
              })}
              <polyline
                fill="none"
                stroke="#2563eb"
                strokeWidth="2"
                points={GROWTH_MONTHS.map((m, idx) => {
                  const x = 44 + idx * 31;
                  const y = 132 - (m.total / 1600) * 105;
                  return `${x},${y}`;
                }).join(' ')}
              />
              {GROWTH_MONTHS.map((m, idx) => {
                const x = 44 + idx * 31;
                const y = 132 - (m.total / 1600) * 105;
                return (
                  <circle
                    key={m.month}
                    cx={x}
                    cy={y}
                    r="2.8"
                    fill="#ffffff"
                    stroke="#2563eb"
                    strokeWidth="1.6"
                  />
                );
              })}
              <rect x="26" y="42" width="38" height="16" rx="4" fill="#3b82f6" />
              <text x="45" y="53" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                1,020
              </text>
              <rect x="366" y="14" width="40" height="16" rx="4" fill="#2563eb" />
              <text x="386" y="25" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                1,452
              </text>
            </svg>
          </div>
          <div className="mt-2 flex items-center justify-center gap-5 text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-violet-300" />
              New Customers
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#6222cc]" />
              Existing Customers
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-blue-600 bg-white" />
              Total Customers
            </span>
          </div>
        </ReportCard>

        <ReportCard title="Customer Retention (Cohort Analysis)" info className="xl:col-span-7">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center text-[11px]">
              <thead>
                <tr className="text-slate-600">
                  <th className="py-1.5 pr-2 text-left font-semibold">Sign-up Month</th>
                  {Array.from({ length: 12 }, (_, i) => (
                    <th key={i} className="px-1 py-1.5 font-semibold">
                      M{i + 1}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COHORT_ROWS.map((row) => (
                  <tr key={row.month} className="border-t border-white">
                    <td className="whitespace-nowrap py-1.5 pr-2 text-left font-medium text-slate-700">
                      {row.month}
                    </td>
                    {row.values.map((val, idx) => (
                      <td
                        key={idx}
                        className={`px-1.5 py-1.5 font-semibold ${cohortCellBg(val)}`}
                      >
                        {val !== null ? `${val}%` : ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ReportCard>
      </div>

      {/* Row 2: Churn Trend + Retention Metrics + Bottom Donuts/Bars */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          <ReportCard title="Churn Trend" info>
            <div className="h-40 w-full">
              <svg viewBox="0 0 520 130" className="h-full w-full overflow-visible">
                <defs>
                  <linearGradient id="churnArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ec4899" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#ec4899" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {[0, 1, 2, 3].map((i) => (
                  <line
                    key={i}
                    x1="24"
                    x2="500"
                    y1={20 + i * 28}
                    y2={20 + i * 28}
                    stroke="#f1f5f9"
                    strokeWidth="1"
                  />
                ))}
                <polygon
                  fill="url(#churnArea)"
                  points={`36,108 ${CHURN_SERIES.map((p, idx) => {
                    const x = 36 + idx * 42;
                    const y = 108 - (p.rate / 6) * 85;
                    return `${x},${y}`;
                  }).join(' ')} 498,108`}
                />
                <polyline
                  fill="none"
                  stroke="#db2777"
                  strokeWidth="2.2"
                  points={CHURN_SERIES.map((p, idx) => {
                    const x = 36 + idx * 42;
                    const y = 108 - (p.rate / 6) * 85;
                    return `${x},${y}`;
                  }).join(' ')}
                />
                {CHURN_SERIES.map((p, idx) => {
                  const x = 36 + idx * 42;
                  const y = 108 - (p.rate / 6) * 85;
                  return (
                    <g key={p.month}>
                      <circle cx={x} cy={y} r="3" fill="#fff" stroke="#db2777" strokeWidth="1.8" />
                      <text x={x} y="124" textAnchor="middle" className="fill-slate-500 text-[9px]">
                        {p.month}
                      </text>
                    </g>
                  );
                })}
                <rect x="26" y="10" width="34" height="16" rx="4" fill="#db2777" />
                <text x="43" y="21" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                  5.2%
                </text>
                <rect x="478" y="45" width="34" height="16" rx="4" fill="#16a34a" />
                <text x="495" y="56" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                  2.6%
                </text>
              </svg>
            </div>
          </ReportCard>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <ReportCard title="Customers by Product">
              <DonutChartWithLegend
                segments={PRODUCT_CUSTOMERS}
                centerPrimary="1,452"
                centerSecondary="Customers"
                size={132}
              />
            </ReportCard>

            <ReportCard title="Customer Segments (by Plan)">
              <div className="space-y-3 pt-1">
                {SEGMENTS.map((seg) => (
                  <div key={seg.name} className="flex items-center gap-2 text-xs">
                    <span className="w-24 shrink-0 font-medium text-slate-700">{seg.name}</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-500"
                        style={{ width: `${seg.pct}%` }}
                      />
                    </div>
                    <span className="w-20 shrink-0 text-right font-semibold text-slate-800">
                      {seg.count} <span className="font-normal text-slate-500">({seg.pct}%)</span>
                    </span>
                  </div>
                ))}
              </div>
            </ReportCard>
          </div>
        </div>

        <ReportCard title="Retention & Customer Metrics" className="xl:col-span-5">
          <div className="divide-y divide-slate-100">
            {[
              {
                icon: <RefreshCw className="h-4 w-4 text-[#6222cc]" />,
                label: 'Retention Rate',
                value: '92.4%',
                delta: '↑ +2.8 pp',
                positive: true,
              },
              {
                icon: <UserX className="h-4 w-4 text-[#6222cc]" />,
                label: 'Churn Rate',
                value: '2.6%',
                delta: '↓ -0.4 pp',
                positive: false,
              },
              {
                icon: <TrendingUp className="h-4 w-4 text-[#6222cc]" />,
                label: 'Net Customer Growth',
                value: '212',
                delta: '↑ +18%',
                positive: true,
              },
              {
                icon: <Activity className="h-4 w-4 text-[#6222cc]" />,
                label: 'Customer Lifetime Value (CLV)',
                value: '₹2.85 L',
                delta: '↑ +12%',
                positive: true,
              },
              {
                icon: <BarChart3 className="h-4 w-4 text-[#6222cc]" />,
                label: 'Avg. Revenue per Customer (ARPU)',
                value: '₹23,100',
                delta: '↑ +15%',
                positive: true,
              },
              {
                icon: <Clock className="h-4 w-4 text-[#6222cc]" />,
                label: 'Avg. Customer Tenure',
                value: '14.6 months',
                delta: '↑ +9%',
                positive: true,
              },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-3 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50">
                    {item.icon}
                  </div>
                  <span className="text-xs font-medium text-slate-700 sm:text-sm">{item.label}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-bold text-slate-900">{item.value}</span>
                  <span
                    className={`w-16 text-right text-xs font-semibold ${
                      item.positive ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {item.delta}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </ReportCard>
      </div>
    </div>
  );
}
