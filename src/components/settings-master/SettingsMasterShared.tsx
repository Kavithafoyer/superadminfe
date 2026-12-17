'use client';

import React, { useEffect, useState } from 'react';
import { ArrowLeft, Building2, Check, ChevronDown, Save } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { fetchTaxDropdownAccounts } from '@/service/api/taxMastersApi';

import { useSettingsTenant } from './SettingsTenant';
import { useSettingsTenant } from './SettingsTenant';

interface SettingsMasterHeaderProps {
  breadcrumbs: string[];
  icon: React.ElementType;
  title: string;
  subtitle: string;
}

export function SettingsMasterHeader({
  breadcrumbs,
  icon: Icon,
  title,
  subtitle,
}: SettingsMasterHeaderProps) {
  const { tenant: selectedTenant, setTenant: setSelectedTenant } = useSettingsTenant();
  const [tenants, setTenants] = useState<string[]>([]);
  const [loadingTenants, setLoadingTenants] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingTenants(true);
    fetchTaxDropdownAccounts()
      .then((accounts) => {
        if (!active) return;
        const names = Array.from(new Set(accounts.map((account) => account.name).filter(Boolean)));
        setTenants(names);
        if (!selectedTenant && names.length > 0) {
          setSelectedTenant(names[0]);
        }
      })
      .finally(() => {
        if (active) setLoadingTenants(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-3">
      {/* Breadcrumb + Tenant Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <span>Settings &amp; Master Data</span>
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={crumb}>
              <span className="text-slate-400">&gt;</span>
              <span
                className={
                  idx === breadcrumbs.length - 1
                    ? 'font-semibold text-slate-900'
                    : 'hover:text-slate-800'
                }
              >
                {crumb}
              </span>
            </React.Fragment>
          ))}
        </div>

        <div className="relative inline-flex items-center self-start sm:self-auto">
          <Building2 className="h-3.5 w-3.5 text-[#6222cc] absolute left-3 pointer-events-none" />
          <select
            value={selectedTenant}
            onChange={(e) => setSelectedTenant(e.target.value)}
            aria-label="Select Tenant"
            className="appearance-none bg-white border border-slate-200/90 rounded-xl pl-8 pr-8 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:border-[#6222cc]/40 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 cursor-pointer"
          >
            {loadingTenants && !tenants.length && (
              <option value="">Loading tenants…</option>
            )}
            {!loadingTenants && !tenants.length && (
              <option value="">No tenants found</option>
            )}
            {tenants.map((t) => (
              <option key={t} value={t}>
                Tenant: {t}
              </option>
            ))}
          </select>
          <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
        </div>
      </div>

      {/* Title Row */}
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-[#6222cc] shrink-0">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">{title}</h1>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
      </div>
    </div>
  );
}

export type PastelTone = 'purple' | 'green' | 'amber' | 'sky' | 'rose' | 'indigo';

const TONE_MAP: Record<PastelTone, { bg: string; iconText: string }> = {
  purple: { bg: 'bg-purple-50/80 border-purple-100', iconText: 'text-[#6222cc]' },
  green: { bg: 'bg-emerald-50/80 border-emerald-100', iconText: 'text-emerald-600' },
  amber: { bg: 'bg-amber-50/80 border-amber-100', iconText: 'text-amber-600' },
  sky: { bg: 'bg-sky-50/80 border-sky-100', iconText: 'text-sky-600' },
  rose: { bg: 'bg-rose-50/80 border-rose-100', iconText: 'text-rose-600' },
  indigo: { bg: 'bg-indigo-50/80 border-indigo-100', iconText: 'text-indigo-600' },
};

export function MasterKpiCard({
  icon: Icon,
  value,
  label,
  tone,
}: {
  icon: React.ElementType;
  value: string | number;
  label: string;
  tone: PastelTone;
}) {
  const style = TONE_MAP[tone];
  return (
    <div className={cn('rounded-2xl border p-3.5 flex items-center gap-3', style.bg)}>
      <div
        className={cn(
          'h-10 w-10 rounded-full bg-white shadow-2xs flex items-center justify-center shrink-0',
          style.iconText
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="text-xl font-bold text-slate-900 leading-tight">{value}</div>
        <div className="text-[11px] font-medium text-slate-600 truncate">{label}</div>
      </div>
    </div>
  );
}

export function SettingsMasterFooter({
  onCancel,
  onSaveDraft,
  primaryLabel,
  onPrimary,
}: {
  onCancel?: () => void;
  onSaveDraft?: () => void;
  primaryLabel: string;
  onPrimary: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
      <Button
        type="button"
        variant="outline"
        onClick={onCancel ?? (() => toast.info('Changes discarded.'))}
        className="h-9 border-slate-200 text-slate-700 hover:bg-slate-50 text-xs"
      >
        <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
        Cancel
      </Button>

      <div className="flex items-center gap-2.5">
        <Button
          type="button"
          variant="outline"
          onClick={onSaveDraft ?? (() => toast.info('Saved as draft.'))}
          className="h-9 border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50 text-xs"
        >
          <Save className="h-3.5 w-3.5 mr-1.5" />
          Save as Draft
        </Button>
        <Button
          type="button"
          onClick={onPrimary}
          className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs px-4"
        >
          <Check className="h-3.5 w-3.5 mr-1.5" />
          {primaryLabel}
        </Button>
      </div>
    </div>
  );
}
