'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  GitBranch,
  Layers,
  Pencil,
  Plus,
  Search,
  Settings,
  Target,
  Trash2,
  Upload,
  Users,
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

type TaskDefaultsTab =
  | 'workflow-defaults'
  | 'approval-rules'
  | 'task-defaults'
  | 'assignment-rules'
  | 'notifications'
  | 'slas'
  | 'workflow-templates';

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

const TABS: Array<{ id: TaskDefaultsTab; label: string; icon: React.ElementType }> = [
  { id: 'workflow-defaults', label: 'Workflow Defaults', icon: GitBranch },
  { id: 'approval-rules', label: 'Approval Rules', icon: CheckCircle2 },
  { id: 'task-defaults', label: 'Task Defaults', icon: ClipboardList },
  { id: 'assignment-rules', label: 'Assignment Rules', icon: Users },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'slas', label: 'SLAs & Escalations', icon: Clock },
  { id: 'workflow-templates', label: 'Workflow Templates', icon: Layers },
];

const INITIAL_TASK_TYPES: TaskTypeDefaultRow[] = [
  { id: 'tt-1', taskType: 'Approval Task', module: 'Workflow', defaultOwner: 'Approver (Role)', priority: 'High', dueIn: '2 Days', sla: true, active: true },
  { id: 'tt-2', taskType: 'Implementation Task', module: 'Projects', defaultOwner: 'Project Manager', priority: 'Medium', dueIn: '5 Days', sla: true, active: true },
  { id: 'tt-3', taskType: 'Review Task', module: 'All', defaultOwner: 'Assigned User', priority: 'Medium', dueIn: '2 Days', sla: false, active: true },
  { id: 'tt-4', taskType: 'Follow-up Task', module: 'CRM', defaultOwner: 'Sales Executive', priority: 'Normal', dueIn: '1 Day', sla: false, active: true },
  { id: 'tt-5', taskType: 'Issue Resolution', module: 'Support', defaultOwner: 'Support Lead', priority: 'High', dueIn: '1 Day', sla: true, active: true },
];

const INITIAL_AUTO_RULES: AutoTaskRuleRow[] = [
  { id: 'ar-1', ruleName: 'Create Implementation Tasks', triggerEvent: 'Deal Won', taskToCreate: 'Implementation Task', assignTo: 'Project Manager', active: true },
  { id: 'ar-2', ruleName: 'Create Follow-up Task', triggerEvent: 'Lead Not Responded (2 Days)', taskToCreate: 'Follow-up Task', assignTo: 'Sales Executive', active: true },
  { id: 'ar-3', ruleName: 'Create Review Task', triggerEvent: 'Document Submitted', taskToCreate: 'Review Task', assignTo: 'Assigned User', active: true },
];

const PRIORITY_STYLES: Record<TaskTypeDefaultRow['priority'], string> = {
  High: 'bg-rose-50 text-rose-700 border-rose-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Normal: 'bg-sky-50 text-sky-700 border-sky-200',
};

export function TaskDefaultsScreen() {
  const [activeTab, setActiveTab] = useState<TaskDefaultsTab>('task-defaults');

  const [defaultOwner, setDefaultOwner] = useState('Role Based (e.g., Project Manager)');
  const [defaultPriority, setDefaultPriority] = useState('Medium');
  const [defaultDueIn, setDefaultDueIn] = useState('3 Days');
  const [autoAssign, setAutoAssign] = useState(true);
  const [allowReassign, setAllowReassign] = useState(true);
  const [timeTracking, setTimeTracking] = useState(true);
  const [defaultReminder, setDefaultReminder] = useState('1 Day Before Due Date');

  const [taskTypes, setTaskTypes] = useState<TaskTypeDefaultRow[]>(INITIAL_TASK_TYPES);
  const [autoRules, setAutoRules] = useState<AutoTaskRuleRow[]>(INITIAL_AUTO_RULES);
  const [searchQuery, setSearchQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [statusFlow, setStatusFlow] = useState('To Do → In Progress → Review → Completed');
  const [autoClose, setAutoClose] = useState(true);
  const [completionCriteria, setCompletionCriteria] = useState('All Subtasks Completed');
  const [allowReopen, setAllowReopen] = useState(true);

  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [newTaskType, setNewTaskType] = useState('');
  const [newModule, setNewModule] = useState('Workflow');
  const [newOwner, setNewOwner] = useState('Approver (Role)');
  const [newPriority, setNewPriority] = useState<TaskTypeDefaultRow['priority']>('Medium');
  const [newDueIn, setNewDueIn] = useState('2 Days');

  const [addRuleOpen, setAddRuleOpen] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newTrigger, setNewTrigger] = useState('Deal Won');
  const [newRuleTask, setNewRuleTask] = useState('Implementation Task');
  const [newRuleAssign, setNewRuleAssign] = useState('Project Manager');

  const filteredTaskTypes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return taskTypes.filter((t) => {
      const matchSearch =
        !q ||
        t.taskType.toLowerCase().includes(q) ||
        t.defaultOwner.toLowerCase().includes(q);
      const matchModule = moduleFilter === 'All' || t.module === moduleFilter;
      const matchStatus =
        statusFilter === 'All' ||
        (statusFilter === 'Active' ? t.active : !t.active);
      return matchSearch && matchModule && matchStatus;
    });
  }, [taskTypes, searchQuery, moduleFilter, statusFilter]);

  const handleAddTaskType = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskType.trim()) {
      toast.error('Task Type is required.');
      return;
    }
    setTaskTypes((prev) => [
      ...prev,
      {
        id: `tt-${Date.now()}`,
        taskType: newTaskType.trim(),
        module: newModule,
        defaultOwner: newOwner,
        priority: newPriority,
        dueIn: newDueIn,
        sla: true,
        active: true,
      },
    ]);
    setAddTaskOpen(false);
    setNewTaskType('');
    toast.success(`Task type "${newTaskType.trim()}" added.`);
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName.trim()) {
      toast.error('Rule Name is required.');
      return;
    }
    setAutoRules((prev) => [
      ...prev,
      {
        id: `ar-${Date.now()}`,
        ruleName: newRuleName.trim(),
        triggerEvent: newTrigger,
        taskToCreate: newRuleTask,
        assignTo: newRuleAssign,
        active: true,
      },
    ]);
    setAddRuleOpen(false);
    setNewRuleName('');
    toast.success(`Auto task rule "${newRuleName.trim()}" added.`);
  };

  return (
    <div className="space-y-5 pb-8">
      <SettingsMasterHeader
        breadcrumbs={['Task Defaults']}
        icon={ClipboardList}
        title="Task Defaults"
        subtitle="Define default task types, parameters, SLAs, assignments and automation rules for workflows."
      />

      {/* Top Pill Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer',
                active
                  ? 'bg-gradient-to-r from-[#6222cc] to-[#7c3aed] text-white border-transparent shadow-md shadow-indigo-500/20'
                  : 'bg-white text-slate-600 border-slate-200/80 shadow-2xs hover:bg-slate-50'
              )}
            >
              <Icon className={cn('h-4 w-4', active ? 'text-white' : 'text-[#6222cc]')} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 5 Pastel KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <MasterKpiCard icon={ClipboardList} value={18} label="Task Types" tone="purple" />
        <MasterKpiCard icon={Layers} value={142} label="Default Tasks" tone="green" />
        <MasterKpiCard icon={Clock} value={24} label="SLA Configurations" tone="amber" />
        <MasterKpiCard icon={Zap} value={12} label="Auto Task Rules" tone="sky" />
        <MasterKpiCard icon={CheckCircle2} value="96%" label="On-Time Completion" tone="rose" />
      </div>

      {activeTab === 'task-defaults' ? (
        <div className="space-y-5">
          {/* Middle Split: Task Type Defaults (Left List) + Default Task Settings (Right Form) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <Card className="xl:col-span-5 xl:order-2 border-slate-200/90 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Settings className="h-4 w-4 text-[#6222cc]" />
                  Default Task Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-12 gap-2 items-center">
                  <Label className="col-span-5 font-semibold text-slate-700">
                    Default Task Owner
                  </Label>
                  <div className="col-span-7">
                    <select
                      value={defaultOwner}
                      onChange={(e) => setDefaultOwner(e.target.value)}
                      className="h-8 w-full rounded-md border border-input bg-white px-2 text-xs"
                    >
                      <option value="Role Based (e.g., Project Manager)">
                        Role Based (e.g., Project Manager)
                      </option>
                      <option value="Direct Reporting Manager">
                        Direct Reporting Manager
                      </option>
                      <option value="Initiator">Initiator</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-2 items-center">
                  <Label className="col-span-5 font-semibold text-slate-700">
                    Default Priority <span className="text-rose-500">*</span>
                  </Label>
                  <div className="col-span-7">
                    <select
                      value={defaultPriority}
                      onChange={(e) => setDefaultPriority(e.target.value)}
                      className="h-8 w-full rounded-md border border-input bg-white px-2 text-xs"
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
                      value={defaultDueIn}
                      onChange={(e) => setDefaultDueIn(e.target.value)}
                      className="h-8 w-full rounded-md border border-input bg-white px-2 text-xs"
                    >
                      <option value="1 Day">1 Day</option>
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
                    {['To Do', 'In Progress', 'Review', 'Completed'].map((st, idx) => (
                      <React.Fragment key={st}>
                        {idx > 0 && <ArrowRight className="h-3 w-3 text-slate-400" />}
                        <span className="rounded bg-purple-50 border border-purple-200 px-2 py-0.5 font-medium text-[#6222cc]">
                          {st}
                        </span>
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
                      onChange={setAutoAssign}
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
                      checked={allowReassign}
                      onChange={setAllowReassign}
                      ariaLabel="Allow Task Reassignment"
                    />
                    <span className="text-[11px] text-slate-500">
                      Enable reassignment with approval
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
                      onChange={setTimeTracking}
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
                      value={defaultReminder}
                      onChange={(e) => setDefaultReminder(e.target.value)}
                      className="h-8 w-full rounded-md border border-input bg-white px-2 text-xs"
                    >
                      <option value="1 Day Before Due Date">1 Day Before Due Date</option>
                      <option value="12 Hours Before Due Date">12 Hours Before Due Date</option>
                      <option value="On Due Date">On Due Date</option>
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="xl:col-span-7 xl:order-1 border-slate-200/90 shadow-xs">
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#6222cc]" />
                  Task Type Defaults
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setAddTaskOpen(true)}
                    className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Add Task Type
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => toast.info('Import task types CSV')}
                    className="h-8 text-xs"
                  >
                    <Download className="h-3.5 w-3.5 mr-1" />
                    Import
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => toast.success('Task types exported.')}
                    className="h-8 text-xs"
                  >
                    <Upload className="h-3.5 w-3.5 mr-1" />
                    Export
                  </Button>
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
                    value={moduleFilter}
                    onChange={(e) => setModuleFilter(e.target.value)}
                    className="h-8 rounded-md border border-input bg-white px-2.5 text-xs"
                  >
                    <option value="All">Module: All</option>
                    <option value="Workflow">Workflow</option>
                    <option value="Projects">Projects</option>
                    <option value="CRM">CRM</option>
                    <option value="Support">Support</option>
                  </select>
                  <select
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
                          <Checkbox />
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
                      {filteredTaskTypes.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-2">
                            <Checkbox />
                          </td>
                          <td className="py-2.5 px-2 font-semibold text-slate-900 whitespace-nowrap">
                            {t.taskType}
                          </td>
                          <td className="py-2.5 px-2 text-slate-600">{t.module}</td>
                          <td className="py-2.5 px-2 text-slate-700 whitespace-nowrap">
                            {t.defaultOwner}
                          </td>
                          <td className="py-2.5 px-2">
                            <span
                              className={cn(
                                'inline-flex rounded px-2 py-0.5 text-[11px] font-semibold border',
                                PRIORITY_STYLES[t.priority]
                              )}
                            >
                              {t.priority}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-slate-600 whitespace-nowrap">
                            {t.dueIn}
                          </td>
                          <td className="py-2.5 px-2">
                            <span
                              className={cn(
                                'inline-flex rounded px-2 py-0.5 text-[11px] font-semibold',
                                t.sla
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-100 text-slate-500'
                              )}
                            >
                              {t.sla ? 'Yes' : 'No'}
                            </span>
                          </td>
                          <td className="py-2.5 px-2">
                            <StatusPill
                              active={t.active}
                              activeLabel="Active"
                              inactiveLabel="Inactive"
                            />
                          </td>
                          <td className="py-2.5 px-2 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setTaskTypes((prev) =>
                                    prev.map((item) =>
                                      item.id === t.id
                                        ? { ...item, active: !item.active }
                                        : item
                                    )
                                  )
                                }
                                className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                                aria-label={`Toggle ${t.taskType}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setTaskTypes((prev) =>
                                    prev.filter((item) => item.id !== t.id)
                                  );
                                  toast.success(`Removed "${t.taskType}".`);
                                }}
                                className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                                aria-label={`Delete ${t.taskType}`}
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
                    {autoRules.map((r, idx) => (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-2 text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-2 font-semibold text-slate-900">
                          {r.ruleName}
                        </td>
                        <td className="py-2.5 px-2 text-slate-600">{r.triggerEvent}</td>
                        <td className="py-2.5 px-2 text-slate-700">{r.taskToCreate}</td>
                        <td className="py-2.5 px-2 text-slate-600">{r.assignTo}</td>
                        <td className="py-2.5 px-2">
                          <StatusPill active={r.active} activeLabel="Active" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            <Card className="xl:col-span-5 border-slate-200/90 shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Target className="h-4 w-4 text-[#6222cc]" />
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
                      value={statusFlow}
                      onChange={(e) => setStatusFlow(e.target.value)}
                      className="h-8 w-full rounded-md border border-input bg-white px-2 text-xs"
                    >
                      <option value="To Do → In Progress → Review → Completed">
                        To Do &rarr; In Progress &rarr; Review &rarr; Completed
                      </option>
                      <option value="Open → Assigned → Resolved → Closed">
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
                      checked={autoClose}
                      onChange={setAutoClose}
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
                      value={completionCriteria}
                      onChange={(e) => setCompletionCriteria(e.target.value)}
                      className="h-8 w-full rounded-md border border-input bg-white px-2 text-xs"
                    >
                      <option value="All Subtasks Completed">
                        All Subtasks Completed
                      </option>
                      <option value="Assignee Marked Done">
                        Assignee Marked Done
                      </option>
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
                      onChange={setAllowReopen}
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
      ) : (
        <Card className="border-slate-200/90 shadow-xs">
          <CardContent className="p-5 flex items-center justify-between text-xs">
            <span className="text-slate-600">
              Viewing <strong className="text-slate-900">{activeTab}</strong> section.
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setActiveTab('task-defaults')}
            >
              Back to Task Defaults
            </Button>
          </CardContent>
        </Card>
      )}

      <SettingsMasterFooter
        primaryLabel="Save & Publish"
        onPrimary={() => toast.success('Task defaults saved and published.')}
      />

      {/* Add Task Type Modal */}
      <Dialog open={addTaskOpen} onOpenChange={setAddTaskOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Task Type</DialogTitle>
            <DialogDescription>
              Create a default task type configuration for workflows.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddTaskType} className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Task Type *</Label>
              <Input
                value={newTaskType}
                onChange={(e) => setNewTaskType(e.target.value)}
                placeholder="e.g. Compliance Audit"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Module</Label>
                <Input value={newModule} onChange={(e) => setNewModule(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Default Owner</Label>
                <Input value={newOwner} onChange={(e) => setNewOwner(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Priority</Label>
                <select
                  value={newPriority}
                  onChange={(e) =>
                    setNewPriority(e.target.value as TaskTypeDefaultRow['priority'])
                  }
                  className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Normal">Normal</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Due In</Label>
                <Input value={newDueIn} onChange={(e) => setNewDueIn(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddTaskOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Add Task Type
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
              Automatically create a task when a workflow event occurs.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddRule} className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Rule Name *</Label>
              <Input
                value={newRuleName}
                onChange={(e) => setNewRuleName(e.target.value)}
                placeholder="e.g. Create Onboarding Task"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Trigger Event</Label>
              <Input value={newTrigger} onChange={(e) => setNewTrigger(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Task to Create</Label>
                <Input value={newRuleTask} onChange={(e) => setNewRuleTask(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Assign To</Label>
                <Input value={newRuleAssign} onChange={(e) => setNewRuleAssign(e.target.value)} />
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
