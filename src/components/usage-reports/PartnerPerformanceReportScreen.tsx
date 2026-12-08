'use client';

import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Handshake,
  Target,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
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

const PARTNER_GROWTH = [
  { month: 'Dec', active: 2250, total: 3980 },
  { month: 'Jan', active: 2360, total: 4050 },
  { month: 'Feb', active: 2470, total: 4130 },
  { month: 'Mar', active: 2580, total: 4210 },
  { month: 'Apr', active: 2690, total: 4290 },
  { month: 'May', active: 2800, total: 4370 },
  { month: 'Jun', active: 2910, total: 4450 },
  { month: 'Jul', active: 3020, total: 4530 },
  { month: 'Aug', active: 3120, total: 4610 },
  { month: 'Sep', active: 3220, total: 4695 },
  { month: 'Oct', active: 3320, total: 4780 },
  { month: 'Nov', active: 3420, total: 4860 },
];

const TIER_SEGMENTS: DonutSegment[] = [
  { label: 'Registered', value: 1980, displayValue: '1,980', percentLabel: '40.7%', color: '#2563eb' },
  { label: 'Active', value: 1370, displayValue: '1,370', percentLabel: '28.2%', color: '#8b5cf6' },
  { label: 'Certified', value: 1000, displayValue: '1,000', percentLabel: '20.6%', color: '#22c55e' },
  { label: 'Strategic', value: 510, displayValue: '510', percentLabel: '10.5%', color: '#f59e0b' },
];

const SOURCE_SEGMENTS: DonutSegment[] = [
  { label: 'Implementation', value: 6.0, displayValue: '₹6.0 L', percentLabel: '62.5%', color: '#2563eb' },
  { label: 'Product Sale', value: 2.0, displayValue: '₹2.0 L', percentLabel: '20.8%', color: '#8b5cf6' },
  { label: 'Add-ons / Extensions', value: 1.1, displayValue: '₹1.1 L', percentLabel: '11.1%', color: '#22c55e' },
  { label: 'Services (Support/Other)', value: 0.5, displayValue: '₹0.5 L', percentLabel: '5.6%', color: '#f59e0b' },
];

const IMPL_SEGMENTS: DonutSegment[] = [
  { label: 'Completed', value: 140, displayValue: '140', percentLabel: '52.8%', color: '#2563eb' },
  { label: 'In Progress', value: 70, displayValue: '70', percentLabel: '26.4%', color: '#22c55e' },
  { label: 'Planned', value: 33, displayValue: '33', percentLabel: '12.5%', color: '#f59e0b' },
  { label: 'On Hold', value: 22, displayValue: '22', percentLabel: '8.3%', color: '#ec4899' },
];

const TOP_PARTNERS = [
  { rank: 1, name: 'Vyabi Solutions', customers: 18, revenue: '1,20,000', commission: '24,000' },
  { rank: 2, name: 'TechBridge Consulting', customers: 14, revenue: '96,000', commission: '19,200' },
  { rank: 3, name: 'EduServe Partners', customers: 12, revenue: '72,000', commission: '14,400' },
  { rank: 4, name: 'RetailNext Systems', customers: 10, revenue: '60,000', commission: '12,000' },
  { rank: 5, name: 'RealEdge Tech', customers: 8, revenue: '48,000', commission: '9,600' },
];

const ENGAGEMENT = [
  { label: 'Logged in (Last 30 Days)', value: '3,120 (64.2%)', pct: 64.2 },
  { label: 'Training in Progress', value: '2,110 (43.4%)', pct: 43.4 },
  { label: 'Certified Partners', value: '1,980 (40.7%)', pct: 40.7 },
  { label: 'Active Deals', value: '520 (10.7%)', pct: 18 },
];

const REV_TREND = [1.8, 2.3, 3.0, 3.6, 4.3, 5.0, 5.6, 6.2, 6.9, 7.5, 8.6, 9.6];

export function PartnerPerformanceReportScreen() {
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_12_months');

  const handleExport = () => {
    exportCsv(
      'partner-performance-report.csv',
      ['Rank', 'Partner', 'Customers', 'Revenue (INR)', 'Commission (INR)'],
      TOP_PARTNERS.map((p) => [p.rank, p.name, p.customers, p.revenue, p.commission])
    );
    toast.success('Partner Performance report exported');
  };

  return (
    <div className="space-y-4">
      <ReportsHeader
        icon={<Users className="h-5 w-5" />}
        title="Partner Performance"
        subtitle="Track partner acquisition, engagement, deals, revenue and commission performance."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onExport={handleExport}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiTile
          compact
          label="Total Partners"
          value="4,860"
          delta="+22%"
          tone="violet"
          icon={<Users className="h-4 w-4" />}
        />
        <KpiTile
          compact
          label="Active Partners"
          value="3,420"
          delta="+18%"
          tone="emerald"
          icon={<UserCheck className="h-4 w-4" />}
        />
        <KpiTile
          compact
          label="Certified Partners"
          value="1,980"
          delta="+25%"
          tone="sky"
          icon={<Award className="h-4 w-4" />}
        />
        <KpiTile
          compact
          label="New Partners"
          value="640"
          delta="+27%"
          tone="amber"
          icon={<UserPlus className="h-4 w-4" />}
        />
        <KpiTile
          compact
          label="Partner-sourced Revenue"
          value="₹9.6 L"
          delta="+32%"
          tone="rose"
          icon={<Wallet className="h-4 w-4" />}
        />
        <KpiTile
          compact
          label="Commission Payout"
          value="₹2.8 L"
          delta="+30%"
          tone="violet"
          icon={<Wallet className="h-4 w-4" />}
        />
      </div>

      {/* Row 1 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Partner Growth Trend" info className="xl:col-span-5">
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
              {PARTNER_GROWTH.map((d, idx) => {
                const x = 36 + idx * 31;
                const h = (d.active / 5200) * 105;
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
                stroke="#2563eb"
                strokeWidth="2"
                points={PARTNER_GROWTH.map((d, idx) => {
                  const x = 44 + idx * 31;
                  const y = 132 - (d.total / 5200) * 105;
                  return `${x},${y}`;
                }).join(' ')}
              />
              {PARTNER_GROWTH.map((d, idx) => {
                const x = 44 + idx * 31;
                const y = 132 - (d.total / 5200) * 105;
                return (
                  <circle
                    key={d.month}
                    cx={x}
                    cy={y}
                    r="2.8"
                    fill="#fff"
                    stroke="#2563eb"
                    strokeWidth="1.6"
                  />
                );
              })}
              <rect x="26" y="28" width="38" height="16" rx="4" fill="#3b82f6" />
              <text x="45" y="39" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                3,980
              </text>
              <rect x="366" y="10" width="40" height="16" rx="4" fill="#2563eb" />
              <text x="386" y="21" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                4,860
              </text>
              <rect x="366" y="42" width="40" height="16" rx="4" fill="#7c3aed" />
              <text x="386" y="53" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                3,420
              </text>
            </svg>
          </div>
          <div className="mt-2 flex items-center justify-center gap-5 text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#6222cc]" />
              Active Partners
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-blue-600 bg-white" />
              Total Partners
            </span>
          </div>
        </ReportCard>

        <ReportCard title="Partners by Tier" className="xl:col-span-3">
          <DonutChartWithLegend
            segments={TIER_SEGMENTS}
            centerPrimary="4,860"
            centerSecondary="Partners"
            size={128}
          />
        </ReportCard>

        <ReportCard title="Revenue by Partner Source" className="xl:col-span-4">
          <DonutChartWithLegend
            segments={SOURCE_SEGMENTS}
            centerPrimary="₹9.6 L"
            centerSecondary="Revenue"
            size={128}
          />
        </ReportCard>
      </div>

      {/* Row 2 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard
          title="Top Performing Partners"
          className="xl:col-span-5"
          rightSlot={
            <span className="text-xs font-semibold text-[#6222cc]">View All →</span>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">Partner</th>
                  <th className="py-2 pr-2 text-right">Customers</th>
                  <th className="py-2 pr-2 text-right">Revenue (₹)</th>
                  <th className="py-2 text-right">Commission (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {TOP_PARTNERS.map((p) => (
                  <tr key={p.rank} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-2 font-medium text-slate-500">{p.rank}</td>
                    <td className="py-2.5 pr-2 font-semibold text-[#6222cc]">{p.name}</td>
                    <td className="py-2.5 pr-2 text-right font-medium text-slate-700">
                      {p.customers}
                    </td>
                    <td className="py-2.5 pr-2 text-right font-semibold text-slate-900">
                      {p.revenue}
                    </td>
                    <td className="py-2.5 text-right font-medium text-slate-700">
                      {p.commission}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ReportCard>

        <ReportCard title="Implementations by Status" className="xl:col-span-3">
          <DonutChartWithLegend
            segments={IMPL_SEGMENTS}
            centerPrimary="265"
            centerSecondary="Projects"
            size={128}
          />
        </ReportCard>

        <ReportCard title="Partner Engagement" className="xl:col-span-4">
          <div className="space-y-3.5 pt-1">
            {ENGAGEMENT.map((item) => (
              <div key={item.label} className="flex items-center gap-2 text-xs">
                <span className="w-36 shrink-0 truncate font-medium text-slate-700">
                  {item.label}
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-400"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
                <span className="w-24 shrink-0 text-right font-semibold text-slate-800">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </ReportCard>
      </div>

      {/* Row 3 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Partner-sourced Revenue Trend" className="xl:col-span-6">
          <div className="h-40 w-full">
            <svg viewBox="0 0 460 130" className="h-full w-full overflow-visible">
              <defs>
                <linearGradient id="partnerRevGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[0, 1, 2, 3].map((i) => (
                <line
                  key={i}
                  x1="28"
                  x2="445"
                  y1={20 + i * 28}
                  y2={20 + i * 28}
                  stroke="#f1f5f9"
                  strokeWidth="1"
                />
              ))}
              <polygon
                fill="url(#partnerRevGrad)"
                points={`36,108 ${REV_TREND.map((v, idx) => {
                  const x = 36 + idx * 36.5;
                  const y = 108 - (v / 10.5) * 85;
                  return `${x},${y}`;
                }).join(' ')} 438,108`}
              />
              <polyline
                fill="none"
                stroke="#6d28d9"
                strokeWidth="2.2"
                points={REV_TREND.map((v, idx) => {
                  const x = 36 + idx * 36.5;
                  const y = 108 - (v / 10.5) * 85;
                  return `${x},${y}`;
                }).join(' ')}
              />
              {PARTNER_GROWTH.map((d, idx) => {
                const x = 36 + idx * 36.5;
                const y = 108 - (REV_TREND[idx] / 10.5) * 85;
                return (
                  <g key={d.month}>
                    <circle cx={x} cy={y} r="3" fill="#fff" stroke="#6d28d9" strokeWidth="1.6" />
                    <text x={x} y="124" textAnchor="middle" className="fill-slate-500 text-[9px]">
                      {d.month}
                    </text>
                  </g>
                );
              })}
              <rect x="412" y="6" width="40" height="16" rx="4" fill="#6d28d9" />
              <text x="432" y="17" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                ₹9.6 L
              </text>
            </svg>
          </div>
        </ReportCard>

        <ReportCard
          title="Key Insights"
          className="xl:col-span-6 bg-gradient-to-br from-violet-50/50 to-white"
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                icon: <BarChart3 className="h-4 w-4 text-[#6222cc]" />,
                stat: '+32%',
                desc: 'Partner-sourced Revenue (YoY)',
              },
              {
                icon: <Handshake className="h-4 w-4 text-[#6222cc]" />,
                stat: '+27%',
                desc: 'New Partner Registrations',
              },
              {
                icon: <Target className="h-4 w-4 text-[#6222cc]" />,
                stat: '74.3%',
                desc: 'Implementation Completion Rate',
              },
              {
                icon: <Award className="h-4 w-4 text-[#6222cc]" />,
                stat: '40.7%',
                desc: 'Partners Certified',
              },
            ].map((item) => (
              <div
                key={item.desc}
                className="flex flex-col items-center justify-center rounded-xl border border-slate-100 bg-white p-3 text-center shadow-sm"
              >
                <div className="mb-1.5 flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50">
                  {item.icon}
                </div>
                <p className="text-lg font-bold text-slate-900">{item.stat}</p>
                <p className="mt-0.5 text-[11px] leading-tight text-slate-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </ReportCard>
      </div>
    </div>
  );
}
