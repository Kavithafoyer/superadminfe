'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  Settings,
  CalendarClock,
  Server,
  Layers,
  History,
  AlertOctagon,
  Bell,
  Building2,
  RotateCcw,
  X,
  Save,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import type { SchedulerTabId } from './types';

const SCHEDULER_TABS: {
  id: SchedulerTabId;
  label: string;
  href: string;
  icon: React.ElementType;
}[] = [
  { id: 'system-parameters', label: 'System Parameters', href: '/system-parameters', icon: Settings },
  { id: 'scheduler-jobs', label: 'Scheduler and Jobs', href: '/scheduler-jobs', icon: CalendarClock },
  { id: 'background-workers', label: 'Background Workers', href: '/background-workers', icon: Server },
  { id: 'job-queues', label: 'Job Queues', href: '/job-queues', icon: Layers },
  { id: 'job-history', label: 'Job History', href: '/job-history', icon: History },
  { id: 'failed-jobs', label: 'Failed Jobs', href: '/failed-jobs', icon: AlertOctagon },
  { id: 'job-alerts', label: 'Job Alerts', href: '/job-alerts', icon: Bell },
];

export function SchedulerShell({
  activeTab,
  title,
  description,
  icon: HeaderIcon,
  children,
  onReset,
  onCancel,
  onSave,
}: {
  activeTab: SchedulerTabId;
  title: string;
  description: string;
  icon: React.ElementType;
  children: React.ReactNode;
  onReset?: () => void;
  onCancel?: () => void;
  onSave?: () => void;
}) {
  const router = useRouter();
  const { tenants: tenantList, selectedTenant, setSelectedTenant } = usePlatformTenants();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300 border border-[#6222cc]/15">
            <HeaderIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex items-center">
            <Building2 className="h-4 w-4 text-muted-foreground absolute left-3 pointer-events-none" />
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              aria-label="Select tenant scope"
              className="h-9 rounded-lg border border-border bg-card pl-9 pr-8 text-xs font-semibold text-foreground shadow-xs focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {tenantList.map((t) => (
                <option key={t} value={t}>
                  Tenant: {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 7-Tab Navigation Bar */}
      <div className="bg-card border border-border rounded-xl p-1.5 shadow-xs overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {SCHEDULER_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => !isActive && router.push(tab.href)}
                className={cn(
                  'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap',
                  isActive
                    ? 'bg-[#6222cc] text-white font-semibold shadow-xs'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Screen Content */}
      {children}

      {/* Bottom Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border rounded-xl px-5 py-3.5 shadow-sm">
        <Button
          type="button"
          variant="outline"
          onClick={onReset}
          className="h-9 text-xs font-medium gap-1.5 border-[#6222cc]/30 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to Default
        </Button>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="h-9 text-xs font-medium gap-1.5"
          >
            <X className="h-3.5 w-3.5" />
            Cancel
          </Button>
          <Button
            type="button"
            onClick={onSave}
            className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold px-4 gap-1.5 shadow-xs"
          >
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
}
