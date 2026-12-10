'use client';

import { useState } from 'react';
import { Activity, CheckCircle2, Clock, FilePlus2, GitBranch, Layers, Plus, Send, Settings, TriangleAlert, User, X } from 'lucide-react';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MasterRecordList, recordSchema, tableStyle, useMasterRecords } from './MasterRecords';
import { ChoiceField, metricsGrid, RuleFlow, SwitchRow } from './RuleControls';
import { SettingsField, SettingsPanel, SettingsSelect, WorkflowTabs } from './SettingsControls';
import { MasterKpiCard, SettingsMasterFooter, SettingsMasterHeader } from './SettingsMasterShared';

const subjects = ['Support Ticket', 'Project Issue', 'Lead', 'Approval', 'Onboarding Request'] as const;
const modules = { 'Support Ticket': 'Support', 'Project Issue': 'Projects', Lead: 'CRM', Approval: 'Workflow', 'Onboarding Request': 'Implementation' };
const priorities = ['Critical', 'High', 'Medium', 'Low'] as const;
const units = ['Minutes', 'Hours', 'Business Days'] as const;
const hours = ['Mon–Fri, 9:00 AM–6:00 PM', 'Mon–Sat, 9:00 AM–6:00 PM', '24 × 7'];
const alerts = ['Notify on SLA Breach', 'Notify Before Breach (Warning)', 'Auto Escalate on Breach', 'SLA Compliance Dashboard', 'Include SLA in Reports'] as const;
const durationSchema = z.object({
  amount: z.string().regex(/^[1-9]\d*$/, 'Enter a positive whole number for each time target.'),
  unit: z.enum(units),
});
type Duration = z.infer<typeof durationSchema>;
const policySchema = recordSchema.extend({
  subject: z.enum(subjects), priority: z.enum(priorities), response: durationSchema, resolution: durationSchema,
  businessHours: z.enum(['Mon–Fri, 9:00 AM–6:00 PM', 'Mon–Sat, 9:00 AM–6:00 PM', '24 × 7']),
  levels: z.array(z.object({ role: z.string().trim().min(1, 'Enter an escalation recipient.'), delay: durationSchema })),
  alerts: z.array(z.enum(alerts)), warning: z.enum(['5 Minutes', '15 Minutes', '30 Minutes', '1 Hour']),
});
type Policy = z.infer<typeof policySchema>;
function duration(amount: string, unit: Duration['unit']): Duration { return { amount, unit }; }
function formatTime(time: Duration) {
  return `${time.amount} ${time.amount === '1' ? time.unit.slice(0, -1) : time.unit}`;
}
const standard: Policy = {
  id: 'support', name: 'Support Ticket SLA – Standard', active: true, subject: 'Support Ticket', priority: 'High',
  response: duration('30', 'Minutes'), resolution: duration('4', 'Hours'), businessHours: 'Mon–Fri, 9:00 AM–6:00 PM',
  levels: [{ role: 'Team Lead', delay: duration('15', 'Minutes') }, { role: 'Department Head', delay: duration('30', 'Minutes') }, { role: 'Operations Head', delay: duration('1', 'Hours') }],
  alerts: [...alerts], warning: '15 Minutes',
};
const initial: Policy[] = [
  standard,
  { ...standard, id: 'projects', name: 'Issue Resolution – Projects', subject: 'Project Issue', priority: 'Medium', response: duration('2', 'Hours'), resolution: duration('1', 'Business Days') },
  { ...standard, id: 'leads', name: 'Lead Follow-up SLA', subject: 'Lead', response: duration('15', 'Minutes'), resolution: duration('2', 'Hours'), levels: standard.levels.slice(0, 2) },
  { ...standard, id: 'approval', name: 'Approval Turnaround', subject: 'Approval', priority: 'Medium', response: duration('1', 'Hours'), resolution: duration('8', 'Hours'), levels: standard.levels.slice(0, 2) },
  { ...standard, id: 'onboarding', name: 'Customer Onboarding', subject: 'Onboarding Request', active: false, priority: 'Low', response: duration('4', 'Hours'), resolution: duration('2', 'Business Days'), levels: standard.levels.slice(0, 1) },
];

function TimeInputs({ label, value, onChange }: { label: string; value: Duration; onChange: (time: Duration) => void }) {
  return <div role="group" aria-label={label} className="grid grid-cols-[minmax(3rem,1fr)_minmax(5rem,1.3fr)] gap-1">
    <Input aria-label={`${label} amount`} type="number" min="1" step="1" value={value.amount} onChange={e => onChange({ ...value, amount: e.target.value })} />
    <SettingsSelect aria-label={`${label} unit`} options={units} value={value.unit} onChange={e => onChange({ ...value, unit: e.target.value as Duration['unit'] })} />
  </div>;
}

export function SlaEscalationsScreen() {
  const records = useMasterRecords('slas-escalations', initial, policySchema);
  const { rows, row, change } = records;
  const [editingMatrix, setEditingMatrix] = useState(false);
  const priorityColor = { Critical: 'bg-red-100', High: 'bg-rose-100', Medium: 'bg-amber-100', Low: 'bg-sky-100' };

  return <div className="space-y-5 pb-8">
    <SettingsMasterHeader title="SLAs & Escalations" breadcrumbs={['SLAs & Escalations']} icon={Clock}
      subtitle="Configure service level agreements (SLAs), response and resolution targets, and multi-level escalation rules for tasks, tickets and requests." />
    <WorkflowTabs active="slas" />
    <div className={metricsGrid}>
      <MasterKpiCard icon={Clock} value={rows.length} label="SLA Policies" tone="purple" />
      <MasterKpiCard icon={Layers} value={rows.reduce((count, policy) => count + policy.levels.length, 0)} label="Escalation Rules" tone="green" />
      <MasterKpiCard icon={CheckCircle2} value="94.5%" label="SLA Compliance" tone="green" />
      <MasterKpiCard icon={TriangleAlert} value={28} label="Breaches (30 Days)" tone="amber" />
      <MasterKpiCard icon={Send} value="4.8 hrs" label="Avg. Resolution Time" tone="sky" />
    </div>
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      <div className="xl:col-span-8">
        <MasterRecordList title={`SLA Rules (${rows.length})`} noun="Rule" filename="sla-rules" rows={rows} schema={policySchema}
          columns={[
            { label: 'Rule Name', cell: r => r.name || 'Untitled policy' }, { label: 'Module', cell: r => modules[r.subject] },
            { label: 'Priority', cell: r => <span className={`rounded-md px-2 py-1 text-slate-900 ${priorityColor[r.priority]}`}>{r.priority}</span> },
            { label: 'Response Time', cell: r => formatTime(r.response) }, { label: 'Resolution Time', cell: r => formatTime(r.resolution) },
            { label: 'Escalation', cell: r => `${r.levels.length} ${r.levels.length === 1 ? 'level' : 'levels'}` },
          ]}
          filters={[{ label: 'Module', get: r => modules[r.subject] }]} searchText={r => [r.name, modules[r.subject], r.priority].join(' ')}
          placeholder="Search by rule name, module or priority…" onEdit={records.select} onRemove={records.remove} onImport={records.merge}
          onAdd={() => records.add({ ...standard, name: '', levels: standard.levels.slice(0, 1) })} />
      </div>
      <div className="xl:col-span-4">
        <SettingsPanel title="Create / Edit SLA Policy" icon={Settings}>
          {row ? <>
            <SettingsField label="Policy Name" required><Input value={row.name} onChange={e => change({ name: e.target.value })} /></SettingsField>
            <SettingsField label="Applies To" required><SettingsSelect options={subjects} value={row.subject} onChange={e => change({ subject: e.target.value as Policy['subject'] })} /></SettingsField>
            <ChoiceField label="Priority" options={priorities} value={row.priority} onChange={priority => change({ priority })} />
            {(['response', 'resolution'] as const).map(key => {
              const label = key === 'response' ? 'Response Time' : 'Resolution Time';
              return <div key={key} className="grid items-center gap-2 sm:grid-cols-[minmax(8rem,0.8fr)_minmax(0,1.4fr)]">
                <span className="font-semibold">{label} <span className="text-rose-600">*</span></span>
                <TimeInputs label={label} value={row[key]} onChange={time => change({ [key]: time })} />
              </div>;
            })}
            <SettingsField label="Business Hours"><SettingsSelect value={row.businessHours} options={hours} onChange={e => change({ businessHours: e.target.value as Policy['businessHours'] })} /></SettingsField>
            <SwitchRow label="Status" checked={row.active} onChange={active => change({ active })}>{row.active ? 'Active' : 'Inactive'}</SwitchRow>
          </> : <p>Add a rule to configure its SLA policy.</p>}
        </SettingsPanel>
      </div>
    </div>
    {row && <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.1fr)]">
      <SettingsPanel title="Escalation Matrix" icon={GitBranch} actions={
        <Button size="sm" variant="ghost" onClick={() => setEditingMatrix(!editingMatrix)}>{editingMatrix ? 'Done' : 'Edit levels'}</Button>
      }>
        <div className="overflow-x-auto"><table className={tableStyle}><thead><tr><th>Level</th><th>Escalate To</th><th>After Breach</th>{editingMatrix && <th />}</tr></thead>
          <tbody>{row.levels.map((level, i) => <tr key={i}><td>L{i + 1}</td>
            <td>{editingMatrix ? <Input aria-label={`Level ${i + 1} recipient`} className="min-w-24" value={level.role} onChange={e => change({ levels: row.levels.map((l, n) => n === i ? { ...l, role: e.target.value } : l) })} /> : level.role}</td>
            <td>{editingMatrix ? <TimeInputs label={`Level ${i + 1} delay`} value={level.delay} onChange={delay => change({ levels: row.levels.map((l, n) => n === i ? { ...l, delay } : l) })} /> : '+' + formatTime(level.delay)}</td>
            {editingMatrix && <td><button aria-label={`Remove level ${i + 1}`} onClick={() => change({ levels: row.levels.filter((_, n) => n !== i) })}><X className="size-3.5" /></button></td>}
          </tr>)}</tbody></table></div>
        <Button variant="outline" size="sm" onClick={() => {
          setEditingMatrix(true);
          change({ levels: [...row.levels, { role: '', delay: duration('1', 'Hours') }] });
        }}><Plus />Add Level</Button>
      </SettingsPanel>
      <SettingsPanel title={`Escalation Flow — ${row.priority} Priority`} icon={GitBranch}>
        <RuleFlow steps={[{ label: row.subject, detail: 'Created', icon: FilePlus2 }, ...row.levels.map((level, i) => ({
          label: `L${i + 1}`, detail: `${level.role} (+${formatTime(level.delay)})`, icon: User,
        }))]} />
      </SettingsPanel>
      <SettingsPanel title="SLA Monitoring & Alerts" icon={Activity}>
        {alerts.map(label => <div key={label} className="space-y-1">
          <SwitchRow label={label} checked={row.alerts.includes(label)}
            onChange={on => change({ alerts: on ? [...row.alerts, label] : row.alerts.filter(item => item !== label) })} />
          {label === 'Notify Before Breach (Warning)' && row.alerts.includes(label) &&
            <SettingsSelect aria-label="Warning interval" value={row.warning} options={policySchema.shape.warning.options} onChange={e => change({ warning: e.target.value as Policy['warning'] })} />}
        </div>)}
      </SettingsPanel>
    </div>}
    <SettingsMasterFooter primaryLabel="Save & Publish" onCancel={records.reset} onSaveDraft={records.draft} onPrimary={records.publish} />
  </div>;
}
