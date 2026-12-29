'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  ClipboardList,
  FilePlus2,
  HardDrive,
  PackagePlus,
  UserMinus,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type ModuleTone = 'purple' | 'blue' | 'sky' | 'amber' | 'rose';

const TONE_MAP: Record<ModuleTone, { iconBg: string; cardTint: string }> = {
  purple: {
    iconBg: 'bg-purple-50 border-purple-100 text-[#6222cc]',
    cardTint: 'hover:border-[#6222cc]/40',
  },
  blue: {
    iconBg: 'bg-indigo-50 border-indigo-100 text-indigo-600',
    cardTint: 'hover:border-indigo-300',
  },
  sky: {
    iconBg: 'bg-sky-50 border-sky-100 text-sky-600',
    cardTint: 'hover:border-sky-300',
  },
  amber: {
    iconBg: 'bg-amber-50 border-amber-100 text-amber-600',
    cardTint: 'hover:border-amber-300',
  },
  rose: {
    iconBg: 'bg-rose-50 border-rose-100 text-rose-600',
    cardTint: 'hover:border-rose-300',
  },
};

export default function RequestModulePage() {
  const requestModules = [
    {
      title: 'Additional Licence',
      description:
        'Manage extra seat allocation requests for expanding organizations and calculate user tiers.',
      href: '/request-module/additional-licence',
      icon: FilePlus2,
      tone: 'purple' as ModuleTone,
      badge: 'Seat Scaling',
    },
    {
      title: 'Addon Subscription',
      description:
        'Process specialty feature add-ons, module enhancements, and tenant synchronized packages.',
      href: '/request-module/addon-subscription',
      icon: PackagePlus,
      tone: 'blue' as ModuleTone,
      badge: 'Feature Addons',
    },
    {
      title: 'Additional Storage',
      description:
        'Manage cloud storage expansion quotas (GB), per-GB pricing tiers, and disk allocations.',
      href: '/request-module/additional-storage',
      icon: HardDrive,
      tone: 'sky' as ModuleTone,
      badge: 'Storage Quota',
    },
    {
      title: 'Renewal',
      description:
        'Track upcoming subscription expirations, schedule term renewals, and manage renewal requests.',
      href: '/request-module/renewal',
      icon: CalendarClock,
      tone: 'amber' as ModuleTone,
      badge: 'Renewals & Terms',
    },
    {
      title: 'Cancel Plan',
      description:
        'Track customer deactivation requests, domain decommissioning, and churn reason analytics.',
      href: '/request-module/cancel-plan',
      icon: UserMinus,
      tone: 'rose' as ModuleTone,
      badge: 'Deactivations',
    },
  ];

  return (
    <div className="space-y-5 pb-10">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <span>Settings &amp; Master</span>
          <span className="text-slate-400">&gt;</span>
          <span className="font-semibold text-slate-900">Request Module</span>
        </div>

        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-[#6222cc] shrink-0">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Request Module
              </h1>
              <Badge
                variant="outline"
                className="bg-purple-50 text-[#6222cc] border-purple-200 text-[11px] font-semibold"
              >
                {requestModules.length} Forms
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Separate request forms for additional licences, addon subscriptions, storage expansion, renewals, and plan cancellations.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {requestModules.map((mod) => {
          const Icon = mod.icon;
          const style = TONE_MAP[mod.tone];
          return (
            <Link
              key={mod.href}
              href={mod.href}
              className={cn(
                'group p-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all flex flex-col justify-between',
                style.cardTint,
              )}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={cn(
                      'h-10 w-10 rounded-xl border flex items-center justify-center shrink-0',
                      style.iconBg,
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <Badge
                    variant="secondary"
                    className="bg-slate-50 border border-slate-200/80 text-slate-700 text-[11px] font-medium"
                  >
                    {mod.badge}
                  </Badge>
                </div>
                <h2 className="text-sm font-bold text-slate-900 group-hover:text-[#6222cc] transition-colors">
                  {mod.title}
                </h2>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  {mod.description}
                </p>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6222cc] mt-5 pt-3 border-t border-slate-100">
                <span>Open Form</span>
                <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
