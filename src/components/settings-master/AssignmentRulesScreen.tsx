'use client';

import { Filter, GitBranch, Layers, Pencil, RotateCw, Settings, Target, Users } from 'lucide-react';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { MasterRecordList, recordSchema, useMasterRecords } from './MasterRecords';
import { ChoiceField, CriteriaField, metricsGrid, RuleFlow, SwitchRow } from './RuleControls';
import { SettingsField, SettingsPanel, SettingsSelect, WorkflowTabs } from './SettingsControls';
import { MasterKpiCard, SettingsMasterFooter, SettingsMasterHeader } from './SettingsMasterShared';

const methods = ['Round Robin', 'Load Balance', 'Criteria-based'] as const;
const targets = ['Lead', 'Ticket', 'Task', 'Request'] as const;
const teams = {
  'Education Sales': ['Sales Exec 1', 'Sales Exec 2', 'Sales Exec 3'],
  'Support Team': ['Support Agent 1', 'Support Agent 2'],
  'Project Team': ['Project Lead', 'Project Coordinator'],
  'Retail Sales': ['Retail Exec 1', 'Retail Exec 2'],
  'IT Sales': ['IT Account Manager', 'IT Sales Executive'],
};
const settings = [
  ['Enable Reassignment', 'Allow manual or automatic reassignment based on conditions.'],
  ['Consider User Workload', 'Assign based on current workload.'],
  ['Skip Inactive Users', 'Exclude inactive users from assignment.'],
  ['Notify Assignee', 'Send an email or in-app notification on assignment.'],
] as const;
const assignmentSchema = recordSchema.extend({
  target: z.enum(targets), method: z.enum(methods),
  team: z.enum(['Education Sales', 'Support Team', 'Project Team', 'Retail Sales', 'IT Sales']),
  fallback: z.enum(['Sales Manager', 'Team Lead', 'Project Manager', 'Support Lead']),
  criteria: z.array(z.string().trim().min(1)).min(1, 'Add assignment criteria.'),
  description: z.string().max(250), options: z.array(z.enum(['Enable Reassignment', 'Consider User Workload', 'Skip Inactive Users', 'Notify Assignee'])),
});
type Assignment = z.infer<typeof assignmentSchema>;
const education: Assignment = {
  id: 'education', name: 'Lead Assignment – Education', active: true, target: 'Lead', method: 'Round Robin',
  criteria: ['Product = Education', 'Region = Chennai'], team: 'Education Sales', fallback: 'Sales Manager',
  description: 'Automatically assign Education leads from Chennai to the Education Sales team in round-robin manner.',
  options: settings.map(([label]) => label),
};
const initial: Assignment[] = [
  education,
  { ...education, id: 'support', name: 'Ticket Assignment – Support', target: 'Ticket', method: 'Load Balance', team: 'Support Team', fallback: 'Support Lead', criteria: ['Category = Support'], description: 'Route support tickets by current workload.' },
  { ...education, id: 'projects', name: 'Task Assignment – Projects', target: 'Task', method: 'Criteria-based', team: 'Project Team', fallback: 'Project Manager', criteria: ['Type = Implementation'], description: 'Assign implementation tasks to the project team.' },
  { ...education, id: 'retail', name: 'Lead Assignment – Retail', active: false, team: 'Retail Sales', criteria: ['Product = Retail'], description: 'Distribute retail leads across the team.' },
  { ...education, id: 'it', name: 'Lead Assignment – IT', method: 'Load Balance', team: 'IT Sales', criteria: ['Product = IT'], description: 'Route IT leads to available sales executives.' },
  { ...education, id: 'requests', name: 'Service Request Assignment', active: false, target: 'Request', method: 'Criteria-based', team: 'Support Team', fallback: 'Team Lead', criteria: ['Type = Service'], description: 'Route service requests to support.' },
];
const methodStyle = { 'Round Robin': 'bg-purple-100', 'Load Balance': 'bg-sky-100', 'Criteria-based': 'bg-amber-100' };

export function AssignmentRulesScreen() {
  const records = useMasterRecords('assignment-rules', initial, assignmentSchema);
  const { row, rows, change } = records;
  return <div className="space-y-5 pb-8">
    <SettingsMasterHeader title="Assignment Rules" breadcrumbs={['Assignment Rules']} icon={Users}
      subtitle="Define automatic assignment rules to route leads, tasks, tickets and requests to the right users or teams based on criteria." />
    <WorkflowTabs active="assignment-rules" />
    <div className={metricsGrid}>
      <MasterKpiCard icon={Users} value={rows.length} label="Assignment Rules" tone="purple" />
      <MasterKpiCard icon={Layers} value={rows.filter(r => r.active).length} label="Active Rules" tone="green" />
      <MasterKpiCard icon={GitBranch} value={rows.filter(r => r.method === 'Round Robin').length} label="Round Robin" tone="amber" />
      <MasterKpiCard icon={Target} value={rows.filter(r => r.method === 'Load Balance').length} label="Load Balance" tone="sky" />
      <MasterKpiCard icon={Filter} value={rows.filter(r => r.method === 'Criteria-based').length} label="Criteria-based" tone="rose" />
    </div>
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      <div className="xl:col-span-8">
        <MasterRecordList title="Assignment Rules List" noun="Rule" filename="assignment-rules" rows={rows} schema={assignmentSchema}
          columns={[
            { label: 'Rule Name', cell: r => r.name || 'Untitled rule' }, { label: 'Applies To', cell: r => r.target },
            { label: 'Assignment Type', cell: r => <span className={`whitespace-nowrap rounded-md px-2 py-1 text-slate-900 ${methodStyle[r.method]}`}>{r.method}</span> },
            { label: 'Assign To', cell: r => r.team }, { label: 'Criteria Summary', cell: r => r.criteria.join(' · ') },
          ]}
          filters={[{ label: 'Applies To', get: r => r.target }]} searchText={r => [r.name, r.target, r.team, r.method].join(' ')}
          placeholder="Search by rule name or applies to…" onEdit={records.select} onRemove={records.remove} onImport={records.merge}
          onAdd={() => records.add({ ...education, name: '', description: '', criteria: [] })} />
      </div>
      <div className="xl:col-span-4">
        <SettingsPanel title="Create / Edit Assignment Rule" icon={Pencil}>
          {row ? <>
            <SettingsField label="Rule Name" required><Input value={row.name} onChange={e => change({ name: e.target.value })} /></SettingsField>
            <SettingsField label="Applies To" required><SettingsSelect options={targets} value={row.target} onChange={e => change({ target: e.target.value as Assignment['target'] })} /></SettingsField>
            <ChoiceField label="Assignment Type" options={methods} value={row.method} onChange={method => change({ method })} />
            <CriteriaField key={row.id} label="Assignment Criteria" values={row.criteria} onChange={criteria => change({ criteria })} />
            <SettingsField label="Assign To" required><SettingsSelect options={Object.keys(teams)} value={row.team} onChange={e => change({ team: e.target.value as Assignment['team'] })} /></SettingsField>
            <SettingsField label="Fallback Assignee"><SettingsSelect options={assignmentSchema.shape.fallback.options} value={row.fallback} onChange={e => change({ fallback: e.target.value as Assignment['fallback'] })} /></SettingsField>
            <SwitchRow label="Status" checked={row.active} onChange={active => change({ active })}>{row.active ? 'Active' : 'Inactive'}</SwitchRow>
            <SettingsField label="Description"><Textarea value={row.description} maxLength={250} onChange={e => change({ description: e.target.value })} /></SettingsField>
            <div className="text-right text-muted-foreground">{row.description.length} / 250</div>
          </> : <p>Add a rule to configure assignments.</p>}
        </SettingsPanel>
      </div>
    </div>
    {row && <div className="grid gap-4 xl:grid-cols-2">
      <SettingsPanel title={`Assignment Flow — Example (${row.method})`} icon={GitBranch}>
        <RuleFlow steps={[
          { label: `New ${row.target}`, detail: 'Criteria match', icon: Users },
          { label: 'Team', detail: row.team, icon: Users },
          { label: row.method, detail: { 'Round Robin': 'Distribute equally', 'Load Balance': 'Lowest workload', 'Criteria-based': 'Match criteria' }[row.method], icon: RotateCw },
        ]} outcomes={teams[row.team].map(label => ({ label }))} />
      </SettingsPanel>
      <SettingsPanel title="Rule Options" icon={Settings}>
        {settings.map(([label, description]) => <div key={label} className="grid items-center gap-2 sm:grid-cols-2">
          <SwitchRow label={label} checked={row.options.includes(label)} onChange={on => change({ options: on ? [...row.options, label] : row.options.filter(option => option !== label) })} />
          <span className="text-muted-foreground">{description}</span>
        </div>)}
      </SettingsPanel>
    </div>}
    <SettingsMasterFooter primaryLabel="Save & Publish" onCancel={records.reset} onSaveDraft={records.draft} onPrimary={records.publish} />
  </div>;
}
