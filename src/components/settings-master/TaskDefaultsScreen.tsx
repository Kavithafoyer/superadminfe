'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
  Settings,
  Target,
  Trash2,
  Upload,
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
import { WorkflowTabs } from './SettingsControls';
import {
  useCreateAutoTaskRuleMutation,
  useCreateTaskDefaultMutation,
  useDeleteTaskDefaultMutation,
  useGetAutoTaskRulesWithoutPaginationQuery,
  useGetTaskDefaultsWithoutPaginationQuery,
  useLazyExportAutoTaskRulesQuery,
  useLazyExportTaskDefaultsQuery,
  useUpdateTaskDefaultMutation,
  type TaskDefaultRecord,
} from '@/service/api/taskDefaultsApi';
import { useGetSLAPoliciesWithoutPaginationQuery } from '@/service/api/slaEscalationsApi';

const PRIORITY_STYLES: Record<string, string> = {
  High: 'bg-rose-50 text-rose-700 border-rose-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Normal: 'bg-sky-50 text-sky-700 border-sky-200',
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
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

function parseReminder(label: string): { value: number; unit: string } {
  if (label === '12 Hours Before Due Date') return { value: 12, unit: 'Hours' };
  if (label === 'On Due Date') return { value: 0, unit: 'Days' };
  return { value: 1, unit: 'Days' };
}

function formatReminder(value?: number, unit?: string): string {
  if (value === 0) return 'On Due Date';
  if (value === 12 && unit === 'Hours') return '12 Hours Before Due Date';
  return '1 Day Before Due Date';
}

export function TaskDefaultsScreen() {
  const { data: taskTypes = [], isLoading: tasksLoading } = useGetTaskDefaultsWithoutPaginationQuery();
  const { data: autoRules = [], isLoading: rulesLoading } = useGetAutoTaskRulesWithoutPaginationQuery();
  const { data: slaPolicies = [] } = useGetSLAPoliciesWithoutPaginationQuery();

  const [createTaskDefault, { isLoading: creatingTask }] = useCreateTaskDefaultMutation();
  const [updateTaskDefault, { isLoading: updatingTask }] = useUpdateTaskDefaultMutation();
  const [deleteTaskDefault] = useDeleteTaskDefaultMutation();
  const [createAutoTaskRule, { isLoading: creatingRule }] = useCreateAutoTaskRuleMutation();
  const [triggerExportTasks, { isFetching: exportingTasks }] = useLazyExportTaskDefaultsQuery();
  const [triggerExportRules, { isFetching: exportingRules }] = useLazyExportAutoTaskRulesQuery();

  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);

  const [defaultOwnerType, setDefaultOwnerType] = useState('Role Based');
  const [defaultOwnerRole, setDefaultOwnerRole] = useState('Approver (Role)');
  const [defaultPriority, setDefaultPriority] = useState('High');
  const [defaultDueIn, setDefaultDueIn] = useState('3');
  const [dueUnit, setDueUnit] = useState('Days');
  const [autoAssign, setAutoAssign] = useState(true);
  const [allowReassign, setAllowReassign] = useState(true);
  const [timeTracking, setTimeTracking] = useState(true);
  const [defaultReminder, setDefaultReminder] = useState('1 Day Before Due Date');

  const [statusFlow, setStatusFlow] = useState('To Do → In Progress → Review → Completed');
  const [autoClose, setAutoClose] = useState(true);
  const [completionCriteria, setCompletionCriteria] = useState('All Subtasks Completed');
  const [allowReopen, setAllowReopen] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [newTaskType, setNewTaskType] = useState('');
  const [newTaskCode, setNewTaskCode] = useState('');
  const [newModule, setNewModule] = useState('Workflow');
  const [newOwnerType, setNewOwnerType] = useState('Role Based');
  const [newOwnerRole, setNewOwnerRole] = useState('Approver (Role)');
  const [newPriority, setNewPriority] = useState('High');
  const [newDueIn, setNewDueIn] = useState('3');
  const [newDueUnit, setNewDueUnit] = useState('Days');
  const [newSlaEnabled, setNewSlaEnabled] = useState(true);
  const [newSlaPolicyId, setNewSlaPolicyId] = useState('');

  const [addRuleOpen, setAddRuleOpen] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleCode, setNewRuleCode] = useState('');
  const [newRuleModule, setNewRuleModule] = useState('Procurement');
  const [newTrigger, setNewTrigger] = useState('Approval Initiated');
  const [newCondField, setNewCondField] = useState('Amount');
  const [newCondOp, setNewCondOp] = useState('Greater Than');
  const [newCondVal, setNewCondVal] = useState('100000');
  const [newTaskDefaultId, setNewTaskDefaultId] = useState('');
  const [newRuleTask, setNewRuleTask] = useState('Approval Task');
  const [newAssignType, setNewAssignType] = useState('Role Based');
  const [newAssignRole, setNewAssignRole] = useState('Department Manager');
  const [newRulePriority, setNewRulePriority] = useState('High');

  const selectedTask = taskTypes.find((t) => t.id === selectedTaskId) ?? taskTypes[0] ?? null;

  const filteredTaskTypes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return taskTypes.filter((t) => {
      if (moduleFilter !== 'All' && t.Module !== moduleFilter) return false;
      if (statusFilter === 'Active' && t.Status !== 'Active') return false;
      if (statusFilter === 'Inactive' && t.Status === 'Active') return false;
      if (!q) return true;
      return (
        t.Task_Type.toLowerCase().includes(q) ||
        t.Task_Code.toLowerCase().includes(q) ||
        t.Module.toLowerCase().includes(q) ||
        t.Default_Owner_Role.toLowerCase().includes(q)
      );
    });
  }, [taskTypes, searchQuery, moduleFilter, statusFilter]);

  function selectTaskForEdit(t: TaskDefaultRecord) {
    setSelectedTaskId(t.id);
    setDefaultOwnerType(t.Default_Owner_Type || 'Role Based');
    setDefaultOwnerRole(t.Default_Owner_Role || 'Approver (Role)');
    setDefaultPriority(t.Default_Priority || 'High');
    setDefaultDueIn(String(t.Default_Due_In || 3));
    setDueUnit(t.Due_Unit || 'Days');
    setAutoAssign(Boolean(t.Auto_Assign_On_Creation));
    setAllowReassign(Boolean(t.Allow_Task_Reassignment));
    setTimeTracking(Boolean(t.Time_Tracking));
    setDefaultReminder(formatReminder(t.Default_Reminder_Value, t.Default_Reminder_Unit));
    if (Array.isArray(t.Default_Status_Flow) && t.Default_Status_Flow.length > 0) {
      setStatusFlow(t.Default_Status_Flow.join(' → '));
    }
    setAutoClose(Boolean(t.Auto_Close_Task));
    setCompletionCriteria(t.Completion_Criteria || 'All Subtasks Completed');
    setAllowReopen(Boolean(t.Allow_Reopen));
  }

  async function handleAddTaskType(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskType.trim()) {
      toast.error('Task Type is required.');
      return;
    }
    const reminder = parseReminder(defaultReminder);
    const slaId = Number(newSlaPolicyId || slaPolicies[0]?.id);
    try {
      const created = await createTaskDefault({
        Organization_Id: getOrganizationId(),
        Task_Type: newTaskType.trim(),
        Task_Code:
          newTaskCode.trim() ||
          `TASK_${newTaskType.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 12)}`,
        Module: newModule.trim() || 'Workflow',
        Default_Owner_Type: newOwnerType,
        Default_Owner_Role: newOwnerRole.trim() || 'Approver (Role)',
        Default_Priority: newPriority,
        Default_Due_In: Number(newDueIn) || 3,
        Due_Unit: newDueUnit,
        SLA_Enabled: newSlaEnabled,
        SLA_Policy_Id: Number.isFinite(slaId) && slaId > 0 ? slaId : null,
        Default_Status_Flow: statusFlow.split(' → ').map((s) => s.trim()).filter(Boolean),
        Auto_Assign_On_Creation: autoAssign,
        Allow_Task_Reassignment: allowReassign,
        Time_Tracking: timeTracking,
        Default_Reminder_Value: reminder.value,
        Default_Reminder_Unit: reminder.unit,
        Auto_Close_Task: autoClose,
        Completion_Criteria: completionCriteria,
        Allow_Reopen: allowReopen,
        Status: 'Active',
      }).unwrap();
      if (created?.id) setSelectedTaskId(created.id);
      setAddTaskOpen(false);
      setNewTaskType('');
      setNewTaskCode('');
      toast.success(`Task type "${newTaskType.trim()}" created.`);
    } catch {
      toast.error('Failed to create task default.');
    }
  }

  async function handleUpdateSelectedTask() {
    if (!selectedTask) {
      toast.error('Select or create a task type first.');
      return;
    }
    const reminder = parseReminder(defaultReminder);
    try {
      await updateTaskDefault({
        id: selectedTask.id,
        Default_Owner_Type: defaultOwnerType,
        Default_Owner_Role: defaultOwnerRole,
        Default_Priority: defaultPriority,
        Default_Due_In: Number(defaultDueIn) || 3,
        Due_Unit: dueUnit,
        Default_Status_Flow: statusFlow.split(' → ').map((s) => s.trim()).filter(Boolean),
        Auto_Assign_On_Creation: autoAssign,
        Allow_Task_Reassignment: allowReassign,
        Time_Tracking: timeTracking,
        Default_Reminder_Value: reminder.value,
        Default_Reminder_Unit: reminder.unit,
        Auto_Close_Task: autoClose,
        Completion_Criteria: completionCriteria,
        Allow_Reopen: allowReopen,
      }).unwrap();
      toast.success(`Updated "${selectedTask.Task_Type}".`);
    } catch {
      toast.error('Failed to update task default.');
    }
  }

  async function handleDeleteTask(t: TaskDefaultRecord) {
    try {
      await deleteTaskDefault(t.id).unwrap();
      if (selectedTaskId === t.id) setSelectedTaskId(null);
      toast.success(`Deleted "${t.Task_Type}".`);
    } catch {
      toast.error('Failed to delete task default.');
    }
  }

  async function handleAddRule(e: React.FormEvent) {
    e.preventDefault();
    if (!newRuleName.trim()) {
      toast.error('Rule Name is required.');
      return;
    }
    const taskDefaultId = Number(newTaskDefaultId || taskTypes[0]?.id);
    const linkedTask = taskTypes.find((t) => t.id === taskDefaultId);
    try {
      await createAutoTaskRule({
        Organization_Id: getOrganizationId(),
        Rule_Name: newRuleName.trim(),
        Rule_Code:
          newRuleCode.trim() ||
          `ATR_${newRuleName.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 12)}`,
        Module: newRuleModule.trim() || 'Procurement',
        Trigger_Event: newTrigger.trim() || 'Approval Initiated',
        Conditions: newCondField.trim()
          ? [
              {
                field: newCondField.trim(),
                operator: newCondOp,
                value: Number.isFinite(Number(newCondVal)) && newCondVal.trim() !== ''
                  ? Number(newCondVal)
                  : newCondVal,
              },
            ]
          : [],
        TaskDefault_Id: Number.isFinite(taskDefaultId) && taskDefaultId > 0 ? taskDefaultId : null,
        Task_To_Create: newRuleTask.trim() || linkedTask?.Task_Type || 'Approval Task',
        Assign_To_Type: newAssignType,
        Assign_To_Role: newAssignRole.trim() || 'Department Manager',
        Priority: newRulePriority,
        Status: 'Active',
      }).unwrap();
      setAddRuleOpen(false);
      setNewRuleName('');
      setNewRuleCode('');
      toast.success(`Auto task rule "${newRuleName.trim()}" created.`);
    } catch {
      toast.error('Failed to create auto task rule.');
    }
  }

  async function handleExport(kind: 'tasks' | 'rules') {
    try {
      const data =
        kind === 'tasks'
          ? await triggerExportTasks().unwrap()
          : await triggerExportRules().unwrap();
      downloadJson(data, kind === 'tasks' ? 'task-defaults-export.json' : 'auto-task-rules-export.json');
      toast.success(`Exported ${kind === 'tasks' ? 'task defaults' : 'auto task rules'}.`);
    } catch {
      toast.error(`Failed to export ${kind === 'tasks' ? 'task defaults' : 'auto task rules'}.`);
    }
  }

  const flowSteps = statusFlow.split(' → ').map((s) => s.trim()).filter(Boolean);

  return (
    <div className="space-y-5 pb-8">
      <SettingsMasterHeader
        breadcrumbs={['Task Defaults']}
        icon={ClipboardList}
        title="Task Defaults"
        subtitle="Define default task types, parameters, SLAs, assignments and automation rules for workflows."
      />

      <WorkflowTabs active="task-defaults" />

      {/* 5 Dynamic Pastel KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <MasterKpiCard icon={ClipboardList} value={taskTypes.length} label="Task Types" tone="purple" />
        <MasterKpiCard icon={Zap} value={autoRules.length} label="Auto Task Rules" tone="green" />
        <MasterKpiCard icon={Clock} value={taskTypes.filter((t) => t.SLA_Enabled).length} label="SLA Enabled" tone="amber" />
        <MasterKpiCard icon={Layers} value={taskTypes.filter((t) => t.Auto_Assign_On_Creation).length} label="Auto-Assigned" tone="sky" />
        <MasterKpiCard icon={CheckCircle2} value={taskTypes.filter((t) => t.Status === 'Active').length} label="Active Task Types" tone="rose" />
      </div>

      <div className="space-y-5">
        {/* Middle Split: Task Type Defaults (Left List) + Default Task Settings (Right Form) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <Card className="xl:col-span-5 xl:order-2 border-slate-200/90 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-[#6222cc]" />
                  Default Task Settings
                </span>
                {selectedTask && (
                  <span className="text-[11px] font-medium text-[#6222cc]">
                    #{selectedTask.id} {selectedTask.Task_Type}
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Owner Type
                </Label>
                <div className="col-span-7">
                  <select
                    aria-label="Default Owner Type"
                    value={defaultOwnerType}
                    onChange={(e) => setDefaultOwnerType(e.target.value)}
                    className="h-8 w-full rounded-md border border-input bg-white px-2 text-xs"
                  >
                    <option value="Role Based">Role Based</option>
                    <option value="Direct Reporting Manager">Direct Reporting Manager</option>
                    <option value="Initiator">Initiator</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Default Owner Role
                </Label>
                <div className="col-span-7">
                  <Input
                    aria-label="Default Owner Role"
                    value={defaultOwnerRole}
                    onChange={(e) => setDefaultOwnerRole(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Default Priority
                </Label>
                <div className="col-span-7">
                  <select
                    aria-label="Default Priority"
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
                <div className="col-span-7 grid grid-cols-2 gap-1.5">
                  <Input
                    aria-label="Default Due In"
                    type="number"
                    min={1}
                    value={defaultDueIn}
                    onChange={(e) => setDefaultDueIn(e.target.value)}
                    className="h-8 text-xs"
                  />
                  <select
                    aria-label="Due Unit"
                    value={dueUnit}
                    onChange={(e) => setDueUnit(e.target.value)}
                    className="h-8 rounded-md border border-input bg-white px-2 text-xs"
                  >
                    <option value="Minutes">Minutes</option>
                    <option value="Hours">Hours</option>
                    <option value="Days">Days</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Default Status Flow <span className="text-rose-500">*</span>
                </Label>
                <div className="col-span-7 flex flex-wrap items-center gap-1 text-[11px]">
                  {flowSteps.map((st, idx) => (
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
                  <ToggleSwitch checked={autoAssign} onChange={setAutoAssign} ariaLabel="Auto Assign on Creation" />
                  <span className="text-[11px] text-slate-500">Assign to initiator or mapped role</span>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Allow Task Reassignment
                </Label>
                <div className="col-span-7 flex items-center gap-2">
                  <ToggleSwitch checked={allowReassign} onChange={setAllowReassign} ariaLabel="Allow Task Reassignment" />
                  <span className="text-[11px] text-slate-500">Enable reassignment with approval</span>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Time Tracking
                </Label>
                <div className="col-span-7 flex items-center gap-2">
                  <ToggleSwitch checked={timeTracking} onChange={setTimeTracking} ariaLabel="Time Tracking" />
                  <span className="text-[11px] text-slate-500">Enable effort logging (Planned vs Actual)</span>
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
                Task Type Defaults ({taskTypes.length})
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
                  disabled={exportingTasks}
                  onClick={() => handleExport('tasks')}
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
                    placeholder="Search by task type, code or module..."
                    className="pl-8 h-8 text-xs"
                  />
                </div>
                <select
                  aria-label="Filter by Module"
                  value={moduleFilter}
                  onChange={(e) => setModuleFilter(e.target.value)}
                  className="h-8 rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  <option value="All">Module: All</option>
                  {Array.from(new Set(taskTypes.map((t) => t.Module).filter(Boolean))).map((mod) => (
                    <option key={mod} value={mod}>{mod}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter by Status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-8 rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  <option value="All">Status: All</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              {tasksLoading ? (
                <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading task defaults...
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-2 px-2 w-7"><Checkbox /></th>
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
                        <tr
                          key={t.id}
                          className={cn(
                            'hover:bg-slate-50/70',
                            selectedTask?.id === t.id && 'bg-purple-50/50',
                          )}
                        >
                          <td className="py-2.5 px-2"><Checkbox /></td>
                          <td className="py-2.5 px-2 font-semibold text-slate-900 whitespace-nowrap">
                            {t.Task_Type}
                          </td>
                          <td className="py-2.5 px-2 text-slate-600">{t.Module}</td>
                          <td className="py-2.5 px-2 text-slate-700 whitespace-nowrap">
                            {t.Default_Owner_Role}
                          </td>
                          <td className="py-2.5 px-2">
                            <span
                              className={cn(
                                'inline-flex rounded px-2 py-0.5 text-[11px] font-semibold border',
                                PRIORITY_STYLES[t.Default_Priority] ?? PRIORITY_STYLES.Medium,
                              )}
                            >
                              {t.Default_Priority}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-slate-600 whitespace-nowrap">
                            {t.Default_Due_In} {t.Due_Unit}
                          </td>
                          <td className="py-2.5 px-2">
                            <span
                              className={cn(
                                'inline-flex rounded px-2 py-0.5 text-[11px] font-semibold',
                                t.SLA_Enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500',
                              )}
                            >
                              {t.SLA_Enabled ? 'Yes' : 'No'}
                            </span>
                          </td>
                          <td className="py-2.5 px-2">
                            <StatusPill active={t.Status === 'Active'} activeLabel="Active" inactiveLabel="Inactive" />
                          </td>
                          <td className="py-2.5 px-2 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => selectTaskForEdit(t)}
                                className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                                aria-label={`Edit ${t.Task_Type}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTask(t)}
                                className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                                aria-label={`Delete ${t.Task_Type}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {!filteredTaskTypes.length && (
                        <tr>
                          <td colSpan={9} className="py-6 text-center text-slate-500">
                            No task defaults found. Click Add Task Type to create one.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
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
                  Auto Task Rules ({autoRules.length})
                </CardTitle>
                <p className="text-[11px] text-slate-500">
                  Automatically create and manage tasks based on events and conditions.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setNewTaskDefaultId(taskTypes[0]?.id ? String(taskTypes[0].id) : '');
                    setAddRuleOpen(true);
                  }}
                  className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Add Rule
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={exportingRules}
                  onClick={() => handleExport('rules')}
                  className="h-8 text-xs"
                >
                  <Upload className="h-3.5 w-3.5 mr-1" />
                  Export
                </Button>
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {rulesLoading ? (
                <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading auto task rules...
                </div>
              ) : (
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
                        <td className="py-2.5 px-2 font-semibold text-slate-900">{r.Rule_Name}</td>
                        <td className="py-2.5 px-2 text-slate-600">{r.Trigger_Event}</td>
                        <td className="py-2.5 px-2 text-slate-700">{r.Task_To_Create}</td>
                        <td className="py-2.5 px-2 text-slate-600">{r.Assign_To_Role}</td>
                        <td className="py-2.5 px-2">
                          <StatusPill active={r.Status === 'Active'} activeLabel="Active" inactiveLabel="Inactive" />
                        </td>
                      </tr>
                    ))}
                    {!autoRules.length && (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-500">
                          No auto task rules found. Click Add Rule to create one.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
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
                    aria-label="Default Status Flow"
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
                  <ToggleSwitch checked={autoClose} onChange={setAutoClose} ariaLabel="Auto Close Task" />
                  <span className="text-[11px] text-slate-500">Close task automatically on approval/completion</span>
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
                    onChange={(e) => setCompletionCriteria(e.target.value)}
                    className="h-8 w-full rounded-md border border-input bg-white px-2 text-xs"
                  >
                    <option value="All Subtasks Completed">All Subtasks Completed</option>
                    <option value="Assignee Marked Done">Assignee Marked Done</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <Label className="col-span-5 font-semibold text-slate-700">
                  Allow Reopen
                </Label>
                <div className="col-span-7 flex items-center gap-2">
                  <ToggleSwitch checked={allowReopen} onChange={setAllowReopen} ariaLabel="Allow Reopen" />
                  <span className="text-[11px] text-slate-500">Allow reopening of completed tasks</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <SettingsMasterFooter
        primaryLabel={updatingTask ? 'Saving...' : 'Save & Publish'}
        onPrimary={handleUpdateSelectedTask}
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
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Task Type *</Label>
                <Input
                  value={newTaskType}
                  onChange={(e) => setNewTaskType(e.target.value)}
                  placeholder="Approval Task"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Task Code</Label>
                <Input
                  value={newTaskCode}
                  onChange={(e) => setNewTaskCode(e.target.value)}
                  placeholder="TASK_APPR"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Module</Label>
                <Input value={newModule} onChange={(e) => setNewModule(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Owner Type</Label>
                <Input value={newOwnerType} onChange={(e) => setNewOwnerType(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Default Owner Role</Label>
                <Input value={newOwnerRole} onChange={(e) => setNewOwnerRole(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Priority</Label>
                <select
                  aria-label="New Task Priority"
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Normal">Normal</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Due In</Label>
                <Input type="number" min={1} value={newDueIn} onChange={(e) => setNewDueIn(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Unit</Label>
                <select
                  aria-label="New Task Due Unit"
                  value={newDueUnit}
                  onChange={(e) => setNewDueUnit(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-white px-2 text-sm"
                >
                  <option value="Minutes">Minutes</option>
                  <option value="Hours">Hours</option>
                  <option value="Days">Days</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">SLA Policy</Label>
                {slaPolicies.length > 0 ? (
                  <select
                    aria-label="SLA Policy"
                    value={newSlaPolicyId || String(slaPolicies[0].id)}
                    onChange={(e) => setNewSlaPolicyId(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-white px-2 text-xs"
                  >
                    {slaPolicies.map((p) => (
                      <option key={p.id} value={p.id}>{p.Policy_Name}</option>
                    ))}
                  </select>
                ) : (
                  <Input
                    type="number"
                    placeholder="SLA ID"
                    value={newSlaPolicyId}
                    onChange={(e) => setNewSlaPolicyId(e.target.value)}
                  />
                )}
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold">
              <Checkbox checked={newSlaEnabled} onCheckedChange={(on) => setNewSlaEnabled(Boolean(on))} />
              SLA Enabled
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddTaskOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creatingTask} className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                {creatingTask ? 'Creating...' : 'Add Task Type'}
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
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Rule Name *</Label>
                <Input
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  placeholder="Create Approval Review Task"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Rule Code</Label>
                <Input
                  value={newRuleCode}
                  onChange={(e) => setNewRuleCode(e.target.value)}
                  placeholder="ATR_APPR_REV"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Module</Label>
                <Input value={newRuleModule} onChange={(e) => setNewRuleModule(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Trigger Event</Label>
                <Input value={newTrigger} onChange={(e) => setNewTrigger(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Condition Field</Label>
                <Input value={newCondField} onChange={(e) => setNewCondField(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Operator</Label>
                <Input value={newCondOp} onChange={(e) => setNewCondOp(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Value</Label>
                <Input value={newCondVal} onChange={(e) => setNewCondVal(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Task Default</Label>
                {taskTypes.length > 0 ? (
                  <select
                    aria-label="Task Default"
                    value={newTaskDefaultId || String(taskTypes[0].id)}
                    onChange={(e) => {
                      setNewTaskDefaultId(e.target.value);
                      const found = taskTypes.find((t) => String(t.id) === e.target.value);
                      if (found) setNewRuleTask(found.Task_Type);
                    }}
                    className="h-9 w-full rounded-md border border-input bg-white px-2 text-xs"
                  >
                    {taskTypes.map((t) => (
                      <option key={t.id} value={t.id}>{t.Task_Type}</option>
                    ))}
                  </select>
                ) : (
                  <Input
                    type="number"
                    placeholder="TaskDefault ID"
                    value={newTaskDefaultId}
                    onChange={(e) => setNewTaskDefaultId(e.target.value)}
                  />
                )}
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Task to Create</Label>
                <Input value={newRuleTask} onChange={(e) => setNewRuleTask(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Assign Type</Label>
                <Input value={newAssignType} onChange={(e) => setNewAssignType(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Assign Role</Label>
                <Input value={newAssignRole} onChange={(e) => setNewAssignRole(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Priority</Label>
                <select
                  aria-label="Rule Priority"
                  value={newRulePriority}
                  onChange={(e) => setNewRulePriority(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-white px-2 text-xs"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Normal">Normal</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddRuleOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creatingRule} className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                {creatingRule ? 'Creating...' : 'Add Rule'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
