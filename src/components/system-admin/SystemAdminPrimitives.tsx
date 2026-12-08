'use client';

import React, { useState } from 'react';
import { Building2, ChevronDown, ChevronRight, CheckCircle2, X } from 'lucide-react';
import { CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export const TENANT_OPTIONS = [
  'Tenant Foyer Technology Pvt. Ltd.',
  'Green Valley School',
  'Indra Store',
  'Vertex IT Services',
  'Urban Estates',
];

export function TenantSelector({
  value,
  onChange,
}: {
  value?: string;
  onChange?: (val: string) => void;
}) {
  const [internal, setInternal] = useState(TENANT_OPTIONS[0]);
  const selected = value ?? internal;
  const handleChange = onChange ?? setInternal;

  return (
    <div className="relative inline-flex items-center">
      <Building2 className="h-4 w-4 text-[#6d19e8] absolute left-3 pointer-events-none" />
      <select
        value={selected}
        onChange={(e) => handleChange(e.target.value)}
        aria-label="Select tenant"
        className="h-10 appearance-none rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-xs font-medium text-slate-800 shadow-sm outline-none hover:border-purple-300 focus:border-[#6d19e8] cursor-pointer"
      >
        {TENANT_OPTIONS.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
      <ChevronDown className="h-3.5 w-3.5 text-slate-500 absolute right-2.5 pointer-events-none" />
    </div>
  );
}

export function PageHeader({
  breadcrumbs,
  title,
  subtitle,
  icon: Icon,
  actions,
}: {
  breadcrumbs: string[];
  title: string;
  subtitle: string;
  icon: React.ElementType;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-start">
      <div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          {breadcrumbs.map((crumb, i) => {
            const isLast = i === breadcrumbs.length - 1;
            return (
              <React.Fragment key={crumb}>
                {i > 0 && <ChevronRight className="h-3 w-3 text-slate-400" />}
                <span className={isLast ? 'font-semibold text-slate-900' : ''}>{crumb}</span>
              </React.Fragment>
            );
          })}
        </div>
        <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        <div className="mt-2.5 flex items-center gap-3">
          <div className="rounded-xl bg-purple-100 p-2 text-[#6d19e8] shadow-xs">
            <Icon className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{title}</h1>
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function TabBar<T extends string>({
  tabs,
  activeTab,
  onChange,
}: {
  tabs: { id: T; label: string; icon: React.ElementType }[];
  activeTab: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs">
      <div className="flex min-w-max gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#6d19e8] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-purple-50 hover:text-[#6d19e8]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SectionTitle({
  title,
  icon: Icon,
  action,
}: {
  title: string;
  icon: React.ElementType;
  action?: React.ReactNode;
}) {
  return (
    <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
      <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <Icon className="h-4 w-4 text-[#6d19e8]" />
        {title}
      </CardTitle>
      {action}
    </CardHeader>
  );
}

export function FeedbackBanner({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  if (!message) return null;
  return (
    <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
      <span className="flex items-center gap-2">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        {message}
      </span>
      <button onClick={onClose} aria-label="Dismiss notification" className="cursor-pointer hover:text-emerald-900">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export interface ChartSeries {
  label: string;
  color: string;
  values: number[];
}

export function AreaLineChart({
  labels,
  yTicks,
  maxValue,
  series,
  uid,
}: {
  labels: string[];
  yTicks: string[];
  maxValue: number;
  series: ChartSeries[];
  uid: string;
}) {
  const width = 340;
  const height = 130;
  const stepX = labels.length > 1 ? width / (labels.length - 1) : width;

  const toPoints = (vals: number[]) =>
    vals.map((v, idx) => ({
      x: Number((idx * stepX).toFixed(1)),
      y: Number((height - (Math.min(Math.max(v, 0), maxValue) / maxValue) * height).toFixed(1)),
    }));

  const smoothPath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M${pts[0].x},${pts[0].y}`;
    let d = `M${pts[0].x},${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = ((p0.x + p1.x) / 2).toFixed(1);
      d += ` C${cx},${p0.y} ${cx},${p1.y} ${p1.x},${p1.y}`;
    }
    return d;
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="flex flex-col justify-between text-[10px] text-slate-500 text-right pr-1 h-[140px]">
          {yTicks.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <div className="flex-1 min-w-0">
          <svg viewBox={`-4 -6 ${width + 8} ${height + 12}`} className="w-full h-[140px] overflow-visible">
            <defs>
              {series.map((s, idx) => (
                <linearGradient key={s.label} id={`${uid}-grad-${idx}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity="0.22" />
                  <stop offset="100%" stopColor={s.color} stopOpacity="0.01" />
                </linearGradient>
              ))}
            </defs>

            {yTicks.map((_, idx) => {
              const y = (idx / (yTicks.length - 1)) * height;
              return <line key={idx} x1="0" y1={y} x2={width} y2={y} stroke="#e2e8f0" strokeWidth="1" />;
            })}

            {series.map((s, idx) => {
              const pts = toPoints(s.values);
              const line = smoothPath(pts);
              const area = `${line} L${pts[pts.length - 1].x},${height} L${pts[0].x},${height} Z`;
              return (
                <g key={s.label}>
                  <path d={area} fill={`url(#${uid}-grad-${idx})`} />
                  <path d={line} fill="none" stroke={s.color} strokeWidth="2" strokeLinecap="round" />
                  {pts.map((pt, pIdx) => (
                    <circle
                      key={pIdx}
                      cx={pt.x}
                      cy={pt.y}
                      r="3"
                      fill="#ffffff"
                      stroke={s.color}
                      strokeWidth="2"
                    />
                  ))}
                </g>
              );
            })}
          </svg>
          <div className="flex justify-between text-[10px] text-slate-500 mt-1">
            {labels.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-600 pt-1">
        {series.map((s) => (
          <span key={s.label} className="flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function DonutChart({
  centerValue,
  centerLabel,
  segments,
}: {
  centerValue: string;
  centerLabel: string;
  segments: { label: string; valueText: string; percent: number; color: string }[];
}) {
  let acc = 0;
  const stops = segments
    .map((seg) => {
      const start = acc;
      acc += seg.percent;
      return `${seg.color} ${start.toFixed(1)}% ${acc.toFixed(1)}%`;
    })
    .join(', ');

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5 pt-1">
      <div
        className="relative h-32 w-32 rounded-full shrink-0 shadow-xs"
        style={{ background: `conic-gradient(${stops})` }}
      >
        <div className="absolute inset-4 rounded-full bg-white flex flex-col items-center justify-center text-center px-1">
          <span className="text-base font-bold text-slate-900 leading-tight">{centerValue}</span>
          <span className="text-[10px] text-slate-500 leading-tight">{centerLabel}</span>
        </div>
      </div>
      <div className="w-full space-y-1.5 text-xs">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-slate-700 truncate">
              <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: seg.color }} />
              <span className="truncate">{seg.label}</span>
            </span>
            <span className="font-semibold text-slate-900 whitespace-nowrap">{seg.valueText}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Success: 'bg-emerald-100 text-emerald-700',
    Successful: 'bg-emerald-100 text-emerald-700',
    Healthy: 'bg-emerald-100 text-emerald-700',
    Active: 'bg-emerald-100 text-emerald-700',
    Live: 'bg-emerald-100 text-emerald-700',
    Compliant: 'bg-emerald-100 text-emerald-700',
    Resolved: 'bg-emerald-100 text-emerald-700',
    Paying: 'bg-purple-100 text-[#6d19e8]',
    Trial: 'bg-sky-100 text-sky-700',
    Low: 'bg-sky-100 text-sky-700',
    Info: 'bg-sky-100 text-sky-700',
    Update: 'bg-sky-100 text-sky-700',
    Create: 'bg-emerald-100 text-emerald-700',
    Config: 'bg-purple-100 text-[#6d19e8]',
    Login: 'bg-sky-100 text-sky-700',
    Delete: 'bg-rose-100 text-rose-700',
    Failed: 'bg-amber-100 text-amber-700',
    Warning: 'bg-amber-100 text-amber-700',
    Medium: 'bg-amber-100 text-amber-700',
    Open: 'bg-amber-100 text-amber-700',
    Suspended: 'bg-amber-100 text-amber-700',
    High: 'bg-rose-100 text-rose-700',
    Critical: 'bg-rose-100 text-rose-700',
    Inactive: 'bg-rose-100 text-rose-700',
  };
  return (
    <Badge className={`${styles[status] || 'bg-slate-100 text-slate-700'} border-0 whitespace-nowrap font-semibold`}>
      {status}
    </Badge>
  );
}
