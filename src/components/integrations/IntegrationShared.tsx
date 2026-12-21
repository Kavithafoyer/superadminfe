'use client';

import React, { useState } from 'react';
import { Building2, Check, ChevronDown, Copy, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel?: string;
  disabled?: boolean;
}

export function ToggleSwitch({
  checked,
  onChange,
  ariaLabel,
  disabled = false,
}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) onChange(!checked);
      }}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#6222cc]/30 disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'bg-[#6222cc]' : 'bg-slate-300'
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out',
          checked ? 'translate-x-5' : 'translate-x-0'
        )}
      />
    </button>
  );
}

export function StatusPill({
  active,
  activeLabel = 'Enabled',
  inactiveLabel = 'Disabled',
}: {
  active: boolean;
  activeLabel?: string;
  inactiveLabel?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2.5 py-0.5 text-[11px] font-semibold border whitespace-nowrap',
        active
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-slate-100 text-slate-500 border-slate-200'
      )}
    >
      {active ? activeLabel : inactiveLabel}
    </span>
  );
}

const CATEGORY_TONES: Record<string, string> = {
  Productivity: 'bg-blue-50 text-blue-700 border-blue-200',
  Collaboration: 'bg-amber-50 text-amber-700 border-amber-200',
  Communication: 'bg-purple-50 text-purple-700 border-purple-200',
  'HR / Attendance': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Marketing: 'bg-orange-50 text-orange-700 border-orange-200',
  'Social Media': 'bg-sky-50 text-sky-700 border-sky-200',
  'AI / Voice': 'bg-rose-50 text-rose-700 border-rose-200',
};

export function CategoryPill({ category }: { category: string }) {
  const tone = CATEGORY_TONES[category] ?? 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2.5 py-0.5 text-[11px] font-medium border whitespace-nowrap',
        tone
      )}
    >
      {category}
    </span>
  );
}

const BRAND_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  razorpay: { bg: 'bg-sky-600 text-white', text: 'R', label: 'R' },
  cashfree: { bg: 'bg-emerald-600 text-white', text: 'CF', label: 'CF' },
  payu: { bg: 'bg-lime-600 text-white', text: 'PU', label: 'PayU' },
  stripe: { bg: 'bg-[#635bff] text-white', text: 'S', label: 'S' },
  paypal: { bg: 'bg-[#003087] text-white', text: 'P', label: 'P' },
  google: { bg: 'bg-white border border-slate-200 text-blue-600', text: 'G', label: 'G' },
  microsoft: { bg: 'bg-white border border-slate-200 text-orange-600', text: 'M', label: 'M' },
  slack: { bg: 'bg-white border border-slate-200 text-fuchsia-600', text: '#', label: '#' },
  zoom: { bg: 'bg-[#2D8CFF] text-white', text: 'Z', label: 'Z' },
  zkteco: { bg: 'bg-emerald-50 border border-emerald-200 text-emerald-700', text: 'ZK', label: 'ZK' },
  linkedin: { bg: 'bg-[#0A66C2] text-white', text: 'in', label: 'in' },
  facebook: { bg: 'bg-[#1877F2] text-white', text: 'f', label: 'f' },
  instagram: { bg: 'bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white', text: 'IG', label: 'IG' },
  whatsapp: { bg: 'bg-[#25D366] text-white', text: 'WA', label: 'WA' },
  twilio: { bg: 'bg-[#F22F46] text-white', text: 'TW', label: 'TW' },
  smtp: { bg: 'bg-blue-50 border border-blue-200 text-blue-600', text: '@', label: '@' },
  elevenlabs: { bg: 'bg-slate-900 text-white', text: 'II', label: 'II' },
  msg91: { bg: 'bg-[#1a73e8] text-white', text: 'M91', label: 'M91' },
  textlocal: { bg: 'bg-[#0ea5e9] text-white', text: 'TL', label: 'TL' },
  routemobile: { bg: 'bg-gradient-to-tr from-rose-500 via-amber-500 to-sky-500 text-white', text: 'RM', label: 'RM' },
};

export function BrandAvatar({ brandKey, size = 'md' }: { brandKey: string; size?: 'sm' | 'md' | 'lg' }) {
  const style = BRAND_STYLES[brandKey] ?? {
    bg: 'bg-indigo-50 border border-indigo-200 text-indigo-700',
    label: brandKey.slice(0, 2).toUpperCase(),
  };
  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 text-xs rounded-lg'
      : size === 'lg'
        ? 'h-11 w-11 text-sm rounded-xl'
        : 'h-9 w-9 text-xs rounded-lg';

  return (
    <div
      className={cn(
        'flex items-center justify-center font-bold shrink-0 shadow-2xs select-none',
        sizeClass,
        style.bg
      )}
    >
      {style.label}
    </div>
  );
}

interface SecretInputProps {
  value: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  placeholder?: string;
  showCopy?: boolean;
  copyLabel?: string;
  className?: string;
}

export function SecretInput({
  value,
  onChange,
  readOnly = false,
  placeholder,
  showCopy = false,
  copyLabel = 'Value',
  className,
}: SecretInputProps) {
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`${copyLabel} copied to clipboard`);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Unable to copy to clipboard');
    }
  };

  return (
    <div className="relative flex items-center">
      <Input
        type={visible ? 'text' : 'password'}
        value={value}
        readOnly={readOnly}
        placeholder={placeholder}
        onChange={(e) => onChange?.(e.target.value)}
        className={cn(showCopy ? 'pr-16' : 'pr-9', className)}
      />
      <div className="absolute right-2 flex items-center gap-1">
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide secret' : 'Show secret'}
          className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors cursor-pointer"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
        {showCopy && (
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy ${copyLabel}`}
            className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>
    </div>
  );
}

export interface HeaderTabItem<T extends string> {
  id: T;
  label: string;
  icon: React.ElementType;
}

interface IntegrationPageHeaderProps<T extends string> {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  tabs: HeaderTabItem<T>[];
  activeTab: NoInfer<T>;
  onTabChange: (tab: NoInfer<T>) => void;
}

export function IntegrationPageHeader<T extends string>({
  icon: Icon,
  title,
  subtitle,
  tabs,
  activeTab,
  onTabChange,
}: IntegrationPageHeaderProps<T>) {
  const { tenants: tenantList, selectedTenant, setSelectedTenant } = usePlatformTenants();

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[#6222cc] shrink-0">
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">{title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>
        </div>

        <div className="relative shrink-0">
          <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6222cc]" />
          <select
            value={selectedTenant}
            onChange={(e) => setSelectedTenant(e.target.value)}
            aria-label="Select tenant scope"
            className="h-9 appearance-none rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-xs font-medium text-slate-800 shadow-2xs"
          >
            {tenantList.map((t) => (
              <option key={t} value={t}>
                Tenant: {t}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const TabIcon = tab.icon;
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer',
                isActive
                  ? 'bg-gradient-to-r from-[#6222cc] to-[#7c3aed] text-white border-transparent shadow-md shadow-indigo-500/20'
                  : 'bg-white text-slate-600 border-slate-200/80 shadow-2xs hover:bg-slate-50 hover:text-slate-900'
              )}
            >
              <TabIcon className={cn('h-4 w-4 shrink-0', isActive ? 'text-white' : 'text-slate-500')} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
