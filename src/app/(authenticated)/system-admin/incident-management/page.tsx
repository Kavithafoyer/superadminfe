
'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle, Calendar, Plus, RefreshCw, CheckCircle2,
  PauseCircle, Clock, Eye, Activity, UserPlus, ArrowUp,
  GitBranch, Search, Download, X, ShieldCheck, Server,
  FileText, Settings, ChevronRight, Filter, Bell,
  CircleAlert, ClipboardCheck, MessageSquare, History,
  TrendingUp, Check, Save, Users, Timer, Zap
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type Tab =
  | 'Overview'
  | 'Incidents'
  | 'Service Health'
  | 'SLAs'
  | 'Root Cause'
  | 'Post-Incident'
  | 'Configuration';

type Priority = 'Critical' | 'High' | 'Medium' | 'Low';
type IncidentStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';

type Incident = {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: Priority;
  status: IncidentStatus;
  assigned: string;
  opened: string;
  sla: string;
  service: string;
};

const TABS: { name: Tab; icon: React.ElementType }[] = [
  { name: 'Overview', icon: Activity },
  { name: 'Incidents', icon: AlertTriangle },
  { name: 'Service Health', icon: Server },
  { name: 'SLAs', icon: Clock },
  { name: 'Root Cause', icon: GitBranch },
  { name: 'Post-Incident', icon: ClipboardCheck },
  { name: 'Configuration', icon: Settings },
];

const INITIAL_INCIDENTS: Incident[] = [
  {
    id: 'INC-1087',
    title: 'High CPU usage on Prod',
    description: 'Production server experiencing high CPU utilization.',
    category: 'Performance',
    priority: 'Critical',
    status: 'In Progress',
    assigned: 'Praveen K',
    opened: '02 Dec, 10:14 AM',
    sla: '2h left',
    service: 'Application',
  },
  {
    id: 'INC-1086',
    title: 'Email service delivery delay',
    description: 'Email notifications are experiencing delivery delays.',
    category: 'Integration',
    priority: 'High',
    status: 'Open',
    assigned: 'Renu Bala',
    opened: '02 Dec, 09:40 AM',
    sla: '4h left',
    service: 'Integrations',
  },
  {
    id: 'INC-1085',
    title: 'Slow response - Education',
    description: 'Education module response time is higher than expected.',
    category: 'Performance',
    priority: 'Medium',
    status: 'In Progress',
    assigned: 'Team Lead',
    opened: '01 Dec, 06:22 PM',
    sla: '6h left',
    service: 'Application',
  },
  {
    id: 'INC-1084',
    title: 'Login failures (multiple users)',
    description: 'Multiple users reported authentication failures.',
    category: 'Authentication',
    priority: 'High',
    status: 'Resolved',
    assigned: 'N R Patnaik',
    opened: '01 Dec, 04:10 PM',
    sla: '-',
    service: 'Application',
  },
  {
    id: 'INC-1083',
    title: 'Backup job failed - Tenant A',
    description: 'Scheduled backup job failed for Tenant A.',
    category: 'Backup',
    priority: 'Medium',
    status: 'Resolved',
    assigned: 'System',
    opened: '01 Dec, 01:35 PM',
    sla: '-',
    service: 'Storage',
  },
];

const SERVICES = [
  { name: 'Application', uptime: '99.95%', status: 'Operational', response: '120 ms', incidents: 2 },
  { name: 'Database', uptime: '99.98%', status: 'Operational', response: '68 ms', incidents: 0 },
  { name: 'Storage', uptime: '99.90%', status: 'Operational', response: '85 ms', incidents: 1 },
  { name: 'Integrations', uptime: '99.85%', status: 'Degraded', response: '450 ms', incidents: 1 },
  { name: 'Authentication', uptime: '99.99%', status: 'Operational', response: '45 ms', incidents: 0 },
];

const PRIORITY_DATA = [
  { label: 'Critical', count: 6, percent: 10.7, color: '#f43f5e' },
  { label: 'High', count: 14, percent: 25, color: '#f59e0b' },
  { label: 'Medium', count: 22, percent: 39.3, color: '#eab308' },
  { label: 'Low', count: 14, percent: 25, color: '#0ea5e9' },
];

const TREND_DATA = [
  { day: '26 Nov', value: 45 },
  { day: '27 Nov', value: 58 },
  { day: '28 Nov', value: 72 },
  { day: '29 Nov', value: 64 },
  { day: '30 Nov', value: 78 },
  { day: '01 Dec', value: 88 },
  { day: '02 Dec', value: 75 },
];

const SLA_DATA = [
  { priority: 'Critical', response: '15 Minutes', resolution: '4 Hours', compliance: '98%' },
  { priority: 'High', response: '30 Minutes', resolution: '8 Hours', compliance: '96%' },
  { priority: 'Medium', response: '2 Hours', resolution: '24 Hours', compliance: '95%' },
  { priority: 'Low', response: '4 Hours', resolution: '48 Hours', compliance: '99%' },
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
    <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
      <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-800">
        <Icon className="h-4 w-4 text-[#6d19e8]" />
        {title}
      </CardTitle>
      {action}
    </CardHeader>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Critical: 'bg-rose-100 text-rose-700',
    High: 'bg-amber-100 text-amber-700',
    Medium: 'bg-yellow-100 text-yellow-700',
    Low: 'bg-sky-100 text-sky-700',
    Open: 'bg-amber-100 text-amber-700',
    'In Progress': 'bg-sky-100 text-sky-700',
    Resolved: 'bg-emerald-100 text-emerald-700',
    Closed: 'bg-slate-100 text-slate-600',
    Operational: 'bg-emerald-100 text-emerald-700',
    Degraded: 'bg-amber-100 text-amber-700',
    Breached: 'bg-rose-100 text-rose-700',
    Met: 'bg-emerald-100 text-emerald-700',
    Pending: 'bg-amber-100 text-amber-700',
    Completed: 'bg-emerald-100 text-emerald-700',
  };

  return (
    <Badge className={`${styles[status] || 'bg-slate-100 text-slate-600'} border-0 whitespace-nowrap`}>
      {status}
    </Badge>
  );
}

function MetricCard({
  label,
  value,
  sub,
  icon: Icon,
  color = 'purple',
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ElementType;
  color?: string;
}) {
  const colors: Record<string, string> = {
    purple: 'bg-purple-50 text-[#6d19e8]',
    green: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-sky-50 text-sky-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
  };

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardContent className="flex items-center gap-3 p-4">
        <div className={`rounded-xl p-2.5 ${colors[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-slate-500">{label}</p>
          <p className="mt-0.5 text-lg font-bold text-slate-900">{value}</p>
          {sub && <p className="text-[10px] text-slate-500">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

// --------------------------------------------------
// MAIN PAGE
// --------------------------------------------------

export default function IncidentManagementPage() {
  const [activeTab, setActiveTab] = useState<Tab>('Overview');

  const [incidents, setIncidents] = useState(INITIAL_INCIDENTS);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [showCreate, setShowCreate] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);

  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');

  const [newIncident, setNewIncident] = useState({
    title: '',
    description: '',
    category: 'Performance',
    priority: 'Medium' as Priority,
    assigned: 'Team Lead',
    service: 'Application',
  });

  const [slaRules, setSlaRules] = useState(SLA_DATA);
  const [config, setConfig] = useState({
    autoAssignment: true,
    emailNotifications: true,
    escalation: true,
    maintenanceAlerts: true,
    criticalThreshold: 15,
    defaultAssignee: 'Team Lead',
  });

  const [rcaForm, setRcaForm] = useState({
    incident: 'INC-1087',
    rootCause: '',
    impact: '',
    correctiveAction: '',
    preventiveAction: '',
  });

  const [postIncident, setPostIncident] = useState([
    { id: 'PIR-101', incident: 'INC-1084', title: 'Login failures', owner: 'N R Patnaik', date: '03 Dec 2026', status: 'Completed' },
    { id: 'PIR-102', incident: 'INC-1083', title: 'Backup job failure', owner: 'System', date: '03 Dec 2026', status: 'Pending' },
  ]);

  // --------------------------------------------------
  // FILTERING
  // --------------------------------------------------

  const filteredIncidents = useMemo(() => {
    return incidents.filter(item => {
      const matchesSearch =
        item.id.toLowerCase().includes(search.toLowerCase()) ||
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.assigned.toLowerCase().includes(search.toLowerCase());

      const matchesPriority =
        priorityFilter === 'All' || item.priority === priorityFilter;

      const matchesStatus =
        statusFilter === 'All' || item.status === statusFilter;

      return matchesSearch && matchesPriority && matchesStatus;
    });
  }, [incidents, search, priorityFilter, statusFilter]);

  const counts = useMemo(() => ({
    total: incidents.length,
    open: incidents.filter(i => i.status === 'Open').length,
    progress: incidents.filter(i => i.status === 'In Progress').length,
    resolved: incidents.filter(i => i.status === 'Resolved' || i.status === 'Closed').length,
  }), [incidents]);

  // --------------------------------------------------
  // ACTIONS
  // --------------------------------------------------

  const notify = (text: string) => {
    setMessage(text);
  };

  const refreshPage = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      notify('Incident dashboard refreshed successfully.');
    }, 800);
  };

  const createIncident = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const incident: Incident = {
      ...newIncident,
      id: `INC-${1088 + incidents.length - INITIAL_INCIDENTS.length}`,
      status: 'Open',
      opened: new Date().toLocaleString(),
      sla: newIncident.priority === 'Critical' ? '4h left' : '8h left',
    };

    setIncidents(prev => [incident, ...prev]);
    setShowCreate(false);
    setNewIncident({
      title: '',
      description: '',
      category: 'Performance',
      priority: 'Medium',
      assigned: 'Team Lead',
      service: 'Application',
    });

    notify(`${incident.id} created successfully.`);
    setActiveTab('Incidents');
  };

  const updateStatus = (id: string, status: IncidentStatus) => {
    setIncidents(prev =>
      prev.map(item =>
        item.id === id
          ? { ...item, status, sla: status === 'Resolved' || status === 'Closed' ? '-' : item.sla }
          : item
      )
    );

    setSelectedIncident(null);
    notify(`${id} status updated to ${status}.`);
  };

  const exportIncidents = () => {
    const rows = [
      ['ID', 'Title', 'Priority', 'Status', 'Assigned To', 'Opened', 'Service'],
      ...filteredIncidents.map(i => [
        i.id, i.title, i.priority, i.status, i.assigned, i.opened, i.service,
      ]),
    ];

    const csv = rows
      .map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'incident-management.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const saveRCA = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    notify('Root Cause Analysis saved successfully (demo).');
    setRcaForm({
      incident: 'INC-1087',
      rootCause: '',
      impact: '',
      correctiveAction: '',
      preventiveAction: '',
    });
  };

  const resolvePostIncident = (id: string) => {
    setPostIncident(prev =>
      prev.map(item =>
        item.id === id ? { ...item, status: 'Completed' } : item
      )
    );
    notify(`${id} marked as completed.`);
  };

  // --------------------------------------------------
  // INCIDENT TABLE
  // --------------------------------------------------

  const IncidentTable = ({ compact = false }: { compact?: boolean }) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-xs">
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
          <tr>
            <th className="p-3">Incident ID</th>
            <th className="p-3">Title</th>
            <th className="p-3">Priority</th>
            <th className="p-3">Status</th>
            <th className="p-3">Assigned To</th>
            <th className="p-3">Opened On</th>
            <th className="p-3">SLA</th>
            <th className="p-3">Action</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {(compact ? incidents.slice(0, 5) : filteredIncidents).map(item => (
            <tr key={item.id} className="transition-colors hover:bg-purple-50/40">
              <td className="p-3 font-semibold text-purple-700">{item.id}</td>
              <td className="max-w-48 p-3 font-medium text-slate-800">{item.title}</td>
              <td className="p-3"><StatusBadge status={item.priority} /></td>
              <td className="p-3"><StatusBadge status={item.status} /></td>
              <td className="p-3 text-slate-600">{item.assigned}</td>
              <td className="whitespace-nowrap p-3 text-slate-500">{item.opened}</td>
              <td className="p-3 font-medium text-slate-600">{item.sla}</td>
              <td className="p-3">
                <button
                  onClick={() => setSelectedIncident(item)}
                  className="rounded-lg p-1.5 text-purple-700 hover:bg-purple-100"
                  title="View incident"
                >
                  <Eye className="h-4 w-4" />
                </button>
              </td>
            </tr>
          ))}

          {!compact && filteredIncidents.length === 0 && (
            <tr>
              <td colSpan={8} className="p-8 text-center text-slate-500">
                No incidents found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  // --------------------------------------------------
  // PAGE HEADER
  // --------------------------------------------------

  return (
    <div className="min-h-screen space-y-5 bg-slate-50/70 p-4 sm:p-5 lg:p-6">

      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            System Administration
            <ChevronRight className="h-3 w-3" />
            <span className="font-semibold text-slate-900">Incident Management</span>
          </div>

          <div className="mt-2 flex items-center gap-3">
            <div className="rounded-xl bg-purple-100 p-2.5 text-[#6d19e8]">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                Incident Management
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Log, prioritize, assign, track and resolve system incidents to ensure service availability and reliability.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none">
            <option>Last 7 Days</option>
            <option>Last 24 Hours</option>
            <option>Last 30 Days</option>
            <option>Last 90 Days</option>
          </select>

          <Button
            size="sm"
            onClick={() => setShowCreate(true)}
            className="h-10 gap-1.5 bg-[#6d19e8] text-white hover:bg-[#5814bd]"
          >
            <Plus className="h-4 w-4" /> Create Incident
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={refreshPage}
            disabled={refreshing}
            className="h-10 gap-1.5 border-purple-200 bg-white text-purple-700"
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
                  setMessage('');
                }}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#6d19e8] text-white shadow-sm'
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

      {/* FEEDBACK */}

      {message && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {message}
          </span>
          <button onClick={() => setMessage('')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ==================================================
          OVERVIEW
      ================================================== */}

      {activeTab === 'Overview' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
            <MetricCard label="Total Incidents" value={String(counts.total)} sub="Last 7 days" icon={AlertTriangle} />
            <MetricCard label="Open" value={String(counts.open)} sub="Awaiting action" icon={Activity} color="amber" />
            <MetricCard label="Resolved" value={String(counts.resolved)} sub="Successfully resolved" icon={CheckCircle2} color="green" />
            <MetricCard label="In Progress" value={String(counts.progress)} sub="Being investigated" icon={PauseCircle} color="blue" />
            <MetricCard label="Overdue (SLA Breach)" value="2" sub="Requires attention" icon={Calendar} color="rose" />
            <MetricCard label="MTTR" value="2h 18m" sub="Average resolve time" icon={Clock} color="green" />
          </div>

          {/* CHARTS */}

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">

            <Card className="xl:col-span-4">
              <SectionTitle title="Incidents Trend" icon={TrendingUp} />
              <CardContent>
                <div className="flex h-40 items-end justify-between gap-2 border-b border-slate-100 px-2">
                  {TREND_DATA.map(item => (
                    <div key={item.day} className="flex h-full flex-1 flex-col items-center justify-end">
                      <span className="mb-1 text-[9px] text-slate-500">{item.value}</span>
                      <div className="w-full max-w-8 rounded-t-md bg-purple-100" style={{ height: `${item.value}%` }}>
                        <div className="h-[55%] w-full rounded-t-md bg-[#6d19e8]" />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex justify-between text-[9px] text-slate-500">
                  {TREND_DATA.map(item => <span key={item.day}>{item.day}</span>)}
                </div>
              </CardContent>
            </Card>

            <Card className="xl:col-span-4">
              <SectionTitle title="Incidents by Priority" icon={AlertTriangle} />
              <CardContent className="flex flex-col items-center gap-5 sm:flex-row">
                <div
                  className="relative h-32 w-32 shrink-0 rounded-full"
                  style={{
                    background: 'conic-gradient(#f43f5e 0% 10.7%, #f59e0b 10.7% 35.7%, #eab308 35.7% 75%, #0ea5e9 75% 100%)',
                  }}
                >
                  <div className="absolute inset-4 flex flex-col items-center justify-center rounded-full bg-white">
                    <span className="text-xl font-bold text-slate-900">56</span>
                    <span className="text-[10px] text-slate-500">Incidents</span>
                  </div>
                </div>

                <div className="w-full space-y-2">
                  {PRIORITY_DATA.map(item => (
                    <div key={item.label} className="flex justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2 text-slate-600">
                        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: item.color }} />
                        {item.label}
                      </span>
                      <span className="font-semibold text-slate-800">
                        {item.count} ({item.percent}%)
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="xl:col-span-4">
              <SectionTitle title="Incident Status Distribution" icon={Activity} />
              <CardContent className="space-y-5 pt-2">
                {[
                  { label: 'Open', percent: 21.4, color: 'bg-amber-500' },
                  { label: 'In Progress', percent: 7.1, color: 'bg-sky-500' },
                  { label: 'Resolved', percent: 71.4, color: 'bg-emerald-500' },
                ].map(item => (
                  <div key={item.label} className="space-y-2">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-600">{item.label}</span>
                      <span>{item.percent}%</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.percent}%` }} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

          </div>

          {/* RECENT INCIDENTS */}

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <Card className="xl:col-span-8">
              <SectionTitle
                title="Recent Incidents"
                icon={AlertTriangle}
                action={
                  <button onClick={() => setActiveTab('Incidents')} className="text-xs font-semibold text-purple-700 hover:underline">
                    View All →
                  </button>
                }
              />
              <CardContent>
                <IncidentTable compact />
              </CardContent>
            </Card>

            <Card className="xl:col-span-4">
              <SectionTitle title="SLA Compliance" icon={ShieldCheck} />
              <CardContent className="flex items-center justify-center gap-6 py-5">
                <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-[10px] border-emerald-500">
                  <div className="text-center">
                    <p className="text-xl font-bold text-slate-900">96.4%</p>
                    <p className="text-[10px] text-slate-500">SLA Met</p>
                  </div>
                </div>
                <div className="space-y-3 text-xs">
                  <div>
                    <p className="text-slate-500">Met</p>
                    <p className="font-bold text-emerald-700">54 (96.4%)</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Breached</p>
                    <p className="font-bold text-rose-600">2 (3.6%)</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* SERVICE HEALTH / QUICK ACTIONS */}

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">

            <Card className="xl:col-span-8">
              <SectionTitle title="Service Health" icon={Server} />
              <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {SERVICES.map(service => (
                  <div key={service.name} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-800">{service.name}</p>
                      <StatusBadge status={service.status} />
                    </div>
                    <p className="mt-3 text-[10px] text-slate-500">Uptime</p>
                    <p className="text-base font-bold text-slate-900">{service.uptime}</p>
                    <div className="mt-2 flex justify-between text-[10px] text-slate-500">
                      <span>Response: {service.response}</span>
                      <span>{service.incidents} incidents</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="xl:col-span-4">
              <SectionTitle title="Quick Actions" icon={Zap} />
              <CardContent className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Report Incident', icon: Plus, action: () => setShowCreate(true) },
                  { label: 'Assign Incident', icon: UserPlus, action: () => setActiveTab('Incidents') },
                  { label: 'Escalate', icon: ArrowUp, action: () => setActiveTab('Incidents') },
                  { label: 'Create RCA', icon: GitBranch, action: () => setActiveTab('Root Cause') },
                ].map(item => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      onClick={item.action}
                      className="flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 p-3 transition-colors hover:border-purple-300 hover:bg-purple-50"
                    >
                      <Icon className="h-5 w-5 text-purple-600" />
                      <span className="text-[11px] font-semibold text-slate-700">{item.label}</span>
                    </button>
                  );
                })}
              </CardContent>
            </Card>

          </div>
        </div>
      )}

      {/* ==================================================
          INCIDENTS
      ================================================== */}

      {activeTab === 'Incidents' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <MetricCard label="Total Incidents" value={String(counts.total)} icon={AlertTriangle} />
            <MetricCard label="Open" value={String(counts.open)} icon={CircleAlert} color="amber" />
            <MetricCard label="In Progress" value={String(counts.progress)} icon={Activity} color="blue" />
            <MetricCard label="Resolved" value={String(counts.resolved)} icon={CheckCircle2} color="green" />
          </div>

          <Card>
            <SectionTitle
              title="Incident Register"
              icon={FileText}
              action={
                <Button size="sm" variant="outline" onClick={exportIncidents} className="gap-1.5 border-purple-200 text-purple-700">
                  <Download className="h-3.5 w-3.5" /> Export
                </Button>
              }
            />

            <CardContent className="space-y-3">
              <div className="flex flex-col gap-2 lg:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search by incident ID, title or assignee..."
                    className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-purple-400"
                  />
                </div>

                <select
                  value={priorityFilter}
                  onChange={e => setPriorityFilter(e.target.value)}
                  className="h-10 rounded-lg border border-slate-200 px-3 text-xs outline-none"
                >
                  <option value="All">All Priorities</option>
                  <option>Critical</option>
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  className="h-10 rounded-lg border border-slate-200 px-3 text-xs outline-none"
                >
                  <option value="All">All Statuses</option>
                  <option>Open</option>
                  <option>In Progress</option>
                  <option>Resolved</option>
                  <option>Closed</option>
                </select>

                <Button size="sm" onClick={() => setShowCreate(true)} className="h-10 gap-1.5 bg-[#6d19e8]">
                  <Plus className="h-4 w-4" /> New Incident
                </Button>
              </div>

              <IncidentTable />

              <p className="text-[11px] text-slate-500">
                Showing {filteredIncidents.length} of {incidents.length} incidents
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ==================================================
          SERVICE HEALTH
      ================================================== */}

      {activeTab === 'Service Health' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <MetricCard label="Services Monitored" value="5" sub="Across all environments" icon={Server} />
            <MetricCard label="Operational" value="4" sub="Services running normally" icon={CheckCircle2} color="green" />
            <MetricCard label="Degraded" value="1" sub="Requires investigation" icon={AlertTriangle} color="amber" />
          </div>

          <Card>
            <SectionTitle title="Service Status Monitoring" icon={Activity} action={<StatusBadge status="Operational" />} />
            <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {SERVICES.map(service => (
                <div key={service.name} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="rounded-lg bg-purple-50 p-2 text-purple-700">
                        <Server className="h-4 w-4" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800">{service.name}</p>
                    </div>
                    <StatusBadge status={service.status} />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[10px] text-slate-500">Uptime</p>
                      <p className="mt-1 text-lg font-bold">{service.uptime}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">Response Time</p>
                      <p className="mt-1 text-lg font-bold">{service.response}</p>
                    </div>
                  </div>

                  <div className="mt-3 border-t pt-3 text-xs text-slate-500">
                    Active incidents: <span className="font-semibold text-slate-800">{service.incidents}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <SectionTitle title="Service Incident History" icon={History} />
            <CardContent>
              <IncidentTable />
            </CardContent>
          </Card>
        </div>
      )}

      {/* ==================================================
          SLAS
      ================================================== */}

      {activeTab === 'SLAs' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <MetricCard label="SLA Compliance" value="96.4%" sub="Overall compliance" icon={ShieldCheck} color="green" />
            <MetricCard label="SLA Met" value="54" sub="Within target" icon={CheckCircle2} color="green" />
            <MetricCard label="SLA Breached" value="2" sub="Exceeded target" icon={AlertTriangle} color="rose" />
            <MetricCard label="Average Response" value="18 min" sub="Initial response time" icon={Timer} color="blue" />
          </div>

          <Card>
            <SectionTitle title="SLA Policy Configuration" icon={Clock} />
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="bg-purple-50 text-slate-600">
                  <tr>
                    <th className="p-3">Priority</th>
                    <th className="p-3">Response Time</th>
                    <th className="p-3">Resolution Time</th>
                    <th className="p-3">Compliance</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {slaRules.map((rule, index) => (
                    <tr key={rule.priority}>
                      <td className="p-3"><StatusBadge status={rule.priority} /></td>
                      <td className="p-3">
                        <input
                          value={rule.response}
                          onChange={e => setSlaRules(prev => prev.map((r, i) => i === index ? { ...r, response: e.target.value } : r))}
                          className="w-28 rounded border border-slate-200 px-2 py-1 outline-none focus:border-purple-400"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          value={rule.resolution}
                          onChange={e => setSlaRules(prev => prev.map((r, i) => i === index ? { ...r, resolution: e.target.value } : r))}
                          className="w-28 rounded border border-slate-200 px-2 py-1 outline-none focus:border-purple-400"
                        />
                      </td>
                      <td className="p-3 font-semibold text-emerald-700">{rule.compliance}</td>
                      <td className="p-3">
                        <button onClick={() => notify(`${rule.priority} SLA policy saved locally.`)} className="font-semibold text-purple-700 hover:underline">
                          Save
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card>
            <SectionTitle title="SLA Breach Monitoring" icon={AlertTriangle} />
            <CardContent>
              <div className="space-y-3">
                {incidents.filter(i => i.priority === 'Critical' || i.priority === 'High').map(item => (
                  <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-800">{item.id} - {item.title}</p>
                      <p className="mt-1 text-[10px] text-slate-500">Assigned to: {item.assigned}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={item.priority} />
                      <span className="text-xs font-semibold text-slate-600">{item.sla}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ==================================================
          ROOT CAUSE
      ================================================== */}

      {activeTab === 'Root Cause' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <MetricCard label="Total RCA Reports" value="18" icon={GitBranch} />
            <MetricCard label="Completed Analysis" value="15" icon={CheckCircle2} color="green" />
            <MetricCard label="Pending Analysis" value="3" icon={Clock} color="amber" />
          </div>

          <Card>
            <SectionTitle title="Create Root Cause Analysis" icon={GitBranch} />
            <CardContent>
              <form onSubmit={saveRCA} className="space-y-4">

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-700">Incident ID</label>
                    <select
                      value={rcaForm.incident}
                      onChange={e => setRcaForm(prev => ({ ...prev, incident: e.target.value }))}
                      className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none"
                    >
                      {incidents.map(item => <option key={item.id}>{item.id}</option>)}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-700">Impact Assessment</label>
                    <input
                      required
                      value={rcaForm.impact}
                      onChange={e => setRcaForm(prev => ({ ...prev, impact: e.target.value }))}
                      placeholder="Describe business and user impact"
                      className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-purple-400"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700">Root Cause</label>
                  <textarea
                    required
                    rows={3}
                    value={rcaForm.rootCause}
                    onChange={e => setRcaForm(prev => ({ ...prev, rootCause: e.target.value }))}
                    placeholder="Describe the actual root cause of the incident..."
                    className="w-full rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-purple-400"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700">Corrective Actions</label>
                  <textarea
                    required
                    rows={3}
                    value={rcaForm.correctiveAction}
                    onChange={e => setRcaForm(prev => ({ ...prev, correctiveAction: e.target.value }))}
                    placeholder="Actions taken to resolve the incident..."
                    className="w-full rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-purple-400"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700">Preventive Actions</label>
                  <textarea
                    required
                    rows={3}
                    value={rcaForm.preventiveAction}
                    onChange={e => setRcaForm(prev => ({ ...prev, preventiveAction: e.target.value }))}
                    placeholder="Actions to prevent similar incidents in future..."
                    className="w-full rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-purple-400"
                  />
                </div>

                <Button type="submit" className="gap-2 bg-[#6d19e8] hover:bg-[#5814bd]">
                  <Save className="h-4 w-4" /> Save RCA Report
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <SectionTitle title="Recent Root Cause Reports" icon={FileText} />
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[550px] text-left text-xs">
                <thead className="bg-purple-50 text-slate-600">
                  <tr>
                    <th className="p-3">RCA ID</th>
                    <th className="p-3">Incident ID</th>
                    <th className="p-3">Root Cause</th>
                    <th className="p-3">Owner</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {[
                    ['RCA-101', 'INC-1084', 'Authentication service issue', 'N R Patnaik', 'Completed'],
                    ['RCA-102', 'INC-1083', 'Backup configuration failure', 'System', 'Pending'],
                    ['RCA-103', 'INC-1079', 'Database connection timeout', 'Praveen K', 'Completed'],
                  ].map(row => (
                    <tr key={row[0]}>
                      {row.slice(0, 4).map((value, i) => (
                        <td key={i} className="p-3">{value}</td>
                      ))}
                      <td className="p-3"><StatusBadge status={row[4]} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ==================================================
          POST INCIDENT
      ================================================== */}

      {activeTab === 'Post-Incident' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <MetricCard label="Post-Incident Reviews" value="24" icon={ClipboardCheck} />
            <MetricCard label="Completed" value="18" icon={CheckCircle2} color="green" />
            <MetricCard label="Pending Review" value="6" icon={Clock} color="amber" />
          </div>

          <Card>
            <SectionTitle title="Post-Incident Review Process" icon={FileText} />
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Incident Resolved', desc: 'Confirm service restoration', icon: CheckCircle2 },
                { label: 'Impact Review', desc: 'Assess affected users and services', icon: Users },
                { label: 'Lessons Learned', desc: 'Document findings and gaps', icon: MessageSquare },
                { label: 'Action Tracking', desc: 'Track preventive improvements', icon: ClipboardCheck },
              ].map(item => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="rounded-xl border border-slate-200 p-4">
                    <div className="mb-3 inline-flex rounded-lg bg-purple-50 p-2 text-purple-700">
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="text-xs font-semibold text-slate-800">{item.label}</p>
                    <p className="mt-1 text-[10px] text-slate-500">{item.desc}</p>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <SectionTitle title="Post-Incident Review Register" icon={History} />
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-xs">
                <thead className="bg-purple-50 text-slate-600">
                  <tr>
                    <th className="p-3">Review ID</th>
                    <th className="p-3">Incident ID</th>
                    <th className="p-3">Incident Title</th>
                    <th className="p-3">Review Owner</th>
                    <th className="p-3">Review Date</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {postIncident.map(item => (
                    <tr key={item.id}>
                      <td className="p-3 font-semibold text-purple-700">{item.id}</td>
                      <td className="p-3">{item.incident}</td>
                      <td className="p-3">{item.title}</td>
                      <td className="p-3">{item.owner}</td>
                      <td className="p-3">{item.date}</td>
                      <td className="p-3"><StatusBadge status={item.status} /></td>
                      <td className="p-3">
                        {item.status === 'Pending' ? (
                          <button onClick={() => resolvePostIncident(item.id)} className="font-semibold text-purple-700 hover:underline">
                            Complete
                          </button>
                        ) : (
                          <span className="text-slate-400">Reviewed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ==================================================
          CONFIGURATION
      ================================================== */}

      {activeTab === 'Configuration' && (
        <div className="space-y-4">

          <Card>
            <SectionTitle title="Incident Management Configuration" icon={Settings} />
            <CardContent className="space-y-5">

              {[
                { key: 'autoAssignment' as const, label: 'Automatic Incident Assignment', desc: 'Automatically assign new incidents based on configured rules.' },
                { key: 'emailNotifications' as const, label: 'Email Notifications', desc: 'Send email notifications when incidents are created or updated.' },
                { key: 'escalation' as const, label: 'Automatic Escalation', desc: 'Escalate incidents when SLA thresholds are exceeded.' },
                { key: 'maintenanceAlerts' as const, label: 'Maintenance Alerts', desc: 'Generate alerts for scheduled maintenance activities.' },
              ].map(item => (
                <div key={item.key} className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">{item.label}</p>
                    <p className="mt-1 text-[10px] text-slate-500">{item.desc}</p>
                  </div>
                  <button
                    role="switch"
                    aria-checked={config[item.key]}
                    onClick={() => setConfig(prev => ({ ...prev, [item.key]: !prev[item.key] }))}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${config[item.key] ? 'bg-purple-600' : 'bg-slate-300'}`}
                  >
                    <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${config[item.key] ? 'left-6' : 'left-1'}`} />
                  </button>
                </div>
              ))}

            </CardContent>
          </Card>

          <Card>
            <SectionTitle title="Assignment & Escalation Settings" icon={UserPlus} />
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">Default Incident Assignee</label>
                <select
                  value={config.defaultAssignee}
                  onChange={e => setConfig(prev => ({ ...prev, defaultAssignee: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-purple-400"
                >
                  <option>Team Lead</option>
                  <option>Praveen K</option>
                  <option>Renu Bala</option>
                  <option>N R Patnaik</option>
                  <option>System</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">Critical Incident Escalation (Minutes)</label>
                <input
                  type="number"
                  min="1"
                  value={config.criticalThreshold}
                  onChange={e => setConfig(prev => ({ ...prev, criticalThreshold: Number(e.target.value) }))}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-purple-400"
                />
              </div>

            </CardContent>
          </Card>

          <Card>
            <SectionTitle title="Incident Categories" icon={Filter} />
            <CardContent className="flex flex-wrap gap-2">
              {['Performance', 'Infrastructure', 'Security', 'Authentication', 'Integration', 'Backup', 'Network', 'Database'].map(category => (
                <Badge key={category} className="border border-purple-100 bg-purple-50 px-3 py-1.5 text-xs text-purple-700">
                  {category}
                </Badge>
              ))}
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button
              onClick={() => notify('Incident configuration saved locally.')}
              className="gap-2 bg-[#6d19e8] hover:bg-[#5814bd]"
            >
              <Save className="h-4 w-4" /> Save Configuration
            </Button>
          </div>
        </div>
      )}

      {/* ==================================================
          CREATE INCIDENT MODAL
      ================================================== */}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-5">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Create New Incident</h2>
                <p className="mt-1 text-xs text-slate-500">Enter incident information and assign ownership.</p>
              </div>
              <button onClick={() => setShowCreate(false)} className="rounded-lg p-2 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={createIncident} className="space-y-4 p-5">

              <div className="space-y-2">
                <label className="text-xs font-semibold">Incident Title *</label>
                <input
                  required
                  value={newIncident.title}
                  onChange={e => setNewIncident(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Enter incident title"
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-purple-400"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold">Description *</label>
                <textarea
                  required
                  rows={3}
                  value={newIncident.description}
                  onChange={e => setNewIncident(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe the incident..."
                  className="w-full rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-purple-400"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                <div className="space-y-2">
                  <label className="text-xs font-semibold">Category</label>
                  <select
                    value={newIncident.category}
                    onChange={e => setNewIncident(prev => ({ ...prev, category: e.target.value }))}
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs"
                  >
                    {['Performance', 'Infrastructure', 'Security', 'Authentication', 'Integration', 'Backup', 'Network', 'Database'].map(item => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold">Priority</label>
                  <select
                    value={newIncident.priority}
                    onChange={e => setNewIncident(prev => ({ ...prev, priority: e.target.value as Priority }))}
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs"
                  >
                    <option>Critical</option>
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold">Affected Service</label>
                  <select
                    value={newIncident.service}
                    onChange={e => setNewIncident(prev => ({ ...prev, service: e.target.value }))}
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs"
                  >
                    {SERVICES.map(item => <option key={item.name}>{item.name}</option>)}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold">Assign To</label>
                  <select
                    value={newIncident.assigned}
                    onChange={e => setNewIncident(prev => ({ ...prev, assigned: e.target.value }))}
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs"
                  >
                    <option>Team Lead</option>
                    <option>Praveen K</option>
                    <option>Renu Bala</option>
                    <option>N R Patnaik</option>
                    <option>System</option>
                  </select>
                </div>

              </div>

              <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-4 sm:flex-row">
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="gap-2 bg-[#6d19e8] hover:bg-[#5814bd]">
                  <Plus className="h-4 w-4" /> Create Incident
                </Button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ==================================================
          INCIDENT DETAILS MODAL
      ================================================== */}

      {selectedIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-5">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b p-5">
              <div>
                <p className="text-xs font-semibold text-purple-700">{selectedIncident.id}</p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">Incident Details</h2>
              </div>
              <button onClick={() => setSelectedIncident(null)} className="rounded-lg p-2 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <h3 className="font-semibold text-slate-900">{selectedIncident.title}</h3>

              <div className="flex flex-wrap gap-2">
                <StatusBadge status={selectedIncident.priority} />
                <StatusBadge status={selectedIncident.status} />
              </div>

              <p className="rounded-lg bg-slate-50 p-3 text-xs leading-6 text-slate-600">
                {selectedIncident.description}
              </p>

              {[
                ['Category', selectedIncident.category],
                ['Affected Service', selectedIncident.service],
                ['Assigned To', selectedIncident.assigned],
                ['Opened On', selectedIncident.opened],
                ['SLA', selectedIncident.sla],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 border-b border-slate-100 pb-2 text-xs">
                  <span className="text-slate-500">{label}</span>
                  <span className="font-semibold text-slate-800">{value}</span>
                </div>
              ))}

              <div className="space-y-2 pt-2">
                <label className="text-xs font-semibold">Update Incident Status</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Open', 'In Progress', 'Resolved', 'Closed'] as IncidentStatus[]).map(status => (
                    <Button
                      key={status}
                      size="sm"
                      variant="outline"
                      onClick={() => updateStatus(selectedIncident.id, status)}
                      className="border-purple-200 text-purple-700 hover:bg-purple-50"
                    >
                      {status}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}

      <div className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-4 text-[10px] text-slate-400 sm:flex-row">
        <span>Pegatto · System Administration · Incident Management</span>
        <span>Incident Monitoring Dashboard</span>
      </div>

    </div>
  );
}
  