'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, Plus, RefreshCw, CheckCircle2,
  PauseCircle, Clock, Eye, Activity, UserPlus, ArrowUp,
  GitBranch, Search, Download, X, ShieldCheck, Server,
  FileText, Settings, ChevronRight, Filter,
  CircleAlert, ClipboardCheck, MessageSquare, History,
  Save, Users, Timer, Zap, Home, List, Layers, Target, Pencil,
  CalendarDays, ChartNoAxesColumnIncreasing, ChevronDown, CirclePlus, CircleX, Network, UserRound,
  Trash2, Loader2,
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  useIncidentProductsWithoutPaginationQuery,
  useIncidentManagementFiltersQuery,
  useExportIncidentsMutation,
  type IncidentExportFormat,
  useIncidentConfigListQuery,
  useIncidentConfigCreateMutation,
  useIncidentConfigUpdateMutation,
  useIncidentConfigDeleteMutation,
  useIncidentConfigurationDropdownQuery,
  useIncidentAffectedTenantDropdownQuery,
  useIncidentSlaPolicyListQuery,
  useIncidentSlaPolicyCreateMutation,
  useIncidentSlaPolicyUpdateMutation,
  useIncidentSlaPolicyDeleteMutation,
  useIncidentMasterListQuery,
  useIncidentMasterSearchQuery,
  useIncidentMasterFilterQuery,
  useIncidentMasterWithoutPaginationQuery,
  useIncidentMasterCreateMutation,
  useIncidentMasterUpdateMutation,
  useIncidentMasterDeleteMutation,
  useIncidentDetailsQuery,
  useIncidentSlaOverviewQuery,
  useIncidentSlaTrackingQuery,
  useIncidentReviewListQuery,
  useIncidentReviewCreateMutation,
  useIncidentReviewUpdateMutation,
  useIncidentReviewDeleteMutation,
  useIncidentReviewCompleteMutation,
  useIncidentReviewActionUpdateMutation,
  useIncidentServiceHealthQuery,
  useIncidentOverviewQuery,
  useIncidentTrendQuery,
  useIncidentAssignTeamMutation,
  useIncidentAllocateDeveloperMutation,
  useIncidentAcknowledgeMutation,
  useIncidentStartInvestigationMutation,
  useIncidentAddCommentMutation,
  useIncidentEscalateMutation,
  useIncidentResolveMutation,
  useIncidentCloseMutation,
  useIncidentReopenMutation,
  type IncidentActionStatus,
  type IncidentConfigType,
  type IncidentConfigurationRecord,
  type IncidentMasterRecord,
  type IncidentReviewRecord,
  type IncidentSLAPolicyRecord,
  type IncidentStatus,
} from '@/service/api/incidentManagementApi';


// --------------------------------------------------
// TYPES & CONSTANTS
// --------------------------------------------------

type Tab =
  | 'Overview'
  | 'Incidents'
  | 'Service Health'
  | 'SLAs'
  | 'Root Cause'
  | 'Post-Incident'
  | 'Configuration';

const INCIDENT_STATUSES: IncidentStatus[] = ['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed', 'Reopened'];
const PERIODS = ['Last 7 Days', 'Last 30 Days', 'Custom'] as const;
const FIELD_CLASS = 'h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-purple-400';
const PRIORITY_COLORS = ['#ff3c46', '#ff991f', '#ffc400', '#2398f5', '#8b5cf6', '#10b981'];

const TABS: { name: Tab; icon: React.ElementType }[] = [
  { name: 'Overview', icon: Home },
  { name: 'Incidents', icon: List },
  { name: 'Service Health', icon: Activity },
  { name: 'SLAs', icon: Timer },
  { name: 'Root Cause', icon: Network },
  { name: 'Post-Incident', icon: FileText },
  { name: 'Configuration', icon: Settings },
];

const REPORT_DATE = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });
const DATETIME_FMT = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function shiftDays(days: number): string {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const d = new Date(today + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return formatIsoDate(d);
}

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : DATETIME_FMT.format(d);
}

function formatDateShort(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value.length === 10 ? `${value}T00:00:00Z` : value);
  return Number.isNaN(d.getTime()) ? String(value) : REPORT_DATE.format(d);
}

function formatMinutes(minutes?: number | null): string {
  if (minutes === undefined || minutes === null || Number.isNaN(minutes) || minutes <= 0) return '0m';
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded}m`;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function formatRemaining(seconds?: number | null, status?: string): string {
  if (status === 'breached') return 'Breached';
  if (status === 'met') return 'Met';
  if (seconds === null || seconds === undefined) return 'Pending';
  if (seconds <= 0) return 'Breached';
  const mins = Math.ceil(seconds / 60);
  if (mins < 60) return `${mins}m left`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m left` : `${h}h left`;
}

function extractApiError(err: unknown): string {
  if (!err || typeof err !== 'object') return 'Something went wrong. Please try again.';
  const data = (err as { data?: unknown }).data;
  if (typeof data === 'string') return data;
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (typeof obj.detail === 'string') return obj.detail;
    if (typeof obj.Error === 'string') return obj.Error;
    if (typeof obj.message === 'string') return obj.message;
    const parts: string[] = [];
    for (const [k, v] of Object.entries(obj)) {
      if (Array.isArray(v)) parts.push(`${k}: ${v.join(', ')}`);
      else if (typeof v === 'string') parts.push(`${k}: ${v}`);
    }
    if (parts.length) return parts.join(' | ');
  }
  const status = (err as { status?: number | string }).status;
  if (status === 403) return 'You do not have permission to perform this action.';
  if (status === 401) return 'Session expired. Please sign in again.';
  return 'Request failed. Please try again.';
}

function capitalize(value?: string | null): string {
  if (!value) return '—';
  return value.charAt(0).toUpperCase() + value.slice(1);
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

function StatusBadge({ status }: { status?: string | null }) {
  const label = status || 'Unknown';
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
    'Traffic Observed': 'bg-emerald-100 text-emerald-700',
    'Metrics Available': 'bg-emerald-100 text-emerald-700',
    'Errors Observed': 'bg-amber-100 text-amber-700',
    Degraded: 'bg-amber-100 text-amber-700',
    Unavailable: 'bg-rose-100 text-rose-700',
    Unknown: 'bg-slate-100 text-slate-600',
    Breached: 'bg-rose-100 text-rose-700',
    breached: 'bg-rose-100 text-rose-700',
    Met: 'bg-emerald-100 text-emerald-700',
    met: 'bg-emerald-100 text-emerald-700',
    Pending: 'bg-amber-100 text-amber-700',
    pending: 'bg-amber-100 text-amber-700',
    Completed: 'bg-emerald-100 text-emerald-700',
    Active: 'bg-emerald-100 text-emerald-700',
    Inactive: 'bg-slate-100 text-slate-600',
  };

  const priority = ['Critical', 'High', 'Medium', 'Low'].includes(label);
  const lifecycle = INCIDENT_STATUSES.some(value => value === label);
  return (
    <Badge className={`${styles[label] || 'bg-slate-100 text-slate-600'} border-0 whitespace-nowrap`}>
      {priority && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}
      {lifecycle && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />}
      {capitalize(label)}
    </Badge>
  );
}

function DottedCircle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      {Array.from({ length: 12 }, (_, index) => {
        const angle = (index * Math.PI) / 6;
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
          <p className={overview ? 'text-xs font-bold leading-tight text-slate-900' : 'text-[11px] font-medium text-slate-500'}>{label}</p>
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

  // Filters & Period
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [duration, setDuration] = useState<(typeof PERIODS)[number]>('Last 7 Days');
  const [fromDate, setFromDate] = useState(() => shiftDays(-6));
  const [toDate, setToDate] = useState(() => shiftDays(0));
  const [healthProductId, setHealthProductId] = useState('');

  // Editor & Modals
  const [editor, setEditor] = useState<'create' | IncidentMasterRecord | null>(null);
  const [editorError, setEditorError] = useState('');
  const editorTitleRef = useRef<HTMLInputElement>(null);
  const editorTrigger = useRef<HTMLElement | null>(null);

  const [selectedIncidentId, setSelectedIncidentId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [action, setAction] = useState('');
  const [quickAction, setQuickAction] = useState<'assign' | 'escalate' | null>(null);
  const [actionChoice, setActionChoice] = useState('');
  const [actionNotes, setActionNotes] = useState('');

  // Create/Edit Incident form
  const [newIncident, setNewIncident] = useState({
    Incident_Title: '',
    Description: '',
    Product_Id: '',
    Category_Id: '',
    Priority_Id: '',
    Source_Id: '',
    Affected_Tenants: [] as string[],
    Affected_Profiles: [] as string[],
    All_Tenants_Affected: false,
  });

  // Config tab form
  const [configType, setConfigType] = useState<IncidentConfigType>('category');
  const [editingConfig, setEditingConfig] = useState<IncidentConfigurationRecord | null>(null);
  const [configForm, setConfigForm] = useState({
    Configuration_Code: '',
    Configuration_Name: '',
    Description: '',
    Status: 'Active',
    Team_Lead: '',
    Team_Members: [] as string[],
    RCA_Required: false,
    Post_Incident_Required: false,
  });

  // SLA Policy form
  const [editingSla, setEditingSla] = useState<IncidentSLAPolicyRecord | null>(null);
  const [slaForm, setSlaForm] = useState({
    SLA_Code: '',
    SLA_Name: '',
    Priority_Id: '',
    Response_Time: '',
    Resolution_Time: '',
    Description: '',
    Status: 'Active',
  });

  // RCA form
  const [rcaForm, setRcaForm] = useState({
    Incident_Id: '',
    Review_Title: '',
    Impact_Analysis: '',
    Root_Cause: '',
    Corrective_Action: '',
    Preventive_Action: '',
  });

  // Post-Incident form
  const [postForm, setPostForm] = useState({
    Incident_Id: '',
    Review_Title: '',
    Lessons_Learned: '',
    Preventive_Action: '',
    Action_Owner: '',
    Action_Due_Date: '',
    Action_Status: 'Pending' as IncidentActionStatus,
  });
  const [trackAction, setTrackAction] = useState(false);

  // Action Status modal for Post-Incident row
  const [updatingReviewAction, setUpdatingReviewAction] = useState<IncidentReviewRecord | null>(null);
  const [newActionStatus, setNewActionStatus] = useState<IncidentActionStatus>('In Progress');

  useEffect(() => {
    if (editor && activeTab === 'Incidents') editorTitleRef.current?.focus();
  }, [editor, activeTab]);

  // --------------------------------------------------
  // PERIOD PARAMS
  // --------------------------------------------------

  const periodParams = useMemo(() => {
    if (duration === 'Custom') {
      if (fromDate && toDate && fromDate <= toDate && Date.parse(toDate) - Date.parse(fromDate) < 366 * 86400000) {
        return { From_Date: fromDate, To_Date: toDate };
      }
      return undefined;
    }
    const end = shiftDays(0);
    const start = shiftDays(duration === 'Last 7 Days' ? -6 : -29);
    return { From_Date: start, To_Date: end };
  }, [duration, fromDate, toDate]);

  // --------------------------------------------------
  // QUERIES (DROPDOWNS & MASTER DATA)
  // --------------------------------------------------

  const configDropdownQuery = useIncidentConfigurationDropdownQuery(undefined, { refetchOnMountOrArgChange: true });
  const options = useIncidentManagementFiltersQuery(undefined, { refetchOnMountOrArgChange: true });
  const [download, downloadState] = useExportIncidentsMutation();
  const [format, setFormat] = useState<IncidentExportFormat>('csv');
  const dated = activeTab !== 'Service Health' && activeTab !== 'Configuration';
  const invalidDates = dated && !periodParams;

  const configs = configDropdownQuery.currentData ?? [];
  const products = options.data?.products ?? [];
  const productList = useIncidentProductsWithoutPaginationQuery(undefined, {
    skip: editor !== 'create', refetchOnMountOrArgChange: true,
  });
  const productQuery = editor === 'create' ? productList : options;
  const editorProducts = productQuery.isError ? [] : editor === 'create' ? productList.currentData ?? [] : products;
  const productOrg = (id: string) => editorProducts.find(p => String(p.id) === id)?.organization_id ?? options.data?.organization_id;
  const editorOrg = editor && editor !== 'create' ? editor.Organization_Id : productOrg(newIncident.Product_Id);
  const editorConfigs = configs.filter(c => c.Organization_Id == null || c.Organization_Id === editorOrg);
  const categories = editorConfigs.filter(c => c.Configuration_Type?.toLowerCase() === 'category');
  const editorPriorities = editorConfigs.filter(c => c.Configuration_Type?.toLowerCase() === 'priority');
  const priorities = useMemo(() => configs.filter(c => c.Configuration_Type?.toLowerCase() === 'priority'), [configs]);
  const sources = editorConfigs.filter(c => c.Configuration_Type?.toLowerCase() === 'source');
  const teams = useMemo(() => configs.filter(c => c.Configuration_Type?.toLowerCase() === 'team'), [configs]);

  const missingSettings = [
    !categories.length && 'category',
    !editorPriorities.length && 'priority',
    !sources.length && 'source',
  ].filter(Boolean);
  const users = options.data?.users ?? [];

  const configNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of configs) map.set(c.id, c.Configuration_Name);
    return map;
  }, [configs]);

  const userNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const u of users) map.set(u.id, u.label);
    return map;
  }, [users]);

  const productNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const p of products) map.set(p.id, p.label);
    return map;
  }, [products]);

  // Affected Tenants Dropdown (when a product is selected in Incident editor)
  const affectedTenantsQuery = useIncidentAffectedTenantDropdownQuery(
    { Product_Id: Number(newIncident.Product_Id), allPages: true, include_profiles: 1,
      Organization_Id: editorOrg ?? undefined },
    { skip: !editor || !newIncident.Product_Id, refetchOnMountOrArgChange: true },
  );
  const [tenantSearch, setTenantSearch] = useState('');
  const tenantChoices = newIncident.Product_Id && !affectedTenantsQuery.isError && !affectedTenantsQuery.isFetching
    ? affectedTenantsQuery.currentData?.results ?? [] : [];
  const visibleTenants = tenantChoices.filter(tenant =>
    ('tenant_name' in tenant ? tenant.tenant_name + ' ' + tenant.tenant_code : tenant.Organization_Name).toLowerCase().includes(tenantSearch.trim().toLowerCase()));

  // --------------------------------------------------
  // QUERIES (TAB DATA)
  // --------------------------------------------------

  const overviewQuery = useIncidentOverviewQuery(periodParams, { skip: invalidDates || activeTab !== 'Overview' });
  const trendQuery = useIncidentTrendQuery(periodParams, { skip: invalidDates || activeTab !== 'Overview' });
  const healthQuery = useIncidentServiceHealthQuery(
    healthProductId ? { Product_Id: Number(healthProductId) } : undefined,
    { skip: activeTab !== 'Overview' && activeTab !== 'Service Health' },
  );

  const hasSearch = search.trim().length > 0;
  const hasFilter = Boolean(priorityFilter || statusFilter);
  const criteria = {
    ...periodParams,
    Priority_Id: priorityFilter || undefined,
    Status: statusFilter || undefined,
    Search: search.trim() || undefined,
  };
  const listParams = { ...criteria, page, page_size: 10 };
  const skipList = activeTab !== 'Incidents' || invalidDates;
  const listQuery = useIncidentMasterListQuery(listParams, { skip: skipList || hasSearch || hasFilter });
  const searchQuery = useIncidentMasterSearchQuery(listParams, { skip: skipList || !hasSearch || hasFilter });
  const filterQuery = useIncidentMasterFilterQuery(listParams, { skip: skipList || !hasFilter });
  const activeIncidentListQuery = hasFilter ? filterQuery : hasSearch ? searchQuery : listQuery;
  const incidentRows = activeIncidentListQuery.currentData?.results ?? [];
  const incidentTotalCount = activeIncidentListQuery.currentData?.count ?? 0;

  // Details modal
  const detailsQuery = useIncidentDetailsQuery(selectedIncidentId ?? 0, {
    skip: selectedIncidentId === null,
  });
  const selectedIncident = detailsQuery.currentData ?? null;

  // SLAs
  const slaOverviewQuery = useIncidentSlaOverviewQuery(periodParams, { skip: invalidDates || activeTab !== 'SLAs' });
  const slaTrackingQuery = useIncidentSlaTrackingQuery(
    { ...periodParams, allPages: true },
    { skip: invalidDates || activeTab !== 'SLAs' },
  );
  const slaPoliciesQuery = useIncidentSlaPolicyListQuery(
    { allPages: true },
    { skip: activeTab !== 'SLAs' && activeTab !== 'Incidents', refetchOnMountOrArgChange: true },
  );
  const slaPolicies = slaPoliciesQuery.currentData?.results ?? [];

  // Reviews (RCA & Post-Incident)
  const rcaReviewsQuery = useIncidentReviewListQuery(
    { ...periodParams, Review_Type: 'root_cause', allPages: true },
    { skip: invalidDates || activeTab !== 'Root Cause' },
  );
  const postReviewsQuery = useIncidentReviewListQuery(
    { ...periodParams, Review_Type: 'post_incident', allPages: true },
    { skip: invalidDates || activeTab !== 'Post-Incident' },
  );
  const resolvedIncidentsQuery = useIncidentMasterWithoutPaginationQuery(
    { Status: 'Resolved', Needs_Review: activeTab === 'Root Cause' ? 'root_cause' : 'post_incident' },
    { skip: activeTab !== 'Root Cause' && activeTab !== 'Post-Incident' },
  );
  const rcaReports = rcaReviewsQuery.currentData?.results ?? [];
  const postReviews = postReviewsQuery.currentData?.results ?? [];
  const resolvedIncidents = resolvedIncidentsQuery.currentData ?? [];

  // Configuration tab list
  const configListQuery = useIncidentConfigListQuery(
    { Configuration_Type: configType, allPages: true },
    { skip: activeTab !== 'Configuration' },
  );
  const configRows = configListQuery.currentData?.results ?? [];

  // --------------------------------------------------
  // MUTATIONS
  // --------------------------------------------------

  const [createIncident, createIncidentState] = useIncidentMasterCreateMutation();
  const [updateIncident, updateIncidentState] = useIncidentMasterUpdateMutation();
  const [deleteIncident] = useIncidentMasterDeleteMutation();

  const [assignTeam, assignTeamState] = useIncidentAssignTeamMutation();
  const [allocateDeveloper, allocateDevState] = useIncidentAllocateDeveloperMutation();
  const [acknowledge, ackState] = useIncidentAcknowledgeMutation();
  const [startInvestigation, investigateState] = useIncidentStartInvestigationMutation();
  const [addComment, commentState] = useIncidentAddCommentMutation();
  const [escalate, escalateState] = useIncidentEscalateMutation();
  const [resolve, resolveState] = useIncidentResolveMutation();
  const [closeIncident, closeState] = useIncidentCloseMutation();
  const [reopenIncident, reopenState] = useIncidentReopenMutation();

  const [createConfig, createConfigState] = useIncidentConfigCreateMutation();
  const [updateConfig, updateConfigState] = useIncidentConfigUpdateMutation();
  const [deleteConfig] = useIncidentConfigDeleteMutation();

  const [createSla, createSlaState] = useIncidentSlaPolicyCreateMutation();
  const [updateSla, updateSlaState] = useIncidentSlaPolicyUpdateMutation();
  const [deleteSla] = useIncidentSlaPolicyDeleteMutation();

  const [createReview, createReviewState] = useIncidentReviewCreateMutation();
  const [draftReview, setDraftReview] = useState<IncidentReviewRecord | null>(null);
  const [updateReview, updateReviewState] = useIncidentReviewUpdateMutation();
  const [deleteReview] = useIncidentReviewDeleteMutation();
  const [completeReview] = useIncidentReviewCompleteMutation();
  const [updateReviewAction, updateReviewActionState] = useIncidentReviewActionUpdateMutation();

  const actionBusy =
    assignTeamState.isLoading || allocateDevState.isLoading || ackState.isLoading ||
    investigateState.isLoading || commentState.isLoading || escalateState.isLoading ||
    resolveState.isLoading || closeState.isLoading || reopenState.isLoading;

  // --------------------------------------------------
  // HELPERS
  // --------------------------------------------------

  const showSuccess = (text: string) => setFeedback({ type: 'success', text });
  const showError = (err: unknown) => setFeedback({ type: 'error', text: typeof err === 'string' ? err : extractApiError(err) });

  const tabQueries = {
    Overview: [overviewQuery, trendQuery],
    Incidents: [activeIncidentListQuery],
    'Service Health': [healthQuery],
    SLAs: [slaOverviewQuery, slaTrackingQuery, slaPoliciesQuery],
    'Root Cause': [rcaReviewsQuery, resolvedIncidentsQuery],
    'Post-Incident': [postReviewsQuery, resolvedIncidentsQuery],
    Configuration: [configListQuery],
  }[activeTab];
  const tabError = tabQueries.find(query => query.isError);
  const tabLoading = tabQueries.some(query => query.isFetching && !query.currentData);
  const handleRefresh = () => {
    setFeedback(null);
    const queries = new Set([...tabQueries, options, productList, configDropdownQuery, affectedTenantsQuery,
      detailsQuery, healthQuery, slaPoliciesQuery]);
    for (const query of queries) {
      if (!query.isUninitialized && !query.isFetching) void query.refetch();
    }
  };

  const openEditor = (incident?: IncidentMasterRecord) => {
    setTenantSearch('');
    editorTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSelectedIncidentId(null);
    setEditorError('');
    setQuickAction(null);
    setActiveTab('Incidents');
    setNewIncident({
      Incident_Title: incident?.Incident_Title ?? '',
      Description: incident?.Description ?? '',
      Product_Id: incident ? String(incident.Product_Id) : '',
      Category_Id: incident ? String(incident.Category_Id) : '',
      Priority_Id: incident ? String(incident.Priority_Id) : '',
      Source_Id: incident ? String(incident.Source_Id) : '',
      Affected_Profiles: (incident?.Affected_Profiles ?? []).map(String),
      Affected_Tenants: incident ? (incident.Affected_Tenants ?? []).map(String) : [],
      All_Tenants_Affected: incident?.All_Tenants_Affected ?? false,
    });
    setEditor(incident ?? 'create');
  };

  const closeEditor = () => {
    setEditor(null);
    setEditorError('');
    if (editorTrigger.current?.isConnected) editorTrigger.current.focus();
    else document.getElementById('incident-create-trigger')?.focus();
  };

  const editing = editor !== null && editor !== 'create';

  const selectedPolicy = useMemo(() => {
    if (!newIncident.Priority_Id) return null;
    const active = slaPolicies.filter(p =>
      String(p.Priority_Id) === newIncident.Priority_Id && p.Status?.toLowerCase() === 'active');
    const scoped = active.filter(p => p.Organization_Id === editorOrg);
    const applicable = scoped.length ? scoped : active.filter(p => p.Organization_Id == null);
    const policy = applicable.length === 1 ? applicable[0] : null;
    return policy && policy.Response_Time > 0 && policy.Resolution_Time >= policy.Response_Time ? policy : null;
  }, [slaPolicies, newIncident.Priority_Id, editorOrg]);

  const handleSaveIncident = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEditorError('');
    if (!newIncident.Incident_Title.trim()) return setEditorError('Enter an incident title.');
    if (!newIncident.Description.trim()) return setEditorError('Enter an incident description.');
    if (!newIncident.Product_Id || !newIncident.Category_Id || !newIncident.Priority_Id || !newIncident.Source_Id) {
      return setEditorError('Select Product, Category, Priority, and Source.');
    }
    if (!editing && !editorProducts.some(p => p.can_create && String(p.id) === newIncident.Product_Id)) {
      return setEditorError('Select an available product.');
    }
    if (!editing && (!categories.some(c => String(c.id) === newIncident.Category_Id) ||
      !editorPriorities.some(c => String(c.id) === newIncident.Priority_Id) ||
      !sources.some(c => String(c.id) === newIncident.Source_Id))) {
      return setEditorError('Review the category, priority and source for this product.');
    }
    if (!editing && (!selectedPolicy || slaPoliciesQuery.isError || options.isError)) {
      return setEditorError('Select a priority with a valid active SLA policy.');
    }
    const invalidTenant = newIncident.Affected_Tenants.some(id =>
      !tenantChoices.some(t => 'Organization_Name' in t && String(t.id) === id));
    const invalidProfile = newIncident.Affected_Profiles.some(id =>
      !tenantChoices.some(t => 'tenant_name' in t && String(t.id) === id));
    if (!newIncident.All_Tenants_Affected && (invalidTenant || invalidProfile)) {
      return setEditorError('Review the affected tenants for this product.');
    }
    if (!newIncident.All_Tenants_Affected && !newIncident.Affected_Tenants.length && !newIncident.Affected_Profiles.length) {
      return setEditorError('Select at least one affected tenant or mark all tenants affected.');
    }

    try {
      const payload: Record<string, unknown> = {
        Incident_Title: newIncident.Incident_Title.trim(),
        Description: newIncident.Description.trim(),
        Category_Id: Number(newIncident.Category_Id),
        Source_Id: Number(newIncident.Source_Id),
        All_Tenants_Affected: newIncident.All_Tenants_Affected,
        Affected_Profiles: newIncident.All_Tenants_Affected ? [] : newIncident.Affected_Profiles.map(Number),
        Affected_Tenants: newIncident.All_Tenants_Affected ? [] : newIncident.Affected_Tenants.map(Number),
      };
      if (editing && editor) {
        await updateIncident({ id: editor.id, ...payload }).unwrap();
        showSuccess(`Updated ${editor.Incident_Id}.`);
      } else {
        payload.Product_Id = Number(newIncident.Product_Id);
        if (editorOrg != null) payload.Organization_Id = editorOrg;
        payload.Priority_Id = Number(newIncident.Priority_Id);
        const created = await createIncident(payload).unwrap();
        showSuccess(`Created ${created.Incident_Id}.`);
      }
      closeEditor();
    } catch (err) {
      setEditorError(extractApiError(err));
    }
  };

  const handleDeleteIncident = async (item: IncidentMasterRecord) => {
    try {
      await deleteIncident(item.id).unwrap();
      if (page > 1 && incidentRows.length === 1) setPage(page - 1);
      showSuccess(`Deleted ${item.Incident_Id}.`);
      if (selectedIncidentId === item.id) setSelectedIncidentId(null);
    } catch (err) {
      showError(err);
    }
  };

  const chooseAction = (value: string) => {
    setAction(value);
    setActionChoice('');
    setActionNotes('');
  };

  const availableActions = selectedIncident ? (() => {
    const { Status: status, Allocated_To: allocated, Acknowledged_Date: ack, Assigned_Team: team } = selectedIncident;
    if (status === 'Closed') return ['Reopen', 'Add Comment'];
    if (status === 'Resolved') return ['Close', 'Reopen', 'Add Comment'];
    const actions = [team ? 'Reassign Team' : 'Assign Team', 'Add Comment', 'Escalate'];
    if (team) actions.push(allocated ? 'Reallocate Developer' : 'Allocate Developer');
    if (allocated && (status === 'Assigned' || status === 'Reopened')) {
      actions.push(ack ? 'Start Investigation' : 'Acknowledge');
    }
    if (status === 'In Progress') {
      if (allocated && !ack) actions.push('Acknowledge');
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
    'Add Comment': 'Remarks',
    Escalate: 'Remarks',
    Reopen: 'Remarks',
    Resolve: 'Resolution_Notes',
    Close: 'Closure_Notes',
  };
  const actionField = actionFields[action];
  const actionNote = noteFields[action];

  const availableActionOptions = useMemo(() => {
    if (!selectedIncident || !actionField) return [];
    if (actionField.name === 'Assigned_Team') {
      return teams
        .filter(t => t.id !== selectedIncident.Assigned_Team)
        .map(t => ({ id: t.id, label: t.Configuration_Name }));
    }
    if (actionField.name === 'Allocated_To') {
      const assignedTeam = teams.find(t => t.id === selectedIncident.Assigned_Team);
      return (assignedTeam?.Team_Members ?? [])
        .filter(m => m.id !== selectedIncident.Allocated_To)
        .map(m => ({ id: m.id, label: m.name || m.username }));
    }
    return users;
  }, [selectedIncident, actionField, teams, users]);

  const outstandingReviews = selectedIncident ? [
    selectedIncident.RCA_Required && selectedIncident.Root_Cause_Review?.Status !== 'Completed' ? 'root cause analysis' : '',
    selectedIncident.Post_Incident_Required && selectedIncident.Post_Incident_Review?.Status !== 'Completed' ? 'post-incident review' : '',
  ].filter(Boolean) : [];

  const handleConfirmAction = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedIncident) return;
    const id = selectedIncident.id;
    try {
      switch (action) {
        case 'Assign Team':
        case 'Reassign Team':
          await assignTeam({ Incident_Id: id, Assigned_Team: Number(actionChoice) }).unwrap();
          break;
        case 'Allocate Developer':
        case 'Reallocate Developer':
          await allocateDeveloper({ Incident_Id: id, Allocated_To: Number(actionChoice) }).unwrap();
          break;
        case 'Acknowledge':
          await acknowledge({ Incident_Id: id }).unwrap();
          break;
        case 'Start Investigation':
          await startInvestigation({ Incident_Id: id }).unwrap();
          break;
        case 'Add Comment':
          await addComment({ Incident_Id: id, Remarks: actionNotes.trim() }).unwrap();
          break;
        case 'Escalate':
          await escalate({ Incident_Id: id, Recipient_Id: Number(actionChoice), Remarks: actionNotes.trim() }).unwrap();
          break;
        case 'Resolve':
          await resolve({ Incident_Id: id, Resolution_Notes: actionNotes.trim() }).unwrap();
          break;
        case 'Close':
          await closeIncident({ Incident_Id: id, Closure_Notes: actionNotes.trim() }).unwrap();
          break;
        case 'Reopen':
          await reopenIncident({ Incident_Id: id, Remarks: actionNotes.trim() }).unwrap();
          break;
      }
      showSuccess(`${action} completed for ${selectedIncident.Incident_Id}.`);
      chooseAction('');
    } catch (err) {
      showError(err);
    }
  };

  // Config CRUD
  const resetConfigForm = () => {
    setEditingConfig(null);
    setConfigForm({
      Configuration_Code: '',
      Configuration_Name: '',
      Description: '',
      Status: 'Active',
      Team_Lead: '',
      Team_Members: [],
      RCA_Required: false,
      Post_Incident_Required: false,
    });
  };

  const handleSaveConfig = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const payload: Record<string, unknown> = {
        Configuration_Type: configType,
        Configuration_Code: configForm.Configuration_Code.trim(),
        Configuration_Name: configForm.Configuration_Name.trim(),
        Description: configForm.Description.trim() || null,
        Status: configForm.Status,
      };
      if (configType === 'team') {
        payload.Team_Lead = configForm.Team_Lead ? Number(configForm.Team_Lead) : null;
        payload.Team_Members = configForm.Team_Members.map(Number);
      }
      if (configType === 'priority') {
        payload.RCA_Required = configForm.RCA_Required;
        payload.Post_Incident_Required = configForm.Post_Incident_Required;
      }
      if (editingConfig) {
        await updateConfig({ id: editingConfig.id, ...payload }).unwrap();
        showSuccess(`Updated configuration "${configForm.Configuration_Name}".`);
      } else {
        await createConfig(payload).unwrap();
        showSuccess(`Created configuration "${configForm.Configuration_Name}".`);
      }
      resetConfigForm();
    } catch (err) {
      showError(err);
    }
  };

  const handleDeleteConfig = async (record: IncidentConfigurationRecord) => {
    try {
      await deleteConfig(record.id).unwrap();
      showSuccess(`Deleted configuration "${record.Configuration_Name}".`);
      if (editingConfig?.id === record.id) resetConfigForm();
    } catch (err) {
      showError(err);
    }
  };

  // SLA Policy CRUD
  const resetSlaForm = () => {
    setEditingSla(null);
    setSlaForm({
      SLA_Code: '',
      SLA_Name: '',
      Priority_Id: '',
      Response_Time: '',
      Resolution_Time: '',
      Description: '',
      Status: 'Active',
    });
  };

  const handleSaveSla = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const responseTime = Number(slaForm.Response_Time);
    const resolutionTime = Number(slaForm.Resolution_Time);
    if (responseTime <= 0 || resolutionTime < responseTime) {
      return showError('Require 0 < Response Time <= Resolution Time.');
    }
    try {
      const payload = {
        SLA_Code: slaForm.SLA_Code.trim(),
        SLA_Name: slaForm.SLA_Name.trim(),
        Priority_Id: Number(slaForm.Priority_Id),
        Response_Time: responseTime,
        Resolution_Time: resolutionTime,
        Description: slaForm.Description.trim() || null,
        Status: slaForm.Status,
      };
      if (editingSla) {
        await updateSla({ id: editingSla.id, ...payload }).unwrap();
        showSuccess(`Updated SLA policy "${slaForm.SLA_Name}".`);
      } else {
        await createSla(payload).unwrap();
        showSuccess(`Created SLA policy "${slaForm.SLA_Name}".`);
      }
      resetSlaForm();
    } catch (err) {
      showError(err);
    }
  };

  // RCA & Post-Incident Create
  const handleSaveRca = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await createReview({
        Incident_Id: Number(rcaForm.Incident_Id),
        Review_Type: 'root_cause',
        Review_Title: rcaForm.Review_Title.trim(),
        Impact_Analysis: rcaForm.Impact_Analysis.trim(),
        Root_Cause: rcaForm.Root_Cause.trim(),
        Corrective_Action: rcaForm.Corrective_Action.trim(),
        Preventive_Action: rcaForm.Preventive_Action.trim() || null,
      }).unwrap();
      showSuccess('Root cause analysis saved.');
      setRcaForm({ Incident_Id: '', Review_Title: '', Impact_Analysis: '', Root_Cause: '', Corrective_Action: '', Preventive_Action: '' });
    } catch (err) {
      showError(err);
    }
  };

  const handleSavePostIncident = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const payload: Record<string, unknown> = {
        Incident_Id: Number(postForm.Incident_Id),
        Review_Type: 'post_incident',
        Review_Title: postForm.Review_Title.trim(),
        Lessons_Learned: postForm.Lessons_Learned.trim(),
        Preventive_Action: postForm.Preventive_Action.trim(),
      };
      if (trackAction) {
        payload.Action_Owner = Number(postForm.Action_Owner);
        payload.Action_Due_Date = postForm.Action_Due_Date;
        payload.Action_Status = postForm.Action_Status;
      }
      await createReview(payload).unwrap();
      showSuccess('Post-incident review saved.');
      setPostForm({ Incident_Id: '', Review_Title: '', Lessons_Learned: '', Preventive_Action: '', Action_Owner: '', Action_Due_Date: '', Action_Status: 'Pending' });
      setTrackAction(false);
    } catch (err) {
      showError(err);
    }
  };

  const saveDraftReview = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draftReview) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await updateReview({ ...fields, id: draftReview.id }).unwrap();
      setDraftReview(null);
      showSuccess('Review draft updated.');
    } catch (error) {
      showError(error);
    }
  };

  const draftActions = (review: IncidentReviewRecord) => (
    <>
      <Button variant="outline" size="sm" onClick={() => setDraftReview(review)}>Edit</Button>
      <Button variant="outline" size="sm" onClick={() => handleCompleteReview(review)}>Complete</Button>
      <Button variant="ghost" size="sm" aria-label="Delete review draft" onClick={async () => {
        if (!window.confirm('Delete draft review #' + review.id + '?')) return;
        try {
          await deleteReview(review.id).unwrap();
          showSuccess('Review draft deleted.');
        } catch (error) {
          showError(error);
        }
      }}><Trash2 className="h-4 w-4 text-rose-600" /></Button>
    </>
  );

  const handleCompleteReview = async (review: IncidentReviewRecord) => {
    try {
      await completeReview({ Review_Id: review.id }).unwrap();
      showSuccess(`Completed review #${review.id}.`);
    } catch (err) {
      showError(err);
    }
  };

  const handleUpdateReviewAction = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!updatingReviewAction) return;
    try {
      await updateReviewAction({
        Review_Id: updatingReviewAction.id,
        Action_Status: newActionStatus,
      }).unwrap();
      showSuccess(`Updated preventive action status to ${newActionStatus}.`);
      setUpdatingReviewAction(null);
    } catch (err) {
      showError(err);
    }
  };

  const exportIncidents = async () => {
    try {
      await download({ ...criteria, format }).unwrap();
    } catch (error) {
      showError(error);
    }
  };

  // --------------------------------------------------
  // DERIVED OVERVIEW & HEALTH DATA
  // --------------------------------------------------

  const overview = overviewQuery.currentData;
  const overviewTotal = overview?.Total_Incidents ?? 0;
  const overviewOpen = overview?.Overview_Groups?.Open ?? 0;
  const overviewInProgress = overview?.Overview_Groups?.In_Progress ?? 0;
  const overviewResolved = overview?.Overview_Groups?.Resolved ?? 0;
  const overviewOverdue = overview?.Overdue_Incidents ?? 0;
  const overviewMttr = overview ? formatMinutes(overview.MTTR_Minutes) : '—';

  const priorityDist = (overview?.Incidents_By_Priority ?? []).map((row, idx) => ({
    label: row.Priority_Id__Configuration_Name || (row.Priority_Id ? configNameMap.get(row.Priority_Id) || `#${row.Priority_Id}` : 'Unknown'),
    count: row.count,
    percentage: row.percentage,
    color: PRIORITY_COLORS[idx % PRIORITY_COLORS.length],
  }));

  let sliceStart = 0;
  const priorityGradient = priorityDist.map(({ percentage, color }) => {
    const start = sliceStart;
    sliceStart += percentage;
    return `${color} ${start}% ${sliceStart}%`;
  }).join(', ');

  const statusDist = [
    { label: 'Open', count: overviewOpen },
    { label: 'In Progress', count: overviewInProgress },
    { label: 'Resolved', count: overviewResolved },
  ].map(s => ({
    ...s,
    pct: overviewTotal ? ((s.count / overviewTotal) * 100).toFixed(1) : '0.0',
  }));

  const trendData = (trendQuery.currentData ?? []).map(p => ({
    day: formatDateShort(p.Date),
    Opened: p.Open,
    Resolved: p.Resolved,
    'In Progress': p.In_Progress,
  }));

  const health = healthQuery.currentData;
  const serviceRows = useMemo(() => {
    const s = health?.Services;
    const m = health?.Metrics ?? {};
    const fmtUptime = (v: number | null | undefined) => (v !== null && v !== undefined ? `${v.toFixed(2)}%` : '—');
    const latency = m.Application_P95_Latency_Seconds;
    return [
      { name: 'Application', status: s?.Application ?? 'Unknown', uptime: fmtUptime(m.Application_Probe_Uptime_Percentage), extra: latency !== null && latency !== undefined ? `${Math.round(latency * 1000)} ms (P95)` : undefined },
      { name: 'Database', status: s?.Database ?? 'Unknown', uptime: fmtUptime(m.Database_Probe_Uptime_Percentage) },
      { name: 'Storage', status: s?.Storage ?? 'Unknown', uptime: fmtUptime(m.Storage_Probe_Uptime_Percentage) },
      { name: 'Integration', status: s?.Integration ?? 'Unknown', uptime: fmtUptime(m.Integration_Probe_Uptime_Percentage) },
      { name: 'Server', status: s?.Server ?? 'Unknown', uptime: fmtUptime(m.Server_Scrape_Uptime_Percentage) },
    ];
  }, [health]);

  const slaOverview = slaOverviewQuery.currentData;
  const slaTrackingRows = slaTrackingQuery.currentData?.results ?? [];
  const breachRows = slaTrackingRows.filter(
    i => i.SLA?.response.status === 'breached' || i.SLA?.resolution.status === 'breached',
  );

  // --------------------------------------------------
  // INCIDENT TABLE COMPONENT
  // --------------------------------------------------

  const IncidentTable = ({ rows, compact = false, loading = false }: { rows: IncidentMasterRecord[]; compact?: boolean; loading?: boolean }) => (
    <div className="overflow-x-auto">
      <table className={`w-full text-left text-xs ${compact ? 'min-w-[620px]' : 'min-w-[780px]'} ${compact ? '[&_td]:px-2 [&_td]:py-1.5 [&_th]:px-2 [&_th]:py-1.5' : ''}`}>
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
          {loading ? (
            <tr>
              <td colSpan={8} className="p-8 text-center text-slate-500">
                <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin text-[#5916ee]" /> Loading incidents...</span>
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={8} className="p-8 text-center text-slate-500">No incidents found.</td>
            </tr>
          ) : (
            rows.map(item => {
              const priorityLabel = item.Priority_Name || configNameMap.get(item.Priority_Id) || `#${item.Priority_Id}`;
              const assignee = item.Allocated_Developer?.name || (item.Allocated_To ? userNameMap.get(item.Allocated_To) || `User #${item.Allocated_To}` : 'Unallocated');
              const slaText = item.SLA
                ? formatRemaining(item.SLA.resolution.remaining_seconds, item.SLA.resolution.status)
                : item.Resolution_Due_Date
                  ? formatDateTime(item.Resolution_Due_Date)
                  : '—';
              return (
                <tr key={item.id} className="transition-colors hover:bg-purple-50/40">
                  <td className="p-3 font-semibold text-purple-700">{item.Incident_Id}</td>
                  <td className="max-w-52 p-3 font-medium text-slate-800">{item.Incident_Title}</td>
                  <td className="p-3"><StatusBadge status={priorityLabel} /></td>
                  <td className="p-3"><StatusBadge status={item.Status} /></td>
                  <td className="p-3 text-slate-600">{assignee}</td>
                  <td className="whitespace-nowrap p-3 text-slate-500">{formatDateTime(item.Created_Date)}</td>
                  <td className="whitespace-nowrap p-3 font-medium text-slate-600">{slaText}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          const actionable = !['Resolved', 'Closed'].includes(item.Status);
                          const initialAction = actionable && quickAction === 'assign'
                            ? (item.Assigned_Team ? 'Reassign Team' : 'Assign Team')
                            : actionable && quickAction === 'escalate' ? 'Escalate' : '';
                          chooseAction(initialAction);
                          setQuickAction(null);
                          setSelectedIncidentId(item.id);
                        }}
                        className="rounded-lg p-1.5 text-purple-700 hover:bg-purple-100"
                        title="View incident"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {!compact && !['Resolved', 'Closed'].includes(item.Status) && (
                        <button
                          type="button"
                          title="Edit incident"
                          onClick={() => openEditor(item)}
                          className="rounded-lg p-1.5 text-purple-700 hover:bg-purple-100"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      {!compact && (
                        <button
                          type="button"
                          title="Delete incident"
                          onClick={() => handleDeleteIncident(item)}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );

  // --------------------------------------------------
  // INCIDENT EDITOR SIDE PANEL
  // --------------------------------------------------

  const editorPanel = editor && (
    <aside aria-labelledby="incident-editor-heading" className="min-w-0">
      <Card className="gap-0 border border-slate-200 bg-white py-0 shadow-sm ring-0">
        <header className="flex items-start gap-3 border-b border-slate-200 px-4 py-4">
          <span className="rounded-lg bg-violet-50 p-2 text-[#5916ee]">
            {editing ? <Pencil className="h-5 w-5" aria-hidden="true" /> : <CirclePlus className="h-5 w-5" aria-hidden="true" />}
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="incident-editor-heading" className="text-sm font-bold text-slate-950">{editing ? 'Edit Incident' : 'Create Incident'}</h2>
            <p className="mt-1 text-xs text-slate-500">
              {editing ? `Update ${editor.Incident_Id}.` : 'Record the issue and affected tenants. Assignment and escalation happen after creation.'}
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Close incident form" onClick={closeEditor}>
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </header>

        <form id="incident-editor" onSubmit={handleSaveIncident} className="space-y-4 px-4 py-4">
          <label className="block space-y-1.5 text-xs font-semibold">
            <span>Incident title *</span>
            <input
              ref={editorTitleRef}
              required
              maxLength={250}
              value={newIncident.Incident_Title}
              onChange={e => setNewIncident(prev => ({ ...prev, Incident_Title: e.target.value }))}
              placeholder="Enter incident title"
              className={FIELD_CLASS}
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold">
            <span>Description *</span>
            <textarea
              required
              rows={3}
              value={newIncident.Description}
              onChange={e => setNewIncident(prev => ({ ...prev, Description: e.target.value }))}
              placeholder="Describe the incident"
              className="w-full resize-y rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-purple-400"
            />
          </label>

          <fieldset className="space-y-3 border-t border-slate-100 pt-3">
            <legend className="flex items-center gap-2 pr-2 text-xs font-bold text-slate-900">
              <Layers className="h-4 w-4 text-[#5916ee]" aria-hidden="true" /> Classification and impact
            </legend>

            <label className="block space-y-1.5 text-xs font-semibold">
              <span>Product *</span>
              <select
                required
                disabled={editing}
                value={newIncident.Product_Id}
                className={`${FIELD_CLASS} disabled:bg-slate-50 disabled:text-slate-500`}
                onChange={e => {
                  const product = e.target.value;
                  setTenantSearch('');
                  const org = productOrg(product);
                  const keep = (id: string) => configs.some(c => String(c.id) === id &&
                    (c.Organization_Id == null || c.Organization_Id === org)) ? id : '';
                  setNewIncident(prev => ({
                    ...prev, Product_Id: product, Affected_Profiles: [], Affected_Tenants: [], All_Tenants_Affected: false,
                    Category_Id: keep(prev.Category_Id), Priority_Id: keep(prev.Priority_Id), Source_Id: keep(prev.Source_Id),
                  }));
                  setEditorError('');
                }}
              >
                <option value="">{productQuery.isLoading ? 'Loading products…' : productQuery.isError ? 'Products unavailable'
                  : !editing && !editorProducts.some(p => p.can_create) ? 'No eligible products' : 'Select product'}</option>
                {editorProducts.filter(p => editing || p.can_create).map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </label>

            {configDropdownQuery.isFetching ? <p role="status">Loading incident settings…</p>
              : configDropdownQuery.isError || options.isError ? (
                <p role="alert">Could not load dropdowns. <button type="button" className="underline" onClick={handleRefresh}>Retry</button></p>
              ) : !options.isFetching && missingSettings.length > 0 && !newIncident.Product_Id ? (
                <p className="text-xs text-slate-600">Select a product to see its available incident settings.</p>
              ) : !options.isFetching && missingSettings.length > 0 && (
                <div role="status" className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                  Missing active settings: {missingSettings.join(', ')}. Add them in Configuration, then set an SLA for each priority.
                  <div className="mt-2 flex gap-3">
                    <button type="button" className="underline" onClick={() => {
                      resetConfigForm();
                      setConfigType(!categories.length ? 'category' : !editorPriorities.length ? 'priority' : 'source');
                      setActiveTab('Configuration');
                    }}>Open Configuration</button>
                    <button type="button" className="underline" onClick={handleRefresh}>Refresh options</button>
                  </div>
                </div>
              )}
            <label className="block space-y-1.5 text-xs font-semibold">
              <span>Category *</span>
              <select
                required
                value={newIncident.Category_Id}
                className={FIELD_CLASS}
                onChange={e => setNewIncident(prev => ({ ...prev, Category_Id: e.target.value }))}
              >
                <option value="">Select category</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.Configuration_Name}</option>)}
              </select>
            </label>

            <label className="block space-y-1.5 text-xs font-semibold">
              <span>Priority *</span>
              <select
                required
                disabled={editing}
                value={newIncident.Priority_Id}
                className={`${FIELD_CLASS} disabled:bg-slate-50 disabled:text-slate-500`}
                onChange={e => setNewIncident(prev => ({ ...prev, Priority_Id: e.target.value }))}
              >
                <option value="">Select priority</option>
                {editorPriorities.map(p => <option key={p.id} value={p.id}>{p.Configuration_Name}</option>)}
              </select>
            </label>

            <label className="block space-y-1.5 text-xs font-semibold">
              <span>Source *</span>
              <select
                required
                value={newIncident.Source_Id}
                className={FIELD_CLASS}
                onChange={e => setNewIncident(prev => ({ ...prev, Source_Id: e.target.value }))}
              >
                <option value="">Select source</option>
                {sources.map(s => <option key={s.id} value={s.id}>{s.Configuration_Name}</option>)}
              </select>
            </label>

            <label className="flex items-start gap-2 text-xs">
              <input
                type="checkbox"
                checked={newIncident.All_Tenants_Affected}
                disabled={!newIncident.Product_Id}
                onChange={e => setNewIncident(prev => ({ ...prev, All_Tenants_Affected: e.target.checked, Affected_Profiles: [], Affected_Tenants: [] }))}
              />
              All tenants using this product are affected
            </label>

            {!newIncident.All_Tenants_Affected && (
              <fieldset className="space-y-2 rounded-lg border border-slate-200 px-3 pb-3 pt-1">
                <legend className="px-1 text-xs font-semibold">Affected tenants *</legend>
                {!newIncident.Product_Id && <p className="text-xs text-slate-500">Select a product to load tenants.</p>}
                {newIncident.Product_Id && affectedTenantsQuery.isFetching && (
                  <p className="text-xs text-slate-500">Loading tenants...</p>
                )}
                {newIncident.Product_Id && !affectedTenantsQuery.isError && !affectedTenantsQuery.isFetching && tenantChoices.length === 0 && (
                  <p className="text-xs text-slate-500">No tenants linked to this product.</p>
                )}
                {tenantChoices.length > 0 && (
                  <input type="search" aria-label="Search affected tenants" placeholder="Search by name or code"
                    className={FIELD_CLASS} value={tenantSearch} onChange={e => setTenantSearch(e.target.value)} />
                )}
                {tenantChoices.length > 0 && !visibleTenants.length && <p className="text-xs">No matching tenants.</p>}
                <div className="max-h-48 space-y-1.5 overflow-y-auto">
                  {visibleTenants.map(tenant => {
                    const id = String(tenant.id);
                    const field = 'tenant_name' in tenant ? 'Affected_Profiles' : 'Affected_Tenants';
                    return (
                      <label key={field + id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50">
                        <input
                          type="checkbox"
                          value={id}
                          checked={newIncident[field].includes(id)}
                          onChange={e => {
                            const checked = e.target.checked;
                            setNewIncident(prev => ({
                              ...prev,
                              [field]: checked ? [...prev[field], id] : prev[field].filter(v => v !== id),
                            }));
                          }}
                        />
                        {'tenant_name' in tenant ? <>
                          <span>{tenant.tenant_name}</span>
                          <span className="ml-auto text-slate-500">{tenant.tenant_code}</span>
                        </> : tenant.Organization_Name}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {editing ? (
              <p className="text-xs text-slate-500">Product and priority are fixed after creation.</p>
            ) : slaPoliciesQuery.isFetching || options.isFetching ? (
              <p role="status">Loading SLA policies…</p>
            ) : slaPoliciesQuery.isError || options.isError ? (
              <p role="alert">SLA information unavailable. Retry loading the settings.</p>
            ) : selectedPolicy ? (
              <p className="text-xs text-slate-500">
                SLA ({selectedPolicy.SLA_Name}): respond within {selectedPolicy.Response_Time}m, resolve within {selectedPolicy.Resolution_Time}m.
              </p>
            ) : newIncident.Priority_Id ? (
              <p className="text-xs text-amber-700">This priority needs exactly one applicable active policy.{' '}
                <button type="button" className="underline" onClick={() => {
                  if (!editingSla && !slaForm.Priority_Id) {
                    setSlaForm(prev => ({ ...prev, Priority_Id: newIncident.Priority_Id }));
                  }
                  setActiveTab('SLAs');
                }}>Open SLAs</button>
              </p>
            ) : null}
          </fieldset>

          {editorError && (
            <div role="alert" className="rounded-lg bg-red-50 p-3 text-xs text-red-800">
              {editorError}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-3">
            <Button type="button" variant="outline" onClick={closeEditor}>Cancel</Button>
            <Button
              type="submit"
              disabled={createIncidentState.isLoading || updateIncidentState.isLoading ||
                (!newIncident.All_Tenants_Affected && (affectedTenantsQuery.isError || affectedTenantsQuery.isFetching)) ||
                configDropdownQuery.isFetching ||
                (!editing && (productList.isFetching || productList.isError || slaPoliciesQuery.isFetching || slaPoliciesQuery.isError || options.isFetching ||
                  options.isError || configDropdownQuery.isError || missingSettings.length > 0 ||
                  (!!newIncident.Priority_Id && !selectedPolicy)))}
              className="gap-1.5 bg-[#5916ee] text-white hover:bg-[#4810c7]"
            >
              {(createIncidentState.isLoading || updateIncidentState.isLoading)
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : <Save className="h-4 w-4" />}
              {editing ? 'Save Changes' : 'Create Incident'}
            </Button>
          </div>
        </form>
      </Card>
    </aside>
  );

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="min-h-screen space-y-3 bg-white p-4 sm:p-5">
      {/* HEADER */}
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
          {dated && <><label className="relative inline-flex items-center text-[#5916ee]">
            <CalendarDays className="pointer-events-none absolute left-3 h-4 w-4" aria-hidden="true" />
            <select
              aria-label="Reporting period"
              value={duration}
              onChange={e => { setDuration(e.target.value as (typeof PERIODS)[number]); setPage(1); }}
              className="h-9 appearance-none rounded-lg border border-indigo-200 bg-white pl-9 pr-8 text-xs font-semibold text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              {PERIODS.map(period => <option key={period}>{period}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-slate-950" aria-hidden="true" />
          </label>
          {duration === 'Custom' && (
            <div className="flex gap-2">
              <label>From<input aria-label="From date" type="date" value={fromDate} max={toDate || undefined} onChange={e => { setFromDate(e.target.value); setPage(1); }} className={FIELD_CLASS} /></label>
              <label>To<input aria-label="To date" type="date" value={toDate} min={fromDate || undefined} onChange={e => { setToDate(e.target.value); setPage(1); }} className={FIELD_CLASS} /></label>
            </div>
          )}</>}

          <Button
            id="incident-create-trigger"
            size="sm"
            onClick={() => editor === 'create' ? setActiveTab('Incidents') : openEditor()}
            className="h-9 gap-2 bg-[#5916ee] px-4 text-white hover:bg-[#4810c7]"
          >
            <Plus className="h-4 w-4" /> {editor === 'create' ? 'Resume incident' : 'Create Incident'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            className="h-9 gap-2 border-[#5916ee] bg-white px-4 text-[#5916ee] hover:bg-purple-50"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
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
                  if (tab.name !== 'Incidents' && editor !== 'create') setEditor(null);
                  if (tab.name === 'Service Health' && !healthQuery.isUninitialized) {
                    healthQuery.refetch();
                  }
                  setQuickAction(null);
                  setFeedback(null);
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-bold transition-colors ${
                  active ? 'bg-[#5916ee] text-white' : 'text-slate-900 hover:bg-indigo-50'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-white' : 'text-[#5916ee]'}`} />
                {tab.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* FEEDBACK */}
      {invalidDates && <p role="alert">Choose a valid From and To date, up to 366 days inclusive.</p>}
      {!invalidDates && tabError && (
        <div role="alert" className="rounded-lg border p-3 text-sm text-rose-700">
          Could not load {activeTab}. {extractApiError(tabError.error)}{' '}
          <Button variant="outline" size="sm" onClick={handleRefresh}>Retry</Button>
        </div>
      )}
      {!invalidDates && !tabError && tabLoading && <p role="status">Loading {activeTab}…</p>}
      {[options, configDropdownQuery, affectedTenantsQuery, slaPoliciesQuery, healthQuery, productList].map((query, index) =>
        query.isError && !tabQueries.some(q => q === query) ? (
          <div key={index} role="alert" className="text-xs text-rose-700">
            Could not load {['products and users', 'incident settings', 'affected tenants', 'SLA policies', 'service health', 'incident products'][index]}.{' '}
            <Button variant="outline" size="sm" onClick={() => query.refetch()}>Retry</Button>
          </div>
        ) : null)}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between rounded-lg border px-4 py-3 text-xs ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-purple-200 bg-purple-50 text-purple-700'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'error' ? <CircleAlert className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            {feedback.text}
          </span>
          <button type="button" onClick={() => setFeedback(null)}><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* ==================================================
          OVERVIEW
      ================================================== */}
      {activeTab === 'Overview' && !invalidDates && !tabError && !tabLoading && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <MetricCard overview label="Total Incidents" value={overviewQuery.isLoading ? '…' : String(overviewTotal)} icon={AlertTriangle} />
            <MetricCard overview label="Open" value={overviewQuery.isLoading ? '…' : String(overviewOpen)} icon={DottedCircle} />
            <MetricCard overview label="Resolved" value={overviewQuery.isLoading ? '…' : String(overviewResolved)} icon={CheckCircle2} />
            <MetricCard overview label="In Progress" value={overviewQuery.isLoading ? '…' : String(overviewInProgress)} icon={PauseCircle} />
            <MetricCard overview label="Overdue (SLA Breach)" value={overviewQuery.isLoading ? '…' : String(overviewOverdue)} icon={CalendarDays} color="rose" />
            <MetricCard overview label="MTTR" value={overviewQuery.isLoading ? '…' : overviewMttr} sub="Average resolve time" icon={Timer} />
          </div>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1.35fr_1fr_1fr]">
            <Card className="min-w-0 gap-0 border border-indigo-100 py-0 shadow-none ring-0">
              <SectionTitle title="Incidents Trend" icon={ChartNoAxesColumnIncreasing} />
              <CardContent className="px-3 pb-2">
                {trendQuery.isLoading ? (
                  <div className="flex h-40 items-center justify-center text-xs text-slate-500">Loading trend...</div>
                ) : !trendData.length ? (
                  <div className="flex h-40 items-center justify-center text-xs text-slate-500">No trend data for selected period.</div>
                ) : (
                  <div className="h-40 min-w-0">
                    <ResponsiveContainer width="100%" height={160} minWidth={0}>
                      <AreaChart data={trendData} margin={{ top: 6, right: 12, left: -21, bottom: 0 }}>
                        <CartesianGrid vertical={false} stroke="#eef0fa" />
                        <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#475569' }} />
                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#475569' }} />
                        <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#e0e7ff', fontSize: 11 }} />
                        <Legend content={() => (
                          <div className="flex justify-center gap-4 text-[10px] font-semibold text-slate-800">
                            {[['Opened', '#5916ee'], ['Resolved', '#23ae15'], ['In Progress', '#1597f4']].map(([label, color]) => (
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
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="min-w-0 gap-0 border border-indigo-100 py-0 shadow-none ring-0">
              <SectionTitle title="Incidents by Priority" icon={Timer} />
              <CardContent className="flex flex-col items-center gap-4 px-4 pb-4 sm:flex-row">
                <div
                  className="relative h-32 w-32 shrink-0 rounded-full"
                  style={{ background: overviewTotal ? `conic-gradient(${priorityGradient})` : '#eef2ff' }}
                >
                  <div className="absolute inset-[22px] flex flex-col items-center justify-center rounded-full bg-white">
                    <span className="text-2xl font-extrabold leading-tight text-slate-950">{overviewTotal}</span>
                    <span className="text-xs text-slate-600">Incidents</span>
                  </div>
                </div>
                <div className="w-full space-y-2.5">
                  {priorityDist.length === 0 && <p className="text-xs text-slate-500">No priority data.</p>}
                  {priorityDist.map(item => (
                    <div key={item.label} className="flex justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2 font-semibold text-slate-700">
                        <span className="h-3 w-3 rounded" style={{ background: item.color }} />
                        {item.label}
                      </span>
                      <span className="whitespace-nowrap font-semibold text-slate-900">{item.count} ({item.percentage}%)</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="min-w-0 gap-0 border border-indigo-100 py-0 shadow-none ring-0">
              <SectionTitle title="Incident Status Distribution" icon={Layers} />
              <CardContent className="space-y-5 px-4 pt-3">
                {statusDist.map(item => (
                  <div key={item.label} className="grid grid-cols-[5.5rem_minmax(0,1fr)_3rem] items-center gap-2 text-xs font-semibold">
                    <span className="text-slate-800">{item.label}</span>
                    <div className="h-3 overflow-hidden rounded-full bg-violet-100">
                      <div className="h-full rounded-full bg-[#5916ee]" style={{ width: `${item.pct}%` }} />
                    </div>
                    <span className="text-right text-slate-900">{item.pct}%</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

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
                <IncidentTable compact rows={(overview?.Recent_Incidents ?? []).slice(0, 5)} loading={overviewQuery.isLoading} />
              </CardContent>
            </Card>

            <Card className="gap-0 border border-indigo-100 py-0 shadow-none ring-0 xl:col-span-4">
              <SectionTitle title="SLA Compliance" icon={Target} />
              <CardContent className="flex flex-wrap items-center justify-center gap-5 px-4 pb-4 pt-2">
                <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-[10px] border-emerald-400">
                  <div className="text-center">
                    <p className="text-base font-bold text-slate-900">
                      {overview?.SLA_Compliance?.resolution.compliance_percentage != null
                        ? `${overview.SLA_Compliance.resolution.compliance_percentage}%`
                        : 'No data'}
                    </p>
                    <p className="text-[10px] text-slate-500">SLA Met</p>
                  </div>
                </div>
                <div className="space-y-3 text-xs">
                  <div>
                    <p className="flex items-center gap-1.5 font-semibold text-slate-800"><CheckCircle2 className="h-4 w-4 text-green-600" /> Met</p>
                    <p className="font-bold text-emerald-700">{overview?.SLA_Compliance?.resolution.met ?? 0}</p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1.5 font-semibold text-slate-800"><CircleX className="h-4 w-4 text-red-600" /> Breached</p>
                    <p className="font-bold text-rose-600">{overview?.SLA_Compliance?.resolution.breached ?? 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            <Card className="gap-0 border border-indigo-100 py-0 shadow-none ring-0 xl:col-span-7">
              <SectionTitle title="Service Health" icon={Activity} />
              <CardContent className="grid grid-cols-2 gap-2 px-4 pb-3 sm:grid-cols-3 2xl:grid-cols-5">
                {serviceRows.map(service => (
                  <div key={service.name} className="rounded-lg border border-slate-200 px-2.5 py-2">
                    <p className="text-xs font-semibold text-slate-900">{service.name}</p>
                    <p className="mt-1 text-[10px] text-slate-500">{service.status} · {service.uptime}</p>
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
      {activeTab === 'Incidents' && !invalidDates && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <MetricCard label="Total Incidents" value={tabError || tabLoading ? "—" : String(incidentTotalCount)} icon={AlertTriangle} />
            <MetricCard label="Open (this page)" value={tabError || tabLoading ? "—" : String(incidentRows.filter(i => i.Status === 'Open').length)} icon={CircleAlert} color="amber" />
            <MetricCard label="In Progress (this page)" value={tabError || tabLoading ? "—" : String(incidentRows.filter(i => i.Status === 'In Progress').length)} icon={Activity} color="blue" />
            <MetricCard label="Resolved (this page)" value={tabError || tabLoading ? "—" : String(incidentRows.filter(i => i.Status === 'Resolved').length)} icon={CheckCircle2} color="green" />
          </div>

          <div className={`grid items-start gap-4 ${editor ? 'lg:grid-cols-[minmax(0,1fr)_minmax(18rem,34%)]' : 'grid-cols-1'}`}>
            <Card className="min-w-0">
              <SectionTitle
                title="Incident Register"
                icon={FileText}
                action={
                  <div className="flex items-center gap-2">
                    <select className={FIELD_CLASS} aria-label="Export format" value={format}
                      onChange={e => setFormat(e.target.value as IncidentExportFormat)}>
                      <option value="csv">CSV</option>
                      <option value="xlsx">Excel (.xlsx)</option>
                      <option value="pdf">PDF</option>
                    </select>
                    <Button size="sm" variant="outline" disabled={!incidentTotalCount || !!tabError || activeIncidentListQuery.isFetching || downloadState.isLoading}
                      onClick={exportIncidents} className="gap-1.5 border-purple-200 text-purple-700">
                      <Download className="h-3.5 w-3.5" /> {downloadState.isLoading ? 'Exporting…' : 'Export'}
                    </Button>
                  </div>
                }
              />

              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative min-w-48 flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      value={search}
                      onChange={e => { setSearch(e.target.value); setPage(1); }}
                      placeholder="Search by incident ID, title or description..."
                      className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-purple-400"
                    />
                  </div>

                  <select
                    value={priorityFilter}
                    onChange={e => { setPriorityFilter(e.target.value); setPage(1); }}
                    className="h-10 rounded-lg border border-slate-200 px-3 text-xs outline-none"
                  >
                    <option value="">All Priorities</option>
                    {priorities.map(p => <option key={p.id} value={p.id}>{p.Configuration_Name}</option>)}
                  </select>

                  <select
                    value={statusFilter}
                    onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
                    className="h-10 rounded-lg border border-slate-200 px-3 text-xs outline-none"
                  >
                    <option value="">All Statuses</option>
                    {options.data?.statuses.map(status => <option key={status} value={status}>{status}</option>)}
                  </select>

                  <Button size="sm" onClick={() => openEditor()} className="h-10 gap-1.5 bg-[#5916ee] text-white hover:bg-[#4810c7]">
                    <Plus className="h-4 w-4" /> New Incident
                  </Button>
                </div>

                {quickAction && (
                  <p className="text-xs font-medium text-purple-700">
                    Open an active incident to {quickAction === 'assign' ? 'assign its team' : 'escalate it'}.
                  </p>
                )}

                {!tabError && <><IncidentTable rows={incidentRows} loading={activeIncidentListQuery.isFetching} />

                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                  <span>Showing {incidentRows.length} of {incidentTotalCount} incidents (Page {page})</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>Previous</Button>
                    <Button size="sm" variant="outline" disabled={page * 10 >= incidentTotalCount} onClick={() => setPage(p => p + 1)}>Next</Button>
                  </div>
                </div></>}
              </CardContent>
            </Card>
            {editorPanel}
          </div>
        </div>
      )}

      {/* ==================================================
          SERVICE HEALTH
      ================================================== */}
      {activeTab === 'Service Health' && !invalidDates && !tabError && !tabLoading && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
              <MetricCard label="Service Categories" value={String(serviceRows.length)} icon={Server} />
              <MetricCard
                label="Operational"
                value={String(serviceRows.filter(s => ['Available', 'Traffic Observed', 'Metrics Available'].includes(s.status)).length)}
                icon={CheckCircle2}
                color="green"
              />
              <MetricCard
                label="Issues / Unknown"
                value={String(serviceRows.filter(s => ['Unavailable', 'Errors Observed', 'Degraded', 'Unknown'].includes(s.status)).length)}
                icon={AlertTriangle}
                color="amber"
              />
            </div>
          </div>

          <Card>
            <SectionTitle
              title="Service Status Monitoring"
              icon={Activity}
              action={
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Filter service health by product"
                    value={healthProductId}
                    onChange={e => setHealthProductId(e.target.value)}
                    className="h-8 rounded-lg border border-slate-200 px-2 text-xs outline-none"
                  >
                    <option value="">All / Host Metrics</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                  <Badge variant="outline">{health?.Last_Updated ? `Updated ${formatDateTime(health.Last_Updated)}` : 'Prometheus'}</Badge>
                </div>
              }
            />
            <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {serviceRows.map(service => (
                <div key={service.name} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="rounded-lg bg-purple-50 p-2 text-purple-700"><Server className="h-4 w-4" /></div>
                      <p className="text-sm font-semibold text-slate-800">{service.name}</p>
                    </div>
                    <StatusBadge status={service.status} />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[10px] text-slate-500">Uptime (24h)</p>
                      <p className="mt-1 text-lg font-bold">{service.uptime}</p>
                    </div>
                    {service.extra && (
                      <div>
                        <p className="text-[10px] text-slate-500">Application latency</p>
                        <p className="mt-1 text-lg font-bold">{service.extra}</p>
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
      {activeTab === 'SLAs' && !invalidDates && !tabError && !tabLoading && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <MetricCard
              label="SLA Compliance"
              value={slaOverview?.SLA_Compliance.resolution.compliance_percentage != null ? `${slaOverview.SLA_Compliance.resolution.compliance_percentage}%` : 'No data'}
              sub="Resolution compliance"
              icon={ShieldCheck}
              color="green"
            />
            <MetricCard label="SLA Met" value={String(slaOverview?.SLA_Compliance.resolution.met ?? 0)} sub="Within target" icon={CheckCircle2} color="green" />
            <MetricCard label="SLA Breached" value={String(slaOverview?.SLA_Breached_Incidents ?? 0)} sub="Exceeded target" icon={AlertTriangle} color="rose" />
            <MetricCard label="SLA Pending" value={String(slaOverview?.SLA_Compliance.resolution.pending ?? 0)} sub="Awaiting evaluation" icon={Timer} color="blue" />
          </div>

          <Card>
            <SectionTitle title="SLA Policy Configuration" icon={Clock} />
            <CardContent className="space-y-4">
              <form onSubmit={handleSaveSla} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 p-4 text-xs sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="font-semibold">Policy code *</span>
                  <input required maxLength={50} value={slaForm.SLA_Code} onChange={e => setSlaForm(p => ({ ...p, SLA_Code: e.target.value }))} className={FIELD_CLASS} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Policy name *</span>
                  <input required maxLength={150} value={slaForm.SLA_Name} onChange={e => setSlaForm(p => ({ ...p, SLA_Name: e.target.value }))} className={FIELD_CLASS} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Priority *</span>
                  <select required value={slaForm.Priority_Id} onChange={e => setSlaForm(p => ({ ...p, Priority_Id: e.target.value }))} className={FIELD_CLASS}>
                    <option value="">Select priority</option>
                    {priorities.map(p => <option key={p.id} value={p.id}>{p.Configuration_Name}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Response minutes *</span>
                  <input required type="number" min="1" value={slaForm.Response_Time} onChange={e => setSlaForm(p => ({ ...p, Response_Time: e.target.value }))} className={FIELD_CLASS} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Resolution minutes *</span>
                  <input required type="number" min="1" value={slaForm.Resolution_Time} onChange={e => setSlaForm(p => ({ ...p, Resolution_Time: e.target.value }))} className={FIELD_CLASS} />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Status</span>
                  <select value={slaForm.Status} onChange={e => setSlaForm(p => ({ ...p, Status: e.target.value }))} className={FIELD_CLASS}>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </label>
                <div className="flex gap-2 sm:col-span-3">
                  <Button type="submit" size="sm" disabled={createSlaState.isLoading || updateSlaState.isLoading} className="bg-[#5916ee] text-white hover:bg-[#4810c7]">
                    <Save className="h-4 w-4" /> {editingSla ? 'Update SLA Policy' : 'Save SLA Policy'}
                  </Button>
                  {editingSla && <Button type="button" size="sm" variant="outline" onClick={resetSlaForm}>Cancel</Button>}
                </div>
              </form>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-xs">
                  <thead className="bg-purple-50 text-slate-600">
                    <tr>
                      <th className="p-3">Code</th>
                      <th className="p-3">Name</th>
                      <th className="p-3">Priority</th>
                      <th className="p-3">Response (min)</th>
                      <th className="p-3">Resolution (min)</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {slaPolicies.length === 0 && (
                      <tr><td colSpan={7} className="p-6 text-center text-slate-500">No SLA policies configured.</td></tr>
                    )}
                    {slaPolicies.map(policy => (
                      <tr key={policy.id}>
                        <td className="p-3 font-semibold text-purple-700">{policy.SLA_Code}</td>
                        <td className="p-3">{policy.SLA_Name}</td>
                        <td className="p-3"><StatusBadge status={configNameMap.get(policy.Priority_Id) || `#${policy.Priority_Id}`} /></td>
                        <td className="p-3">{policy.Response_Time}</td>
                        <td className="p-3">{policy.Resolution_Time}</td>
                        <td className="p-3"><StatusBadge status={policy.Status} /></td>
                        <td className="p-3">
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSla(policy);
                                setSlaForm({
                                  SLA_Code: policy.SLA_Code,
                                  SLA_Name: policy.SLA_Name,
                                  Priority_Id: String(policy.Priority_Id),
                                  Response_Time: String(policy.Response_Time),
                                  Resolution_Time: String(policy.Resolution_Time),
                                  Description: policy.Description ?? '',
                                  Status: policy.Status || 'Active',
                                });
                              }}
                              className="rounded p-1 text-purple-700 hover:bg-purple-50"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await deleteSla(policy.id).unwrap();
                                  showSuccess(`Deleted SLA policy "${policy.SLA_Name}".`);
                                } catch (err) {
                                  showError(err);
                                }
                              }}
                              className="rounded p-1 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <SectionTitle title="SLA Breach Monitoring" icon={AlertTriangle} />
            <CardContent className="space-y-3">
              {breachRows.map(item => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-xs">
                  <span><strong>{item.Incident_Id}</strong> — {item.Incident_Title}</span>
                  <span className="flex flex-wrap items-center gap-2">
                    {item.SLA?.response.status === 'breached' && <span>Response <StatusBadge status="Breached" /></span>}
                    {item.SLA?.resolution.status === 'breached' && <span>Resolution <StatusBadge status="Breached" /></span>}
                  </span>
                </div>
              ))}
              {!breachRows.length && <p className="text-xs text-slate-500">No SLA breaches in this period.</p>}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ==================================================
          ROOT CAUSE
      ================================================== */}
      {activeTab === 'Root Cause' && !invalidDates && !tabError && !tabLoading && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <MetricCard label="Total RCA Reports" value={String(rcaReports.length)} icon={GitBranch} />
            <MetricCard label="Completed Analysis" value={String(rcaReports.filter(r => r.Status === 'Completed').length)} icon={CheckCircle2} color="green" />
            <MetricCard label="Pending Analysis" value={String(rcaReports.filter(r => r.Status !== 'Completed').length)} icon={Clock} color="amber" />
          </div>

          <Card>
            <SectionTitle title="Create Root Cause Analysis" icon={GitBranch} />
            <CardContent>
              <form onSubmit={handleSaveRca} className="space-y-4">
                <label className="block space-y-2 text-xs font-semibold">
                  <span>Review title *</span>
                  <input required maxLength={250} value={rcaForm.Review_Title} onChange={e => setRcaForm(p => ({ ...p, Review_Title: e.target.value }))} className={FIELD_CLASS} />
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-700">Resolved Incident *</label>
                    <select required value={rcaForm.Incident_Id} onChange={e => setRcaForm(p => ({ ...p, Incident_Id: e.target.value }))} className={FIELD_CLASS}>
                      <option value="">Select a resolved incident</option>
                      {resolvedIncidents
                        .filter(item => !rcaReports.some(r => r.Incident_Id === item.id))
                        .map(item => <option key={item.id} value={item.id}>{item.Incident_Id} — {item.Incident_Title}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-700">Impact Assessment *</label>
                    <input required value={rcaForm.Impact_Analysis} onChange={e => setRcaForm(p => ({ ...p, Impact_Analysis: e.target.value }))} placeholder="Describe business and user impact" className={FIELD_CLASS} />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700">Root Cause *</label>
                  <textarea required rows={3} value={rcaForm.Root_Cause} onChange={e => setRcaForm(p => ({ ...p, Root_Cause: e.target.value }))} placeholder="Describe the actual root cause..." className="w-full rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-purple-400" />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700">Corrective Actions *</label>
                  <textarea required rows={3} value={rcaForm.Corrective_Action} onChange={e => setRcaForm(p => ({ ...p, Corrective_Action: e.target.value }))} placeholder="Actions taken to resolve..." className="w-full rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-purple-400" />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700">Preventive Actions (optional)</label>
                  <textarea rows={2} value={rcaForm.Preventive_Action} onChange={e => setRcaForm(p => ({ ...p, Preventive_Action: e.target.value }))} placeholder="Actions to prevent recurrence..." className="w-full rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-purple-400" />
                </div>

                <Button type="submit" disabled={createReviewState.isLoading} className="gap-2 bg-[#5916ee] text-white hover:bg-[#4810c7]">
                  <Save className="h-4 w-4" /> Save RCA Report
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <SectionTitle title="Recent Root Cause Reports" icon={FileText} />
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-xs">
                <thead className="bg-purple-50 text-slate-600">
                  <tr>
                    <th className="p-3">ID</th>
                    <th className="p-3">Incident</th>
                    <th className="p-3">Title</th>
                    <th className="p-3">Root Cause</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rcaReports.length === 0 && (
                    <tr><td colSpan={6} className="p-6 text-center text-slate-500">No root cause reports yet.</td></tr>
                  )}
                  {rcaReports.map(report => (
                    <tr key={report.id}>
                      <td className="p-3 font-semibold text-purple-700">#{report.id}</td>
                      <td className="p-3">#{report.Incident_Id}</td>
                      <td className="p-3">{report.Review_Title || '—'}</td>
                      <td className="max-w-xs truncate p-3">{report.Root_Cause || '—'}</td>
                      <td className="p-3"><StatusBadge status={report.Status} /></td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          {report.Status !== 'Completed' && draftActions(report)}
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
          POST INCIDENT
      ================================================== */}
      {activeTab === 'Post-Incident' && !invalidDates && !tabError && !tabLoading && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <MetricCard label="Post-Incident Reviews" value={String(postReviews.length)} icon={ClipboardCheck} />
            <MetricCard label="Completed" value={String(postReviews.filter(r => r.Status === 'Completed').length)} icon={CheckCircle2} color="green" />
            <MetricCard label="Pending Review" value={String(postReviews.filter(r => r.Status !== 'Completed').length)} icon={Clock} color="amber" />
          </div>

          <Card>
            <SectionTitle title="New Post-Incident Review" icon={ClipboardCheck} />
            <CardContent>
              <form onSubmit={handleSavePostIncident} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="space-y-2 text-xs font-semibold">
                    <span>Resolved Incident *</span>
                    <select required value={postForm.Incident_Id} onChange={e => setPostForm(p => ({ ...p, Incident_Id: e.target.value }))} className={FIELD_CLASS}>
                      <option value="">Select a resolved incident</option>
                      {resolvedIncidents
                        .filter(item => !postReviews.some(r => r.Incident_Id === item.id))
                        .map(item => <option key={item.id} value={item.id}>{item.Incident_Id} — {item.Incident_Title}</option>)}
                    </select>
                  </label>
                  <label className="space-y-2 text-xs font-semibold">
                    <span>Review title *</span>
                    <input required maxLength={250} value={postForm.Review_Title} onChange={e => setPostForm(p => ({ ...p, Review_Title: e.target.value }))} className={FIELD_CLASS} />
                  </label>
                  <label className="space-y-2 text-xs font-semibold">
                    <span>Lessons learned *</span>
                    <textarea required rows={3} value={postForm.Lessons_Learned} onChange={e => setPostForm(p => ({ ...p, Lessons_Learned: e.target.value }))} className="w-full rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-purple-400" />
                  </label>
                  <label className="space-y-2 text-xs font-semibold">
                    <span>Preventive action *</span>
                    <textarea required rows={3} value={postForm.Preventive_Action} onChange={e => setPostForm(p => ({ ...p, Preventive_Action: e.target.value }))} className="w-full rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-purple-400" />
                  </label>
                </div>

                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={trackAction} onChange={e => setTrackAction(e.target.checked)} />
                  Track the preventive action separately
                </label>

                {trackAction && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <label className="space-y-2 text-xs font-semibold">
                      <span>Action owner *</span>
                      <select required value={postForm.Action_Owner} onChange={e => setPostForm(p => ({ ...p, Action_Owner: e.target.value }))} className={FIELD_CLASS}>
                        <option value="">Select owner</option>
                        {users.map(u => <option key={u.id} value={u.id}>{u.label}</option>)}
                      </select>
                    </label>
                    <label className="space-y-2 text-xs font-semibold">
                      <span>Due date *</span>
                      <input required type="date" value={postForm.Action_Due_Date} onChange={e => setPostForm(p => ({ ...p, Action_Due_Date: e.target.value }))} className={FIELD_CLASS} />
                    </label>
                    <label className="space-y-2 text-xs font-semibold">
                      <span>Action status *</span>
                      <select value={postForm.Action_Status} onChange={e => setPostForm(p => ({ ...p, Action_Status: e.target.value as IncidentActionStatus }))} className={FIELD_CLASS}>
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </label>
                  </div>
                )}

                <Button type="submit" disabled={createReviewState.isLoading} className="gap-2 bg-[#5916ee] text-white hover:bg-[#4810c7]">
                  <Save className="h-4 w-4" /> Save Review Draft
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <SectionTitle title="Post-Incident Review Register" icon={History} />
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="bg-purple-50 text-slate-600">
                  <tr>
                    <th className="p-3">ID</th>
                    <th className="p-3">Incident</th>
                    <th className="p-3">Title</th>
                    <th className="p-3">Owner</th>
                    <th className="p-3">Due Date</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Preventive Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {postReviews.length === 0 && (
                    <tr><td colSpan={7} className="p-6 text-center text-slate-500">No post-incident reviews yet.</td></tr>
                  )}
                  {postReviews.map(review => (
                    <tr key={review.id}>
                      <td className="p-3 font-semibold text-purple-700">#{review.id}</td>
                      <td className="p-3">#{review.Incident_Id}</td>
                      <td className="p-3">{review.Review_Title || '—'}</td>
                      <td className="p-3">{review.Action_Owner ? userNameMap.get(review.Action_Owner) || `User #${review.Action_Owner}` : '—'}</td>
                      <td className="p-3">{review.Action_Due_Date || '—'}</td>
                      <td className="p-3"><StatusBadge status={review.Status} /></td>
                      <td className="p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {review.Action_Status ? <StatusBadge status={review.Action_Status} /> : '—'}
                          {review.Action_Owner && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setUpdatingReviewAction(review);
                                setNewActionStatus((review.Action_Status as IncidentActionStatus) || 'In Progress');
                              }}
                            >
                              Update Action
                            </Button>
                          )}
                          {review.Status !== 'Completed' && draftActions(review)}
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
      {activeTab === 'Configuration' && !invalidDates && !tabError && !tabLoading && (
        <div className="space-y-4">
          <form onSubmit={handleSaveConfig} className="space-y-4">
            <Card>
              <SectionTitle title="Incident Management Configuration" icon={Settings} />
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-xs font-semibold">
                  <span>Configuration type</span>
                  <select
                    value={configType}
                    onChange={e => { setConfigType(e.target.value as IncidentConfigType); resetConfigForm(); }}
                    className={FIELD_CLASS}
                  >
                    <option value="category">Category</option>
                    <option value="priority">Priority</option>
                    <option value="source">Source</option>
                    <option value="team">Team</option>
                  </select>
                </label>
                <label className="space-y-2 text-xs font-semibold">
                  <span>Status</span>
                  <select value={configForm.Status} onChange={e => setConfigForm(p => ({ ...p, Status: e.target.value }))} className={FIELD_CLASS}>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </label>
                <label className="space-y-2 text-xs font-semibold">
                  <span>Code *</span>
                  <input required maxLength={50} value={configForm.Configuration_Code} onChange={e => setConfigForm(p => ({ ...p, Configuration_Code: e.target.value }))} className={FIELD_CLASS} />
                </label>
                <label className="space-y-2 text-xs font-semibold">
                  <span>Name *</span>
                  <input required maxLength={150} value={configForm.Configuration_Name} onChange={e => setConfigForm(p => ({ ...p, Configuration_Name: e.target.value }))} className={FIELD_CLASS} />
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
                      <select value={configForm.Team_Lead} onChange={e => setConfigForm(p => ({ ...p, Team_Lead: e.target.value }))} className={FIELD_CLASS}>
                        <option value="">Select team lead</option>
                        {users.map(u => <option key={u.id} value={u.id}>{u.label}</option>)}
                      </select>
                    </label>
                    <label className="space-y-2 text-xs font-semibold">
                      <span>Team members</span>
                      <select
                        multiple
                        value={configForm.Team_Members}
                        onChange={e => {
                          const selected = Array.from(e.target.selectedOptions).map(o => o.value);
                          setConfigForm(p => ({ ...p, Team_Members: selected }));
                        }}
                        className="h-28 w-full rounded-lg border border-slate-200 p-2 text-xs"
                      >
                        {users.map(u => <option key={u.id} value={u.id}>{u.label}</option>)}
                      </select>
                    </label>
                  </>
                )}
                {configType === 'priority' && (
                  <>
                    <label className="flex items-center gap-2 text-xs">
                      <input type="checkbox" checked={configForm.RCA_Required} onChange={e => setConfigForm(p => ({ ...p, RCA_Required: e.target.checked }))} />
                      Require root cause analysis
                    </label>
                    <label className="flex items-center gap-2 text-xs">
                      <input type="checkbox" checked={configForm.Post_Incident_Required} onChange={e => setConfigForm(p => ({ ...p, Post_Incident_Required: e.target.checked }))} />
                      Require post-incident review
                    </label>
                  </>
                )}
                {(configType === 'category' || configType === 'source') && (
                  <p className="text-xs text-slate-500">Team membership and review requirements apply to teams and priorities.</p>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-end gap-2">
              {editingConfig && <Button type="button" variant="outline" onClick={resetConfigForm}>Cancel</Button>}
              <Button type="submit" disabled={createConfigState.isLoading || updateConfigState.isLoading} className="gap-2 bg-[#5916ee] text-white hover:bg-[#4810c7]">
                <Save className="h-4 w-4" /> {editingConfig ? 'Update Configuration' : 'Save Configuration'}
              </Button>
            </div>
          </form>

          <Card>
            <SectionTitle title="Configuration Records" icon={Filter} />
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[550px] text-left text-xs">
                <thead className="bg-purple-50 text-slate-600">
                  <tr>
                    <th className="p-3">Code</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {configRows.length === 0 && (
                    <tr><td colSpan={5} className="p-6 text-center text-slate-500">No records configured for {configType}.</td></tr>
                  )}
                  {configRows.map(record => (
                    <tr key={record.id}>
                      <td className="p-3 font-semibold text-purple-700">{record.Configuration_Code}</td>
                      <td className="p-3">{record.Configuration_Name}</td>
                      <td className="p-3 capitalize">{record.Configuration_Type}</td>
                      <td className="p-3"><StatusBadge status={record.Status} /></td>
                      <td className="p-3">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingConfig(record);
                              setConfigForm({
                                Configuration_Code: record.Configuration_Code,
                                Configuration_Name: record.Configuration_Name,
                                Description: record.Description ?? '',
                                Status: record.Status || 'Active',
                                Team_Lead: record.Team_Lead ? String(record.Team_Lead) : '',
                                Team_Members: (record.Team_Members ?? []).map(String),
                                RCA_Required: record.RCA_Required,
                                Post_Incident_Required: record.Post_Incident_Required,
                              });
                            }}
                            className="rounded p-1 text-purple-700 hover:bg-purple-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteConfig(record)}
                            className="rounded p-1 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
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
          INCIDENT DETAILS MODAL
      ================================================== */}
      {selectedIncidentId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-5">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <p className="text-xs font-semibold text-purple-700">{selectedIncident?.Incident_Id || `Incident #${selectedIncidentId}`}</p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">Incident Details</h2>
              </div>
              <div className="flex items-center gap-2">
                {selectedIncident && !['Resolved', 'Closed'].includes(selectedIncident.Status) && (
                  <Button size="sm" variant="outline" onClick={() => openEditor(selectedIncident)}>
                    <Pencil className="h-4 w-4" /> Edit
                  </Button>
                )}
                <button type="button" aria-label="Close incident details" onClick={() => setSelectedIncidentId(null)} className="rounded-lg p-2 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {detailsQuery.isError ? (
              <div role="alert" className="p-5">Could not load this incident. <Button onClick={() => detailsQuery.refetch()}>Retry</Button></div>
            ) : detailsQuery.isFetching || !selectedIncident ? (
              <div className="flex items-center justify-center gap-2 p-10 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-[#5916ee]" /> Loading incident details...
              </div>
            ) : (
              <div className="space-y-4 p-5">
                <h3 className="font-semibold text-slate-900">{selectedIncident.Incident_Title}</h3>

                <div className="flex flex-wrap gap-2">
                  <StatusBadge status={selectedIncident.Priority_Name} />
                  <StatusBadge status={selectedIncident.Status} />
                  {selectedIncident.Is_Escalated && <StatusBadge status="Breached" />}
                </div>

                <p className="rounded-lg bg-slate-50 p-3 text-xs leading-6 text-slate-600">
                  {selectedIncident.Description}
                </p>

                {[
                  ['Product', selectedIncident.Product?.Product_Name || selectedIncident.Product_Name || '—'],
                  ['Affected tenants', selectedIncident.All_Tenants_Affected ? 'All tenants using this product' : [
                    ...(selectedIncident.Profile_Details ?? []).map(t => t.tenant_name + ' (' + t.tenant_code + ')'),
                    ...(selectedIncident.Tenant_Details ?? []).map(t => t.Organization_Name),
                  ].join(', ') || '—'],
                  ['Category', selectedIncident.Category_Name || '—'],
                  ['Source', selectedIncident.Source_Name || '—'],
                  ['Assigned Team', selectedIncident.Assigned_Team_Name || 'Unassigned'],
                  ['Allocated Developer', selectedIncident.Allocated_Developer?.name || 'Unallocated'],
                  ['Acknowledged', selectedIncident.Acknowledged_Date ? formatDateTime(selectedIncident.Acknowledged_Date) : 'Pending'],
                  ['Opened On', formatDateTime(selectedIncident.Created_Date)],
                  ['Response SLA', selectedIncident.SLA ? `${capitalize(selectedIncident.SLA.response.status)} (due ${formatDateTime(selectedIncident.SLA.response.due_date)})` : '—'],
                  ['Resolution SLA', selectedIncident.SLA ? `${capitalize(selectedIncident.SLA.resolution.status)} (due ${formatDateTime(selectedIncident.SLA.resolution.due_date)})` : '—'],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3 border-b border-slate-100 pb-2 text-xs">
                    <span className="text-slate-500">{label}</span>
                    <span className="text-right font-semibold text-slate-800">{value}</span>
                  </div>
                ))}

                <details className="rounded-lg border border-slate-200 p-3 text-xs">
                  <summary className="cursor-pointer font-semibold">Timeline & Reviews ({selectedIncident.Timeline?.length ?? 0})</summary>
                  <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto text-slate-600">
                    {(selectedIncident.Timeline ?? []).map(entry => (
                      <li key={entry.id}>
                        <span className="font-semibold text-slate-800">{entry.Action.replaceAll('_', ' ')}</span>
                        {' · '}{formatDateTime(entry.Created_Date)}
                        {entry.Remarks ? ` — ${entry.Remarks}` : ''}
                      </li>
                    ))}
                    {selectedIncident.Root_Cause_Review && (
                      <li>Root cause review · {selectedIncident.Root_Cause_Review.Status}</li>
                    )}
                    {selectedIncident.Post_Incident_Review && (
                      <li>Post-incident review · {selectedIncident.Post_Incident_Review.Status}</li>
                    )}
                  </ul>
                </details>

                <div className="space-y-2 pt-2">
                  <p className="text-xs font-semibold">Incident actions</p>
                  {outstandingReviews.length > 0 && selectedIncident.Status === 'Resolved' && (
                    <p className="text-xs text-amber-800">Before closure, complete: {outstandingReviews.join(' and ')}.</p>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    {availableActions.map(label => (
                      <Button
                        key={label}
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={label === 'Close' && outstandingReviews.length > 0}
                        aria-pressed={action === label}
                        onClick={() => chooseAction(label)}
                        className="border-purple-200 text-purple-700 hover:bg-purple-50"
                      >
                        {label}
                      </Button>
                    ))}
                  </div>
                  {action && (
                    <form onSubmit={handleConfirmAction} className="space-y-3 rounded-lg border border-slate-200 p-3">
                      <p className="text-xs font-semibold">{action}</p>
                      {actionField && (
                        <label className="block space-y-2 text-xs">
                          <span>{actionField.label} *</span>
                          <select required value={actionChoice} onChange={e => setActionChoice(e.target.value)} className={FIELD_CLASS}>
                            <option value="">{availableActionOptions.length ? `Select ${actionField.label.toLowerCase()}` : 'No eligible options'}</option>
                            {availableActionOptions.map(opt => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
                          </select>
                        </label>
                      )}
                      {actionNote && (
                        <label className="block space-y-2 text-xs">
                          <span>{actionNote.replaceAll('_', ' ')} *</span>
                          <textarea required rows={3} value={actionNotes} onChange={e => setActionNotes(e.target.value)} className="w-full rounded-lg border border-slate-200 p-2 text-xs" />
                        </label>
                      )}
                      <Button type="submit" size="sm" disabled={actionBusy} className="gap-1.5 bg-[#5916ee] text-white hover:bg-[#4810c7]">
                        {actionBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Confirm {action}
                      </Button>
                    </form>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* UPDATE PREVENTIVE ACTION STATUS MODAL */}
      {draftReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form role="dialog" aria-label="Edit review draft" onSubmit={saveDraftReview}
            className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-auto rounded-xl bg-white p-5 text-sm">
            <h2 className="font-bold">Edit review draft #{draftReview.id}</h2>
            {(draftReview.Review_Type === 'root_cause'
              ? ['Review_Title', 'Impact_Analysis', 'Root_Cause', 'Corrective_Action', 'Preventive_Action'] as const
              : ['Review_Title', 'Lessons_Learned', 'Preventive_Action'] as const
            ).map(key => (
              <label key={key} className="block">
                {key.replaceAll('_', ' ')}
                <textarea className="block w-full rounded border p-2" name={key} defaultValue={draftReview[key] ?? ''}
                  rows={key === 'Review_Title' ? 1 : 2} maxLength={key === 'Review_Title' ? 250 : undefined}
                  required={key !== 'Preventive_Action' || draftReview.Review_Type === 'post_incident'} />
              </label>
            ))}
            {updateReviewState.isError && <p role="alert">{extractApiError(updateReviewState.error)}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => { setDraftReview(null); updateReviewState.reset(); }}>Cancel</Button>
              <Button type="submit" disabled={updateReviewState.isLoading}>Save changes</Button>
            </div>
          </form>
        </div>
      )}

      {updatingReviewAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form onSubmit={handleUpdateReviewAction} className="w-full max-w-sm space-y-4 rounded-xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Update Preventive Action</h3>
              <button type="button" onClick={() => setUpdatingReviewAction(null)}><X className="h-4 w-4" /></button>
            </div>
            <label className="block space-y-1.5 text-xs font-semibold">
              <span>Action Status</span>
              <select value={newActionStatus} onChange={e => setNewActionStatus(e.target.value as IncidentActionStatus)} className={FIELD_CLASS}>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setUpdatingReviewAction(null)}>Cancel</Button>
              <Button type="submit" size="sm" disabled={updateReviewActionState.isLoading} className="bg-[#5916ee] text-white hover:bg-[#4810c7]">Update</Button>
            </div>
          </form>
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
