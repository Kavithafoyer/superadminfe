'use client';

import React, { useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  Gift,
  Hourglass,
  Layers,
  Puzzle,
  Ticket,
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

const MRR_SERIES = [
  { month: 'Jun', mrr: 12.5, arr: 1.5 },
  { month: 'Jul', mrr: 16.8, arr: 2.02 },
  { month: 'Aug', mrr: 20.5, arr: 2.46 },
  { month: 'Sep', mrr: 24.8, arr: 2.98 },
  { month: 'Oct', mrr: 29.6, arr: 3.55 },
  { month: 'Nov', mrr: 33.5, arr: 4.02 },
];

const REV_BY_PRODUCT: DonutSegment[] = [
  { label: 'Education', value: 13.4, displayValue: '₹13.4 L', percentLabel: '40%', color: '#2563eb' },
  { label: 'IT', value: 6.7, displayValue: '₹6.7 L', percentLabel: '20%', color: '#8b5cf6' },
  { label: 'People (HRMS)', value: 5.0, displayValue: '₹5.0 L', percentLabel: '15%', color: '#22c55e' },
  { label: 'Retail', value: 5.0, displayValue: '₹5.0 L', percentLabel: '15%', color: '#f59e0b' },
  { label: 'Real Estate', value: 3.4, displayValue: '₹3.4 L', percentLabel: '10%', color: '#ec4899' },
];

const TENANTS_BY_PLAN: DonutSegment[] = [
  { label: 'Free Core', value: 820, displayValue: '820', percentLabel: '56.5%', color: '#2563eb' },
  { label: 'Basic', value: 210, displayValue: '210', percentLabel: '14.5%', color: '#8b5cf6' },
  { label: 'Professional', value: 302, displayValue: '302', percentLabel: '20.8%', color: '#22c55e' },
  { label: 'Enterprise', value: 120, displayValue: '120', percentLabel: '8.3%', color: '#f59e0b' },
];

const PARTNER_FUNNEL = [
  { label: 'Leads Generated', value: 5860, pct: 100 },
  { label: 'Qualified Pipeline', value: 2340, pct: 40 },
  { label: 'Paid Customers', value: 300, pct: 14 },
  { label: 'Implementations', value: 265, pct: 12 },
];

const TENANT_GROWTH = [
  { month: 'Jun', added: 80, total: 820 },
  { month: 'Jul', added: 100, total: 920 },
  { month: 'Aug', added: 90, total: 1010 },
  { month: 'Sep', added: 110, total: 1120 },
  { month: 'Oct', added: 160, total: 1280 },
  { month: 'Nov', added: 172, total: 1452 },
];

export function ExecutiveDashboardReportScreen() {
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_30_days');
  const [revMode, setRevMode] = useState<'MRR' | 'ARR'>('MRR');

  const handleExport = () => {
    exportCsv(
      'executive-dashboard-report.csv',
      ['Month', 'MRR (INR L)', 'ARR (INR Cr)', 'New Tenants', 'Total Tenants'],
      MRR_SERIES.map((m, i) => [m.month, m.mrr, m.arr, TENANT_GROWTH[i].added, TENANT_GROWTH[i].total])
    );
    toast.success('Executive Dashboard exported');
  };

  return (
    <div className="space-y-4">
      <ReportsHeader
        icon={<BarChart3 className="h-5 w-5" />}
        title="Executive Dashboard"
        subtitle="A consolidated view of business, customers, partners, revenue and product performance."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onExport={handleExport}
      />

      {/* Row 1 KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiTile
          label="Total Tenants"
          value="1,452"
          delta="+12%"
          tone="violet"
          icon={<Users className="h-5 w-5" />}
        />
        <KpiTile
          label="Active Tenants"
          value="1,120"
          delta="+14%"
          tone="emerald"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <KpiTile
          label="Free Core Tenants"
          value="820"
          delta="+10%"
          tone="sky"
          icon={<Gift className="h-5 w-5" />}
        />
        <KpiTile
          label="Paying Tenants"
          value="300"
          delta="+25%"
          tone="amber"
          icon={<CreditCard className="h-5 w-5" />}
        />
        <KpiTile
          label="Trial Tenants"
          value="332"
          delta="+8%"
          tone="rose"
          icon={<Hourglass className="h-5 w-5" />}
        />
      </div>

      {/* Row 2 KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiTile
          compact
          label="Total Partners"
          value="4,860"
          tone="slate"
          icon={<Users className="h-4 w-4 text-[#6222cc]" />}
        />
        <KpiTile
          compact
          label="Active Partners"
          value="3,420"
          tone="slate"
          icon={<Award className="h-4 w-4 text-[#6222cc]" />}
        />
        <KpiTile
          compact
          label="Certified Partners"
          value="1,980"
          tone="slate"
          icon={<Award className="h-4 w-4 text-indigo-600" />}
        />
        <KpiTile
          compact
          label="MRR"
          value="₹33.5 L"
          delta="+18%"
          tone="slate"
          icon={<Layers className="h-4 w-4 text-[#6222cc]" />}
        />
        <KpiTile
          compact
          label="ARR"
          value="₹4.02 Cr"
          delta="+20%"
          tone="slate"
          icon={<Calendar className="h-4 w-4 text-[#6222cc]" />}
        />
        <KpiTile
          compact
          label="Add-on Revenue"
          value="₹9.6 L"
          delta="+32%"
          tone="slate"
          icon={<Puzzle className="h-4 w-4 text-[#6222cc]" />}
        />
      </div>

      {/* Middle Row: Revenue Trend + Revenue by Product + Tenants by Plan */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard
          title="Revenue Trend"
          info
          className="xl:col-span-4"
          rightSlot={
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setRevMode('MRR')}
                className={`rounded-md px-2.5 py-1 transition ${
                  revMode === 'MRR' ? 'bg-[#6222cc] text-white shadow-sm' : 'text-slate-600'
                }`}
              >
                MRR
              </button>
              <button
                type="button"
                onClick={() => setRevMode('ARR')}
                className={`rounded-md px-2.5 py-1 transition ${
                  revMode === 'ARR' ? 'bg-[#6222cc] text-white shadow-sm' : 'text-slate-600'
                }`}
              >
                ARR
              </button>
            </div>
          }
        >
          <div className="h-44 w-full">
            <svg viewBox="0 0 340 140" className="h-full w-full overflow-visible">
              <defs>
                <linearGradient id="execRevGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[0, 1, 2, 3, 4].map((i) => (
                <line
                  key={i}
                  x1="28"
                  x2="325"
                  y1={18 + i * 24}
                  y2={18 + i * 24}
                  stroke="#f1f5f9"
                  strokeWidth="1"
                />
              ))}
              <polygon
                fill="url(#execRevGrad)"
                points={`40,114 ${MRR_SERIES.map((d, idx) => {
                  const x = 40 + idx * 54;
                  const val = revMode === 'MRR' ? d.mrr / 45 : d.arr / 5;
                  const y = 114 - val * 85;
                  return `${x},${y}`;
                }).join(' ')} 310,114`}
              />
              <polyline
                fill="none"
                stroke="#6d28d9"
                strokeWidth="2.2"
                points={MRR_SERIES.map((d, idx) => {
                  const x = 40 + idx * 54;
                  const val = revMode === 'MRR' ? d.mrr / 45 : d.arr / 5;
                  const y = 114 - val * 85;
                  return `${x},${y}`;
                }).join(' ')}
              />
              {MRR_SERIES.map((d, idx) => {
                const x = 40 + idx * 54;
                const val = revMode === 'MRR' ? d.mrr / 45 : d.arr / 5;
                const y = 114 - val * 85;
                return (
                  <g key={d.month}>
                    <circle cx={x} cy={y} r="3.2" fill="#fff" stroke="#6d28d9" strokeWidth="2" />
                    <text x={x} y="132" textAnchor="middle" className="fill-slate-500 text-[10px]">
                      {d.month}
                    </text>
                  </g>
                );
              })}
              <rect x="282" y="18" width="48" height="18" rx="5" fill="#6d28d9" />
              <text x="306" y="30" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                {revMode === 'MRR' ? '₹33.5 L' : '₹4.02 Cr'}
              </text>
            </svg>
          </div>
        </ReportCard>

        <ReportCard title="Revenue by Product" className="xl:col-span-4">
          <DonutChartWithLegend
            segments={REV_BY_PRODUCT}
            centerPrimary="₹33.5 L"
            centerSecondary="MRR"
          />
        </ReportCard>

        <ReportCard title="Tenants by Plan" className="xl:col-span-4">
          <DonutChartWithLegend
            segments={TENANTS_BY_PLAN}
            centerPrimary="1,452"
            centerSecondary="Tenants"
          />
        </ReportCard>
      </div>

      {/* Bottom Row: Partner Performance + Tenant Growth + Status Stack */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Partner Performance" info className="xl:col-span-4">
          <div className="space-y-3.5 pt-1">
            {PARTNER_FUNNEL.map((item) => (
              <div key={item.label} className="flex items-center gap-2 text-xs">
                <span className="w-28 shrink-0 font-medium text-slate-700">{item.label}</span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-400"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
                <span className="w-12 shrink-0 text-right font-semibold text-slate-900">
                  {item.value.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </ReportCard>

        <ReportCard
          title="Tenant Growth"
          info
          className="xl:col-span-5"
          rightSlot={
            <div className="flex items-center gap-3 text-[11px] text-slate-600">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#6222cc]" />
                New Tenants
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-violet-200" />
                Cumulative
              </span>
            </div>
          }
        >
          <div className="h-44 w-full">
            <svg viewBox="0 0 380 145" className="h-full w-full overflow-visible">
              {[0, 1, 2, 3].map((i) => (
                <line
                  key={i}
                  x1="28"
                  x2="365"
                  y1={20 + i * 28}
                  y2={20 + i * 28}
                  stroke="#f1f5f9"
                  strokeWidth="1"
                />
              ))}
              {TENANT_GROWTH.map((t, idx) => {
                const x = 44 + idx * 54;
                const totalH = (t.total / 1600) * 95;
                const addedH = (t.added / 1600) * 95;
                const yTotal = 122 - totalH;
                const yAdded = 122 - addedH;
                return (
                  <g key={t.month}>
                    <rect x={x} y={yTotal} width="26" height={totalH} rx="4" fill="#ddd6fe" />
                    <rect x={x} y={yAdded} width="26" height={addedH} rx="3" fill="#7c3aed" />
                    <text
                      x={x + 13}
                      y={yTotal - 4}
                      textAnchor="middle"
                      className="fill-slate-800 text-[9px] font-semibold"
                    >
                      {t.total.toLocaleString()}
                    </text>
                    <text
                      x={x + 13}
                      y="138"
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px]"
                    >
                      {t.month}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </ReportCard>

        <div className="flex flex-col justify-between gap-3 xl:col-span-3">
          {[
            {
              icon: <ClipboardCheck className="h-4 w-4 text-[#6222cc]" />,
              label: 'Pending Approvals',
              value: '28',
              pill: null,
            },
            {
              icon: <Ticket className="h-4 w-4 text-[#6222cc]" />,
              label: 'Open Tickets',
              value: '46',
              pill: null,
            },
            {
              icon: <Activity className="h-4 w-4 text-[#6222cc]" />,
              label: 'System Health',
              value: null,
              pill: 'Healthy',
            },
          ].map((item) => (
            <div
              key={item.label}
              className="flex flex-1 items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50">
                  {item.icon}
                </div>
                <span className="text-sm font-semibold text-slate-800">{item.label}</span>
              </div>
              <div className="flex items-center gap-2">
                {item.value && <span className="text-lg font-bold text-slate-900">{item.value}</span>}
                {item.pill && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {item.pill}
                  </span>
                )}
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
