'use client';

import React, { useMemo, useState } from 'react';
import {
  FileText, List, UserCog, ShieldAlert, Database, Server, KeyRound,
  Calendar, Download, RefreshCw, Users, Shield, AlertTriangle,
  Filter, Search, ChevronRight, TrendingUp, PieChart,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  PageHeader, TenantSelector, TabBar, SectionTitle, FeedbackBanner,
  AreaLineChart, DonutChart, StatusPill,
} from '@/components/system-admin/SystemAdminPrimitives';

type TabId = 'overview' | 'activity' | 'admin' | 'security' | 'data' | 'system' | 'sessions';

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: FileText },
  { id: 'activity', label: 'Activity Logs', icon: List },
  { id: 'admin', label: 'Admin Logs', icon: UserCog },
  { id: 'security', label: 'Security Logs', icon: ShieldAlert },
  { id: 'data', label: 'Data Change Logs', icon: Database },
  { id: 'system', label: 'System Logs', icon: Server },
  { id: 'sessions', label: 'Login Sessions', icon: KeyRound },
];

const LOG_ENTRIES = [
  { ts: '02 Dec 2026, 11:42 AM', user: 'n.r.patnaik', role: 'Super Admin', action: 'Update', module: 'Tenant Management', details: 'Updated tenant plan from Basic to Pro', ip: '103.76.21.5', severity: 'Medium' },
  { ts: '02 Dec 2026, 11:20 AM', user: 'renu.bala', role: 'Admin', action: 'Create', module: 'User Management', details: "Created new user 'sales@abc.com'", ip: '103.76.21.5', severity: 'Low' },
  { ts: '02 Dec 2026, 10:58 AM', user: 'system', role: 'System', action: 'Config', module: 'Security Policy', details: 'MFA policy updated (Enforced)', ip: '-', severity: 'Medium' },
  { ts: '02 Dec 2026, 09:36 AM', user: 'team.lead', role: 'Manager', action: 'Delete', module: 'Reports', details: "Deleted custom report 'Old_Leads'", ip: '49.205.12.8', severity: 'High' },
  { ts: '01 Dec 2026, 07:18 PM', user: 'praveen.k', role: 'User', action: 'Login', module: 'Authentication', details: 'Successful login (Web)', ip: '49.205.12.8', severity: 'Low' },
];

export default function AuditLogsPage() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [userFilter, setUserFilter] = useState('All Users');
  const [eventFilter, setEventFilter] = useState('All Event Types');
  const [moduleFilter, setModuleFilter] = useState('All Modules');
  const [severityFilter, setSeverityFilter] = useState('All Severities');
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');

  const filteredLogs = useMemo(() => {
    return LOG_ENTRIES.filter((row) => {
      if (activeTab === 'admin' && row.role !== 'Super Admin' && row.role !== 'Admin') return false;
      if (activeTab === 'security' && row.module !== 'Security Policy' && row.module !== 'Authentication') return false;
      if (activeTab === 'data' && row.action !== 'Update' && row.action !== 'Delete') return false;
      if (activeTab === 'system' && row.role !== 'System') return false;
      if (activeTab === 'sessions' && row.action !== 'Login') return false;
      if (userFilter !== 'All Users' && row.user !== userFilter) return false;
      if (eventFilter !== 'All Event Types' && row.action !== eventFilter) return false;
      if (moduleFilter !== 'All Modules' && row.module !== moduleFilter) return false;
      if (severityFilter !== 'All Severities' && row.severity !== severityFilter) return false;
      return true;
    });
  }, [activeTab, userFilter, eventFilter, moduleFilter, severityFilter]);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      setMessage('Audit log stream synchronized.');
    }, 350);
  };

  const handleReset = () => {
    setUserFilter('All Users');
    setEventFilter('All Event Types');
    setModuleFilter('All Modules');
    setSeverityFilter('All Severities');
    setMessage('Filters reset to defaults.');
  };

  return (
    <div className="min-h-screen space-y-5 bg-slate-50/70 p-4 sm:p-5 lg:p-6">
      <PageHeader
        breadcrumbs={['System Administration', 'Audit Logs']}
        title="Audit Logs"
        subtitle="Track and review all system, user and admin activities for security, compliance and troubleshooting."
        icon={FileText}
        actions={
          <>
            <TenantSelector />
            <select className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm outline-none">
              <option>Last 7 Days</option>
              <option>Last 24 Hours</option>
              <option>Last 30 Days</option>
            </select>
            <Button variant="outline" size="sm" onClick={() => setMessage('Exported audit_logs.csv (18,642 entries).')} className="h-10 gap-1.5 border-purple-200 bg-white text-[#6d19e8]">
              <Download className="h-4 w-4" /> Export
            </Button>
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing} className="h-10 gap-1.5 border-purple-200 bg-white text-[#6d19e8]">
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
            </Button>
          </>
        }
      />

      <TabBar tabs={TABS} activeTab={activeTab} onChange={(t) => { setActiveTab(t); setMessage(''); }} />

      <FeedbackBanner message={message} onClose={() => setMessage('')} />

      {activeTab === 'overview' && (
        <>
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="border-purple-100 bg-gradient-to-br from-purple-50/80 to-white shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Total Events</div>
                <div className="text-xl font-bold text-slate-900">18,642</div>
              </div>
            </div>
            <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">↑ +12.4%</span>
          </CardContent>
        </Card>

        <Card className="border-emerald-100 bg-gradient-to-br from-emerald-50/80 to-white shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-11 w-11 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">User Activities</div>
              <div className="text-xl font-bold text-slate-900">12,304 <span className="text-xs font-normal text-slate-500">(66.0%)</span></div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-purple-100 bg-gradient-to-br from-purple-50/80 to-white shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-11 w-11 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
              <UserCog className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Admin Activities</div>
              <div className="text-xl font-bold text-slate-900">2,138 <span className="text-xs font-normal text-slate-500">(11.5%)</span></div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-sky-100 bg-gradient-to-br from-sky-50/80 to-white shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-11 w-11 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Security Events</div>
              <div className="text-xl font-bold text-slate-900">3,460 <span className="text-xs font-normal text-slate-500">(18.6%)</span></div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-rose-100 bg-gradient-to-br from-rose-50/80 to-white shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Critical Events</div>
                <div className="text-xl font-bold text-slate-900">48</div>
              </div>
            </div>
            <span className="rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">↑ +50.0%</span>
          </CardContent>
        </Card>
      </div>

      {/* Middle Row (on Overview) */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card className="lg:col-span-4 border-slate-200 shadow-sm">
            <SectionTitle title="Activity Trend" icon={TrendingUp} />
            <CardContent>
              <AreaLineChart
                uid="audit"
                maxValue={3000}
                yTicks={['3,000', '2,500', '2,000', '1,500', '1,000', '500', '0']}
                labels={['26 Nov', '27 Nov', '28 Nov', '29 Nov', '30 Nov', '01 Dec', '02 Dec']}
                series={[
                  { label: 'All Activities', color: '#6d19e8', values: [1520, 1540, 1920, 1760, 1910, 2520, 2120] },
                  { label: 'User', color: '#0ea5e9', values: [980, 950, 1180, 1140, 1120, 1510, 1260] },
                  { label: 'Admin', color: '#22c55e', values: [360, 380, 520, 480, 560, 810, 740] },
                  { label: 'Security', color: '#eab308', values: [180, 210, 220, 140, 230, 320, 280] },
                ]}
              />
            </CardContent>
          </Card>

          <Card className="lg:col-span-5 border-slate-200 shadow-sm">
            <SectionTitle title="Event Type Distribution" icon={PieChart} />
            <CardContent>
              <DonutChart
                centerValue="18,642"
                centerLabel="Events"
                segments={[
                  { label: 'Login / Access', valueText: '4,982 (26.7%)', percent: 26.7, color: '#6d19e8' },
                  { label: 'Create / Update', valueText: '6,210 (33.3%)', percent: 33.3, color: '#0ea5e9' },
                  { label: 'Delete / Remove', valueText: '1,286 (6.9%)', percent: 6.9, color: '#22c55e' },
                  { label: 'Configuration', valueText: '1,044 (5.6%)', percent: 5.6, color: '#eab308' },
                  { label: 'Security / Policy', valueText: '3,460 (18.6%)', percent: 18.6, color: '#f43f5e' },
                  { label: 'Other', valueText: '1,660 (8.9%)', percent: 8.9, color: '#94a3b8' },
                ]}
              />
            </CardContent>
          </Card>

          <Card className="lg:col-span-3 border-slate-200 shadow-sm">
            <SectionTitle
              title="Filters"
              icon={Filter}
              action={<button onClick={handleReset} className="text-xs font-medium text-[#6d19e8] hover:underline cursor-pointer">Reset</button>}
            />
            <CardContent className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">Time Period</span>
                <select className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs w-36">
                  <option>Last 7 Days</option>
                  <option>Last 24 Hours</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">User / Admin</span>
                <select value={userFilter} onChange={(e) => setUserFilter(e.target.value)} className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs w-36">
                  <option>All Users</option>
                  <option>n.r.patnaik</option>
                  <option>renu.bala</option>
                  <option>system</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">Event Type</span>
                <select value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs w-36">
                  <option>All Event Types</option>
                  <option>Update</option>
                  <option>Create</option>
                  <option>Config</option>
                  <option>Delete</option>
                  <option>Login</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">Module</span>
                <select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs w-36">
                  <option>All Modules</option>
                  <option>Tenant Management</option>
                  <option>User Management</option>
                  <option>Security Policy</option>
                  <option>Reports</option>
                  <option>Authentication</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">Severity</span>
                <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs w-36">
                  <option>All Severities</option>
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
              </div>
              <Button variant="outline" onClick={() => setMessage(`Showing ${filteredLogs.length} matching log entries.`)} className="w-full h-9 text-xs border-purple-200 text-[#6d19e8] mt-1">
                <Search className="h-3.5 w-3.5 mr-1.5" /> Apply Filters
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-9 border-slate-200 shadow-sm">
          <SectionTitle
            title="Audit Log Entries (18,642)"
            icon={FileText}
            action={<button onClick={() => setActiveTab('activity')} className="text-xs font-semibold text-[#6d19e8] hover:underline cursor-pointer">View All Logs →</button>}
          />
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-left">
                  <th className="py-2 font-semibold">Timestamp ↓</th>
                  <th className="py-2 font-semibold">User</th>
                  <th className="py-2 font-semibold">Role</th>
                  <th className="py-2 font-semibold">Action</th>
                  <th className="py-2 font-semibold">Module / Resource</th>
                  <th className="py-2 font-semibold">Details</th>
                  <th className="py-2 font-semibold">IP Address</th>
                  <th className="py-2 font-semibold">Severity</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((row, idx) => (
                  <tr key={idx} className="border-b last:border-0 border-slate-100 hover:bg-slate-50">
                    <td className="py-2.5 text-slate-600 whitespace-nowrap">{row.ts}</td>
                    <td className="py-2.5 font-semibold text-slate-900">{row.user}</td>
                    <td className="py-2.5 text-slate-600">{row.role}</td>
                    <td className="py-2.5"><StatusPill status={row.action} /></td>
                    <td className="py-2.5 text-slate-700">{row.module}</td>
                    <td className="py-2.5 text-slate-700">{row.details}</td>
                    <td className="py-2.5 text-slate-500">{row.ip}</td>
                    <td className="py-2.5"><StatusPill status={row.severity} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3 border-slate-200 shadow-sm">
          <SectionTitle title="Quick Reports" icon={List} />
          <CardContent className="space-y-2 text-xs">
            {[
              { label: 'User Activity Report', tab: 'activity' as TabId },
              { label: 'Admin Activity Report', tab: 'admin' as TabId },
              { label: 'Security Events Report', tab: 'security' as TabId },
              { label: 'Data Changes Report', tab: 'data' as TabId },
            ].map((rep) => (
              <button
                key={rep.label}
                onClick={() => { setActiveTab(rep.tab); setMessage(`Opened ${rep.label}.`); }}
                className="w-full flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 hover:bg-purple-50 hover:border-purple-200 hover:text-[#6d19e8] cursor-pointer"
              >
                <span className="font-medium">{rep.label}</span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
        </>
      )}

      {activeTab !== 'overview' && (
        <Card className="border-slate-200 shadow-sm">
          <SectionTitle
            title={`${TABS.find((t) => t.id === activeTab)?.label || 'Logs'} (${filteredLogs.length})`}
            icon={TABS.find((t) => t.id === activeTab)?.icon || FileText}
          />
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-left">
                  <th className="py-2 font-semibold">Timestamp ↓</th>
                  <th className="py-2 font-semibold">User</th>
                  <th className="py-2 font-semibold">Role</th>
                  <th className="py-2 font-semibold">Action</th>
                  <th className="py-2 font-semibold">Module / Resource</th>
                  <th className="py-2 font-semibold">Details</th>
                  <th className="py-2 font-semibold">IP Address</th>
                  <th className="py-2 font-semibold">Severity</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((row, idx) => (
                  <tr key={idx} className="border-b last:border-0 border-slate-100 hover:bg-slate-50">
                    <td className="py-2.5 text-slate-600 whitespace-nowrap">{row.ts}</td>
                    <td className="py-2.5 font-semibold text-slate-900">{row.user}</td>
                    <td className="py-2.5 text-slate-600">{row.role}</td>
                    <td className="py-2.5"><StatusPill status={row.action} /></td>
                    <td className="py-2.5 text-slate-700">{row.module}</td>
                    <td className="py-2.5 text-slate-700">{row.details}</td>
                    <td className="py-2.5 text-slate-500">{row.ip}</td>
                    <td className="py-2.5"><StatusPill status={row.severity} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
