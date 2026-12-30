'use client';

import React, { useState, useMemo } from 'react';
import {
  GitBranch,
  CheckCircle2,
  Layers,
  Clock,
  XCircle,
  RefreshCw,
  Search,
  Plus,
  Pencil,
  Copy,
  MoreVertical,
  ArrowRight,
  UserPlus,
  ShieldCheck,
  FileText,
  Calendar,
  User,
  Settings,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface WorkflowItem {
  id: string;
  name: string;
  description: string;
  module: string;
  levels: string;
  sla: string;
  createdOn: string;
  createdBy: string;
  status: 'Active' | 'Inactive';
  steps: Array<{ title: string; subtitle: string; tone: string }>;
  rules: string[];
}

const INITIAL_WORKFLOWS: WorkflowItem[] = [
  {
    id: 'wf1',
    name: 'User Creation Approval',
    description: 'Approval flow for creating new internal or partner users.',
    module: 'User & Access',
    levels: '2 Levels',
    sla: '8 hrs',
    createdOn: '10 Jan 2026',
    createdBy: 'N. R. Patnaik',
    status: 'Active',
    steps: [
      { title: 'Request Initiator', subtitle: '(User Admin)', tone: 'bg-sky-50 border-sky-200 text-sky-900' },
      { title: 'Level 1 Approval', subtitle: '(Team Lead)', tone: 'bg-purple-50 border-purple-200 text-purple-900' },
      { title: 'Level 2 Approval', subtitle: '(Product Admin)', tone: 'bg-indigo-50 border-indigo-200 text-indigo-900' },
      { title: 'Approved', subtitle: '(User Created)', tone: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
    ],
    rules: [
      'Two-level approval (Team Lead -> Product Admin)',
      'SLA: 8 hours per level',
      'Auto-escalation on SLA breach',
      'Email and in-app notifications',
      'Audit log for all approval actions',
    ],
  },
  { id: 'wf2', name: 'Role Change Approval', description: 'Approval flow when elevating user roles or permissions.', module: 'User & Access', levels: '2 Levels', sla: '6 hrs', createdOn: '14 Jan 2026', createdBy: 'N. R. Patnaik', status: 'Active', steps: [], rules: ['Two-level security verification', 'SLA: 6 hours per level', 'Audit trail enforced'] },
  { id: 'wf3', name: 'Access Group Approval', description: 'Multi-level sign-off for sensitive access groups.', module: 'User & Access', levels: '3 Levels', sla: '12 hrs', createdOn: '20 Jan 2026', createdBy: 'Rajesh Kumar', status: 'Active', steps: [], rules: ['Three-level approval', 'Auto-escalation on SLA breach'] },
  { id: 'wf4', name: 'Product Assignment', description: 'Approval for granting cross-product admin access.', module: 'Product Access', levels: '2 Levels', sla: '8 hrs', createdOn: '25 Jan 2026', createdBy: 'Sridevi V', status: 'Active', steps: [], rules: ['Product Owner sign-off required'] },
  { id: 'wf5', name: 'Partner Onboarding', description: 'Verification workflow for new implementation partners.', module: 'Partner Management', levels: '3 Levels', sla: '24 hrs', createdOn: '02 Feb 2026', createdBy: 'Anand K', status: 'Active', steps: [], rules: ['Compliance & legal check included'] },
  { id: 'wf6', name: 'Add-on Purchase', description: 'Commercial approval for marketplace add-on activations.', module: 'Subscription & Billing', levels: '2 Levels', sla: '4 hrs', createdOn: '10 Feb 2026', createdBy: 'Muthu T', status: 'Active', steps: [], rules: ['Finance & Account Manager approval'] },
  { id: 'wf7', name: 'Implementation Request', description: 'Sign-off for tenant provisioning and deployment.', module: 'Implementation', levels: '3 Levels', sla: '12 hrs', createdOn: '18 Feb 2026', createdBy: 'Priya M', status: 'Active', steps: [], rules: ['Infra & Implementation Lead sign-off'] },
  { id: 'wf8', name: 'Permission Change', description: 'Security review for critical permission matrix edits.', module: 'Security', levels: '2 Levels', sla: '4 hrs', createdOn: '22 Feb 2026', createdBy: 'N. R. Patnaik', status: 'Active', steps: [], rules: ['MFA verification required'] },
];

export function ApprovalWorkflowsScreen() {
  const [workflows, setWorkflows] = useState<WorkflowItem[]>(INITIAL_WORKFLOWS);
  const [selectedId, setSelectedId] = useState('wf1');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: '', module: 'User & Access', levels: '2 Levels', sla: '8 hrs' });

  const filtered = useMemo(
    () =>
      workflows.filter(
        (w) =>
          w.name.toLowerCase().includes(search.toLowerCase()) ||
          w.module.toLowerCase().includes(search.toLowerCase())
      ),
    [workflows, search]
  );

  const selected = useMemo(
    () => workflows.find((w) => w.id === selectedId) || workflows[0],
    [workflows, selectedId]
  );

  const activeSteps = selected.steps.length > 0 ? selected.steps : INITIAL_WORKFLOWS[0].steps;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Workflow name is required');
    const created: WorkflowItem = {
      id: `wf-${Date.now()}`,
      name: form.name.trim(),
      description: `Automated ${form.levels.toLowerCase()} approval flow for ${form.module}.`,
      module: form.module,
      levels: form.levels,
      sla: form.sla,
      createdOn: '04 Dec 2026',
      createdBy: 'N. R. Patnaik',
      status: 'Active',
      steps: INITIAL_WORKFLOWS[0].steps,
      rules: INITIAL_WORKFLOWS[0].rules,
    };
    setWorkflows((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setCreateOpen(false);
    setForm({ name: '', module: 'User & Access', levels: '2 Levels', sla: '8 hrs' });
    toast.success('Approval workflow created');
  };

  return (
    <UserAccessShell
      activeTab="approval-workflows"
      title="Approval Workflows"
      description="Design, configure and manage multi-level approval workflows for users, access, products and other key processes."
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiTile label="Total Workflows" value={workflows.length + 4} icon={GitBranch} tone="purple" />
        <KpiTile label="Active" value={10} icon={CheckCircle2} tone="green" />
        <KpiTile label="Pending Approvals" value={36} icon={Layers} tone="indigo" />
        <KpiTile label="Approved (30 Days)" value={268} icon={Clock} tone="blue" />
        <KpiTile label="Rejected (30 Days)" value={14} icon={XCircle} tone="rose" />
        <KpiTile label="Avg. Approval Time" value="4.2 hrs" icon={RefreshCw} tone="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-[#6222cc]" /> Approval Workflows ({workflows.length + 4})
            </h2>
            <Button type="button" size="sm" onClick={() => setCreateOpen(true)} className="h-8 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1">
              <Plus className="h-3.5 w-3.5" /> Create Workflow
            </Button>
          </div>
          <div className="relative">

            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search workflow by name or process..." className="pl-8 h-9 text-xs bg-slate-50/70" />
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            <div className="grid grid-cols-12 py-2 px-2 text-[11px] font-sem
            ibold text-slate-500 items-center">
              <span className="col-span-5 flex items-center gap-2"><input type="checkbox" className="rounded border-slate-300 accent-[#6222cc]" /> Workflow Name</span>
              <span className="col-span-3">Process / Module</span>
              <span className="col-span-2 text-center">Levels</span>
              <span className="col-span-2 text-right">Status</span>
            </div>
            {filtered.map((w) => {
              const isSelected = w.id === selected.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedId(w.id)}
                  className={cn(
                    'w-full grid grid-cols-12 items-center py-2.5 px-2 text-left rounded-lg cursor-pointer transition-colors',
                    isSelected ? 'bg-indigo-50/80' : 'hover:bg-slate-50'
                  )}
                >
                  <span className="col-span-5 flex items-center gap-2 font-semibold text-slate-900 truncate pr-2">
                    <input type="checkbox" checked={isSelected} readOnly className="rounded border-slate-300 accent-[#6222cc] shrink-0" />
                    <span className="truncate">{w.name}</span>
                  </span>
                  <span className="col-span-3 text-slate-600 truncate pr-1">{w.module}</span>
                  <span className="col-span-2 text-center text-slate-700">{w.levels}</span>
                  <span className="col-span-2 flex items-center justify-end gap-1">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">{w.status}</span>
                    <MoreVertical className="h-3 w-3 text-slate-400" />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            <div className="flex items-center gap-1">
              {['«', '‹', '1', '2', '3', '...', '12', '›'].map((p, idx) => (
                <span
                  key={idx}
                  className={cn(
                    'h-6 min-w-6 px-1.5 rounded-md flex items-center justify-center font-semibold',
                    p === '1' ? 'bg-[#6222cc] text-white' : 'hover:bg-slate-100 text-slate-600'
                  )}
                >
                  {p}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <span>Rows per page:</span>
              <span className="px-2 py-0.5 rounded border border-slate-200 bg-white font-semibold text-slate-700">10</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-[#6222cc]" /> Workflow Details
              </h2>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => toast.info(`Editing ${selected.name}`)} className="h-8 text-xs gap-1">
                  <Pencil className="h-3.5 w-3.5" /> Edit Workflow
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const cloned = { ...selected, id: `wf-${Date.now()}`, name: `${selected.name} (Clone)` };
                    setWorkflows((prev) => [cloned, ...prev]);
                    setSelectedId(cloned.id);
                    toast.success('Workflow cloned');
                  }}
                  className="h-8 text-xs gap-1"
                >
                  <Copy className="h-3.5 w-3.5" /> Clone
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{selected.name}</h3>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">{selected.status}</span>
                </div>
                <p className="text-xs text-slate-500">{selected.description}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div className="text-[10px] text-slate-500 flex items-center gap-1"><Layers className="h-3 w-3" /> Module</div><div className="font-bold text-slate-900 mt-0.5">{selected.module}</div></div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div className="text-[10px] text-slate-500 flex items-center gap-1"><GitBranch className="h-3 w-3" /> Approval Levels</div><div className="font-bold text-slate-900 mt-0.5">{selected.levels}</div></div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div className="text-[10px] text-slate-500 flex items-center gap-1"><Clock className="h-3 w-3" /> SLA</div><div className="font-bold text-slate-900 mt-0.5">{selected.sla}</div></div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div className="text-[10px] text-slate-500 flex items-center gap-1"><Calendar className="h-3 w-3" /> Created On</div><div className="font-bold text-slate-900 mt-0.5">{selected.createdOn}</div></div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100"><div className="text-[10px] text-slate-500 flex items-center gap-1"><User className="h-3 w-3" /> Created By</div><div className="font-bold text-slate-900 mt-0.5 truncate">{selected.createdBy}</div></div>
            </div>

            {/* Visual Approval Flow */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <GitBranch className="h-3.5 w-3.5 text-[#6222cc]" /> Approval Flow
              </h4>
              <div className="flex flex-wrap items-center gap-2">
                {activeSteps.map((st, idx) => (
                  <React.Fragment key={st.title}>
                    <div className={cn('px-3 py-2.5 rounded-xl border text-center min-w-[120px] flex-1', st.tone)}>
                      <FileText className="h-4 w-4 mx-auto mb-1 opacity-80" />
                      <div className="text-xs font-bold">{st.title}</div>
                      <div className="text-[10px] opacity-80">{st.subtitle}</div>
                    </div>
                    {idx < activeSteps.length - 1 && <ArrowRight className="h-4 w-4 text-slate-400 shrink-0 hidden sm:block" />}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-2.5">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Settings className="h-4 w-4 text-[#6222cc]" /> Workflow Rules
              </h4>
              <ul className="space-y-2 text-xs text-slate-700">
                {selected.rules.map((r) => (
                  <li key={r} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#6222cc]" /> Recent Approvals
                </h4>
                <span className="text-xs font-semibold text-[#6222cc]">View All &rarr;</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50">
                  <span className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> User: Sangeetha P - <strong className="text-emerald-700">Approved</strong></span>
                  <span className="text-[10px] text-slate-500">02 Dec 2026</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50">
                  <span className="flex items-center gap-2"><XCircle className="h-3.5 w-3.5 text-rose-600" /> Role Change - <strong className="text-rose-700">Rejected</strong></span>
                  <span className="text-[10px] text-slate-500">01 Dec 2026</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50">
                  <span className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Product Access - <strong className="text-emerald-700">Approved</strong></span>
                  <span className="text-[10px] text-slate-500">01 Dec 2026</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Create Approval Workflow</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Workflow Name *</label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. API Key Approval" className="h-9 text-xs" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div><label className="font-semibold text-slate-700 block mb-1">Module</label><Input value={form.module} onChange={(e) => setForm({ ...form, module: e.target.value })} className="h-9 text-xs" /></div>
              <div><label className="font-semibold text-slate-700 block mb-1">Levels</label><Input value={form.levels} onChange={(e) => setForm({ ...form, levels: e.target.value })} className="h-9 text-xs" /></div>
              <div><label className="font-semibold text-slate-700 block mb-1">SLA</label><Input value={form.sla} onChange={(e) => setForm({ ...form, sla: e.target.value })} className="h-9 text-xs" /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-[#6222cc] text-white">Create Workflow</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </UserAccessShell>
  );
}
