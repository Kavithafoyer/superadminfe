'use client';

import { useMemo, useState } from 'react';
import {
  Activity,
  BellRing,
  CheckCircle2,
  Clock,
  Download,
  FilePlus2,
  GitBranch,
  Layers,
  Loader2,
  Plus,
  Save,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  Timer,
  TriangleAlert,
  User,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MasterRecordList, recordSchema, tableStyle, useMasterRecords } from './MasterRecords';
import { ChoiceField, metricsGrid, RuleFlow, SwitchRow } from './RuleControls';
import { SettingsField, SettingsPanel, SettingsSelect, WorkflowTabs } from './SettingsControls';
import { MasterKpiCard, SettingsMasterFooter, SettingsMasterHeader } from './SettingsMasterShared';
import {
  useBulkSaveSLAEscalationLevelsMutation,
  useCreateSLAPolicyMutation,
  useDeleteSLAPolicyMutation,
  useEvaluateSLAEscalationMutation,
  useGetBusinessHoursDropdownListQuery,
  useGetSLAEscalationLevelsWithoutPaginationQuery,
  useGetSLAPoliciesWithoutPaginationQuery,
  useGetSLAPriorityMatrixQuery,
  useGetSLARolesWithoutPaginationQuery,
  useLazyExportSLAEscalationLevelsQuery,
  useLazyExportSLAPoliciesQuery,
  useUpdateSLAPolicyMutation,
  type SLAEscalationLevelRecord,
  type SLAPolicyRecord,
} from '@/service/api/slaEscalationsApi';

const subjects = ['Support Ticket', 'Project Issue', 'Lead', 'Approval', 'Onboarding Request'] as const;
const modules: Record<Policy['subject'], string> = {
  'Support Ticket': 'Support',
  'Project Issue': 'Projects',
  Lead: 'CRM',
  Approval: 'Workflow',
  'Onboarding Request': 'Implementation',
};
const moduleToSubject: Record<string, Policy['subject']> = {
  Support: 'Support Ticket',
  Projects: 'Project Issue',
  CRM: 'Lead',
  Workflow: 'Approval',
  Implementation: 'Onboarding Request',
};
const appliesToDefaults: Record<Policy['subject'], string> = {
  'Support Ticket': 'Support Ticket',
  'Project Issue': 'Project Issue',
  Lead: 'Lead',
  Approval: 'Approval Task',
  'Onboarding Request': 'Onboarding Request',
};
const priorities = ['Critical', 'High', 'Medium', 'Low'] as const;
const units = ['Minutes', 'Hours', 'Business Days'] as const;
const escalationUnits = ['Minutes', 'Hours', 'Days'] as const;
const hours = ['Mon–Fri, 9:00 AM–6:00 PM', 'Mon–Sat, 9:00 AM–6:00 PM', '24 × 7'] as const;
const alerts = [
  'Notify on SLA Breach',
  'Notify Before Breach (Warning)',
  'Auto Escalate on Breach',
  'SLA Compliance Dashboard',
  'Include SLA in Reports',
] as const;

const durationSchema = z.object({
  amount: z.string().regex(/^[1-9]\d*$/, 'Enter a positive whole number for each time target.'),
  unit: z.enum(units),
});
const escalationDurationSchema = z.object({
  amount: z.string().regex(/^[1-9]\d*$/, 'Enter a positive whole number for each escalation delay.'),
  unit: z.enum(escalationUnits),
});
type Duration = z.infer<typeof durationSchema>;
type EscalationDuration = z.infer<typeof escalationDurationSchema>;
const policySchema = recordSchema.extend({
  subject: z.enum(subjects),
  priority: z.enum(priorities),
  response: durationSchema,
  resolution: durationSchema,
  businessHours: z.string().trim().min(1),
  levels: z.array(z.object({ role: z.string().trim().min(1, 'Enter an escalation recipient.'), delay: escalationDurationSchema })),
  alerts: z.array(z.enum(alerts)),
  warning: z.enum(['5 Minutes', '15 Minutes', '30 Minutes', '1 Hour']),
  policyCode: z.string().optional(),
  appliesTo: z.string().optional(),
  apiId: z.number().optional(),
});
type Policy = z.infer<typeof policySchema>;

function duration(amount: string, unit: Duration['unit']): Duration {
  return { amount, unit };
}
function escalationDuration(amount: string, unit: EscalationDuration['unit']): EscalationDuration {
  return { amount, unit };
}
function formatTime(time: { amount: string; unit: string }) {
  if (time.amount === '1' && time.unit.endsWith('s')) {
    return `${time.amount} ${time.unit.slice(0, -1)}`;
  }
  return `${time.amount} ${time.unit}`;
}
function normalizeUnit(unit?: string): Duration['unit'] {
  if (unit === 'Minutes' || unit === 'Hours' || unit === 'Business Days') return unit;
  return 'Hours';
}
function normalizeEscalationUnit(unit?: string): EscalationDuration['unit'] {
  if (unit === 'Minutes' || unit === 'Hours' || unit === 'Days') return unit;
  return 'Hours';
}
function formatEvaluationTimestamp(raw?: string | null) {
  if (!raw) return '—';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return String(raw);
  return dt.toLocaleString();
}
function normalizePriority(priority?: string): Policy['priority'] {
  if (priority === 'Critical' || priority === 'High' || priority === 'Medium' || priority === 'Low') return priority;
  return 'High';
}
function normalizeWarning(minutes?: number): Policy['warning'] {
  if (minutes === 5) return '5 Minutes';
  if (minutes === 30) return '30 Minutes';
  if (minutes === 60) return '1 Hour';
  return '15 Minutes';
}
function parseWarningMinutes(warning: Policy['warning']): number {
  if (warning === '5 Minutes') return 5;
  if (warning === '30 Minutes') return 30;
  if (warning === '1 Hour') return 60;
  return 15;
}
function getOrganizationId(): number {
  if (typeof window === 'undefined') return 1;
  const raw = localStorage.getItem('OrganizationId') || localStorage.getItem('Organization_Id') || '1';
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}
function downloadJson(data: unknown, filename: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const emptyPolicy: Policy = {
  id: 'new-draft',
  name: '',
  policyCode: '',
  appliesTo: 'Approval Task',
  active: true,
  subject: 'Approval',
  priority: 'High',
  response: duration('30', 'Minutes'),
  resolution: duration('24', 'Hours'),
  businessHours: 'Mon–Fri, 9:00 AM–6:00 PM',
  levels: [],
  alerts: [...alerts],
  warning: '15 Minutes',
};
const initial: Policy[] = [];

function mapApiPolicyToUi(apiPolicy: SLAPolicyRecord, apiLevels: SLAEscalationLevelRecord[]): Policy {
  const subject = moduleToSubject[apiPolicy.Module] ?? 'Approval';
  const matchedLevels = apiLevels
    .filter(lvl => lvl.SLAPolicy_Id === apiPolicy.id)
    .sort((a, b) => a.Level_No - b.Level_No)
    .map(lvl => ({
      role: lvl.Escalate_To_Role,
      delay: escalationDuration(String(lvl.After_Breach_Value || 15), normalizeEscalationUnit(lvl.After_Breach_Unit)),
    }));
  const activeAlerts: Policy['alerts'] = [];
  if (apiPolicy.Notify_On_SLA_Breach) activeAlerts.push('Notify on SLA Breach');
  if (apiPolicy.Notify_Before_Breach) activeAlerts.push('Notify Before Breach (Warning)');
  if (apiPolicy.Auto_Escalate_On_Breach) activeAlerts.push('Auto Escalate on Breach');
  if (apiPolicy.SLA_Compliance_Dashboard) activeAlerts.push('SLA Compliance Dashboard');
  if (apiPolicy.Include_SLA_In_Reports) activeAlerts.push('Include SLA in Reports');

  return {
    id: String(apiPolicy.id),
    apiId: apiPolicy.id,
    name: apiPolicy.Policy_Name,
    policyCode: apiPolicy.Policy_Code,
    appliesTo: apiPolicy.Applies_To,
    active: apiPolicy.Status === 'Active',
    subject,
    priority: normalizePriority(apiPolicy.Priority),
    response: duration(String(apiPolicy.Response_Time || 30), normalizeUnit(apiPolicy.Response_Unit)),
    resolution: duration(String(apiPolicy.Resolution_Time || 24), normalizeUnit(apiPolicy.Resolution_Unit)),
    businessHours: apiPolicy.Business_Hours_Label?.trim() || 'Mon–Fri, 9:00 AM–6:00 PM',
    levels: matchedLevels,
    alerts: activeAlerts,
    warning: normalizeWarning(apiPolicy.Warning_Minutes),
  };
}

function toPolicyApiPayload(policy: Policy) {
  return {
    Organization_Id: getOrganizationId(),
    Policy_Name: policy.name.trim(),
    Policy_Code:
      policy.policyCode?.trim() ||
      `SLA_${policy.name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 16) || 'RULE'}`,
    Module: modules[policy.subject],
    Applies_To: policy.appliesTo?.trim() || appliesToDefaults[policy.subject],
    Priority: policy.priority,
    Response_Time: Number(policy.response.amount) || 30,
    Response_Unit: policy.response.unit,
    Resolution_Time: Number(policy.resolution.amount) || 24,
    Resolution_Unit: policy.resolution.unit,
    Business_Hours_Label: policy.businessHours.replace(/–/g, '-'),
    Notify_On_SLA_Breach: policy.alerts.includes('Notify on SLA Breach'),
    Notify_Before_Breach: policy.alerts.includes('Notify Before Breach (Warning)'),
    Warning_Minutes: parseWarningMinutes(policy.warning),
    Auto_Escalate_On_Breach: policy.alerts.includes('Auto Escalate on Breach'),
    SLA_Compliance_Dashboard: policy.alerts.includes('SLA Compliance Dashboard'),
    Include_SLA_In_Reports: policy.alerts.includes('Include SLA in Reports'),
    Status: policy.active ? 'Active' : 'Inactive',
  };
}

function TimeInputs<U extends string>({
  label,
  value,
  onChange,
  unitOptions,
}: {
  label: string;
  value: { amount: string; unit: U };
  onChange: (time: { amount: string; unit: U }) => void;
  unitOptions: readonly U[];
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-[minmax(3rem,1fr)_minmax(5rem,1.3fr)] gap-1">
      <Input
        aria-label={`${label} amount`}
        type="number"
        min="1"
        step="1"
        value={value.amount}
        onChange={e => onChange({ ...value, amount: e.target.value })}
      />
      <SettingsSelect
        aria-label={`${label} unit`}
        options={unitOptions}
        value={value.unit}
        onChange={e => onChange({ ...value, unit: e.target.value as U })}
      />
    </div>
  );
}

export function SlaEscalationsScreen() {
  const records = useMasterRecords('slas-escalations', initial, policySchema);
  const { rows: localRows, row: localRow, change: changeLocal } = records;

  const { data: apiPolicies = [] } = useGetSLAPoliciesWithoutPaginationQuery();
  const { data: apiLevels = [] } = useGetSLAEscalationLevelsWithoutPaginationQuery();
  const priorityMatrixQuery = useGetSLAPriorityMatrixQuery?.();
  const matrixRows = priorityMatrixQuery?.data ?? [];
  const rolesQuery = useGetSLARolesWithoutPaginationQuery?.();
  const roleOptions = rolesQuery?.data ?? [];
  const businessHoursQuery = useGetBusinessHoursDropdownListQuery?.();
  const [createSLAPolicy, { isLoading: creatingPolicy }] = useCreateSLAPolicyMutation();
  const [updateSLAPolicy, { isLoading: updatingPolicy }] = useUpdateSLAPolicyMutation();
  const [deleteSLAPolicy] = useDeleteSLAPolicyMutation();
  const [bulkSaveLevels, { isLoading: savingMatrix }] = useBulkSaveSLAEscalationLevelsMutation();
  const [evaluateEscalation, { isLoading: evaluating }] = useEvaluateSLAEscalationMutation();
  const [triggerExportPolicies, { isFetching: exportingPolicies }] = useLazyExportSLAPoliciesQuery();
  const [triggerExportLevels, { isFetching: exportingLevels }] = useLazyExportSLAEscalationLevelsQuery();

  const [creatingNew, setCreatingNew] = useState(false);
  const [newDraft, setNewDraft] = useState<Policy>(emptyPolicy);
  const [selectedPolicyId, setSelectedPolicyId] = useState<string | null>(null);
  const [apiEdits, setApiEdits] = useState<Record<string, Partial<Policy>>>({});
  const [editingMatrix, setEditingMatrix] = useState(false);
  const [evaluationPreview, setEvaluationPreview] = useState<Record<string, any> | null>(null);
  const priorityColor = { Critical: 'bg-red-100', High: 'bg-rose-100', Medium: 'bg-amber-100', Low: 'bg-sky-100' };

  const mappedApiRows = useMemo(
    () => apiPolicies.map(p => mapApiPolicyToUi(p, apiLevels)),
    [apiPolicies, apiLevels],
  );
  const rows = useMemo(() => {
    const applyOverride = (r: Policy): Policy => (apiEdits[r.id] ? { ...r, ...apiEdits[r.id] } : r);
    if (mappedApiRows.length === 0) return localRows.map(applyOverride);
    const byId = new Map(mappedApiRows.map(r => [r.id, applyOverride(r)]));
    localRows.forEach(r => { if (!byId.has(r.id)) byId.set(r.id, applyOverride(r)); });
    return Array.from(byId.values());
  }, [localRows, mappedApiRows, apiEdits]);

  const activeRow = creatingNew
    ? newDraft
    : (rows.find(r => r.id === (selectedPolicyId ?? localRow?.id)) ?? rows[0]);

  function selectPolicyRow(id: string) {
    setCreatingNew(false);
    setEvaluationPreview(null);
    setSelectedPolicyId(id);
    records.select(id);
  }

  function updateActiveRow(fields: Partial<Policy>) {
    if (creatingNew) {
      setNewDraft(prev => ({ ...prev, ...fields }));
    } else if (activeRow) {
      const hasLocalRow = localRows.some(r => r.id === activeRow.id);
      if (hasLocalRow) {
        changeLocal(fields);
      }
      setApiEdits(prev => ({
        ...prev,
        [activeRow.id]: { ...prev[activeRow.id], ...fields },
      }));
    }
  }

  const businessHourOptions = useMemo(() => {
    const apiLabels = (businessHoursQuery?.data ?? []).map(item => item.label).filter(Boolean);
    const base = apiLabels.length > 0 ? apiLabels : [...hours];
    if (activeRow?.businessHours && !base.includes(activeRow.businessHours)) {
      return [activeRow.businessHours, ...base];
    }
    return base;
  }, [businessHoursQuery?.data, activeRow?.businessHours]);

  async function handleCreatePolicy() {
    if (!newDraft.name.trim()) {
      toast.error('Enter a Policy Name before creating the SLA rule.');
      return;
    }
    const parsed = policySchema.safeParse({ ...newDraft, id: 'pending' });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    try {
      const created = await createSLAPolicy(toPolicyApiPayload(newDraft)).unwrap();
      const createdRow: Policy = {
        ...newDraft,
        id: created?.id ? String(created.id) : crypto.randomUUID(),
        apiId: created?.id,
        name: created?.Policy_Name || newDraft.name.trim(),
      };
      records.merge([createdRow]);
      records.select(createdRow.id);
      setCreatingNew(false);
      toast.success('SLA policy created.');
    } catch {
      toast.error('Failed to create SLA policy via API.');
    }
  }

  async function handleUpdateApiPolicy() {
    if (!activeRow?.apiId) return;
    try {
      await updateSLAPolicy({
        id: activeRow.apiId,
        ...toPolicyApiPayload(activeRow),
      }).unwrap();
      setApiEdits(prev => {
        const next = { ...prev };
        delete next[String(activeRow.apiId)];
        return next;
      });
      toast.success('SLA policy updated.');
    } catch {
      toast.error('Failed to update SLA policy.');
    }
  }

  async function handleRemovePolicy(id: string) {
    const target = rows.find(r => r.id === id);
    records.remove(id);
    if (target?.apiId) {
      try {
        await deleteSLAPolicy(target.apiId).unwrap();
        toast.success('SLA policy deleted.');
      } catch {
        toast.error('Failed to delete SLA policy from API.');
      }
    }
  }

  async function handleBulkSaveMatrix() {
    if (!activeRow?.apiId) {
      toast.error('Create or select a saved API SLA policy first to bulk-save its escalation matrix.');
      return;
    }
    if (activeRow.levels.length === 0) {
      toast.error('Add at least one escalation level before saving the matrix.');
      return;
    }
    for (let i = 0; i < activeRow.levels.length; i += 1) {
      const lvl = activeRow.levels[i];
      if (!lvl.role.trim()) {
        toast.error(`Select or enter a recipient role for Level L${i + 1}.`);
        return;
      }
      if (!/^[1-9]\d*$/.test(lvl.delay.amount)) {
        toast.error(`Enter a positive whole number for Level L${i + 1} breach delay.`);
        return;
      }
    }
    try {
      await bulkSaveLevels({
        SLAPolicy_Id: activeRow.apiId,
        levels: activeRow.levels.map((lvl, idx) => ({
          Level_No: idx + 1,
          Level_Code: `L${idx + 1}`,
          Escalate_To_Role: lvl.role.trim(),
          After_Breach_Value: Number(lvl.delay.amount) || 15,
          After_Breach_Unit: lvl.delay.unit,
          Notify_Channels: ['Email', 'In-App'],
        })),
      }).unwrap();
      setApiEdits(prev => {
        const next = { ...prev };
        delete next[String(activeRow.apiId)];
        return next;
      });
      setEditingMatrix(false);
      toast.success('Escalation matrix saved via API.');
    } catch {
      toast.error('Failed to save escalation matrix.');
    }
  }

  async function handleEvaluateDeadlines() {
    if (!activeRow?.apiId) {
      toast.error('Select a saved API SLA policy to evaluate deadlines.');
      return;
    }
    try {
      const result = await evaluateEscalation({ SLAPolicy_Id: activeRow.apiId }).unwrap();
      setEvaluationPreview(result);
      toast.success('SLA deadlines evaluated.');
    } catch {
      toast.error('Failed to evaluate SLA deadlines.');
    }
  }

  async function handleExportApi(kind: 'policies' | 'levels') {
    try {
      const res =
        kind === 'policies'
          ? await triggerExportPolicies().unwrap()
          : await triggerExportLevels().unwrap();
      downloadJson(res, kind === 'policies' ? 'sla-policies-export.json' : 'sla-escalation-levels-export.json');
      toast.success(`Exported SLA ${kind}.`);
    } catch {
      toast.error(`Failed to export SLA ${kind}.`);
    }
  }

  return (
    <div className="space-y-5 pb-8">
      <SettingsMasterHeader
        title="SLAs & Escalations"
        breadcrumbs={['SLAs & Escalations']}
        icon={Clock}
        subtitle="Configure service level agreements (SLAs), response and resolution targets, and multi-level escalation rules for tasks, tickets and requests."
      />
      <WorkflowTabs active="slas" />
      <div className={metricsGrid}>
        <MasterKpiCard icon={Clock} value={rows.length} label="SLA Policies" tone="purple" />
        <MasterKpiCard icon={Layers} value={rows.reduce((count, policy) => count + policy.levels.length, 0)} label="Escalation Rules" tone="green" />
        <MasterKpiCard icon={CheckCircle2} value={rows.filter(p => p.active).length} label="Active Policies" tone="green" />
        <MasterKpiCard icon={TriangleAlert} value={rows.filter(p => p.alerts.includes('Auto Escalate on Breach')).length} label="Auto-Escalate Rules" tone="amber" />
        <MasterKpiCard icon={Send} value={rows.filter(p => p.alerts.includes('Notify on SLA Breach')).length} label="Breach Alerts" tone="sky" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-2">
          <MasterRecordList
            title={`SLA Rules (${rows.length})`}
            noun="Rule"
            filename="sla-rules"
            rows={rows}
            schema={policySchema}
            columns={[
              { label: 'Rule Name', cell: r => r.name },
              { label: 'Module', cell: r => modules[r.subject] },
              { label: 'Priority', cell: r => <span className={`rounded-md px-2 py-1 text-slate-900 ${priorityColor[r.priority]}`}>{r.priority}</span> },
              { label: 'Response Time', cell: r => formatTime(r.response) },
              { label: 'Resolution Time', cell: r => formatTime(r.resolution) },
              { label: 'Escalation', cell: r => `${r.levels.length} ${r.levels.length === 1 ? 'level' : 'levels'}` },
            ]}
            filters={[{ label: 'Module', get: r => modules[r.subject] }]}
            searchText={r => [r.name, modules[r.subject], r.priority].join(' ')}
            placeholder="Search by rule name, module or priority…"
            onEdit={selectPolicyRow}
            onRemove={handleRemovePolicy}
            onImport={records.merge}
            onAdd={() => {
              setNewDraft(emptyPolicy);
              setCreatingNew(true);
              setEvaluationPreview(null);
            }}
          />
          <div className="flex justify-end">
            <Button size="sm" variant="outline" disabled={exportingPolicies} onClick={() => handleExportApi('policies')}>
              <Download /> Export Policies (API)
            </Button>
          </div>
        </div>
        <div className="xl:col-span-4">
          <SettingsPanel
            title={creatingNew ? 'Create New SLA Policy' : 'Create / Edit SLA Policy'}
            icon={Settings}
            actions={
              creatingNew ? (
                <Button size="sm" variant="ghost" onClick={() => setCreatingNew(false)}>
                  Cancel New
                </Button>
              ) : undefined
            }
          >
            {activeRow ? (
              <>
                <SettingsField label="Policy Name" required>
                  <Input
                    placeholder="Approval Turnaround SLA"
                    value={activeRow.name}
                    onChange={e => updateActiveRow({ name: e.target.value })}
                  />
                </SettingsField>
                <SettingsField label="Policy Code">
                  <Input
                    placeholder="SLA_APPR_STD"
                    value={activeRow.policyCode ?? ''}
                    onChange={e => updateActiveRow({ policyCode: e.target.value })}
                  />
                </SettingsField>
                <SettingsField label="Applies To" required>
                  <SettingsSelect
                    options={subjects}
                    value={activeRow.subject}
                    onChange={e => {
                      const nextSubject = e.target.value as Policy['subject'];
                      updateActiveRow({ subject: nextSubject, appliesTo: appliesToDefaults[nextSubject] });
                    }}
                  />
                </SettingsField>
                <ChoiceField
                  label="Priority"
                  options={priorities}
                  value={activeRow.priority}
                  onChange={priority => updateActiveRow({ priority })}
                />
                {(['response', 'resolution'] as const).map(key => {
                  const label = key === 'response' ? 'Response Time' : 'Resolution Time';
                  return (
                    <div key={key} className="grid items-center gap-2 sm:grid-cols-[minmax(8rem,0.8fr)_minmax(0,1.4fr)]">
                      <span className="font-semibold">
                        {label} <span className="text-rose-600">*</span>
                      </span>
                      <TimeInputs label={label} value={activeRow[key]} unitOptions={units} onChange={time => updateActiveRow({ [key]: time })} />
                    </div>
                  );
                })}
                <SettingsField label="Business Hours">
                  <SettingsSelect
                    value={activeRow.businessHours}
                    options={businessHourOptions}
                    onChange={e => updateActiveRow({ businessHours: e.target.value })}
                  />
                </SettingsField>
                <SwitchRow label="Status" checked={activeRow.active} onChange={active => updateActiveRow({ active })}>
                  {activeRow.active ? 'Active' : 'Inactive'}
                </SwitchRow>
                {creatingNew ? (
                  <Button
                    size="sm"
                    className="w-full bg-[#6222cc] text-white hover:bg-[#511bae]"
                    disabled={creatingPolicy}
                    onClick={handleCreatePolicy}
                  >
                    {creatingPolicy ? <Loader2 className="animate-spin" /> : <Plus />}
                    Create SLA Policy
                  </Button>
                ) : (
                  activeRow.apiId && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      disabled={updatingPolicy}
                      onClick={handleUpdateApiPolicy}
                    >
                      {updatingPolicy ? <Loader2 className="animate-spin" /> : <Save />}
                      Update Policy (API)
                    </Button>
                  )
                )}
              </>
            ) : (
              <p>Add a rule to configure its SLA policy.</p>
            )}
          </SettingsPanel>
        </div>
      </div>
      {/* ==================================================
          BELOW SLA POLICY LIST:
          1. Priority-wise SLA & Escalation Matrix
          2. Escalation Matrix Editor | SLA Flow | Monitoring & Alerts
      ================================================== */}
      <SettingsPanel
        title="Priority-wise SLA & Escalation Matrix"
        icon={Layers}
        actions={
          <span className="text-[11px] text-slate-500">
            Select a row to edit its escalation matrix and SLA flow below
          </span>
        }
      >
        <div className="overflow-x-auto">
          <table className={tableStyle} aria-label="Priority-wise SLA & Escalation Matrix">
            <thead>
              <tr>
                <th>Priority</th>
                <th>Policy</th>
                <th>Initial Response</th>
                <th>Resolution Target</th>
                <th>L1 Escalation</th>
                <th>L2 Escalation</th>
                <th>More Levels</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {priorityMatrixQuery?.isLoading ? (
                <tr>
                  <td colSpan={8} className="py-5 text-center text-slate-500">
                    <Loader2 className="mr-1.5 inline size-3.5 animate-spin text-[#6222cc]" />
                    Loading SLA priority matrix…
                  </td>
                </tr>
              ) : matrixRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-5 text-center text-slate-500">
                    No SLA priority matrix entries yet. Create an active SLA policy above to populate this matrix.
                  </td>
                </tr>
              ) : (
                matrixRows.map(entry => {
                  const prioKey = normalizePriority(entry.priority);
                  const l1 = entry.escalation_levels?.[0];
                  const l2 = entry.escalation_levels?.[1];
                  const extraCount = Math.max(0, (entry.escalation_levels?.length ?? 0) - 2);
                  const isSelected = !creatingNew && activeRow?.apiId === entry.SLAPolicy_Id;
                  return (
                    <tr
                      key={`${entry.priority}-${entry.SLAPolicy_Id}`}
                      className={isSelected ? 'bg-purple-50/60' : undefined}
                    >
                      <td>
                        <span className={`rounded-md px-2 py-1 font-medium text-slate-900 ${priorityColor[prioKey]}`}>
                          {entry.priority}
                        </span>
                      </td>
                      <td>
                        <div className="font-semibold text-[#6222cc]">{entry.Policy_Name}</div>
                        {entry.SLAPolicy_Code && (
                          <div className="text-[10px] text-slate-500">{entry.SLAPolicy_Code}</div>
                        )}
                      </td>
                      <td>{formatTime({ amount: String(entry.Response_Time), unit: entry.Response_Unit })}</td>
                      <td>{formatTime({ amount: String(entry.Resolution_Time), unit: entry.Resolution_Unit })}</td>
                      <td>
                        {l1
                          ? `${l1.Escalate_To_Role || 'Unassigned'} (+${formatTime({ amount: String(l1.After_Breach_Value), unit: l1.After_Breach_Unit })})`
                          : '—'}
                      </td>
                      <td>
                        {l2
                          ? `${l2.Escalate_To_Role || 'Unassigned'} (+${formatTime({ amount: String(l2.After_Breach_Value), unit: l2.After_Breach_Unit })})`
                          : '—'}
                      </td>
                      <td>{extraCount > 0 ? `+${extraCount} more` : '—'}</td>
                      <td>
                        <Button
                          type="button"
                          size="sm"
                          variant={isSelected ? 'default' : 'outline'}
                          className={isSelected ? 'bg-[#6222cc] text-white hover:bg-[#511bae]' : undefined}
                          onClick={() => selectPolicyRow(String(entry.SLAPolicy_Id))}
                        >
                          {isSelected ? 'Selected' : 'Configure'}
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </SettingsPanel>

      {activeRow && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1.4fr)_minmax(0,1fr)]">
          <SettingsPanel
            title="Escalation Matrix"
            icon={GitBranch}
            actions={
              <div className="flex flex-wrap items-center gap-1">
                <Button size="sm" variant="ghost" onClick={() => setEditingMatrix(!editingMatrix)}>
                  {editingMatrix ? 'Done' : 'Edit levels'}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  aria-label="Export escalation levels"
                  disabled={exportingLevels}
                  onClick={() => handleExportApi('levels')}
                >
                  <Download />
                </Button>
              </div>
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-purple-100 bg-purple-50/50 px-2.5 py-1.5 text-[11px] text-slate-700">
              <span>
                Policy: <strong className="text-[#6222cc]">{activeRow.name || 'New Unsaved Policy'}</strong>
              </span>
              <span className={`rounded px-1.5 py-0.5 font-medium text-slate-900 ${priorityColor[activeRow.priority]}`}>
                {activeRow.priority}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className={tableStyle}>
                <thead>
                  <tr>
                    <th>Level</th>
                    <th>Escalate To</th>
                    <th>After Breach</th>
                    {editingMatrix && <th aria-label="Remove" />}
                  </tr>
                </thead>
                <tbody>
                  {activeRow.levels.length === 0 ? (
                    <tr>
                      <td colSpan={editingMatrix ? 4 : 3} className="py-4 text-center text-slate-500">
                        No escalation levels configured yet. Click <strong>+ Add Level</strong> to define L1, L2, and beyond.
                      </td>
                    </tr>
                  ) : (
                    activeRow.levels.map((level, i) => {
                      const roleValues = Array.from(
                        new Set([
                          ...roleOptions.map(r => r.name),
                          ...(level.role ? [level.role] : []),
                        ]),
                      );
                      return (
                        <tr key={i}>
                          <td className="font-semibold text-[#6222cc]">L{i + 1}</td>
                          <td>
                            {editingMatrix ? (
                              roleValues.length > 0 ? (
                                <select
                                  aria-label={`Level ${i + 1} recipient`}
                                  className="h-8 min-w-28 rounded-md border border-input bg-background px-2 text-xs"
                                  value={level.role}
                                  onChange={e =>
                                    updateActiveRow({
                                      levels: activeRow.levels.map((l, n) =>
                                        n === i ? { ...l, role: e.target.value } : l,
                                      ),
                                    })
                                  }
                                >
                                  <option value="">
                                    {rolesQuery?.isLoading ? 'Loading roles…' : 'Select role'}
                                  </option>
                                  {roleValues.map(name => (
                                    <option key={name} value={name}>
                                      {name}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <Input
                                  aria-label={`Level ${i + 1} recipient`}
                                  className="min-w-24"
                                  placeholder="Role name"
                                  value={level.role}
                                  onChange={e =>
                                    updateActiveRow({
                                      levels: activeRow.levels.map((l, n) =>
                                        n === i ? { ...l, role: e.target.value } : l,
                                      ),
                                    })
                                  }
                                />
                              )
                            ) : (
                              level.role || <span className="text-slate-400">Unassigned</span>
                            )}
                          </td>
                          <td>
                            {editingMatrix ? (
                              <TimeInputs
                                label={`Level ${i + 1} delay`}
                                value={level.delay}
                                unitOptions={escalationUnits}
                                onChange={delay =>
                                  updateActiveRow({
                                    levels: activeRow.levels.map((l, n) => (n === i ? { ...l, delay } : l)),
                                  })
                                }
                              />
                            ) : (
                              '+' + formatTime(level.delay)
                            )}
                          </td>
                          {editingMatrix && (
                            <td>
                              <button
                                type="button"
                                aria-label={`Remove level ${i + 1}`}
                                className="text-slate-400 hover:text-rose-600"
                                onClick={() =>
                                  updateActiveRow({ levels: activeRow.levels.filter((_, n) => n !== i) })
                                }
                              >
                                <X className="size-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingMatrix(true);
                  updateActiveRow({
                    levels: [...activeRow.levels, { role: '', delay: escalationDuration('1', 'Hours') }],
                  });
                }}
              >
                <Plus />
                Add Level
              </Button>
              {activeRow.apiId && (
                <Button
                  size="sm"
                  className="bg-[#6222cc] text-white hover:bg-[#511bae]"
                  disabled={savingMatrix || activeRow.levels.length === 0}
                  onClick={handleBulkSaveMatrix}
                >
                  {savingMatrix ? <Loader2 className="animate-spin" /> : <Save />}
                  Save Matrix (API)
                </Button>
              )}
            </div>
            {!activeRow.apiId && (
              <p className="text-[11px] text-amber-700">
                Save the SLA policy first to persist this escalation matrix via API.
              </p>
            )}
          </SettingsPanel>
          <SettingsPanel
            title={`Escalation Flow — ${activeRow.priority} Priority`}
            icon={GitBranch}
            actions={
              activeRow.apiId ? (
                <Button size="sm" variant="outline" disabled={evaluating} onClick={handleEvaluateDeadlines}>
                  {evaluating ? <Loader2 className="animate-spin" /> : <Sparkles />}
                  Evaluate Deadlines
                </Button>
              ) : undefined
            }
          >
            <RuleFlow
              steps={[
                { label: activeRow.subject, detail: 'Created', icon: FilePlus2 },
                { label: 'Response SLA', detail: `Within ${formatTime(activeRow.response)}`, icon: Timer },
                ...(activeRow.alerts.includes('Notify Before Breach (Warning)')
                  ? [{ label: 'Warning', detail: `${activeRow.warning} before breach`, icon: BellRing }]
                  : []),
                { label: 'Resolution Breach', detail: `Due ${formatTime(activeRow.resolution)}`, icon: ShieldAlert },
                ...activeRow.levels.map((level, i) => ({
                  label: `L${i + 1}`,
                  detail: `${level.role || 'Unassigned'} (+${formatTime(level.delay)})`,
                  icon: User,
                })),
              ]}
            />
            {activeRow.levels.length === 0 && (
              <p className="text-[11px] text-slate-500">
                Add levels in the Escalation Matrix card to extend the breach path with L1, L2, and subsequent escalations.
              </p>
            )}
            {evaluationPreview && (
              <div className="mt-2 rounded-lg border border-purple-100 bg-purple-50/50 p-3 text-[11px] text-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#6222cc]">Evaluated Deadlines Preview</span>
                  {typeof evaluationPreview.is_breached === 'boolean' && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        evaluationPreview.is_breached
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {evaluationPreview.is_breached ? 'Breached' : 'On Track'}
                    </span>
                  )}
                </div>
                {evaluationPreview.response_due || evaluationPreview.resolution_due ? (
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      <div>
                        <span className="text-slate-500">Started:</span>{' '}
                        <span className="font-medium">{formatEvaluationTimestamp(evaluationPreview.started_at)}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Response Due:</span>{' '}
                        <span className="font-medium">{formatEvaluationTimestamp(evaluationPreview.response_due)}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Warning At:</span>{' '}
                        <span className="font-medium">{formatEvaluationTimestamp(evaluationPreview.warning_at)}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Resolution Due:</span>{' '}
                        <span className="font-medium">{formatEvaluationTimestamp(evaluationPreview.resolution_due)}</span>
                      </div>
                    </div>
                    {Array.isArray(evaluationPreview.escalations) && evaluationPreview.escalations.length > 0 && (
                      <div className="border-t border-purple-100 pt-1.5">
                        <div className="mb-1 font-semibold text-slate-700">Escalation Triggers</div>
                        <ul className="space-y-1">
                          {evaluationPreview.escalations.map((esc: Record<string, any>, idx: number) => (
                            <li key={idx} className="flex flex-wrap items-center justify-between gap-2">
                              <span>
                                <strong className="text-[#6222cc]">{esc.level_code || `L${esc.level_no}`}</strong> →{' '}
                                {esc.escalate_to_role || 'Unassigned'}
                              </span>
                              <span className="text-slate-600">{formatEvaluationTimestamp(esc.trigger_at)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <pre className="mt-1 overflow-auto whitespace-pre-wrap">{JSON.stringify(evaluationPreview, null, 2)}</pre>
                )}
              </div>
            )}
          </SettingsPanel>
          <SettingsPanel title="SLA Monitoring & Alerts" icon={Activity}>
            {alerts.map(label => (
              <div key={label} className="space-y-1">
                <SwitchRow
                  label={label}
                  checked={activeRow.alerts.includes(label)}
                  onChange={on =>
                    updateActiveRow({
                      alerts: on ? [...activeRow.alerts, label] : activeRow.alerts.filter(item => item !== label),
                    })
                  }
                />
                {label === 'Notify Before Breach (Warning)' && activeRow.alerts.includes(label) && (
                  <SettingsSelect
                    aria-label="Warning interval"
                    value={activeRow.warning}
                    options={policySchema.shape.warning.options}
                    onChange={e => updateActiveRow({ warning: e.target.value as Policy['warning'] })}
                  />
                )}
              </div>
            ))}
            {activeRow.levels.length > 0 && !activeRow.alerts.includes('Auto Escalate on Breach') && (
              <p className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
                Escalation levels are configured, but <strong>Auto Escalate on Breach</strong> is currently off.
              </p>
            )}
            {activeRow.apiId && (
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                disabled={updatingPolicy}
                onClick={handleUpdateApiPolicy}
              >
                {updatingPolicy ? <Loader2 className="animate-spin" /> : <Save />}
                Save Alert Settings (API)
              </Button>
            )}
          </SettingsPanel>
        </div>
      )}
      <SettingsMasterFooter primaryLabel="Save & Publish" onCancel={records.reset} onSaveDraft={records.draft} onPrimary={records.publish} />
    </div>
  );
}
