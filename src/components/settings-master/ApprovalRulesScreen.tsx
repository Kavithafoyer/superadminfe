'use client';

import { useState } from 'react';
import { BadgeCheck, CheckCircle2, FilePlus2, GitBranch, Hourglass, Info, Layers, PauseCircle, Plus, TriangleAlert, User, X } from 'lucide-react';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SettingsField, SettingsPanel, SettingsSelect, WorkflowTabs } from './SettingsControls';
import { MasterKpiCard, SettingsMasterFooter, SettingsMasterHeader } from './SettingsMasterShared';
import { MasterRecordList, recordSchema, useMasterRecords } from './MasterRecords';
import { ChoiceField, CriteriaField, editorGrid, metricsGrid, RuleFlow, SwitchRow } from './RuleControls';

const transactions = {
  Procurement: ['Purchase Request', 'Purchase Order'], HR: ['Leave Request', 'Expense Claim'],
  Sales: ['Discount Request', 'Quotation'], Vendor: ['Vendor Registration'], Projects: ['Budget Request', 'Change Request'],
};
type Module = keyof typeof transactions;
const approvalTypes = ['Sequential', 'Parallel (Any)', 'Parallel (All)'] as const;
const optionLabels = ['Allow Delegation', 'Auto Escalation (if SLA breach)', 'Notify on Approval/Rejection', 'Capture Remarks (Mandatory)'] as const;
const text = z.string().trim().min(1, 'Complete the required fields.');
const approvalSchema = recordSchema.extend({
  module: z.enum(['Procurement', 'HR', 'Sales', 'Vendor', 'Projects']),
  transaction: text, type: z.enum(approvalTypes), conditions: z.array(text).min(1, 'Add a condition.'),
  levels: z.array(z.object({ role: text, threshold: z.string() })).min(1, 'Add an approval level.'),
  options: z.array(z.enum(optionLabels)), activation: z.enum(['Ready', 'Pending activation', 'Exception']),
}).refine(rule => transactions[rule.module].some(name => name === rule.transaction), 'Choose a transaction for this module.');
type ApprovalRule = z.infer<typeof approvalSchema>;

function example(id: string, name: string, module: Module, conditions: string[], roles: string[]): ApprovalRule {
  return {
    id, name, module, transaction: transactions[module][0], type: 'Sequential', active: true, conditions,
    options: [...optionLabels], activation: 'Ready', levels: roles.map(role => ({ role, threshold: '' })),
  };
}
const purchase = example('purchase-it', 'Purchase Approval – IT', 'Procurement', ['Amount > ₹1,00,000', 'Category = IT Assets'], ['Manager', 'IT Head', 'Finance Head']);
purchase.levels = [{ role: 'Manager', threshold: '≤ ₹1,00,000' }, { role: 'IT Head', threshold: '> ₹1,00,000' }, { role: 'Finance Head', threshold: '> ₹5,00,000' }];
const initialRules: ApprovalRule[] = [
  purchase, example('leave', 'Leave Approval', 'HR', ['Days > 2'], ['Reporting Manager']),
  { ...example('discount', 'Discount Approval', 'Sales', ['Discount > 10%'], ['Sales Head', 'Finance Head']), type: 'Parallel (Any)' },
  example('vendor', 'Vendor Onboarding', 'Vendor', ['Vendor = New'], ['Procurement Lead', 'Finance Head']),
  { ...example('budget', 'Project Budget Approval', 'Projects', ['Amount > ₹5,00,000'], ['Project Director']), active: false },
  { ...example('equipment', 'Equipment Purchase', 'Procurement', ['Category = Equipment'], ['Operations Head']), activation: 'Pending activation' },
  { ...example('change', 'Project Change Approval', 'Projects', ['Scope = Changed'], ['Project Manager']), transaction: 'Change Request', activation: 'Exception' },
];
const statusOf = (rule: ApprovalRule) => rule.activation === 'Ready' ? (rule.active ? 'Active' : 'Inactive') : rule.activation;

export function ApprovalRulesScreen() {
  const records = useMasterRecords('approval-rules', initialRules, approvalSchema);
  const { rows, row, change } = records;
  const [editingLevels, setEditingLevels] = useState(false);

  return <div className="space-y-5 pb-8">
    <SettingsMasterHeader title="Approval Rules" breadcrumbs={['Approval Rules']} icon={BadgeCheck}
      subtitle="Define multi-level approval rules, conditions, thresholds and routed workflows for key business processes." />
    <WorkflowTabs active="approval-rules" />
    <div className={metricsGrid}>
      <MasterKpiCard icon={Layers} value={rows.length} label="Total Approval Rules" tone="purple" />
      <MasterKpiCard icon={CheckCircle2} value={rows.filter(r => statusOf(r) === 'Active').length} label="Active Rules" tone="green" />
      <MasterKpiCard icon={Hourglass} value={rows.filter(r => r.activation === 'Pending activation').length} label="Pending Activation" tone="amber" />
      <MasterKpiCard icon={PauseCircle} value={rows.filter(r => statusOf(r) === 'Inactive').length} label="Inactive Rules" tone="sky" />
      <MasterKpiCard icon={TriangleAlert} value={rows.filter(r => r.activation === 'Exception').length} label="Rules with Exceptions" tone="rose" />
    </div>
    <div className={editorGrid}>
      <SettingsPanel title="Create / Edit Approval Rule" icon={GitBranch}>
        {row ? <>
          <SettingsField label="Rule Name" required><Input value={row.name} onChange={e => change({ name: e.target.value })} /></SettingsField>
          <SettingsField label="Applicable Module" required><SettingsSelect options={Object.keys(transactions)} value={row.module}
            onChange={e => { const module = e.target.value as Module; change({ module, transaction: transactions[module][0] }); }} /></SettingsField>
          <SettingsField label="Transaction Type" required><SettingsSelect options={transactions[row.module]} value={row.transaction} onChange={e => change({ transaction: e.target.value })} /></SettingsField>
          <ChoiceField label="Approval Type" value={row.type} options={approvalTypes} onChange={type => change({ type })} />
          <CriteriaField key={row.id} label="Condition / Criteria" values={row.conditions} onChange={conditions => change({ conditions })} />
          <SwitchRow label="Status" checked={statusOf(row) === 'Active'} onChange={active => change({ active, activation: 'Ready' })}>{statusOf(row)}</SwitchRow>
        </> : <p>Add a rule to define its approval workflow.</p>}
      </SettingsPanel>
      <MasterRecordList title="Approval Rules List" noun="Rule" filename="approval-rules" rows={rows} schema={approvalSchema}
        columns={[
          { label: 'Rule Name', cell: r => r.name || 'Untitled rule' }, { label: 'Module', cell: r => r.module },
          { label: 'Transaction Type', cell: r => r.transaction }, { label: 'Approval Type', cell: r => r.type },
        ]}
        filters={[{ label: 'Module', get: r => r.module }]} status={statusOf} searchText={r => [r.name, r.module, r.transaction, r.type].join(' ')}
        placeholder="Search by rule name, module or type…" onEdit={records.select} onRemove={records.remove} onImport={records.merge}
        onAdd={() => records.add(example('', '', 'Procurement', [], ['Manager']))} />
    </div>
    {row && <div className="grid gap-4 xl:grid-cols-2">
      <SettingsPanel title="Approval Flow Builder" icon={GitBranch} actions={<Button variant="outline" size="sm" onClick={() => setEditingLevels(!editingLevels)}>{editingLevels ? 'Done' : 'Edit levels'}</Button>}>
        <p className="text-muted-foreground">Define the approval levels, approvers and action rules.</p>
        {editingLevels && <div className="space-y-2">
          {row.levels.map((level, i) => <div key={i} className="flex items-center gap-2">
            <span>L{i + 1}</span><Input aria-label={`Level ${i + 1} approver`} value={level.role} onChange={e => change({ levels: row.levels.map((l, n) => n === i ? { ...l, role: e.target.value } : l) })} />
            <Input aria-label={`Level ${i + 1} threshold`} placeholder="Threshold" value={level.threshold} onChange={e => change({ levels: row.levels.map((l, n) => n === i ? { ...l, threshold: e.target.value } : l) })} />
            <button aria-label={`Remove level ${i + 1}`} onClick={() => change({ levels: row.levels.filter((_, n) => n !== i) })}><X className="size-4" /></button>
          </div>)}
          <Button size="sm" variant="outline" onClick={() => change({ levels: [...row.levels, { role: '', threshold: '' }] })}><Plus />Add level</Button>
        </div>}
        {row.type === 'Sequential'
          ? <RuleFlow steps={[{ label: row.transaction, detail: 'Initiator', icon: FilePlus2 }, ...row.levels.map((l, i) => ({
              label: `Level ${i + 1}`, detail: [l.role, l.threshold].filter(Boolean).join(' · '), icon: User,
            }))]} outcomes={[{ label: 'Approved', detail: 'Proceed', color: 'bg-emerald-100' }, { label: 'Rejected', detail: 'Return to initiator', color: 'bg-rose-100' }]} />
          : <RuleFlow steps={[{ label: row.transaction, detail: 'Initiator', icon: FilePlus2 }, { label: row.type, detail: row.type === 'Parallel (All)' ? 'All approvals required' : 'One approval required', icon: GitBranch }]}
              outcomes={row.levels.map((l, i) => ({ label: `Approver ${i + 1}`, detail: l.role }))} />}
      </SettingsPanel>
      <SettingsPanel title={`Rule Details — ${row.name || 'New rule'}`} icon={Info}>
        <div className="grid gap-4 sm:grid-cols-2">
          <dl className="space-y-2">{[['Module', row.module], ['Transaction Type', row.transaction], ['Approval Type', row.type],
            ['Applies To', row.conditions.filter(c => !/[<>]/.test(c)).join(', ') || row.module],
            ['Threshold', row.conditions.filter(c => /[<>]/.test(c)).join(', ') || '—']].map(([label, value]) =>
              <div className="flex justify-between gap-2" key={label}><dt>{label}</dt><dd className="font-medium">{value}</dd></div>)}</dl>
          <div className="space-y-2 sm:border-l sm:pl-4"><h3 className="font-semibold">Options</h3>
            {optionLabels.map(label => <SwitchRow key={label} label={label} checked={row.options.includes(label)}
              onChange={on => change({ options: on ? [...row.options, label] : row.options.filter(v => v !== label) })} />)}
          </div>
        </div>
      </SettingsPanel>
    </div>}
    <SettingsMasterFooter primaryLabel="Save & Publish" onCancel={records.reset} onSaveDraft={records.draft} onPrimary={records.publish} />
  </div>;
}
