'use client';

import React, { useState } from 'react';
import {
  Database, HardDrive, Activity, BarChart3, CloudUpload, Bell,
  RefreshCw, Gauge, Clock, CheckCircle2, AlertTriangle, Zap,
  RotateCcw, Settings, Trash2, ListChecks,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  PageHeader, TenantSelector, TabBar, SectionTitle, FeedbackBanner,
  AreaLineChart, DonutChart, StatusPill,
} from '@/components/system-admin/SystemAdminPrimitives';

type TabId = 'overview' | 'db' | 'storage' | 'perf' | 'backups' | 'alerts';

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: Database },
  { id: 'db', label: 'Database Monitoring', icon: Database },
  { id: 'storage', label: 'Storage Monitoring', icon: HardDrive },
  { id: 'perf', label: 'Performance', icon: BarChart3 },
  { id: 'backups', label: 'Backups & Restore', icon: CloudUpload },
  { id: 'alerts', label: 'Alerts & Thresholds', icon: Bell },
];

export default function DatabaseStorageMonitoringPage() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      setMessage('Database & storage telemetry refreshed.');
    }, 350);
  };

  return (
    <div className="min-h-screen space-y-5 bg-slate-50/70 p-4 sm:p-5 lg:p-6">
      <PageHeader
        breadcrumbs={['System Administration', 'Database & Storage Monitoring']}
        title="Database & Storage Monitoring"
        subtitle="Monitor database health, performance, and storage usage across environments."
        icon={Database}
        actions={
          <>
            <TenantSelector />
            <select className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm outline-none">
              <option>Last 24 Hours</option>
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
            </select>
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing} className="h-10 gap-1.5 border-purple-200 bg-white text-[#6d19e8]">
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
            </Button>
          </>
        }
      />

      <TabBar tabs={TABS} activeTab={activeTab} onChange={(t) => { setActiveTab(t); setMessage(''); }} />

      <FeedbackBanner message={message} onClose={() => setMessage('')} />

      {activeTab === 'backups' && (
        <Card className="border-slate-200 shadow-sm">
          <SectionTitle title="Database Backups & Restore Snapshots" icon={CloudUpload} />
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-slate-200 text-slate-500 text-left"><th className="py-2">Snapshot</th><th className="py-2">Instance</th><th className="py-2">Size</th><th className="py-2">Created At</th><th className="py-2">Status</th></tr></thead>
              <tbody>
                {[
                  ['pg_prod_20261203_0200', 'Production (PostgreSQL 16.3)', '482 GB', '03 Dec 2026, 02:00 AM', 'Successful'],
                  ['pg_staging_20261202_0200', 'Staging (PostgreSQL 16.3)', '236 GB', '02 Dec 2026, 02:00 AM', 'Successful'],
                ].map(([snap, inst, sz, dt, st]) => (
                  <tr key={snap} className="border-b last:border-0 border-slate-100">
                    <td className="py-2.5 font-mono font-semibold text-slate-900">{snap}</td>
                    <td className="py-2.5 text-slate-700">{inst}</td>
                    <td className="py-2.5 text-slate-700">{sz}</td>
                    <td className="py-2.5 text-slate-600">{dt}</td>
                    <td className="py-2.5"><StatusPill status={st} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'alerts' && (
        <Card className="border-slate-200 shadow-sm">
          <SectionTitle
            title="Alert Thresholds & Notification Rules"
            icon={Bell}
            action={<Button size="sm" onClick={() => setMessage('Created new threshold alert rule.')} className="h-8 bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs">+ Create Threshold</Button>}
          />
          <CardContent className="space-y-2.5 text-xs">
            {[
              ['Storage Usage Warning', 'Trigger warning when mount exceeds 80%', 'Active'],
              ['CPU Utilization Critical', 'Trigger critical alert when DB CPU > 85% for 5 min', 'Active'],
              ['Connection Pool Limit', 'Alert when active connections exceed 700 / 1,000', 'Active'],
            ].map(([name, desc, st]) => (
              <div key={name} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                <div><div className="font-semibold text-slate-900">{name}</div><div className="text-slate-500">{desc}</div></div>
                <StatusPill status={st} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* KPI Row */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="border-purple-100 bg-gradient-to-br from-purple-50/70 to-white shadow-sm">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Database Size</div>
                <div className="text-xl font-bold text-slate-900">482 GB</div>
                <div className="text-[11px] text-slate-500">(74% of 650 GB)</div>
              </div>
            </div>
            <div className="h-2 rounded-full bg-purple-100 overflow-hidden">
              <div className="h-full bg-[#6d19e8] rounded-full" style={{ width: '74%' }} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
                <HardDrive className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Storage Used</div>
                <div className="text-xl font-bold text-slate-900">1.36 TB</div>
                <div className="text-[11px] text-slate-500">(68% of 2.00 TB)</div>
              </div>
            </div>
            <div className="h-2 rounded-full bg-purple-100 overflow-hidden">
              <div className="h-full bg-[#6d19e8] rounded-full" style={{ width: '68%' }} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-100 bg-gradient-to-br from-emerald-50/70 to-white shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-11 w-11 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">DB Health</div>
              <div className="mt-1"><StatusPill status="Healthy" /></div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-11 w-11 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">DB Uptime</div>
              <div className="text-2xl font-bold text-slate-900">99.95%</div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-11 w-11 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Last Backup</div>
              <div className="text-xs font-bold text-slate-900">03 Dec 2026, 02:00 AM</div>
              <div className="mt-1"><StatusPill status="Successful" /></div>
            </div>
          </CardContent>
        </Card>
      </div>
      )}

      {/* Charts Row */}
      {(activeTab === 'overview' || activeTab === 'perf') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card className="lg:col-span-4 border-slate-200 shadow-sm">
            <SectionTitle title="Database Performance" icon={Activity} />
            <CardContent>
              <AreaLineChart
                uid="dbperf"
                maxValue={100}
                yTicks={['100%', '80%', '60%', '40%', '20%', '0%']}
                labels={['12 AM', '3 AM', '6 AM', '9 AM', '12 PM', '3 PM', '6 PM', '9 PM']}
                series={[
                  { label: 'CPU', color: '#6d19e8', values: [60, 61, 63, 74, 77, 61, 68, 76] },
                  { label: 'Memory', color: '#0ea5e9', values: [40, 41, 42, 48, 50, 42, 44, 52] },
                  { label: 'Connections', color: '#22c55e', values: [20, 14, 15, 19, 24, 24, 21, 24] },
                ]}
              />
            </CardContent>
          </Card>

          <Card className="lg:col-span-4 border-slate-200 shadow-sm">
            <SectionTitle title="Storage Usage (by Type)" icon={HardDrive} />
            <CardContent>
              <DonutChart
                centerValue="1.36 TB"
                centerLabel="Used (68%)"
                segments={[
                  { label: 'Application Data', valueText: '680 GB (49.7%)', percent: 49.7, color: '#6d19e8' },
                  { label: 'Documents/Files', valueText: '320 GB (23.4%)', percent: 23.4, color: '#0ea5e9' },
                  { label: 'Backups', valueText: '240 GB (17.6%)', percent: 17.6, color: '#22c55e' },
                  { label: 'Logs', valueText: '96 GB (7.0%)', percent: 7.0, color: '#eab308' },
                  { label: 'Others', valueText: '24 GB (1.8%)', percent: 1.8, color: '#94a3b8' },
                ]}
              />
            </CardContent>
          </Card>

          <Card className="lg:col-span-4 border-slate-200 shadow-sm">
            <SectionTitle title="Key Statistics" icon={BarChart3} />
            <CardContent className="space-y-2 text-xs">
              {[
                ['Active DB Connections', '246 / 1,000'],
                ['Avg. Query Response Time', '68 ms'],
                ['Transactions (Last 24 hrs)', '8.42 Million'],
                ['DB IOPS (Read / Write)', '3,250 / 1,420'],
                ['Storage Growth (30 days)', '+7.8%'],
                ['Largest Table', 'tenant_activity_log (112 GB)'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b last:border-0 border-slate-100 pb-1.5">
                  <span className="text-slate-500">{k}</span>
                  <span className="font-semibold text-slate-900">{v}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Instances & Storage Overview */}
      {(activeTab === 'overview' || activeTab === 'db' || activeTab === 'storage') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card className="lg:col-span-5 border-slate-200 shadow-sm">
            <SectionTitle title="Database Instances" icon={Database} />
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-left">
                    <th className="py-2 font-semibold">Environment</th>
                    <th className="py-2 font-semibold">Engine</th>
                    <th className="py-2 font-semibold">Version</th>
                    <th className="py-2 font-semibold">Size</th>
                    <th className="py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['Production', 'PostgreSQL', '16.3', '482 GB'],
                    ['Staging', 'PostgreSQL', '16.3', '236 GB'],
                    ['Development', 'PostgreSQL', '16.3', '94 GB'],
                  ].map(([env, eng, ver, sz]) => (
                    <tr key={env} className="border-b last:border-0 border-slate-100">
                      <td className="py-2.5 font-semibold text-slate-900">{env}</td>
                      <td className="py-2.5 text-slate-700">{eng}</td>
                      <td className="py-2.5 text-slate-700">{ver}</td>
                      <td className="py-2.5 text-slate-700">{sz}</td>
                      <td className="py-2.5 text-emerald-600 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Healthy
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7 border-slate-200 shadow-sm">
            <SectionTitle title="Storage Overview" icon={HardDrive} />
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-left">
                    <th className="py-2 font-semibold">Storage Mount</th>
                    <th className="py-2 font-semibold">Total</th>
                    <th className="py-2 font-semibold">Used</th>
                    <th className="py-2 font-semibold">Free</th>
                    <th className="py-2 font-semibold">Usage</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['/data (DB)', '650 GB', '482 GB', '168 GB', 74],
                    ['/files (Tenant Data)', '1.00 TB', '680 GB', '320 GB', 68],
                    ['/backup', '300 GB', '240 GB', '60 GB', 80],
                    ['/logs', '50 GB', '24 GB', '26 GB', 48],
                  ].map(([m, tot, used, free, pct]) => (
                    <tr key={String(m)} className="border-b last:border-0 border-slate-100">
                      <td className="py-2.5 font-semibold text-slate-900">{m}</td>
                      <td className="py-2.5 text-slate-700">{tot}</td>
                      <td className="py-2.5 text-slate-700">{used}</td>
                      <td className="py-2.5 text-slate-700">{free}</td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="w-8 font-semibold text-slate-800">{pct}%</span>
                          <div className="h-2 w-28 rounded-full bg-purple-100 overflow-hidden">
                            <div className="h-full bg-[#6d19e8] rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Alerts & Quick Actions */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7 border-slate-200 shadow-sm">
          <SectionTitle title="Recent Alerts (Last 24 Hours)" icon={Bell} />
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-left">
                  <th className="py-2 font-semibold">Time</th>
                  <th className="py-2 font-semibold">Severity</th>
                  <th className="py-2 font-semibold">Message</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['03 Dec 2026, 11:42 PM', 'Warning', 'Storage usage on /backup is 80%', 'Open'],
                  ['03 Dec 2026, 06:18 PM', 'Info', 'DB connections crossed 70% (700/1,000)', 'Resolved'],
                  ['03 Dec 2026, 09:07 AM', 'Warning', 'Database size grew by 5% (459 GB → 482 GB)', 'Resolved'],
                ].map(([t, sev, msg, st], idx) => (
                  <tr key={idx} className="border-b last:border-0 border-slate-100">
                    <td className="py-2.5 text-slate-600">{t}</td>
                    <td className="py-2.5 font-medium text-slate-800 flex items-center gap-1">
                      <AlertTriangle className={`h-3.5 w-3.5 ${sev === 'Warning' ? 'text-amber-500' : 'text-sky-500'}`} />
                      {sev}
                    </td>
                    <td className="py-2.5 text-slate-700">{msg}</td>
                    <td className="py-2.5"><StatusPill status={st} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 border-slate-200 shadow-sm">
          <SectionTitle title="Quick Actions" icon={Zap} />
          <CardContent className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-[11px]">
            {[
              { label: 'Run Backup', icon: CloudUpload },
              { label: 'Restore', icon: RotateCcw },
              { label: 'Optimize DB', icon: Settings },
              { label: 'Reindex', icon: ListChecks },
              { label: 'Clean Logs', icon: Trash2 },
              { label: 'Manage Thresholds', icon: Bell },
            ].map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.label}
                  onClick={() => setMessage(`Action triggered: ${act.label}.`)}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-slate-200 p-2.5 text-center font-medium text-slate-700 hover:bg-purple-50 hover:text-[#6d19e8] hover:border-purple-200 cursor-pointer"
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
