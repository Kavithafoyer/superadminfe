'use client';

import { useState } from 'react';
import { Activity, IndianRupee, Percent, Users } from 'lucide-react';
import { CartesianGrid, LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import type { Dashboard, Row, Trend } from '@/service/api/usageReportsApi';
import { DonutChartWithLegend, KpiTile, ReportCard, type KpiTone } from './ReportsShell';

type Unit = 'inr' | 'pct' | 'days';
type Field = [key: string, label: string, unit?: Unit];
const tones: KpiTone[] = ['violet', 'emerald', 'sky', 'amber', 'rose'];
const colors = ['#6d28d9', '#0891b2', '#059669', '#d97706', '#db2777', '#475569'];
const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const short = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });
const empty = <p className="py-8 text-center text-sm text-slate-500">No data for these filters.</p>;

export function display(value: unknown, unit?: Unit): string {
  if (value == null || value === '' || typeof value === 'object') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (!unit && typeof value === 'string') return value;
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return (unit === 'inr' ? '₹' : '') + number.format(n) + (unit === 'pct' ? '%' : unit === 'days' ? ' days' : '');
}

export function Metrics({ data, fields }: { data: Dashboard; fields: Field[] }) {
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
    {fields.map(([key, label, unit], i) => {
      const Icon = unit === 'inr' ? IndianRupee : unit === 'pct' ? Percent :
        /customers|tenants|partners/.test(key) ? Users : Activity;
      return <KpiTile key={key} label={label} value={display(data.kpis[key], unit)}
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
            {columns.map(([key,,unit]) => <td className="px-3 py-3 first:font-semibold" key={key}>{display(row[key], unit)}</td>)}
          </tr>)}
        </tbody>
      </table>
    </div>}
  </ReportCard>;
}

export function Donut({ title, rows = [], label = 'name', metric = 'count', unit }: {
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
    {!total ? empty : <DonutChartWithLegend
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
export const productFields: Field[] = [
  ['name', 'Product'], ['total_tenants', 'Tenants'], ['active_tenants', 'Active tenants'], ['new_tenants', 'New tenants'],
  ['active_subscriptions', 'Subscriptions'], ...revenueFields, ['renewal_rate', 'Renewal rate', 'pct'],
];
