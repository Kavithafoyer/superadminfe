'use client';

import React, { useState } from 'react';
import {
  BarChart3,
  Calendar,
  Coins,
  Download,
  Handshake,
  Puzzle,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DonutChartWithLegend,
  DonutSegment,
  exportCsv,
  KpiTile,
  ReportCard,
} from '@/components/usage-reports/ReportsShell';

const REV_TREND = [
  { month: 'Jun', val: 2.48 },
  { month: 'Jul', val: 2.76 },
  { month: 'Aug', val: 3.02 },
  { month: 'Sep', val: 3.21 },
  { month: 'Oct', val: 3.46 },
  { month: 'Nov', val: 3.84 },
];

const REV_PRODUCT: DonutSegment[] = [
  { label: 'Education', value: 1.38, displayValue: '₹ 1.38 Cr', percentLabel: '35.9%', color: '#2563eb' },
  { label: 'IT', value: 0.824, displayValue: '₹ 82.40 L', percentLabel: '21.5%', color: '#22c55e' },
  { label: 'Retail', value: 0.612, displayValue: '₹ 61.20 L', percentLabel: '15.9%', color: '#f59e0b' },
  { label: 'Real Estate', value: 0.42, displayValue: '₹ 42.00 L', percentLabel: '10.9%', color: '#f472b6' },
  { label: 'People (HRMS)', value: 0.364, displayValue: '₹ 36.40 L', percentLabel: '9.5%', color: '#8b5cf6' },
  { label: 'CRM (Generic)', value: 0.24, displayValue: '₹ 24.00 L', percentLabel: '6.3%', color: '#60a5fa' },
];

const REV_TYPE: DonutSegment[] = [
  { label: 'Subscription', value: 83.3, displayValue: '83.3%', percentLabel: '₹ 3.20 Cr', color: '#2563eb' },
  { label: 'Add-on / Extension', value: 11.7, displayValue: '11.7%', percentLabel: '₹ 44.80 L', color: '#22c55e' },
  { label: 'Implementation', value: 5.0, displayValue: '5.0%', percentLabel: '₹ 19.20 L', color: '#f59e0b' },
];

const BREAKDOWN = [
  { rank: 1, product: 'Pegatto Education', tenants: 326, sub: '1,15,20,000', addon: '12,60,000', impl: '10,80,000', total: '1,38,60,000', pct: 35.9 },
  { rank: 2, product: 'Pegatto IT', tenants: 148, sub: '64,80,000', addon: '10,00,000', impl: '7,60,000', total: '82,40,000', pct: 21.5 },
  { rank: 3, product: 'Pegatto Retail', tenants: 112, sub: '48,00,000', addon: '8,40,000', impl: '4,80,000', total: '61,20,000', pct: 15.9 },
  { rank: 4, product: 'Pegatto Real Estate', tenants: 76, sub: '33,60,000', addon: '5,20,000', impl: '3,20,000', total: '42,00,000', pct: 10.9 },
  { rank: 5, product: 'Pegatto People (HRMS)', tenants: 64, sub: '29,20,000', addon: '4,80,000', impl: '2,40,000', total: '36,40,000', pct: 9.5 },
  { rank: 6, product: 'Pegatto CRM (Generic)', tenants: 48, sub: '18,40,000', addon: '3,80,000', impl: '1,80,000', total: '24,00,000', pct: 6.3 },
];

export function RevenueReportsScreen() {
  const [activeTab, setActiveTab] = useState('Revenue Summary');

  const handleExport = () => {
    exportCsv(
      'revenue-reports.csv',
      ['#', 'Product', 'Tenants', 'Subscription (INR)', 'Add-on (INR)', 'Implementation (INR)', 'Total Revenue (INR)', '% of Total'],
      BREAKDOWN.map((r) => [r.rank, r.product, r.tenants, r.sub, r.addon, r.impl, r.total, `${r.pct}%`])
    );
    toast.success('Revenue Reports exported');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-indigo-50 text-[#6222cc] shadow-sm ring-1 ring-violet-200/60">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Revenue Reports
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Comprehensive revenue, subscription, product and partner revenue analytics.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm">
            01 Nov 2026 – 30 Nov 2026
          </span>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[#521cb0]"
          >
            <Download className="h-4 w-4" /> Export
          </button>
          <button
            type="button"
            onClick={() => toast.info('Schedule Report')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Calendar className="h-4 w-4" /> Schedule Report
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiTile label="Total Revenue" value="₹ 3.84 Cr" delta="+28.6% MoM" tone="sky" icon={<Coins className="h-5 w-5" />} />
        <KpiTile label="Subscription Revenue" value="₹ 3.20 Cr" delta="+32.1% MoM" tone="emerald" icon={<Calendar className="h-5 w-5" />} />
        <KpiTile label="Add-on / Extension Revenue" value="₹ 44.80 L" delta="+17.9% MoM" tone="amber" icon={<Puzzle className="h-5 w-5" />} />
        <KpiTile label="Implementation Revenue" value="₹ 19.20 L" delta="+11.3% MoM" tone="violet" icon={<Handshake className="h-5 w-5" />} />
        <KpiTile label="Partner-sourced Revenue" value="₹ 76.80 L" tone="sky" icon={<Users className="h-5 w-5" />} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Revenue Trend" className="xl:col-span-5">
          <div className="h-44 w-full pt-2">
            <svg viewBox="0 0 380 140" className="h-full w-full overflow-visible">
              {[0, 1, 2, 3].map((i) => (
                <line key={i} x1="24" x2="365" y1={18 + i * 28} y2={18 + i * 28} stroke="#f1f5f9" strokeWidth="1" />
              ))}
              {REV_TREND.map((d, idx) => {
                const x = 38 + idx * 54;
                const h = (d.val / 4.5) * 95;
                return (
                  <g key={d.month}>
                    <rect x={x} y={118 - h} width="26" height={h} rx="3" fill="#7c3aed" />
                    <text x={x + 13} y={112 - h} textAnchor="middle" className="fill-slate-800 text-[9px] font-bold">
                      ₹ {d.val} Cr
                    </text>
                    <text x={x + 13} y="134" textAnchor="middle" className="fill-slate-500 text-[10px]">
                      {d.month}
                    </text>
                  </g>
                );
              })}
              <polyline
                fill="none"
                stroke="#16a34a"
                strokeWidth="2"
                points={REV_TREND.map((d, idx) => `${51 + idx * 54},${118 - (d.val / 5) * 90}`).join(' ')}
              />
            </svg>
          </div>
          <div className="mt-1 flex items-center justify-center gap-4 text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#6222cc]" />Total Revenue</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-green-600 bg-white" />Cumulative (YTD)</span>
          </div>
        </ReportCard>

        <ReportCard title="Revenue by Product" className="xl:col-span-4">
          <DonutChartWithLegend segments={REV_PRODUCT} centerPrimary="₹ 3.84 Cr" centerSecondary="Total" />
        </ReportCard>

        <ReportCard title="Revenue by Type" className="xl:col-span-3">
          <DonutChartWithLegend segments={REV_TYPE} centerPrimary="₹ 3.84 Cr" centerSecondary="Total" size={126} />
        </ReportCard>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-5 border-b border-slate-200 text-xs font-semibold">
        {[
          'Revenue Summary',
          'Recurring Revenue (MRR/ARR)',
          'Product-wise Revenue',
          'Partner-wise Revenue',
          'Tenant-wise Revenue',
          'Payment & Collection',
          'Tax & GST',
        ].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`border-b-2 pb-2.5 transition ${
              activeTab === tab ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Breakdown + Quick Reports */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Revenue Breakdown (Nov 2026)" className="xl:col-span-9">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">Product</th>
                  <th className="py-2 pr-2 text-right">Tenants</th>
                  <th className="py-2 pr-2 text-right">Subscription (₹)</th>
                  <th className="py-2 pr-2 text-right">Add-on (₹)</th>
                  <th className="py-2 pr-2 text-right">Implementation (₹)</th>
                  <th className="py-2 pr-2 text-right">Total Revenue (₹)</th>
                  <th className="py-2 text-right">% of Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {BREAKDOWN.map((r) => (
                  <tr key={r.rank} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-2 text-slate-500">{r.rank}</td>
                    <td className="py-2.5 pr-2 font-semibold text-slate-900">{r.product}</td>
                    <td className="py-2.5 pr-2 text-right text-slate-700">{r.tenants}</td>
                    <td className="py-2.5 pr-2 text-right font-medium text-slate-800">{r.sub}</td>
                    <td className="py-2.5 pr-2 text-right font-medium text-slate-800">{r.addon}</td>
                    <td className="py-2.5 pr-2 text-right font-medium text-slate-800">{r.impl}</td>
                    <td className="py-2.5 pr-2 text-right font-bold text-slate-900">{r.total}</td>
                    <td className="py-2.5 text-right font-semibold text-[#6222cc]">{r.pct}%</td>
                  </tr>
                ))}
                <tr className="bg-violet-50/70 font-bold text-slate-900">
                  <td className="py-2.5 pr-2" />
                  <td className="py-2.5 pr-2">Total</td>
                  <td className="py-2.5 pr-2 text-right">774</td>
                  <td className="py-2.5 pr-2 text-right">3,20,00,000</td>
                  <td className="py-2.5 pr-2 text-right">44,80,000</td>
                  <td className="py-2.5 pr-2 text-right">19,20,000</td>
                  <td className="py-2.5 pr-2 text-right">3,84,00,000</td>
                  <td className="py-2.5 text-right">100.0%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </ReportCard>

        <ReportCard title="Quick Reports" className="xl:col-span-3">
          <div className="space-y-2">
            {[
              'Monthly Revenue Report',
              'Product Revenue Report',
              'Partner Revenue Report',
              'Tenant Revenue Report',
              'MRR / ARR Report',
              'GST Revenue Report',
            ].map((rep) => (
              <button
                key={rep}
                type="button"
                onClick={() => toast.success(`Downloaded ${rep}`)}
                className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-violet-50 hover:text-[#6222cc]"
              >
                <Download className="h-3.5 w-3.5 text-[#6222cc]" />
                {rep}
              </button>
            ))}
          </div>
        </ReportCard>
      </div>
    </div>
  );
}
