'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  Link2,
  KeyRound,
  Users,
  CheckCircle2,
  Cloud,
  Smartphone,
  Key,
  Plus,
  Pencil,
  Trash2,
  BarChart3,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export function MfaSsoPoliciesScreen() {
  const [mfaEnabled, setMfaEnabled] = useState(true);
  const [ssoEnabled, setSsoEnabled] = useState(true);
  const [methods, setMethods] = useState([
    { id: 'otp', name: 'OTP (Email / SMS)', desc: '', icon: Smartphone, active: true },
    { id: 'app', name: 'Authenticator App', desc: '(Google Authenticator, Microsoft Authenticator)', icon: KeyRound, active: true },
    { id: 'fido', name: 'Security Key (FIDO2 / WebAuthn)', desc: '', icon: Key, active: false },
  ]);
  const [providers, setProviders] = useState([
    { id: 'entra', name: 'Microsoft Entra ID', badge: 'MS', badgeTone: 'bg-sky-100 text-sky-700', status: 'Active' },
    { id: 'google', name: 'Google Workspace', badge: 'G', badgeTone: 'bg-rose-100 text-rose-700', status: 'Active' },
    { id: 'okta', name: 'Okta', badge: 'OK', badgeTone: 'bg-indigo-100 text-indigo-700', status: 'Inactive' },
  ]);

  const securityPolicies = [
    { policy: 'MFA Enforcement', config: 'Required for Admins, Product Admins and Partners' },
    { policy: 'SSO Enforcement', config: 'Allowed (Microsoft, Google)' },
    { policy: 'Password Policy', config: 'Min 10 characters, with upper, lower, number & special character' },
    { policy: 'Session Timeout', config: '30 minutes (idle)' },
    { policy: 'Concurrent Sessions', config: 'Max 2 active sessions per user' },
    { policy: 'IP Access Restriction', config: 'Allowed IPs (e.g., Office, VPN)' },
  ];

  return (
    <UserAccessShell
      activeTab="mfa-sso-policies"
      title="MFA & SSO Policies"
      description="Configure Multi-Factor Authentication (MFA), Single Sign-On (SSO) and organization-wide access security policies."
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiTile label="MFA Enabled Users" value="118 / 123" subBadge="96%" icon={ShieldCheck} tone="purple" />
        <KpiTile label="SSO Configurations" value={providers.length} subBadge="Active" icon={Link2} tone="green" />
        <KpiTile label="Login Policies" value={6} icon={KeyRound} tone="amber" />
        <KpiTile label="SSO Users" value={95} icon={Users} tone="blue" />
        <KpiTile label="Security Compliance" value="Compliant" icon={CheckCircle2} tone="rose" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: MFA + SSO */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#6222cc]" /> Multi-Factor Authentication (MFA)
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMfaEnabled((v) => !v)}
                  className={cn('w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer', mfaEnabled ? 'bg-[#6222cc]' : 'bg-slate-300')}
                >
                  <div className={cn('h-4 w-4 rounded-full bg-white transition-transform', mfaEnabled ? 'translate-x-5' : 'translate-x-0')} />
                </button>
                <span className="text-xs font-semibold text-slate-700">{mfaEnabled ? 'Enabled' : 'Disabled'}</span>
              </div>
            </div>

            <div className="text-xs font-semibold text-slate-600">Authentication Methods</div>
            <div className="divide-y divide-slate-100">
              {methods.map((m) => {
                const Icon = m.icon;
                return (
                  <div key={m.id} className="flex items-center justify-between py-3 gap-3">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={m.active}
                        onChange={() =>
                          setMethods((prev) => prev.map((x) => (x.id === m.id ? { ...x, active: !x.active } : x)))
                        }
                        className="h-4 w-4 rounded accent-[#6222cc]"
                      />
                      <Icon className="h-4 w-4 text-[#6222cc] shrink-0" />
                      <div>
                        <div className="text-xs font-semibold text-slate-900">{m.name}</div>
                        {m.desc && <div className="text-[11px] text-slate-500">{m.desc}</div>}
                      </div>
                    </label>
                    <span
                      className={cn(
                        'px-2.5 py-0.5 rounded-full text-[10px] font-semibold',
                        m.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      )}
                    >
                      {m.active ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Cloud className="h-4 w-4 text-[#6222cc]" /> Single Sign-On (SSO)
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSsoEnabled((v) => !v)}
                  className={cn('w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer', ssoEnabled ? 'bg-[#6222cc]' : 'bg-slate-300')}
                >
                  <div className={cn('h-4 w-4 rounded-full bg-white transition-transform', ssoEnabled ? 'translate-x-5' : 'translate-x-0')} />
                </button>
                <span className="text-xs font-semibold text-slate-700">{ssoEnabled ? 'Enabled' : 'Disabled'}</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">SSO Providers</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setProviders((prev) => [
                    ...prev,
                    { id: `p-${Date.now()}`, name: 'Custom SAML 2.0', badge: 'S', badgeTone: 'bg-purple-100 text-purple-700', status: 'Active' },
                  ]);
                  toast.success('Added Custom SAML 2.0 provider');
                }}
                className="h-8 text-xs gap-1"
              >
                <Plus className="h-3.5 w-3.5" /> Add Provider
              </Button>
            </div>

            <div className="divide-y divide-slate-100">
              {providers.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className={cn('h-7 w-7 rounded-lg flex items-center justify-center font-bold text-[11px]', p.badgeTone)}>{p.badge}</span>
                    <span className="font-semibold text-slate-900">{p.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-semibold', p.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600')}>
                      {p.status}
                    </span>
                    <button type="button" onClick={() => toast.info(`Editing ${p.name}`)} className="p-1 text-slate-400 hover:text-[#6222cc] cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                    <button
                      type="button"
                      onClick={() => setProviders((prev) => prev.filter((x) => x.id !== p.id))}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Access & Security Policies + Policy Summary */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#6222cc]" /> Access &amp; Security Policies
              </h2>
              <Button type="button" variant="outline" size="sm" onClick={() => toast.info('Policy editor opened')} className="h-8 text-xs gap-1">
                <Pencil className="h-3.5 w-3.5" /> Edit Policies
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                    <th className="py-2.5 px-3">Policy</th>
                    <th className="py-2.5 px-3">Configuration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {securityPolicies.map((sp) => (
                    <tr key={sp.policy}>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          {sp.policy}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{sp.config}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#6222cc]" /> Policy Summary
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                <div className="text-[11px] text-slate-600">MFA Compliance</div>
                <div className="text-xl font-bold text-slate-900 mt-1">96%</div>
              </div>
              <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-100">
                <div className="text-[11px] text-slate-600">SSO Adoption</div>
                <div className="text-xl font-bold text-slate-900 mt-1">77%</div>
              </div>
              <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-100">
                <div className="text-[11px] text-slate-600">Policy Coverage</div>
                <div className="text-xl font-bold text-slate-900 mt-1">100%</div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100">
                <div className="text-[11px] text-slate-600">Security Score</div>
                <div className="text-xl font-bold text-slate-900 mt-1">92%</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </UserAccessShell>
  );
}
