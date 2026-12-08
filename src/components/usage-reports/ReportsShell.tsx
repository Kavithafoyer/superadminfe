'use client';

import React from 'react';
import { Calendar, ChevronDown, Download, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

export type DateRangeOption = 'last_30_days' | 'last_90_days' | 'last_12_months' | 'ytd';

export const DATE_RANGE_LABELS: Record<DateRangeOption, string> = {
  last_30_days: 'Last 30 Days  (02 Nov – 01 Dec 2026)',
  last_90_days: 'Last 90 Days  (02 Sep – 01 Dec 2026)',
  last_12_months: 'Last 12 Months  (Dec 2025 – Nov 2026)',
  ytd: 'Year to Date  (Jan 2026 – Dec 2026)',
};

export function exportCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

interface ReportsHeaderProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  dateRange: DateRangeOption;
  onDateRangeChange: (val: DateRangeOption) => void;
  onExport: () => void;
}

export function ReportsHeader({
  icon,
  title,
  subtitle,
  dateRange,
  onDateRangeChange,
  onExport,
}: ReportsHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-indigo-50 text-[#6222cc] shadow-sm ring-1 ring-violet-200/60">
          {icon}
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            <span className="text-slate-700 font-semibold">Reports &amp; Analytics</span>{' '}
            <span className="text-slate-400 font-normal">&gt;</span>{' '}
            <span>{title}</span>
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{subtitle}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative">
          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <select
            aria-label="Date range"
            value={dateRange}
            onChange={(e) => onDateRangeChange(e.target.value as DateRangeOption)}
            className="h-9 appearance-none rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-xs font-medium text-slate-700 shadow-sm transition hover:border-slate-300 focus:border-violet-400 focus:outline-none sm:text-sm"
          >
            {Object.entries(DATE_RANGE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>

        <button
          type="button"
          onClick={onExport}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-3.5 text-xs font-semibold text-[#6222cc] shadow-sm transition hover:bg-violet-50 sm:text-sm"
        >
          <Download className="h-4 w-4" />
          Export
        </button>
      </div>
    </div>
  );
}

export type KpiTone = 'violet' | 'emerald' | 'sky' | 'amber' | 'rose' | 'slate';

const TONE_CLASSES: Record<KpiTone, { card: string; icon: string }> = {
  violet: {
    card: 'from-violet-50/90 via-purple-50/50 to-white border-violet-100/80',
    icon: 'bg-violet-100 text-[#6222cc]',
  },
  emerald: {
    card: 'from-emerald-50/90 via-teal-50/40 to-white border-emerald-100/80',
    icon: 'bg-emerald-100 text-emerald-600',
  },
  sky: {
    card: 'from-sky-50/90 via-blue-50/40 to-white border-sky-100/80',
    icon: 'bg-sky-100 text-sky-600',
  },
  amber: {
    card: 'from-amber-50/90 via-orange-50/40 to-white border-amber-100/80',
    icon: 'bg-amber-100 text-amber-600',
  },
  rose: {
    card: 'from-rose-50/90 via-pink-50/40 to-white border-rose-100/80',
    icon: 'bg-rose-100 text-rose-600',
  },
  slate: {
    card: 'from-white via-slate-50/40 to-white border-slate-200/80',
    icon: 'bg-slate-100 text-slate-600',
  },
};

interface KpiTileProps {
  label: string;
  value: string;
  delta?: string;
  deltaPositive?: boolean;
  icon: React.ReactNode;
  tone?: KpiTone;
  compact?: boolean;
}

export function KpiTile({
  label,
  value,
  delta,
  deltaPositive = true,
  icon,
  tone = 'violet',
  compact = false,
}: KpiTileProps) {
  const cls = TONE_CLASSES[tone];
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-2xl border bg-gradient-to-br shadow-[0_2px_10px_rgba(15,23,42,0.03)]',
        compact ? 'px-3.5 py-2.5' : 'px-4 py-3.5',
        cls.card
      )}
    >
      <div
        className={cn(
          'flex shrink-0 items-center justify-center rounded-xl',
          compact ? 'h-9 w-9' : 'h-10 w-10',
          cls.icon
        )}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-medium text-slate-500">{label}</p>
        <div className="mt-0.5 flex items-baseline gap-2">
          <span
            className={cn(
              'font-bold tracking-tight text-slate-900',
              compact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
            )}
          >
            {value}
          </span>
          {delta && (
            <span
              className={cn(
                'text-[11px] font-semibold',
                deltaPositive ? 'text-emerald-600' : 'text-rose-600'
              )}
            >
              {deltaPositive ? '↑' : '↓'} {delta}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface ReportCardProps {
  title: string;
  info?: boolean;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function ReportCard({ title, info, rightSlot, children, className }: ReportCardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)]',
        className
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h2 className="text-sm font-bold text-slate-900">{title}</h2>
          {info && <Info className="h-3.5 w-3.5 text-slate-400" />}
        </div>
        {rightSlot}
      </div>
      {children}
    </div>
  );
}

export interface DonutSegment {
  label: string;
  value: number;
  displayValue: string;
  percentLabel: string;
  color: string;
}

interface DonutChartProps {
  segments: DonutSegment[];
  centerPrimary: string;
  centerSecondary: string;
  size?: number;
}

export function DonutChartWithLegend({
  segments,
  centerPrimary,
  centerSecondary,
  size = 148,
}: DonutChartProps) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          {segments.map((seg) => {
            const len = (seg.value / total) * circumference;
            const dashArray = `${Math.max(len - 2, 0)} ${circumference}`;
            const dashOffset = -offset;
            offset += len;
            return (
              <circle
                key={seg.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="22"
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-sm font-bold text-slate-900 leading-tight">{centerPrimary}</span>
          <span className="text-[10px] font-medium text-slate-500 leading-tight mt-0.5">
            {centerSecondary}
          </span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between gap-2 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: seg.color }}
              />
              <span className="truncate text-slate-700 font-medium">{seg.label}</span>
            </div>
            <span className="shrink-0 font-semibold text-slate-900">
              {seg.displayValue}{' '}
              <span className="font-normal text-slate-500">({seg.percentLabel})</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
