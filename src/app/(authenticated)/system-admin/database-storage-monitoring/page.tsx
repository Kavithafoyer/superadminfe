
'use client';

import React, { useMemo, useState } from 'react';
import {
  Database, HardDrive, Activity, Clock, RefreshCw, Calendar,
  CheckCircle2, RotateCcw, List, Trash2, Bell, Server,
  Search, Download, AlertTriangle, ChevronRight, Zap,
  Gauge, Cloud, Settings, Play, ShieldCheck, X, Cpu,
  MemoryStick, ArrowUpRight, CircleCheck, CircleAlert,
  FileText, History, SlidersHorizontal
} from 'lucide-react';

import {
  Card, CardContent, CardHeader, CardTitle
} from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type Tab =
  | 'Overview'
  | 'Database Monitoring'
  | 'Storage Monitoring'
  | 'Performance'
  | 'Backups & Restore'
  | 'Alerts & Thresholds';

type Alert = {
  id: number;
  time: string;
  severity: 'Warning' | 'Info' | 'Critical';
  message: string;
  status: 'Open' | 'Resolved';
};

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const TABS: { name: Tab; icon: React.ElementType }[] = [
  { name: 'Overview', icon: Activity },
  { name: 'Database Monitoring', icon: Database },
  { name: 'Storage Monitoring', icon: HardDrive },
  { name: 'Performance', icon: Gauge },
  { name: 'Backups & Restore', icon: Cloud },
  { name: 'Alerts & Thresholds', icon: Bell },
];

const DATABASES = [
  { environment: 'Production', engine: 'PostgreSQL', version: '16.3', size: '482 GB', status: 'Healthy', connections: '246 / 1,000', uptime: '99.95%' },
  { environment: 'Staging', engine: 'PostgreSQL', version: '16.3', size: '236 GB', status: 'Healthy', connections: '112 / 500', uptime: '99.98%' },
  { environment: 'Development', engine: 'PostgreSQL', version: '16.3', size: '94 GB', status: 'Healthy', connections: '42 / 250', uptime: '99.99%' },
];

const STORAGE = [
  { mount: '/data (DB)', total: '650 GB', used: '482 GB', free: '168 GB', percent: 74 },
  { mount: '/files (Tenant Data)', total: '1.00 TB', used: '680 GB', free: '320 GB', percent: 68 },
  { mount: '/backup', total: '300 GB', used: '240 GB', free: '60 GB', percent: 80 },
  { mount: '/logs', total: '50 GB', used: '24 GB', free: '26 GB', percent: 48 },
];

const STORAGE_TYPES = [
  { label: 'Application Data', value: '680 GB', percent: 49.7, color: '#7c3aed' },
  { label: 'Documents/Files', value: '320 GB', percent: 23.4, color: '#0ea5e9' },
  { label: 'Backups', value: '240 GB', percent: 17.6, color: '#22c55e' },
  { label: 'Logs', value: '96 GB', percent: 7, color: '#facc15' },
  { label: 'Others', value: '24 GB', percent: 1.8, color: '#94a3b8' },
];

const PERFORMANCE = [
  { time: '12 AM', cpu: 60, memory: 40, connections: 20 },
  { time: '3 AM', cpu: 60, memory: 40, connections: 14 },
  { time: '6 AM', cpu: 63, memory: 45, connections: 15 },
  { time: '9 AM', cpu: 75, memory: 50, connections: 22 },
  { time: '12 PM', cpu: 77, memory: 42, connections: 25 },
  { time: '3 PM', cpu: 62, memory: 43, connections: 18 },
  { time: '6 PM', cpu: 68, memory: 44, connections: 20 },
  { time: '9 PM', cpu: 77, memory: 52, connections: 24 },
];

const INITIAL_ALERTS: Alert[] = [
  {
    id: 1,
    time: '03 Dec 2026, 11:42 PM',
    severity: 'Warning',
    message: 'Storage usage on /backup is 80%',
    status: 'Open',
  },
  {
    id: 2,
    time: '03 Dec 2026, 06:18 PM',
    severity: 'Info',
    message: 'DB connections crossed 70% (700/1,000)',
    status: 'Resolved',
  },
  {
    id: 3,
    time: '03 Dec 2026, 09:07 AM',
    severity: 'Warning',
    message: 'Database size grew by 5% (459 GB → 482 GB)',
    status: 'Resolved',
  },
];

const BACKUP_JOBS = [
  { name: 'Auto_Backup_Daily', type: 'Scheduled', scope: 'Full (DB + Files)', size: '28.4 GB', time: '03 Dec 2026, 02:00 AM', duration: '18 min', status: 'Success' },
  { name: 'Auto_Backup_Daily', type: 'Scheduled', scope: 'Full (DB + Files)', size: '27.9 GB', time: '02 Dec 2026, 02:00 AM', duration: '17 min', status: 'Success' },
  { name: 'Manual_Backup', type: 'On-Demand', scope: 'Database Only', size: '6.2 GB', time: '01 Dec 2026, 11:15 AM', duration: '6 min', status: 'Success' },
];

const RESTORE_JOBS = [
  { name: 'Backup_20261208_0200', target: 'Staging', scope: 'Full (DB + Files)', requested: 'N R Patnaik', time: '28 Nov 2026, 04:20 PM', duration: '22 min' },
  { name: 'Backup_20261125_0200', target: 'Development', scope: 'Database Only', requested: 'Team Lead', time: '25 Nov 2026, 03:10 PM', duration: '8 min' },
  { name: 'Backup_20261120_0200', target: 'Staging', scope: 'Full (DB + Files)', requested: 'Renu Bala', time: '20 Nov 2026, 04:15 PM', duration: '20 min' },
];

// --------------------------------------------------
// REUSABLE COMPONENTS
// --------------------------------------------------

function SectionTitle({
  title,
  icon: Icon,
  action,
}: {
  title: string;
  icon: React.ElementType;
  action?: React.ReactNode;
}) {
  return (
    <CardHeader className="flex flex-row items-center justify-between pb-3">
      <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-800">
        <Icon className="h-5 w-5 text-[#6815df]" />
        {title}
      </CardTitle>
      {action}
    </CardHeader>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Healthy: 'bg-emerald-100 text-emerald-700',
    Success: 'bg-emerald-100 text-emerald-700',
    Open: 'bg-amber-100 text-amber-700',
    Resolved: 'bg-emerald-100 text-emerald-700',
    Warning: 'bg-amber-100 text-amber-700',
    Info: 'bg-sky-100 text-sky-700',
    Critical: 'bg-rose-100 text-rose-700',
    Failed: 'bg-rose-100 text-rose-700',
    Running: 'bg-sky-100 text-sky-700',
  };

  return (
    <Badge className={`${styles[status] || 'bg-slate-100 text-slate-600'} border-0 whitespace-nowrap`}>
      {status}
    </Badge>
  );
}

function ProgressBar({
  percent,
  color = 'bg-[#6815df]',
}: {
  percent: number;
  color?: string;
}) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${Math.min(percent, 100)}%` }}
      />
    </div>
  );
}

function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  percent,
  status,
}: {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ElementType;
  percent?: number;
  status?: string;
}) {
  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardContent className="space-y-2.5 p-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-purple-50 p-2 text-[#6815df]">
            <Icon className="h-4 w-4" />
          </div>
          <p className="text-xs font-medium text-slate-500">{title}</p>
        </div>

        {status ? (
          <StatusBadge status={status} />
        ) : (
          <p className="text-lg font-bold text-slate-900">{value}</p>
        )}

        {subtitle && (
          <p className="text-[11px] text-slate-500">{subtitle}</p>
        )}

        {percent !== undefined && (
          <ProgressBar percent={percent} />
        )}
      </CardContent>
    </Card>
  );
}

// --------------------------------------------------
// MAIN PAGE
// --------------------------------------------------

export default function DatabaseStorageMonitoringPage() {
  const [activeTab, setActiveTab] = useState<Tab>('Overview');
  const [period, setPeriod] = useState('Last 24 Hours');

  const [alerts, setAlerts] = useState(INITIAL_ALERTS);
  const [search, setSearch] = useState('');
  const [alertFilter, setAlertFilter] = useState('All');

  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('03 Dec 2026, 11:42 PM');

  const [actionMessage, setActionMessage] = useState('');
  const [runningAction, setRunningAction] = useState('');

  const [thresholds, setThresholds] = useState({
    database: 85,
    storage: 80,
    connections: 70,
    cpu: 80,
    memory: 85,
  });

  const [backupSchedule, setBackupSchedule] = useState('Daily at 02:00 AM');
  const [retention, setRetention] = useState('90 Days');
  const [backupType, setBackupType] = useState('Full (Database + Files)');

  const [showConfig, setShowConfig] = useState(false);

  // FILTER ALERTS

  const filteredAlerts = useMemo(() => {
    return alerts.filter(alert => {
      const matchesSearch = alert.message
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesFilter =
        alertFilter === 'All' || alert.severity === alertFilter;

      return matchesSearch && matchesFilter;
    });
  }, [alerts, search, alertFilter]);

  // REFRESH

  const handleRefresh = () => {
    setRefreshing(true);

    // Demo interaction. Replace with API refresh.
    window.setTimeout(() => {
      setRefreshing(false);
      setLastUpdated(new Date().toLocaleString());
      setActionMessage('Dashboard refreshed successfully.');
    }, 1000);
  };

  // RUN QUICK ACTION

  const handleAction = (action: string) => {
    setRunningAction(action);
    setActionMessage('');

    // Demo simulation only. Connect real database operations to APIs.
    window.setTimeout(() => {
      setRunningAction('');
      setActionMessage(`${action} request completed successfully (demo).`);
    }, 1200);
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

  // EXPORT CSV

  const exportData = () => {
    const rows = [
      ['Time', 'Severity', 'Message', 'Status'],
      ...filteredAlerts.map(alert => [
        alert.time,
        alert.severity,
        alert.message,
        alert.status,
      ]),
    ];

    const csv = rows
      .map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'database-storage-alerts.csv';
    link.click();

    URL.revokeObjectURL(url);
  };

  // --------------------------------------------------
  // HEADER
  // --------------------------------------------------

  return (
    <div className="min-h-screen space-y-5 bg-[#f8f8fc] p-4 sm:p-5 lg:p-6">

      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">

        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            System Administration
            <ChevronRight className="h-3 w-3" />
            <span className="font-semibold text-slate-900">
              Database & Storage Monitoring
            </span>
          </div>

          <div className="mt-2 flex items-center gap-3">
            <div className="rounded-xl bg-purple-100 p-2.5 text-[#6815df]">
              <Database className="h-6 w-6" />
            </div>

            <div>
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                Database & Storage Monitoring
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Monitor database health, performance, and storage usage across environments.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">

          <select
            value={period}
            onChange={e => setPeriod(e.target.value)}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium outline-none focus:border-purple-500"
          >
            <option>Last 1 Hour</option>
            <option>Last 24 Hours</option>
            <option>Last 7 Days</option>
            <option>Last 30 Days</option>
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="h-10 gap-2 border-purple-200 bg-white text-purple-700"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

        </div>
      </div>

      {/* NAVIGATION */}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5">
        <div className="flex min-w-max gap-1">

          {TABS.map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.name;

            return (
              <button
                key={tab.name}
                onClick={() => {
                  setActiveTab(tab.name);
                  setActionMessage('');
                }}
                className={`flex items-center gap-2 rounded-lg px-4 py-3 text-xs font-semibold transition-all sm:text-sm ${
                  active
                    ? 'bg-[#5815ed] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-purple-50 hover:text-purple-700'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.name}
              </button>
            );
          })}

        </div>
      </div>

      {/* NOTIFICATION */}

      {actionMessage && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {actionMessage}
          </span>
          <button onClick={() => setActionMessage('')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ==================================================
          OVERVIEW
      ================================================== */}

      {activeTab === 'Overview' && (
        <div className="space-y-5">

          {/* KPI CARDS */}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">

            <MetricCard
              title="Database Size"
              value="482 GB"
              subtitle="74% of 650 GB"
              percent={74}
              icon={Database}
            />

            <MetricCard
              title="Storage Used"
              value="1.36 TB"
              subtitle="68% of 2.00 TB"
              percent={68}
              icon={HardDrive}
            />

            <MetricCard
              title="DB Health"
              value="Healthy"
              status="Healthy"
              icon={Activity}
            />

            <MetricCard
              title="DB Uptime"
              value="99.95%"
              subtitle="Availability"
              icon={Clock}
            />

            <MetricCard
              title="Last Backup"
              value="03 Dec 2026"
              subtitle="02:00 AM · Successful"
              icon={CheckCircle2}
            />

          </div>

          {/* PERFORMANCE / STORAGE / STATISTICS */}

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">

            {/* DATABASE PERFORMANCE */}

            <Card className="xl:col-span-4 border-slate-200 shadow-sm">

              <SectionTitle title="Database Performance" icon={Activity} />

              <CardContent>

                <div className="mb-3 flex flex-wrap gap-3 text-[10px]">
                  <span className="flex items-center gap-1 text-purple-700">
                    <span className="h-2 w-2 rounded-sm bg-purple-600" /> CPU
                  </span>
                  <span className="flex items-center gap-1 text-sky-600">
                    <span className="h-2 w-2 rounded-sm bg-sky-500" /> Memory
                  </span>
                  <span className="flex items-center gap-1 text-emerald-600">
                    <span className="h-2 w-2 rounded-sm bg-emerald-500" /> Connections
                  </span>
                </div>

                <div className="flex h-44 items-end justify-between gap-2 border-b border-slate-200 px-1">

                  {PERFORMANCE.map(item => (
                    <div key={item.time} className="flex h-full flex-1 items-end justify-center gap-0.5">

                      <div
                        title={`CPU ${item.cpu}%`}
                        className="w-full max-w-3 rounded-t bg-purple-600"
                        style={{ height: `${item.cpu}%` }}
                      />

                      <div
                        title={`Memory ${item.memory}%`}
                        className="w-full max-w-3 rounded-t bg-sky-500"
                        style={{ height: `${item.memory}%` }}
                      />

                      <div
                        title={`Connections ${item.connections}%`}
                        className="w-full max-w-3 rounded-t bg-emerald-500"
                        style={{ height: `${item.connections}%` }}
                      />

                    </div>
                  ))}

                </div>

                <div className="mt-2 flex justify-between text-[9px] text-slate-500">
                  {PERFORMANCE.map(item => (
                    <span key={item.time}>{item.time}</span>
                  ))}
                </div>

              </CardContent>
            </Card>

            {/* STORAGE USAGE */}

            <Card className="xl:col-span-5 border-slate-200 shadow-sm">

              <SectionTitle title="Storage Usage (by Type)" icon={HardDrive} />

              <CardContent className="flex flex-col items-center gap-5 sm:flex-row">

                <div
                  className="relative h-36 w-36 shrink-0 rounded-full"
                  style={{
                    background: 'conic-gradient(#7c3aed 0% 49.7%, #0ea5e9 49.7% 73.1%, #22c55e 73.1% 90.7%, #facc15 90.7% 97.7%, #94a3b8 97.7% 100%)',
                  }}
                >
                  <div className="absolute inset-5 flex flex-col items-center justify-center rounded-full bg-white">
                    <span className="text-base font-bold text-slate-900">1.36 TB</span>
                    <span className="text-[10px] text-slate-500">Used (68%)</span>
                  </div>
                </div>

                <div className="w-full flex-1 space-y-3">

                  {STORAGE_TYPES.map(item => (
                    <div key={item.label} className="space-y-1">

                      <div className="flex items-center justify-between gap-2 text-[11px]">

                        <span className="flex items-center gap-2 text-slate-600">
                          <span
                            className="h-2.5 w-2.5 rounded-sm"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.label}
                        </span>

                        <span className="whitespace-nowrap font-semibold text-slate-800">
                          {item.value}
                        </span>

                      </div>

                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${item.percent}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>

                    </div>
                  ))}

                </div>

              </CardContent>
            </Card>

            {/* KEY STATISTICS */}

            <Card className="xl:col-span-3 border-slate-200 shadow-sm">

              <SectionTitle title="Key Statistics" icon={Zap} />

              <CardContent className="space-y-3">

                {[
                  ['Active DB Connections', '246 / 1,000'],
                  ['Avg. Query Response Time', '68 ms'],
                  ['Transactions (24 hrs)', '8.42 Million'],
                  ['DB IOPS (Read / Write)', '3,250 / 1,420'],
                  ['Storage Growth (30 days)', '+7.8%'],
                  ['Largest Table', 'tenant_activity_log (112 GB)'],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2 text-[10px] last:border-0">

                    <span className="text-slate-500">{label}</span>

                    <span className="max-w-[55%] break-words text-right font-semibold text-slate-800">
                      {value}
                    </span>

                  </div>
                ))}

              </CardContent>
            </Card>

          </div>

          {/* DATABASE INSTANCES / STORAGE OVERVIEW */}

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">

            <Card className="xl:col-span-6 border-slate-200 shadow-sm">

              <SectionTitle title="Database Instances" icon={Database} />

              <CardContent className="overflow-x-auto">

                <table className="w-full min-w-[520px] text-left text-xs">

                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-3">Environment</th>
                      <th>Engine</th>
                      <th>Version</th>
                      <th>Size</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {DATABASES.map(db => (
                      <tr key={db.environment} className="hover:bg-purple-50/40">

                        <td className="py-3 font-semibold text-slate-800">{db.environment}</td>
                        <td>{db.engine}</td>
                        <td>{db.version}</td>
                        <td>{db.size}</td>
                        <td><StatusBadge status={db.status} /></td>

                      </tr>
                    ))}

                  </tbody>

                </table>

                <button
                  onClick={() => setActiveTab('Database Monitoring')}
                  className="mt-3 text-xs font-semibold text-purple-700 hover:underline"
                >
                  View all database instances →
                </button>

              </CardContent>
            </Card>

            {/* STORAGE TABLE */}

            <Card className="xl:col-span-6 border-slate-200 shadow-sm">

              <SectionTitle title="Storage Overview" icon={HardDrive} />

              <CardContent className="overflow-x-auto">

                <table className="w-full min-w-[520px] text-left text-xs">

                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-3">Storage Mount</th>
                      <th>Total</th>
                      <th>Used</th>
                      <th>Free</th>
                      <th>Usage</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {STORAGE.map(item => (
                      <tr key={item.mount} className="hover:bg-purple-50/40">

                        <td className="py-3 font-medium">{item.mount}</td>
                        <td>{item.total}</td>
                        <td>{item.used}</td>
                        <td>{item.free}</td>
                        <td>
                          <div className="min-w-16 space-y-1">
                            <span className="font-semibold text-purple-700">{item.percent}%</span>
                            <ProgressBar
                              percent={item.percent}
                              color={item.percent >= 80 ? 'bg-amber-500' : 'bg-purple-600'}
                            />
                          </div>
                        </td>

                      </tr>
                    ))}

                  </tbody>

                </table>

                <button
                  onClick={() => setActiveTab('Storage Monitoring')}
                  className="mt-3 text-xs font-semibold text-purple-700 hover:underline"
                >
                  View storage details →
                </button>

              </CardContent>
            </Card>

          </div>

          {/* RECENT ALERTS / QUICK ACTIONS */}

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">

            <Card className="xl:col-span-7 border-slate-200 shadow-sm">

              <SectionTitle
                title="Recent Alerts (Last 24 Hours)"
                icon={Bell}
                action={
                  <button
                    onClick={() => setActiveTab('Alerts & Thresholds')}
                    className="text-xs font-semibold text-purple-700"
                  >
                    View All →
                  </button>
                }
              />

              <CardContent className="overflow-x-auto">

                <table className="w-full min-w-[500px] text-left text-xs">

                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-3">Time</th>
                      <th>Severity</th>
                      <th>Message</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {alerts.map(alert => (
                      <tr key={alert.id}>

                        <td className="py-3 whitespace-nowrap">{alert.time}</td>
                        <td><StatusBadge status={alert.severity} /></td>
                        <td className="font-medium text-slate-700">{alert.message}</td>
                        <td><StatusBadge status={alert.status} /></td>

                      </tr>
                    ))}

                  </tbody>

                </table>

              </CardContent>
            </Card>

            {/* QUICK ACTIONS */}

            <Card className="xl:col-span-5 border-slate-200 shadow-sm">

              <SectionTitle title="Quick Actions" icon={Zap} />

              <CardContent className="grid grid-cols-2 gap-2 sm:grid-cols-3">

                {[
                  { label: 'Run Backup', icon: Database },
                  { label: 'Restore', icon: RotateCcw },
                  { label: 'Optimize DB', icon: Activity },
                  { label: 'Reindex', icon: List },
                  { label: 'Clean Logs', icon: Trash2 },
                  { label: 'Manage Thresholds', icon: Bell },
                ].map(action => {
                  const Icon = action.icon;

                  return (
                    <button
                      key={action.label}
                      onClick={() => {
                        if (action.label === 'Manage Thresholds') {
                          setActiveTab('Alerts & Thresholds');
                        } else if (action.label === 'Restore') {
                          setActiveTab('Backups & Restore');
                        } else {
                          handleAction(action.label);
                        }
                      }}
                      disabled={runningAction === action.label}
                      className="flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 p-3 text-center transition-all hover:border-purple-400 hover:bg-purple-50"
                    >
                      <Icon className="h-6 w-6 text-purple-600" />
                      <span className="text-[11px] font-semibold text-slate-700">
                        {runningAction === action.label ? 'Processing...' : action.label}
                      </span>
                    </button>
                  );
                })}

              </CardContent>
            </Card>

          </div>

        </div>
      )}

      {/* ==================================================
          DATABASE MONITORING
      ================================================== */}

      {activeTab === 'Database Monitoring' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

            <MetricCard title="Database Size" value="482 GB" subtitle="74% of 650 GB" percent={74} icon={Database} />

            <MetricCard title="Active Connections" value="246" subtitle="Maximum 1,000 connections" percent={25} icon={Activity} />

            <MetricCard title="Database Uptime" value="99.95%" subtitle="Healthy availability" icon={Clock} />

          </div>

          <Card>
            <SectionTitle title="Database Instance Monitoring" icon={Server} />

            <CardContent className="overflow-x-auto">

              <table className="w-full min-w-[650px] text-left text-xs">

                <thead className="bg-purple-50 text-slate-600">
                  <tr>
                    <th className="p-3">Environment</th>
                    <th className="p-3">Database Engine</th>
                    <th className="p-3">Version</th>
                    <th className="p-3">Database Size</th>
                    <th className="p-3">Connections</th>
                    <th className="p-3">Uptime</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y">

                  {DATABASES.map(db => (
                    <tr key={db.environment}>
                      <td className="p-3 font-semibold">{db.environment}</td>
                      <td className="p-3">{db.engine}</td>
                      <td className="p-3">{db.version}</td>
                      <td className="p-3">{db.size}</td>
                      <td className="p-3">{db.connections}</td>
                      <td className="p-3">{db.uptime}</td>
                      <td className="p-3"><StatusBadge status={db.status} /></td>
                    </tr>
                  ))}

                </tbody>

              </table>

            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

            <Card>
              <SectionTitle title="Database Health" icon={ShieldCheck} />
              <CardContent className="space-y-4">

                {[
                  ['Connection Pool', 76],
                  ['Query Performance', 92],
                  ['Database Availability', 99],
                  ['Cache Hit Ratio', 95],
                ].map(([label, value]) => (
                  <div key={String(label)} className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">{label}</span>
                      <span className="font-bold">{value}%</span>
                    </div>
                    <ProgressBar percent={Number(value)} />
                  </div>
                ))}

              </CardContent>
            </Card>

            <Card>
              <SectionTitle title="Database Statistics" icon={Activity} />
              <CardContent className="space-y-3">

                {[
                  ['Average Query Time', '68 ms'],
                  ['Total Transactions', '8.42 Million'],
                  ['Read Operations', '3,250 IOPS'],
                  ['Write Operations', '1,420 IOPS'],
                  ['Largest Table', '112 GB'],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-2 border-b pb-2 text-xs last:border-0">
                    <span className="text-slate-500">{label}</span>
                    <span className="font-semibold text-slate-800">{value}</span>
                  </div>
                ))}

              </CardContent>
            </Card>

          </div>

        </div>
      )}

      {/* ==================================================
          STORAGE MONITORING
      ================================================== */}

      {activeTab === 'Storage Monitoring' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

            <MetricCard title="Total Storage" value="2.00 TB" subtitle="Allocated capacity" icon={HardDrive} />

            <MetricCard title="Storage Used" value="1.36 TB" subtitle="68% utilization" percent={68} icon={Database} />

            <MetricCard title="Available Storage" value="640 GB" subtitle="32% remaining" icon={Cloud} />

          </div>

          <Card>
            <SectionTitle title="Storage Mount Monitoring" icon={HardDrive} />

            <CardContent className="overflow-x-auto">

              <table className="w-full min-w-[650px] text-left text-xs">

                <thead className="bg-purple-50 text-slate-600">
                  <tr>
                    <th className="p-3">Storage Mount</th>
                    <th className="p-3">Total Capacity</th>
                    <th className="p-3">Used</th>
                    <th className="p-3">Available</th>
                    <th className="p-3">Utilization</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y">

                  {STORAGE.map(item => (
                    <tr key={item.mount}>
                      <td className="p-3 font-semibold">{item.mount}</td>
                      <td className="p-3">{item.total}</td>
                      <td className="p-3">{item.used}</td>
                      <td className="p-3">{item.free}</td>
                      <td className="min-w-32 p-3">
                        <div className="space-y-1">
                          <span className="font-semibold">{item.percent}%</span>
                          <ProgressBar
                            percent={item.percent}
                            color={item.percent >= 80 ? 'bg-amber-500' : 'bg-purple-600'}
                          />
                        </div>
                      </td>
                      <td className="p-3">
                        <StatusBadge status={item.percent >= 80 ? 'Warning' : 'Healthy'} />
                      </td>
                    </tr>
                  ))}

                </tbody>

              </table>

            </CardContent>
          </Card>

          <Card>
            <SectionTitle title="Storage Distribution" icon={Database} />
            <CardContent className="space-y-4">

              {STORAGE_TYPES.map(item => (
                <div key={item.label} className="space-y-2">

                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{item.label}</span>
                    <span className="text-slate-500">{item.value} ({item.percent}%)</span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${item.percent}%`, backgroundColor: item.color }}
                    />
                  </div>

                </div>
              ))}

            </CardContent>
          </Card>

        </div>
      )}

      {/* ==================================================
          PERFORMANCE
      ================================================== */}

      {activeTab === 'Performance' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

            <MetricCard title="CPU Utilization" value="77%" subtitle="Current usage" percent={77} icon={Cpu} />

            <MetricCard title="Memory Utilization" value="52%" subtitle="Current usage" percent={52} icon={MemoryStick} />

            <MetricCard title="Average Query Time" value="68 ms" subtitle="Response time" icon={Gauge} />

          </div>

          <Card>
            <SectionTitle title="Database Performance Metrics" icon={Activity} />

            <CardContent>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                {[
                  { label: 'CPU Usage', key: 'cpu' as const, color: 'bg-purple-600' },
                  { label: 'Memory Usage', key: 'memory' as const, color: 'bg-sky-500' },
                  { label: 'Connections', key: 'connections' as const, color: 'bg-emerald-500' },
                ].map(series => (
                  <div key={series.key} className="rounded-xl border p-4">

                    <p className="mb-4 text-sm font-semibold">{series.label}</p>

                    <div className="flex h-36 items-end justify-between gap-2 border-b">

                      {PERFORMANCE.map(item => (
                        <div
                          key={item.time}
                          className="flex h-full flex-1 items-end justify-center"
                        >
                          <div
                            className={`w-full max-w-6 rounded-t-md ${series.color}`}
                            style={{ height: `${item[series.key]}%` }}
                          />
                        </div>
                      ))}

                    </div>

                    <div className="mt-2 flex justify-between text-[9px] text-slate-500">
                      {PERFORMANCE.map(item => (
                        <span key={item.time}>{item.time}</span>
                      ))}
                    </div>

                  </div>
                ))}

              </div>

            </CardContent>
          </Card>

          <Card>
            <SectionTitle title="Performance Statistics" icon={Gauge} />
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">

              {[
                ['Query Response', '68 ms'],
                ['Read IOPS', '3,250'],
                ['Write IOPS', '1,420'],
                ['Transactions', '8.42 M'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg bg-purple-50 p-4">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="mt-2 text-xl font-bold text-slate-900">{value}</p>
                </div>
              ))}

            </CardContent>
          </Card>

        </div>
      )}

      {/* ==================================================
          BACKUPS & RESTORE
      ================================================== */}

      {activeTab === 'Backups & Restore' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">

            <MetricCard title="Total Backups" value="964" subtitle="Last 30 days" icon={Database} />

            <MetricCard title="Last Successful Backup" value="03 Dec 2026" subtitle="02:00 AM" icon={CheckCircle2} />

            <MetricCard title="Backup Storage Used" value="320 GB" subtitle="64% of 500 GB" percent={64} icon={HardDrive} />

            <MetricCard title="Backup Health" value="Healthy" status="Healthy" icon={ShieldCheck} />

          </div>

          {/* BACKUP OPERATIONS */}

          <Card>
            <SectionTitle title="Backup Operations" icon={Database} />

            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">

              <Button
                onClick={() => handleAction('Run Backup')}
                disabled={runningAction === 'Run Backup'}
                className="h-12 gap-2 bg-[#5815ed] hover:bg-purple-700"
              >
                <Play className="h-4 w-4" />
                {runningAction === 'Run Backup' ? 'Starting...' : 'Run Backup Now'}
              </Button>

              <Button
                variant="outline"
                onClick={() => handleAction('Restore from Backup')}
                className="h-12 gap-2 border-purple-200 text-purple-700"
              >
                <RotateCcw className="h-4 w-4" />
                Restore from Backup
              </Button>

              <Button
                variant="outline"
                onClick={() => handleAction('Download Backup')}
                className="h-12 gap-2 border-purple-200 text-purple-700"
              >
                <Download className="h-4 w-4" />
                Download Backup
              </Button>

            </CardContent>
          </Card>

          {/* BACKUP JOBS */}

          <Card>
            <SectionTitle title="Backup Jobs" icon={History} />

            <CardContent className="overflow-x-auto">

              <table className="w-full min-w-[750px] text-left text-xs">

                <thead className="bg-purple-50 text-slate-600">
                  <tr>
                    <th className="p-3">Backup Name</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Scope</th>
                    <th className="p-3">Size</th>
                    <th className="p-3">Start Time</th>
                    <th className="p-3">Duration</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y">

                  {BACKUP_JOBS.map((job, index) => (
                    <tr key={`${job.name}-${index}`}>
                      <td className="p-3 font-semibold">{job.name}</td>
                      <td className="p-3">{job.type}</td>
                      <td className="p-3">{job.scope}</td>
                      <td className="p-3">{job.size}</td>
                      <td className="p-3">{job.time}</td>
                      <td className="p-3">{job.duration}</td>
                      <td className="p-3"><StatusBadge status={job.status} /></td>
                      <td className="p-3">
                        <button
                          onClick={() => handleAction(`Download ${job.name}`)}
                          className="text-purple-700 hover:underline"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}

                </tbody>

              </table>

            </CardContent>
          </Card>

          {/* RESTORE JOBS */}

          <Card>
            <SectionTitle title="Restore Jobs" icon={RotateCcw} />

            <CardContent className="overflow-x-auto">

              <table className="w-full min-w-[650px] text-left text-xs">

                <thead className="bg-purple-50 text-slate-600">
                  <tr>
                    <th className="p-3">Restore From</th>
                    <th className="p-3">Restore To</th>
                    <th className="p-3">Scope</th>
                    <th className="p-3">Requested By</th>
                    <th className="p-3">Start Time</th>
                    <th className="p-3">Duration</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y">

                  {RESTORE_JOBS.map(job => (
                    <tr key={job.name}>
                      <td className="p-3 font-semibold">{job.name}</td>
                      <td className="p-3">{job.target}</td>
                      <td className="p-3">{job.scope}</td>
                      <td className="p-3">{job.requested}</td>
                      <td className="p-3">{job.time}</td>
                      <td className="p-3">{job.duration}</td>
                      <td className="p-3"><StatusBadge status="Success" /></td>
                    </tr>
                  ))}

                </tbody>

              </table>

            </CardContent>
          </Card>

          {/* BACKUP CONFIGURATION */}

          <Card>
            <SectionTitle
              title="Backup Configuration"
              icon={Settings}
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowConfig(!showConfig)}
                  className="border-purple-200 text-purple-700"
                >
                  <Settings className="mr-1 h-3.5 w-3.5" />
                  {showConfig ? 'Close' : 'Edit'}
                </Button>
              }
            />

            <CardContent>

              {showConfig ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                  <div className="space-y-2">
                    <label className="text-xs font-semibold">Backup Schedule</label>
                    <select
                      value={backupSchedule}
                      onChange={e => setBackupSchedule(e.target.value)}
                      className="h-10 w-full rounded-lg border px-3 text-xs"
                    >
                      <option>Daily at 02:00 AM</option>
                      <option>Daily at 12:00 AM</option>
                      <option>Weekly on Sunday</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold">Backup Type</label>
                    <select
                      value={backupType}
                      onChange={e => setBackupType(e.target.value)}
                      className="h-10 w-full rounded-lg border px-3 text-xs"
                    >
                      <option>Full (Database + Files)</option>
                      <option>Database Only</option>
                      <option>Incremental</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold">Retention Period</label>
                    <select
                      value={retention}
                      onChange={e => setRetention(e.target.value)}
                      className="h-10 w-full rounded-lg border px-3 text-xs"
                    >
                      <option>30 Days</option>
                      <option>60 Days</option>
                      <option>90 Days</option>
                      <option>180 Days</option>
                    </select>
                  </div>

                  <Button
                    onClick={() => {
                      setShowConfig(false);
                      setActionMessage('Backup configuration saved locally.');
                    }}
                    className="bg-purple-600 hover:bg-purple-700 sm:col-span-3"
                  >
                    Save Configuration
                  </Button>

                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-slate-500">Backup Schedule</p>
                    <p className="mt-1 font-semibold">{backupSchedule}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Backup Type</p>
                    <p className="mt-1 font-semibold">{backupType}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Storage Location</p>
                    <p className="mt-1 font-semibold">AWS S3 (Primary)</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Retention Period</p>
                    <p className="mt-1 font-semibold">{retention}</p>
                  </div>
                </div>
              )}

            </CardContent>
          </Card>

        </div>
      )}

      {/* ==================================================
          ALERTS & THRESHOLDS
      ================================================== */}

      {activeTab === 'Alerts & Thresholds' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

            <MetricCard title="Total Alerts" value={String(alerts.length)} subtitle="All recorded alerts" icon={Bell} />

            <MetricCard title="Open Alerts" value={String(alerts.filter(a => a.status === 'Open').length)} subtitle="Require attention" icon={AlertTriangle} />

            <MetricCard title="Resolved Alerts" value={String(alerts.filter(a => a.status === 'Resolved').length)} subtitle="Successfully resolved" icon={CheckCircle2} />

          </div>

          {/* THRESHOLD CONFIGURATION */}

          <Card>
            <SectionTitle title="Alert Threshold Configuration" icon={SlidersHorizontal} />

            <CardContent className="space-y-5">

              {[
                { key: 'database' as const, label: 'Database Size Threshold', unit: '%' },
                { key: 'storage' as const, label: 'Storage Usage Threshold', unit: '%' },
                { key: 'connections' as const, label: 'DB Connection Threshold', unit: '%' },
                { key: 'cpu' as const, label: 'CPU Utilization Threshold', unit: '%' },
                { key: 'memory' as const, label: 'Memory Utilization Threshold', unit: '%' },
              ].map(item => (
                <div key={item.key} className="space-y-2">

                  <div className="flex items-center justify-between gap-3">
                    <label className="text-xs font-semibold text-slate-700">
                      {item.label}
                    </label>
                    <span className="text-sm font-bold text-purple-700">
                      {thresholds[item.key]}{item.unit}
                    </span>
                  </div>

                  <input
                    type="range"
                    min="50"
                    max="100"
                    step="5"
                    value={thresholds[item.key]}
                    onChange={e =>
                      setThresholds(prev => ({
                        ...prev,
                        [item.key]: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-purple-600"
                  />

                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>50%</span>
                    <span>100%</span>
                  </div>

                </div>
              ))}

              <Button
                onClick={() => setActionMessage('Alert thresholds saved locally.')}
                className="bg-purple-600 hover:bg-purple-700"
              >
                Save Thresholds
              </Button>

            </CardContent>
          </Card>

          {/* ALERT MANAGEMENT */}

          <Card>

            <SectionTitle
              title="Alert Management"
              icon={Bell}
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={exportData}
                  className="border-purple-200 text-purple-700"
                >
                  <Download className="mr-1 h-3.5 w-3.5" />
                  Export
                </Button>
              }
            />

            <CardContent className="space-y-3">

              <div className="flex flex-col gap-2 sm:flex-row">

                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search alerts..."
                    className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-purple-400"
                  />
                </div>

                <select
                  value={alertFilter}
                  onChange={e => setAlertFilter(e.target.value)}
                  className="h-10 rounded-lg border border-slate-200 px-3 text-xs outline-none"
                >
                  <option value="All">All Severities</option>
                  <option value="Critical">Critical</option>
                  <option value="Warning">Warning</option>
                  <option value="Info">Info</option>
                </select>

              </div>

              <div className="overflow-x-auto">

                <table className="w-full min-w-[650px] text-left text-xs">

                  <thead className="bg-purple-50 text-slate-600">
                    <tr>
                      <th className="p-3">Time</th>
                      <th className="p-3">Severity</th>
                      <th className="p-3">Message</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y">

                    {filteredAlerts.map(alert => (
                      <tr key={alert.id}>

                        <td className="p-3 whitespace-nowrap">{alert.time}</td>
                        <td className="p-3"><StatusBadge status={alert.severity} /></td>
                        <td className="p-3 font-medium">{alert.message}</td>
                        <td className="p-3"><StatusBadge status={alert.status} /></td>

                        <td className="p-3">
                          {alert.status === 'Open' ? (
                            <button
                              onClick={() => resolveAlert(alert.id)}
                              className="font-semibold text-purple-700 hover:underline"
                            >
                              Resolve
                            </button>
                          ) : (
                            <span className="text-slate-400">Completed</span>
                          )}
                        </td>

                      </tr>
                    ))}

                    {filteredAlerts.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-500">
                          No matching alerts found.
                        </td>
                      </tr>
                    )}

                  </tbody>

                </table>

              </div>

            </CardContent>
          </Card>

        </div>
      )}

      {/* FOOTER */}

      <div className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-4 text-[10px] text-slate-400 sm:flex-row">
        <span>Pegatto · System Administration · Database & Storage Monitoring</span>
        <span>Last updated: {lastUpdated}</span>
      </div>

    </div>
  );
}
