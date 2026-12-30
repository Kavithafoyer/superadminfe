'use client';

import React from 'react';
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
  // { id: 'approval-workflows', label: 'Approval Workflows', href: '/user-access/approval-workflows', icon: GitBranch },
  { id: 'login-security', label: 'Login & Security', href: '/user-access/login-security', icon: Lock },
  // { id: 'mfa-sso-policies', label: 'MFA & SSO Policies', href: '/user-access/mfa-sso-policies', icon: KeyRound },
  { id: 'access-reviews', label: 'Access Reviews', href: '/user-access/access-reviews', icon: ShieldCheck },
  { id: 'admin-activity-logs', label: 'Admin Activity Logs', href: '/user-access/admin-activity-logs', icon: ClipboardList },
];

interface UserAccessShellProps {
  activeTab: UserAccessTabId;
  title: string;
  description: string;
  children: React.ReactNode;
}

export function UserAccessShell({ title, description, children }: UserAccessShellProps) {
  return (
    <div className="min-h-screen bg-[#f8f9fc] p-4 md:p-6 space-y-4">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[#6222cc] shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-slate-900 tracking-tight">
              User &amp; Access Management <span className="text-slate-400 font-normal mx-1">&gt;</span> {title}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">{description}</p>
          </div>
        </div>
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
  purple: { bg: 'bg-gradient-to-br from-[#f5f3ff] to-[#ede9fe]/70', border: 'border-white/90', iconBg: 'bg-white/80 shadow-2xs', iconText: 'text-purple-600' },
  green: { bg: 'bg-gradient-to-br from-[#ecfdf5] to-[#d1fae5]/60', border: 'border-white/90', iconBg: 'bg-white/80 shadow-2xs', iconText: 'text-emerald-600' },
  amber: { bg: 'bg-gradient-to-br from-[#fffbeb] to-[#fef3c7]/60', border: 'border-white/90', iconBg: 'bg-white/80 shadow-2xs', iconText: 'text-amber-600' },
  rose: { bg: 'bg-gradient-to-br from-[#fff1f2] to-[#ffe4e6]/60', border: 'border-white/90', iconBg: 'bg-white/80 shadow-2xs', iconText: 'text-rose-600' },
  blue: { bg: 'bg-gradient-to-br from-[#eff6ff] to-[#dbeafe]/60', border: 'border-white/90', iconBg: 'bg-white/80 shadow-2xs', iconText: 'text-blue-600' },
  indigo: { bg: 'bg-gradient-to-br from-[#eef2ff] to-[#e0e7ff]/60', border: 'border-white/90', iconBg: 'bg-white/80 shadow-2xs', iconText: 'text-[#6222cc]' },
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
    <div
      className={cn(
        'rounded-[20px] border p-4 flex items-center gap-3.5 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)] transition-transform hover:-translate-y-0.5',
        t.bg,
        t.border
      )}
    >
      <div className={cn('h-11 w-11 rounded-full flex items-center justify-center shrink-0', t.iconBg, t.iconText)}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-slate-600 truncate">{label}</div>
        <div className="flex items-baseline gap-1.5 mt-0.5">
          <span className="text-[22px] font-bold text-slate-900 leading-none tracking-tight">{value}</span>
          {subBadge && <span className="text-[11px] font-semibold text-slate-500">{subBadge}</span>}
        </div>
      </div>
    </div>
  );
}
