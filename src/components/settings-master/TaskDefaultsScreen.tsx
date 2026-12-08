'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Layers,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StatusPill, ToggleSwitch } from '@/components/integrations/IntegrationShared';
import {
  MasterKpiCard,
  SettingsMasterFooter,
  SettingsMasterHeader,
} from './SettingsMasterShared';

import { z } from 'zod';
import { SettingsTransfer, WorkflowTabs } from './SettingsControls';
import { useSettingsDocument } from './SettingsTenant';

interface TaskTypeDefaultRow {
  id: string;
  taskType: string;
  module: string;
  defaultOwner: string;
  priority: 'High' | 'Medium' | 'Normal';
  dueIn: string;
  sla: boolean;
  active: boolean;
}

interface AutoTaskRuleRow {
  id: string;
  ruleName: string;
  triggerEvent: string;
  taskToCreate: string;
  assignTo: string;
  active: boolean;
}


const INITIAL_TASK_TYPES: TaskTypeDefaultRow[] = [
  { id: 'tt-1', taskType: 'Approval Task', module: 'Workflow', defaultOwner: 'Approver (Role)', priority: 'High', dueIn: '2 Days', sla: true, active: true },
  { id: 'tt-2', taskType: 'Implementation Task', module: 'Projects', defaultOwner: 'Project Manager', priority: 'Medium', dueIn: '5 Days', sla: true, active: true },
  { id: 'tt-3', taskType: 'Review Task', module: 'All', defaultOwner: 'Assigned User', priority: 'Medium', dueIn: '2 Days', sla: false, active: true },
  { id: 'tt-4', taskType: 'Follow-up Task', module: 'CRM', defaultOwner: 'Sales Executive', priority: 'Normal', dueIn: '1 Day', sla: false, active: true },
  { id: 'tt-5', taskType: 'Issue Resolution', module: 'Support', defaultOwner: 'Support Lead', priority: 'High', dueIn: '1 Day', sla: true, active: true },
];

const INITIAL_AUTO_RULES: AutoTaskRuleRow[] = [
  { id: 'atr-1', ruleName: 'Create Implementation Tasks', triggerEvent: 'Deal Won', taskToCreate: 'Implementation Task', assignTo: 'Project Manager', active: true },
  { id: 'atr-2', ruleName: 'Create Follow-up Task', triggerEvent: 'Lead Not Responded (2 Days)', taskToCreate: 'Follow-up Task', assignTo: 'Sales Executive', active: true },
  { id: 'atr-3', ruleName: 'Create Review Task', triggerEvent: 'Document Submitted', taskToCreate: 'Review Task', assignTo: 'Assigned User', active: true },
];

const PRIORITY_STYLES: Record<TaskTypeDefaultRow['priority'], string> = {
  High: 'bg-rose-50 text-rose-700 border-rose-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Normal: 'bg-sky-50 text-sky-700 border-sky-200',
};

const taskTypeSchema = z.object({
  id: z.string().min(1), taskType: z.string().trim().min(1), module: z.string().min(1),
  defaultOwner: z.string().min(1), priority: z.enum(['High', 'Medium', 'Normal']),
  dueIn: z.string().min(1), sla: z.boolean(), active: z.boolean(),
});

const initialDefaults = {
  defaultOwner: 'Role Based (e.g., Project Manager)', defaultPriority: 'Medium', defaultDueIn: '3 Days',
  statusFlow: 'To Do -> In Progress -> Review -> Completed', autoAssign: true, allowReassignment: true,
  timeTracking: true, defaultReminder: '1 Day Before Due Date', autoCloseTask: true,
  completionCriteria: 'All Subtasks Completed', allowReopen: true,
  taskTypes: INITIAL_TASK_TYPES, autoRules: INITIAL_AUTO_RULES,
};

export function TaskDefaultsScreen() {
  const { value, update, reset, save } = useSettingsDocument('task-defaults', initialDefaults);
  const { defaultOwner, defaultPriority, defaultDueIn, statusFlow, autoAssign, allowReassignment,
    timeTracking, defaultReminder, autoCloseTask, completionCriteria, allowReopen, taskTypes, autoRules } = value;
  const [editingTask, setEditingTask] = useState<TaskTypeDefaultRow | null>(null);
  const [newTaskActive, setNewTaskActive] = useState(true);
  const [newTaskSla, setNewTaskSla] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [newTaskName, setNewTaskName] = useState('');
  const [newTaskModule, setNewTaskModule] = useState('Workflow');
  const [newTaskOwner, setNewTaskOwner] = useState('Approver (Role)');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskTypeDefaultRow['priority']>('Medium');
  const [newTaskDue, setNewTaskDue] = useState('2 Days');

  const [addRuleOpen, setAddRuleOpen] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleTrigger, setNewRuleTrigger] = useState('Ticket Escalated');
  const [newRuleTask, setNewRuleTask] = useState('Issue Resolution');
  const [newRuleAssign, setNewRuleAssign] = useState('Support Lead');

  const filteredTaskTypes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return taskTypes.filter((row) => {
      const matchSearch =
        !q ||
        row.taskType.toLowerCase().includes(q) ||
        row.defaultOwner.toLowerCase().includes(q);
      const matchModule = moduleFilter === 'All' || row.module === moduleFilter;
      const matchStatus =
        statusFilter === 'All' ||
        (statusFilter === 'Active' ? row.active : !row.active);
      return matchSearch && matchModule && matchStatus;
    });
  }, [taskTypes, searchQuery, moduleFilter, statusFilter]);

  const handleAddTaskType = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskName.trim()) {
      toast.error('Task Type name is required.');
      return;
    }
    const record = {
      id: editingTask?.id ?? crypto.randomUUID(),
      taskType: newTaskName.trim(), module: newTaskModule.trim(), defaultOwner: newTaskOwner.trim(),
      priority: newTaskPriority, dueIn: newTaskDue.trim(), sla: newTaskSla, active: newTaskActive,
    };
    if (!taskTypeSchema.safeParse(record).success) {
      toast.error('Enter a task type, module, owner and due interval.');
      return;
    }
    update('taskTypes', editingTask ? taskTypes.map(row => row.id === record.id ? record : row) : [...taskTypes, record]);
    setAddTaskOpen(false);
    setNewTaskName('');
    toast.success(`Task type "${newTaskName.trim()}" saved.`);
  };

  function openTask(row: TaskTypeDefaultRow | null) {
    setEditingTask(row);
    setNewTaskName(row?.taskType ?? '');
    setNewTaskModule(row?.module ?? 'Workflow');
    setNewTaskOwner(row?.defaultOwner ?? defaultOwner);
    setNewTaskPriority(row?.priority ?? (defaultPriority as TaskTypeDefaultRow['priority']));
    setNewTaskDue(row?.dueIn ?? defaultDueIn);
    setNewTaskSla(row?.sla ?? true);
    setNewTaskActive(row?.active ?? true);
    setAddTaskOpen(true);
  }

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (![newRuleName, newRuleTrigger, newRuleTask, newRuleAssign].every(field => field.trim())) {
      toast.error('Complete all rule fields.');
      return;
    }
    update('autoRules', [
      ...autoRules,
      {
        id: `atr-${Date.now()}`,
        ruleName: newRuleName.trim(),
        triggerEvent: newRuleTrigger,
        taskToCreate: newRuleTask,
        assignTo: newRuleAssign,
        active: true,
      },
    ]);
    setAddRuleOpen(false);
    setNewRuleName('');
    toast.success(`Auto task rule "${newRuleName.trim()}" saved.`);
  };

  return (
    <div className="space-y-5 pb-8">
      <SettingsMasterHeader
        breadcrumbs={['Task Defaults']}
        icon={ClipboardList}
        title="Task Defaults"
        subtitle="Define default task types, parameters, SLAs, assignments and automation rules for workflows."
      />

      <WorkflowTabs active="task-defaults" />

      {/* 5 Pastel KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <MasterKpiCard icon={ClipboardList} value={taskTypes.length} label="Task Types" tone="purple" />
        <MasterKpiCard icon={Layers} value={142} label="Default Tasks" tone="green" />
        <MasterKpiCard icon={Clock} value={24} label="SLA Configurations" tone="amber" />
        <MasterKpiCard icon={Zap} value={autoRules.length} label="Auto Task Rules" tone="sky" />
        <MasterKpiCard icon={CheckCircle2} value="96%" label="On-Time Completion" tone="rose" />
      </div>

      <div className="space-y-5">
        {/* Middle Split */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Default Task Settings */}
          <Card className="xl:col-span-5 border-slate-200/90 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Settings className="h-4 w-4 text-[#6222cc]" />
                Default Task Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5 text-xs">
              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Default Task Owner
                </Label>
                <div className="col-span-7">
                  <select
                    aria-label="Default Task Owner"
                    value={defaultOwner}
                    onChange={(e) => update('defaultOwner', e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                  >
                    <option value="Role Based (e.g., Project Manager)">
                      Role Based (e.g., Project Manager)
                    </option>
                    <option value="Assigned User">Assigned User</option>
                    <option value="Department Head">Department Head</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Default Priority <span className="text-rose-500">*</span>
                </Label>
                <div className="col-span-7">
                  <select
                    aria-label="Default Priority"
                    value={defaultPriority}
                    onChange={(e) => update('defaultPriority', e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Normal">Normal</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Default Due In <span className="text-rose-500">*</span>
                </Label>
                <div className="col-span-7">
                  <select
                    aria-label="Default Due In"
                    value={defaultDueIn}
                    onChange={(e) => update('defaultDueIn', e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                  >
                    <option value="1 Day">1 Day</option>
                    <option value="2 Days">2 Days</option>
                    <option value="3 Days">3 Days</option>
                    <option value="5 Days">5 Days</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Default Status Flow <span className="text-rose-500">*</span>
                </Label>
                <div className="col-span-7 flex flex-wrap items-center gap-1 text-[11px]">
                  {statusFlow.split(' -> ').map((st, idx, arr) => (
                    <React.Fragment key={st}>
                      <span
                        className={cn(
                          'rounded-md px-2 py-0.5 font-semibold',
                          idx === arr.length - 1
                            ? 'bg-purple-100 text-[#6222cc]'
                            : 'bg-purple-50 text-slate-700'
                        )}
                      >
                        {st}
                      </span>
                      {idx < arr.length - 1 && (
                        <span className="text-slate-400">&rarr;</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Auto Assign on Creation
                </Label>
                <div className="col-span-7 flex items-center gap-2">
                  <ToggleSwitch
                    checked={autoAssign}
                    onChange={next => update('autoAssign', next)}
                    ariaLabel="Auto Assign on Creation"
                  />
                  <span className="text-[11px] text-slate-500">
                    Assign to initiator or mapped role
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Allow Task Reassignment
                </Label>
                <div className="col-span-7 flex items-center gap-2">
                  <ToggleSwitch
                    checked={allowReassignment}
                    onChange={next => update('allowReassignment', next)}
                    ariaLabel="Allow Task Reassignment"
                  />
                  <span className="text-[11px] text-slate-500">
                    Enable reassignment with approval (optional)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Time Tracking
                </Label>
                <div className="col-span-7 flex items-center gap-2">
                  <ToggleSwitch
                    checked={timeTracking}
                    onChange={next => update('timeTracking', next)}
                    ariaLabel="Time Tracking"
                  />
                  <span className="text-[11px] text-slate-500">
                    Enable effort logging (Planned vs Actual)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Default Reminder
                </Label>
                <div className="col-span-7">
                  <select
                    aria-label="Default Reminder"
                    value={defaultReminder}
                    onChange={(e) => update('defaultReminder', e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                  >
                    <option value="1 Day Before Due Date">1 Day Before Due Date</option>
                    <option value="12 Hours Before Due Date">12 Hours Before Due Date</option>
                    <option value="On Due Date">On Due Date</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Right: Task Type Defaults Table */}
          <Card className="xl:col-span-7 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2 space-y-0 pb-3">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#6222cc]" />
                Task Type Defaults
              </CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => openTask(null)}
                  className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Add Task Type
                </Button>
                <SettingsTransfer
                  rows={selected.length ? taskTypes.filter(row => selected.includes(row.id)) : taskTypes}
                  filename="task-types" parse={data => taskTypeSchema.array().parse(data)}
                  onImport={rows => {
                    const merged = new Map(taskTypes.map(row => [row.id, row]));
                    rows.forEach(row => merged.set(row.id, row));
                    update('taskTypes', Array.from(merged.values()));
                  }}
                />
              </div>
            </CardHeader>

            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by task type or name..."
                    className="pl-8 h-8 text-xs"
                  />
                </div>
                <select
                  aria-label="Module filter"
                  value={moduleFilter}
                  onChange={(e) => setModuleFilter(e.target.value)}
                  className="h-8 rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  <option value="All">Module: All</option>
                  {Array.from(new Set(taskTypes.map(row => row.module))).filter(name => name !== 'All').map(name => <option key={name}>{name}</option>)}
                </select>
                <select
                  aria-label="Status filter"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-8 rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  <option value="All">Status: All</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-2 px-2 w-7">
                        <Checkbox aria-label="Select all visible task types"
                          checked={filteredTaskTypes.length > 0 && filteredTaskTypes.every(row => selected.includes(row.id))}
                          onCheckedChange={checked => setSelected(checked
                            ? Array.from(new Set([...selected, ...filteredTaskTypes.map(row => row.id)]))
                            : selected.filter(id => !filteredTaskTypes.some(row => row.id === id)))} />
                      </th>
                      <th className="py-2 px-2">Task Type</th>
                      <th className="py-2 px-2">Module</th>
                      <th className="py-2 px-2">Default Owner</th>
                      <th className="py-2 px-2">Default Priority</th>
                      <th className="py-2 px-2">Default Due In</th>
                      <th className="py-2 px-2">SLA</th>
                      <th className="py-2 px-2">Status</th>
                      <th className="py-2 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {!filteredTaskTypes.length && <tr><td colSpan={9} className="p-4 text-center text-muted-foreground">No matching task types.</td></tr>}
                    {filteredTaskTypes.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-2">
                          <Checkbox aria-label={`Select ${row.taskType}`} checked={selected.includes(row.id)}
                            onCheckedChange={checked => setSelected(checked ? [...selected, row.id] : selected.filter(id => id !== row.id))} />
                        </td>
                        <td className="py-2.5 px-2 font-semibold text-slate-900 whitespace-nowrap">
                          {row.taskType}
                        </td>
                        <td className="py-2.5 px-2 text-slate-600">{row.module}</td>
                        <td className="py-2.5 px-2 text-slate-600 whitespace-nowrap">
                          {row.defaultOwner}
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={cn(
                              'inline-flex rounded px-2 py-0.5 text-[11px] font-semibold border',
                              PRIORITY_STYLES[row.priority]
                            )}
                          >
                            {row.priority}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-slate-700 whitespace-nowrap">
                          {row.dueIn}
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={cn(
                              'inline-flex rounded px-2 py-0.5 text-[11px] font-medium',
                              row.sla
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            )}
                          >
                            {row.sla ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td className="py-2.5 px-2">
                          <StatusPill
                            active={row.active}
                            activeLabel="Active"
                            inactiveLabel="Inactive"
                          />
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openTask(row)}
                              className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                              aria-label={`Edit ${row.taskType}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                update('taskTypes', taskTypes.filter(item => item.id !== row.id));
                                setSelected(selected.filter(id => id !== row.id));
                                toast.success(`${row.taskType} removed.`);
                              }}
                              className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                              aria-label={`Delete ${row.taskType}`}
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
        </div>

        {/* Bottom Split: Auto Task Rules + Task Lifecycle Defaults */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <Card className="xl:col-span-7 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div>
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Zap className="h-4 w-4 text-[#6222cc]" />
                  Auto Task Rules
                </CardTitle>
                <p className="text-[11px] text-slate-500">
                  Automatically create and manage tasks based on events and conditions.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => setAddRuleOpen(true)}
                className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Rule
              </Button>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2 px-2">#</th>
                    <th className="py-2 px-2">Rule Name</th>
                    <th className="py-2 px-2">Trigger Event</th>
                    <th className="py-2 px-2">Task to Create</th>
                    <th className="py-2 px-2">Assign To</th>
                    <th className="py-2 px-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {autoRules.map((rule, idx) => (
                    <tr key={rule.id}>
                      <td className="py-2.5 px-2 text-slate-500">{idx + 1}</td>
                      <td className="py-2.5 px-2 font-semibold text-slate-900">
                        {rule.ruleName}
                      </td>
                      <td className="py-2.5 px-2 text-slate-600">{rule.triggerEvent}</td>
                      <td className="py-2.5 px-2 text-slate-700">{rule.taskToCreate}</td>
                      <td className="py-2.5 px-2 text-slate-600">{rule.assignTo}</td>
                      <td className="py-2.5 px-2">
                        <StatusPill active={rule.active} activeLabel="Active" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card className="xl:col-span-5 border-slate-200/90 shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold text-slate-900">
                Task Lifecycle Defaults
              </CardTitle>
              <p className="text-[11px] text-slate-500">
                Define default statuses, transitions and completion behavior.
              </p>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Default Status Flow <span className="text-rose-500">*</span>
                </Label>
                <div className="col-span-7">
                  <select
                    aria-label="Default Status Flow"
                    value={statusFlow}
                    onChange={(e) => update('statusFlow', e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                  >
                    <option value="To Do -> In Progress -> Review -> Completed">
                      To Do &rarr; In Progress &rarr; Review &rarr; Completed
                    </option>
                    <option value="Open -> Assigned -> Resolved -> Closed">
                      Open &rarr; Assigned &rarr; Resolved &rarr; Closed
                    </option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Auto Close Task
                </Label>
                <div className="col-span-7 flex items-center gap-2">
                  <ToggleSwitch
                    checked={autoCloseTask}
                    onChange={next => update('autoCloseTask', next)}
                    ariaLabel="Auto Close Task"
                  />
                  <span className="text-[11px] text-slate-500">
                    Close task automatically on approval/completion
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Completion Criteria
                </Label>
                <div className="col-span-7">
                  <select
                    aria-label="Completion Criteria"
                    value={completionCriteria}
                    onChange={(e) => update('completionCriteria', e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                  >
                    <option value="All Subtasks Completed">All Subtasks Completed</option>
                    <option value="Primary Approver Sign-off">Primary Approver Sign-off</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Allow Reopen
                </Label>
                <div className="col-span-7 flex items-center gap-2">
                  <ToggleSwitch
                    checked={allowReopen}
                    onChange={next => update('allowReopen', next)}
                    ariaLabel="Allow Reopen"
                  />
                  <span className="text-[11px] text-slate-500">
                    Allow reopening of completed tasks
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <SettingsMasterFooter
        primaryLabel="Save & Publish"
        onCancel={() => { reset(); setSelected([]); }}
        onSaveDraft={() => save('draft')}
        onPrimary={() => save('published')}
      />

      {/* Add Task Type Modal */}
      <Dialog open={addTaskOpen} onOpenChange={setAddTaskOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingTask ? 'Edit Task Type Default' : 'Add Task Type Default'}</DialogTitle>
            <DialogDescription>
              Set the default owner, priority, due interval and SLA for this task type.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddTaskType} className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Task Type *</Label>
              <Input
                required
                aria-label="Task Type"
                value={newTaskName}
                onChange={(e) => setNewTaskName(e.target.value)}
                placeholder="e.g. Onboarding Call"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Module</Label>
                <Input
                  required
                  aria-label="Module"
                  value={newTaskModule}
                  onChange={(e) => setNewTaskModule(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Default Due In</Label>
                <Input
                  required
                  aria-label="Default Due In"
                  value={newTaskDue}
                  onChange={(e) => setNewTaskDue(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Default Owner</Label>
                <Input
                  required
                  aria-label="Default Owner"
                  value={newTaskOwner}
                  onChange={(e) => setNewTaskOwner(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Priority</Label>
                <select
                  aria-label="Priority"
                  value={newTaskPriority}
                  onChange={(e) =>
                    setNewTaskPriority(e.target.value as TaskTypeDefaultRow['priority'])
                  }
                  className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Normal">Normal</option>
                </select>
              </div>
            </div>
            <div className="flex gap-5">
              <label className="flex items-center gap-2 text-xs"><Checkbox checked={newTaskSla} onCheckedChange={setNewTaskSla} /> SLA</label>
              <label className="flex items-center gap-2 text-xs"><Checkbox checked={newTaskActive} onCheckedChange={setNewTaskActive} /> Active</label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddTaskOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                {editingTask ? 'Apply Changes' : 'Add Task Type'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Auto Task Rule Modal */}
      <Dialog open={addRuleOpen} onOpenChange={setAddRuleOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Auto Task Rule</DialogTitle>
            <DialogDescription>
              Automatically create a task when a workflow event triggers.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddRule} className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Rule Name *</Label>
              <Input
                required
                aria-label="Rule Name"
                value={newRuleName}
                onChange={(e) => setNewRuleName(e.target.value)}
                placeholder="e.g. Create Escalation Task"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Trigger Event</Label>
              <Input
                required
                aria-label="Trigger Event"
                value={newRuleTrigger}
                onChange={(e) => setNewRuleTrigger(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Task to Create</Label>
                <Input
                  required
                  aria-label="Task to Create"
                  value={newRuleTask}
                  onChange={(e) => setNewRuleTask(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Assign To</Label>
                <Input
                  required
                  aria-label="Assign To"
                  value={newRuleAssign}
                  onChange={(e) => setNewRuleAssign(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddRuleOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Add Rule
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
