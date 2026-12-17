'use client';

import React, { useState } from 'react';
import { Download, RefreshCw, type LucideIcon } from 'lucide-react';
import {
  useUsageReportFiltersQuery, useUsageReportQuery, useExportUsageReportMutation,
  type Dashboard, type Period, type Format, type ReportSlug, type Selection,
} from '@/service/api/usageReportsApi';

const rangeLabels: Record<Period, string> = {
  last_30_days: 'Last 30 days', last_90_days: 'Last 90 days',
  last_12_months: 'Last 12 months', ytd: 'Year to date', custom: 'Custom dates',
};
const input = 'h-9 max-w-full rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-800 shadow-sm focus:border-violet-500';
type Props = {
  report: ReportSlug;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  children: (data: Dashboard) => React.ReactNode;
};

export function ReportPage({ report, title, subtitle, icon: Icon, children }: Props) {
  const options = useUsageReportFiltersQuery(report, { refetchOnMountOrArgChange: true });
  const choices = options.currentData;
  const [period, setPeriod] = useState<Period>('last_12_months');
  const [dates, setDates] = useState({ from_date: '', to_date: '' });
  const [product, setProduct] = useState('');
  const [partner, setPartner] = useState('');
  const [customer, setCustomer] = useState('');
  const byCustomer = ['subscription-revenue', 'customer-growth-retention', 'addon-sales'].includes(report);
  const byPartner = report === 'partner-performance';
  const [plan, setPlan] = useState('');
  const [format, setFormat] = useState<Format>('csv');
  const [download, exporting] = useExportUsageReportMutation();
  const custom = period === 'custom';
  const invalid = custom && (!dates.from_date || !dates.to_date || dates.from_date < '1900-01-01' ||
    dates.to_date > '9998-12-31' || dates.from_date > dates.to_date ||
    Date.parse(dates.to_date) - Date.parse(dates.from_date) > 3660 * 86400000);
  const filters: Selection = {
    date_range: period,
    ...(custom && dates),
    ...(product && { product_id: product }),
    ...(byPartner && partner && { partner_id: partner }),
    ...(byCustomer && customer && { customer_id: customer }),
    ...(plan && { plan_id: plan }),
  };
  const query = useUsageReportQuery({ report, filters }, { skip: invalid, refetchOnMountOrArgChange: true });
  const data = query.currentData;
  const applied = data?.filters_applied;
  const busy = query.isFetching || options.isFetching;
  const preset = choices?.date_ranges.find(r => r.value === period);
  const shownDates = custom ? dates : {
    from_date: applied?.from_date ?? preset?.from_date ?? '',
    to_date: applied?.to_date ?? preset?.to_date ?? '',
  };
  const fileFormat = choices?.formats.includes(format) ? format : choices?.formats[0];
  const plans = choices?.plans?.filter(p => !product || p.Product == null || String(p.Product) === product);

  function resetFilters() {
    setPeriod('last_12_months');
    setDates({ from_date: '', to_date: '' });
    setProduct('');
    setPartner('');
    setCustomer('');
    setPlan('');
    exporting.reset();
  }

  function refresh() {
    void options.refetch();
    if (!invalid && !query.isUninitialized) void query.refetch();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-100 p-3 text-violet-700"><Icon size={20} /></div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              <span className="text-slate-600">Reports &amp; Analytics</span> <span className="text-slate-400">›</span> {title}
            </h1>
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Refresh report" className={input} disabled={busy} onClick={refresh}>
            <RefreshCw size={16} className={busy ? 'animate-spin' : ''} />
          </button>
          <select aria-label="Export format" className={input} value={fileFormat ?? ''} disabled={!choices || exporting.isLoading}
            onChange={e => { exporting.reset(); setFormat(e.target.value as Format); }}>
            {choices?.formats.map(f => <option key={f} value={f}>{f === 'xlsx' ? 'Excel (.xlsx)' : f.toUpperCase()}</option>)}
          </select>
          <button type="button" disabled={!data || invalid || busy || query.isError || !fileFormat || exporting.isLoading}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
            onClick={() => fileFormat && void download({ report, filters, format: fileFormat })}>
            <Download size={16} />{exporting.isLoading ? 'Exporting…' : 'Export'}
          </button>
        </div>
      </div>
      {choices && <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
        <select aria-label="Date range" className={input} value={period} onChange={e => {
          if (!custom && e.target.value === 'custom') {
            setDates({ from_date: applied?.from_date ?? preset?.from_date ?? '', to_date: applied?.to_date ?? preset?.to_date ?? '' });
          }
          setPeriod(e.target.value as Period);
        }}>
          {choices.date_ranges.map(r => <option key={r.value} value={r.value}>{rangeLabels[r.value]}</option>)}
        </select>
        {(['from_date', 'to_date'] as const).map(key =>
          <label key={key} className="flex items-center gap-2 text-xs text-slate-600">
            {key === 'from_date' ? 'From' : 'To'}
            <input type="date" className={input} value={shownDates[key]} min="1900-01-01" max="9998-12-31"
              onChange={e => {
                setDates({ ...shownDates, [key]: e.target.value });
                setPeriod('custom');
              }} />
          </label>)}
        {choices.products && <select aria-label="Product" className={input} value={product}
          onChange={e => { setProduct(e.target.value); setPlan(''); }}>
          <option value="">All products</option>
          {choices.products.map(p => <option key={p.id} value={p.id}>{p.name || '#' + p.id}</option>)}
        </select>}
        {plans && <select aria-label="Plan" className={input} value={plan} onChange={e => setPlan(e.target.value)}>
          <option value="">All plans</option>
          {plans.map(p => <option key={p.id} value={p.id}>{p.Plan_Name || '#' + p.id}</option>)}
        </select>}
        {byCustomer ? <select aria-label="Customer" className={input} value={customer}
          disabled={!choices.customers} onChange={e => setCustomer(e.target.value)}>
          <option value="">{choices.customers ? 'All customers' : 'Customer filter unavailable'}</option>
          {choices.customers?.map(c => <option key={c.id} value={c.id}>{c.name || '#' + c.id}</option>)}
        </select> : byPartner && <select aria-label="Partner" className={input} value={partner} onChange={e => setPartner(e.target.value)}>
          <option value="">All partners</option>
          {choices.partners.map(p => <option key={p.id} value={p.id}>{p.name || '#' + p.id}</option>)}
        </select>}
        <button type="button" className="ml-auto text-sm font-medium text-violet-700 hover:underline"
          onClick={resetFilters}>Reset filters</button>
      </div>}
      {!invalid && applied && !query.isError && (
        <p role="status" className="text-xs text-slate-600">
          {query.isFetching ? 'Updating report…' : `Showing ${applied.from_date} to ${applied.to_date} (inclusive).`}
          {!query.isFetching && report !== 'addon-sales' && ' New records are counted within the period. Active counts use the end date.'}
        </p>
      )}
      {exporting.isError && <p role="alert" className="text-sm text-red-700">Export failed. Try again or choose another format.</p>}
      {options.isError && <p role="alert">Could not load filters. <button className="underline" onClick={() => options.refetch()}>Retry filters</button></p>}
      {invalid ? <p role="alert">Choose a From date on or before To. The maximum period is 3,661 days.</p>
        : query.isError ? <p role="alert">Could not load this report. <button className="underline" onClick={() => query.refetch()}>Retry report</button></p>
        : !data && busy ? <p role="status">Loading report…</p>
        : !data?.kpis || !Object.keys(data.kpis).length ? <p>No data for these filters.</p>
        : children(data)}
    </div>
  );
}
