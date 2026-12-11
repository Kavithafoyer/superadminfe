
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, Calendar, Plus, RefreshCw, CheckCircle2,
  PauseCircle, Clock, Eye, Activity, UserPlus, ArrowUp,
  GitBranch, Search, Download, X, ShieldCheck, Server,
  FileText, Settings, ChevronRight, Filter,
  CircleAlert, ClipboardCheck, MessageSquare, History,
  Save, Users, Timer, Zap, Home, List, Layers, Target, Pencil,
  CalendarDays, ChartNoAxesColumnIncreasing, ChevronDown, CirclePlus, CircleX, Network, UserRound
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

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

const INCIDENT_STATUSES = ['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed', 'Reopened'] as const;
type IncidentStatus = typeof INCIDENT_STATUSES[number];
type ConfigurationType = 'category' | 'priority' | 'source' | 'team';

const FIELD_CLASS = 'h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-purple-400';
type LookupOption = { id: number; label: string };
const LOOKUPS: Record<ConfigurationType | 'product' | 'user' | 'tenant', LookupOption[]> = {
  category: [{ id: 1, label: 'Performance' }, { id: 2, label: 'Integration' }, { id: 3, label: 'Authentication' }, { id: 4, label: 'Backup' }],
  priority: [{ id: 1, label: 'Critical' }, { id: 2, label: 'High' }, { id: 3, label: 'Medium' }, { id: 4, label: 'Low' }],
  source: [{ id: 1, label: 'Customer report' }, { id: 2, label: 'Internal report' }, { id: 3, label: 'Service monitoring' }],
  team: [{ id: 1, label: 'Platform Operations' }, { id: 2, label: 'Application Support' }],
  product: [{ id: 1, label: 'Pegatto' }],
  user: [{ id: 1, label: 'Team Lead' }, { id: 2, label: 'On-call Engineer' }, { id: 3, label: 'Support Engineer' }],
  tenant: [{ id: 1, label: 'Sample Tenant A' }, { id: 2, label: 'Sample Tenant B' }],
};
const PERIODS = ['Last 7 Days', 'Last 30 Days', 'Custom'] as const;
const DATA_UNAVAILABLE = 'Sample data for visual preview. Live records and saving require API integration.';

type Incident = {
  recordId: number;
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: IncidentStatus;
  assigned: string;
  opened: string;
  openedAt?: string;
  sla: string;
  responseSla: 'Met' | 'Breached' | 'Pending';
  resolutionSla: 'Met' | 'Breached' | 'Pending';
  overdue?: boolean;
  rcaRequired?: boolean;
  postReviewRequired?: boolean;
  investigationAt?: string;
  resolvedAt?: string;
  resolutionMinutes?: number;
  service: string;
  acknowledged?: boolean;
  team?: string;
  source?: string;
  affectedTenants?: string[];
  allTenantsAffected?: boolean;
};

const TABS: { name: Tab; icon: React.ElementType }[] = [
  { name: 'Overview', icon: Home },
  { name: 'Incidents', icon: List },
  { name: 'Service Health', icon: Activity },
  { name: 'SLAs', icon: Timer },
  { name: 'Root Cause', icon: Network },
  { name: 'Post-Incident', icon: FileText },
  { name: 'Configuration', icon: Settings },
];

const DEMO_END_DATE = '2026-12-02';
const REPORT_DATE = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });
const incidents: Incident[] = [
  { recordId: 1, id: 'INC-1087', title: 'High CPU usage', description: 'Sustained CPU saturation is slowing application requests.', category: 'Performance', priority: 'Critical', status: 'In Progress', team: 'Platform Operations', assigned: 'On-call Engineer', source: 'Service monitoring', acknowledged: true, opened: '02 Dec, 10:14 AM', openedAt: '2026-12-02', investigationAt: '2026-12-02', sla: 'Breached', responseSla: 'Met', resolutionSla: 'Breached', overdue: true, service: 'Pegatto', affectedTenants: ['1'] },
  { recordId: 2, id: 'INC-1086', title: 'Email delivery delay', description: 'Outbound email delivery is slower than expected.', category: 'Integration', priority: 'High', status: 'Open', assigned: 'Unallocated', source: 'Customer report', opened: '02 Dec, 09:40 AM', openedAt: '2026-12-02', sla: '4h left', responseSla: 'Pending', resolutionSla: 'Pending', service: 'Pegatto', affectedTenants: ['1'] },
  { recordId: 3, id: 'INC-1085', title: 'Slow reporting queries', description: 'Reports are timing out during peak usage.', category: 'Performance', priority: 'Medium', status: 'Assigned', team: 'Application Support', assigned: 'Support Engineer', source: 'Internal report', opened: '01 Dec, 06:22 PM', openedAt: '2026-12-01', sla: '6h left', responseSla: 'Pending', resolutionSla: 'Pending', service: 'Pegatto', affectedTenants: ['2'] },
  { recordId: 4, id: 'INC-1084', title: 'Intermittent sign-in failures', description: 'Some users received errors when signing in.', category: 'Authentication', priority: 'High', status: 'Resolved', team: 'Application Support', assigned: 'Support Engineer', source: 'Customer report', acknowledged: true, opened: '30 Nov, 04:10 PM', openedAt: '2026-11-30', investigationAt: '2026-11-30', resolvedAt: '2026-11-30', resolutionMinutes: 96, sla: 'Met', responseSla: 'Met', resolutionSla: 'Met', rcaRequired: true, postReviewRequired: true, service: 'Pegatto', affectedTenants: ['1', '2'] },
  { recordId: 5, id: 'INC-1083', title: 'Scheduled backup failed', description: 'The scheduled backup did not complete.', category: 'Backup', priority: 'Low', status: 'Closed', team: 'Platform Operations', assigned: 'On-call Engineer', source: 'Service monitoring', acknowledged: true, opened: '28 Nov, 01:35 PM', openedAt: '2026-11-28', investigationAt: '2026-11-28', resolvedAt: '2026-12-01', resolutionMinutes: 4200, sla: 'Breached', responseSla: 'Breached', resolutionSla: 'Breached', service: 'Pegatto', allTenantsAffected: true },
  { recordId: 6, id: 'INC-1082', title: 'Delayed dashboard refresh', description: 'Dashboard data remained stale after an update.', category: 'Performance', priority: 'Medium', status: 'Resolved', team: 'Application Support', assigned: 'Support Engineer', source: 'Internal report', acknowledged: true, opened: '27 Nov, 09:00 AM', openedAt: '2026-11-27', investigationAt: '2026-11-27', resolvedAt: '2026-11-27', resolutionMinutes: 75, sla: 'Met', responseSla: 'Met', resolutionSla: 'Met', service: 'Pegatto', affectedTenants: ['2'] },
];

const SERVICES = [
  { name: 'Application', uptime: '99.95%', status: 'Available', response: '120 ms (P95)' },
  { name: 'Database', uptime: '99.98%', status: 'Available' },
  { name: 'Storage', uptime: '99.97%', status: 'Available' },
  { name: 'Integration', uptime: '99.94%', status: 'Available' },
  { name: 'Server', uptime: '99.99%', status: 'Available' },
];
const TEAM_MEMBERS: Record<string, number[]> = {
  'Platform Operations': [2],
  'Application Support': [3],
};

const SLA_POLICIES = [
  { priority: 'Critical', response: 15, resolution: 120 },
  { priority: 'High', response: 30, resolution: 240 },
  { priority: 'Medium', response: 120, resolution: 1440 },
  { priority: 'Low', response: 240, resolution: 2880 },
];
const RCA_REPORTS = [
  { id: 1, incident: 'INC-1084', rootCause: 'Intermittent session validation failures', owner: 'Team Lead', status: 'Completed' },
  { id: 2, incident: 'INC-1083', rootCause: 'Backup worker timed out', owner: 'On-call Engineer', status: 'Completed' },
];
const POST_INCIDENT_REVIEWS = [
  { id: 1, incident: 'INC-1084', title: 'Sign-in recovery review', owner: 'Team Lead', date: '01 Dec 2026', status: 'Pending', actionStatus: 'Pending' },
  { id: 2, incident: 'INC-1083', title: 'Scheduled backup review', owner: 'On-call Engineer', date: '02 Dec 2026', status: 'Completed', actionStatus: 'In Progress' },
];

const PRIORITY_COLORS = ['#ff3c46', '#ff991f', '#ffc400', '#2398f5'];

function shiftReportDate(day: string, offset: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function incidentDate(incident: Incident) {
  return incident.openedAt ?? '';
}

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
    <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 pb-2 pt-3">
      <CardTitle className="flex items-center gap-2 text-sm font-bold text-slate-950">
        <Icon className="h-5 w-5 shrink-0 text-[#5916ee]" aria-hidden="true" />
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
    Assigned: 'bg-indigo-100 text-indigo-700',
    Reopened: 'bg-orange-100 text-orange-700',
    'In Progress': 'bg-sky-100 text-sky-700',
    Resolved: 'bg-emerald-100 text-emerald-700',
    Closed: 'bg-slate-100 text-slate-600',
    Available: 'bg-emerald-100 text-emerald-700',
    Degraded: 'bg-amber-100 text-amber-700',
    Breached: 'bg-rose-100 text-rose-700',
    Met: 'bg-emerald-100 text-emerald-700',
    Pending: 'bg-amber-100 text-amber-700',
    Completed: 'bg-emerald-100 text-emerald-700',
  };

  const priority = ['Critical', 'High', 'Medium', 'Low'].includes(status);
  const lifecycle = INCIDENT_STATUSES.some(value => value === status);
  return (
    <Badge className={`${styles[status] || 'bg-slate-100 text-slate-600'} border-0 whitespace-nowrap`}>
      {priority && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}
      {lifecycle && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />}
      {status}
    </Badge>
  );
}

function DottedCircle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      {Array.from({ length: 12 }, (_, index) => {
        const angle = index * Math.PI / 6;
        return <circle key={index} cx={12 + 9 * Math.sin(angle)} cy={12 - 9 * Math.cos(angle)} r={1.1} />;
      })}
    </svg>
  );
}

function MetricCard({
  label,
  value,
  sub,
  icon: Icon,
  color = 'purple',
  overview = false,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ElementType;
  color?: string;
  overview?: boolean;
}) {
  const colors: Record<string, string> = {
    purple: 'bg-purple-50 text-[#6d19e8]',
    green: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-sky-50 text-sky-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
  };

  return (
    <Card className={`gap-0 border py-0 shadow-none ring-0 ${color === 'rose' ? 'border-rose-100 bg-rose-50/70' : 'border-indigo-100 bg-indigo-50/60'}`}>
      <CardContent className={`flex items-start gap-3 px-3 py-3 ${overview ? 'min-h-[84px] lg:px-4' : 'min-h-[88px]'}`}>
        {overview ? (
          <Icon className={`mt-0.5 h-8 w-8 shrink-0 lg:h-9 lg:w-9 ${color === 'rose' ? 'text-red-600' : 'text-[#5916ee]'}`} aria-hidden="true" />
        ) : (
          <div className={`rounded-xl p-2.5 ${colors[color]}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0">
          <p className={overview ? "text-xs font-bold leading-tight text-slate-900" : "text-[11px] font-medium text-slate-500"}>{label}</p>
          <p className="mt-0.5 text-2xl font-bold tracking-tight text-slate-950">{value}</p>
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

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [duration, setDuration] = useState<(typeof PERIODS)[number]>('Last 7 Days');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [editor, setEditor] = useState<'create' | Incident | null>(null);
  const [editorValidation, setEditorValidation] = useState<{ valid: boolean; messages: string[] } | null>(null);
  const [editorError, setEditorError] = useState('');
  const editorTitleRef = useRef<HTMLInputElement>(null);
  const editorTrigger = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (editor && activeTab === 'Incidents') editorTitleRef.current?.focus();
  }, [editor, activeTab]);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [message, setMessage] = useState('');
  const [action, setAction] = useState('');
  const [quickAction, setQuickAction] = useState<'assign' | 'escalate' | null>(null);
  const [actionChoice, setActionChoice] = useState('');
  const [actionNotes, setActionNotes] = useState('');
  const [newIncident, setNewIncident] = useState({
    Incident_Title: '', Description: '', Product_Id: '', Category_Id: '', Priority_Id: '',
    Source_Id: '', Affected_Tenants: [] as string[], All_Tenants_Affected: false,
  });
  const [configType, setConfigType] = useState<ConfigurationType>('category');
  const [rcaIncident, setRcaIncident] = useState('');
  const [postIncidentId, setPostIncidentId] = useState('');
  const [trackAction, setTrackAction] = useState(false);

  // --------------------------------------------------
  // FILTERING
  // --------------------------------------------------

  const filteredIncidents = useMemo(() => {
    return incidents.filter(item => {
      const matchesSearch =
        item.id.toLowerCase().includes(search.toLowerCase()) ||
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.description.toLowerCase().includes(search.toLowerCase());

      const matchesPriority =
        priorityFilter === 'All' || item.priority === priorityFilter;

      const matchesStatus =
        statusFilter === 'All' || item.status === statusFilter;

      return matchesSearch && matchesPriority && matchesStatus;
    });
  }, [incidents, search, priorityFilter, statusFilter]);

  const today = DEMO_END_DATE;
  const reportEnd = duration === 'Custom' ? toDate : today;
  const reportStart = duration === 'Custom' ? fromDate : shiftReportDate(today, duration === 'Last 7 Days' ? -6 : -29);
  const reportReady = Boolean(reportStart && reportEnd && reportStart <= reportEnd);
  const reportIncidents = reportReady ? incidents.filter(item => {
    const day = incidentDate(item);
    return reportStart <= day && day <= reportEnd;
  }) : [];
  const reportTotal = reportIncidents.length;
  const percentage = (count: number) => reportTotal ? (count / reportTotal * 100).toFixed(1) : '0.0';
  const priorityDistribution = LOOKUPS.priority.map(({ label }, index) => ({
    label, color: PRIORITY_COLORS[index % PRIORITY_COLORS.length],
    count: reportIncidents.filter(item => item.priority === label).length,
  }));
  const trendData: Array<{ day: string; Opened: number; Resolved: number; 'In Progress': number }> = [];
  if (reportReady) {
    const firstDay = reportStart > shiftReportDate(reportEnd, -29) ? reportStart : shiftReportDate(reportEnd, -29);
    for (let date = firstDay; date <= reportEnd; date = shiftReportDate(date, 1)) {
      trendData.push({
        day: REPORT_DATE.format(new Date(`${date}T00:00:00Z`)),
        Opened: incidents.filter(item => item.openedAt === date).length,
        Resolved: incidents.filter(item => item.resolvedAt === date).length,
        'In Progress': incidents.filter(item => item.investigationAt === date).length,
      });
      if (date === reportEnd) break;
    }
  }
  const met = reportIncidents.filter(item => item.resolutionSla === 'Met').length;
  const breached = reportIncidents.filter(item => item.resolutionSla === 'Breached').length;
  const breachRows = reportIncidents.filter(item => item.responseSla === 'Breached' || item.resolutionSla === 'Breached');
  const pending = reportIncidents.filter(item => item.resolutionSla === 'Pending').length;
  const compliance = met + breached ? Math.round(met * 100 / (met + breached)) : null;
  const resolutionTimes = incidents
    .filter(item => reportReady && item.resolvedAt && item.resolvedAt >= reportStart && item.resolvedAt <= reportEnd)
    .flatMap(item => item.resolutionMinutes ?? []);
  const averageMinutes = resolutionTimes.length
    ? Math.round(resolutionTimes.reduce((total, minutes) => total + minutes, 0) / resolutionTimes.length) : null;
  const mttr = averageMinutes === null ? 'No data' : `${Math.floor(averageMinutes / 60)}h ${averageMinutes % 60}m`;
  let sliceStart = 0;
  const priorityGradient = priorityDistribution.map(({ count, color }) => {
    const start = sliceStart;
    sliceStart += reportTotal ? count / reportTotal * 100 : 0;
    return `${color} ${start}% ${sliceStart}%`;
  }).join(', ');
  const statusDistribution = [
    { label: 'Open', count: reportIncidents.filter(item => ['Open', 'Assigned'].includes(item.status)).length },
    { label: 'In Progress', count: reportIncidents.filter(item => ['In Progress', 'Reopened'].includes(item.status)).length },
    { label: 'Resolved', count: reportIncidents.filter(item => ['Resolved', 'Closed'].includes(item.status)).length },
  ];

  const unavailableSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(DATA_UNAVAILABLE);
  };

  const openEditor = (incident?: Incident) => {
    editorTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSelectedIncident(null);
    setEditorValidation(null);
    setQuickAction(null);
    setActiveTab('Incidents');
    setNewIncident({
      Incident_Title: incident?.title ?? '', Description: incident?.description ?? '',
      Product_Id: incident ? String(LOOKUPS.product.find(option => option.label === incident.service)?.id ?? '') : '',
      Category_Id: incident ? String(LOOKUPS.category.find(option => option.label === incident.category)?.id ?? '') : '',
      Priority_Id: incident ? String(LOOKUPS.priority.find(option => option.label === incident.priority)?.id ?? '') : '',
      Source_Id: incident ? String(LOOKUPS.source.find(option => option.label === incident.source)?.id ?? '') : '',
      Affected_Tenants: incident?.affectedTenants ?? [],
      All_Tenants_Affected: incident?.allTenantsAffected ?? false,
    });
    setEditor(incident ?? 'create');
  };

  const closeEditor = () => {
    setEditor(null);
    setEditorValidation(null);
    if (editorTrigger.current?.isConnected) editorTrigger.current.focus();
    else document.getElementById('incident-create-trigger')?.focus();
  };

  const selectedPriority = LOOKUPS.priority.find(item => String(item.id) === newIncident.Priority_Id);
  const selectedPolicy = SLA_POLICIES.find(policy => policy.priority === selectedPriority?.label);
  const tenantChoices = newIncident.Product_Id ? LOOKUPS.tenant : [];

  const validateIncidentDraft = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: string[] = [];
    if (!newIncident.Incident_Title.trim()) errors.push('Enter an incident title.');
    if (newIncident.Incident_Title.trim().length > 250) errors.push('Keep the title to 250 characters or fewer.');
    if (!newIncident.Description.trim()) errors.push('Enter an incident description.');
    for (const [field, label, options] of [
      ['Product_Id', 'product', LOOKUPS.product],
      ['Category_Id', 'category', LOOKUPS.category],
      ['Priority_Id', 'priority', LOOKUPS.priority],
      ['Source_Id', 'source', LOOKUPS.source],
    ] as const) {
      if (!options.some(option => String(option.id) === newIncident[field])) errors.push(`Select a ${label}.`);
    }
    if (editor === 'create' && selectedPriority && !selectedPolicy) {
      errors.push('Select a priority with an active SLA policy.');
    }
    if (newIncident.All_Tenants_Affected && newIncident.Affected_Tenants.length) {
      errors.push('Clear individual tenants when all tenants are affected.');
    } else if (!newIncident.All_Tenants_Affected && !newIncident.Affected_Tenants.length) {
      errors.push('Select at least one affected tenant or choose all tenants.');
    } else if (newIncident.Affected_Tenants.some(id => !tenantChoices.some(option => String(option.id) === id))) {
      errors.push('Select tenants that use the chosen product.');
    }
    setEditorValidation({ valid: !errors.length, messages: errors.length ? errors : ['The sample draft passes validation.'] });
  };

  const chooseAction = (value: string) => {
    setAction(value);
    setActionChoice('');
    setActionNotes('');
  };

  const availableActions = selectedIncident ? (() => {
    const { status, assigned, acknowledged, team } = selectedIncident;
    if (status === 'Closed') return ['Reopen', 'Add Comment'];
    if (status === 'Resolved') return ['Close', 'Reopen', 'Add Comment'];
    const actions = [team ? 'Reassign Team' : 'Assign Team', 'Add Comment', 'Escalate'];
    if (team) actions.push(assigned === 'Unallocated' ? 'Allocate Developer' : 'Reallocate Developer');
    if (assigned !== 'Unallocated' && (status === 'Assigned' || status === 'Reopened')) {
      actions.push(acknowledged ? 'Start Investigation' : 'Acknowledge');
    }
    if (status === 'In Progress') {
      if (assigned !== 'Unallocated' && !acknowledged) actions.push('Acknowledge');
      actions.push('Resolve');
    }
    return actions;
  })() : [];
  const actionFields: Record<string, { name: string; label: string }> = {
    'Assign Team': { name: 'Assigned_Team', label: 'Team' },
    'Reassign Team': { name: 'Assigned_Team', label: 'Team' },
    'Allocate Developer': { name: 'Allocated_To', label: 'Developer' },
    'Reallocate Developer': { name: 'Allocated_To', label: 'Developer' },
    Escalate: { name: 'Recipient_Id', label: 'Escalation recipient' },
  };
  const noteFields: Record<string, string> = {
    'Add Comment': 'Remarks', Escalate: 'Remarks', Reopen: 'Remarks',
    Resolve: 'Resolution_Notes', Close: 'Closure_Notes',
  };
  const actionField = actionFields[action];
  const actionNote = noteFields[action];

  const availableActionOptions = actionField?.name === 'Assigned_Team'
    ? LOOKUPS.team.filter(team => team.label !== selectedIncident?.team)
    : actionField?.name === 'Allocated_To'
      ? LOOKUPS.user.filter(user => (
          TEAM_MEMBERS[selectedIncident?.team ?? '']?.includes(user.id) && user.label !== selectedIncident?.assigned
        ))
      : LOOKUPS.user;
  const outstandingReviews = selectedIncident ? [
    selectedIncident.rcaRequired && !RCA_REPORTS.some(report => report.incident === selectedIncident.id && report.status === 'Completed')
      ? 'root cause analysis' : '',
    selectedIncident.postReviewRequired && !POST_INCIDENT_REVIEWS.some(review => review.incident === selectedIncident.id && review.status === 'Completed')
      ? 'post-incident review' : '',
  ].filter(Boolean) : [];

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

  // --------------------------------------------------
  // INCIDENT TABLE
  // --------------------------------------------------

  const IncidentTable = ({ compact = false }: { compact?: boolean }) => (
    <div className="overflow-x-auto">
      <table className={`w-full text-left text-xs ${compact ? 'min-w-[620px]' : 'min-w-[760px]'} ${compact ? '[&_td]:px-2 [&_td]:py-1 [&_th]:px-2 [&_th]:py-1.5' : ''}`}>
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
          {(compact ? reportIncidents.slice(0, 5) : filteredIncidents).map(item => (
            <tr key={item.id} className="transition-colors hover:bg-purple-50/40">
              <td className="p-3 font-semibold text-purple-700">{item.id}</td>
              <td className="max-w-48 p-3 font-medium text-slate-800">{item.title}</td>
              <td className="p-3"><StatusBadge status={item.priority} /></td>
              <td className="p-3"><StatusBadge status={item.status} /></td>
              <td className="p-3 text-slate-600">{item.assigned}</td>
              <td className="whitespace-nowrap p-3 text-slate-500">{item.opened}</td>
              <td className="p-3 font-medium text-slate-600">{item.sla}</td>
              <td className="p-3">
                <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    const actionable = !['Resolved', 'Closed'].includes(item.status);
                    const initialAction = actionable && quickAction === 'assign'
                      ? (item.team ? 'Reassign Team' : 'Assign Team')
                      : actionable && quickAction === 'escalate' ? 'Escalate' : '';
                    chooseAction(initialAction);
                    setQuickAction(null);
                    setSelectedIncident(item);
                  }}
                  className="rounded-lg p-1.5 text-purple-700 hover:bg-purple-100"
                  title="View incident"
                >
                  <Eye className="h-4 w-4" />
                </button>
                {!compact && !['Resolved', 'Closed'].includes(item.status) && (
                  <button type="button" title="Edit incident" aria-label={`Edit ${item.id}`} onClick={() => openEditor(item)} className="rounded-lg p-1.5 text-purple-700 hover:bg-purple-100">
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
                </div>
              </td>
            </tr>
          ))}

          {(compact ? reportIncidents.length === 0 : filteredIncidents.length === 0) && (
            <tr>
              <td colSpan={8} className="p-8 text-center text-slate-500">
                No sample incidents match these filters.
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

  const editing = editor !== null && editor !== 'create';
  const editorPanel = editor && (
    <aside aria-labelledby="incident-editor-heading" className="min-w-0">
      <Card className="gap-0 border border-slate-200 bg-white py-0 shadow-sm ring-0">
        <header className="flex items-start gap-3 border-b border-slate-200 px-4 py-4">
          <span className="rounded-lg bg-violet-50 p-2 text-[#5916ee]">
            {editing ? <Pencil className="h-5 w-5" aria-hidden="true" /> : <CirclePlus className="h-5 w-5" aria-hidden="true" />}
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="incident-editor-heading" className="text-sm font-bold text-slate-950">{editing ? 'Edit Incident' : 'Create Incident'}</h2>
            <p className="mt-1 text-xs text-slate-500">{editing ? `Update ${editor.id}.` : 'Record the issue and who it affects. Assignment and escalation happen after creation.'}</p>
          </div>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Close incident form" onClick={closeEditor}>
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </header>

        <form id="incident-editor" noValidate onSubmit={validateIncidentDraft} onChange={() => setEditorValidation(null)} className="space-y-4 px-4 py-4">
          <label className="block space-y-1.5 text-xs font-semibold">
            <span>Incident title *</span>
            <input ref={editorTitleRef} required name="Incident_Title" maxLength={250} value={newIncident.Incident_Title}
              onChange={e => setNewIncident(prev => ({ ...prev, Incident_Title: e.target.value }))}
              placeholder="Enter incident title" className={FIELD_CLASS} />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold">
            <span>Description *</span>
            <textarea required name="Description" rows={3} value={newIncident.Description}
              onChange={e => setNewIncident(prev => ({ ...prev, Description: e.target.value }))}
              placeholder="Describe the incident" className="w-full resize-y rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-purple-400" />
          </label>

          <fieldset className="space-y-3 border-t border-slate-100 pt-3">
            <legend className="flex items-center gap-2 pr-2 text-xs font-bold text-slate-900">
              <Layers className="h-4 w-4 text-[#5916ee]" aria-hidden="true" /> Classification and impact
            </legend>
            {([
              { field: 'Product_Id', label: 'Product', options: LOOKUPS.product },
              { field: 'Category_Id', label: 'Category', options: LOOKUPS.category },
              { field: 'Priority_Id', label: 'Priority', options: LOOKUPS.priority },
              { field: 'Source_Id', label: 'Source', options: LOOKUPS.source },
            ] as const).map(({ field, label, options }) => (
              <label key={field} className="block space-y-1.5 text-xs font-semibold">
                <span>{label} *</span>
                <select required name={field} disabled={editing && (field === 'Product_Id' || field === 'Priority_Id')}
                  value={newIncident[field]} className={`${FIELD_CLASS} disabled:bg-slate-50 disabled:text-slate-500`}
                  onChange={e => {
                    const value = e.target.value;
                    setNewIncident(prev => field === 'Product_Id'
                      ? { ...prev, Product_Id: value, Affected_Tenants: [], All_Tenants_Affected: false }
                      : { ...prev, [field]: value });
                  }}>
                  <option value="">Select {label.toLowerCase()}</option>
                  {options.map(option => (
                    <option key={option.id} value={option.id}>{option.label}</option>
                  ))}
                </select>
              </label>
            ))}

            <label className="flex items-start gap-2 text-xs">
              <input name="All_Tenants_Affected" type="checkbox" checked={newIncident.All_Tenants_Affected} disabled={!newIncident.Product_Id}
                onChange={e => setNewIncident(prev => ({ ...prev, All_Tenants_Affected: e.target.checked, Affected_Tenants: [] }))} />
              All tenants using this product are affected
            </label>

            {!newIncident.All_Tenants_Affected && (
              <fieldset className="space-y-2 rounded-lg border border-slate-200 px-3 pb-3 pt-1">
                <legend className="px-1 text-xs font-semibold">Affected tenants *</legend>
                {!newIncident.Product_Id && <p className="text-xs text-slate-500">Select a product to see its tenants.</p>}
                {tenantChoices.map(tenant => {
                  const id = String(tenant.id);
                  return (
                    <label key={id} className="flex items-center gap-2 text-xs">
                      <input type="checkbox" name="Affected_Tenants" value={id} checked={newIncident.Affected_Tenants.includes(id)}
                        onChange={e => {
                          const checked = e.target.checked;
                          setNewIncident(prev => ({ ...prev, Affected_Tenants: checked
                            ? [...prev.Affected_Tenants, id]
                            : prev.Affected_Tenants.filter(value => value !== id) }));
                        }} />
                      {tenant.label}
                    </label>
                  );
                })}
              </fieldset>
            )}
            {editing ? (
              <p className="text-xs text-slate-500">Product and priority are set at creation.</p>
            ) : selectedPolicy ? (
              <p className="text-xs text-slate-500">Sample SLA: respond within {selectedPolicy.response} minutes and resolve within {selectedPolicy.resolution} minutes.</p>
            ) : (
              <p className="text-xs text-slate-500">Select a priority to see the applicable sample SLA.</p>
            )}
          </fieldset>

          {editorValidation && (
            <ul role={editorValidation.valid ? 'status' : 'alert'}
              className={`space-y-1 rounded-lg p-3 text-xs ${editorValidation.valid ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
              {editorValidation.messages.map(message => <li key={message}>{message}</li>)}
            </ul>
          )}
          <div className="space-y-3 border-t border-slate-200 pt-3">
            <p className="text-xs text-slate-500">Sample lookup values. Saving is disabled in this preview.</p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" onClick={closeEditor}>Cancel</Button>
              <Button type="submit" className="bg-[#5916ee] text-white hover:bg-[#4810c7]">Validate fields</Button>
              <Button disabled type="button" variant="outline">
                <Save className="h-4 w-4" /> {editing ? 'Save Changes' : 'Create Incident'}
              </Button>
            </div>
          </div>
        </form>
      </Card>
    </aside>
  );

  return (
    <div className="min-h-screen space-y-3 bg-white p-4 sm:p-5">

      <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-end">
        <div>
          <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            System Administration
            <ChevronRight className="h-3 w-3" />
            <span className="font-semibold text-slate-900">Incident Management</span>
          </div>

          <div className="mt-2 flex items-center gap-3">
            <AlertTriangle className="h-8 w-8 shrink-0 text-[#5916ee]" aria-hidden="true" />
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
                Incident Management
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Log, prioritize, assign, track and resolve system incidents to ensure service availability and reliability.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="relative inline-flex items-center text-[#5916ee]">
            <CalendarDays className="pointer-events-none absolute left-3 h-4 w-4" aria-hidden="true" />
            <select aria-label="Reporting period" value={duration} onChange={e => setDuration(e.target.value as (typeof PERIODS)[number])} className="h-9 appearance-none rounded-lg border border-indigo-200 bg-white pl-9 pr-8 text-xs font-semibold text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-violet-500">
              {PERIODS.map(period => <option key={period}>{period}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-slate-950" aria-hidden="true" />
          </label>
          {duration === 'Custom' && (
            <div className="flex gap-2">
              <input aria-label="From date" type="date" value={fromDate} max={toDate || undefined} onChange={e => setFromDate(e.target.value)} className={FIELD_CLASS} />
              <input aria-label="To date" type="date" value={toDate} min={fromDate || undefined} onChange={e => setToDate(e.target.value)} className={FIELD_CLASS} />
            </div>
          )}

          <Button
            id="incident-create-trigger"
            aria-expanded={Boolean(editor && activeTab === 'Incidents')}
            aria-controls={editor && activeTab === 'Incidents' ? 'incident-editor' : undefined}
            size="sm"
            onClick={() => openEditor()}
            className="h-9 gap-2 bg-[#5916ee] px-4 text-white hover:bg-[#4810c7]"
          >
            <Plus className="h-4 w-4" /> Create Incident
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled
            className="h-9 gap-2 border-[#5916ee] bg-white px-4 text-[#5916ee]"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* NAVIGATION */}

      <div className="overflow-x-auto rounded-xl border border-indigo-100 bg-white">
        <div className="grid min-w-max grid-cols-7 divide-x divide-indigo-100">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.name;

            return (
              <button
                key={tab.name}
                onClick={() => {
                  setActiveTab(tab.name);
                  if (tab.name !== 'Incidents') setEditor(null);
                  setQuickAction(null);
                  setMessage('');
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#5916ee] text-white'
                    : 'text-slate-900 hover:bg-indigo-50'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-white' : 'text-[#5916ee]'}`} />
                {tab.name}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-[11px] text-slate-500">{DATA_UNAVAILABLE}</p>

      {/* FEEDBACK */}

      {message && (
        <div role="status" className="flex items-center justify-between rounded-lg border border-purple-200 bg-purple-50 px-4 py-3 text-xs text-purple-700">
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
        <div className="space-y-3">

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <MetricCard overview label="Total Incidents" value={reportReady ? String(reportTotal) : "?"} icon={AlertTriangle} />
            <MetricCard overview label="Open" value={reportReady ? String(statusDistribution[0].count) : "?"} icon={DottedCircle} />
            <MetricCard overview label="Resolved" value={reportReady ? String(statusDistribution[2].count) : "?"} icon={CheckCircle2} />
            <MetricCard overview label="In Progress" value={reportReady ? String(statusDistribution[1].count) : "?"} icon={PauseCircle} />
            <MetricCard overview label="Overdue (SLA Breach)" value={reportReady ? String(reportIncidents.filter(item => item.overdue).length) : "?"} icon={CalendarDays} color="rose" />
            <MetricCard overview label="MTTR" value={mttr} sub="Average resolve time" icon={Timer} />
          </div>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1.35fr_1fr_1fr]">
            <Card className="min-w-0 gap-0 border border-indigo-100 py-0 shadow-none ring-0">
              <SectionTitle title="Incidents Trend" icon={ChartNoAxesColumnIncreasing} />
              <CardContent className="px-3 pb-2">
                {!trendData.length ? (
                  <div className="flex h-40 items-center justify-center text-xs text-slate-500">
                    {reportReady ? 'Incident trend unavailable.' : 'Select a start and end date.'}
                  </div>
                ) : <div className="h-40 min-w-0" aria-label="Incident trend showing daily opened, resolved and in-progress incidents">
                  <ResponsiveContainer width="100%" height={160} minWidth={0}>
                    <AreaChart data={trendData} margin={{ top: 6, right: 12, left: -21, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke="#eef0fa" />
                      <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#475569' }} />
                      <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#475569' }} />
                      <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#e0e7ff', fontSize: 11 }} />
                      <Legend content={() => (
                        <div className="flex justify-center gap-4 text-[10px] font-semibold text-slate-800">
                          {[
                            ['Opened', '#5916ee'], ['Resolved', '#23ae15'], ['In Progress', '#1597f4'],
                          ].map(([label, color]) => (
                            <span key={label} className="flex items-center gap-1.5">
                              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: color }} />
                              {label}
                            </span>
                          ))}
                        </div>
                      )} />
                      <Area isAnimationActive={false} type="monotone" dataKey="Opened" stroke="#5916ee" strokeWidth={2} fill="#5916ee" fillOpacity={0.14} dot={{ r: 3 }} />
                      <Area isAnimationActive={false} type="monotone" dataKey="Resolved" stroke="#23ae15" strokeWidth={2} fill="#23ae15" fillOpacity={0.06} dot={{ r: 3 }} />
                      <Area isAnimationActive={false} type="monotone" dataKey="In Progress" stroke="#1597f4" strokeWidth={2} fill="#1597f4" fillOpacity={0.08} dot={{ r: 3 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>}
              </CardContent>
            </Card>

            <Card className="min-w-0 gap-0 border border-indigo-100 py-0 shadow-none ring-0">
              <SectionTitle title="Incidents by Priority" icon={Timer} />
              <CardContent className="flex flex-col items-center gap-4 px-4 pb-4 sm:flex-row">
                <div className="relative h-32 w-32 shrink-0 rounded-full" style={{
                  background: reportTotal ? `conic-gradient(${priorityGradient})` : '#eef2ff',
                }}>
                  <div className="absolute inset-[22px] flex flex-col items-center justify-center rounded-full bg-white">
                    <span className="text-2xl font-extrabold leading-tight text-slate-950">{reportReady ? reportTotal : "?"}</span>
                    <span className="text-xs text-slate-600">Incidents</span>
                  </div>
                </div>
                <div className="w-full space-y-3">
                  {!priorityDistribution.length && <p className="text-xs text-slate-500">Priority data unavailable.</p>}
                  {priorityDistribution.map(item => (
                    <div key={item.label} className="flex justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2 font-semibold text-slate-700">
                        <span className="h-3 w-3 rounded" style={{ background: item.color }} />
                        {item.label}
                      </span>
                      <span className="whitespace-nowrap font-semibold text-slate-900">{item.count} ({percentage(item.count)}%)</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="min-w-0 gap-0 border border-indigo-100 py-0 shadow-none ring-0">
              <SectionTitle title="Incident Status Distribution" icon={Layers} />
              <CardContent className="space-y-5 px-4 pt-3">
                {statusDistribution.map(item => (
                  <div key={item.label} className="grid grid-cols-[5.5rem_minmax(0,1fr)_3rem] items-center gap-2 text-xs font-semibold">
                    <span className="text-slate-800">{item.label}</span>
                    <div className="h-3 overflow-hidden rounded-full bg-violet-100">
                      <div className="h-full rounded-full bg-[#5916ee]" style={{ width: `${percentage(item.count)}%` }} />
                    </div>
                    <span className="text-right text-slate-900">{reportReady ? `${percentage(item.count)}%` : "?"}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* RECENT INCIDENTS */}

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            <Card className="min-w-0 gap-0 border border-indigo-100 py-0 shadow-none ring-0 xl:col-span-8">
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

            <Card className="gap-0 border border-indigo-100 py-0 shadow-none ring-0 xl:col-span-4">
              <SectionTitle title="SLA Compliance" icon={Target} />
              <CardContent className="flex flex-wrap items-center justify-center gap-5 px-4 pb-4 pt-2">
                <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-[10px] border-emerald-400">
                  <div className="text-center">
                    <p className="text-base font-bold text-slate-900">{compliance === null ? "No data" : `${compliance}%`}</p>
                    <p className="text-[10px] text-slate-500">SLA Met</p>
                  </div>
                </div>
                <div className="space-y-3 text-xs">
                  <div>
                    <p className="flex items-center gap-1.5 font-semibold text-slate-800"><CheckCircle2 className="h-4 w-4 text-green-600" aria-hidden="true" /> Met</p>
                    <p className="font-bold text-emerald-700">{met}</p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1.5 font-semibold text-slate-800"><CircleX className="h-4 w-4 text-red-600" aria-hidden="true" /> Breached</p>
                    <p className="font-bold text-rose-600">{breached}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            <Card className="gap-0 border border-indigo-100 py-0 shadow-none ring-0 xl:col-span-7">
              <SectionTitle title="Service Health" icon={Activity} />
              <CardContent className="grid grid-cols-2 gap-2 px-4 pb-3 sm:grid-cols-3 2xl:grid-cols-6">
                <div className="col-span-2 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 sm:col-span-1">
                  <CircleAlert className="h-4 w-4 shrink-0 text-slate-500" />
                  <span className="text-xs font-semibold text-slate-800">Sample monitoring</span>
                </div>
                {SERVICES.map(service => (
                  <div key={service.name} className="rounded-lg border border-slate-200 px-2 py-2">
                    <p className="text-xs font-semibold text-slate-900">{service.name}</p>
                    <p className="mt-1 text-[10px] text-slate-500">{service.status} ? {service.uptime}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="gap-0 border border-indigo-100 py-0 shadow-none ring-0 xl:col-span-5">
              <SectionTitle title="Quick Actions" icon={Zap} />
              <CardContent className="grid grid-cols-2 gap-2 px-4 pb-3 sm:grid-cols-4">
                {[
                  { label: 'Report Incident', icon: CirclePlus, action: () => openEditor() },
                  { label: 'Assign Incident', icon: UserRound, action: () => { setQuickAction('assign'); setActiveTab('Incidents'); } },
                  { label: 'Escalate', icon: ArrowUp, action: () => { setQuickAction('escalate'); setActiveTab('Incidents'); } },
                  { label: 'Create RCA', icon: Network, action: () => setActiveTab('Root Cause') },
                ].map(item => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      onClick={item.action}
                      className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg border border-violet-200 px-2 py-1.5 transition-colors hover:border-violet-400 hover:bg-violet-50"
                    >
                      <Icon className="h-6 w-6 text-[#5916ee]" aria-hidden="true" />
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
            <MetricCard label="Total Incidents" value={String(incidents.length)} icon={AlertTriangle} />
            <MetricCard label="Open" value={String(incidents.filter(item => item.status === 'Open').length)} icon={CircleAlert} color="amber" />
            <MetricCard label="In Progress" value={String(incidents.filter(item => item.status === 'In Progress').length)} icon={Activity} color="blue" />
            <MetricCard label="Resolved" value={String(incidents.filter(item => item.status === 'Resolved').length)} icon={CheckCircle2} color="green" />
          </div>

          <div className={`grid items-start gap-4 ${editor ? 'lg:grid-cols-[minmax(0,1fr)_minmax(18rem,34%)]' : 'grid-cols-1'}`}>
          <Card className="min-w-0">
            <SectionTitle
              title="Incident Register"
              icon={FileText}
              action={
                <Button size="sm" variant="outline" disabled={!filteredIncidents.length} onClick={exportIncidents} className="gap-1.5 border-purple-200 text-purple-700">
                  <Download className="h-3.5 w-3.5" /> Export
                </Button>
              }
            />

            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-48 flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search by incident ID, title or description..."
                    className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-purple-400"
                  />
                </div>

                <select
                  value={priorityFilter}
                  onChange={e => setPriorityFilter(e.target.value)}
                  className="h-10 rounded-lg border border-slate-200 px-3 text-xs outline-none"
                >
                  <option value="All">All Priorities</option>
                  {LOOKUPS.priority.map(priority => <option key={priority.id}>{priority.label}</option>)}
                </select>

                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  className="h-10 rounded-lg border border-slate-200 px-3 text-xs outline-none"
                >
                  <option value="All">All Statuses</option>
                  {INCIDENT_STATUSES.map(status => <option key={status}>{status}</option>)}
                </select>

                <Button size="sm" onClick={() => openEditor()} className="h-10 gap-1.5 bg-[#6d19e8]">
                  <Plus className="h-4 w-4" /> New Incident
                </Button>
              </div>

              {quickAction && <p className="text-xs font-medium text-purple-700">Open an active incident to {quickAction === 'assign' ? 'assign its team' : 'escalate it'}.</p>}
              <IncidentTable />

              <p className="text-[11px] text-slate-500">
                Showing {filteredIncidents.length} of {incidents.length} sample incidents
              </p>
            </CardContent>
          </Card>
            {editorPanel}
          </div>
        </div>
      )}

      {/* ==================================================
          SERVICE HEALTH
      ================================================== */}

      {activeTab === 'Service Health' && (
        <div className="space-y-4">

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <MetricCard label="Service Categories" value={String(SERVICES.length)} icon={Server} />
            <MetricCard label="Operational" value={String(SERVICES.filter(service => service.status === 'Available').length)} icon={CheckCircle2} color="green" />
            <MetricCard label="Degraded" value={"0"} icon={AlertTriangle} color="amber" />
          </div>

          <Card>
            <SectionTitle title="Service Status Monitoring" icon={Activity} action={<Badge variant="outline">Sample data</Badge>} />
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
                    {service.response && (
                      <div>
                        <p className="text-[10px] text-slate-500">Application response time</p>
                        <p className="mt-1 text-lg font-bold">{service.response}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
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
            <MetricCard label="SLA Compliance" value={compliance === null ? "No data" : `${compliance}%`} sub="Resolution compliance" icon={ShieldCheck} color="green" />
            <MetricCard label="SLA Met" value={String(met)} sub="Within target" icon={CheckCircle2} color="green" />
            <MetricCard label="SLA Breached" value={String(breached)} sub="Exceeded target" icon={AlertTriangle} color="rose" />
            <MetricCard label="SLA Pending" value={String(pending)} sub="Awaiting evaluation" icon={Timer} color="blue" />
          </div>

          <Card>
            <SectionTitle title="SLA Policy Configuration" icon={Clock} />
            <CardContent>
              <details className="rounded-lg border border-slate-200 p-3 text-xs">
                <summary className="cursor-pointer font-semibold">New SLA policy</summary>
                <form onSubmit={e => {
                  e.preventDefault();
                  const policy = new FormData(e.currentTarget);
                  setMessage(Number(policy.get('Resolution_Time')) >= Number(policy.get('Response_Time'))
                    ? DATA_UNAVAILABLE : 'Resolution time must be at least the response time.');
                }} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="space-y-1"><span>Policy code</span><input required name="SLA_Code" maxLength={50} className={FIELD_CLASS} /></label>
                  <label className="space-y-1"><span>Policy name</span><input required name="SLA_Name" maxLength={150} className={FIELD_CLASS} /></label>
                  <label className="space-y-1">
                    <span>Priority</span>
                    <select required name="Priority_Id" className={FIELD_CLASS}>
                      <option value="">Select priority</option>
                      {LOOKUPS.priority.map(priority => <option key={priority.id} value={priority.id}>{priority.label}</option>)}
                    </select>
                  </label>
                  <label className="space-y-1"><span>Status</span><select name="Status" className={FIELD_CLASS}><option>Active</option><option>Inactive</option></select></label>
                  <label className="space-y-1"><span>Response minutes</span><input required type="number" min="1" step="1" name="Response_Time" className={FIELD_CLASS} /></label>
                  <label className="space-y-1"><span>Resolution minutes</span><input required type="number" min="1" step="1" name="Resolution_Time" className={FIELD_CLASS} /></label>
                  <Button disabled type="submit" size="sm" className="w-fit bg-[#6d19e8] hover:bg-[#5814bd]">Save SLA Policy</Button>
                </form>
              </details>
            </CardContent>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="bg-purple-50 text-slate-600">
                  <tr>
                    <th className="p-3">Priority</th>
                    <th className="p-3">Response Time (min)</th>
                    <th className="p-3">Resolution Time (min)</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {SLA_POLICIES.map(policy => (
                    <tr key={policy.priority}>
                      <td className="p-3"><StatusBadge status={policy.priority} /></td>
                      <td className="p-3">{policy.response}</td>
                      <td className="p-3">{policy.resolution}</td>
                      <td className="p-3"><StatusBadge status="Active" /></td>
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
                {breachRows.map(item => (
                  <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-xs">
                    <span><strong>{item.id}</strong> ? {item.title}</span>
                    <span className="flex flex-wrap items-center gap-2">
                      {item.responseSla === 'Breached' && <span>Response <StatusBadge status="Breached" /></span>}
                      {item.resolutionSla === 'Breached' && <span>Resolution <StatusBadge status="Breached" /></span>}
                    </span>
                  </div>
                ))}
                {!breachRows.length && <p className="text-xs text-slate-500">No sample SLA breaches in this period.</p>}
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
            <MetricCard label="Total RCA Reports" value={String(RCA_REPORTS.length)} icon={GitBranch} />
            <MetricCard label="Completed Analysis" value={String(RCA_REPORTS.filter(report => report.status === 'Completed').length)} icon={CheckCircle2} color="green" />
            <MetricCard label="Pending Analysis" value={String(RCA_REPORTS.filter(report => report.status === 'Pending').length)} icon={Clock} color="amber" />
          </div>

          <Card>
            <SectionTitle title="Create Root Cause Analysis" icon={GitBranch} />
            <CardContent>
              <form onSubmit={unavailableSubmit} className="space-y-4">
                <input type="hidden" name="Review_Type" value="root_cause" />
                <label className="block space-y-2 text-xs font-semibold">
                  <span>Review title</span>
                  <input required name="Review_Title" maxLength={250} className={FIELD_CLASS} />
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-700">Incident ID</label>
                    <select required name="Incident_Id" aria-label="Incident for root cause analysis" value={rcaIncident} onChange={e => setRcaIncident(e.target.value)} className={FIELD_CLASS}>
                      <option value="">Select a resolved incident</option>
                      {incidents.filter(item => item.status === 'Resolved' && !RCA_REPORTS.some(report => report.incident === item.id)).map((item) => <option key={item.recordId} value={item.recordId}>{item.id}</option>)}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="rca-impact" className="text-xs font-semibold text-slate-700">Impact Assessment</label>
                    <input
                      required
                      id="rca-impact" name="Impact_Analysis"
                      placeholder="Describe business and user impact"
                      className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-purple-400"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="rca-root-cause" className="text-xs font-semibold text-slate-700">Root Cause</label>
                  <textarea
                    required
                    rows={3}
                    id="rca-root-cause" name="Root_Cause"
                    placeholder="Describe the actual root cause of the incident..."
                    className="w-full rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-purple-400"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="rca-corrective-action" className="text-xs font-semibold text-slate-700">Corrective Actions</label>
                  <textarea
                    required
                    rows={3}
                    id="rca-corrective-action" name="Corrective_Action"
                    placeholder="Actions taken to resolve the incident..."
                    className="w-full rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-purple-400"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="rca-preventive-action" className="text-xs font-semibold text-slate-700">Preventive Actions (optional)</label>
                  <textarea
                    rows={3}
                    id="rca-preventive-action" name="Preventive_Action"
                    placeholder="Actions to prevent similar incidents in future..."
                    className="w-full rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-purple-400"
                  />
                </div>

                <Button disabled type="submit" className="gap-2 bg-[#6d19e8] hover:bg-[#5814bd]">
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
                  {RCA_REPORTS.map(report => (
                    <tr key={report.id}>
                      <td className="p-3">{report.id}</td><td className="p-3">{report.incident}</td>
                      <td className="p-3">{report.rootCause}</td><td className="p-3">{report.owner}</td>
                      <td className="p-3"><StatusBadge status={report.status} /></td>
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
            <MetricCard label="Post-Incident Reviews" value={String(POST_INCIDENT_REVIEWS.length)} icon={ClipboardCheck} />
            <MetricCard label="Completed" value={String(POST_INCIDENT_REVIEWS.filter(review => review.status === 'Completed').length)} icon={CheckCircle2} color="green" />
            <MetricCard label="Pending Review" value={String(POST_INCIDENT_REVIEWS.filter(review => review.status === 'Pending').length)} icon={Clock} color="amber" />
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
            <SectionTitle title="New Post-Incident Review" icon={ClipboardCheck} />
            <CardContent>
              <form onSubmit={unavailableSubmit} className="space-y-4">
                <input type="hidden" name="Review_Type" value="post_incident" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="space-y-2 text-xs font-semibold">
                    <span>Incident</span>
                    <select required name="Incident_Id" value={postIncidentId} onChange={e => setPostIncidentId(e.target.value)} className={FIELD_CLASS}>
                      <option value="">Select a resolved incident</option>
                      {incidents.filter(item => item.status === 'Resolved' && !POST_INCIDENT_REVIEWS.some(review => review.incident === item.id)).map(item => <option key={item.recordId} value={item.recordId}>{item.id}</option>)}
                    </select>
                  </label>
                  <label className="space-y-2 text-xs font-semibold">
                    <span>Review title</span>
                    <input required name="Review_Title" maxLength={250} className={FIELD_CLASS} />
                  </label>
                  <label className="space-y-2 text-xs font-semibold">
                    <span>Lessons learned</span>
                    <textarea required name="Lessons_Learned" rows={3} className="w-full rounded-lg border p-3" />
                  </label>
                  <label className="space-y-2 text-xs font-semibold">
                    <span>Preventive action</span>
                    <textarea required name="Preventive_Action" rows={3} className="w-full rounded-lg border p-3" />
                  </label>
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={trackAction} onChange={e => setTrackAction(e.target.checked)} />
                  Track the preventive action separately
                </label>
                {trackAction && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <label className="space-y-2 text-xs font-semibold">
                      <span>Action owner</span>
                      <select required name="Action_Owner" className={FIELD_CLASS}>
                        <option value="">Select owner</option>
                        {LOOKUPS.user.map(user => <option key={user.id} value={user.id}>{user.label}</option>)}
                      </select>
                    </label>
                    <label className="space-y-2 text-xs font-semibold">
                      <span>Due date</span>
                      <input required type="date" name="Action_Due_Date" className={FIELD_CLASS} />
                    </label>
                    <label className="space-y-2 text-xs font-semibold">
                      <span>Action status</span>
                      <select name="Action_Status" className={FIELD_CLASS}>
                        <option>Pending</option><option>In Progress</option><option>Completed</option>
                      </select>
                    </label>
                  </div>
                )}
                <Button disabled type="submit" className="gap-2 bg-[#6d19e8] hover:bg-[#5814bd]"><Save className="h-4 w-4" /> Save Review Draft</Button>
              </form>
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
                    <th className="p-3">Preventive Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {POST_INCIDENT_REVIEWS.map(review => (
                    <tr key={review.id}>
                      <td className="p-3">{review.id}</td><td className="p-3">{review.incident}</td>
                      <td className="p-3">{review.title}</td><td className="p-3">{review.owner}</td>
                      <td className="p-3">{review.date}</td><td className="p-3"><StatusBadge status={review.status} /></td>
                      <td className="p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={review.actionStatus} />
                          <Button type="button" variant="outline" size="sm" disabled>Update Action</Button>
                          {review.status !== 'Completed' && <Button type="button" variant="outline" size="sm" disabled>Complete Review</Button>}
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

      {/* ==================================================
          CONFIGURATION
      ================================================== */}

      {activeTab === 'Configuration' && (
        <div className="space-y-4">

          <form onSubmit={unavailableSubmit} className="space-y-4">
            <Card>
              <SectionTitle title="Incident Management Configuration" icon={Settings} />
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-xs font-semibold">
                  <span>Configuration type</span>
                  <select name="Configuration_Type" value={configType} onChange={e => setConfigType(e.target.value as ConfigurationType)} className={FIELD_CLASS}>
                    <option value="category">Category</option><option value="priority">Priority</option>
                    <option value="source">Source</option><option value="team">Team</option>
                  </select>
                </label>
                <label className="space-y-2 text-xs font-semibold">
                  <span>Status</span>
                  <select name="Status" className={FIELD_CLASS}><option>Active</option><option>Inactive</option></select>
                </label>
                <label className="space-y-2 text-xs font-semibold">
                  <span>Code</span>
                  <input required name="Configuration_Code" maxLength={50} className={FIELD_CLASS} />
                </label>
                <label className="space-y-2 text-xs font-semibold">
                  <span>Name</span>
                  <input required name="Configuration_Name" maxLength={150} className={FIELD_CLASS} />
                </label>
              </CardContent>
            </Card>
            <Card>
              <SectionTitle title="Team and Review Settings" icon={UserPlus} />
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {configType === 'team' && (
                  <>
                    <label className="space-y-2 text-xs font-semibold">
                      <span>Team lead</span>
                      <select name="Team_Lead" className={FIELD_CLASS}>
                        <option value="">Select team lead</option>
                        {LOOKUPS.user.map(user => <option key={user.id} value={user.id}>{user.label}</option>)}
                      </select>
                    </label>
                    <label className="space-y-2 text-xs font-semibold">
                      <span>Team members</span>
                      <select multiple name="Team_Members" className="w-full rounded-lg border p-2 text-xs">
                        {LOOKUPS.user.map(user => <option key={user.id} value={user.id}>{user.label}</option>)}
                      </select>
                    </label>
                  </>
                )}
                {configType === 'priority' && (
                  <>
                    <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="RCA_Required" /> Require root cause analysis</label>
                    <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="Post_Incident_Required" /> Require post-incident review</label>
                  </>
                )}
                {(configType === 'category' || configType === 'source') && <p className="text-xs text-slate-500">Team membership and review requirements are configured on teams and priorities.</p>}
              </CardContent>
            </Card>
            <Card>
              <SectionTitle title="Configuration Records" icon={Filter} />
              <CardContent className="flex flex-wrap gap-2">
                {LOOKUPS[configType].map(record => (
                  <Badge key={record.id} variant="outline">{record.label}</Badge>
                ))}
              </CardContent>
            </Card>
            <div className="flex justify-end">
              <Button disabled type="submit" className="gap-2 bg-[#6d19e8] hover:bg-[#5814bd]"><Save className="h-4 w-4" /> Save Configuration</Button>
            </div>
          </form>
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
              <div className="flex items-center gap-2">
                {!['Resolved', 'Closed'].includes(selectedIncident.status) && (
                  <Button size="sm" variant="outline" onClick={() => openEditor(selectedIncident)}><Pencil className="h-4 w-4" /> Edit</Button>
                )}
                <button type="button" aria-label="Close incident details" onClick={() => setSelectedIncident(null)} className="rounded-lg p-2 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>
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
                ['Assigned Team', selectedIncident.team || 'Unassigned'],
                ['Acknowledged', selectedIncident.acknowledged ? 'Yes' : 'Pending'],
                ['Assigned To', selectedIncident.assigned],
                ['Opened On', selectedIncident.opened],
                ['Response SLA', selectedIncident.responseSla],
                ['Resolution SLA', selectedIncident.resolutionSla],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 border-b border-slate-100 pb-2 text-xs">
                  <span className="text-slate-500">{label}</span>
                  <span className="font-semibold text-slate-800">{value}</span>
                </div>
              ))}

              <details className="rounded-lg border border-slate-200 p-3 text-xs">
                <summary className="cursor-pointer font-semibold">Activity and reviews</summary>
                <ul className="mt-2 space-y-1 text-slate-600">
                  <li>Created ? {selectedIncident.opened}</li>
                  {selectedIncident.investigationAt && <li>Investigation started ? {selectedIncident.investigationAt}</li>}
                  {selectedIncident.resolvedAt && <li>Resolved ? {selectedIncident.resolvedAt}</li>}
                  {RCA_REPORTS.filter(report => report.incident === selectedIncident.id).map(report => (
                    <li key={report.id}>Root cause review ? {report.status}</li>
                  ))}
                  {POST_INCIDENT_REVIEWS.filter(review => review.incident === selectedIncident.id).map(review => (
                    <li key={review.id}>Post-incident review ? {review.status} ? Preventive action {review.actionStatus.toLowerCase()}</li>
                  ))}
                </ul>
              </details>

              <div className="space-y-2 pt-2">
                <p className="text-xs font-semibold">Incident actions</p>
                {outstandingReviews.length > 0 && selectedIncident.status === 'Resolved' && (
                  <p className="text-xs text-amber-800">Before closure, complete: {outstandingReviews.join(' and ')}.</p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {availableActions.map(label => (
                    <Button key={label} type="button" size="sm" variant="outline" disabled={label === 'Close' && outstandingReviews.length > 0} aria-pressed={action === label}
                      onClick={() => chooseAction(label)} className="border-purple-200 text-purple-700 hover:bg-purple-50">
                      {label}
                    </Button>
                  ))}
                </div>
                {action && (
                  <form onSubmit={unavailableSubmit} className="space-y-3 rounded-lg border border-slate-200 p-3">
                    <input type="hidden" name="Incident_Id" value={selectedIncident.recordId} />
                    <p className="text-xs font-semibold">{action}</p>
                    {actionField && (
                      <label className="block space-y-2 text-xs">
                        <span>{actionField.label}</span>
                        <select required name={actionField.name} value={actionChoice} onChange={e => setActionChoice(e.target.value)} className={FIELD_CLASS}>
                          <option value="">{availableActionOptions.length ? `Select ${actionField.label.toLowerCase()}` : "No other eligible options"}</option>
                          {availableActionOptions.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
                        </select>
                      </label>
                    )}
                    {actionNote && (
                      <label className="block space-y-2 text-xs">
                        <span>{actionNote.replaceAll('_', ' ')}</span>
                        <textarea required name={actionNote} rows={3} value={actionNotes} onChange={e => setActionNotes(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 p-2" />
                      </label>
                    )}
                    <p className="text-xs text-slate-500">{DATA_UNAVAILABLE}</p>
                    <Button disabled type="submit" size="sm" className="bg-[#6d19e8] hover:bg-[#5814bd]">Confirm {action}</Button>
                  </form>
                )}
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
