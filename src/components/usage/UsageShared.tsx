'use client';

import React from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  formatMonitoringLabel,
  formatPercent,
  getMonitoringBadgeClass,
  getProgressColorClass,
} from './usageUtils';

export interface ProductOption {
  Product_Id: string;
  Product_Name: string;
}

export interface TenantOption {
  Instance_Id: number;
  Tenant_Name: string;
  Product_Id: string | null;
}

interface SummaryStatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
  iconBgClass: string;
  badgeText?: string;
  badgeClass?: string;
}

/**
 * Reusable KPI summary card for Usage tabs.
 */
export function SummaryStatCard({
  title,
  value,
  subtitle,
  icon,
  iconBgClass,
  badgeText,
  badgeClass,
}: SummaryStatCardProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="text-xs font-medium text-gray-500">{title}</div>
        <div className="mt-1 text-2xl font-bold text-gray-900 tracking-tight truncate">
          {value}
        </div>
        {subtitle && (
          <div className="mt-1 text-[11px] text-gray-500 truncate" title={subtitle}>
            {subtitle}
          </div>
        )}
        {badgeText && (
          <span
            className={`mt-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${
              badgeClass || 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            {badgeText}
          </span>
        )}
      </div>
      <div
        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${iconBgClass}`}
      >
        {icon}
      </div>
    </div>
  );
}

/**
 * Reusable monitoring status pill badge.
 */
export function MonitoringStatusBadge({ status }: { status: string | null | undefined }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${getMonitoringBadgeClass(
        status
      )}`}
    >
      {formatMonitoringLabel(status)}
    </span>
  );
}

/**
 * Reusable progress meter row used for CPU/Memory/Disk and utilization gauges.
 */
export function ResourceMeterBar({
  label,
  percentage,
}: {
  label: string;
  percentage: number | null | undefined;
}) {
  const numeric =
    percentage === null || percentage === undefined || Number.isNaN(percentage)
      ? null
      : Math.max(0, Math.min(100, Number(percentage)));

  return (
    <div>
      <div className="flex items-center justify-between text-xs font-medium text-gray-700 mb-1.5">
        <span>{label}</span>
        <span className="font-semibold text-gray-900">
          {formatPercent(percentage, 'Unavailable')}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${getProgressColorClass(
            numeric
          )}`}
          style={{ width: `${numeric ?? 0}%` }}
        />
      </div>
    </div>
  );
}

/**
 * Graceful error banner/panel when an upstream endpoint or Prometheus returns 503/error.
 */
export function UsageErrorState({
  title = 'Unable to load usage data',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-rose-600 mt-0.5 shrink-0" />
        <div>
          <h4 className="text-sm font-semibold text-rose-900">{title}</h4>
          <p className="text-xs text-rose-700 mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="border-rose-300 text-rose-800 hover:bg-rose-100 shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          Retry
        </Button>
      )}
    </div>
  );
}

/**
 * Empty state panel for tables/charts without records.
 */
export function UsageEmptyState({
  title = 'No data available',
  description = 'Try adjusting your active filters or duration.',
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center text-gray-500">
      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-2.5">
        <Inbox className="w-5 h-5 text-gray-400" />
      </div>
      <div className="text-sm font-medium text-gray-700">{title}</div>
      <div className="text-xs text-gray-500 mt-1 max-w-md">{description}</div>
    </div>
  );
}

/**
 * Loading skeleton blocks for cards and panels.
 */
export function UsageLoadingState({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="h-24 rounded-xl bg-gray-100 border border-gray-200" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="h-44 rounded-xl bg-gray-100 border border-gray-200" />
      ))}
    </div>
  );
}

export interface SectionPillOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

/**
 * Compact segmented pill switcher allowing users to inspect a specific data section
 * immediately without scrolling down a long page.
 */
export function SectionPillTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: SectionPillOption<T>[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100/90 p-1 border border-gray-200/80">
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              active
                ? 'bg-white text-[#6222cc] font-semibold shadow-xs border border-[#6222cc]/20'
                : 'text-gray-600 hover:text-gray-900 hover:bg-white/60'
            }`}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${
                  active
                    ? 'bg-[#6222cc]/10 text-[#6222cc]'
                    : 'bg-gray-200/80 text-gray-600'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Compact pagination bar shared across tabular views to keep table heights bounded.
 */
export function PaginationBar({
  totalItems,
  pageSize,
  currentPage,
  onPageChange,
  itemLabel = 'items',
}: {
  totalItems: number;
  pageSize: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startEntry = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endEntry = Math.min(safePage * pageSize, totalItems);

  return (
    <div className="px-4 py-2.5 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-gray-600 bg-slate-50/40">
      <span>
        Showing {startEntry}-{endEntry} of {totalItems} {itemLabel}
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={safePage <= 1}
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          className="h-7 px-2 border-gray-200"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </Button>
        <span className="px-2 font-medium">
          Page {safePage} of {totalPages}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          className="h-7 px-2 border-gray-200"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}
