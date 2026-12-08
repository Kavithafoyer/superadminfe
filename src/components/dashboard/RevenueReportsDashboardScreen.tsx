'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Download,
  Clock,
  Coins,
  CalendarCheck,
  Puzzle,
  Handshake,
  Users,
  TrendingUp,
  Layers,
  Search,
  RotateCcw,
  FileSpreadsheet,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  BarLineTrendCard,
  DonutBreakdownCard,
  exportRowsToCsv,
  KpiTintCard,
} from './SupportDashboardShared';

const REVENUE_TREND = [
  { month: 'Jun', primary: 2.48, secondary: 2.35, label: '₹ 2.48 Cr' },
  { month: 'Jul', primary: 2.76, secondary: 2.65, label: '₹ 2.76 Cr' },
  { month: 'Aug', primary: 3.02, secondary: 2.92, label: '₹ 3.02 Cr' },
  { month: 'Sep', primary: 3.21, secondary: 3.12, label: '₹ 3.21 Cr' },
  { month: 'Oct', primary: 3.46, secondary: 3.38, label: '₹ 3.46 Cr' },
  { month: 'Nov', primary: 3.84, secondary: 3.74, label: '₹ 3.84 Cr' },
];

const PRODUCT_SLICES = [
  { name: 'Education', value: 138, color: '#2563eb', labelText: 'Education – ₹ 1.38 Cr (35.9%)' },
  { name: 'IT', value: 82.4, color: '#22c55e', labelText: 'IT – ₹ 82.40 L (21.5%)' },
  { name: 'Retail', value: 61.2, color: '#eab308', labelText: 'Retail – ₹ 61.20 L (15.9%)' },
  { name: 'Real Estate', value: 42.0, color: '#ec4899', labelText: 'Real Estate – ₹ 42.00 L (10.9%)' },
  { name: 'People (HRMS)', value: 36.4, color: '#8b5cf6', labelText: 'People (HRMS) – ₹ 36.40 L (9.5%)' },
  { name: 'CRM (Generic)', value: 24.0, color: '#7dd3fc', labelText: 'CRM (Generic) – ₹ 24.00 L (6.3%)' },
];

const TYPE_SLICES = [
  { name: 'Subscription', value: 83.3, color: '#2563eb', labelText: 'Subscription – 83.3%' },
  { name: 'Add-on / Extension', value: 11.7, color: '#22c55e', labelText: 'Add-on / Extension – 11.7%' },
  { name: 'Implementation', value: 5.0, color: '#eab308', labelText: 'Implementation – 5.0%' },
];

const REVENUE_TABS = [
  'Revenue Summary',
  'Recurring Revenue (MRR/ARR)',
  'Product-wise Revenue',
  'Partner-wise Revenue',
  'Tenant-wise Revenue',
  'Payment & Collection',
  'Tax & GST',
] as const;

const BREAKDOWN_ROWS = [
  {
    no: 1,
    product: 'Pegatto Education',
    tenants: 326,
    subscription: '1,15,20,000',
    addon: '12,60,000',
    implementation: '10,80,000',
    total: '1,38,60,000',
    pct: 35.9,
  },
  {
    no: 2,
    product: 'Pegatto IT',
    tenants: 148,
    subscription: '64,80,000',
    addon: '10,00,000',
    implementation: '7,60,000',
    total: '82,40,000',
    pct: 21.5,
  },
  {
    no: 3,
    product: 'Pegatto Retail',
    tenants: 112,
    subscription: '48,00,000',
    addon: '8,40,000',
    implementation: '4,80,000',
    total: '61,20,000',
    pct: 15.9,
  },
  {
    no: 4,
    product: 'Pegatto Real Estate',
    tenants: 76,
    subscription: '33,60,000',
    addon: '5,20,000',
    implementation: '3,20,000',
    total: '42,00,000',
    pct: 10.9,
  },
  {
    no: 5,
    product: 'Pegatto People (HRMS)',
    tenants: 64,
    subscription: '29,20,000',
    addon: '4,80,000',
    implementation: '2,40,000',
    total: '36,40,000',
    pct: 9.5,
  },
  {
    no: 6,
    product: 'Pegatto CRM (Generic)',
    tenants: 48,
    subscription: '18,40,000',
    addon: '3,80,000',
    implementation: '1,80,000',
    total: '24,00,000',
    pct: 6.3,
  },
];

const QUICK_REPORTS = [
  'Monthly Revenue Report',
  'Product Revenue Report',
  'Partner Revenue Report',
  'Tenant Revenue Report',
  'MRR / ARR Report',
  'GST Revenue Report',
];

export function RevenueReportsDashboardScreen() {
  const [dateRange, setDateRange] = useState('01 Nov 2026 – 30 Nov 2026');
  const [activeTab, setActiveTab] = useState<(typeof REVENUE_TABS)[number]>('Revenue Summary');

  const [productFilter, setProductFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [partnerFilter, setPartnerFilter] = useState('All');
  const [tenantFilter, setTenantFilter] = useState('All');
  const [appliedProduct, setAppliedProduct] = useState('All');

  const visibleRows = useMemo(() => {
    if (appliedProduct === 'All') return BREAKDOWN_ROWS;
    return BREAKDOWN_ROWS.filter((r) => r.product === appliedProduct);
  }, [appliedProduct]);

  const handleExport = (name = 'revenue-reports.csv') => {
    exportRowsToCsv(
      name,
      ['#', 'Product', 'Tenants', 'Subscription (₹)', 'Add-on (₹)', 'Implementation (₹)', 'Total Revenue (₹)', '% of Total'],
      visibleRows.map((r) => [
        r.no,
        r.product,
        r.tenants,
        r.subscription,
        r.addon,
        r.implementation,
        r.total,
        `${r.pct}%`,
      ])
    );
    toast.success(`Downloaded ${name}`);
  };

  return (
    <div className="flex flex-col gap-4 w-full pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] dark:bg-purple-950/60 text-[#6222cc] flex items-center justify-center shrink-0">
            <BarChart3 className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Revenue Reports
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Comprehensive revenue, subscription, product and partner revenue analytics.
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
              <option value="Last Quarter">Last Quarter</option>
              <option value="YTD 2026">YTD 2026</option>
            </select>
          </div>
          <Button
            type="button"
            onClick={() => handleExport('revenue-summary-nov-2026.csv')}
            className="h-9 px-4 text-xs font-semibold bg-[#6222cc] hover:bg-[#5219b0] text-white gap-1.5 rounded-lg cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => toast.success('Scheduled monthly revenue report email')}
            className="h-9 px-3.5 text-xs font-medium bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 gap-1.5 cursor-pointer"
          >
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            Schedule Report
          </Button>
        </div>
      </div>

      {/* Row 1: 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <KpiTintCard
          bgClass="bg-[#eff6ff] dark:bg-blue-950/25"
          iconBgClass="bg-blue-100 text-blue-600"
          icon={<Coins className="h-4 w-4" />}
          value="₹ 3.84 Cr"
          label="Total Revenue"
          delta="▲ +28.6% MoM"
        />
        <KpiTintCard
          bgClass="bg-[#ecfdf5] dark:bg-emerald-950/25"
          iconBgClass="bg-emerald-100 text-emerald-600"
          icon={<CalendarCheck className="h-4 w-4" />}
          value="₹ 3.20 Cr"
          label="Subscription Revenue"
          delta="▲ +32.1% MoM"
        />
        <KpiTintCard
          bgClass="bg-[#fffbeb] dark:bg-amber-950/25"
          iconBgClass="bg-amber-100 text-amber-600"
          icon={<Puzzle className="h-4 w-4" />}
          value="₹ 44.80 L"
          label="Add-on / Extension Revenue"
          delta="▲ +17.9% MoM"
        />
        <KpiTintCard
          bgClass="bg-[#f5f2ff] dark:bg-purple-950/25"
          iconBgClass="bg-purple-100 text-[#6222cc]"
          icon={<Handshake className="h-4 w-4" />}
          value="₹ 19.20 L"
          label="Implementation Revenue"
          delta="▲ +11.3% MoM"
        />
        <KpiTintCard
          bgClass="bg-[#f0f9ff] dark:bg-sky-950/25"
          iconBgClass="bg-sky-100 text-sky-600"
          icon={<Users className="h-4 w-4" />}
          value="₹ 76.80 L"
          label="Partner-sourced Revenue"
          delta="(20.0% of Total)"
          deltaClass="bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
        />
      </div>

      {/* Row 2: 3 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <BarLineTrendCard
          title="Revenue Trend"
          icon={<TrendingUp className="h-4 w-4 text-[#6222cc]" />}
          primaryLabel="Total Revenue"
          secondaryLabel="Cumulative (YTD)"
          data={REVENUE_TREND}
          yDomain={[0, 5]}
          yTickFormatter={(v) => `₹ ${v.toFixed(1)} Cr`}
        />
        <DonutBreakdownCard
          title="Revenue by Product"
          icon={<Layers className="h-4 w-4 text-[#6222cc]" />}
          centerValue="₹ 3.84 Cr"
          centerSubtitle="Total"
          slices={PRODUCT_SLICES}
        />
        <DonutBreakdownCard
          title="Revenue by Type"
          icon={<BarChart3 className="h-4 w-4 text-[#6222cc]" />}
          centerValue="₹ 3.84 Cr"
          centerSubtitle="Total"
          slices={TYPE_SLICES}
        />
      </div>

      {/* Row 3: Horizontal Tabs + Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-2 text-xs">
          {REVENUE_TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={cn(
                  'pb-2 -mb-2.5 transition-colors cursor-pointer whitespace-nowrap',
                  isActive
                    ? 'text-[#6222cc] font-bold border-b-2 border-[#6222cc]'
                    : 'text-slate-600 dark:text-slate-400 font-medium hover:text-slate-900'
                )}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <select
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            className="h-9 min-w-[160px] flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
          >
            <option value="All">Product: All</option>
            {BREAKDOWN_ROWS.map((r) => (
              <option key={r.product} value={r.product}>
                Product: {r.product}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-9 min-w-[150px] flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
          >
            <option value="All">Revenue Type: All</option>
            <option value="Subscription">Subscription</option>
            <option value="Add-on">Add-on / Extension</option>
            <option value="Implementation">Implementation</option>
          </select>

          <select
            value={partnerFilter}
            onChange={(e) => setPartnerFilter(e.target.value)}
            className="h-9 min-w-[140px] flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
          >
            <option value="All">Partner: All</option>
            <option value="BrightSolutions">BrightSolutions</option>
            <option value="EduTech Partners">EduTech Partners</option>
          </select>

          <select
            value={tenantFilter}
            onChange={(e) => setTenantFilter(e.target.value)}
            className="h-9 min-w-[140px] flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
          >
            <option value="All">Tenant: All</option>
            <option value="Sunrise School">Sunrise School</option>
            <option value="Indra Store">Indra Store</option>
          </select>

          <Button
            type="button"
            variant="outline"
            onClick={() => setAppliedProduct(productFilter)}
            className="h-9 px-3.5 text-xs font-semibold border-[#6222cc]/40 text-[#6222cc] bg-purple-50/40 hover:bg-purple-50 rounded-lg gap-1.5 cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" />
            Apply
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setProductFilter('All');
              setTypeFilter('All');
              setPartnerFilter('All');
              setTenantFilter('All');
              setAppliedProduct('All');
              toast.info('Filters reset');
            }}
            className="h-9 px-3.5 text-xs font-medium border-slate-200 dark:border-slate-700 rounded-lg gap-1.5 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
            Reset
          </Button>
        </div>
      </div>

      {/* Row 4: Revenue Breakdown Table + Quick Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <BarChart3 className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Revenue Breakdown (Nov 2026)
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
                <tr>
                  <th className="p-3 font-bold">#</th>
                  <th className="p-3 font-bold">Product</th>
                  <th className="p-3 font-bold text-right">Tenants</th>
                  <th className="p-3 font-bold text-right">Subscription (₹)</th>
                  <th className="p-3 font-bold text-right">Add-on (₹)</th>
                  <th className="p-3 font-bold text-right">Implementation (₹)</th>
                  <th className="p-3 font-bold text-right">Total Revenue (₹)</th>
                  <th className="p-3 font-bold min-w-[130px]">% of Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleRows.map((row) => (
                  <tr key={row.product} className="hover:bg-purple-50/25 dark:hover:bg-purple-950/20">
                    <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{row.no}</td>
                    <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">{row.product}</td>
                    <td className="p-3 text-right font-medium text-slate-800 dark:text-slate-200">{row.tenants}</td>
                    <td className="p-3 text-right font-medium text-slate-800 dark:text-slate-200">{row.subscription}</td>
                    <td className="p-3 text-right font-medium text-slate-800 dark:text-slate-200">{row.addon}</td>
                    <td className="p-3 text-right font-medium text-slate-800 dark:text-slate-200">{row.implementation}</td>
                    <td className="p-3 text-right font-bold text-slate-900 dark:text-slate-100">{row.total}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-purple-100 dark:bg-purple-950/60 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#8b5cf6] rounded-full"
                            style={{ width: `${Math.min(100, row.pct * 2.4)}%` }}
                          />
                        </div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 w-11 text-right">
                          {row.pct}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
                <tr className="bg-[#f5f2ff] dark:bg-purple-950/40 font-bold text-slate-900 dark:text-slate-100">
                  <td className="p-3" />
                  <td className="p-3">Total</td>
                  <td className="p-3 text-right">774</td>
                  <td className="p-3 text-right">3,20,00,000</td>
                  <td className="p-3 text-right">44,80,000</td>
                  <td className="p-3 text-right">19,20,000</td>
                  <td className="p-3 text-right">3,84,00,000</td>
                  <td className="p-3 text-right">100.0%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs space-y-2.5">
          <div className="flex items-center gap-2 pb-1">
            <FileSpreadsheet className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Quick Reports</h3>
          </div>
          {QUICK_REPORTS.map((label) => (
            <button
              key={label}
              type="button"
              onClick={() => handleExport(`${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer transition-colors text-left"
            >
              <Download className="h-3.5 w-3.5 text-[#6222cc] shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
