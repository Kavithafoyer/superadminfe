'use client';

import React, { useState } from 'react';
import {
  Shield, Users, Database, Lock, FileCheck, BarChart3, Bug, Settings,
  ShieldCheck, KeyRound, AlertTriangle, FileText, CheckCircle2, Search,
  Zap, Award, Cloud, Scale,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  PageHeader, TenantSelector, TabBar, SectionTitle, FeedbackBanner,
  AreaLineChart, DonutChart, StatusPill,
} from '@/components/system-admin/SystemAdminPrimitives';

type TabId = 'overview' | 'identity' | 'data' | 'policies' | 'compliance' | 'audit' | 'vulns' | 'settings';

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: Shield },
  { id: 'identity', label: 'Access & Identity', icon: Users },
  { id: 'data', label: 'Data Protection', icon: Database },
  { id: 'policies', label: 'Security Policies', icon: Lock },
  { id: 'compliance', label: 'Compliance', icon: FileCheck },
  { id: 'audit', label: 'Audit & Monitoring', icon: BarChart3 },
  { id: 'vulns', label: 'Vulnerabilities', icon: Bug },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function SecurityCompliancePage() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [message, setMessage] = useState('');

  return (
    <div className="min-h-screen space-y-5 bg-slate-50/70 p-4 sm:p-5 lg:p-6">
      <PageHeader
        breadcrumbs={['System Administration', 'Security & Compliance']}
        title="Security & Compliance"
        subtitle="Manage security controls, access policies, data protection and regulatory compliance."
        icon={Shield}
        actions={<TenantSelector />}
      />

      <TabBar tabs={TABS} activeTab={activeTab} onChange={(t) => { setActiveTab(t); setMessage(''); }} />

      <FeedbackBanner message={message} onClose={() => setMessage('')} />

      {(activeTab === 'identity' || activeTab === 'data' || activeTab === 'policies' || activeTab === 'settings') && (
        <Card className="border-slate-200 shadow-sm">
          <SectionTitle
            title={TABS.find((t) => t.id === activeTab)?.label || ''}
            icon={TABS.find((t) => t.id === activeTab)?.icon || Shield}
            action={
              <Button size="sm" onClick={() => setMessage(`Saved changes in ${TABS.find((t) => t.id === activeTab)?.label}.`)} className="h-8 bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs">
                + Create Rule
              </Button>
            }
          />
          <CardContent className="space-y-2.5 text-xs">
            {activeTab === 'identity' && [
              ['Super Admin Role', '3 users • MFA Enforced • Full Platform Access', 'Active'],
              ['Manager Role', '18 users • MFA Enforced • Tenant & Billing Scope', 'Active'],
              ['Standard Users', '219 users • SSO / Password • Read/Write Scope', 'Active'],
            ].map(([r, d, s]) => (
              <div key={r} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                <div><div className="font-semibold text-slate-900">{r}</div><div className="text-slate-500">{d}</div></div>
                <StatusPill status={s} />
              </div>
            ))}
            {activeTab === 'data' && [
              ['Database Encryption at Rest', 'AES-256 KMS Managed Keys', 'Compliant'],
              ['TLS 1.3 In-Transit Encryption', 'Enforced across all APIs and portals', 'Compliant'],
              ['PII Field Masking', 'Masked in audit logs and exports', 'Compliant'],
            ].map(([r, d, s]) => (
              <div key={r} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                <div><div className="font-semibold text-slate-900">{r}</div><div className="text-slate-500">{d}</div></div>
                <StatusPill status={s} />
              </div>
            ))}
            {(activeTab === 'policies' || activeTab === 'settings') && [
              ['Password Rotation Policy', 'Minimum 12 chars, rotated every 90 days', 'Active'],
              ['MFA Enforcement Policy', 'Mandatory TOTP / WebAuthn for all admins', 'Active'],
              ['Session Idle Timeout', 'Auto sign-out after 30 minutes of inactivity', 'Active'],
            ].map(([r, d, s]) => (
              <div key={r} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                <div><div className="font-semibold text-slate-900">{r}</div><div className="text-slate-500">{d}</div></div>
                <StatusPill status={s} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* 6 KPI Cards */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        <Card className="border-emerald-100 bg-gradient-to-br from-emerald-50/80 to-white shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Security Score</div>
              <div className="text-xl font-bold text-slate-900">96 / 100</div>
              <span className="inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 mt-0.5">↑ +2 (7 days)</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-purple-100 bg-gradient-to-br from-purple-50/70 to-white shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Active Users</div>
              <div className="text-xl font-bold text-slate-900">248</div>
              <div className="text-[10px] text-slate-500">(3 Admins, 245 Users)</div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">MFA Adoption</div>
              <div className="text-xl font-bold text-slate-900 flex items-center gap-1.5">
                98.8% <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Compliance Status</div>
              <div className="mt-1"><StatusPill status="Compliant" /></div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-100 bg-gradient-to-br from-amber-50/70 to-white shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Open Vulnerabilities</div>
              <div className="text-xl font-bold text-slate-900">2</div>
              <div className="text-[10px] text-slate-500">(1 High, 1 Medium)</div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-purple-100 bg-gradient-to-br from-purple-50/70 to-white shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Audit Events (24 hrs)</div>
              <div className="text-xl font-bold text-slate-900">4,562</div>
              <span className="inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 mt-0.5">↑ +12%</span>
            </div>
          </CardContent>
        </Card>
      </div>
      )}

      {/* Charts & Compliance Overview */}
      {(activeTab === 'overview' || activeTab === 'audit' || activeTab === 'compliance') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card className="lg:col-span-4 border-slate-200 shadow-sm">
            <SectionTitle title="Security Events (Last 7 Days)" icon={Lock} />
            <CardContent>
              <AreaLineChart
                uid="secevents"
                maxValue={1000}
                yTicks={['1,000', '800', '600', '400', '200', '0']}
                labels={['26 Nov', '27 Nov', '28 Nov', '29 Nov', '30 Nov', '01 Dec', '02 Dec']}
                series={[
                  { label: 'Login Events', color: '#6d19e8', values: [640, 620, 740, 680, 700, 910, 780] },
                  { label: 'Access Changes', color: '#0ea5e9', values: [400, 340, 420, 390, 380, 520, 450] },
                  { label: 'Security Alerts', color: '#22c55e', values: [120, 90, 140, 110, 100, 210, 180] },
                ]}
              />
            </CardContent>
          </Card>

          <Card className="lg:col-span-4 border-slate-200 shadow-sm">
            <SectionTitle title="Access Control Summary" icon={Users} />
            <CardContent>
              <DonutChart
                centerValue="248"
                centerLabel="Users"
                segments={[
                  { label: 'Standard Users', valueText: '219 (88.3%)', percent: 88.3, color: '#6d19e8' },
                  { label: 'Managers', valueText: '18 (7.3%)', percent: 7.3, color: '#0ea5e9' },
                  { label: 'External/Partner', valueText: '8 (3.2%)', percent: 3.2, color: '#eab308' },
                  { label: 'Administrators', valueText: '3 (1.2%)', percent: 1.2, color: '#22c55e' },
                ]}
              />
            </CardContent>
          </Card>

          <Card className="lg:col-span-4 border-slate-200 shadow-sm">
            <SectionTitle title="Compliance Overview" icon={Award} />
            <CardContent className="space-y-2.5 text-xs">
              {[
                { name: 'ISO 27001 (ISMS)', icon: Award },
                { name: 'GDPR (Data Privacy)', icon: Shield },
                { name: 'DPDP Act (India)', icon: Scale },
                { name: 'SOC 2 (Security Controls)', icon: Cloud },
              ].map((std) => {
                const Icon = std.icon;
                return (
                  <div key={std.name} className="flex items-center justify-between py-2 border-b last:border-0 border-slate-100">
                    <span className="flex items-center gap-2 font-medium text-slate-800">
                      <Icon className="h-4 w-4 text-[#6d19e8]" /> {std.name}
                    </span>
                    <StatusPill status="Compliant" />
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Alerts & Vulnerability Status */}
      {(activeTab === 'overview' || activeTab === 'vulns') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card className="lg:col-span-7 border-slate-200 shadow-sm">
            <SectionTitle
              title="Recent Security Alerts"
              icon={AlertTriangle}
              action={<button onClick={() => setActiveTab('audit')} className="text-xs font-semibold text-[#6d19e8] hover:underline cursor-pointer">View All →</button>}
            />
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-left">
                    <th className="py-2 font-semibold">Time</th>
                    <th className="py-2 font-semibold">Severity</th>
                    <th className="py-2 font-semibold">Event</th>
                    <th className="py-2 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['02 Dec, 11:24 AM', 'High', 'Multiple failed login attempts', '8 attempts from IP 103.76.21.5'],
                    ['02 Dec, 09:17 AM', 'Medium', 'Unusual access location', 'Login from new device (Chennai)'],
                    ['01 Dec, 10:05 PM', 'Low', 'Role permission change', '"Sales" role updated by Admin'],
                  ].map(([t, sev, ev, det], idx) => (
                    <tr key={idx} className="border-b last:border-0 border-slate-100">
                      <td className="py-2.5 text-slate-600 whitespace-nowrap">{t}</td>
                      <td className="py-2.5"><StatusPill status={sev} /></td>
                      <td className="py-2.5 font-semibold text-slate-900">{ev}</td>
                      <td className="py-2.5 text-slate-600">{det}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5 border-slate-200 shadow-sm">
            <SectionTitle title="Vulnerability & Patch Status" icon={Bug} />
            <CardContent className="flex items-center justify-between gap-4">
              <div className="flex-1 space-y-1.5 text-xs">
                {[
                  ['Total Scans (Last 30 days)', '12'],
                  ['Vulnerabilities Found', '2'],
                  ['Critical', '0'],
                  ['High', '1'],
                  ['Medium', '1'],
                  ['Low', '0'],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between border-b last:border-0 border-slate-100 pb-1">
                    <span className="text-slate-600">{k}</span>
                    <span className="font-semibold text-slate-900">{v}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-col items-center gap-2 shrink-0">
                <div
                  className="relative h-24 w-24 rounded-full"
                  style={{ background: 'conic-gradient(#22c55e 0% 98%, #e2e8f0 98% 100%)' }}
                >
                  <div className="absolute inset-3 rounded-full bg-white flex items-center justify-center">
                    <span className="text-lg font-bold text-slate-900">98%</span>
                  </div>
                </div>
                <span className="text-[11px] text-slate-500">Patches Up to Date</span>
                <Button variant="outline" size="sm" onClick={() => setMessage('Security vulnerability scan initiated across all nodes.')} className="h-7 text-xs border-purple-200 text-[#6d19e8]">
                  <Search className="h-3 w-3 mr-1" /> Run Security Scan
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Bottom Row: Security Policies & Quick Actions */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7 border-slate-200 shadow-sm">
          <SectionTitle title="Security Policies (Key)" icon={FileText} />
          <CardContent className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center text-[11px]">
            {[
              ['Password Policy', '(Strong & Rotated)'],
              ['MFA Policy', '(Enforced)'],
              ['Access Control', '(Role-Based)'],
              ['Session Policy', '(Timeout: 30 min)'],
              ['Data Encryption', '(At Rest & In Transit)'],
            ].map(([title, sub]) => (
              <div key={title} className="rounded-xl border border-slate-200 p-3 bg-slate-50/70">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 mx-auto mb-1.5" />
                <div className="font-bold text-slate-800">{title}</div>
                <div className="text-slate-500 mt-0.5">{sub}</div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 border-slate-200 shadow-sm">
          <SectionTitle title="Quick Actions" icon={Zap} />
          <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[
              { label: 'Manage Users', icon: Users, tab: 'identity' as TabId },
              { label: 'Configure MFA', icon: KeyRound, tab: 'policies' as TabId },
              { label: 'Run Compliance Check', icon: ShieldCheck, tab: 'compliance' as TabId },
              { label: 'View Audit Logs', icon: Settings, tab: 'audit' as TabId },
            ].map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.label}
                  onClick={() => { setActiveTab(act.tab); setMessage(`Opened ${act.label}.`); }}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-slate-200 p-3 text-center font-medium text-slate-700 hover:bg-purple-50 hover:text-[#6d19e8] hover:border-purple-200 cursor-pointer"
                >
                  <Icon className="h-4 w-4 text-[#6d19e8]" />
                  {act.label}
                </button>
              );
            })}
          </CardContent>
        </Card>
      </div>
      )}
    </div>
  );
}
