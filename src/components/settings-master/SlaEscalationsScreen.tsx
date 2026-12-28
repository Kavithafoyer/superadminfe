'use client';

import { useMemo, useState } from 'react';
import {
  Activity,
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
  Sparkles,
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
type Duration = z.infer<typeof durationSchema>;
const policySchema = recordSchema.extend({
  subject: z.enum(subjects),
  priority: z.enum(priorities),
  response: durationSchema,
  resolution: durationSchema,
  businessHours: z.string().trim().min(1),
  levels: z.array(z.object({ role: z.string().trim().min(1, 'Enter an escalation recipient.'), delay: durationSchema })),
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
function formatTime(time: Duration) {
  return `${time.amount} ${time.amount === '1' ? time.unit.slice(0, -1) : time.unit}`;
}
function normalizeUnit(unit?: string): Duration['unit'] {
  if (unit === 'Minutes' || unit === 'Hours' || unit === 'Business Days') return unit;
  return 'Hours';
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
      delay: duration(String(lvl.After_Breach_Value || 15), normalizeUnit(lvl.After_Breach_Unit)),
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

function TimeInputs({ label, value, onChange }: { label: string; value: Duration; onChange: (time: Duration) => void }) {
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
        options={units}
        value={value.unit}
        onChange={e => onChange({ ...value, unit: e.target.value as Duration['unit'] })}
      />
    </div>
  );
}

export function SlaEscalationsScreen() {
  const records = useMasterRecords('slas-escalations', initial, policySchema);
  const { rows: localRows, row: localRow, change: changeLocal } = records;

  const { data: apiPolicies = [] } = useGetSLAPoliciesWithoutPaginationQuery();
  const { data: apiLevels = [] } = useGetSLAEscalationLevelsWithoutPaginationQuery();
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
  const [editingMatrix, setEditingMatrix] = useState(false);
  const [evaluationPreview, setEvaluationPreview] = useState<Record<string, any> | null>(null);
  const priorityColor = { Critical: 'bg-red-100', High: 'bg-rose-100', Medium: 'bg-amber-100', Low: 'bg-sky-100' };

  const mappedApiRows = useMemo(
    () => apiPolicies.map(p => mapApiPolicyToUi(p, apiLevels)),
    [apiPolicies, apiLevels],
  );
  const rows = useMemo(() => {
    if (mappedApiRows.length === 0) return localRows;
    const byId = new Map(mappedApiRows.map(r => [r.id, r]));
    localRows.forEach(r => { if (!byId.has(r.id)) byId.set(r.id, r); });
    return Array.from(byId.values());
  }, [localRows, mappedApiRows]);

  const activeRow = creatingNew ? newDraft : (rows.find(r => r.id === localRow?.id) ?? rows[0]);

  function updateActiveRow(fields: Partial<Policy>) {
    if (creatingNew) {
      setNewDraft(prev => ({ ...prev, ...fields }));
    } else {
      changeLocal(fields);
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
    try {
      await bulkSaveLevels({
        SLAPolicy_Id: activeRow.apiId,
        levels: activeRow.levels.map((lvl, idx) => ({
          Level_No: idx + 1,
          Level_Code: `L${idx + 1}`,
          Escalate_To_Role: lvl.role,
          After_Breach_Value: Number(lvl.delay.amount) || 15,
          After_Breach_Unit: lvl.delay.unit,
          Notify_Channels: ['Email', 'In-App'],
        })),
      }).unwrap();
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
            onEdit={id => {
              setCreatingNew(false);
              setEvaluationPreview(null);
              records.select(id);
            }}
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
                      <TimeInputs label={label} value={activeRow[key]} onChange={time => updateActiveRow({ [key]: time })} />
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
      {activeRow && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.1fr)]">
          <SettingsPanel
            title="Escalation Matrix"
            icon={GitBranch}
            actions={
              <div className="flex flex-wrap gap-1">
                <Button size="sm" variant="ghost" onClick={() => setEditingMatrix(!editingMatrix)}>
                  {editingMatrix ? 'Done' : 'Edit levels'}
                </Button>
                <Button size="sm" variant="outline" disabled={exportingLevels} onClick={() => handleExportApi('levels')}>
                  <Download />
                </Button>
              </div>
            }
          >
            <div className="overflow-x-auto">
              <table className={tableStyle}>
                <thead>
                  <tr>
                    <th>Level</th>
                    <th>Escalate To</th>
                    <th>After Breach</th>
                    {editingMatrix && <th />}
                  </tr>
                </thead>
                <tbody>
                  {activeRow.levels.map((level, i) => (
                    <tr key={i}>
                      <td>L{i + 1}</td>
                      <td>
                        {editingMatrix ? (
                          <Input
                            aria-label={`Level ${i + 1} recipient`}
                            className="min-w-24"
                            value={level.role}
                            onChange={e =>
                              updateActiveRow({
                                levels: activeRow.levels.map((l, n) => (n === i ? { ...l, role: e.target.value } : l)),
                              })
                            }
                          />
                        ) : (
                          level.role
                        )}
                      </td>
                      <td>
                        {editingMatrix ? (
                          <TimeInputs
                            label={`Level ${i + 1} delay`}
                            value={level.delay}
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
                            aria-label={`Remove level ${i + 1}`}
                            onClick={() => updateActiveRow({ levels: activeRow.levels.filter((_, n) => n !== i) })}
                          >
                            <X className="size-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingMatrix(true);
                  updateActiveRow({ levels: [...activeRow.levels, { role: '', delay: duration('1', 'Hours') }] });
                }}
              >
                <Plus />
                Add Level
              </Button>
              {activeRow.apiId && (
                <Button
                  size="sm"
                  className="bg-[#6222cc] text-white hover:bg-[#511bae]"
                  disabled={savingMatrix}
                  onClick={handleBulkSaveMatrix}
                >
                  {savingMatrix ? <Loader2 className="animate-spin" /> : <Save />}
                  Save Matrix (API)
                </Button>
              )}
            </div>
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
                ...activeRow.levels.map((level, i) => ({
                  label: `L${i + 1}`,
                  detail: `${level.role} (+${formatTime(level.delay)})`,
                  icon: User,
                })),
              ]}
            />
            {evaluationPreview && (
              <div className="mt-2 rounded-lg border border-purple-100 bg-purple-50/50 p-2.5 text-[11px] text-slate-700">
                <div className="font-semibold text-[#6222cc]">Evaluated Deadlines Preview</div>
                <pre className="mt-1 overflow-auto whitespace-pre-wrap">{JSON.stringify(evaluationPreview, null, 2)}</pre>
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
          </SettingsPanel>
        </div>
      )}
      <SettingsMasterFooter primaryLabel="Save & Publish" onCancel={records.reset} onSaveDraft={records.draft} onPrimary={records.publish} />
    </div>
  );
}
