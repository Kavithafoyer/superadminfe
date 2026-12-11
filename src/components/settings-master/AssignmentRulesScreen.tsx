'use client';

import { useMemo, useState } from 'react';
import {
  Download,
  Filter,
  GitBranch,
  Layers,
  Loader2,
  Pencil,
  Plus,
  RotateCw,
  Save,
  Settings,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { MasterRecordList, recordSchema, useMasterRecords } from './MasterRecords';
import { ChoiceField, CriteriaField, metricsGrid, RuleFlow, SwitchRow } from './RuleControls';
import { SettingsField, SettingsPanel, SettingsSelect, WorkflowTabs } from './SettingsControls';
import { MasterKpiCard, SettingsMasterFooter, SettingsMasterHeader } from './SettingsMasterShared';
import {
  useCreateAssignmentRuleMutation,
  useDeleteAssignmentRuleMutation,
  useGetAssignmentRulesWithoutPaginationQuery,
  useLazyExportAssignmentRulesQuery,
  useResolveAssignmentRuleMutation,
  useUpdateAssignmentRuleMutation,
  type AssignmentCriterion,
  type AssignmentRuleRecord,
} from '@/service/api/assignmentRulesApi';

const methods = ['Round Robin', 'Load Balance', 'Criteria-based'] as const;
const targets = ['Lead', 'Ticket', 'Task', 'Request', 'Purchase Request'] as const;
const teams: Record<string, string[]> = {
  'IT Procurement Approvers': ['Dept Approver', 'Delegate User'],
  'Education Sales': ['Sales Exec 1', 'Sales Exec 2', 'Sales Exec 3'],
  'Support Team': ['Support Agent 1', 'Support Agent 2'],
  'Project Team': ['Project Lead', 'Project Coordinator'],
  'Retail Sales': ['Retail Exec 1', 'Retail Exec 2'],
  'IT Sales': ['IT Account Manager', 'IT Sales Executive'],
};
const fallbackRoles = ['Department Head', 'Sales Manager', 'Team Lead', 'Project Manager', 'Support Lead'] as const;
const settings = [
  ['Enable Reassignment', 'Allow manual or automatic reassignment based on conditions.'],
  ['Consider User Workload', 'Assign based on current workload.'],
  ['Skip Inactive Users', 'Exclude inactive users from assignment.'],
  ['Notify Assignee', 'Send an email or in-app notification on assignment.'],
] as const;

const assignmentSchema = recordSchema.extend({
  target: z.string().trim().min(1),
  method: z.enum(methods),
  team: z.string().trim().min(1),
  fallback: z.string().trim().min(1),
  criteria: z.array(z.string().trim().min(1)).min(1, 'Add assignment criteria.'),
  description: z.string().max(250),
  options: z.array(z.enum(['Enable Reassignment', 'Consider User Workload', 'Skip Inactive Users', 'Notify Assignee'])),
  ruleCode: z.string().optional(),
  priority: z.number().optional(),
  apiId: z.number().optional(),
});
type Assignment = z.infer<typeof assignmentSchema>;

const initial: Assignment[] = [];
const emptyAssignment: Assignment = {
  id: 'new-draft',
  name: '',
  ruleCode: '',
  active: true,
  target: 'Purchase Request',
  method: 'Round Robin',
  criteria: ['Category = IT Assets'],
  team: 'IT Procurement Approvers',
  fallback: 'Department Head',
  description: '',
  options: settings.map(([label]) => label),
  priority: 1,
};

const methodStyle: Record<string, string> = {
  'Round Robin': 'bg-purple-100',
  'Load Balance': 'bg-sky-100',
  'Criteria-based': 'bg-amber-100',
};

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

function parseCriteriaStrings(items: string[]): AssignmentCriterion[] {
  return items.map((item) => {
    const [fieldPart, ...rest] = item.split('=');
    if (rest.length > 0) {
      return { field: fieldPart.trim(), operator: 'Equals', value: rest.join('=').trim() };
    }
    return { field: 'Criteria', operator: 'Equals', value: item.trim() };
  });
}

function mapApiAssignmentToUi(rec: AssignmentRuleRecord): Assignment {
  const method: Assignment['method'] =
    rec.Assignment_Type === 'Load Balance' || rec.Assignment_Type === 'Criteria-based'
      ? rec.Assignment_Type
      : 'Round Robin';
  const criteria =
    Array.isArray(rec.Criteria) && rec.Criteria.length > 0
      ? rec.Criteria.map((c) => `${c.field} = ${c.value}`)
      : rec.Criteria_Summary
        ? [rec.Criteria_Summary]
        : ['Category = General'];
  const options: Assignment['options'] = [];
  if (rec.Enable_Reassignment) options.push('Enable Reassignment');
  if (rec.Consider_User_Workload) options.push('Consider User Workload');
  if (rec.Skip_Inactive_Users) options.push('Skip Inactive Users');
  if (rec.Notify_Assignee) options.push('Notify Assignee');

  return {
    id: String(rec.id),
    apiId: rec.id,
    name: rec.Rule_Name,
    ruleCode: rec.Rule_Code,
    active: rec.Status === 'Active',
    target: rec.Applies_To || 'Purchase Request',
    method,
    team: rec.Assign_To_Team || 'IT Procurement Approvers',
    fallback: rec.Fallback_Assignee_Role || 'Department Head',
    criteria,
    description: rec.Description || '',
    options,
    priority: rec.Priority || 1,
  };
}

export function AssignmentRulesScreen() {
  const records = useMasterRecords('assignment-rules', initial, assignmentSchema);
  const { row: localRow, rows: localRows, change: changeLocal } = records;

  const { data: apiRules = [] } = useGetAssignmentRulesWithoutPaginationQuery();
  const [createRule, { isLoading: creatingRule }] = useCreateAssignmentRuleMutation();
  const [updateRule, { isLoading: updatingRule }] = useUpdateAssignmentRuleMutation();
  const [deleteRule] = useDeleteAssignmentRuleMutation();
  const [resolveRule, { isLoading: resolving }] = useResolveAssignmentRuleMutation();
  const [triggerExport, { isFetching: exporting }] = useLazyExportAssignmentRulesQuery();

  const [creatingNew, setCreatingNew] = useState(false);
  const [newDraft, setNewDraft] = useState<Assignment>(emptyAssignment);
  const [resolvePreview, setResolvePreview] = useState<Record<string, any> | null>(null);

  const mappedApiRows = useMemo(() => apiRules.map(mapApiAssignmentToUi), [apiRules]);
  const rows = useMemo(() => {
    if (mappedApiRows.length === 0) return localRows;
    const byId = new Map(mappedApiRows.map((r) => [r.id, r]));
    localRows.forEach((r) => {
      if (!byId.has(r.id)) byId.set(r.id, r);
    });
    return Array.from(byId.values());
  }, [localRows, mappedApiRows]);

  const row = creatingNew ? newDraft : (rows.find((r) => r.id === localRow?.id) ?? rows[0]);

  function change(fields: Partial<Assignment>) {
    if (creatingNew) {
      setNewDraft((prev) => ({ ...prev, ...fields }));
    } else {
      changeLocal(fields);
    }
  }

  function buildPayload(item: Assignment) {
    const parsedCriteria = parseCriteriaStrings(item.criteria);
    return {
      Organization_Id: getOrganizationId(),
      Rule_Name: item.name.trim(),
      Rule_Code:
        item.ruleCode?.trim() ||
        `ASR_${item.name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 14) || 'RULE'}`,
      Applies_To: item.target,
      Assignment_Type: item.method,
      Criteria: parsedCriteria,
      Criteria_Summary: item.criteria.join(' · '),
      Assign_To_Team: item.team,
      Assignee_Users: [1],
      Fallback_Assignee_Role: item.fallback,
      Fallback_User: 1,
      Priority: item.priority ?? 1,
      Enable_Reassignment: item.options.includes('Enable Reassignment'),
      Consider_User_Workload: item.options.includes('Consider User Workload'),
      Skip_Inactive_Users: item.options.includes('Skip Inactive Users'),
      Notify_Assignee: item.options.includes('Notify Assignee'),
      Status: item.active ? 'Active' : 'Inactive',
      Description: item.description,
    };
  }

  async function handleCreateRule() {
    if (!newDraft.name.trim()) {
      toast.error('Enter a Rule Name before creating.');
      return;
    }
    const parsed = assignmentSchema.safeParse({ ...newDraft, id: 'pending' });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    try {
      const created = await createRule(buildPayload(newDraft)).unwrap();
      const createdRow: Assignment = {
        ...newDraft,
        id: created?.id ? String(created.id) : crypto.randomUUID(),
        apiId: created?.id,
        name: created?.Rule_Name || newDraft.name.trim(),
      };
      records.merge([createdRow]);
      records.select(createdRow.id);
      setCreatingNew(false);
      toast.success('Assignment rule created.');
    } catch {
      toast.error('Failed to create assignment rule.');
    }
  }

  async function handleUpdateRule() {
    if (!row?.apiId) return;
    try {
      await updateRule({ id: row.apiId, ...buildPayload(row) }).unwrap();
      toast.success('Assignment rule updated.');
    } catch {
      toast.error('Failed to update assignment rule.');
    }
  }

  async function handleRemoveRule(id: string) {
    const target = rows.find((r) => r.id === id);
    records.remove(id);
    if (target?.apiId) {
      try {
        await deleteRule(target.apiId).unwrap();
        toast.success('Assignment rule deleted.');
      } catch {
        toast.error('Failed to delete assignment rule.');
      }
    }
  }

  async function handleResolvePreview() {
    if (!row) return;
    const contextData: Record<string, any> = {};
    parseCriteriaStrings(row.criteria).forEach((c) => {
      contextData[c.field] = c.value;
    });
    try {
      const res = await resolveRule({
        Organization_Id: getOrganizationId(),
        Applies_To: row.target,
        Context_Data: contextData,
      }).unwrap();
      setResolvePreview(res);
      toast.success('Resolved next assignee preview.');
    } catch {
      toast.error('Failed to resolve assignment rule.');
    }
  }

  async function handleExportApi() {
    try {
      const data = await triggerExport().unwrap();
      downloadJson(data, 'assignment-rules-export.json');
      toast.success('Exported assignment rules.');
    } catch {
      toast.error('Failed to export assignment rules.');
    }
  }

  const teamOptions = Array.from(new Set([...Object.keys(teams), ...(row ? [row.team] : [])]));
  const targetOptions = Array.from(new Set([...targets, ...(row ? [row.target] : [])]));
  const fallbackOptions = Array.from(new Set([...fallbackRoles, ...(row ? [row.fallback] : [])]));

  return (
    <div className="space-y-5 pb-8">
      <SettingsMasterHeader
        title="Assignment Rules"
        breadcrumbs={['Assignment Rules']}
        icon={Users}
        subtitle="Define automatic assignment rules to route leads, tasks, tickets and requests to the right users or teams based on criteria."
      />
      <WorkflowTabs active="assignment-rules" />
      <div className={metricsGrid}>
        <MasterKpiCard icon={Users} value={rows.length} label="Assignment Rules" tone="purple" />
        <MasterKpiCard icon={Layers} value={rows.filter((r) => r.active).length} label="Active Rules" tone="green" />
        <MasterKpiCard icon={GitBranch} value={rows.filter((r) => r.method === 'Round Robin').length} label="Round Robin" tone="amber" />
        <MasterKpiCard icon={Target} value={rows.filter((r) => r.method === 'Load Balance').length} label="Load Balance" tone="sky" />
        <MasterKpiCard icon={Filter} value={rows.filter((r) => r.method === 'Criteria-based').length} label="Criteria-based" tone="rose" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-2">
          <MasterRecordList
            title={`Assignment Rules List (${rows.length})`}
            noun="Rule"
            filename="assignment-rules"
            rows={rows}
            schema={assignmentSchema}
            columns={[
              { label: 'Rule Name', cell: (r) => r.name },
              { label: 'Applies To', cell: (r) => r.target },
              {
                label: 'Assignment Type',
                cell: (r) => (
                  <span className={`whitespace-nowrap rounded-md px-2 py-1 text-slate-900 ${methodStyle[r.method] ?? 'bg-slate-100'}`}>
                    {r.method}
                  </span>
                ),
              },
              { label: 'Assign To', cell: (r) => r.team },
              { label: 'Criteria Summary', cell: (r) => r.criteria.join(' · ') },
            ]}
            filters={[{ label: 'Applies To', get: (r) => r.target }]}
            searchText={(r) => [r.name, r.target, r.team, r.method].join(' ')}
            placeholder="Search by rule name or applies to…"
            onEdit={(id) => {
              setCreatingNew(false);
              setResolvePreview(null);
              records.select(id);
            }}
            onRemove={handleRemoveRule}
            onImport={records.merge}
            onAdd={() => {
              setNewDraft(emptyAssignment);
              setCreatingNew(true);
              setResolvePreview(null);
            }}
          />
          <div className="flex justify-end">
            <Button size="sm" variant="outline" disabled={exporting} onClick={handleExportApi}>
              <Download /> Export Rules (API)
            </Button>
          </div>
        </div>
        <div className="xl:col-span-4">
          <SettingsPanel
            title={creatingNew ? 'Create New Assignment Rule' : 'Create / Edit Assignment Rule'}
            icon={Pencil}
            actions={
              creatingNew ? (
                <Button size="sm" variant="ghost" onClick={() => setCreatingNew(false)}>
                  Cancel New
                </Button>
              ) : undefined
            }
          >
            {row ? (
              <>
                <SettingsField label="Rule Name" required>
                  <Input
                    placeholder="Procurement Approval Routing"
                    value={row.name}
                    onChange={(e) => change({ name: e.target.value })}
                  />
                </SettingsField>
                <SettingsField label="Rule Code">
                  <Input
                    placeholder="ASR_PROC_IT"
                    value={row.ruleCode ?? ''}
                    onChange={(e) => change({ ruleCode: e.target.value })}
                  />
                </SettingsField>
                <SettingsField label="Applies To" required>
                  <SettingsSelect
                    options={targetOptions}
                    value={row.target}
                    onChange={(e) => change({ target: e.target.value })}
                  />
                </SettingsField>
                <ChoiceField label="Assignment Type" options={methods} value={row.method} onChange={(method) => change({ method })} />
                <CriteriaField key={row.id} label="Assignment Criteria" values={row.criteria} onChange={(criteria) => change({ criteria })} />
                <SettingsField label="Assign To" required>
                  <SettingsSelect
                    options={teamOptions}
                    value={row.team}
                    onChange={(e) => change({ team: e.target.value })}
                  />
                </SettingsField>
                <SettingsField label="Fallback Assignee">
                  <SettingsSelect
                    options={fallbackOptions}
                    value={row.fallback}
                    onChange={(e) => change({ fallback: e.target.value })}
                  />
                </SettingsField>
                <SwitchRow label="Status" checked={row.active} onChange={(active) => change({ active })}>
                  {row.active ? 'Active' : 'Inactive'}
                </SwitchRow>
                <SettingsField label="Description">
                  <Textarea value={row.description} maxLength={250} onChange={(e) => change({ description: e.target.value })} />
                </SettingsField>
                <div className="text-right text-muted-foreground">{row.description.length} / 250</div>
                {creatingNew ? (
                  <Button
                    size="sm"
                    className="w-full bg-[#6222cc] text-white hover:bg-[#511bae]"
                    disabled={creatingRule}
                    onClick={handleCreateRule}
                  >
                    {creatingRule ? <Loader2 className="animate-spin" /> : <Plus />}
                    Create Assignment Rule
                  </Button>
                ) : (
                  row.apiId && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      disabled={updatingRule}
                      onClick={handleUpdateRule}
                    >
                      {updatingRule ? <Loader2 className="animate-spin" /> : <Save />}
                      Update Rule (API)
                    </Button>
                  )
                )}
              </>
            ) : (
              <p>Click Add Rule to configure an assignment rule.</p>
            )}
          </SettingsPanel>
        </div>
      </div>
      {row && (
        <div className="grid gap-4 xl:grid-cols-2">
          <SettingsPanel
            title={`Assignment Flow — Example (${row.method})`}
            icon={GitBranch}
            actions={
              <Button size="sm" variant="outline" disabled={resolving} onClick={handleResolvePreview}>
                {resolving ? <Loader2 className="animate-spin" /> : <Sparkles />}
                Preview Resolve
              </Button>
            }
          >
            <RuleFlow
              steps={[
                { label: `New ${row.target}`, detail: 'Criteria match', icon: Users },
                { label: 'Team', detail: row.team, icon: Users },
                {
                  label: row.method,
                  detail: {
                    'Round Robin': 'Distribute equally',
                    'Load Balance': 'Lowest workload',
                    'Criteria-based': 'Match criteria',
                  }[row.method],
                  icon: RotateCw,
                },
              ]}
              outcomes={(teams[row.team] ?? [row.fallback]).map((label) => ({ label }))}
            />
            {resolvePreview && (
              <div className="mt-2 rounded-lg border border-purple-100 bg-purple-50/50 p-2.5 text-[11px] text-slate-700">
                <div className="font-semibold text-[#6222cc]">Resolved Assignee Preview</div>
                <pre className="mt-1 overflow-auto whitespace-pre-wrap">{JSON.stringify(resolvePreview, null, 2)}</pre>
              </div>
            )}
          </SettingsPanel>
          <SettingsPanel title="Rule Options" icon={Settings}>
            {settings.map(([label, description]) => (
              <div key={label} className="grid items-center gap-2 sm:grid-cols-2">
                <SwitchRow
                  label={label}
                  checked={row.options.includes(label)}
                  onChange={(on) =>
                    change({ options: on ? [...row.options, label] : row.options.filter((option) => option !== label) })
                  }
                />
                <span className="text-muted-foreground">{description}</span>
              </div>
            ))}
          </SettingsPanel>
        </div>
      )}
      <SettingsMasterFooter primaryLabel="Save & Publish" onCancel={records.reset} onSaveDraft={records.draft} onPrimary={records.publish} />
    </div>
  );
}
