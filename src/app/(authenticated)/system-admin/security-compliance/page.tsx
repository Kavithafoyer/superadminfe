
'use client';

import React, { useMemo, useState } from 'react';
import {
  ShieldCheck, Lock, KeyRound, CheckCircle2, AlertTriangle,
  FileText, Users, Search, Settings, Database, Activity,
  Fingerprint, Eye, Clock, RefreshCw, Download,
  ShieldAlert, UserCog, ChevronRight, ScanSearch,
  Bell, X, Check, ArrowUpRight, Server, SlidersHorizontal
} from 'lucide-react';

import {
  Card, CardContent, CardHeader, CardTitle
} from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type SecurityTab =
  | 'Overview'
  | 'Access & Identity'
  | 'Data Protection'
  | 'Security Policies'
  | 'Compliance'
  | 'Audit & Monitoring'
  | 'Vulnerabilities'
  | 'Settings';

type SecurityAlert = {
  id: number;
  time: string;
  severity: 'High' | 'Medium' | 'Low';
  event: string;
  details: string;
  status: 'Open' | 'Resolved';
};

// --------------------------------------------------
// NAVIGATION
// --------------------------------------------------

const TABS: { label: SecurityTab; icon: React.ElementType }[] = [
  { label: 'Overview', icon: ShieldCheck },
  { label: 'Access & Identity', icon: Users },
  { label: 'Data Protection', icon: Database },
  { label: 'Security Policies', icon: ShieldCheck },
  { label: 'Compliance', icon: FileText },
  { label: 'Audit & Monitoring', icon: Activity },
  { label: 'Vulnerabilities', icon: AlertTriangle },
  { label: 'Settings', icon: Settings },
];

// --------------------------------------------------
// SAMPLE DATA
// --------------------------------------------------

const INITIAL_ALERTS: SecurityAlert[] = [
  {
    id: 1,
    time: '02 Dec, 11:24 AM',
    severity: 'High',
    event: 'Multiple failed login attempts',
    details: '8 attempts from IP 103.76.21.5',
    status: 'Open',
  },
  {
    id: 2,
    time: '02 Dec, 09:17 AM',
    severity: 'Medium',
    event: 'Unusual access location',
    details: 'Login from new device (Chennai)',
    status: 'Open',
  },
  {
    id: 3,
    time: '01 Dec, 10:05 PM',
    severity: 'Low',
    event: 'Role permission change',
    details: '"Sales" role updated by Admin',
    status: 'Resolved',
  },
];

const EVENT_DATA = [
  { date: '26 Nov', login: 650, access: 400, alerts: 100 },
  { date: '27 Nov', login: 630, access: 330, alerts: 90 },
  { date: '28 Nov', login: 750, access: 400, alerts: 130 },
  { date: '29 Nov', login: 690, access: 380, alerts: 110 },
  { date: '30 Nov', login: 710, access: 390, alerts: 120 },
  { date: '01 Dec', login: 950, access: 520, alerts: 200 },
  { date: '02 Dec', login: 790, access: 450, alerts: 180 },
];

const COMPLIANCE_ITEMS = [
  'ISO 27001 (ISMS)',
  'GDPR (Data Privacy)',
  'DPDP Act (India)',
  'SOC 2 (Security Controls)',
];

const POLICIES = [
  {
    name: 'Password Policy',
    description: 'Strong & Rotated',
    icon: Lock,
  },
  {
    name: 'MFA Policy',
    description: 'Enforced',
    icon: Fingerprint,
  },
  {
    name: 'Access Control',
    description: 'Role-Based',
    icon: UserCog,
  },
  {
    name: 'Session Policy',
    description: 'Timeout: 30 min',
    icon: Clock,
  },
  {
    name: 'Data Encryption',
    description: 'At Rest & In Transit',
    icon: Database,
  },
];

const ROLES = [
  { name: 'Administrators', count: 3, percentage: '1.2%', color: 'bg-purple-600' },
  { name: 'Managers', count: 18, percentage: '7.3%', color: 'bg-sky-500' },
  { name: 'Standard Users', count: 219, percentage: '88.3%', color: 'bg-emerald-500' },
  { name: 'External/Partner', count: 8, percentage: '3.2%', color: 'bg-amber-400' },
];

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function severityStyle(severity: SecurityAlert['severity']) {
  const styles = {
    High: 'bg-rose-100 text-rose-700',
    Medium: 'bg-amber-100 text-amber-700',
    Low: 'bg-sky-100 text-sky-700',
  };

  return styles[severity];
}

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function SecurityCompliancePage() {
  const [activeTab, setActiveTab] = useState<SecurityTab>('Overview');

  const [alerts, setAlerts] = useState(INITIAL_ALERTS);

  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('All');

  const [scanRunning, setScanRunning] = useState(false);
  const [scanCompleted, setScanCompleted] = useState(false);

  const [policies, setPolicies] = useState(
    POLICIES.map(policy => ({ ...policy, enabled: true }))
  );

  const [settings, setSettings] = useState({
    mfa: true,
    encryption: true,
    sessionTimeout: true,
    loginAlerts: true,
  });

  // FILTER ALERTS

  const filteredAlerts = useMemo(() => {
    return alerts.filter(alert => {
      const matchesSearch =
        `${alert.event} ${alert.details}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesSeverity =
        severityFilter === 'All' ||
        alert.severity === severityFilter;

      return matchesSearch && matchesSeverity;
    });
  }, [alerts, search, severityFilter]);

  // RUN SECURITY SCAN

  const runSecurityScan = () => {
    if (scanRunning) return;

    setScanRunning(true);
    setScanCompleted(false);

    // Demo simulation only. Replace with your security scan API.
    window.setTimeout(() => {
      setScanRunning(false);
      setScanCompleted(true);
    }, 1500);
  };

  // RESOLVE ALERT

  const resolveAlert = (id: number) => {
    setAlerts(prev =>
      prev.map(alert =>
        alert.id === id
          ? { ...alert, status: 'Resolved' }
          : alert
      )
    );
  };

  // TOGGLE POLICY

  const togglePolicy = (name: string) => {
    setPolicies(prev =>
      prev.map(policy =>
        policy.name === name
          ? { ...policy, enabled: !policy.enabled }
          : policy
      )
    );
  };

  // TOGGLE SETTINGS

  const toggleSetting = (key: keyof typeof settings) => {
    setSettings(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // EXPORT SECURITY ALERTS

  const exportAlerts = () => {
    const headers = ['Time', 'Severity', 'Event', 'Details', 'Status'];

    const rows = filteredAlerts.map(alert => [
      alert.time,
      alert.severity,
      alert.event,
      alert.details,
      alert.status,
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row =>
        row.map(value =>
          `"${String(value).replace(/"/g, '""')}"`
        ).join(',')
      ),
    ].join('\n');

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'Pegatto-Security-Alerts.csv';
    link.click();

    URL.revokeObjectURL(url);
  };

  // --------------------------------------------------
  // PAGE HEADER
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-[#f8f8fc] p-4 sm:p-5 lg:p-6 space-y-5">

      <div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>System Administration</span>
          <ChevronRight className="h-3 w-3" />
          <span className="font-semibold text-slate-900">
            Security & Compliance
          </span>
        </div>

        <div className="flex items-center gap-3 mt-3">

          <div className="rounded-xl bg-purple-100 p-2.5 text-[#6815df]">
            <ShieldCheck className="h-6 w-6" />
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Security & Compliance
            </h1>

            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Manage security controls, access policies, data protection and regulatory compliance.
            </p>
          </div>

        </div>
      </div>

      {/* --------------------------------------------------
          MAIN NAVIGATION
      -------------------------------------------------- */}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5">

        <div className="flex min-w-max gap-1">

          {TABS.map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.label;

            return (
              <button
                key={tab.label}
                onClick={() => setActiveTab(tab.label)}
                className={`flex items-center gap-2 rounded-lg px-4 py-3 text-xs sm:text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#5815ed] text-white shadow-md'
                    : 'text-slate-600 hover:bg-purple-50 hover:text-purple-700'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}

        </div>
      </div>

      {/* --------------------------------------------------
          OVERVIEW
      -------------------------------------------------- */}

      {activeTab === 'Overview' && (
        <div className="space-y-5">

          {/* KPI CARDS */}

          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">

            {[
              {
                label: 'Security Score',
                value: '96/100',
                sub: '↑ +2 (7 days)',
                icon: ShieldCheck,
                bg: 'bg-emerald-50',
                color: 'text-emerald-600',
              },
              {
                label: 'Active Users',
                value: '248',
                sub: '3 Admins, 245 Users',
                icon: Users,
                bg: 'bg-white',
                color: 'text-purple-600',
              },
              {
                label: 'MFA Adoption',
                value: '98.8%',
                sub: 'User protection',
                icon: KeyRound,
                bg: 'bg-white',
                color: 'text-purple-600',
              },
              {
                label: 'Compliance Status',
                value: 'Compliant',
                sub: 'All key frameworks',
                icon: CheckCircle2,
                bg: 'bg-white',
                color: 'text-emerald-600',
              },
              {
                label: 'Open Vulnerabilities',
                value: '2',
                sub: '1 High, 1 Medium',
                icon: AlertTriangle,
                bg: 'bg-amber-50',
                color: 'text-amber-600',
              },
              {
                label: 'Audit Events (24 hrs)',
                value: '4,562',
                sub: '↑ +12%',
                icon: FileText,
                bg: 'bg-white',
                color: 'text-purple-600',
              },
            ].map(item => {
              const Icon = item.icon;

              return (
                <Card
                  key={item.label}
                  className={`${item.bg} border-slate-200 shadow-sm`}
                >
                  <CardContent className="p-3.5 space-y-1">

                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <Icon className={`h-4 w-4 ${item.color}`} />
                      <span>{item.label}</span>
                    </div>

                    <p className="text-lg sm:text-xl font-bold text-slate-900">
                      {item.value}
                    </p>

                    <p className="text-[10px] text-slate-500">
                      {item.sub}
                    </p>

                  </CardContent>
                </Card>
              );
            })}

          </div>

          {/* SECURITY ANALYTICS */}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

            {/* SECURITY EVENTS */}

            <Card className="lg:col-span-4 border-slate-200 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Activity className="h-5 w-5 text-purple-600" />
                  Security Events (Last 7 Days)
                </CardTitle>
              </CardHeader>

              <CardContent>

                <div className="flex justify-end gap-3 text-[10px] mb-3">
                  <span className="flex items-center gap-1 text-purple-700">
                    <span className="h-2 w-2 rounded-full bg-purple-600" />
                    Events
                  </span>
                  <span className="flex items-center gap-1 text-sky-600">
                    <span className="h-2 w-2 rounded-full bg-sky-500" />
                    Access
                  </span>
                  <span className="flex items-center gap-1 text-emerald-600">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Alerts
                  </span>
                </div>

                <div className="h-40 flex items-end justify-between gap-2 border-b border-slate-200 px-1">

                  {EVENT_DATA.map(item => (
                    <div
                      key={item.date}
                      className="flex-1 h-full flex items-end justify-center gap-0.5"
                    >

                      <div
                        title={`Login: ${item.login}`}
                        className="w-full max-w-3 rounded-t bg-purple-600"
                        style={{ height: `${item.login / 1000 * 100}%` }}
                      />

                      <div
                        title={`Access: ${item.access}`}
                        className="w-full max-w-3 rounded-t bg-sky-500"
                        style={{ height: `${item.access / 1000 * 100}%` }}
                      />

                      <div
                        title={`Alerts: ${item.alerts}`}
                        className="w-full max-w-3 rounded-t bg-emerald-500"
                        style={{ height: `${item.alerts / 1000 * 100}%` }}
                      />

                    </div>
                  ))}

                </div>

                <div className="flex justify-between text-[9px] text-slate-500 mt-2">
                  {EVENT_DATA.map(item => (
                    <span key={item.date}>{item.date}</span>
                  ))}
                </div>

              </CardContent>
            </Card>

            {/* ACCESS CONTROL */}

            <Card className="lg:col-span-4 border-slate-200 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Users className="h-5 w-5 text-purple-600" />
                  Access Control Summary
                </CardTitle>
              </CardHeader>

              <CardContent className="flex flex-col sm:flex-row items-center gap-5">

                <div className="relative h-36 w-36 shrink-0 rounded-full"
                  style={{
                    background: 'conic-gradient(#7c3aed 0% 1.2%, #0ea5e9 1.2% 8.5%, #16a34a 8.5% 96.8%, #facc15 96.8% 100%)',
                  }}
                >
                  <div className="absolute inset-4 rounded-full bg-white flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-slate-900">248</span>
                    <span className="text-xs text-slate-500">Users</span>
                  </div>
                </div>

                <div className="flex-1 w-full space-y-3">

                  {ROLES.map(role => (
                    <div
                      key={role.name}
                      className="flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span className="flex items-center gap-2 text-slate-600">
                        <span className={`h-2.5 w-2.5 rounded-sm ${role.color}`} />
                        {role.name}
                      </span>

                      <span className="font-semibold text-slate-800 whitespace-nowrap">
                        {role.count} ({role.percentage})
                      </span>
                    </div>
                  ))}

                </div>

              </CardContent>
            </Card>

            {/* COMPLIANCE OVERVIEW */}

            <Card className="lg:col-span-4 border-slate-200 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <FileText className="h-5 w-5 text-purple-600" />
                  Compliance Overview
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-2.5">

                {COMPLIANCE_ITEMS.map(item => (
                  <div
                    key={item}
                    className="flex items-center justify-between gap-2 py-2 border-b border-slate-100 last:border-0"
                  >
                    <span className="text-xs font-medium text-slate-700">
                      {item}
                    </span>

                    <Badge className="bg-emerald-100 text-emerald-700 border-0 whitespace-nowrap">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Compliant
                    </Badge>
                  </div>
                ))}

              </CardContent>
            </Card>

          </div>

          {/* SECURITY ALERTS + VULNERABILITIES */}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

            {/* RECENT ALERTS */}

            <Card className="lg:col-span-7 border-slate-200 shadow-sm">

              <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

                <CardTitle className="flex items-center gap-2 text-sm">
                  <Bell className="h-5 w-5 text-purple-600" />
                  Recent Security Alerts
                </CardTitle>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab('Audit & Monitoring')}
                  className="text-purple-700 text-xs"
                >
                  View All <ChevronRight className="h-3.5 w-3.5" />
                </Button>

              </CardHeader>

              <CardContent className="space-y-3">

                <div className="flex flex-col sm:flex-row gap-2">

                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />

                    <input
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      placeholder="Search security alerts..."
                      className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-purple-400"
                    />
                  </div>

                  <select
                    value={severityFilter}
                    onChange={e => setSeverityFilter(e.target.value)}
                    className="h-9 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-purple-400"
                  >
                    <option value="All">All Severities</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>

                </div>

                <div className="overflow-x-auto">

                  <table className="w-full min-w-[600px] text-left text-xs">

                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-3 pr-3">Time</th>
                        <th className="py-3 pr-3">Severity</th>
                        <th className="py-3 pr-3">Event</th>
                        <th className="py-3 pr-3">Details</th>
                        <th className="py-3">Status</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">

                      {filteredAlerts.map(alert => (
                        <tr key={alert.id} className="hover:bg-purple-50/40">

                          <td className="py-3 pr-3 whitespace-nowrap text-slate-500">
                            {alert.time}
                          </td>

                          <td className="py-3 pr-3">
                            <Badge className={`${severityStyle(alert.severity)} border-0`}>
                              {alert.severity}
                            </Badge>
                          </td>

                          <td className="py-3 pr-3 font-medium text-slate-800">
                            {alert.event}
                          </td>

                          <td className="py-3 pr-3 text-slate-500">
                            {alert.details}
                          </td>

                          <td className="py-3">
                            {alert.status === 'Open' ? (
                              <button
                                onClick={() => resolveAlert(alert.id)}
                                className="text-purple-700 hover:underline"
                              >
                                Resolve
                              </button>
                            ) : (
                              <Badge className="bg-emerald-100 text-emerald-700 border-0">
                                Resolved
                              </Badge>
                            )}
                          </td>

                        </tr>
                      ))}

                      {filteredAlerts.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-slate-500">
                            No security alerts found.
                          </td>
                        </tr>
                      )}

                    </tbody>

                  </table>

                </div>

              </CardContent>
            </Card>

            {/* VULNERABILITY STATUS */}

            <Card className="lg:col-span-5 border-slate-200 shadow-sm">

              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <ShieldAlert className="h-5 w-5 text-purple-600" />
                  Vulnerability & Patch Status
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">

                <div className="flex items-center gap-4">

                  <div className="flex-1 space-y-3">

                    {[
                      ['Total Scans (Last 30 days)', '12'],
                      ['Vulnerabilities Found', '2'],
                      ['Critical', '0'],
                      ['High', '1'],
                      ['Medium', '1'],
                      ['Low', '0'],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="flex justify-between gap-2 text-xs"
                      >
                        <span className="text-slate-600">{label}</span>
                        <span className="font-bold text-slate-800">{value}</span>
                      </div>
                    ))}

                  </div>

                  <div className="flex flex-col items-center gap-2">

                    <div className="relative h-24 w-24 rounded-full border-[9px] border-emerald-500 flex items-center justify-center">
                      <span className="text-lg font-bold text-slate-900">98%</span>
                    </div>

                    <span className="text-[10px] font-semibold text-slate-500">
                      Patches Up to Date
                    </span>

                  </div>

                </div>

                <Button
                  onClick={runSecurityScan}
                  disabled={scanRunning}
                  className="w-full bg-[#5815ed] hover:bg-[#4710c9] gap-2"
                >
                  <ScanSearch className={`h-4 w-4 ${scanRunning ? 'animate-pulse' : ''}`} />

                  {scanRunning
                    ? 'Scanning...'
                    : scanCompleted
                      ? 'Scan Completed'
                      : 'Run Security Scan'}
                </Button>

                {scanCompleted && (
                  <div className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    Demo scan completed successfully.
                  </div>
                )}

              </CardContent>

            </Card>

          </div>

          {/* SECURITY POLICIES + QUICK ACTIONS */}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

            {/* SECURITY POLICIES */}

            <Card className="lg:col-span-7 border-slate-200 shadow-sm">

              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Lock className="h-5 w-5 text-purple-600" />
                  Security Policies (Key)
                </CardTitle>
              </CardHeader>

              <CardContent className="grid grid-cols-2 sm:grid-cols-5 gap-2">

                {policies.map(policy => {
                  const Icon = policy.icon;

                  return (
                    <button
                      key={policy.name}
                      onClick={() => togglePolicy(policy.name)}
                      className={`rounded-xl border p-3 text-center transition-all ${
                        policy.enabled
                          ? 'border-slate-200 bg-slate-50 hover:border-purple-300'
                          : 'border-rose-200 bg-rose-50'
                      }`}
                    >

                      {policy.enabled ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 mx-auto mb-2" />
                      ) : (
                        <X className="h-5 w-5 text-rose-500 mx-auto mb-2" />
                      )}

                      <Icon className="h-4 w-4 text-purple-600 mx-auto mb-1" />

                      <p className="text-[11px] font-semibold text-slate-800">
                        {policy.name}
                      </p>

                      <p className="text-[9px] text-slate-500 mt-1">
                        {policy.enabled ? policy.description : 'Disabled'}
                      </p>

                    </button>
                  );
                })}

              </CardContent>
            </Card>

            {/* QUICK ACTIONS */}

            <Card className="lg:col-span-5 border-slate-200 shadow-sm">

              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Activity className="h-5 w-5 text-purple-600" />
                  Quick Actions
                </CardTitle>
              </CardHeader>

              <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-2">

                {[
                  {
                    label: 'Manage Users',
                    icon: Users,
                    tab: 'Access & Identity' as SecurityTab,
                  },
                  {
                    label: 'Configure MFA',
                    icon: KeyRound,
                    tab: 'Security Policies' as SecurityTab,
                  },
                  {
                    label: 'Run Compliance Check',
                    icon: ShieldCheck,
                    tab: 'Compliance' as SecurityTab,
                  },
                  {
                    label: 'View Audit Logs',
                    icon: FileText,
                    tab: 'Audit & Monitoring' as SecurityTab,
                  },
                ].map(action => {
                  const Icon = action.icon;

                  return (
                    <button
                      key={action.label}
                      onClick={() => setActiveTab(action.tab)}
                      className="min-h-24 rounded-xl border border-slate-200 bg-white hover:border-purple-400 hover:bg-purple-50 transition-all flex flex-col items-center justify-center gap-2 p-2"
                    >
                      <Icon className="h-6 w-6 text-purple-600" />
                      <span className="text-[10px] sm:text-xs font-semibold text-slate-700 text-center">
                        {action.label}
                      </span>
                    </button>
                  );
                })}

              </CardContent>
            </Card>

          </div>

        </div>
      )}

      {/* --------------------------------------------------
          ACCESS & IDENTITY
      -------------------------------------------------- */}

      {activeTab === 'Access & Identity' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              ['Total Users', '248', Users],
              ['Administrators', '3', UserCog],
              ['MFA Enabled', '245', Fingerprint],
            ].map(([label, value, Icon]) => {
              const I = Icon as React.ElementType;

              return (
                <Card key={String(label)}>
                  <CardContent className="p-4 flex items-center gap-3">
                    <I className="h-7 w-7 text-purple-600" />
                    <div>
                      <p className="text-xl font-bold">{String(value)}</p>
                      <p className="text-xs text-slate-500">{String(label)}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Access & Identity Management</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px] text-xs text-left">
                  <thead className="bg-purple-50 text-slate-600">
                    <tr>
                      <th className="p-3">Role</th>
                      <th className="p-3">Users</th>
                      <th className="p-3">Percentage</th>
                      <th className="p-3">MFA Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {ROLES.map(role => (
                      <tr key={role.name}>
                        <td className="p-3 font-medium">{role.name}</td>
                        <td className="p-3">{role.count}</td>
                        <td className="p-3">{role.percentage}</td>
                        <td className="p-3">
                          <Badge className="bg-emerald-100 text-emerald-700 border-0">
                            Enabled
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

        </div>
      )}

      {/* --------------------------------------------------
          DATA PROTECTION
      -------------------------------------------------- */}

      {activeTab === 'Data Protection' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          {[
            ['Encryption at Rest', 'AES-256 encryption', true],
            ['Encryption in Transit', 'TLS protected communication', true],
            ['Automated Data Backup', 'Daily scheduled backups', true],
            ['Data Retention', 'Retention policy enabled', true],
            ['Data Access Monitoring', 'Monitor sensitive data access', true],
            ['Data Loss Prevention', 'Monitor unauthorized data transfers', false],
          ].map(([name, description, enabled]) => (
            <Card key={String(name)}>
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Database className="h-5 w-5 text-purple-600" />
                  <div>
                    <p className="text-sm font-semibold">{String(name)}</p>
                    <p className="text-xs text-slate-500">{String(description)}</p>
                  </div>
                </div>
                <Badge className={enabled
                  ? 'bg-emerald-100 text-emerald-700 border-0'
                  : 'bg-amber-100 text-amber-700 border-0'}>
                  {enabled ? 'Enabled' : 'Pending'}
                </Badge>
              </CardContent>
            </Card>
          ))}

        </div>
      )}

      {/* --------------------------------------------------
          SECURITY POLICIES
      -------------------------------------------------- */}

      {activeTab === 'Security Policies' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Security Policy Configuration</CardTitle>
          </CardHeader>

          <CardContent className="space-y-3">
            {policies.map(policy => (
              <div
                key={policy.name}
                className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3"
              >
                <div>
                  <p className="text-sm font-semibold">{policy.name}</p>
                  <p className="text-xs text-slate-500">{policy.description}</p>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => togglePolicy(policy.name)}
                  className={policy.enabled ? 'text-emerald-700' : 'text-rose-600'}
                >
                  {policy.enabled ? 'Enabled' : 'Disabled'}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* --------------------------------------------------
          COMPLIANCE
      -------------------------------------------------- */}

      {activeTab === 'Compliance' && (
        <div className="space-y-4">

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Regulatory Compliance</CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
              {COMPLIANCE_ITEMS.map(item => (
                <div
                  key={item}
                  className="flex items-center justify-between border-b border-slate-100 pb-3"
                >
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="h-5 w-5 text-emerald-600" />
                    <span className="text-sm font-semibold">{item}</span>
                  </div>

                  <Badge className="bg-emerald-100 text-emerald-700 border-0">
                    Compliant
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Compliance Actions</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button onClick={runSecurityScan} className="bg-purple-600 hover:bg-purple-700">
                <ScanSearch className="h-4 w-4 mr-2" />
                Run Compliance Check
              </Button>
              <Button variant="outline" onClick={exportAlerts}>
                <Download className="h-4 w-4 mr-2" />
                Export Security Records
              </Button>
            </CardContent>
          </Card>

        </div>
      )}

      {/* --------------------------------------------------
          AUDIT & MONITORING
      -------------------------------------------------- */}

      {activeTab === 'Audit & Monitoring' && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle className="text-sm">Audit & Monitoring Logs</CardTitle>
            <Button variant="outline" size="sm" onClick={exportAlerts}>
              <Download className="h-4 w-4 mr-2" />
              Export Logs
            </Button>
          </CardHeader>

          <CardContent className="space-y-3">

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search audit logs..."
                className="h-10 flex-1 rounded-lg border px-3 text-xs outline-none focus:border-purple-400"
              />

              <select
                value={severityFilter}
                onChange={e => setSeverityFilter(e.target.value)}
                className="h-10 rounded-lg border px-3 text-xs"
              >
                <option value="All">All Severities</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-xs text-left">
                <thead className="bg-purple-50 text-slate-600">
                  <tr>
                    <th className="p-3">Timestamp</th>
                    <th className="p-3">Severity</th>
                    <th className="p-3">Event</th>
                    <th className="p-3">Details</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {filteredAlerts.map(alert => (
                    <tr key={alert.id}>
                      <td className="p-3">{alert.time}</td>
                      <td className="p-3">
                        <Badge className={`${severityStyle(alert.severity)} border-0`}>
                          {alert.severity}
                        </Badge>
                      </td>
                      <td className="p-3 font-medium">{alert.event}</td>
                      <td className="p-3 text-slate-500">{alert.details}</td>
                      <td className="p-3">{alert.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </CardContent>
        </Card>
      )}

      {/* --------------------------------------------------
          VULNERABILITIES
      -------------------------------------------------- */}

      {activeTab === 'Vulnerabilities' && (
        <div className="space-y-4">

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ['Critical', '0', 'text-rose-600'],
              ['High', '1', 'text-orange-600'],
              ['Medium', '1', 'text-amber-600'],
              ['Low', '0', 'text-sky-600'],
            ].map(([label, value, color]) => (
              <Card key={label}>
                <CardContent className="p-4">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className={`text-2xl font-bold ${color}`}>{value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Vulnerability Scan Management</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-slate-500">
                Review security scan status and track vulnerabilities requiring remediation.
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">Last 30 Days</p>
                  <p className="text-xs text-slate-500">12 scans recorded (sample data)</p>
                </div>

                <Button
                  onClick={runSecurityScan}
                  disabled={scanRunning}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  <ScanSearch className="h-4 w-4 mr-2" />
                  {scanRunning ? 'Scanning...' : 'Run Security Scan'}
                </Button>
              </div>

              {scanCompleted && (
                <Badge className="bg-emerald-100 text-emerald-700 border-0">
                  Scan completed
                </Badge>
              )}
            </CardContent>
          </Card>

        </div>
      )}

      {/* --------------------------------------------------
          SETTINGS
      -------------------------------------------------- */}

      {activeTab === 'Settings' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Security Settings</CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">

            {[
              ['mfa', 'Multi-Factor Authentication', 'Require additional authentication for user login.'],
              ['encryption', 'Data Encryption', 'Enable encryption for sensitive business information.'],
              ['sessionTimeout', 'Session Timeout', 'Automatically expire inactive user sessions.'],
              ['loginAlerts', 'Login Alerts', 'Notify administrators about unusual login activity.'],
            ].map(([key, name, description]) => {
              const settingKey = key as keyof typeof settings;

              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4"
                >
                  <div>
                    <p className="text-sm font-semibold">{name}</p>
                    <p className="text-xs text-slate-500">{description}</p>
                  </div>

                  <button
                    onClick={() => toggleSetting(settingKey)}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                      settings[settingKey] ? 'bg-purple-600' : 'bg-slate-300'
                    }`}
                    aria-label={`Toggle ${name}`}
                    aria-pressed={settings[settingKey]}
                  >
                    <span
                      className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${
                        settings[settingKey] ? 'left-6' : 'left-1'
                      }`}
                    />
                  </button>

                </div>
              );
            })}

          </CardContent>
        </Card>
      )}

      {/* --------------------------------------------------
          FOOTER
      -------------------------------------------------- */}

      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-200 pt-4 text-[11px] text-slate-400">
        <span>Pegatto System Administration · Security & Compliance</span>
        <span>Sample dashboard data · Backend integration pending</span>
      </div>

    </div>
  );
}
