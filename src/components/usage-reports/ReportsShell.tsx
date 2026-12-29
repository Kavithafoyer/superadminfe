'use client';

import React, { useState } from 'react';
import { Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ActionTooltip } from '@/components/growth/ActionTooltip';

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

export type KpiTone = 'violet' | 'emerald' | 'sky' | 'amber' | 'rose' | 'slate';

export const TONE_CLASSES: Record<KpiTone, { card: string; icon: string }> = {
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
  const tip = `${label}: ${value}${delta ? ` (${deltaPositive ? '↑' : '↓'} ${delta})` : ''}`;
  return (
    <ActionTooltip label={tip}>
      <div
        tabIndex={0}
        className={cn(
          'flex h-full min-w-0 items-center gap-3 rounded-2xl border bg-gradient-to-br shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-all hover:-translate-y-0.5 hover:shadow-md outline-none',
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
          <p className="text-[11px] font-medium text-slate-500">{label}</p>
          <div className="mt-0.5 flex items-baseline gap-2">
            <span
              className={cn(
                'min-w-0 break-words font-bold tracking-tight text-slate-900',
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
    </ActionTooltip>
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
          {info && (
            <ActionTooltip label={title}>
              <span tabIndex={0} className="inline-flex cursor-help items-center text-slate-400 hover:text-slate-600 outline-none">
                <Info className="h-3.5 w-3.5" />
              </span>
            </ActionTooltip>
          )}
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
  const [hoveredSegment, setHoveredSegment] = useState<DonutSegment | null>(null);
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        {hoveredSegment && (
          <div
            role="tooltip"
            className="pointer-events-none absolute -top-2 left-1/2 z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white shadow-md"
          >
            {hoveredSegment.label}: {hoveredSegment.displayValue} ({hoveredSegment.percentLabel})
          </div>
        )}
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          {segments.map((seg) => {
            const len = (seg.value / total) * circumference;
            const dashArray = `${Math.max(len - 2, 0)} ${circumference}`;
            const dashOffset = -offset;
            offset += len;
            const active = hoveredSegment?.label === seg.label;
            return (
              <circle
                key={seg.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={active ? '25' : '22'}
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                tabIndex={0}
                onMouseEnter={() => setHoveredSegment(seg)}
                onMouseLeave={() => setHoveredSegment((prev) => (prev?.label === seg.label ? null : prev))}
                onFocus={() => setHoveredSegment(seg)}
                onBlur={() => setHoveredSegment((prev) => (prev?.label === seg.label ? null : prev))}
                className="cursor-pointer transition-all outline-none"
              >
                <title>{`${seg.label}: ${seg.displayValue} (${seg.percentLabel})`}</title>
              </circle>
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-sm font-bold text-slate-900 leading-tight">{centerPrimary}</span>
          <span className="text-[10px] font-medium text-slate-500 leading-tight mt-0.5">
            {centerSecondary}
          </span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {segments.map((seg) => (
          <ActionTooltip key={seg.label} label={`${seg.label}: ${seg.displayValue} (${seg.percentLabel})`}>
            <div
              tabIndex={0}
              onMouseEnter={() => setHoveredSegment(seg)}
              onMouseLeave={() => setHoveredSegment((prev) => (prev?.label === seg.label ? null : prev))}
              className="flex items-center justify-between gap-2 rounded-md px-1 py-0.5 text-xs hover:bg-slate-50 outline-none"
            >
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
          </ActionTooltip>
        ))}
      </div>
    </div>
  );
}
