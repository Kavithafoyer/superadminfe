'use client';

import React, { useState } from 'react';
import {
  Users,
  CheckCircle2,
  UserX,
  LogIn,
  ShieldCheck,
  XCircle,
  Lock,
  Pencil,
  Shield,
  Monitor,
  Bell,
  KeyRound,
  Clock,
  BarChart3,
  Laptop,
  AlertTriangle,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const RECENT_LOGINS = [
  { date: '02 Dec 2026, 10:24 AM', initials: 'RK', tone: 'bg-sky-100 text-sky-700', user: 'Rakesh K', ip: '103.87.56.21', location: 'Chennai, IN', device: 'Windows / Chrome', status: 'Success' },
  { date: '02 Dec 2026, 09:58 AM', initials: 'SP', tone: 'bg-indigo-100 text-indigo-700', user: 'Sangeetha P', ip: '49.206.12.67', location: 'Bengaluru, IN', device: 'Windows / Edge', status: 'Success' },
  { date: '01 Dec 2026, 06:40 PM', initials: 'VM', tone: 'bg-emerald-100 text-emerald-700', user: 'Vimal M', ip: '27.62.88.14', location: 'Coimbatore, IN', device: 'Mac / Safari', status: 'Success' },
  { date: '01 Dec 2026, 04:22 PM', initials: 'DT', tone: 'bg-amber-100 text-amber-700', user: 'Divya T', ip: '122.164.33.9', location: 'Chennai, IN', device: 'Android / Chrome', status: 'Success' },
  { date: '30 Nov 2026, 11:03 AM', initials: 'AR', tone: 'bg-rose-100 text-rose-700', user: 'Arun R', ip: '176.32.91.8', location: 'Hyderabad, IN', device: 'iOS / Safari', status: 'Failed' },
];

export function LoginSecurityScreen() {
  const [policies] = useState([
    { label: 'Password Policy', value: 'Min 10 characters (upper, lower, number & special)' },
    { label: 'Password Expiry', value: 'Change every 90 days' },
    { label: 'Login Attempt Limit', value: 'Max 5 failed attempts' },
    { label: 'Account Lockout', value: 'Lock for 30 minutes after limit' },
    { label: 'Idle Session Timeout', value: '30 minutes (auto logout)' },
    { label: 'Concurrent Sessions', value: 'Max 2 active sessions per user' },
  ]);

  const [settings, setSettings] = useState([
    { key: 'https', label: 'Enforce HTTPS (SSL)', desc: 'Secure and encrypted access to the application', icon: Lock, enabled: true },
    { key: 'remember', label: 'Remember Me', desc: 'Allow users to stay logged in on trusted devices', icon: Monitor, enabled: true },
    { key: 'device', label: 'Device Tracking', desc: 'Track and manage user devices and locations', icon: Laptop, enabled: true },
    { key: 'notify', label: 'Login Notifications', desc: 'Email alert on new device or suspicious login', icon: Bell, enabled: true },
  ]);

  const toggleSetting = (key: string) => {
    setSettings((prev) =>
      prev.map((s) => (s.key === key ? { ...s, enabled: !s.enabled } : s))
    );
    toast.success('Security setting updated');
  };

  return (
    <UserAccessShell
      activeTab="login-security"
      title="Login & Security"
      description="Manage login controls, password policies, session settings and security configurations."
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiTile label="Total Users" value={426} icon={Users} tone="purple" />
        <KpiTile label="Active Users" value={418} icon={CheckCircle2} tone="green" />
        <KpiTile label="Inactive Users" value={8} icon={UserX} tone="rose" />
        <KpiTile label="Login Attempts" value="3,820" icon={LogIn} tone="blue" />
        <KpiTile label="Successful Logins" value="3,718" subBadge="(97.3%)" icon={ShieldCheck} tone="indigo" />
        <KpiTile label="Failed Logins" value={102} subBadge="(2.7%)" icon={XCircle} tone="rose" />
      </div>

      {/* Top Row: Login Policies + Security Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#6366f1]" /> Login Policies
            </h2>
            <Button type="button" variant="outline" size="sm" onClick={() => toast.info('Policy editor opened')} className="h-8 text-xs gap-1">
              <Pencil className="h-3.5 w-3.5" /> Edit Policies
            </Button>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {policies.map((p) => (
              <div key={p.label} className="flex items-center justify-between py-2.5 gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span className="font-semibold text-slate-900 w-44 shrink-0">{p.label}</span>
                  <span className="text-slate-600 truncate">{p.value}</span>
                </div>
                <button type="button" onClick={() => toast.info(`Edit ${p.label}`)} className="text-slate-400 hover:text-[#6366f1] cursor-pointer">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#6366f1]" /> Security Settings
            </h2>
            <Button type="button" variant="outline" size="sm" onClick={() => toast.info('Security settings synced')} className="h-8 text-xs gap-1">
              <Pencil className="h-3.5 w-3.5" /> Edit Settings
            </Button>
          </div>
          <div className="divide-y divide-slate-100">
            {settings.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.key} className="flex items-center justify-between py-3 gap-3">
                  <div className="flex items-start gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-indigo-50 text-[#6366f1] flex items-center justify-center shrink-0">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">{s.label}</div>
                      <div className="text-[11px] text-slate-500">{s.desc}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleSetting(s.key)}
                      className={cn(
                        'w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer',
                        s.enabled ? 'bg-[#6366f1]' : 'bg-slate-300'
                      )}
                    >
                      <div className={cn('h-4 w-4 rounded-full bg-white transition-transform', s.enabled ? 'translate-x-5' : 'translate-x-0')} />
                    </button>
                    <span className="text-[11px] font-semibold text-slate-700 w-12">{s.enabled ? 'Enabled' : 'Off'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Login Activity + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#6366f1]" /> Recent Login Activity
            </h2>
            <span className="text-xs font-semibold text-[#6366f1]">View All &rarr;</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                  <th className="py-2.5 px-2">Date &amp; Time</th>
                  <th className="py-2.5 px-2">User</th>
                  <th className="py-2.5 px-2">IP Address</th>
                  <th className="py-2.5 px-2">Location</th>
                  <th className="py-2.5 px-2">Device / Browser</th>
                  <th className="py-2.5 px-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {RECENT_LOGINS.map((l, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-2 text-slate-600 whitespace-nowrap">{l.date}</td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-center gap-2">
                        <span className={cn('h-6 w-6 rounded-full flex items-center justify-center font-bold text-[10px]', l.tone)}>{l.initials}</span>
                        <span className="font-semibold text-slate-900">{l.user}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 font-mono text-slate-600">{l.ip}</td>
                    <td className="py-2.5 px-2 text-slate-600">{l.location}</td>
                    <td className="py-2.5 px-2 text-slate-600">{l.device}</td>
                    <td className="py-2.5 px-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold',
                          l.status === 'Success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        )}
                      >
                        {l.status === 'Success' ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                        {l.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#6366f1]" /> Login Security Summary
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
              <div className="flex items-center gap-2 text-xs text-slate-600"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Security Score</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">92%</div>
            </div>
            <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-100">
              <div className="flex items-center gap-2 text-xs text-slate-600"><KeyRound className="h-4 w-4 text-purple-600" /> Policy Compliance</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">100%</div>
            </div>
            <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-100">
              <div className="flex items-center gap-2 text-xs text-slate-600"><Laptop className="h-4 w-4 text-sky-600" /> Active Devices</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">112</div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-100">
              <div className="flex items-center gap-2 text-xs text-slate-600"><AlertTriangle className="h-4 w-4 text-amber-600" /> Accounts Locked</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">3</div>
            </div>
          </div>
        </div>
      </div>
    </UserAccessShell>
  );
}
