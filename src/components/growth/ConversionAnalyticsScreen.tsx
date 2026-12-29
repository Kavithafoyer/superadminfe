'use client';

import { useState } from 'react';
import {
  BarChart3, CheckCircle2, Download, Handshake, IndianRupee, Layers, Lightbulb, Monitor, Target, Users,
} from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { ActionTooltip } from './ActionTooltip';
import { useGetLeadProductDropdownQuery, useGetLeadsLookupsQuery } from '@/service/api/leadsApi';
import {
  conversionDimensions, useConversionBreakdownQuery, useConversionComparisonQuery, useConversionExportMutation,
  useConversionOverviewQuery, useConversionTrendQuery, type ConversionDimension, type ConversionFilters, type ConversionRow, type MetricKey,
} from '@/service/api/conversionAnalyticsApi';

const CARD_STYLES = {
  leads: { icon: Users, tone: 'from-blue-50 to-blue-100/70 border-blue-100/80 text-blue-700' },
  demos: { icon: Monitor, tone: 'from-emerald-50 to-emerald-100/70 border-emerald-100/80 text-emerald-700' },
  proposals: { icon: Handshake, tone: 'from-amber-50 to-amber-100/70 border-amber-100/80 text-amber-700' },
  converted_customers: { icon: Layers, tone: 'from-violet-50 to-violet-100/70 border-purple-100/80 text-violet-700' },
  overall_conversion_rate: { icon: Target, tone: 'from-rose-50 to-rose-100/70 border-rose-100/80 text-rose-700' },
  converted_deal_value: { icon: IndianRupee, tone: 'from-indigo-50 to-indigo-100/70 border-indigo-100/80 text-indigo-700' },
};
const DIMENSION_LABELS: Record<ConversionDimension, string> = {
  product: 'Product', channel: 'Channel', campaign: 'Campaign', region: 'Region', partner: 'Partner',
};
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const numbers = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fullDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const sectionClass = 'min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs';

function formatMetric(key: MetricKey, value: number, delta = false) {
  if (key === 'converted_deal_value') return currency.format(value);
  if (key === 'overall_conversion_rate') return `${numbers.format(value)}${delta ? ' pp' : '%'}`;
  return numbers.format(value);
}

function formatDelta(key: MetricKey, delta: number) {
  return `${delta > 0 ? '+' : ''}${formatMetric(key, delta, true)}`;
}

function RateBreakdown({ rows, empty }: { rows: ConversionRow[]; empty: string }) {
  return rows.length ? (
    <ul className="space-y-2 pt-2">
      {rows.map((row) => (
        <ActionTooltip key={row.name} label={`${row.name}: ${numbers.format(row.conversion_rate)}% conversion (${numbers.format(row.customers)} / ${numbers.format(row.leads)} leads)`}>
          <li tabIndex={0} className="grid grid-cols-[minmax(0,1fr)_3rem] items-center gap-x-2 text-xs rounded-md hover:bg-slate-50 px-1 py-0.5">
            <span className="truncate font-medium text-slate-700">{row.name}</span>
            <span className="text-right font-semibold text-slate-900">{numbers.format(row.conversion_rate)}%</span>
            <div className="col-span-2 mt-1 h-1.5 rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-violet-500" style={{ width: `${Math.min(100, row.conversion_rate)}%` }} />
            </div>
          </li>
        </ActionTooltip>
      ))}
    </ul>
  ) : <p className="pt-2 text-xs text-slate-500">{empty}</p>;
}

export function ConversionAnalyticsScreen() {
  const [selectedDimension, setDimension] = useState<ConversionDimension>();
  const [selectedPeriod, setPeriod] = useState<string>();
  const [appliedRange, setAppliedRange] = useState<ConversionFilters>();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [product, setProduct] = useState('');
  const lookups = useGetLeadsLookupsQuery().data;
  const growthLookups = lookups?.growth;
  const defaultDimension = conversionDimensions.find((value) => value === lookups?.defaults?.conversion_dimensions);
  const defaultPeriod = lookups?.defaults?.conversion_periods ?? '90';
  const dimension = selectedDimension ?? defaultDimension ?? 'product';
  const period = selectedPeriod ?? defaultPeriod;
  const configuredDimensions = conversionDimensions.filter((value) => growthLookups?.conversion_dimensions?.includes(value));
  const dimensions = configuredDimensions.length ? [...new Set([dimension, ...configuredDimensions])] : conversionDimensions;
  const configuredPeriods = growthLookups?.conversion_periods ?? ['30', '90', '180'];
  const periods = [...new Set([...(period === 'custom' ? [] : [period]), ...configuredPeriods])].sort((a, b) => Number(a) - Number(b));
  const products = useGetLeadProductDropdownQuery();
  const filters = { ...(appliedRange ?? { days: Number(defaultPeriod) }), Product_Id: product ? Number(product) : undefined };
  const breakdownFilters = { ...filters, by: dimension };
  const overview = useConversionOverviewQuery(filters);
  const breakdown = useConversionBreakdownQuery(breakdownFilters);
  const trend = useConversionTrendQuery(filters);
  const comparison = useConversionComparisonQuery(filters);
  const [exportAnalytics, exporting] = useConversionExportMutation();
  const data = overview.currentData;
  const comparisonData = comparison.currentData;
  const rows = breakdown.currentData?.results ?? [];
  const invalidDateRange = Boolean(fromDate && toDate && fromDate > toDate);

  function changePeriod(value: string) {
    setPeriod(value);
    if (value !== 'custom') {
      setAppliedRange({ days: Number(value) });
    } else if (data) {
      setFromDate(data.date_range.fromdate);
      setToDate(data.date_range.todate);
    }
  }

  async function handleExport() {
    try {
      const csv = await exportAnalytics(breakdownFilters).unwrap();
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `conversion_analytics_${dimension}.csv`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      const payload = error && typeof error === 'object' && 'data' in error ? error.data : undefined;
      toast.error(payload && typeof payload === 'object' && 'Error' in payload
        ? String(payload.Error) : 'Could not export conversion analytics');
    }
  }

  const chartData = trend.currentData?.series.map((point) => ({
    ...point,
    label: trend.currentData?.granularity === 'day' ? shortDate.format(new Date(point.date)) :
      trend.currentData?.granularity === 'year' ? String(point.year) : `${point.month} ${point.year}`,
  })) ?? [];

  return (
    <div className="min-h-screen space-y-4 bg-[#f8f9fc] p-4 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-[#6222cc]">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 md:text-xl">Conversion Analytics</h1>
            <p className="text-xs text-slate-500">Compare lead, demo, proposal, and first customer win activity.</p>
          </div>
        </div>
        <Button type="button" size="sm" onClick={handleExport} disabled={exporting.isLoading} className="gap-1.5 bg-[#6222cc] text-white hover:bg-[#521cb0]">
          <Download className="h-3.5 w-3.5" /> {exporting.isLoading ? 'Exporting…' : 'Export CSV'}
        </Button>
      </header>

      <form className={cn(sectionClass, 'flex flex-wrap items-center gap-3 text-xs')} onSubmit={(event) => {
        event.preventDefault();
        if (period === 'custom' && fromDate && toDate && !invalidDateRange) {
          setAppliedRange({ fromdate: fromDate, todate: toDate });
        }
      }}>
        <label className="flex items-center gap-2">
          Period
          <select value={period} onChange={(event) => changePeriod(event.target.value)} className="h-9 rounded-md border bg-white px-2">
            {periods.map((value) => <option key={value} value={value}>Last {value} days</option>)}
            <option value="custom">Custom range</option>
          </select>
        </label>
        {period === 'custom' && <>
          <label className="flex items-center gap-2">From <Input type="date" className="h-9 w-auto text-xs" required value={fromDate} max={toDate || undefined} onChange={(event) => setFromDate(event.target.value)} /></label>
          <label className="flex items-center gap-2">To <Input type="date" className="h-9 w-auto text-xs" required value={toDate} min={fromDate || undefined} onChange={(event) => setToDate(event.target.value)} /></label>
          <Button type="submit" size="sm" variant="outline" disabled={!fromDate || !toDate || invalidDateRange}>Apply dates</Button>
          {invalidDateRange && <span role="alert" className="text-red-700">End date must be on or after the start date.</span>}
        </>}
        <label className="flex items-center gap-2">
          Product
          <select value={product} onChange={(event) => setProduct(event.target.value)} className="h-9 rounded-md border bg-white px-2">
            <option value="">All products</option>
            {(products.data ?? []).map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        {products.isError && <span role="alert" className="text-red-700">Could not load products.</span>}
        {data && <p className="text-slate-500">
          {fullDate.format(new Date(data.date_range.fromdate))} – {fullDate.format(new Date(data.date_range.todate))}
        </p>}
      </form>

      {overview.isFetching && !data && <p role="status" className="text-xs text-slate-500">Loading conversion overview…</p>}
      {overview.isError && <p role="alert" className="text-xs text-red-700">Could not load the conversion overview.</p>}
      {comparison.isError && <p role="alert" className="text-xs text-red-700">Could not load the previous-period comparison.</p>}
      {comparisonData && <p className="text-xs text-slate-500">
        Compared with {fullDate.format(new Date(comparisonData.previous_date_range.fromdate))} – {fullDate.format(new Date(comparisonData.previous_date_range.todate))}
      </p>}

      {data && <>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {data.cards.map((card) => {
            const style = CARD_STYLES[card.key as keyof typeof CARD_STYLES];
            const Icon = style?.icon ?? BarChart3;
            const delta = comparisonData?.metrics[card.key]?.delta;
            return (
              <ActionTooltip key={card.key} label={`${card.label}: ${formatMetric(card.key, card.value)}`}>
                <div tabIndex={0} className={cn('h-full rounded-[20px] border bg-gradient-to-br p-4 flex flex-col justify-between gap-2 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)] transition-all hover:-translate-y-0.5 hover:shadow-md min-w-0', style?.tone)}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-700 leading-snug">{card.label}</span>
                    <div className="h-8 w-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 shadow-2xs">
                      <Icon className="h-4 w-4 shrink-0" />
                    </div>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight tabular-nums tracking-tight break-words">{formatMetric(card.key, card.value)}</div>
                    {delta !== undefined && <div className={cn('mt-1 text-[11px] font-semibold', delta < 0 ? 'text-red-700' : delta > 0 ? 'text-emerald-700' : 'text-slate-600')}>{formatDelta(card.key, delta)} vs previous</div>}
                  </div>
                </div>
              </ActionTooltip>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <section className={sectionClass}>
            <h2 className="text-sm font-bold text-slate-900">Lead to Customer Funnel</h2>
            <p className="pt-1 text-[11px] text-slate-500">Stage totals for the selected period. Customers count at their first linked win in scope.</p>
            <ul className="space-y-2 pt-2">
              {data.funnel.map((stage) => (
                <ActionTooltip key={stage.key} label={`${stage.label}: ${numbers.format(stage.count)} (${numbers.format(stage.percentage)}%)`}>
                  <li tabIndex={0} className="text-xs text-slate-700 rounded-md hover:bg-slate-50 px-1 py-0.5">
                    <div className="flex justify-between gap-2"><span>{stage.label}</span><span className="font-semibold">{numbers.format(stage.count)} ({numbers.format(stage.percentage)}%)</span></div>
                    <div className="mt-1 h-2 rounded bg-slate-100"><div className="h-full rounded bg-violet-500" style={{ width: `${Math.min(100, stage.percentage)}%` }} /></div>
                  </li>
                </ActionTooltip>
              ))}
            </ul>
          </section>

          <section className={sectionClass}>
            <h2 className="text-sm font-bold text-slate-900">Conversion Rate Trend</h2>
            {trend.isError ? <p role="alert" className="pt-2 text-xs text-red-700">Could not load the conversion trend.</p> :
              trend.isFetching && !trend.currentData ? <p role="status" className="pt-2 text-xs text-slate-500">Loading trend…</p> :
              chartData.some((point) => point.leads || point.customers) ? (
                <div className="mt-2 h-44 min-w-0" aria-label="Conversion percentage over the selected period">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} accessibilityLayer margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 10 }} minTickGap={18} />
                      <YAxis tick={{ fontSize: 10 }} tickFormatter={(value) => `${value}%`} />
                      <Tooltip formatter={(value) => [`${value}%`, 'Conversion rate']} />
                      <Line type="linear" dataKey="conversion_rate" stroke="#6222cc" strokeWidth={2} dot={chartData.length <= 12} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : <p className="pt-2 text-xs text-slate-500">No conversion activity in this period.</p>}
          </section>

          <section className={sectionClass}>
            <h2 className="text-sm font-bold text-slate-900">Conversion by Product</h2>
            <RateBreakdown rows={data.conversion_by_product.slice(0, 5)} empty="No product activity in this period." />
          </section>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <section className={cn(sectionClass, 'lg:col-span-5')}>
            <h2 className="text-sm font-bold text-slate-900">Period Activity Ratios</h2>
            <dl className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">
              {([
                ['Lead to Qualified', data.key_conversion_metrics.lead_to_qualified],
                ['Qualified to Demo', data.key_conversion_metrics.qualified_to_demo],
                ['Demo to Proposal', data.key_conversion_metrics.demo_to_proposal],
                ['Proposal to Customer', data.key_conversion_metrics.proposal_to_customer],
              ] as const).map(([label, percent]) => (
                <ActionTooltip key={label} label={`${label}: ${numbers.format(percent)}%`}>
                  <div tabIndex={0} className="rounded-xl border border-slate-100 bg-slate-50 p-2 text-center hover:border-purple-200">
                    <dt className="text-[11px] text-slate-600">{label}</dt>
                    <dd className="text-base font-bold">{numbers.format(percent)}%</dd>
                  </div>
                </ActionTooltip>
              ))}
            </dl>
          </section>
          <section className={cn(sectionClass, 'lg:col-span-3')}>
            <h2 className="text-sm font-bold text-slate-900">Conversion by Channel</h2>
            <RateBreakdown rows={data.conversion_by_channel.breakdown.slice(0, 5)} empty="No channel activity in this period." />
          </section>
          <section className={cn(sectionClass, 'border-amber-100 bg-amber-50/70 lg:col-span-4')}>
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900"><Lightbulb className="h-4 w-4 text-amber-600" /> Insights</h2>
            <ul className="space-y-1.5 pt-2 text-xs text-slate-700">
              {data.insights.map((insight) => (
                <li key={insight} className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /> {insight}</li>
              ))}
            </ul>
          </section>
        </div>
      </>}

      <section className={cn(sectionClass, 'space-y-3')}>
        <div aria-label="Breakdown dimension" className="flex items-center gap-4 border-b border-slate-100 text-xs font-semibold overflow-x-auto max-w-full whitespace-nowrap">
          {dimensions.map((value) => (
            <button key={value} type="button" aria-pressed={value === dimension} onClick={() => setDimension(value)}
              className={cn('cursor-pointer border-b-2 pb-2.5 shrink-0', value === dimension ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500')}>
              By {DIMENSION_LABELS[value]}
            </button>
          ))}
        </div>

        {dimension === 'region' && <p className="text-xs text-slate-500">
          Grouped by city. Deals use the city from a linked lead or customer account. Records without a usable city appear under Unattributed.
        </p>}

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b text-slate-600">
                <th scope="col" className="px-2 py-2.5 text-left">#</th>
                <th scope="col" className="px-2 py-2.5 text-left">{DIMENSION_LABELS[dimension]}</th>
                {['Leads / Enquiries', 'Qualified', 'Demos', 'Proposals', 'Customers', 'Conversion Rate', 'Deal Value', 'Trend vs Previous Period'].map((label) => (
                  <th key={label} scope="col" className="px-2 py-2.5 text-right">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(breakdown.isError || (breakdown.isFetching && !breakdown.currentData) || !rows.length) && (
                <tr><td colSpan={10} role="status" className="p-4 text-center text-slate-500">
                  {breakdown.isError ? 'Could not load the breakdown.' : breakdown.isFetching ? 'Loading breakdown…' : 'No results for this period.'}
                </td></tr>
              )}
              {rows.map((row) => (
                <tr key={row.name} className="text-right hover:bg-slate-50/70">
                  <td className="px-2 py-3 text-left text-slate-500">{row.rank}</td>
                  <th scope="row" className="px-2 py-3 text-left font-semibold text-slate-900">{row.name}</th>
                  {[row.leads, row.qualified, row.demos, row.proposals, row.customers].map((value, index) => (
                    <td key={index} className="px-2 py-3 text-slate-700">{numbers.format(value)}</td>
                  ))}
                  <td className="px-2 py-3 font-semibold">{numbers.format(row.conversion_rate)}%</td>
                  <td className="whitespace-nowrap px-2 py-3 font-semibold">{currency.format(row.deal_value)}</td>
                  <td className={cn('whitespace-nowrap px-2 py-3 font-semibold', row.trend_pp > 0 && 'text-emerald-700', row.trend_pp < 0 && 'text-red-700')}>
                    {formatDelta('overall_conversion_rate', row.trend_pp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
