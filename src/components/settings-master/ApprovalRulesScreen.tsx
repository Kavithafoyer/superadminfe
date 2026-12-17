'use client';

import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  Download,
  FilePlus2,
  GitBranch,
  Hourglass,
  Info,
  Layers,
  Loader2,
  PauseCircle,
  Play,
  Plus,
  Save,
  TriangleAlert,
  User,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { SettingsField, SettingsPanel, SettingsSelect, WorkflowTabs } from './SettingsControls';
import { MasterKpiCard, SettingsMasterFooter, SettingsMasterHeader } from './SettingsMasterShared';
import { MasterRecordList, recordSchema, useMasterRecords } from './MasterRecords';
import { ChoiceField, CriteriaField, editorGrid, metricsGrid, RuleFlow, SwitchRow } from './RuleControls';
import {
  useActivateApprovalRuleMutation,
  useBulkSaveApprovalLevelsMutation,
  useCreateApprovalRuleMutation,
  useDeactivateApprovalRuleMutation,
  useGetApprovalLevelsWithoutPaginationQuery,
  useGetApprovalRulesWithoutPaginationQuery,
  useLazyExportApprovalLevelsQuery,
  useLazyExportApprovalRulesQuery,
  type ApprovalConditionInput,
  type ApprovalLevelRecord,
  type ApprovalRuleRecord,
} from '@/service/api/approvalRulesApi';

const transactions: Record<string, string[]> = {
  Procurement: ['Purchase Request', 'Purchase Order'],
  HR: ['Leave Request', 'Expense Claim'],
  Sales: ['Discount Request', 'Quotation'],
  Vendor: ['Vendor Registration'],
  Projects: ['Budget Request', 'Change Request'],
};
const approvalTypes = ['Sequential', 'Parallel (Any)', 'Parallel (All)'] as const;
const optionLabels = [
  'Allow Delegation',
  'Auto Escalation (if SLA breach)',
  'Notify on Approval/Rejection',
  'Capture Remarks (Mandatory)',
] as const;
const text = z.string().trim().min(1, 'Complete the required fields.');
const approvalSchema = recordSchema.extend({
  module: z.string().trim().min(1),
  transaction: text,
  type: z.enum(approvalTypes),
  conditions: z.array(text).min(1, 'Add a condition.'),
  levels: z.array(z.object({ role: text, threshold: z.string() })).min(1, 'Add an approval level.'),
  options: z.array(z.enum(optionLabels)),
  activation: z.enum(['Ready', 'Pending activation', 'Exception']),
  ruleCode: z.string().optional(),
  description: z.string().optional(),
  effectiveFrom: z.string().optional(),
  effectiveTo: z.string().optional(),
  apiId: z.number().optional(),
});
type ApprovalRule = z.infer<typeof approvalSchema>;

const initialRules: ApprovalRule[] = [];
const emptyApprovalRule: ApprovalRule = {
  id: 'new-draft',
  name: '',
  ruleCode: '',
  module: 'Procurement',
  transaction: 'Purchase Request',
  description: '',
  type: 'Sequential',
  active: false,
  conditions: ['Amount > 100000', 'Category = IT Assets'],
  options: [...optionLabels],
  activation: 'Pending activation',
  levels: [{ role: 'Department Manager', threshold: '24 Hours' }],
  effectiveFrom: '2026-01-01',
  effectiveTo: '2027-12-31',
};

const statusOf = (rule: ApprovalRule) =>
  rule.activation === 'Ready' ? (rule.active ? 'Active' : 'Inactive') : rule.activation;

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

function parseConditionStrings(items: string[]): ApprovalConditionInput[] {
  return items.map((raw) => {
    const trimmed = raw.trim();
    if (trimmed.includes('>')) {
      const [field, val] = trimmed.split('>');
      const num = Number(val?.replace(/[^0-9.]/g, ''));
      return {
        field: field.trim(),
        operator: 'Greater Than',
        value: Number.isFinite(num) && num > 0 ? num : (val?.trim() ?? ''),
        logical_operator: 'AND',
      };
    }
    if (trimmed.includes('<')) {
      const [field, val] = trimmed.split('<');
      const num = Number(val?.replace(/[^0-9.]/g, ''));
      return {
        field: field.trim(),
        operator: 'Less Than',
        value: Number.isFinite(num) && num > 0 ? num : (val?.trim() ?? ''),
        logical_operator: 'AND',
      };
    }
    const [field, ...rest] = trimmed.split('=');
    return {
      field: field.trim(),
      operator: 'Equals',
      value: rest.length > 0 ? rest.join('=').trim() : trimmed,
      logical_operator: 'AND',
    };
  });
}

function mapApiApprovalToUi(rec: ApprovalRuleRecord, levels: ApprovalLevelRecord[]): ApprovalRule {
  const matchedLevels = levels
    .filter((l) => l.ApprovalRule_Id === rec.id)
    .sort((a, b) => a.Level_No - b.Level_No)
    .map((l) => ({
      role: l.Approver_Role || l.Level_Name || `Level ${l.Level_No}`,
      threshold: l.Approval_Timeout ? `${l.Approval_Timeout} ${l.Timeout_Unit || 'Hours'}` : '',
    }));

  const type: ApprovalRule['type'] =
    rec.Approval_Type === 'Parallel (Any)' || rec.Approval_Type === 'Parallel (All)'
      ? rec.Approval_Type
      : 'Sequential';

  const conditions =
    Array.isArray(rec.Conditions) && rec.Conditions.length > 0
      ? rec.Conditions.map((c) => `${c.field} ${c.operator === 'Greater Than' ? '>' : c.operator === 'Less Than' ? '<' : '='} ${c.value}`)
      : ['Amount > 0'];

  const isDraft = rec.Status === 'Draft';
  return {
    id: String(rec.id),
    apiId: rec.id,
    name: rec.Rule_Name,
    ruleCode: rec.Rule_Code,
    module: rec.Applicable_Module || 'Procurement',
    transaction: rec.Transaction_Type || 'Purchase Request',
    description: rec.Description || '',
    type,
    active: rec.Status === 'Active',
    activation: isDraft ? 'Pending activation' : 'Ready',
    conditions,
    levels: matchedLevels.length > 0 ? matchedLevels : [{ role: 'Department Manager', threshold: '24 Hours' }],
    options: [...optionLabels],
    effectiveFrom: rec.Effective_From || '',
    effectiveTo: rec.Effective_To || '',
  };
}

export function ApprovalRulesScreen() {
  const records = useMasterRecords('approval-rules', initialRules, approvalSchema);
  const { rows: localRows, row: localRow, change: changeLocal } = records;

  const { data: apiRules = [] } = useGetApprovalRulesWithoutPaginationQuery();
  const { data: apiLevels = [] } = useGetApprovalLevelsWithoutPaginationQuery();
  const [createRule, { isLoading: creatingRule }] = useCreateApprovalRuleMutation();
  const [bulkSaveLevels, { isLoading: savingLevels }] = useBulkSaveApprovalLevelsMutation();
  const [activateRule, { isLoading: activating }] = useActivateApprovalRuleMutation();
  const [deactivateRule, { isLoading: deactivating }] = useDeactivateApprovalRuleMutation();
  const [triggerExportRules, { isFetching: exportingRules }] = useLazyExportApprovalRulesQuery();
  const [triggerExportLevels, { isFetching: exportingLevels }] = useLazyExportApprovalLevelsQuery();

  const [creatingNew, setCreatingNew] = useState(false);
  const [newDraft, setNewDraft] = useState<ApprovalRule>(emptyApprovalRule);
  const [editingLevels, setEditingLevels] = useState(false);

  const mappedApiRows = useMemo(
    () => apiRules.map((r) => mapApiApprovalToUi(r, apiLevels)),
    [apiRules, apiLevels],
  );

  const rows = useMemo(() => {
    if (mappedApiRows.length === 0) return localRows;
    const byId = new Map(mappedApiRows.map((r) => [r.id, r]));
    localRows.forEach((r) => {
      if (!byId.has(r.id)) byId.set(r.id, r);
    });
    return Array.from(byId.values());
  }, [localRows, mappedApiRows]);

  const row = creatingNew ? newDraft : (rows.find((r) => r.id === localRow?.id) ?? rows[0]);

  function change(fields: Partial<ApprovalRule>) {
    if (creatingNew) {
      setNewDraft((prev) => ({ ...prev, ...fields }));
    } else {
      changeLocal(fields);
    }
  }

  async function handleCreateDraftRule() {
    if (!newDraft.name.trim()) {
      toast.error('Enter a Rule Name before creating.');
      return;
    }
    const parsed = approvalSchema.safeParse({ ...newDraft, id: 'pending' });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    try {
      const created = await createRule({
        Organization_Id: getOrganizationId(),
        Rule_Name: newDraft.name.trim(),
        Rule_Code:
          newDraft.ruleCode?.trim() ||
          `APR_${newDraft.name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 14) || 'RULE'}`,
        Applicable_Module: newDraft.module,
        Transaction_Type: newDraft.transaction,
        Description: newDraft.description || '',
        Approval_Type: newDraft.type,
        Conditions: parseConditionStrings(newDraft.conditions),
        Priority: 1,
        Effective_From: newDraft.effectiveFrom || undefined,
        Effective_To: newDraft.effectiveTo || undefined,
        Status: 'Draft',
      }).unwrap();
      const createdRow: ApprovalRule = {
        ...newDraft,
        id: created?.id ? String(created.id) : crypto.randomUUID(),
        apiId: created?.id,
        name: created?.Rule_Name || newDraft.name.trim(),
        activation: 'Pending activation',
        active: false,
      };
      records.merge([createdRow]);
      records.select(createdRow.id);
      setCreatingNew(false);
      toast.success('Draft approval rule created.');
    } catch {
      toast.error('Failed to create approval rule.');
    }
  }

  async function handleBulkSaveLevels() {
    if (!row?.apiId) {
      toast.error('Create or select an API approval rule first to save levels.');
      return;
    }
    try {
      await bulkSaveLevels({
        ApprovalRule_Id: row.apiId,
        levels: row.levels.map((lvl, idx) => {
          const timeoutMatch = lvl.threshold.match(/(\d+)/);
          return {
            Level_Name: `Level ${idx + 1} - ${lvl.role}`,
            Level_No: idx + 1,
            Approver_Type: 'Role Based',
            Approver_Role: lvl.role,
            Can_Delegate: row.options.includes('Allow Delegation'),
            Can_Reject: true,
            Can_Request_Changes: true,
            Approval_Timeout: timeoutMatch ? Number(timeoutMatch[1]) : 24,
            Timeout_Unit: 'Hours',
          };
        }),
      }).unwrap();
      toast.success('Approval levels saved via API.');
    } catch {
      toast.error('Failed to save approval levels.');
    }
  }

  async function handleActivateRule() {
    if (!row?.apiId) return;
    try {
      await activateRule({ id: row.apiId }).unwrap();
      changeLocal({ active: true, activation: 'Ready' });
      toast.success('Approval rule activated & published.');
    } catch {
      toast.error('Failed to activate approval rule.');
    }
  }

  async function handleDeactivateRule() {
    if (!row?.apiId) return;
    try {
      await deactivateRule({ id: row.apiId }).unwrap();
      changeLocal({ active: false, activation: 'Ready' });
      toast.success('Approval rule deactivated.');
    } catch {
      toast.error('Failed to deactivate approval rule.');
    }
  }

  async function handleExportApi(kind: 'rules' | 'levels') {
    try {
      const data =
        kind === 'rules'
          ? await triggerExportRules().unwrap()
          : await triggerExportLevels().unwrap();
      downloadJson(data, kind === 'rules' ? 'approval-rules-export.json' : 'approval-levels-export.json');
      toast.success(`Exported approval ${kind}.`);
    } catch {
      toast.error(`Failed to export approval ${kind}.`);
    }
  }

  const moduleTransactions = row ? (transactions[row.module] ?? [row.transaction]) : [];

  return (
    <div className="space-y-5 pb-8">
      <SettingsMasterHeader
        title="Approval Rules"
        breadcrumbs={['Approval Rules']}
        icon={BadgeCheck}
        subtitle="Define multi-level approval rules, conditions, thresholds and routed workflows for key business processes."
      />
      <WorkflowTabs active="approval-rules" />
      <div className={metricsGrid}>
        <MasterKpiCard icon={Layers} value={rows.length} label="Total Approval Rules" tone="purple" />
        <MasterKpiCard icon={CheckCircle2} value={rows.filter((r) => statusOf(r) === 'Active').length} label="Active Rules" tone="green" />
        <MasterKpiCard icon={Hourglass} value={rows.filter((r) => r.activation === 'Pending activation').length} label="Pending Activation" tone="amber" />
        <MasterKpiCard icon={PauseCircle} value={rows.filter((r) => statusOf(r) === 'Inactive').length} label="Inactive Rules" tone="sky" />
        <MasterKpiCard icon={TriangleAlert} value={rows.filter((r) => r.activation === 'Exception').length} label="Rules with Exceptions" tone="rose" />
      </div>
      <div className={editorGrid}>
        <SettingsPanel
          title={creatingNew ? 'Create New Approval Rule' : 'Create / Edit Approval Rule'}
          icon={GitBranch}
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
                  placeholder="Purchase Approval - IT"
                  value={row.name}
                  onChange={(e) => change({ name: e.target.value })}
                />
              </SettingsField>
              <SettingsField label="Rule Code">
                <Input
                  placeholder="PUR_IT_1L"
                  value={row.ruleCode ?? ''}
                  onChange={(e) => change({ ruleCode: e.target.value })}
                />
              </SettingsField>
              <SettingsField label="Applicable Module" required>
                <SettingsSelect
                  options={Array.from(new Set([...Object.keys(transactions), row.module]))}
                  value={row.module}
                  onChange={(e) => {
                    const mod = e.target.value;
                    change({ module: mod, transaction: (transactions[mod] ?? ['Purchase Request'])[0] });
                  }}
                />
              </SettingsField>
              <SettingsField label="Transaction Type" required>
                <SettingsSelect
                  options={Array.from(new Set([...moduleTransactions, row.transaction]))}
                  value={row.transaction}
                  onChange={(e) => change({ transaction: e.target.value })}
                />
              </SettingsField>
              <ChoiceField label="Approval Type" value={row.type} options={approvalTypes} onChange={(type) => change({ type })} />
              <CriteriaField key={row.id} label="Condition / Criteria" values={row.conditions} onChange={(conditions) => change({ conditions })} />
              <SettingsField label="Description">
                <Textarea
                  value={row.description ?? ''}
                  onChange={(e) => change({ description: e.target.value })}
                />
              </SettingsField>
              <SwitchRow
                label="Status"
                checked={statusOf(row) === 'Active'}
                onChange={(active) => change({ active, activation: 'Ready' })}
              >
                {statusOf(row)}
              </SwitchRow>
              {creatingNew ? (
                <Button
                  size="sm"
                  className="w-full bg-[#6222cc] text-white hover:bg-[#511bae]"
                  disabled={creatingRule}
                  onClick={handleCreateDraftRule}
                >
                  {creatingRule ? <Loader2 className="animate-spin" /> : <Plus />}
                  Create Draft Rule (API)
                </Button>
              ) : (
                row.apiId && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1 bg-[#6222cc] text-white hover:bg-[#511bae]"
                      disabled={activating}
                      onClick={handleActivateRule}
                    >
                      {activating ? <Loader2 className="animate-spin" /> : <Play />}
                      Activate / Publish
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      disabled={deactivating}
                      onClick={handleDeactivateRule}
                    >
                      {deactivating ? <Loader2 className="animate-spin" /> : <PauseCircle />}
                      Deactivate
                    </Button>
                  </div>
                )
              )}
            </>
          ) : (
            <p>Click Add Rule to define an approval workflow.</p>
          )}
        </SettingsPanel>
        <div className="space-y-2">
          <MasterRecordList
            title={`Approval Rules List (${rows.length})`}
            noun="Rule"
            filename="approval-rules"
            rows={rows}
            schema={approvalSchema}
            columns={[
              { label: 'Rule Name', cell: (r) => r.name },
              { label: 'Module', cell: (r) => r.module },
              { label: 'Transaction Type', cell: (r) => r.transaction },
              { label: 'Approval Type', cell: (r) => r.type },
            ]}
            filters={[{ label: 'Module', get: (r) => r.module }]}
            status={statusOf}
            searchText={(r) => [r.name, r.module, r.transaction, r.type].join(' ')}
            placeholder="Search by rule name, module or type…"
            onEdit={(id) => {
              setCreatingNew(false);
              records.select(id);
            }}
            onRemove={records.remove}
            onImport={records.merge}
            onAdd={() => {
              setNewDraft(emptyApprovalRule);
              setCreatingNew(true);
            }}
          />
          <div className="flex justify-end">
            <Button size="sm" variant="outline" disabled={exportingRules} onClick={() => handleExportApi('rules')}>
              <Download /> Export Rules (API)
            </Button>
          </div>
        </div>
      </div>
      {row && (
        <div className="grid gap-4 xl:grid-cols-2">
          <SettingsPanel
            title="Approval Flow Builder"
            icon={GitBranch}
            actions={
              <div className="flex flex-wrap gap-1.5">
                <Button variant="outline" size="sm" onClick={() => setEditingLevels(!editingLevels)}>
                  {editingLevels ? 'Done' : 'Edit levels'}
                </Button>
                {row.apiId && (
                  <Button
                    size="sm"
                    className="bg-[#6222cc] text-white hover:bg-[#511bae]"
                    disabled={savingLevels}
                    onClick={handleBulkSaveLevels}
                  >
                    {savingLevels ? <Loader2 className="animate-spin" /> : <Save />}
                    Save Levels (API)
                  </Button>
                )}
                <Button variant="outline" size="sm" disabled={exportingLevels} onClick={() => handleExportApi('levels')}>
                  <Download />
                </Button>
              </div>
            }
          >
            <p className="text-muted-foreground">Define the approval levels, approvers and action rules.</p>
            {editingLevels && (
              <div className="space-y-2">
                {row.levels.map((level, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span>L{i + 1}</span>
                    <Input
                      aria-label={`Level ${i + 1} approver`}
                      value={level.role}
                      onChange={(e) =>
                        change({
                          levels: row.levels.map((l, n) => (n === i ? { ...l, role: e.target.value } : l)),
                        })
                      }
                    />
                    <Input
                      aria-label={`Level ${i + 1} threshold`}
                      placeholder="Timeout / Threshold"
                      value={level.threshold}
                      onChange={(e) =>
                        change({
                          levels: row.levels.map((l, n) => (n === i ? { ...l, threshold: e.target.value } : l)),
                        })
                      }
                    />
                    <button
                      aria-label={`Remove level ${i + 1}`}
                      onClick={() => change({ levels: row.levels.filter((_, n) => n !== i) })}
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ))}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => change({ levels: [...row.levels, { role: '', threshold: '24 Hours' }] })}
                >
                  <Plus />
                  Add level
                </Button>
              </div>
            )}
            {row.type === 'Sequential' ? (
              <RuleFlow
                steps={[
                  { label: row.transaction, detail: 'Initiator', icon: FilePlus2 },
                  ...row.levels.map((l, i) => ({
                    label: `Level ${i + 1}`,
                    detail: [l.role, l.threshold].filter(Boolean).join(' · '),
                    icon: User,
                  })),
                ]}
                outcomes={[
                  { label: 'Approved', detail: 'Proceed', color: 'bg-emerald-100' },
                  { label: 'Rejected', detail: 'Return to initiator', color: 'bg-rose-100' },
                ]}
              />
            ) : (
              <RuleFlow
                steps={[
                  { label: row.transaction, detail: 'Initiator', icon: FilePlus2 },
                  {
                    label: row.type,
                    detail: row.type === 'Parallel (All)' ? 'All approvals required' : 'One approval required',
                    icon: GitBranch,
                  },
                ]}
                outcomes={row.levels.map((l, i) => ({ label: `Approver ${i + 1}`, detail: l.role }))}
              />
            )}
          </SettingsPanel>
          <SettingsPanel title={`Rule Details — ${row.name || 'New rule'}`} icon={Info}>
            <div className="grid gap-4 sm:grid-cols-2">
              <dl className="space-y-2">
                {[
                  ['Module', row.module],
                  ['Transaction Type', row.transaction],
                  ['Approval Type', row.type],
                  ['Applies To', row.conditions.filter((c) => !/[<>]/.test(c)).join(', ') || row.module],
                  ['Threshold', row.conditions.filter((c) => /[<>]/.test(c)).join(', ') || '—'],
                ].map(([label, value]) => (
                  <div className="flex justify-between gap-2" key={label}>
                    <dt>{label}</dt>
                    <dd className="font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="space-y-2 sm:border-l sm:pl-4">
                <h3 className="font-semibold">Options</h3>
                {optionLabels.map((label) => (
                  <SwitchRow
                    key={label}
                    label={label}
                    checked={row.options.includes(label)}
                    onChange={(on) =>
                      change({ options: on ? [...row.options, label] : row.options.filter((v) => v !== label) })
                    }
                  />
                ))}
              </div>
            </div>
          </SettingsPanel>
        </div>
      )}
      <SettingsMasterFooter primaryLabel="Save & Publish" onCancel={records.reset} onSaveDraft={records.draft} onPrimary={records.publish} />
    </div>
  );
}
