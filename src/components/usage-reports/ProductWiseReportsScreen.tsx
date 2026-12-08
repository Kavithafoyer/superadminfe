'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Building2,
  Calendar,
  Code2,
  GraduationCap,
  Layers,
  RefreshCw,
  ShoppingBag,
  Target,
  TrendingUp,
  Trophy,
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

type ProductFilter =
  | 'All Products'
  | 'Pegatto Education'
  | 'Pegatto IT'
  | 'Pegatto People'
  | 'Pegatto Retail'
  | 'Pegatto Real Estate'
  | 'Pegatto CRM';

interface ProductRow {
  filterKey: ProductFilter;
  name: string;
  tenants: number;
  active: number;
  mrr: string;
  mrrNum: number;
  arr: string;
  growth: string;
  renewalRate: string;
  color: string;
  icon: React.ReactNode;
}

const PRODUCTS: ProductRow[] = [
  {
    filterKey: 'Pegatto Education',
    name: 'Education',
    tenants: 420,
    active: 380,
    mrr: '₹13.4 L',
    mrrNum: 13.4,
    arr: '₹1.61 Cr',
    growth: '+22%',
    renewalRate: '93.8%',
    color: '#2563eb',
    icon: <GraduationCap className="h-4 w-4 text-blue-600" />,
  },
  {
    filterKey: 'Pegatto IT',
    name: 'IT',
    tenants: 210,
    active: 180,
    mrr: '₹6.7 L',
    mrrNum: 6.7,
    arr: '₹80.4 L',
    growth: '+17%',
    renewalRate: '91.5%',
    color: '#8b5cf6',
    icon: <Code2 className="h-4 w-4 text-[#6222cc]" />,
  },
  {
    filterKey: 'Pegatto People',
    name: 'People (HRMS)',
    tenants: 160,
    active: 142,
    mrr: '₹5.0 L',
    mrrNum: 5.0,
    arr: '₹60.0 L',
    growth: '+12%',
    renewalRate: '96.2%',
    color: '#22c55e',
    icon: <Users className="h-4 w-4 text-emerald-600" />,
  },
  {
    filterKey: 'Pegatto Retail',
    name: 'Retail',
    tenants: 160,
    active: 135,
    mrr: '₹5.0 L',
    mrrNum: 5.0,
    arr: '₹60.0 L',
    growth: '+15%',
    renewalRate: '90.4%',
    color: '#f59e0b',
    icon: <ShoppingBag className="h-4 w-4 text-amber-600" />,
  },
  {
    filterKey: 'Pegatto Real Estate',
    name: 'Real Estate',
    tenants: 102,
    active: 94,
    mrr: '₹3.4 L',
    mrrNum: 3.4,
    arr: '₹40.8 L',
    growth: '+10%',
    renewalRate: '89.7%',
    color: '#ec4899',
    icon: <Building2 className="h-4 w-4 text-pink-600" />,
  },
  {
    filterKey: 'Pegatto CRM',
    name: 'CRM (Generic)',
    tenants: 400,
    active: 320,
    mrr: '₹9.6 L',
    mrrNum: 9.6,
    arr: '₹1.15 Cr',
    growth: '+28%',
    renewalRate: '92.1%',
    color: '#06b6d4',
    icon: <Target className="h-4 w-4 text-cyan-600" />,
  },
];

const PILL_ITEMS: { key: ProductFilter; icon: React.ReactNode }[] = [
  { key: 'All Products', icon: <Layers className="h-3.5 w-3.5" /> },
  { key: 'Pegatto Education', icon: <GraduationCap className="h-3.5 w-3.5" /> },
  { key: 'Pegatto IT', icon: <Code2 className="h-3.5 w-3.5" /> },
  { key: 'Pegatto People', icon: <Users className="h-3.5 w-3.5" /> },
  { key: 'Pegatto Retail', icon: <ShoppingBag className="h-3.5 w-3.5" /> },
  { key: 'Pegatto Real Estate', icon: <Building2 className="h-3.5 w-3.5" /> },
  { key: 'Pegatto CRM', icon: <Target className="h-3.5 w-3.5" /> },
];

const TREND_MONTHS = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
const TREND_LINES = [
  { name: 'Education', color: '#2563eb', points: [7.5, 8.6, 9.8, 11.0, 12.2, 13.4] },
  { name: 'IT', color: '#8b5cf6', points: [3.6, 4.2, 4.9, 5.5, 6.1, 6.7] },
  { name: 'People', color: '#22c55e', points: [3.2, 3.6, 4.0, 4.3, 4.7, 5.0] },
  { name: 'Retail', color: '#f59e0b', points: [2.2, 2.7, 3.2, 3.8, 4.4, 5.0] },
  { name: 'Real Estate', color: '#ec4899', points: [1.4, 1.8, 2.2, 2.6, 3.0, 3.4] },
];

export function ProductWiseReportsScreen() {
  const [dateRange, setDateRange] = useState<DateRangeOption>('last_30_days');
  const [selectedProduct, setSelectedProduct] = useState<ProductFilter>('All Products');

  const visibleRows = useMemo(() => {
    if (selectedProduct === 'All Products') return PRODUCTS;
    return PRODUCTS.filter((p) => p.filterKey === selectedProduct);
  }, [selectedProduct]);

  const activeSummary = useMemo(() => {
    if (selectedProduct === 'All Products') {
      return {
        tenants: '1,452',
        mrr: '₹33.5 L',
        arr: '₹4.02 Cr',
        active: '1,120',
        renewal: '92.4%',
      };
    }
    const row = visibleRows[0];
    return {
      tenants: row.tenants.toLocaleString(),
      mrr: row.mrr,
      arr: row.arr,
      active: row.active.toLocaleString(),
      renewal: row.renewalRate,
    };
  }, [selectedProduct, visibleRows]);

  const revenueDonut: DonutSegment[] = [
    { label: 'Education', value: 13.4, displayValue: '₹13.4 L', percentLabel: '40%', color: '#2563eb' },
    { label: 'IT', value: 6.7, displayValue: '₹6.7 L', percentLabel: '20%', color: '#8b5cf6' },
    { label: 'People (HRMS)', value: 5.0, displayValue: '₹5.0 L', percentLabel: '15%', color: '#22c55e' },
    { label: 'Retail', value: 5.0, displayValue: '₹5.0 L', percentLabel: '15%', color: '#f59e0b' },
    { label: 'Real Estate', value: 3.4, displayValue: '₹3.4 L', percentLabel: '10%', color: '#ec4899' },
  ];

  const tenantDonut: DonutSegment[] = PRODUCTS.map((p) => ({
    label: p.name.replace(' (Generic)', ''),
    value: p.tenants,
    displayValue: String(p.tenants),
    percentLabel: `${((p.tenants / 1452) * 100).toFixed(1)}%`,
    color: p.color,
  }));

  const handleExport = () => {
    exportCsv(
      'product-wise-reports.csv',
      ['Product', 'Tenants', 'Active', 'MRR', 'ARR', 'Growth (MoM)'],
      visibleRows.map((r) => [r.name, r.tenants, r.active, r.mrr, r.arr, r.growth])
    );
    toast.success('Product-wise Reports exported');
  };

  return (
    <div className="space-y-4">
      <ReportsHeader
        icon={<BarChart3 className="h-5 w-5" />}
        title="Product-wise Reports"
        subtitle="Performance, revenue and customer insights for each Pegatto product."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onExport={handleExport}
      />

      {/* Product Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {PILL_ITEMS.map((pill) => {
          const active = selectedProduct === pill.key;
          return (
            <button
              key={pill.key}
              type="button"
              onClick={() => setSelectedProduct(pill.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {pill.icon}
              {pill.key}
            </button>
          );
        })}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiTile
          label="Total Tenants"
          value={activeSummary.tenants}
          delta="+12%"
          tone="violet"
          icon={<Users className="h-5 w-5" />}
        />
        <KpiTile
          label="Total Revenue (MRR)"
          value={activeSummary.mrr}
          delta="+18%"
          tone="emerald"
          icon={<Layers className="h-5 w-5" />}
        />
        <KpiTile
          label="ARR"
          value={activeSummary.arr}
          delta="+20%"
          tone="sky"
          icon={<Calendar className="h-5 w-5" />}
        />
        <KpiTile
          label="Active Tenants"
          value={activeSummary.active}
          delta="+14%"
          tone="amber"
          icon={<Activity className="h-5 w-5" />}
        />
        <KpiTile
          label="Renewal Rate"
          value={activeSummary.renewal}
          delta="+2.8 pp"
          tone="rose"
          icon={<RefreshCw className="h-5 w-5" />}
        />
      </div>

      {/* Middle Row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Product-wise Performance" info className="xl:col-span-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                  <th className="py-2 pr-2">Product</th>
                  <th className="py-2 pr-2 text-right">Tenants</th>
                  <th className="py-2 pr-2 text-right">Active</th>
                  <th className="py-2 pr-2 text-right">MRR</th>
                  <th className="py-2 pr-2 text-right">ARR</th>
                  <th className="py-2 text-right">Growth (MoM)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRows.map((r) => (
                  <tr key={r.name} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-2">
                      <div className="flex items-center gap-2 font-semibold text-slate-800">
                        {r.icon}
                        <span>{r.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-2 text-right font-medium text-slate-700">{r.tenants}</td>
                    <td className="py-2.5 pr-2 text-right font-medium text-slate-700">{r.active}</td>
                    <td className="py-2.5 pr-2 text-right font-semibold text-slate-900">{r.mrr}</td>
                    <td className="py-2.5 pr-2 text-right font-semibold text-slate-900">{r.arr}</td>
                    <td className="py-2.5 text-right">
                      <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        ↑ {r.growth}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ReportCard>

        <ReportCard title="Revenue by Product (MRR)" className="xl:col-span-4">
          <DonutChartWithLegend
            segments={revenueDonut}
            centerPrimary="₹33.5 L"
            centerSecondary="MRR"
          />
        </ReportCard>

        <ReportCard title="Tenants by Product" className="xl:col-span-3">
          <DonutChartWithLegend
            segments={tenantDonut}
            centerPrimary="1,452"
            centerSecondary="Tenants"
            size={124}
          />
        </ReportCard>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Revenue Trend by Product (MRR)" className="xl:col-span-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="h-44 flex-1">
              <svg viewBox="0 0 380 140" className="h-full w-full overflow-visible">
                {[0, 1, 2, 3, 4].map((i) => (
                  <line
                    key={i}
                    x1="28"
                    x2="365"
                    y1={18 + i * 26}
                    y2={18 + i * 26}
                    stroke="#f1f5f9"
                    strokeWidth="1"
                  />
                ))}
                {TREND_LINES.map((line) => (
                  <g key={line.name}>
                    <polyline
                      fill="none"
                      stroke={line.color}
                      strokeWidth="2"
                      points={line.points
                        .map((v, idx) => {
                          const x = 40 + idx * 62;
                          const y = 122 - (v / 16) * 100;
                          return `${x},${y}`;
                        })
                        .join(' ')}
                    />
                    {line.points.map((v, idx) => {
                      const x = 40 + idx * 62;
                      const y = 122 - (v / 16) * 100;
                      return (
                        <circle
                          key={idx}
                          cx={x}
                          cy={y}
                          r="2.8"
                          fill="#fff"
                          stroke={line.color}
                          strokeWidth="1.6"
                        />
                      );
                    })}
                  </g>
                ))}
                {TREND_MONTHS.map((m, idx) => (
                  <text
                    key={m}
                    x={40 + idx * 62}
                    y="136"
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px]"
                  >
                    {m}
                  </text>
                ))}
              </svg>
            </div>
            <div className="space-y-2 pr-2 text-xs">
              {TREND_LINES.map((l) => (
                <div key={l.name} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: l.color }} />
                  <span className="font-medium text-slate-700">{l.name}</span>
                </div>
              ))}
            </div>
          </div>
        </ReportCard>

        <ReportCard
          title="Key Highlights"
          className="xl:col-span-6 bg-gradient-to-br from-violet-50/50 to-white"
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                icon: <Trophy className="h-4 w-4 text-[#6222cc]" />,
                label: 'Top Product',
                title: 'Education',
                sub: '(₹13.4 L MRR)',
              },
              {
                icon: <TrendingUp className="h-4 w-4 text-[#6222cc]" />,
                label: 'Fastest Growth',
                title: 'CRM',
                sub: '+28% MoM',
              },
              {
                icon: <Users className="h-4 w-4 text-[#6222cc]" />,
                label: 'Highest Active Tenants',
                title: 'Education',
                sub: '(380)',
              },
              {
                icon: <Award className="h-4 w-4 text-[#6222cc]" />,
                label: 'Best Renewal Rate',
                title: 'People (HRMS)',
                sub: '96.2%',
              },
            ].map((card) => (
              <div
                key={card.label}
                className="flex flex-col items-center justify-center rounded-xl border border-slate-100 bg-white p-3 text-center shadow-sm"
              >
                <div className="mb-1.5 flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50">
                  {card.icon}
                </div>
                <p className="text-[10px] font-medium text-slate-500">{card.label}</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">{card.title}</p>
                <p className="text-[11px] font-semibold text-slate-600">{card.sub}</p>
              </div>
            ))}
          </div>
        </ReportCard>
      </div>
    </div>
  );
}
