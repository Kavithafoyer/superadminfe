'use client';

import { useState } from 'react';
import { Activity, Building2, CalendarDays, CreditCard, Handshake, IndianRupee, Percent, TrendingUp, Users } from 'lucide-react';
import { CartesianGrid, LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import type { Dashboard, Row, Trend } from '@/service/api/usageReportsApi';
import { DonutChartWithLegend, KpiTile, ReportCard, TONE_CLASSES, type KpiTone } from './ReportsShell';
import { ActionTooltip } from '@/components/growth/ActionTooltip';

type Unit = 'inr' | 'pct' | 'days';
type Field = [key: string, label: string, unit?: Unit];
const tones: KpiTone[] = ['violet', 'emerald', 'sky', 'amber', 'rose'];
const colors = ['#6d28d9', '#0891b2', '#059669', '#d97706', '#db2777', '#475569'];
const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const short = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });
const empty = <p className="py-8 text-center text-sm text-slate-500">No data for these filters.</p>;

export function display(value: unknown, unit?: Unit): string {
  const zero = (unit === 'inr' ? '₹' : '') + '0' + (unit === 'pct' ? '%' : unit === 'days' ? ' days' : '');
  if (value == null || value === '' || typeof value === 'object') return zero;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (!unit && typeof value === 'string') return value;
  const n = Number(value);
  if (!Number.isFinite(n)) return zero;
  return (unit === 'inr' ? '₹' : '') + number.format(n) + (unit === 'pct' ? '%' : unit === 'days' ? ' days' : '');
}

function metricValue(value: unknown, key: string, unit?: Unit) {
  if (typeof value !== 'number' &&
    (typeof value !== 'string' || !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim()))) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  if (unit === 'pct' && (n < 0 || n > 100)) return null;
  if (unit !== 'inr' && key !== 'net_customer_growth' && n < 0) return null;
  if (!unit && key !== 'avg_addons_per_customer' && !Number.isInteger(n)) return null;
  return n;
}

const overviewIcons: Record<string, typeof Activity> = {
  total_tenants: Building2, active_tenants: Activity, paying_tenants: CreditCard,
  mrr: TrendingUp, arr: CalendarDays, total_partners: Handshake, active_partners: Handshake,
};

export function Metrics({ data, fields, overview, secondary, fiveColumns, sixColumns }: {
  data: Dashboard; fields: Field[]; overview?: boolean; secondary?: Record<string, Field>; fiveColumns?: boolean; sixColumns?: boolean;
}) {
  const cards = fields.map(([key, label, unit]) => {
    const value = metricValue(data.kpis[key], key, unit);
    const extra = secondary?.[key];
    const other = extra ? metricValue(data.kpis[extra[0]], extra[0], extra[2]) : null;
    if (value === null && extra && other != null) {
      return { key: extra[0], label: extra[1], unit: extra[2], value: other as number | null, detail: undefined };
    }
    const detail = extra ? { label: extra[1], value: display(other, extra[2]) } : undefined;
    return { key, label, unit, value, detail };
  });
  if (!cards.length) return null;
  if (overview) return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    {cards.map(({ key, label, unit, value, detail }, i) => {
      const tone = TONE_CLASSES[tones[i % tones.length]];
      const Icon = overviewIcons[key] ?? Activity;
      const stats = [{ label, value: display(value, unit) }];
      if (detail) stats.push(detail);
      return <ActionTooltip key={key} label={stats.map(s => `${s.label}: ${s.value}`).join(' · ')}>
        <div tabIndex={0} className={`flex min-w-0 items-center gap-3 rounded-2xl border bg-gradient-to-br p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md outline-none ${tone.card}`}>
          <div className="flex min-w-0 flex-1 divide-x divide-slate-200">
            {stats.map(stat => <div key={stat.label} className="min-w-0 flex-1 px-3 first:pl-0 last:pr-0">
              <p className="text-xs font-medium leading-5 text-slate-600">{stat.label}</p>
              <p className="mt-1 break-words text-2xl font-semibold tracking-tight text-slate-950 tabular-nums">{stat.value}</p>
            </div>)}
          </div>
          <span aria-hidden="true" className={`rounded-xl p-2.5 ${tone.icon}`}>
            <Icon size={19} strokeWidth={1.8} />
          </span>
        </div>
      </ActionTooltip>;
    })}
  </div>;
  return <div className={sixColumns ? 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6'
    : fiveColumns ? 'grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5'
    : 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-3'}>
    {cards.map(({ key, label, unit, value }, i) => {
      const Icon = unit === 'inr' ? IndianRupee : unit === 'pct' ? Percent :
        /customers|tenants|partners/.test(key) ? Users : Activity;
      return <KpiTile key={key} label={label} value={display(value, unit)} compact={sixColumns}
        tone={tones[i % tones.length]} icon={<Icon size={19} />} />;
    })}
  </div>;
}

export function Table({ title, rows = [], columns }: { title: string; rows?: Row[]; columns: Field[] }) {
  return <ReportCard title={title} className="min-w-0">
    {!rows.length ? empty : <div className="max-h-96 overflow-auto rounded-lg">
      <table className="w-full whitespace-nowrap text-left text-xs tabular-nums">
        <thead className="sticky top-0 bg-slate-50 text-slate-600">
          <tr>{columns.map(([key, label]) => <th className="px-3 py-3" key={key}>{label}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, i) => <tr className="hover:bg-violet-50" key={i}>
            {columns.map(([key,,unit]) => <td className="px-3 py-3 first:font-semibold" key={key}>
              {display(row[key], unit)}
            </td>)}
          </tr>)}
        </tbody>
      </table>
    </div>}
  </ReportCard>;
}

export function Donut({ title, rows = [], label = 'name', metric = 'count', unit, emptyMessage }: {
  emptyMessage?: string;
  title: string; rows?: Row[]; label?: string; metric?: string; unit?: Unit;
}) {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const key = String(row[label] || 'Unassigned');
    const value = Number(row[metric]);
    if (value > 0) totals.set(key, (totals.get(key) ?? 0) + value);
  }
  const all = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  const total = all.reduce((sum, [, n]) => sum + n, 0);
  const shown = all.slice(0, 6);
  if (all.length > 6) shown.push(['Remaining (' + (all.length - 6) + ')', all.slice(6).reduce((n, [, v]) => n + v, 0)]);
  return <ReportCard title={title} className="min-w-0">
    {!total ? (emptyMessage ? <p className="py-8 text-center text-sm text-slate-500">{emptyMessage}</p> : empty) : <DonutChartWithLegend
      centerPrimary={(unit === 'inr' ? '₹' : '') + short.format(total)} centerSecondary="Total"
      segments={shown.map(([name, value], i) => ({
        label: name, value, displayValue: display(value, unit),
        percentLabel: number.format(100 * value / total) + '%', color: colors[i % colors.length],
      }))} />}
  </ReportCard>;
}

export function Chart({ title, rows = [], fields, toggle = false }: {
  title: string; rows?: Trend[]; fields: Field[]; toggle?: boolean;
}) {
  const [chosen, setChosen] = useState('');
  const selected = fields.find(([key]) => key === chosen) ?? fields[0];
  const series = toggle && selected ? [selected] : fields;
  const usable = series.length > 0 && rows.some(row => series.some(([key]) => row[key] != null));
  return <ReportCard className="min-w-0" title={title} rightSlot={toggle && selected &&
    <select aria-label={title + ' metric'} className="rounded-md border px-2 py-1 text-xs"
      value={selected[0]} onChange={e => setChosen(e.target.value)}>
      {fields.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
    </select>}>
    {!usable ? empty : <div className="h-64 text-xs">
      <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 480, height: 256 }}>
        <LineChart data={rows} margin={{ right: 15, top: 10 }}>
          <CartesianGrid vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="month" tickLine={false} axisLine={false} minTickGap={20} />
          <YAxis tickLine={false} axisLine={false} tickFormatter={v => short.format(v)} />
          <Tooltip formatter={(v, name) => [display(v, series.find(([,label]) => label === name)?.[2]), name]} />
          <Legend />
          {series.map(([key, label], i) => <Line key={key} name={label} dataKey={key}
            type="linear" strokeWidth={2.5} stroke={colors[i % colors.length]}
            dot={rows.length <= 12} isAnimationActive={false} />)}
        </LineChart>
      </ResponsiveContainer>
    </div>}
  </ReportCard>;
}

export const pair = 'grid min-w-0 gap-4 xl:grid-cols-2';
export const revenueFields: Field[] = [['mrr', 'MRR', 'inr'], ['arr', 'ARR', 'inr']];
export const subscriptionFields: Field[] = [
  ['active_subscriptions', 'Active subscriptions'], ...revenueFields,
  ['due_for_renewal', 'Due for renewal'], ['renewal_rate', 'Renewal rate', 'pct'],
];
export const productFields: Field[] = [
  ['name', 'Product'], ['total_tenants', 'Tenants'], ['active_tenants', 'Active tenants'], ['new_tenants', 'New tenants'],
  ...subscriptionFields,
];
