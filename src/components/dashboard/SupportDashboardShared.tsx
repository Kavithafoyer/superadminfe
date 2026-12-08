'use client';

import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LabelList,
} from 'recharts';
import { cn } from '@/lib/utils';

export interface DonutSlice {
  name: string;
  value: number;
  color: string;
  labelText: string;
}

export function DonutBreakdownCard({
  title,
  icon,
  centerValue,
  centerSubtitle,
  slices,
}: {
  title: string;
  icon: React.ReactNode;
  centerValue: string;
  centerSubtitle: string;
  slices: DonutSlice[];
}) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col">
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</h3>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 flex-1">
        <div className="relative w-36 h-36 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={slices}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={42}
                outerRadius={62}
                paddingAngle={2}
                strokeWidth={0}
              >
                {slices.map((s) => (
                  <Cell key={s.name} fill={s.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(val: any, _name: any, item: any) => [val, item?.payload?.name]}
                contentStyle={{ fontSize: '12px', borderRadius: '8px' }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-base font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
              {centerValue}
            </span>
            <span className="text-[11px] font-medium text-slate-500">{centerSubtitle}</span>
          </div>
        </div>

        <div className="flex-1 space-y-2 w-full">
          {slices.map((s) => (
            <div key={s.name} className="flex items-center gap-2 text-xs">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span className="text-slate-700 dark:text-slate-300 font-medium truncate">
                {s.labelText}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export interface TrendPoint {
  month: string;
  primary: number;
  secondary: number;
  label?: string;
}

export function BarLineTrendCard({
  title,
  icon,
  primaryLabel,
  secondaryLabel,
  data,
  yDomain,
  yTickFormatter,
}: {
  title: string;
  icon: React.ReactNode;
  primaryLabel: string;
  secondaryLabel: string;
  data: TrendPoint[];
  yDomain?: [number, number];
  yTickFormatter?: (val: number) => string;
}) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</h3>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#8b5cf6] inline-block" />
            {primaryLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full border-2 border-[#22c55e] bg-white inline-block" />
            {secondaryLabel}
          </span>
        </div>
      </div>

      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 18, right: 8, left: -14, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={yDomain}
              tickFormatter={yTickFormatter}
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
            <Bar dataKey="primary" name={primaryLabel} fill="#8b5cf6" radius={[4, 4, 0, 0]} barSize={28}>
              <LabelList
                dataKey={data[0]?.label ? 'label' : 'primary'}
                position="top"
                style={{ fontSize: 10, fontWeight: 700, fill: '#1e293b' }}
              />
            </Bar>
            <Line
              type="monotone"
              dataKey="secondary"
              name={secondaryLabel}
              stroke="#22c55e"
              strokeWidth={2}
              dot={{ r: 3.5, fill: '#ffffff', stroke: '#22c55e', strokeWidth: 2 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function SlaRingCard({
  percentage,
  metCount,
  breachedCount,
  complianceText,
}: {
  percentage: number;
  metCount: string;
  breachedCount: string;
  complianceText: string;
}) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col">
      <div className="flex items-center gap-2 mb-3">
        <span className="w-5 h-5 rounded-md bg-purple-100 text-[#6222cc] flex items-center justify-center text-xs font-bold">
          ◎
        </span>
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">SLA Performance</h3>
      </div>

      <div className="flex items-center gap-4 flex-1">
        <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
          <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="9"
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="#22c55e"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
              {percentage}%
            </span>
            <span className="text-[11px] font-medium text-slate-500">SLA Met</span>
          </div>
        </div>

        <div className="flex-1 space-y-2 text-xs">
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <span className="font-medium text-slate-700 dark:text-slate-300">Met within SLA</span>
            <span className="font-bold text-slate-900 dark:text-slate-100">{metCount}</span>
          </div>
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <span className="font-medium text-slate-700 dark:text-slate-300">Breached SLA</span>
            <span className="font-bold text-slate-900 dark:text-slate-100">{breachedCount}</span>
          </div>
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <span className="font-medium text-slate-700 dark:text-slate-300">SLA Compliance</span>
            <span className="font-bold text-slate-900 dark:text-slate-100">{complianceText}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function exportRowsToCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const csv = [
    headers.join(','),
    ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function KpiTintCard({
  bgClass,
  iconBgClass,
  icon,
  value,
  label,
  delta,
  deltaClass,
}: {
  bgClass: string;
  iconBgClass?: string;
  icon: React.ReactNode;
  value: string;
  label: string;
  delta: string;
  deltaClass?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border border-slate-200/70 dark:border-slate-800 p-3 flex flex-col justify-between gap-2 shadow-2xs',
        bgClass
      )}
    >
      <div className="flex items-start gap-2.5">
        <div
          className={cn(
            'w-9 h-9 rounded-full flex items-center justify-center shrink-0',
            iconBgClass || 'bg-white/80 dark:bg-slate-900/60'
          )}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <div className="text-lg font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
            {value}
          </div>
          <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 leading-snug">
            {label}
          </div>
        </div>
      </div>
      <div className="flex justify-center">
        <span
          className={cn(
            'inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold',
            deltaClass || 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
          )}
        >
          {delta}
        </span>
      </div>
    </div>
  );
}
