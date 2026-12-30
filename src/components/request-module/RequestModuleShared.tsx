'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  HardDrive,
  PackagePlus,
  UserMinus,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const REQUEST_MODULE_TABS = [
  {
    key: 'additional-licence',
    label: 'Additional Licence',
    href: '/request-module/additional-licence',
    icon: FilePlus2,
  },
  {
    key: 'addon-subscription',
    label: 'Addon Subscription',
    href: '/request-module/addon-subscription',
    icon: PackagePlus,
  },
  {
    key: 'additional-storage',
    label: 'Additional Storage',
    href: '/request-module/additional-storage',
    icon: HardDrive,
  },
  {
    key: 'renewal',
    label: 'Renewal',
    href: '/request-module/renewal',
    icon: CalendarClock,
  },
  {
    key: 'cancel-plan',
    label: 'Cancel Plan',
    href: '/request-module/cancel-plan',
    icon: UserMinus,
  },
] as const;

export type RequestTabKey = (typeof REQUEST_MODULE_TABS)[number]['key'];

export const requestCardClass =
  'bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden';

export const requestTableClass =
  'w-full text-left text-xs [&_th]:bg-slate-50 [&_th]:font-semibold [&_th]:text-slate-700 [&_th]:px-4 [&_th]:py-3 [&_th]:border-b [&_th]:border-slate-200 [&_td]:px-4 [&_td]:py-3 [&_tbody_tr]:border-b [&_tbody_tr]:border-slate-100';

export function useLocalRequestRecords<T>(storageKey: string) {
  const [records, setRecords] = useState<T[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setRecords(parsed as T[]);
      }
    } catch {
      // ignore invalid localStorage payloads
    } finally {
      setHydrated(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(records));
    } catch {
      // ignore storage quota errors
    }
  }, [storageKey, records, hydrated]);

  return { records, setRecords };
}

export function RequestModuleHeader({
  title,
  subtitle,
  breadcrumb,
  icon: Icon,
  actions,
  onBack,
}: {
  title: string;
  subtitle: string;
  breadcrumb: string;
  icon: LucideIcon;
  actions?: React.ReactNode;
  onBack?: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        <Link href="/request-module" className="hover:text-[#6222cc] transition-colors">
          Request Module
        </Link>
        <span className="text-slate-400">&gt;</span>
        <span className="font-semibold text-slate-900">{breadcrumb}</span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          {onBack ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onBack}
              aria-label="Go back"
              className="h-10 w-10 rounded-xl border-slate-200 text-slate-600 hover:bg-purple-50 hover:text-[#6222cc] shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          ) : (
            <div className="h-10 w-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-[#6222cc] shrink-0">
              <Icon className="h-5 w-5" />
            </div>
          )}
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">{title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>
        </div>

        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function RequestModuleTabs({ active }: { active: RequestTabKey }) {
  return (
    <nav aria-label="Request Module navigation" className="flex gap-1.5 overflow-x-auto pb-1">
      {REQUEST_MODULE_TABS.map(({ key, label, href, icon: Icon }) => {
        const isActive = key === active;
        return (
          <Link
            key={key}
            href={href}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors',
              isActive
                ? 'bg-[#6222cc] border-[#6222cc] text-white'
                : 'border-slate-200 bg-white hover:bg-purple-50 text-slate-700',
            )}
          >
            <Icon className={cn('h-4 w-4 shrink-0', !isActive && 'text-[#6222cc]')} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function RequestPagination({
  totalRecords,
  currentPage,
  totalPages,
  itemsPerPage,
  onPageChange,
}: {
  totalRecords: number;
  currentPage: number;
  totalPages: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <div className="px-4 py-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
      <div>
        Showing{' '}
        <span className="font-semibold text-slate-800">
          {totalRecords > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}
        </span>{' '}
        to{' '}
        <span className="font-semibold text-slate-800">
          {Math.min(currentPage * itemsPerPage, totalRecords)}
        </span>{' '}
        of <span className="font-semibold text-slate-800">{totalRecords}</span> entries
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="h-8 px-2.5 text-xs"
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          Previous
        </Button>
        <span className="text-xs font-medium text-slate-700 px-1.5">
          Page {currentPage} of {totalPages}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          className="h-8 px-2.5 text-xs"
        >
          Next
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}

export function RequestTagSelector({
  tags,
  selected,
  onToggle,
  activeTone = 'purple',
}: {
  tags: readonly string[];
  selected: string[];
  onToggle: (tag: string) => void;
  activeTone?: 'purple' | 'rose';
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {tags.map((tag) => {
        const active = selected.includes(tag);
        return (
          <button
            key={tag}
            type="button"
            onClick={() => onToggle(tag)}
            className={cn(
              'text-xs px-2.5 py-1 rounded-md border font-medium transition-colors cursor-pointer',
              active
                ? activeTone === 'rose'
                  ? 'bg-rose-600 border-rose-600 text-white'
                  : 'bg-[#6222cc] border-[#6222cc] text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-purple-50 hover:border-purple-200',
            )}
          >
            {active ? `✓ ${tag}` : tag}
          </button>
        );
      })}
    </div>
  );
}
