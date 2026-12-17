'use client';

import React, { useMemo, useState } from 'react';
import {
  Settings,
  Clock,
  Network,
  Calendar,
  CalendarDays,
  Target,
  Plus,
  SquarePen,
  Copy,
  Trash2,
  BarChart2,
  Download,
  Loader2,
  Search,
  Play,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import {
  useBulkSaveSLAEscalationLevelsMutation,
  useCreateSLABusinessHoursMutation,
  useCreateSLAEscalationLevelMutation,
  useCreateSLAHolidayMutation,
  useCreateSLAPolicyMutation,
  useCreateSLARuleMutation,
  useDeleteSLABusinessHoursMutation,
  useDeleteSLAEscalationLevelMutation,
  useDeleteSLAHolidayMutation,
  useDeleteSLAPolicyMutation,
  useDeleteSLARuleMutation,
  useEvaluateSLAEscalationMutation,
  useEvaluateSLARuleMutation,
  useGetSLABusinessHoursPaginatedQuery,
  useGetSLABusinessHoursWithoutPaginationQuery,
  useGetSLAEscalationLevelsPaginatedQuery,
  useGetSLAEscalationLevelsWithoutPaginationQuery,
  useGetSLAHolidaysPaginatedQuery,
  useGetSLAPoliciesPaginatedQuery,
  useGetSLAPoliciesWithoutPaginationQuery,
  useGetSLAPriorityMatrixQuery,
  useGetSLARolesWithoutPaginationQuery,
  useGetSLARulesPaginatedQuery,
  useLazyExportSLABusinessHoursQuery,
  useLazyExportSLAEscalationLevelsQuery,
  useLazyExportSLAHolidaysQuery,
  useLazyExportSLAPoliciesQuery,
  useLazyExportSLARulesQuery,
  useLazySearchSLABusinessHoursQuery,
  useLazySearchSLAHolidaysQuery,
  useLazySearchSLAPoliciesQuery,
  useLazySearchSLARulesQuery,
  useUpdateSLABusinessHoursMutation,
  useUpdateSLAHolidayMutation,
  useUpdateSLAPolicyMutation,
  useUpdateSLARuleMutation,
  type SLABusinessHoursDay,
  type SLABusinessHoursRecord,
  type SLAHolidayRecord,
  type SLAPolicyRecord,
  type SLARuleRecord,
} from '@/service/api/slaEscalationsApi';
import { useGetProductMasterListQuery } from '@/service/api/superAdminService';

const DEFAULT_WEEKLY_SCHEDULE: SLABusinessHoursDay[] = [
  { day: 'Monday', enabled: true, start: '09:00', end: '18:00' },
  { day: 'Tuesday', enabled: true, start: '09:00', end: '18:00' },
  { day: 'Wednesday', enabled: true, start: '09:00', end: '18:00' },
  { day: 'Thursday', enabled: true, start: '09:00', end: '18:00' },
  { day: 'Friday', enabled: true, start: '09:00', end: '18:00' },
  { day: 'Saturday', enabled: false, start: '10:00', end: '14:00' },
  { day: 'Sunday', enabled: false, start: '09:00', end: '18:00' },
];

type SlaTab = 'SLA Policies' | 'SLA Rules' | 'Business Hours' | 'Holidays' | 'Escalation Matrix';

function formatDuration(val?: number | null, unit?: string | null) {
  const num = Number(val) || 0;
  if (unit === 'Minutes') return `${num} min`;
  if (unit === 'Days' || unit === 'Business Days') return `${num} ${unit}`;
  return num === 1 ? '1 hr' : `${num} hrs`;
}

function getPriorityBadge(priority?: string | null) {
  switch (priority) {
    case 'Critical':
      return 'bg-purple-100 text-[#6222cc]';
    case 'High':
      return 'bg-rose-100 text-rose-700';
    case 'Medium':
      return 'bg-amber-100 text-amber-700';
    case 'Low':
      return 'bg-emerald-100 text-emerald-700';
    default:
      return 'bg-slate-100 text-slate-700';
  }
}

function extractApiError(err: unknown): string {
  if (!err || typeof err !== 'object') return 'Request failed. Please try again.';
  const data = (err as { data?: unknown }).data;
  if (typeof data === 'string') return data;
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (typeof obj.Error === 'string') return obj.Error;
    if (typeof obj.detail === 'string') return obj.detail;
    const parts: string[] = [];
    for (const [k, v] of Object.entries(obj)) {
      if (Array.isArray(v)) parts.push(`${k}: ${v.join(', ')}`);
      else if (typeof v === 'string') parts.push(`${k}: ${v}`);
    }
    if (parts.length) return parts.join(' | ');
  }
  return 'Request failed. Please try again.';
}

function triggerCsvDownload(data: unknown, filename: string) {
  const text = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  const blob = new Blob([text], { type: typeof data === 'string' ? 'text/csv;charset=utf-8;' : 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function SlaConfigurationScreen() {
  const [activeTab, setActiveTab] = useState<SlaTab>('SLA Policies');

  // Pagination & Search per tab
  const [policyPage, setPolicyPage] = useState(1);
  const [policySearch, setPolicySearch] = useState('');
  const [rulePage, setRulePage] = useState(1);
  const [ruleSearch, setRuleSearch] = useState('');
  const [bhPage, setBhPage] = useState(1);
  const [bhSearch, setBhSearch] = useState('');
  const [holidayPage, setHolidayPage] = useState(1);
  const [holidaySearch, setHolidaySearch] = useState('');
  const [escPage, setEscPage] = useState(1);

  // Delete confirmation
  const [deleteState, setDeleteState] = useState<{
    kind: 'policy' | 'rule' | 'bh' | 'holiday' | 'esc';
    id: number;
    label: string;
  } | null>(null);

  // Policy form
  const [editingPolicyId, setEditingPolicyId] = useState<number | null>(null);
  const [policyForm, setPolicyForm] = useState({
    Policy_Name: '',
    Policy_Code: '',
    Module: 'Support',
    Applies_To: 'All Products',
    Priority: 'High',
    Response_Time: '1',
    Response_Unit: 'Hours',
    Resolution_Time: '8',
    Resolution_Unit: 'Hours',
    Business_Hours_Id: '',
    Auto_Escalate_On_Breach: true,
    Notify_On_SLA_Breach: true,
    Notify_Before_Breach: true,
    Warning_Minutes: '15',
    Status: 'Active',
    escalationLevels: [{ role: '', value: '4', unit: 'Hours' }],
  });

  // Rule form
  const [editingRuleId, setEditingRuleId] = useState<number | null>(null);
  const [ruleForm, setRuleForm] = useState({
    Rule_Name: '',
    Rule_Code: '',
    SLAPolicy_Id: '',
    Business_Hours_Id: '',
    Module: 'Support',
    Applies_To: 'All Products',
    Ticket_Category: 'All Categories',
    Priority: 'All',
    Execution_Order: '1',
    Status: 'Active',
  });
  const [ruleEvalResult, setRuleEvalResult] = useState<string | null>(null);

  // Business Hours form
  const [editingBhId, setEditingBhId] = useState<number | null>(null);
  const [bhForm, setBhForm] = useState({
    Schedule_Name: '',
    Timezone: 'Asia/Kolkata',
    Weekly_Schedule: DEFAULT_WEEKLY_SCHEDULE.map((d) => ({ ...d })),
    Is_24x7_Critical: true,
    Is_Default: false,
    Description: '',
    Status: 'Active',
  });

  // Holiday form
  const [editingHolidayId, setEditingHolidayId] = useState<number | null>(null);
  const [holidayForm, setHolidayForm] = useState({
    Holiday_Name: '',
    Holiday_Date: '',
    Region: '',
    Business_Hours_Id: '',
    Is_Recurring: false,
    Description: '',
  });

  // Escalation Level form
  const [escForm, setEscForm] = useState({
    SLAPolicy_Id: '',
    Level_No: '1',
    Level_Code: 'L1',
    Escalate_To_Role: '',
    After_Breach_Value: '30',
    After_Breach_Unit: 'Minutes',
  });

  // --------------------------------------------------
  // QUERIES (ListwithPagination for lists, listwithoutpaginaton for dropdowns)
  // --------------------------------------------------

  const policiesQuery = useGetSLAPoliciesPaginatedQuery({ page: policyPage });
  const productsQuery = useGetProductMasterListQuery();
  const rolesQuery = useGetSLARolesWithoutPaginationQuery();
  const roleOptions = rolesQuery.data ?? [];
  const productNames = useMemo(() => {
    const names = (productsQuery.data ?? [])
      .map((p) => {
        const rec = p as unknown as Record<string, unknown>;
        return String(rec.Product_Name || rec.product_name || rec.Product_Code || '').trim();
      })
      .filter(Boolean);
    return Array.from(new Set(names));
  }, [productsQuery.data]);
  const [searchPoliciesTrigger, searchPoliciesResult] = useLazySearchSLAPoliciesQuery();
  const policiesDropdownQuery = useGetSLAPoliciesWithoutPaginationQuery(undefined, {
    skip: activeTab !== 'SLA Rules' && activeTab !== 'Escalation Matrix',
  });

  const matrixQuery = useGetSLAPriorityMatrixQuery(undefined, {
    skip: activeTab !== 'SLA Policies' && activeTab !== 'Escalation Matrix',
  });
  const allEscLevelsQuery = useGetSLAEscalationLevelsWithoutPaginationQuery(undefined, {
    skip: activeTab !== 'SLA Policies',
  });

  const rulesQuery = useGetSLARulesPaginatedQuery({ page: rulePage }, { skip: activeTab !== 'SLA Rules' });
  const [searchRulesTrigger, searchRulesResult] = useLazySearchSLARulesQuery();

  const bhQuery = useGetSLABusinessHoursPaginatedQuery({ page: bhPage }, { skip: activeTab !== 'Business Hours' });
  const [searchBhTrigger, searchBhResult] = useLazySearchSLABusinessHoursQuery();
  const bhDropdownQuery = useGetSLABusinessHoursWithoutPaginationQuery(undefined, {
    skip: activeTab !== 'SLA Policies' && activeTab !== 'SLA Rules' && activeTab !== 'Holidays',
  });

  const holidaysQuery = useGetSLAHolidaysPaginatedQuery({ page: holidayPage }, { skip: activeTab !== 'Holidays' });
  const [searchHolidaysTrigger, searchHolidaysResult] = useLazySearchSLAHolidaysQuery();

  const escLevelsQuery = useGetSLAEscalationLevelsPaginatedQuery({ page: escPage }, {
    skip: activeTab !== 'Escalation Matrix',
  });

  // Exports
  const [exportPolicies] = useLazyExportSLAPoliciesQuery();
  const [exportRules] = useLazyExportSLARulesQuery();
  const [exportBh] = useLazyExportSLABusinessHoursQuery();
  const [exportHolidays] = useLazyExportSLAHolidaysQuery();
  const [exportEsc] = useLazyExportSLAEscalationLevelsQuery();

  // Mutations
  const [createPolicy, createPolicyState] = useCreateSLAPolicyMutation();
  const [updatePolicy, updatePolicyState] = useUpdateSLAPolicyMutation();
  const [deletePolicy] = useDeleteSLAPolicyMutation();
  const [bulkSaveEscalation] = useBulkSaveSLAEscalationLevelsMutation();
  const [evaluateEscalation] = useEvaluateSLAEscalationMutation();
  const [createEscLevel, createEscState] = useCreateSLAEscalationLevelMutation();
  const [deleteEscLevel] = useDeleteSLAEscalationLevelMutation();

  const [createRule, createRuleState] = useCreateSLARuleMutation();
  const [updateRule, updateRuleState] = useUpdateSLARuleMutation();
  const [deleteRule] = useDeleteSLARuleMutation();
  const [evaluateRule, evaluateRuleState] = useEvaluateSLARuleMutation();

  const [createBh, createBhState] = useCreateSLABusinessHoursMutation();
  const [updateBh, updateBhState] = useUpdateSLABusinessHoursMutation();
  const [deleteBh] = useDeleteSLABusinessHoursMutation();

  const [createHoliday, createHolidayState] = useCreateSLAHolidayMutation();
  const [updateHoliday, updateHolidayState] = useUpdateSLAHolidayMutation();
  const [deleteHoliday] = useDeleteSLAHolidayMutation();

  // Derived rows
  const policies = policySearch.trim()
    ? (searchPoliciesResult.data ?? [])
    : (policiesQuery.data?.results ?? []);
  const policiesCount = policySearch.trim() ? policies.length : (policiesQuery.data?.count ?? 0);

  const rules = ruleSearch.trim()
    ? (searchRulesResult.data ?? [])
    : (rulesQuery.data?.results ?? []);
  const rulesCount = ruleSearch.trim() ? rules.length : (rulesQuery.data?.count ?? 0);

  const bhRows = bhSearch.trim()
    ? (searchBhResult.data ?? [])
    : (bhQuery.data?.results ?? []);
  const bhCount = bhSearch.trim() ? bhRows.length : (bhQuery.data?.count ?? 0);

  const holidayRows = holidaySearch.trim()
    ? (searchHolidaysResult.data ?? [])
    : (holidaysQuery.data?.results ?? []);
  const holidayCount = holidaySearch.trim() ? holidayRows.length : (holidaysQuery.data?.count ?? 0);

  const escRows = escLevelsQuery.data?.results ?? [];
  const escCount = escLevelsQuery.data?.count ?? 0;

  const matrixRows = matrixQuery.data ?? [];
  const policyOptions = useMemo(
    () => policiesDropdownQuery.data ?? policiesQuery.data?.results ?? [],
    [policiesDropdownQuery.data, policiesQuery.data],
  );
  const bhOptions = bhDropdownQuery.data ?? [];

  const policyNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const p of policyOptions) map.set(p.id, p.Policy_Name);
    return map;
  }, [policyOptions]);

  // --------------------------------------------------
  // HANDLERS — POLICIES
  // --------------------------------------------------

  const resetPolicyForm = () => {
    setEditingPolicyId(null);
    setPolicyForm({
      Policy_Name: '',
      Policy_Code: '',
      Module: 'Support',
      Applies_To: 'All Products',
      Priority: 'High',
      Response_Time: '1',
      Response_Unit: 'Hours',
      Resolution_Time: '8',
      Resolution_Unit: 'Hours',
      Business_Hours_Id: '',
      Auto_Escalate_On_Breach: true,
      Notify_On_SLA_Breach: true,
      Notify_Before_Breach: true,
      Warning_Minutes: '15',
      Status: 'Active',
      escalationLevels: [{ role: '', value: '4', unit: 'Hours' }],
    });
  };

  const loadPolicyIntoForm = (p: SLAPolicyRecord) => {
    setEditingPolicyId(p.id);
    const savedLevels = (allEscLevelsQuery.data ?? [])
      .filter((lvl) => Number(lvl.SLAPolicy_Id) === Number(p.id))
      .sort((a, b) => (a.Level_No ?? 0) - (b.Level_No ?? 0))
      .map((lvl) => ({
        role: lvl.Escalate_To_Role || '',
        value: String(lvl.After_Breach_Value ?? 1),
        unit: lvl.After_Breach_Unit || 'Hours',
      }));
    setPolicyForm({
      Policy_Name: p.Policy_Name || '',
      Policy_Code: p.Policy_Code || '',
      Module: p.Module || 'Support',
      Applies_To: p.Applies_To || 'All Products',
      Priority: p.Priority || 'Medium',
      Response_Time: String(p.Response_Time ?? 1),
      Response_Unit: p.Response_Unit || 'Hours',
      Resolution_Time: String(p.Resolution_Time ?? 8),
      Resolution_Unit: p.Resolution_Unit || 'Hours',
      Business_Hours_Id: p.Business_Hours_Id ? String(p.Business_Hours_Id) : '',
      Auto_Escalate_On_Breach: Boolean(p.Auto_Escalate_On_Breach),
      Notify_On_SLA_Breach: Boolean(p.Notify_On_SLA_Breach),
      Notify_Before_Breach: Boolean(p.Notify_Before_Breach),
      Warning_Minutes: String(p.Warning_Minutes ?? 15),
      Status: p.Status || 'Active',
      escalationLevels: savedLevels.length > 0 ? savedLevels : [{ role: '', value: '4', unit: 'Hours' }],
    });
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!policyForm.Policy_Name.trim()) {
      toast.error('SLA Policy Name is required');
      return;
    }
    if (policyForm.Auto_Escalate_On_Breach) {
      if (policyForm.escalationLevels.length === 0) {
        toast.error('Add at least one escalation level.');
        return;
      }
      if (policyForm.escalationLevels.some((l) => !l.role.trim() || !(Number(l.value) > 0))) {
        toast.error('Select a role and positive delay for every escalation level.');
        return;
      }
    }
    try {
      const payload = {
        Policy_Name: policyForm.Policy_Name.trim(),
        Policy_Code: policyForm.Policy_Code.trim() || undefined,
        Module: policyForm.Module,
        Applies_To: policyForm.Applies_To.trim() || 'All Products',
        Priority: policyForm.Priority,
        Response_Time: Number(policyForm.Response_Time) || 1,
        Response_Unit: policyForm.Response_Unit,
        Resolution_Time: Number(policyForm.Resolution_Time) || 1,
        Resolution_Unit: policyForm.Resolution_Unit,
        Business_Hours_Id: policyForm.Business_Hours_Id ? Number(policyForm.Business_Hours_Id) : null,
        Auto_Escalate_On_Breach: policyForm.Auto_Escalate_On_Breach,
        Notify_On_SLA_Breach: policyForm.Notify_On_SLA_Breach,
        Notify_Before_Breach: policyForm.Notify_Before_Breach,
        Warning_Minutes: Number(policyForm.Warning_Minutes) || 15,
        Status: policyForm.Status,
      };
      const saved = editingPolicyId
        ? await updatePolicy({ id: editingPolicyId, ...payload }).unwrap()
        : await createPolicy(payload).unwrap();

      if (policyForm.Auto_Escalate_On_Breach && saved?.id) {
        await bulkSaveEscalation({
          SLAPolicy_Id: saved.id,
          levels: policyForm.escalationLevels.map((lvl, idx) => ({
            Level_No: idx + 1,
            Level_Code: `L${idx + 1}`,
            Escalate_To_Role: lvl.role,
            After_Breach_Value: Number(lvl.value) || 1,
            After_Breach_Unit: lvl.unit,
            Notify_Channels: ['email', 'in_app'],
          })),
        }).unwrap();
      }
      toast.success(editingPolicyId ? `Updated "${saved.Policy_Name}"` : `Created "${saved.Policy_Name}"`);
      setEditingPolicyId(saved.id);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDuplicatePolicy = async (p: SLAPolicyRecord) => {
    try {
      await createPolicy({
        Policy_Name: `${p.Policy_Name} (Copy)`,
        Module: p.Module,
        Applies_To: p.Applies_To,
        Priority: p.Priority,
        Response_Time: p.Response_Time,
        Response_Unit: p.Response_Unit,
        Resolution_Time: p.Resolution_Time,
        Resolution_Unit: p.Resolution_Unit,
        Auto_Escalate_On_Breach: p.Auto_Escalate_On_Breach,
        Status: p.Status,
      }).unwrap();
      toast.success(`Duplicated "${p.Policy_Name}"`);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleTogglePolicyActive = async (p: SLAPolicyRecord) => {
    const nextStatus = p.Status === 'Active' ? 'Inactive' : 'Active';
    try {
      await updatePolicy({ id: p.id, Status: nextStatus, Is_Active: nextStatus === 'Active' }).unwrap();
      toast.success(`Marked "${p.Policy_Name}" ${nextStatus}`);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  // --------------------------------------------------
  // HANDLERS — RULES
  // --------------------------------------------------

  const resetRuleForm = () => {
    setEditingRuleId(null);
    setRuleForm({
      Rule_Name: '',
      Rule_Code: '',
      SLAPolicy_Id: '',
      Business_Hours_Id: '',
      Module: 'Support',
      Applies_To: 'All Products',
      Ticket_Category: 'All Categories',
      Priority: 'All',
      Execution_Order: '1',
      Status: 'Active',
    });
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleForm.Rule_Name.trim() || !ruleForm.SLAPolicy_Id) {
      toast.error('Rule Name and SLA Policy are required.');
      return;
    }
    try {
      const payload = {
        Rule_Name: ruleForm.Rule_Name.trim(),
        Rule_Code: ruleForm.Rule_Code.trim() || undefined,
        SLAPolicy_Id: Number(ruleForm.SLAPolicy_Id),
        Business_Hours_Id: ruleForm.Business_Hours_Id ? Number(ruleForm.Business_Hours_Id) : null,
        Module: ruleForm.Module,
        Applies_To: ruleForm.Applies_To,
        Ticket_Category: ruleForm.Ticket_Category,
        Priority: ruleForm.Priority,
        Execution_Order: Number(ruleForm.Execution_Order) || 1,
        Status: ruleForm.Status,
      };
      if (editingRuleId) {
        await updateRule({ id: editingRuleId, ...payload }).unwrap();
        toast.success(`Updated rule "${payload.Rule_Name}"`);
      } else {
        await createRule(payload).unwrap();
        toast.success(`Created rule "${payload.Rule_Name}"`);
      }
      resetRuleForm();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleEvaluateRule = async () => {
    try {
      const res = await evaluateRule({
        Module: ruleForm.Module,
        Applies_To: ruleForm.Applies_To,
        Ticket_Category: ruleForm.Ticket_Category,
        Priority: ruleForm.Priority,
      }).unwrap();
      if (res.matched && res.rule) {
        setRuleEvalResult(`Matched rule "${res.rule.Rule_Name}" → Policy "${res.policy?.Policy_Name ?? res.rule.SLAPolicy_Id}"`);
      } else {
        setRuleEvalResult('No active SLA rule matched this context.');
      }
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  // --------------------------------------------------
  // HANDLERS — BUSINESS HOURS
  // --------------------------------------------------

  const resetBhForm = () => {
    setEditingBhId(null);
    setBhForm({
      Schedule_Name: '',
      Timezone: 'Asia/Kolkata',
      Weekly_Schedule: DEFAULT_WEEKLY_SCHEDULE.map((d) => ({ ...d })),
      Is_24x7_Critical: true,
      Is_Default: false,
      Description: '',
      Status: 'Active',
    });
  };

  const handleSaveBh = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bhForm.Schedule_Name.trim()) {
      toast.error('Schedule Name is required.');
      return;
    }
    try {
      const payload = {
        Schedule_Name: bhForm.Schedule_Name.trim(),
        Timezone: bhForm.Timezone.trim() || 'Asia/Kolkata',
        Weekly_Schedule: bhForm.Weekly_Schedule,
        Is_24x7_Critical: bhForm.Is_24x7_Critical,
        Is_Default: bhForm.Is_Default,
        Description: bhForm.Description.trim() || null,
        Status: bhForm.Status,
      };
      if (editingBhId) {
        await updateBh({ id: editingBhId, ...payload }).unwrap();
        toast.success(`Updated "${payload.Schedule_Name}"`);
      } else {
        await createBh(payload).unwrap();
        toast.success(`Created "${payload.Schedule_Name}"`);
      }
      resetBhForm();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  // --------------------------------------------------
  // HANDLERS — HOLIDAYS
  // --------------------------------------------------

  const resetHolidayForm = () => {
    setEditingHolidayId(null);
    setHolidayForm({
      Holiday_Name: '',
      Holiday_Date: '',
      Region: '',
      Business_Hours_Id: '',
      Is_Recurring: false,
      Description: '',
    });
  };

  const handleSaveHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayForm.Holiday_Name.trim() || !holidayForm.Holiday_Date) {
      toast.error('Holiday Name and Date are required.');
      return;
    }
    try {
      const payload = {
        Holiday_Name: holidayForm.Holiday_Name.trim(),
        Holiday_Date: holidayForm.Holiday_Date,
        Region: holidayForm.Region.trim() || null,
        Business_Hours_Id: holidayForm.Business_Hours_Id ? Number(holidayForm.Business_Hours_Id) : null,
        Is_Recurring: holidayForm.Is_Recurring,
        Description: holidayForm.Description.trim() || null,
      };
      if (editingHolidayId) {
        await updateHoliday({ id: editingHolidayId, ...payload }).unwrap();
        toast.success(`Updated "${payload.Holiday_Name}"`);
      } else {
        await createHoliday(payload).unwrap();
        toast.success(`Added "${payload.Holiday_Name}"`);
      }
      resetHolidayForm();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  // --------------------------------------------------
  // HANDLERS — ESCALATION LEVELS
  // --------------------------------------------------

  const handleSaveEscLevel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!escForm.SLAPolicy_Id || !escForm.Escalate_To_Role.trim()) {
      toast.error('SLA Policy and Escalate To Role are required.');
      return;
    }
    try {
      await createEscLevel({
        SLAPolicy_Id: Number(escForm.SLAPolicy_Id),
        Level_No: Number(escForm.Level_No) || 1,
        Level_Code: escForm.Level_Code.trim() || `L${escForm.Level_No}`,
        Escalate_To_Role: escForm.Escalate_To_Role.trim(),
        After_Breach_Value: Number(escForm.After_Breach_Value) || 30,
        After_Breach_Unit: escForm.After_Breach_Unit,
        Notify_Channels: ['email', 'in_app'],
      }).unwrap();
      toast.success('Escalation level saved.');
      setEscForm((f) => ({ ...f, Escalate_To_Role: '' }));
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteState) return;
    try {
      if (deleteState.kind === 'policy') {
        await deletePolicy(deleteState.id).unwrap();
        if (editingPolicyId === deleteState.id) resetPolicyForm();
      } else if (deleteState.kind === 'rule') {
        await deleteRule(deleteState.id).unwrap();
        if (editingRuleId === deleteState.id) resetRuleForm();
      } else if (deleteState.kind === 'bh') {
        await deleteBh(deleteState.id).unwrap();
        if (editingBhId === deleteState.id) resetBhForm();
      } else if (deleteState.kind === 'holiday') {
        await deleteHoliday(deleteState.id).unwrap();
        if (editingHolidayId === deleteState.id) resetHolidayForm();
      } else if (deleteState.kind === 'esc') {
        await deleteEscLevel(deleteState.id).unwrap();
      }
      toast.success(`Deleted "${deleteState.label}"`);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setDeleteState(null);
    }
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="flex flex-col gap-4 w-full pb-8">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] text-[#6222cc] flex items-center justify-center shrink-0">
          <Settings className="h-5 w-5 stroke-[2.2]" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            SLA Configuration
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Define and manage Service Level Agreements (SLA) for ticket resolution, business hours, holidays, and escalation.
          </p>
        </div>
      </div>

      {/* Tabs Strip */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-0">
        {(
          [
            { key: 'SLA Policies', icon: <Clock className="h-4 w-4" /> },
            { key: 'SLA Rules', icon: <Network className="h-4 w-4" /> },
            { key: 'Business Hours', icon: <Calendar className="h-4 w-4" /> },
            { key: 'Holidays', icon: <CalendarDays className="h-4 w-4" /> },
            // { key: 'Escalation Matrix', icon: <BarChart2 className="h-4 w-4" /> },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 text-xs rounded-t-lg border border-b-0 transition-all cursor-pointer whitespace-nowrap',
                isActive
                  ? 'bg-white border-slate-200 text-[#6222cc] font-bold border-b-2 border-b-[#6222cc] -mb-px shadow-2xs'
                  : 'bg-slate-50/80 border-slate-200/70 text-slate-700 font-semibold hover:bg-white',
              )}
            >
              {tab.icon}
              <span>{tab.key}</span>
            </button>
          );
        })}
      </div>

      {/* ==================================================
          TAB 1: SLA POLICIES
      ================================================== */}
      {activeTab === 'SLA Policies' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-[#6222cc]" />
                  <h2 className="text-sm font-bold text-slate-900">SLA Policies ({policiesCount})</h2>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <Input
                      value={policySearch}
                      onChange={(e) => {
                        setPolicySearch(e.target.value);
                        if (e.target.value.trim()) searchPoliciesTrigger(e.target.value.trim());
                      }}
                      placeholder="Search policies..."
                      className="h-8 pl-8 w-44 text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      try {
                        const data = await exportPolicies().unwrap();
                        triggerCsvDownload(data, 'sla-policies.csv');
                      } catch (err) {
                        toast.error(extractApiError(err));
                      }
                    }}
                    className="h-8 text-xs gap-1"
                  >
                    <Download className="h-3.5 w-3.5" /> Export
                  </Button>
                  <Button
                    type="button"
                    onClick={resetPolicyForm}
                    className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs px-3 h-8 rounded-lg flex items-center gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" /> New
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white border-b border-slate-200 text-slate-900 font-bold">
                    <tr>
                      <th className="p-3">#</th>
                      <th className="p-3">SLA Policy Name</th>
                      <th className="p-3">Applies To</th>
                      <th className="p-3">Priority</th>
                      <th className="p-3">Response</th>
                      <th className="p-3">Resolution</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {policiesQuery.isLoading ? (
                      <tr><td colSpan={8} className="p-6 text-center text-slate-500"><Loader2 className="h-4 w-4 animate-spin inline mr-2 text-[#6222cc]" />Loading SLA policies...</td></tr>
                    ) : policies.length === 0 ? (
                      <tr><td colSpan={8} className="p-6 text-center text-slate-500">No SLA policies found.</td></tr>
                    ) : policies.map((p, idx) => (
                      <tr
                        key={p.id}
                        onClick={() => loadPolicyIntoForm(p)}
                        className={cn(
                          'hover:bg-purple-50/30 cursor-pointer transition-colors',
                          editingPolicyId === p.id && 'bg-[#f6f2fe]',
                        )}
                      >
                        <td className="p-3 font-semibold text-slate-700">{(policyPage - 1) * 10 + idx + 1}</td>
                        <td className="p-3 font-bold text-[#6222cc] whitespace-nowrap">{p.Policy_Name}</td>
                        <td className="p-3 whitespace-nowrap">{p.Applies_To || 'All Products'}</td>
                        <td className="p-3 whitespace-nowrap">
                          <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold', getPriorityBadge(p.Priority))}>
                            {p.Priority}
                          </span>
                        </td>
                        <td className="p-3 whitespace-nowrap">{formatDuration(p.Response_Time, p.Response_Unit)}</td>
                        <td className="p-3 whitespace-nowrap">{formatDuration(p.Resolution_Time, p.Resolution_Unit)}</td>
                        <td className="p-3" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={p.Status === 'Active'}
                            onClick={() => handleTogglePolicyActive(p)}
                            className={cn(
                              'w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer flex items-center',
                              p.Status === 'Active' ? 'bg-[#6222cc] justify-end' : 'bg-slate-300 justify-start',
                            )}
                          >
                            <span className="w-4 h-4 rounded-full bg-white shadow-2xs" />
                          </button>
                        </td>
                        <td className="p-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1">
                            <button type="button" onClick={() => loadPolicyIntoForm(p)} className="p-1 hover:text-[#6222cc]"><SquarePen className="h-4 w-4" /></button>
                            <button type="button" onClick={() => handleDuplicatePolicy(p)} className="p-1 hover:text-[#6222cc]"><Copy className="h-4 w-4" /></button>
                            <button type="button" onClick={() => setDeleteState({ kind: 'policy', id: p.id, label: p.Policy_Name })} className="p-1 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!policySearch.trim() && (
                <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-100 text-[11px] text-slate-500">
                  <span>Page {policyPage} · {policiesCount} total</span>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={policyPage <= 1} onClick={() => setPolicyPage((p) => p - 1)}>Prev</Button>
                    <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={policyPage * 10 >= policiesCount} onClick={() => setPolicyPage((p) => p + 1)}>Next</Button>
                  </div>
                </div>
              )}
            </div>

            {/* Priority-wise SLA Matrix */}
            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100">
                <BarChart2 className="h-4 w-4 text-[#6222cc]" />
                <h2 className="text-sm font-bold text-slate-900">Priority-wise SLA Matrix</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white border-b border-slate-200 text-slate-900 font-bold">
                    <tr>
                      <th className="p-3">Priority</th>
                      <th className="p-3">Initial Response</th>
                      <th className="p-3">Resolution Time</th>
                      <th className="p-3">Level 1</th>
                      <th className="p-3">Level 2</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {matrixRows.length === 0 ? (
                      <tr><td colSpan={5} className="p-5 text-center text-slate-500">No priority matrix records yet.</td></tr>
                    ) : matrixRows.map((row) => (
                      <tr key={row.priority}>
                        <td className="p-3"><span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold', getPriorityBadge(row.priority))}>{row.priority}</span></td>
                        <td className="p-3">{formatDuration(row.Response_Time, row.Response_Unit)}</td>
                        <td className="p-3">{formatDuration(row.Resolution_Time, row.Resolution_Unit)}</td>
                        <td className="p-3">{row.escalation_levels[0] ? `${formatDuration(row.escalation_levels[0].After_Breach_Value, row.escalation_levels[0].After_Breach_Unit)} (→ ${row.escalation_levels[0].Escalate_To_Role})` : '—'}</td>
                        <td className="p-3">{row.escalation_levels[1] ? `${formatDuration(row.escalation_levels[1].After_Breach_Value, row.escalation_levels[1].After_Breach_Unit)} (→ ${row.escalation_levels[1].Escalate_To_Role})` : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Form */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-3.5 border-b border-slate-100">
              <SquarePen className="h-4 w-4 text-[#6222cc]" />
              <h2 className="text-sm font-bold text-slate-900">{editingPolicyId ? 'Edit SLA Policy' : 'Add SLA Policy'}</h2>
            </div>

            <form onSubmit={handleSavePolicy} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-800 mb-1">SLA Policy Name *</label>
                  <Input value={policyForm.Policy_Name} onChange={(e) => setPolicyForm((f) => ({ ...f, Policy_Name: e.target.value }))} placeholder="e.g. High Priority" className="h-9 text-xs" required />
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Module</label>
                  <select value={policyForm.Module} onChange={(e) => setPolicyForm((f) => ({ ...f, Module: e.target.value }))} className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs">
                    <option value="Support">Support</option>
                    <option value="CRM">CRM</option>
                    <option value="Projects">Projects</option>
                    <option value="Workflow">Workflow</option>
                    <option value="Implementation">Implementation</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Priority *</label>
                  <select value={policyForm.Priority} onChange={(e) => setPolicyForm((f) => ({ ...f, Priority: e.target.value }))} className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs">
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Applies To</label>
                  <select
                    value={policyForm.Applies_To}
                    onChange={(e) => setPolicyForm((f) => ({ ...f, Applies_To: e.target.value }))}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    <option value="All Products">All Products</option>
                    {productNames.map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Status</label>
                  <select value={policyForm.Status} onChange={(e) => setPolicyForm((f) => ({ ...f, Status: e.target.value }))} className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs">
                    <option value="Active">Active</option>
                    <option value="Draft">Draft</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Response Time *</label>
                  <div className="flex gap-1.5">
                    <Input type="number" min={1} value={policyForm.Response_Time} onChange={(e) => setPolicyForm((f) => ({ ...f, Response_Time: e.target.value }))} className="h-9 text-xs w-16" />
                    <select value={policyForm.Response_Unit} onChange={(e) => setPolicyForm((f) => ({ ...f, Response_Unit: e.target.value }))} className="flex-1 h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs">
                      <option value="Minutes">Minutes</option>
                      <option value="Hours">Hours</option>
                      <option value="Days">Days</option>
                      <option value="Business Days">Business Days</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Resolution Time *</label>
                  <div className="flex gap-1.5">
                    <Input type="number" min={1} value={policyForm.Resolution_Time} onChange={(e) => setPolicyForm((f) => ({ ...f, Resolution_Time: e.target.value }))} className="h-9 text-xs w-16" />
                    <select value={policyForm.Resolution_Unit} onChange={(e) => setPolicyForm((f) => ({ ...f, Resolution_Unit: e.target.value }))} className="flex-1 h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs">
                      <option value="Minutes">Minutes</option>
                      <option value="Hours">Hours</option>
                      <option value="Days">Days</option>
                      <option value="Business Days">Business Days</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={policyForm.Auto_Escalate_On_Breach}
                    onChange={(e) => setPolicyForm((f) => ({ ...f, Auto_Escalate_On_Breach: e.target.checked }))}
                    className="accent-[#6222cc]"
                  />
                  Enable Escalation Levels
                </label>
                {policyForm.Auto_Escalate_On_Breach && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setPolicyForm((f) => ({
                        ...f,
                        escalationLevels: [...f.escalationLevels, { role: '', value: '4', unit: 'Hours' }],
                      }))
                    }
                    className="h-7 px-2.5 text-[11px] font-semibold border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50 gap-1"
                  >
                    <Plus className="h-3 w-3" /> Add Level
                  </Button>
                )}
              </div>

              {policyForm.Auto_Escalate_On_Breach && (
                <div className="space-y-2 rounded-lg bg-[#f5f2ff] p-3">
                  <div className="grid grid-cols-12 gap-2 px-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    <span className="col-span-1">#</span>
                    <span className="col-span-5">Escalate To Role</span>
                    <span className="col-span-2">After</span>
                    <span className="col-span-3">Unit</span>
                    <span className="col-span-1" />
                  </div>
                  {policyForm.escalationLevels.map((lvl, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <span className="col-span-1 text-[11px] font-bold text-[#6222cc]">L{idx + 1}</span>
                      <select
                        value={lvl.role}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPolicyForm((f) => ({
                            ...f,
                            escalationLevels: f.escalationLevels.map((row, i) =>
                              i === idx ? { ...row, role: val } : row,
                            ),
                          }));
                        }}
                        required
                        className="col-span-5 h-8 rounded-md border border-slate-200 bg-white px-2 text-xs"
                      >
                        <option value="">{rolesQuery.isLoading ? 'Loading...' : 'Select role'}</option>
                        {roleOptions.map((r) => (
                          <option key={r.id} value={r.name}>{r.name}</option>
                        ))}
                      </select>
                      <Input
                        type="number"
                        min={1}
                        required
                        value={lvl.value}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPolicyForm((f) => ({
                            ...f,
                            escalationLevels: f.escalationLevels.map((row, i) =>
                              i === idx ? { ...row, value: val } : row,
                            ),
                          }));
                        }}
                        className="col-span-2 h-8 text-xs bg-white px-2"
                      />
                      <select
                        value={lvl.unit}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPolicyForm((f) => ({
                            ...f,
                            escalationLevels: f.escalationLevels.map((row, i) =>
                              i === idx ? { ...row, unit: val } : row,
                            ),
                          }));
                        }}
                        className="col-span-3 h-8 rounded-md border border-slate-200 bg-white px-1.5 text-xs"
                      >
                        <option value="Minutes">Min</option>
                        <option value="Hours">Hours</option>
                        <option value="Days">Days</option>
                      </select>
                      <button
                        type="button"
                        disabled={policyForm.escalationLevels.length <= 1}
                        onClick={() =>
                          setPolicyForm((f) => ({
                            ...f,
                            escalationLevels: f.escalationLevels.filter((_, i) => i !== idx),
                          }))
                        }
                        title="Remove level"
                        className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {!rolesQuery.isLoading && roleOptions.length === 0 && (
                    <p className="text-[11px] text-amber-700">No roles returned from useradmin/Rolelist/.</p>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button type="button" variant="outline" onClick={resetPolicyForm} className="h-9 px-4 text-xs">Cancel</Button>
                <Button type="submit" disabled={createPolicyState.isLoading || updatePolicyState.isLoading} className="h-9 px-5 text-xs font-semibold bg-[#6222cc] hover:bg-[#5219b0] text-white">
                  {editingPolicyId ? 'Update Policy' : 'Save Policy'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================
          TAB 2: SLA RULES
      ================================================== */}
      {activeTab === 'SLA Rules' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900">SLA Routing Rules ({rulesCount})</h2>
              <div className="flex items-center gap-2">
                <Input
                  value={ruleSearch}
                  onChange={(e) => {
                    setRuleSearch(e.target.value);
                    if (e.target.value.trim()) searchRulesTrigger(e.target.value.trim());
                  }}
                  placeholder="Search rules..."
                  className="h-8 w-44 text-xs"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs gap-1"
                  onClick={async () => {
                    try {
                      triggerCsvDownload(await exportRules().unwrap(), 'sla-rules.csv');
                    } catch (err) {
                      toast.error(extractApiError(err));
                    }
                  }}
                >
                  <Download className="h-3.5 w-3.5" /> Export
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 font-bold">
                  <tr>
                    <th className="p-3">Order</th>
                    <th className="p-3">Rule Name</th>
                    <th className="p-3">Policy</th>
                    <th className="p-3">Priority</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rulesQuery.isLoading ? (
                    <tr><td colSpan={6} className="p-6 text-center text-slate-500">Loading rules...</td></tr>
                  ) : rules.length === 0 ? (
                    <tr><td colSpan={6} className="p-6 text-center text-slate-500">No SLA rules found.</td></tr>
                  ) : rules.map((r: SLARuleRecord) => (
                    <tr key={r.id} className="hover:bg-purple-50/30">
                      <td className="p-3 font-semibold">{r.Execution_Order}</td>
                      <td className="p-3 font-bold text-[#6222cc]">{r.Rule_Name}</td>
                      <td className="p-3">{policyNameMap.get(r.SLAPolicy_Id) ?? `#${r.SLAPolicy_Id}`}</td>
                      <td className="p-3"><span className={cn('px-2 py-0.5 rounded-full text-[11px] font-semibold', getPriorityBadge(r.Priority))}>{r.Priority}</span></td>
                      <td className="p-3">{r.Status}</td>
                      <td className="p-3 text-center">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRuleId(r.id);
                              setRuleForm({
                                Rule_Name: r.Rule_Name,
                                Rule_Code: r.Rule_Code ?? '',
                                SLAPolicy_Id: String(r.SLAPolicy_Id),
                                Business_Hours_Id: r.Business_Hours_Id ? String(r.Business_Hours_Id) : '',
                                Module: r.Module ?? 'Support',
                                Applies_To: r.Applies_To ?? 'All Products',
                                Ticket_Category: r.Ticket_Category ?? 'All Categories',
                                Priority: r.Priority ?? 'All',
                                Execution_Order: String(r.Execution_Order ?? 1),
                                Status: r.Status ?? 'Active',
                              });
                            }}
                            className="p-1 hover:text-[#6222cc]"
                          >
                            <SquarePen className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => setDeleteState({ kind: 'rule', id: r.id, label: r.Rule_Name })} className="p-1 hover:text-rose-600">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!ruleSearch.trim() && (
              <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-100 text-[11px] text-slate-500">
                <span>Page {rulePage} · {rulesCount} total</span>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={rulePage <= 1} onClick={() => setRulePage((p) => p - 1)}>Prev</Button>
                  <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={rulePage * 10 >= rulesCount} onClick={() => setRulePage((p) => p + 1)}>Next</Button>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-4 text-xs">
            <h2 className="text-sm font-bold text-slate-900">{editingRuleId ? 'Edit SLA Rule' : 'Add SLA Rule'}</h2>
            <form onSubmit={handleSaveRule} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Rule Name *</label>
                <Input required value={ruleForm.Rule_Name} onChange={(e) => setRuleForm((f) => ({ ...f, Rule_Name: e.target.value }))} className="h-9 text-xs" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">SLA Policy *</label>
                  <select required value={ruleForm.SLAPolicy_Id} onChange={(e) => setRuleForm((f) => ({ ...f, SLAPolicy_Id: e.target.value }))} className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs">
                    <option value="">Select policy</option>
                    {policyOptions.map((p) => <option key={p.id} value={p.id}>{p.Policy_Name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Business Hours</label>
                  <select value={ruleForm.Business_Hours_Id} onChange={(e) => setRuleForm((f) => ({ ...f, Business_Hours_Id: e.target.value }))} className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs">
                    <option value="">Default</option>
                    {bhOptions.map((b) => <option key={b.id} value={b.id}>{b.Schedule_Name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Priority</label>
                  <select value={ruleForm.Priority} onChange={(e) => setRuleForm((f) => ({ ...f, Priority: e.target.value }))} className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs">
                    <option value="All">All</option>
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Execution Order</label>
                  <Input type="number" min={1} value={ruleForm.Execution_Order} onChange={(e) => setRuleForm((f) => ({ ...f, Execution_Order: e.target.value }))} className="h-9 text-xs" />
                </div>
              </div>
              <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-slate-100">
                <Button type="button" variant="outline" size="sm" onClick={handleEvaluateRule} disabled={evaluateRuleState.isLoading} className="gap-1 text-xs">
                  <Play className="h-3.5 w-3.5" /> Test Evaluate
                </Button>
                <div className="flex gap-2">
                  {editingRuleId && <Button type="button" variant="outline" size="sm" onClick={resetRuleForm}>Cancel</Button>}
                  <Button type="submit" size="sm" disabled={createRuleState.isLoading || updateRuleState.isLoading} className="bg-[#6222cc] hover:bg-[#5219b0] text-white">
                    {editingRuleId ? 'Update Rule' : 'Save Rule'}
                  </Button>
                </div>
              </div>
              {ruleEvalResult && <p className="rounded-lg bg-purple-50 p-2.5 text-purple-800">{ruleEvalResult}</p>}
            </form>
          </div>
        </div>
      )}

      {/* ==================================================
          TAB 3: BUSINESS HOURS
      ================================================== */}
      {activeTab === 'Business Hours' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900">Business Hours Schedules ({bhCount})</h2>
              <div className="flex items-center gap-2">
                <Input
                  value={bhSearch}
                  onChange={(e) => {
                    setBhSearch(e.target.value);
                    if (e.target.value.trim()) searchBhTrigger(e.target.value.trim());
                  }}
                  placeholder="Search schedules..."
                  className="h-8 w-44 text-xs"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs gap-1"
                  onClick={async () => {
                    try {
                      triggerCsvDownload(await exportBh().unwrap(), 'sla-business-hours.csv');
                    } catch (err) {
                      toast.error(extractApiError(err));
                    }
                  }}
                >
                  <Download className="h-3.5 w-3.5" /> Export
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 font-bold">
                  <tr>
                    <th className="p-3">Schedule Name</th>
                    <th className="p-3">Timezone</th>
                    <th className="p-3">24×7 Critical</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bhQuery.isLoading ? (
                    <tr><td colSpan={5} className="p-6 text-center text-slate-500">Loading schedules...</td></tr>
                  ) : bhRows.length === 0 ? (
                    <tr><td colSpan={5} className="p-6 text-center text-slate-500">No business hour schedules found.</td></tr>
                  ) : bhRows.map((b: SLABusinessHoursRecord) => (
                    <tr key={b.id} className="hover:bg-purple-50/30">
                      <td className="p-3 font-bold text-[#6222cc]">{b.Schedule_Name}</td>
                      <td className="p-3">{b.Timezone}</td>
                      <td className="p-3">{b.Is_24x7_Critical ? 'Yes' : 'No'}</td>
                      <td className="p-3">{b.Status}</td>
                      <td className="p-3 text-center">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBhId(b.id);
                              setBhForm({
                                Schedule_Name: b.Schedule_Name,
                                Timezone: b.Timezone,
                                Weekly_Schedule:
                                  Array.isArray(b.Weekly_Schedule) && b.Weekly_Schedule.length > 0
                                    ? b.Weekly_Schedule.map((d) => ({ ...d }))
                                    : DEFAULT_WEEKLY_SCHEDULE.map((d) => ({ ...d })),
                                Is_24x7_Critical: Boolean(b.Is_24x7_Critical),
                                Is_Default: Boolean(b.Is_Default),
                                Description: b.Description ?? '',
                                Status: b.Status ?? 'Active',
                              });
                            }}
                            className="p-1 hover:text-[#6222cc]"
                          >
                            <SquarePen className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => setDeleteState({ kind: 'bh', id: b.id, label: b.Schedule_Name })} className="p-1 hover:text-rose-600">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!bhSearch.trim() && (
              <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-100 text-[11px] text-slate-500">
                <span>Page {bhPage} · {bhCount} total</span>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={bhPage <= 1} onClick={() => setBhPage((p) => p - 1)}>Prev</Button>
                  <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={bhPage * 10 >= bhCount} onClick={() => setBhPage((p) => p + 1)}>Next</Button>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-3 text-xs">
            <h2 className="text-sm font-bold text-slate-900">{editingBhId ? 'Edit Schedule' : 'Add Business Hours'}</h2>
            <form onSubmit={handleSaveBh} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Schedule Name *</label>
                <Input required value={bhForm.Schedule_Name} onChange={(e) => setBhForm((f) => ({ ...f, Schedule_Name: e.target.value }))} className="h-9 text-xs" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Timezone</label>
                  <Input value={bhForm.Timezone} onChange={(e) => setBhForm((f) => ({ ...f, Timezone: e.target.value }))} className="h-9 text-xs" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Status</label>
                  <select value={bhForm.Status} onChange={(e) => setBhForm((f) => ({ ...f, Status: e.target.value }))} className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs">
                    <option value="Active">Active</option>
                    <option value="Draft">Draft</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="block font-semibold">Weekly Schedule</label>
                <div className="rounded-lg border border-slate-200 divide-y divide-slate-100">
                  {bhForm.Weekly_Schedule.map((item, idx) => (
                    <div key={item.day} className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                      <label className="flex items-center gap-2 min-w-[100px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setBhForm((f) => ({
                              ...f,
                              Weekly_Schedule: f.Weekly_Schedule.map((d, i) =>
                                i === idx ? { ...d, enabled: checked } : d,
                              ),
                            }));
                          }}
                          className="accent-[#6222cc]"
                        />
                        <span className={cn('font-medium', !item.enabled && 'text-slate-400')}>{item.day}</span>
                      </label>
                      {item.enabled ? (
                        <div className="flex items-center gap-1.5">
                          <Input
                            type="time"
                            value={item.start}
                            onChange={(e) =>
                              setBhForm((f) => ({
                                ...f,
                                Weekly_Schedule: f.Weekly_Schedule.map((d, i) =>
                                  i === idx ? { ...d, start: e.target.value } : d,
                                ),
                              }))
                            }
                            className="h-7 w-[104px] text-[11px]"
                          />
                          <span className="text-slate-400">–</span>
                          <Input
                            type="time"
                            value={item.end}
                            onChange={(e) =>
                              setBhForm((f) => ({
                                ...f,
                                Weekly_Schedule: f.Weekly_Schedule.map((d, i) =>
                                  i === idx ? { ...d, end: e.target.value } : d,
                                ),
                              }))
                            }
                            className="h-7 w-[104px] text-[11px]"
                          />
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">Closed</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Description</label>
                <Input
                  value={bhForm.Description}
                  onChange={(e) => setBhForm((f) => ({ ...f, Description: e.target.value }))}
                  placeholder="Optional schedule notes"
                  className="h-9 text-xs"
                />
              </div>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={bhForm.Is_24x7_Critical} onChange={(e) => setBhForm((f) => ({ ...f, Is_24x7_Critical: e.target.checked }))} className="accent-[#6222cc]" />
                  24×7 Critical
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={bhForm.Is_Default} onChange={(e) => setBhForm((f) => ({ ...f, Is_Default: e.target.checked }))} className="accent-[#6222cc]" />
                  Set as Default
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                {editingBhId && <Button type="button" variant="outline" size="sm" onClick={resetBhForm}>Cancel</Button>}
                <Button type="submit" size="sm" disabled={createBhState.isLoading || updateBhState.isLoading} className="bg-[#6222cc] hover:bg-[#5219b0] text-white">
                  {editingBhId ? 'Update Schedule' : 'Save Schedule'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================
          TAB 4: HOLIDAYS
      ================================================== */}
      {activeTab === 'Holidays' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900">SLA Holiday Calendar ({holidayCount})</h2>
              <div className="flex items-center gap-2">
                <Input
                  value={holidaySearch}
                  onChange={(e) => {
                    setHolidaySearch(e.target.value);
                    if (e.target.value.trim()) searchHolidaysTrigger(e.target.value.trim());
                  }}
                  placeholder="Search holidays..."
                  className="h-8 w-44 text-xs"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs gap-1"
                  onClick={async () => {
                    try {
                      triggerCsvDownload(await exportHolidays().unwrap(), 'sla-holidays.csv');
                    } catch (err) {
                      toast.error(extractApiError(err));
                    }
                  }}
                >
                  <Download className="h-3.5 w-3.5" /> Export
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 font-bold">
                  <tr>
                    <th className="p-3">Holiday Name</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Region</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {holidaysQuery.isLoading ? (
                    <tr><td colSpan={4} className="p-6 text-center text-slate-500">Loading holidays...</td></tr>
                  ) : holidayRows.length === 0 ? (
                    <tr><td colSpan={4} className="p-6 text-center text-slate-500">No holidays configured.</td></tr>
                  ) : holidayRows.map((h: SLAHolidayRecord) => (
                    <tr key={h.id} className="hover:bg-purple-50/30">
                      <td className="p-3 font-bold text-[#6222cc]">{h.Holiday_Name}</td>
                      <td className="p-3 font-medium">{h.Holiday_Date}</td>
                      <td className="p-3">{h.Region || '—'}</td>
                      <td className="p-3 text-center">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingHolidayId(h.id);
                              setHolidayForm({
                                Holiday_Name: h.Holiday_Name,
                                Holiday_Date: h.Holiday_Date,
                                Region: h.Region ?? '',
                                Business_Hours_Id: h.Business_Hours_Id ? String(h.Business_Hours_Id) : '',
                                Is_Recurring: Boolean(h.Is_Recurring),
                                Description: h.Description ?? '',
                              });
                            }}
                            className="p-1 hover:text-[#6222cc]"
                          >
                            <SquarePen className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => setDeleteState({ kind: 'holiday', id: h.id, label: h.Holiday_Name })} className="p-1 hover:text-rose-600">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!holidaySearch.trim() && (
              <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-100 text-[11px] text-slate-500">
                <span>Page {holidayPage} · {holidayCount} total</span>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={holidayPage <= 1} onClick={() => setHolidayPage((p) => p - 1)}>Prev</Button>
                  <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={holidayPage * 10 >= holidayCount} onClick={() => setHolidayPage((p) => p + 1)}>Next</Button>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-3 text-xs">
            <h2 className="text-sm font-bold text-slate-900">{editingHolidayId ? 'Edit Holiday' : 'Add Holiday'}</h2>
            <form onSubmit={handleSaveHoliday} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Holiday Name *</label>
                <Input required value={holidayForm.Holiday_Name} onChange={(e) => setHolidayForm((f) => ({ ...f, Holiday_Name: e.target.value }))} className="h-9 text-xs" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Holiday Date *</label>
                  <Input required type="date" value={holidayForm.Holiday_Date} onChange={(e) => setHolidayForm((f) => ({ ...f, Holiday_Date: e.target.value }))} className="h-9 text-xs" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Region</label>
                  <Input value={holidayForm.Region} onChange={(e) => setHolidayForm((f) => ({ ...f, Region: e.target.value }))} placeholder="e.g. Global or India" className="h-9 text-xs" />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={holidayForm.Is_Recurring} onChange={(e) => setHolidayForm((f) => ({ ...f, Is_Recurring: e.target.checked }))} className="accent-[#6222cc]" />
                Recurring annually
              </label>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                {editingHolidayId && <Button type="button" variant="outline" size="sm" onClick={resetHolidayForm}>Cancel</Button>}
                <Button type="submit" size="sm" disabled={createHolidayState.isLoading || updateHolidayState.isLoading} className="bg-[#6222cc] hover:bg-[#5219b0] text-white">
                  {editingHolidayId ? 'Update Holiday' : 'Save Holiday'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 5: ESCALATION MATRIX (commented out)
      {activeTab === 'Escalation Matrix' && (
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart2 className="h-4 w-4 text-[#6222cc]" />
                <h2 className="text-sm font-bold text-slate-900">Priority-wise SLA &amp; Escalation Matrix</h2>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs gap-1"
                onClick={async () => {
                  try {
                    triggerCsvDownload(await exportEsc().unwrap(), 'sla-escalation-levels.csv');
                  } catch (err) {
                    toast.error(extractApiError(err));
                  }
                }}
              >
                <Download className="h-3.5 w-3.5" /> Export Levels
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 font-bold">
                  <tr>
                    <th className="p-3">Priority</th>
                    <th className="p-3">Policy</th>
                    <th className="p-3">Initial Response</th>
                    <th className="p-3">Resolution Time</th>
                    <th className="p-3">Levels</th>
                    <th className="p-3">Preview</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {matrixRows.length === 0 ? (
                    <tr><td colSpan={6} className="p-6 text-center text-slate-500">No matrix entries found.</td></tr>
                  ) : matrixRows.map((row) => (
                    <tr key={row.priority}>
                      <td className="p-3"><span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold', getPriorityBadge(row.priority))}>{row.priority}</span></td>
                      <td className="p-3 font-semibold text-[#6222cc]">{row.Policy_Name}</td>
                      <td className="p-3">{formatDuration(row.Response_Time, row.Response_Unit)}</td>
                      <td className="p-3">{formatDuration(row.Resolution_Time, row.Resolution_Unit)}</td>
                      <td className="p-3">{row.escalation_levels.length} level(s)</td>
                      <td className="p-3">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-[11px]"
                          onClick={async () => {
                            try {
                              await evaluateEscalation({ SLAPolicy_Id: row.SLAPolicy_Id }).unwrap();
                              toast.success(`Evaluated escalation deadlines for "${row.Policy_Name}".`);
                            } catch (err) {
                              toast.error(extractApiError(err));
                            }
                          }}
                        >
                          Evaluate
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-900">All Escalation Levels ({escCount})</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 font-bold">
                    <tr>
                      <th className="p-3">Policy</th>
                      <th className="p-3">Level</th>
                      <th className="p-3">Escalate To</th>
                      <th className="p-3">After Breach</th>
                      <th className="p-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {escRows.length === 0 ? (
                      <tr><td colSpan={5} className="p-6 text-center text-slate-500">No escalation levels configured.</td></tr>
                    ) : escRows.map((lvl) => (
                      <tr key={lvl.id}>
                        <td className="p-3">{lvl.SLAPolicy_Id ? policyNameMap.get(lvl.SLAPolicy_Id) ?? `#${lvl.SLAPolicy_Id}` : '—'}</td>
                        <td className="p-3 font-semibold">{lvl.Level_Code || `L${lvl.Level_No}`}</td>
                        <td className="p-3">{lvl.Escalate_To_Role}</td>
                        <td className="p-3">{formatDuration(lvl.After_Breach_Value, lvl.After_Breach_Unit)}</td>
                        <td className="p-3 text-center">
                          <button type="button" onClick={() => setDeleteState({ kind: 'esc', id: lvl.id, label: lvl.Level_Code || `L${lvl.Level_No}` })} className="p-1 hover:text-rose-600">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-100 text-[11px] text-slate-500">
                <span>Page {escPage} · {escCount} total</span>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={escPage <= 1} onClick={() => setEscPage((p) => p - 1)}>Prev</Button>
                  <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={escPage * 10 >= escCount} onClick={() => setEscPage((p) => p + 1)}>Next</Button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 text-xs">
              <h2 className="text-sm font-bold text-slate-900 mb-3">Add Escalation Level</h2>
              <form onSubmit={handleSaveEscLevel} className="space-y-3">
                <div>
                  <label className="block font-semibold mb-1">SLA Policy *</label>
                  <select required value={escForm.SLAPolicy_Id} onChange={(e) => setEscForm((f) => ({ ...f, SLAPolicy_Id: e.target.value }))} className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs">
                    <option value="">Select policy</option>
                    {policyOptions.map((p) => <option key={p.id} value={p.id}>{p.Policy_Name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Level No *</label>
                    <Input type="number" min={1} value={escForm.Level_No} onChange={(e) => setEscForm((f) => ({ ...f, Level_No: e.target.value, Level_Code: `L${e.target.value}` }))} className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Level Code</label>
                    <Input value={escForm.Level_Code} onChange={(e) => setEscForm((f) => ({ ...f, Level_Code: e.target.value }))} className="h-9 text-xs" />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Escalate To Role *</label>
                  <Input required value={escForm.Escalate_To_Role} onChange={(e) => setEscForm((f) => ({ ...f, Escalate_To_Role: e.target.value }))} placeholder="e.g. L2 – Technical" className="h-9 text-xs" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">After Breach Value *</label>
                    <Input type="number" min={1} value={escForm.After_Breach_Value} onChange={(e) => setEscForm((f) => ({ ...f, After_Breach_Value: e.target.value }))} className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Unit</label>
                    <select value={escForm.After_Breach_Unit} onChange={(e) => setEscForm((f) => ({ ...f, After_Breach_Unit: e.target.value }))} className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs">
                      <option value="Minutes">Minutes</option>
                      <option value="Hours">Hours</option>
                      <option value="Days">Days</option>
                    </select>
                  </div>
                </div>
                <Button type="submit" disabled={createEscState.isLoading} className="w-full h-9 bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold">
                  Save Escalation Level
                </Button>
              </form>
            </div>
          </div>
        </div>
      )}
      */}

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteState)}
        onClose={() => setDeleteState(null)}
        onConfirm={handleConfirmDelete}
        title="Confirm Delete"
        description={`Are you sure you want to delete "${deleteState?.label}"?`}
      />
    </div>
  );
}
