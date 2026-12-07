'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Layers,
  Lightbulb,
  Puzzle,
  RefreshCw,
  ShoppingCart,
  Target,
  TrendingUp,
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

const TREND_DATA = [
  { month: 'Dec', revenue: 2.1, sold: 2080 },
  { month: 'Jan', revenue: 2.4, sold: 2190 },
  { month: 'Feb', revenue: 2.8, sold: 2310 },
  { month: 'Mar', revenue: 3.1, sold: 2440 },
  { month: 'Apr', revenue: 3.4, sold: 2560 },
  { month: 'May', revenue: 3.8, sold: 2690 },
  { month: 'Jun', revenue: 4.1, sold: 2810 },
  { month: 'Jul', revenue: 4.5, sold: 2940 },
  { month: 'Aug', revenue: 4.9, sold: 3070 },
  { month: 'Sep', revenue: 5.3, sold: 3190 },
  { month: 'Oct', revenue: 5.7, sold: 3305 },
  { month: 'Nov', revenue: 9.6, sold: 3420 },
];

const CATEGORY_SEGMENTS: DonutSegment[] = [
  { label: 'AI & Analytics', value: 4.0, displayValue: '₹4.0 L', percentLabel: '41.7%', color: '#2563eb' },
  { label: 'Communication (WhatsApp/Email)', value: 2.0, displayValue: '₹2.0 L', percentLabel: '20.8%', color: '#8b5cf6' },
  { label: 'Automation', value: 1.5, displayValue: '₹1.5 L', percentLabel: '15.6%', color: '#22c55e' },
  { label: 'Integration', value: 1.1, displayValue: '₹1.1 L', percentLabel: '11.5%', color: '#f59e0b' },
  { label: 'Others', value: 1.0, displayValue: '₹1.0 L', percentLabel: '10.4%', color: '#ec4899' },
];

const PLAN_SEGMENTS: DonutSegment[] = [
  { label: 'Basic', value: 1550, displayValue: '1,550', percentLabel: '45.3%', color: '#2563eb' },
  { label: 'Professional', value: 940, displayValue: '940', percentLabel: '27.5%', color: '#8b5cf6' },
  { label: 'Enterprise', value: 620, displayValue: '620', percentLabel: '18.1%', color: '#22c55e' },
  { label: 'Free Core (Trial/Upg.)', value: 310, displayValue: '310', percentLabel: '9.1%', color: '#f59e0b' },
];

const TOP_ADDONS = [
  { rank: 1, name: 'AI Lead Scoring', customers: 420, revenue: '2,40,000', growth: '+36%' },
  { rank: 2, name: 'WhatsApp Integration', customers: 380, revenue: '1,92,000', growth: '+28%' },
  { rank: 3, name: 'AI Sales Prediction', customers: 300, revenue: '1,45,000', growth: '+31%' },
  { rank: 4, name: 'AI CRM Assistant', customers: 270, revenue: '1,20,000', growth: '+24%' },
  { rank: 5, name: 'AI Sales Insights', customers: 220, revenue: '95,000', growth: '+22%' },
];

const ATTACH_BY_PRODUCT = [
  { product: 'Education', rate: 78.6 },
  { product: 'IT', rate: 72.1 },
  { product: 'People (HRMS)', rate: 68.8 },
  { product: 'Retail', rate: 76.4 },
  { product: 'Real Estate', rate: 69.5 },
  { product: 'CRM (Generic)', rate: 74.0 },
];

export function AddonSalesReportScreen() {
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_12_months');

  const handleExport = () => {
    exportCsv(
      'addon-sales-report.csv',
      ['Rank', 'Add-on / Extension', 'Customers', 'Revenue (INR)', 'Growth (MoM)'],
      TOP_ADDONS.map((r) => [r.rank, r.name, r.customers, r.revenue, r.growth])
    );
    toast.success('Add-on Sales report exported');
  };

  return (
    <div className="space-y-4">
      <ReportsHeader
        icon={<Layers className="h-5 w-5" />}
        title="Add-on Sales"
        subtitle="Track add-on / extension sales, adoption, revenue and upsell performance."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onExport={handleExport}
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiTile
          label="Add-on Revenue"
          value="₹9.6 L"
          delta="+32%"
          tone="violet"
          icon={<Layers className="h-5 w-5" />}
        />
        <KpiTile
          label="Add-ons Sold"
          value="3,420"
          delta="+27%"
          tone="emerald"
          icon={<Puzzle className="h-5 w-5" />}
        />
        <KpiTile
          label="Customers with Add-ons"
          value="1,120"
          delta="+18%"
          tone="sky"
          icon={<Users className="h-5 w-5" />}
        />
        <KpiTile
          label="Avg. Add-ons per Customer"
          value="3.1"
          delta="+9%"
          tone="amber"
          icon={<Layers className="h-5 w-5" />}
        />
        <KpiTile
          label="Add-on Attach Rate"
          value="74.3%"
          delta="+4.8 pp"
          tone="rose"
          icon={<Target className="h-5 w-5" />}
        />
      </div>

      {/* Row 1: Trend + Category Donut + Adoption Gauge */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Add-on Sales Trend" info className="xl:col-span-5">
          <div className="relative h-48 w-full pt-4">
            <svg viewBox="0 0 420 155" className="h-full w-full overflow-visible">
              {[0, 1, 2, 3, 4].map((i) => {
                const y = 20 + i * 28;
                return (
                  <line
                    key={i}
                    x1="28"
                    x2="405"
                    y1={y}
                    y2={y}
                    stroke="#f1f5f9"
                    strokeWidth="1"
                  />
                );
              })}
              {/* Bars */}
              {TREND_DATA.map((d, idx) => {
                const x = 36 + idx * 31;
                const barH = (d.revenue / 10) * 100;
                const y = 132 - barH;
                return (
                  <g key={d.month}>
                    <rect
                      x={x}
                      y={y}
                      width="16"
                      height={barH}
                      rx="3"
                      fill="#7c3aed"
                      opacity={idx === TREND_DATA.length - 1 ? 1 : 0.85}
                    />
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
              {/* Line */}
              <polyline
                fill="none"
                stroke="#2563eb"
                strokeWidth="2"
                points={TREND_DATA.map((d, idx) => {
                  const x = 44 + idx * 31;
                  const y = 120 - ((d.sold - 1800) / 1800) * 85;
                  return `${x},${y}`;
                }).join(' ')}
              />
              {TREND_DATA.map((d, idx) => {
                const x = 44 + idx * 31;
                const y = 120 - ((d.sold - 1800) / 1800) * 85;
                return (
                  <circle
                    key={d.month}
                    cx={x}
                    cy={y}
                    r="3"
                    fill="#ffffff"
                    stroke="#2563eb"
                    strokeWidth="1.8"
                  />
                );
              })}
              {/* Callouts */}
              <rect x="28" y="62" width="38" height="16" rx="4" fill="#3b82f6" />
              <text x="47" y="73" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                2,080
              </text>
              <rect x="366" y="4" width="40" height="16" rx="4" fill="#2563eb" />
              <text x="386" y="15" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                3,420
              </text>
              <rect x="366" y="34" width="40" height="16" rx="4" fill="#7c3aed" />
              <text x="386" y="45" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                ₹9.6 L
              </text>
            </svg>
          </div>
          <div className="mt-2 flex items-center justify-center gap-5 text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#6222cc]" />
              Add-on Revenue (₹ L)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-blue-600 bg-white" />
              Add-ons Sold
            </span>
          </div>
        </ReportCard>

        <ReportCard title="Add-on Revenue by Category" className="xl:col-span-4">
          <DonutChartWithLegend
            segments={CATEGORY_SEGMENTS}
            centerPrimary="₹9.6 L"
            centerSecondary="Add-on Revenue"
          />
        </ReportCard>

        <ReportCard title="Add-on Adoption Rate" className="xl:col-span-3">
          <div className="flex flex-col items-center justify-center py-1">
            <div className="relative h-32 w-52">
              <svg viewBox="0 0 200 115" className="h-full w-full">
                <path
                  d="M 25 100 A 75 75 0 0 1 175 100"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
                <path
                  d="M 25 100 A 75 75 0 0 1 154 47"
                  fill="none"
                  stroke="url(#adoptionGrad)"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
                <defs>
                  <linearGradient id="adoptionGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#6222cc" />
                    <stop offset="100%" stopColor="#8b5cf6" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-x-0 bottom-2 flex flex-col items-center">
                <span className="text-2xl font-bold text-slate-900">74.3%</span>
                <span className="mt-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                  ↑ +4.8 pp
                </span>
              </div>
            </div>
            <div className="mt-1 flex w-full max-w-[180px] justify-between text-[11px] font-semibold text-slate-500">
              <span>0%</span>
              <span>100%</span>
            </div>
            <div className="mt-3 w-full rounded-xl bg-violet-50/70 px-3 py-2 text-center text-xs text-slate-700">
              <strong className="text-slate-900">1,120 of 1,452 customers</strong> are using at
              least one add-on.
            </div>
          </div>
        </ReportCard>
      </div>

      {/* Row 2: Top Performing Add-ons + Attach Rate by Product + Sales by Plan */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Top Performing Add-ons" className="xl:col-span-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">Add-on / Extension</th>
                  <th className="py-2 pr-2 text-right">Customers</th>
                  <th className="py-2 pr-2 text-right">Revenue (₹)</th>
                  <th className="py-2 text-right">Growth (MoM)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {TOP_ADDONS.map((row) => (
                  <tr key={row.rank} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-2 font-medium text-slate-500">{row.rank}</td>
                    <td className="py-2.5 pr-2 font-semibold text-[#6222cc]">{row.name}</td>
                    <td className="py-2.5 pr-2 text-right font-medium text-slate-700">
                      {row.customers}
                    </td>
                    <td className="py-2.5 pr-2 text-right font-semibold text-slate-900">
                      {row.revenue}
                    </td>
                    <td className="py-2.5 text-right">
                      <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        ↑ {row.growth}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ReportCard>

        <ReportCard title="Add-on Attach Rate by Product" className="xl:col-span-3">
          <div className="space-y-3 pt-1">
            {ATTACH_BY_PRODUCT.map((item) => (
              <div key={item.product} className="flex items-center gap-2 text-xs">
                <span className="w-24 shrink-0 truncate font-medium text-slate-700">
                  {item.product}
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-500"
                    style={{ width: `${item.rate}%` }}
                  />
                </div>
                <span className="w-11 shrink-0 text-right font-semibold text-slate-800">
                  {item.rate}%
                </span>
              </div>
            ))}
          </div>
        </ReportCard>

        <ReportCard title="Add-on Sales by Customer Plan" className="xl:col-span-4">
          <DonutChartWithLegend
            segments={PLAN_SEGMENTS}
            centerPrimary="3,420"
            centerSecondary="Add-ons Sold"
          />
        </ReportCard>
      </div>

      {/* Row 3: Conversion & Upsell + Key Insights */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Add-on Conversion & Upsell" className="xl:col-span-8">
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-3 rounded-xl bg-violet-50/70 p-3 ring-1 ring-violet-100">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-[#6222cc]">
                <ShoppingCart className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-600">Trial to Paid Conversion</p>
                <p className="text-lg font-bold text-slate-900">62.5%</p>
                <p className="text-[11px] font-semibold text-emerald-600">↑ +5.7 pp</p>
              </div>
            </div>
            <ArrowRight className="hidden h-4 w-4 shrink-0 text-slate-400 sm:block" />
            <div className="flex flex-1 items-center gap-3 rounded-xl bg-emerald-50/70 p-3 ring-1 ring-emerald-100">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-600">Upgrade to Higher Plan</p>
                <p className="text-lg font-bold text-slate-900">12.7%</p>
                <p className="text-[11px] font-semibold text-emerald-600">↑ +3.1 pp</p>
              </div>
            </div>
            <ArrowRight className="hidden h-4 w-4 shrink-0 text-slate-400 sm:block" />
            <div className="flex flex-1 items-center gap-3 rounded-xl bg-sky-50/70 p-3 ring-1 ring-sky-100">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-600">
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-600">Cross-sell Rate</p>
                <p className="text-lg font-bold text-slate-900">38.9%</p>
                <p className="text-[11px] font-semibold text-emerald-600">↑ +6.2 pp</p>
              </div>
            </div>
            <ArrowRight className="hidden h-4 w-4 shrink-0 text-slate-400 sm:block" />
            <div className="flex flex-1 items-center gap-3 rounded-xl bg-amber-50/70 p-3 ring-1 ring-amber-100">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                <RefreshCw className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-600">Upsell Revenue</p>
                <p className="text-lg font-bold text-slate-900">₹3.4 L</p>
                <p className="text-[11px] font-semibold text-emerald-600">↑ +29%</p>
              </div>
            </div>
          </div>
        </ReportCard>

        <ReportCard
          title="Key Insights"
          rightSlot={<Lightbulb className="h-4 w-4 text-[#6222cc]" />}
          className="xl:col-span-4 bg-gradient-to-br from-violet-50/60 to-white"
        >
          <ul className="space-y-2 text-xs text-slate-700">
            <li className="flex items-start gap-2">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#6222cc]" />
              <span>Add-on revenue grew by 32% (₹9.6 L) in the last 12 months.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#6222cc]" />
              <span>74.3% of customers are using at least one add-on (+4.8 pp).</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#6222cc]" />
              <span>AI &amp; Analytics is the highest revenue category (41.7%).</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#6222cc]" />
              <span>Top add-on: AI Lead Scoring (₹2.4 L, +36% MoM).</span>
            </li>
          </ul>
        </ReportCard>
      </div>
    </div>
  );
}
