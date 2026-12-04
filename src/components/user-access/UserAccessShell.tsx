'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Shield,
  Layers,
  UserCog,
  GitBranch,
  Lock,
  KeyRound,
  ShieldCheck,
  ClipboardList,
  Building2,
  ChevronDown,
  UserCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type UserAccessTabId =
  | 'internal-users'
  | 'roles-permissions'
  | 'product-admin-access'
  | 'partner-admin-access'
  | 'access-groups'
  | 'approval-workflows'
  | 'login-security'
  | 'mfa-sso-policies'
  | 'access-reviews'
  | 'admin-activity-logs';

export const USER_ACCESS_TABS: Array<{
  id: UserAccessTabId;
  label: string;
  href: string;
  icon: React.ElementType;
}> = [
  { id: 'internal-users', label: 'Internal Users', href: '/user-access/internal-users', icon: Users },
  { id: 'roles-permissions', label: 'Roles & Permissions', href: '/user-access/roles-permissions', icon: Shield },
  { id: 'product-admin-access', label: 'Product Admin Access', href: '/user-access/product-admin-access', icon: Layers },
  { id: 'partner-admin-access', label: 'Partner Admin Access', href: '/user-access/partner-admin-access', icon: UserCog },
  { id: 'access-groups', label: 'Access Groups', href: '/user-access/access-groups', icon: UserCheck },
  { id: 'approval-workflows', label: 'Approval Workflows', href: '/user-access/approval-workflows', icon: GitBranch },
  { id: 'login-security', label: 'Login & Security', href: '/user-access/login-security', icon: Lock },
  { id: 'mfa-sso-policies', label: 'MFA & SSO Policies', href: '/user-access/mfa-sso-policies', icon: KeyRound },
  { id: 'access-reviews', label: 'Access Reviews', href: '/user-access/access-reviews', icon: ShieldCheck },
  { id: 'admin-activity-logs', label: 'Admin Activity Logs', href: '/user-access/admin-activity-logs', icon: ClipboardList },
];

const TENANTS = [
  'Foyer Technology Pvt. Ltd.',
  'Aana Solutions',
  'NOVAC Technologies',
  'Vyabi Solutions',
];

interface UserAccessShellProps {
  activeTab: UserAccessTabId;
  title: string;
  description: string;
  children: React.ReactNode;
}

export function UserAccessShell({ activeTab, title, description, children }: UserAccessShellProps) {
  const [selectedTenant, setSelectedTenant] = useState(TENANTS[0]);

  return (
    <div className="min-h-screen bg-[#f8f9fc] p-4 md:p-6 space-y-4">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[#6366f1] shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-slate-900 tracking-tight">
              User &amp; Access Management <span className="text-slate-400 font-normal mx-1">&gt;</span> {title}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">{description}</p>
          </div>
        </div>

        {/* Tenant Selector Pill */}
        <div className="relative inline-flex items-center">
          <Building2 className="h-3.5 w-3.5 text-[#6366f1] absolute left-3 pointer-events-none" />
          <select
            value={selectedTenant}
            onChange={(e) => setSelectedTenant(e.target.value)}
            aria-label="Select Tenant"
            className="appearance-none bg-white border border-slate-200/90 rounded-xl pl-8 pr-8 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
          >
            {TENANTS.map((t) => (
              <option key={t} value={t}>
                Tenant: {t}
              </option>
            ))}
          </select>
          <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
        </div>
      </div>

      {/* Horizontal Sub-Page Navigation Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
        {USER_ACCESS_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.id === activeTab;
          return (
            <Link
              key={tab.id}
              href={tab.href}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border',
                isActive
                  ? 'bg-[#6366f1] text-white border-[#6366f1] shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50 hover:text-slate-900'
              )}
            >
              <Icon className={cn('h-3.5 w-3.5 shrink-0', isActive ? 'text-white' : 'text-slate-500')} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Page Body */}
      {children}
    </div>
  );
}

export interface KpiToneConfig {
  bg: string;
  border: string;
  iconBg: string;
  iconText: string;
}

export const KPI_TONES: Record<'purple' | 'green' | 'amber' | 'rose' | 'blue' | 'indigo', KpiToneConfig> = {
  purple: { bg: 'bg-[#f5f3ff]', border: 'border-purple-100', iconBg: 'bg-purple-100/80', iconText: 'text-purple-600' },
  green: { bg: 'bg-[#ecfdf5]', border: 'border-emerald-100', iconBg: 'bg-emerald-100/80', iconText: 'text-emerald-600' },
  amber: { bg: 'bg-[#fffbeb]', border: 'border-amber-100', iconBg: 'bg-amber-100/80', iconText: 'text-amber-600' },
  rose: { bg: 'bg-[#fff1f2]', border: 'border-rose-100', iconBg: 'bg-rose-100/80', iconText: 'text-rose-600' },
  blue: { bg: 'bg-[#eff6ff]', border: 'border-blue-100', iconBg: 'bg-blue-100/80', iconText: 'text-blue-600' },
  indigo: { bg: 'bg-[#eef2ff]', border: 'border-indigo-100', iconBg: 'bg-indigo-100/80', iconText: 'text-[#6366f1]' },
};

export function KpiTile({
  label,
  value,
  subBadge,
  icon: Icon,
  tone = 'purple',
}: {
  label: string;
  value: string | number;
  subBadge?: string;
  icon: React.ElementType;
  tone?: keyof typeof KPI_TONES;
}) {
  const t = KPI_TONES[tone];
  return (
    <div className={cn('rounded-2xl border p-3.5 flex items-center gap-3 shadow-2xs', t.bg, t.border)}>
      <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center shrink-0', t.iconBg, t.iconText)}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-slate-600 truncate">{label}</div>
        <div className="flex items-baseline gap-1.5 mt-0.5">
          <span className="text-xl font-bold text-slate-900 leading-none">{value}</span>
          {subBadge && <span className="text-[11px] font-semibold text-slate-500">{subBadge}</span>}
        </div>
      </div>
    </div>
  );
}
