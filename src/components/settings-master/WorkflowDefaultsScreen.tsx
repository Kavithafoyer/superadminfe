'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  GitBranch,
  Layers,
  Plus,
  Settings,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { useGetWorkflowTemplatesWithoutPaginationQuery } from '@/service/api/workflowTemplatesApi';
import { useGetSLAPoliciesWithoutPaginationQuery } from '@/service/api/slaEscalationsApi';

interface ApprovalRuleRow {
  id: string;
  name: string;
  applicableFor: string;
  flow: string;
  active: boolean;
}

interface TaskDefaultRow {
  id: string;
  type: string;
  owner: string;
  dueIn: string;
  priority: 'High' | 'Medium' | 'Normal';
}


const INITIAL_RULES: ApprovalRuleRow[] = [
  { id: 'r-1', name: 'Purchase Approval', applicableFor: 'Procurement', flow: 'Manager → Finance', active: true },
  { id: 'r-2', name: 'Leave Approval', applicableFor: 'HR', flow: 'Reporting Manager → HR', active: true },
  { id: 'r-3', name: 'Discount Approval', applicableFor: 'Sales', flow: 'Sales Head → MD', active: true },
];

const INITIAL_TASKS: TaskDefaultRow[] = [
  { id: 't-1', type: 'Approval Task', owner: 'Approver (Role)', dueIn: '3 Days', priority: 'High' },
  { id: 't-2', type: 'Review Task', owner: 'Assigned User', dueIn: '2 Days', priority: 'Medium' },
  { id: 't-3', type: 'Implementation Task', owner: 'Project Manager', dueIn: '5 Days', priority: 'Normal' },
];

const PRIORITY_STYLES: Record<TaskDefaultRow['priority'], string> = {
  High: 'bg-rose-50 text-rose-700 border-rose-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Normal: 'bg-sky-50 text-sky-700 border-sky-200',
};

export function WorkflowDefaultsScreen() {
  const { data: apiTemplates = [] } = useGetWorkflowTemplatesWithoutPaginationQuery();
  const { data: apiSlas = [] } = useGetSLAPoliciesWithoutPaginationQuery();

  const [defaultWorkflow, setDefaultWorkflow] = useState('Standard Approval Workflow');
  const [defaultAssignee, setDefaultAssignee] = useState('Role Based (e.g., Manager)');
  const [approvalMode, setApprovalMode] = useState<'Sequential' | 'Parallel' | 'Conditional'>('Sequential');
  const [autoStart, setAutoStart] = useState(true);
  const [autoTask, setAutoTask] = useState(true);
  const [defaultSla, setDefaultSla] = useState('Standard SLA (3 Working Days)');
  const [reminderBefore, setReminderBefore] = useState('1 Day');
  const [escalationAfter, setEscalationAfter] = useState('To Next Level Manager');

  const [rules, setRules] = useState<ApprovalRuleRow[]>(INITIAL_RULES);
  const [tasks, setTasks] = useState<TaskDefaultRow[]>(INITIAL_TASKS);

  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleApp, setNewRuleApp] = useState('Procurement');
  const [newRuleFlow, setNewRuleFlow] = useState('Manager → Finance');

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [newTaskType, setNewTaskType] = useState('');
  const [newTaskOwner, setNewTaskOwner] = useState('Approver (Role)');
  const [newTaskDue, setNewTaskDue] = useState('3 Days');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskDefaultRow['priority']>('High');

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName.trim()) {
      toast.error('Rule Name is required.');
      return;
    }
    setRules((prev) => [
      ...prev,
      {
        id: `r-${Date.now()}`,
        name: newRuleName.trim(),
        applicableFor: newRuleApp,
        flow: newRuleFlow,
        active: true,
      },
    ]);
    setRuleModalOpen(false);
    setNewRuleName('');
    toast.success(`Approval rule "${newRuleName.trim()}" added.`);
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskType.trim()) {
      toast.error('Task Type is required.');
      return;
    }
    setTasks((prev) => [
      ...prev,
      {
        id: `t-${Date.now()}`,
        type: newTaskType.trim(),
        owner: newTaskOwner,
        dueIn: newTaskDue,
        priority: newTaskPriority,
      },
    ]);
    setTaskModalOpen(false);
    setNewTaskType('');
    toast.success(`Task default "${newTaskType.trim()}" added.`);
  };

  return (
    <div className="space-y-5 pb-8">
      <SettingsMasterHeader
        breadcrumbs={['Workflow Defaults']}
        icon={GitBranch}
        title="Workflow Defaults"
        subtitle="Define common workflow settings, approval rules, assignments and automation defaults across the platform."
      />

      <WorkflowTabs active="workflow-defaults" />

      {/* 6 Pastel KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <MasterKpiCard icon={Layers} value={12} label="Workflow Templates" tone="purple" />
        <MasterKpiCard icon={CheckCircle2} value={rules.length + 23} label="Approval Rules" tone="green" />
        <MasterKpiCard icon={ClipboardList} value={tasks.length + 15} label="Task Defaults" tone="amber" />
        <MasterKpiCard icon={Users} value={9} label="Assignment Rules" tone="sky" />
        <MasterKpiCard icon={Bell} value={14} label="Notifications" tone="indigo" />
        <MasterKpiCard icon={ShieldCheck} value={6} label="SLA Policies" tone="rose" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Right Column: Default Workflow Settings (Form) */}
        <Card className="xl:col-span-5 xl:order-2 border-slate-200/90 shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Settings className="h-4 w-4 text-[#6222cc]" />
              Default Workflow Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3.5 text-xs">
            <div className="grid grid-cols-12 gap-2 items-center">
              <Label className="col-span-5 font-semibold text-slate-700">
                Default Workflow
              </Label>
              <div className="col-span-7">
                <select
                  aria-label="Default Workflow"
                  value={defaultWorkflow}
                  onChange={(e) => setDefaultWorkflow(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  {apiTemplates.length > 0 ? (
                    apiTemplates.map((tpl) => (
                      <option key={tpl.id} value={tpl.Template_Name}>
                        {tpl.Template_Name}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="Standard Approval Workflow">Standard Approval Workflow</option>
                      <option value="Multi-Level Enterprise Approval">Multi-Level Enterprise Approval</option>
                      <option value="Fast-Track Review">Fast-Track Review</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            <div id="assignment-rules" className="grid grid-cols-12 gap-2 items-center">
              <Label className="col-span-5 font-semibold text-slate-700">
                Default Assignee
              </Label>
              <div className="col-span-7">
                <select
                  value={defaultAssignee}
                  onChange={(e) => setDefaultAssignee(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  <option value="Role Based (e.g., Manager)">Role Based (e.g., Manager)</option>
                  <option value="Direct Reporting Manager">Direct Reporting Manager</option>
                  <option value="Department Head">Department Head</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-center">
              <Label className="col-span-5 font-semibold text-slate-700">
                Approval Mode
              </Label>
              <div className="col-span-7 flex flex-wrap items-center gap-3">
                {(['Sequential', 'Parallel', 'Conditional'] as const).map((mode) => (
                  <label
                    key={mode}
                    className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="approvalMode"
                      checked={approvalMode === mode}
                      onChange={() => setApprovalMode(mode)}
                      className="h-3.5 w-3.5 accent-[#6222cc]"
                    />
                    <span>{mode}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-center">
              <Label className="col-span-5 font-semibold text-slate-700">
                Auto Start Workflow
              </Label>
              <div className="col-span-7 flex items-center gap-2.5">
                <ToggleSwitch
                  checked={autoStart}
                  onChange={setAutoStart}
                  ariaLabel="Auto Start Workflow"
                />
                <span className="text-[11px] text-slate-500">
                  Start workflow automatically on record creation
                </span>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-center">
              <Label className="col-span-5 font-semibold text-slate-700">
                Auto Task Creation
              </Label>
              <div className="col-span-7 flex items-center gap-2.5">
                <ToggleSwitch
                  checked={autoTask}
                  onChange={setAutoTask}
                  ariaLabel="Auto Task Creation"
                />
                <span className="text-[11px] text-slate-500">
                  Create tasks for each workflow stage
                </span>
              </div>
            </div>

            <div id="slas" className="grid grid-cols-12 gap-2 items-center">
              <Label className="col-span-5 font-semibold text-slate-700">
                Default SLA
              </Label>
              <div className="col-span-7">
                <select
                  aria-label="Default SLA"
                  value={defaultSla}
                  onChange={(e) => setDefaultSla(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  {apiSlas.length > 0 ? (
                    apiSlas.map((sla) => (
                      <option key={sla.id} value={sla.Policy_Name}>
                        {sla.Policy_Name}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="Standard SLA (3 Working Days)">Standard SLA (3 Working Days)</option>
                      <option value="Express SLA (1 Working Day)">Express SLA (1 Working Day)</option>
                      <option value="Extended SLA (5 Working Days)">Extended SLA (5 Working Days)</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-center">
              <Label className="col-span-5 font-semibold text-slate-700">
                Reminder (Before Due)
              </Label>
              <div className="col-span-7">
                <select
                  value={reminderBefore}
                  onChange={(e) => setReminderBefore(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  <option value="1 Day">1 Day</option>
                  <option value="12 Hours">12 Hours</option>
                  <option value="2 Days">2 Days</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 items-center">
              <Label className="col-span-5 font-semibold text-slate-700">
                Escalation (After Due)
              </Label>
              <div className="col-span-7">
                <select
                  value={escalationAfter}
                  onChange={(e) => setEscalationAfter(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  <option value="To Next Level Manager">To Next Level Manager</option>
                  <option value="To Department Head">To Department Head</option>
                  <option value="To Tenant Admin">To Tenant Admin</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Left Column: Preview + Approval Rules & Task Defaults (Lists) */}
        <div className="xl:col-span-7 xl:order-1 space-y-5">
          {/* Workflow Preview */}
          <Card className="border-slate-200/90 shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-[#6222cc]" />
                Workflow Preview - {defaultWorkflow}
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto pb-4">
              <div className="flex items-center gap-2 min-w-[540px] py-2">
                <div className="rounded-xl border border-purple-200 bg-purple-50 px-3 py-2.5 text-center text-[11px] font-bold text-[#6222cc]">
                  Create Request
                </div>
                <ArrowRight className="h-4 w-4 text-[#6222cc] shrink-0" />
                <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-center text-[11px] font-bold text-sky-700">
                  Manager Approval
                </div>
                <ArrowRight className="h-4 w-4 text-[#6222cc] shrink-0" />
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-center text-[11px] font-bold text-amber-700">
                  Department Head Approval
                </div>
                <ArrowRight className="h-4 w-4 text-[#6222cc] shrink-0" />
                <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-center text-[11px] font-bold text-indigo-700">
                  Final Approval
                </div>
                <ArrowRight className="h-4 w-4 text-[#6222cc] shrink-0" />
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approved (Complete)
                  </div>
                  <div className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700">
                    <XCircle className="h-3.5 w-3.5" />
                    Rejected (With Remarks)
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Approval Rules & Task Defaults */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card id="approval-rules" className="border-slate-200/90 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-bold text-slate-900">
                  Approval Rules (Default)
                </CardTitle>
                <div className="flex items-center gap-1.5">
                  <Link
                    href="/settings-master/approval-rules"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-[#6222cc] hover:bg-purple-50"
                  >
                    Open Form <ExternalLink className="h-3 w-3" />
                  </Link>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setRuleModalOpen(true)}
                    className="h-7 bg-[#6222cc] hover:bg-[#521bb0] text-white text-[11px]"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Add Rule
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-[11px] text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-1.5 px-1.5">#</th>
                      <th className="py-1.5 px-1.5">Rule Name</th>
                      <th className="py-1.5 px-1.5">Applicable For</th>
                      <th className="py-1.5 px-1.5">Approval Flow</th>
                      <th className="py-1.5 px-1.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rules.map((r, idx) => (
                      <tr key={r.id}>
                        <td className="py-2 px-1.5 text-slate-500">{idx + 1}</td>
                        <td className="py-2 px-1.5 font-semibold text-slate-900">{r.name}</td>
                        <td className="py-2 px-1.5 text-slate-600">{r.applicableFor}</td>
                        <td className="py-2 px-1.5 text-slate-600">{r.flow}</td>
                        <td className="py-2 px-1.5">
                          <StatusPill active={r.active} activeLabel="Active" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-bold text-slate-900">
                  Task Defaults
                </CardTitle>
                <div className="flex items-center gap-1.5">
                  <Link
                    href="/settings-master/task-defaults"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-[#6222cc] hover:bg-purple-50"
                  >
                    Open Form <ExternalLink className="h-3 w-3" />
                  </Link>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setTaskModalOpen(true)}
                    className="h-7 bg-[#6222cc] hover:bg-[#521bb0] text-white text-[11px]"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Add Task
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-[11px] text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-1.5 px-1.5">#</th>
                      <th className="py-1.5 px-1.5">Task Type</th>
                      <th className="py-1.5 px-1.5">Default Owner</th>
                      <th className="py-1.5 px-1.5">Due In</th>
                      <th className="py-1.5 px-1.5">Priority</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tasks.map((t, idx) => (
                      <tr key={t.id}>
                        <td className="py-2 px-1.5 text-slate-500">{idx + 1}</td>
                        <td className="py-2 px-1.5 font-semibold text-slate-900">{t.type}</td>
                        <td className="py-2 px-1.5 text-slate-600">{t.owner}</td>
                        <td className="py-2 px-1.5 text-slate-600">{t.dueIn}</td>
                        <td className="py-2 px-1.5">
                          <span
                            className={cn(
                              'inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold border',
                              PRIORITY_STYLES[t.priority]
                            )}
                          >
                            {t.priority}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Connected Workflow Modules Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            title: 'Assignment Rules',
            description: `Default assignee: ${defaultAssignee}. Configure round-robin, load-balanced, and role-based routing rules.`,
            href: '/settings-master/assignment-rules',
            icon: Users,
            tone: 'bg-sky-50 text-sky-700 border-sky-200',
          },
          {
            title: 'Notifications',
            description: 'Configure notification events, workflows, conditions, recipients, templates, and bell inbox alerts.',
            href: '/settings-master/notifications',
            icon: Bell,
            tone: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          },
          {
            title: 'SLAs & Escalations',
            description: `Active target: ${defaultSla}. Escalation: ${escalationAfter}. Define response/resolution SLAs and L1–L3 matrices.`,
            href: '/settings-master/slas-escalations',
            icon: Clock,
            tone: 'bg-rose-50 text-rose-700 border-rose-200',
          },
          {
            title: 'Workflow Templates',
            description: `Current template: ${defaultWorkflow} (${approvalMode}). Design multi-stage reusable workflow templates.`,
            href: '/settings-master/workflow-templates',
            icon: Layers,
            tone: 'bg-purple-50 text-[#6222cc] border-purple-200',
          },
        ].map(({ title, description, href, icon: Icon, tone }) => (
          <Card key={title} className="border-slate-200/90 shadow-xs flex flex-col justify-between">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold text-slate-900 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <span className={cn('inline-flex h-7 w-7 items-center justify-center rounded-lg border', tone)}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  {title}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-[11px] text-slate-600 flex-1 flex flex-col justify-between">
              <p>{description}</p>
              <Link
                href={href}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#6222cc] hover:bg-purple-50 transition-colors"
              >
                Configure {title} <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>

      <SettingsMasterFooter
        primaryLabel="Save & Publish"
        onPrimary={() => toast.success('Workflow defaults saved and published.')}
      />

      {/* Add Rule Modal */}
      <Dialog open={ruleModalOpen} onOpenChange={setRuleModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Default Approval Rule</DialogTitle>
            <DialogDescription>
              Define a reusable approval chain for a business module.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddRule} className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Rule Name *</Label>
              <Input
                value={newRuleName}
                onChange={(e) => setNewRuleName(e.target.value)}
                placeholder="e.g. Expense Approval"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Applicable For</Label>
              <Input value={newRuleApp} onChange={(e) => setNewRuleApp(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Approval Flow</Label>
              <Input value={newRuleFlow} onChange={(e) => setNewRuleFlow(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRuleModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Add Rule
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Task Modal */}
      <Dialog open={taskModalOpen} onOpenChange={setTaskModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Task Default</DialogTitle>
            <DialogDescription>
              Configure default owner, SLA, and priority for auto-generated tasks.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddTask} className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Task Type *</Label>
              <Input
                value={newTaskType}
                onChange={(e) => setNewTaskType(e.target.value)}
                placeholder="e.g. Compliance Check"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Default Owner</Label>
                <Input value={newTaskOwner} onChange={(e) => setNewTaskOwner(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Due In</Label>
                <Input value={newTaskDue} onChange={(e) => setNewTaskDue(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Priority</Label>
              <select
                value={newTaskPriority}
                onChange={(e) =>
                  setNewTaskPriority(e.target.value as TaskDefaultRow['priority'])
                }
                className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Normal">Normal</option>
              </select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTaskModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Add Task
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
