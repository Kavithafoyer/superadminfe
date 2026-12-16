'use client';

import React, { useState } from 'react';
import {
  BarChart3,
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
  KpiTintCard,
} from './SupportDashboardShared';

import {
  useGetRevenueReportsDashboardQuery, useGetRevenueReportsBreakdownQuery,
  useGetRevenueReportsFiltersQuery, useExportRevenueReportMutation, type ExportFormat,
  type ReportType, type RevenueFilters, type RevenueRow,
} from '@/service/api/revenueReportsApi';

const tabs = {
  summary: 'Revenue Summary', recurring: 'Recurring Revenue (MRR/ARR)',
  product: 'Product-wise Revenue', partner: 'Partner-wise Revenue',
  tenant: 'Tenant-wise Revenue', collection: 'Payment & Collection', tax: 'Tax & GST',
};
const palette = ['#2563eb', '#22c55e', '#eab308', '#ec4899', '#8b5cf6', '#7dd3fc'];
const fieldStyle = 'h-9 min-w-0 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs';
const pageSize = 10;

function defaults(): RevenueFilters {
  const end = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date());
  return { start_date: end.slice(0, 8) + '01', end_date: end };
}

function currency(value: number) {
  const amount = Math.abs(value);
  if (amount >= 1e7) return '₹' + (value / 1e7).toFixed(2) + ' Cr';
  if (amount >= 1e5) return '₹' + (value / 1e5).toFixed(2) + ' L';
  return '₹' + value.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

function columns(report: ReportType): [keyof RevenueRow, string][] {
  const group = report === 'partner' ? 'Partner' : report === 'tenant' ? 'Tenant' : 'Product';
  if (report === 'recurring') return [['name', group], ['mrr', 'MRR'], ['arr', 'ARR']];
  if (report === 'tax' || report === 'collection') {
    const fields: [keyof RevenueRow, string][] = [
      ['name', group], ['total', 'Net billed'], ['tax', 'Tax'], ['gross', 'Gross billed'],
    ];
    if (report === 'collection') fields.push(['collected', 'Collected'], ['outstanding', 'Outstanding']);
    return fields;
  }
  return [['name', group], ['tenants', 'Tenants'], ['subscription', 'Subscription'],
    ['addon', 'Add-on'], ['implementation', 'Implementation'], ['other', 'Other'],
    ['total', 'Total revenue'], ['percentage', '% of total']];
}

export function RevenueReportsDashboardScreen() {
  const [filters, setFilters] = useState(defaults);
  const [draft, setDraft] = useState(filters);
  const [activeTab, setActiveTab] = useState<ReportType>('summary');
  const [page, setPage] = useState(1);
  const options = useGetRevenueReportsFiltersQuery({ partner_id: draft.partner_id });
  const choices = options.currentData;
  const dashboard = useGetRevenueReportsDashboardQuery(filters);
  const breakdown = useGetRevenueReportsBreakdownQuery({
    ...filters, report_type: activeTab, page, page_size: pageSize,
  });
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [exportReport, { isLoading: exporting }] = useExportRevenueReportMutation();
  const data = dashboard.currentData;
  const result = breakdown.currentData;
  const total = data?.kpis.total_revenue?.amount;
  const totalLabel = total == null ? '—' : currency(total);
  const typeLabels = new Map(choices?.revenue_types.map(item => [item.id, item.name]));
  const fields = columns(activeTab);
  const pending = (Object.keys(draft) as (keyof RevenueFilters)[]).some(key => draft[key] !== filters[key]);
  const period = filters.start_date + ' – ' + filters.end_date;
  function metric(key: string) {
    const item = data?.kpis[key + '_revenue'];
    const growth = item?.growth_percentage;
    return {
      value: item?.amount == null ? '—' : currency(item.amount),
      delta: growth == null ? '—' : (growth > 0 ? '+' : '') + growth + '% vs prior period',
      deltaClass: growth != null && growth < 0 ? 'bg-red-50 text-red-700' : undefined,
    };
  }
  function slices(items: { name: string | null; revenue: number }[]) {
    return items.filter(item => item.revenue > 0).map(({ name, revenue }, index) => ({
      name: name || 'Unassigned', value: revenue, color: palette[index % palette.length],
      labelText: (name || 'Unassigned') + ' – ' + currency(revenue) +
        (total ? ' (' + (100 * revenue / total).toFixed(1) + '%)' : ''),
    }));
  }
  const trend = (data?.charts.revenue_trend ?? []).map(({ month, revenue }, i, points) => ({
    month, primary: revenue, label: currency(revenue),
    secondary: points.slice(0, i + 1).reduce((sum, point) => sum + point.revenue, 0),
  }));

  async function handleExport(report: ReportType) {
    try {
      await exportReport({ ...filters, report_type: report, format }).unwrap();
    } catch {
      toast.error('Could not download the report. Please retry.');
    }
  }

  return (
    <div className="flex flex-col gap-4 w-full pb-8">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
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
          <select aria-label="Export format" className={fieldStyle} disabled={exporting}
            value={format} onChange={event => setFormat(event.target.value as ExportFormat)}>
            <option value="csv">CSV</option>
            <option value="xlsx">Excel (.xlsx)</option>
            <option value="pdf">PDF</option>
          </select>
          <Button
            type="button"
            disabled={exporting || pending} onClick={() => handleExport(activeTab)}
            className="h-9 px-4 text-xs font-semibold bg-[#6222cc] hover:bg-[#5219b0] text-white gap-1.5 rounded-lg cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? 'Exporting…' : 'Export'}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled title="Scheduling is unavailable"
            className="h-9 px-3.5 text-xs font-medium bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 gap-1.5 cursor-pointer"
          >
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            Schedule Report
          </Button>
        </div>
      </div>

        <form className="flex flex-wrap items-center gap-2.5 rounded-xl border p-3 bg-white dark:bg-slate-900" onSubmit={event => {
          event.preventDefault();
          setFilters(draft);
          setPage(1);
        }}>
          <label className="flex items-center gap-2 text-xs font-medium">
            From
            <input type="date" className={fieldStyle} required min="1900-01-01" max={draft.end_date}
              value={draft.start_date} onChange={e => setDraft({ ...draft, start_date: e.target.value })} />
          </label>
          <label className="flex items-center gap-2 text-xs font-medium">
            To
            <input type="date" className={fieldStyle} required min={draft.start_date}
              value={draft.end_date} onChange={e => setDraft({ ...draft, end_date: e.target.value })} />
          </label>
          {([
            ['product_id', 'Product', choices?.products],
            ['partner_id', 'Partner', choices?.partners],
            ['tenant_id', 'Tenant', choices?.tenants],
            ['revenue_type', 'Revenue type', choices?.revenue_types],
          ] as const).map(([key, label, items]) => (
            <select key={key} aria-label={label} className={cn(fieldStyle, 'flex-1 min-w-32')}
              disabled={!choices} value={draft[key] ?? ''}
              onChange={event => setDraft({
                ...draft, [key]: event.target.value || undefined,
                ...(key === 'partner_id' ? { tenant_id: undefined } : {}),
              })}>
              <option value="">{label}: {choices ? 'All' : options.isError ? 'Unavailable' : 'Loading…'}</option>
              {draft[key] && !items?.some(item => String(item.id) === draft[key]) &&
                <option value={draft[key]}>{label} #{draft[key]}</option>}
              {items?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          ))}
          {options.isError && <div role="alert" className="text-xs">Could not load filters.{' '}
            <Button type="button" variant="outline" onClick={() => options.refetch()}>Retry</Button>
          </div>}
          <Button type="submit" className="bg-[#6222cc] text-white"><Search />Apply</Button>
          <Button type="button" variant="outline" onClick={() => {
            const initial = defaults();
            setDraft(initial);
            setFilters(initial);
            setPage(1);
          }}><RotateCcw />Reset</Button>
        </form>
      {pending && <p className="text-xs" role="status">Showing {period}. Apply your changes before exporting.</p>}

      {dashboard.isError ? (
        <div role="alert">Could not load revenue totals. <Button onClick={() => dashboard.refetch()}>Retry</Button></div>
      ) : !data ? <p role="status">Loading revenue…</p> : <>
      {/* Row 1: 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <KpiTintCard
          bgClass="bg-[#eff6ff] dark:bg-blue-950/25"
          iconBgClass="bg-blue-100 text-blue-600"
          icon={<Coins className="h-4 w-4" />}
          {...metric('total')}
          label="Total Revenue"
        />
        <KpiTintCard
          bgClass="bg-[#ecfdf5] dark:bg-emerald-950/25"
          iconBgClass="bg-emerald-100 text-emerald-600"
          icon={<CalendarCheck className="h-4 w-4" />}
          {...metric('subscription')}
          label="Subscription Revenue"
        />
        <KpiTintCard
          bgClass="bg-[#fffbeb] dark:bg-amber-950/25"
          iconBgClass="bg-amber-100 text-amber-600"
          icon={<Puzzle className="h-4 w-4" />}
          {...metric('addon')}
          label="Add-on / Extension Revenue"
        />
        <KpiTintCard
          bgClass="bg-[#f5f2ff] dark:bg-purple-950/25"
          iconBgClass="bg-purple-100 text-[#6222cc]"
          icon={<Handshake className="h-4 w-4" />}
          {...metric('implementation')}
          label="Implementation Revenue"
        />
        <KpiTintCard
          bgClass="bg-[#f0f9ff] dark:bg-sky-950/25"
          iconBgClass="bg-sky-100 text-sky-600"
          icon={<Users className="h-4 w-4" />}
          {...metric('partner')}
          label="Partner-sourced Revenue"
        />
      </div>

      {/* Row 2: 3 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <BarLineTrendCard
          title="Revenue Trend"
          icon={<TrendingUp className="h-4 w-4 text-[#6222cc]" />}
          primaryLabel="Total Revenue"
          secondaryLabel="Cumulative"
          data={trend}
          yTickFormatter={currency}
        />
        <DonutBreakdownCard
          title="Revenue by Product"
          icon={<Layers className="h-4 w-4 text-[#6222cc]" />}
          centerValue={totalLabel}
          centerSubtitle="Total"
          slices={slices(data?.charts.revenue_by_product ?? [])}
        />
        <DonutBreakdownCard
          title="Revenue by Type"
          icon={<BarChart3 className="h-4 w-4 text-[#6222cc]" />}
          centerValue={totalLabel}
          centerSubtitle="Total"
          slices={slices((data?.charts.revenue_by_type ?? []).map(item => ({ name: typeLabels.get(item.type) ?? item.type, revenue: item.revenue })))}
        />
      </div>

      </>}
      {/* Report tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-2 text-xs">
          {(Object.keys(tabs) as ReportType[]).map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => { setActiveTab(tab); setPage(1); }}
                className={cn(
                  'pb-2 -mb-2.5 transition-colors cursor-pointer whitespace-nowrap',
                  isActive
                    ? 'text-[#6222cc] font-bold border-b-2 border-[#6222cc]'
                    : 'text-slate-600 dark:text-slate-400 font-medium hover:text-slate-900'
                )}
              >
                {tabs[tab]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 4: Revenue Breakdown Table + Quick Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <BarChart3 className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {tabs[activeTab]} · {period}
            </h3>
          </div>

          {breakdown.isError ? (
            <div className="p-4 text-sm" role="alert">Could not load the report. <Button onClick={() => breakdown.refetch()}>Retry</Button></div>
          ) : !result ? <p className="p-4 text-sm" role="status">Loading report…</p> : <>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right whitespace-nowrap">
                <thead className="bg-slate-50 dark:bg-slate-800">
                  <tr>{fields.map(([key, label]) => <th key={key} className="p-3 first:text-left">{label}</th>)}</tr>
                </thead>
                <tbody>
                  {result.results.map(row => (
                    <tr key={row.id ?? 'unassigned'} className="border-t">
                      {fields.map(([key]) => {
                        const value = row[key];
                        return <td className="p-3 first:text-left first:font-medium" key={key}>
                          {typeof value !== 'number' ? value || '—' : key === 'percentage' ? value + '%'
                            : key === 'tenants' ? value : '₹' + value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                        </td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!result.count && <p className="text-sm text-center p-6">No results for these filters.</p>}
            {result.count > pageSize && <div className="flex justify-end items-center gap-3 p-3 text-xs">
              <Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
              Page {page} of {Math.ceil(result.count / pageSize)}
              <Button variant="outline" disabled={page * pageSize >= result.count} onClick={() => setPage(page + 1)}>Next</Button>
            </div>}
          </>}
        </div>

        <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs space-y-2.5">
          <div className="flex items-center gap-2 pb-1">
            <FileSpreadsheet className="h-4 w-4 text-[#6222cc]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Quick Reports ({format.toUpperCase()})</h3>
          </div>
          {(Object.keys(tabs) as ReportType[]).map((report) => (
            <button
              key={report}
              type="button"
              disabled={exporting || pending}
              onClick={() => handleExport(report)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#6222cc]/50 hover:bg-purple-50/40 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer transition-colors text-left"
            >
              <Download className="h-3.5 w-3.5 text-[#6222cc] shrink-0" />
              <span>{tabs[report]}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
