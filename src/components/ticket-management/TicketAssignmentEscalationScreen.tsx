'use client';

import React, { useMemo, useState } from 'react';
import {
  Network,
  Users,
  Clock,
  Plus,
  Search,
  RotateCcw,
  SquarePen,
  UserCog,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Trash2,
  ArrowUpRight,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { TICKET_AGENTS, TICKET_PRODUCTS } from './ticketData';
import { TicketPriority, TicketStatus } from './ticketTypes';

type AssignmentTab = 'Ticket Assignment' | 'Escalation Rules' | 'Assignment Workflows';

interface AssignmentTicket {
  id: string;
  ticketId: string;
  subject: string;
  customer: string;
  product: string;
  category: string;
  priority: TicketPriority;
  currentAssignee: string;
  assignedTo: string;
  status: TicketStatus;
  slaDue: string;
  escalationLevel: string;
}

interface AssignmentRule {
  id: string;
  ruleName: string;
  condition: string;
  assignTo: string;
}

interface EscalationRule {
  id: string;
  ruleName: string;
  criteria: string;
}

interface AssignmentWorkflow {
  id: string;
  workflowName: string;
  description: string;
}

const ASSIGNMENT_CATEGORIES = [
  'Product Support',
  'Implementation',
  'Technical',
  'Billing & Payments',
  'Integration',
];

const TEAM_LEVELS = [
  'L1 – Support',
  'L2 – Technical',
  'L2 – Senior Support',
  'Education L1 Team',
  'Partner Support Team',
];

const INITIAL_ASSIGNMENT_TICKETS: AssignmentTicket[] = [
  {
    id: 'a-1',
    ticketId: 'TKT-2026-0458',
    subject: 'Admission form error',
    customer: 'Sunrise School',
    product: 'Education',
    category: 'Product Support',
    priority: 'High',
    currentAssignee: 'L1 – Support',
    assignedTo: 'Karthik R',
    status: 'In Progress',
    slaDue: '30 Nov 2026, 05:00 PM',
    escalationLevel: 'L1',
  },
  {
    id: 'a-2',
    ticketId: 'TKT-2026-0457',
    subject: 'Partner onboarding issue',
    customer: 'ABC Solutions',
    product: 'CRM',
    category: 'Implementation',
    priority: 'Medium',
    currentAssignee: 'L1 – Support',
    assignedTo: 'Priya S',
    status: 'Open',
    slaDue: '30 Nov 2026, 05:00 PM',
    escalationLevel: 'L0',
  },
  {
    id: 'a-3',
    ticketId: 'TKT-2026-0456',
    subject: 'Retail POS data sync',
    customer: 'Indra Store',
    product: 'Retail',
    category: 'Technical',
    priority: 'High',
    currentAssignee: 'L2 – Technical',
    assignedTo: 'Suresh M',
    status: 'In Progress',
    slaDue: '29 Nov 2026, 06:00 PM',
    escalationLevel: 'L2',
  },
  {
    id: 'a-4',
    ticketId: 'TKT-2026-0455',
    subject: 'Invoice not generated',
    customer: 'GreenField Group',
    product: 'People (HRMS)',
    category: 'Billing & Payments',
    priority: 'Medium',
    currentAssignee: 'L1 – Support',
    assignedTo: 'Anitha V',
    status: 'Resolved',
    slaDue: '28 Nov 2026, 03:00 PM',
    escalationLevel: '–',
  },
  {
    id: 'a-5',
    ticketId: 'TKT-2026-0454',
    subject: 'Add-on activation help',
    customer: 'TechNova Systems',
    product: 'IT',
    category: 'Product Support',
    priority: 'Low',
    currentAssignee: 'L1 – Support',
    assignedTo: 'Vignesh P',
    status: 'In Progress',
    slaDue: '29 Nov 2026, 11:00 AM',
    escalationLevel: 'L1',
  },
  {
    id: 'a-6',
    ticketId: 'TKT-2026-0453',
    subject: 'Biometric sync timeout',
    customer: 'Euro Textiles',
    product: 'People (HRMS)',
    category: 'Integration',
    priority: 'High',
    currentAssignee: 'L2 – Technical',
    assignedTo: 'Divya N',
    status: 'Open',
    slaDue: '01 Dec 2026, 12:00 PM',
    escalationLevel: 'L1',
  },
];

const INITIAL_ASSIGNMENT_RULES: AssignmentRule[] = [
  { id: 'ar-1', ruleName: 'Education Tickets', condition: 'Product = Education', assignTo: 'Education L1 Team' },
  { id: 'ar-2', ruleName: 'High Priority', condition: 'Priority = High', assignTo: 'L2 – Senior Support' },
  { id: 'ar-3', ruleName: 'Partner Tickets', condition: 'Customer Type = Partner', assignTo: 'Partner Support Team' },
  { id: 'ar-4', ruleName: 'Infra/Integration', condition: 'Category = Integration', assignTo: 'L2 – Technical' },
];

const INITIAL_ESCALATION_RULES: EscalationRule[] = [
  { id: 'er-1', ruleName: 'SLA Breach (L1→L2)', criteria: 'No update in 4 hours' },
  { id: 'er-2', ruleName: 'L2 to Manager', criteria: 'No resolution in 8 hours' },
  { id: 'er-3', ruleName: 'Critical Tickets', criteria: 'Auto-escalate in 1 hour' },
  { id: 'er-4', ruleName: 'Customer Escalation', criteria: 'If marked as "Escalate" by customer' },
];

const INITIAL_WORKFLOWS: AssignmentWorkflow[] = [
  { id: 'wf-1', workflowName: 'Standard Support Flow', description: 'L1 → L2 → Manager' },
  { id: 'wf-2', workflowName: 'Partner Issue Flow', description: 'Partner L1 → L2 → Partner Head' },
  { id: 'wf-3', workflowName: 'Critical Issue Flow', description: 'L2 → Manager → VP – Support' },
  { id: 'wf-4', workflowName: 'Implementation Flow', description: 'Impl. L1 → Technical → Project Head' },
];

function getPriorityBadgeClass(priority: TicketPriority) {
  switch (priority) {
    case 'Critical':
      return 'bg-red-100 text-red-800';
    case 'High':
      return 'bg-rose-100 text-rose-700';
    case 'Medium':
      return 'bg-amber-100 text-amber-700';
    case 'Low':
    default:
      return 'bg-emerald-100 text-emerald-700';
  }
}

function getStatusBadgeClass(status: TicketStatus) {
  switch (status) {
    case 'Open':
      return 'bg-rose-100 text-rose-700';
    case 'In Progress':
      return 'bg-blue-100 text-blue-700';
    case 'On Hold':
      return 'bg-purple-100 text-purple-700';
    case 'Resolved':
      return 'bg-emerald-100 text-emerald-700';
    case 'Closed':
    default:
      return 'bg-slate-100 text-slate-700';
  }
}

export function TicketAssignmentEscalationScreen() {
  const [activeTab, setActiveTab] = useState<AssignmentTab>('Ticket Assignment');
  const [tickets, setTickets] = useState<AssignmentTicket[]>(INITIAL_ASSIGNMENT_TICKETS);
  const [assignmentRules, setAssignmentRules] = useState<AssignmentRule[]>(INITIAL_ASSIGNMENT_RULES);
  const [escalationRules, setEscalationRules] = useState<EscalationRule[]>(INITIAL_ESCALATION_RULES);
  const [workflows, setWorkflows] = useState<AssignmentWorkflow[]>(INITIAL_WORKFLOWS);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [productInput, setProductInput] = useState('All');
  const [categoryInput, setCategoryInput] = useState('All');
  const [priorityInput, setPriorityInput] = useState('All');
  const [assigneeInput, setAssigneeInput] = useState('All');
  const [statusInput, setStatusInput] = useState('All');

  const [appliedFilters, setAppliedFilters] = useState({
    search: '',
    product: 'All',
    category: 'All',
    priority: 'All',
    assignee: 'All',
    status: 'All',
  });

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Ticket Create / Edit / Reassign modal
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<AssignmentTicket | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AssignmentTicket | null>(null);
  const [ticketForm, setTicketForm] = useState({
    subject: '',
    customer: '',
    product: TICKET_PRODUCTS[0],
    category: ASSIGNMENT_CATEGORIES[0],
    priority: 'Medium' as TicketPriority,
    currentAssignee: TEAM_LEVELS[0],
    assignedTo: TICKET_AGENTS[0],
    status: 'Open' as TicketStatus,
    slaDue: '30 Nov 2026, 05:00 PM',
    escalationLevel: 'L0',
  });

  // Bottom Card Add Modals
  const [addRuleType, setAddRuleType] = useState<'assignment' | 'escalation' | 'workflow' | null>(null);
  const [ruleName, setRuleName] = useState('');
  const [ruleField1, setRuleField1] = useState('');
  const [ruleField2, setRuleField2] = useState('');

  const filteredTickets = useMemo(() => {
    const q = appliedFilters.search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (q) {
        const hit =
          t.ticketId.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q) ||
          t.customer.toLowerCase().includes(q) ||
          t.assignedTo.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (appliedFilters.product !== 'All' && t.product !== appliedFilters.product) return false;
      if (appliedFilters.category !== 'All' && t.category !== appliedFilters.category) return false;
      if (appliedFilters.priority !== 'All' && t.priority !== appliedFilters.priority) return false;
      if (appliedFilters.assignee !== 'All' && t.assignedTo !== appliedFilters.assignee) return false;
      if (appliedFilters.status !== 'All' && t.status !== appliedFilters.status) return false;
      return true;
    });
  }, [tickets, appliedFilters]);

  const totalCount = filteredTickets.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedTickets = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredTickets.slice(start, start + pageSize);
  }, [filteredTickets, safePage]);

  const allOnPageSelected =
    paginatedTickets.length > 0 && paginatedTickets.every((t) => selectedIds.includes(t.id));

  const handleApply = () => {
    setAppliedFilters({
      search: searchInput,
      product: productInput,
      category: categoryInput,
      priority: priorityInput,
      assignee: assigneeInput,
      status: statusInput,
    });
    setCurrentPage(1);
  };

  const handleReset = () => {
    setSearchInput('');
    setProductInput('All');
    setCategoryInput('All');
    setPriorityInput('All');
    setAssigneeInput('All');
    setStatusInput('All');
    setAppliedFilters({
      search: '',
      product: 'All',
      category: 'All',
      priority: 'All',
      assignee: 'All',
      status: 'All',
    });
    setCurrentPage(1);
    toast.info('Filters reset');
  };

  const openCreateModal = () => {
    setEditingTicket(null);
    setTicketForm({
      subject: '',
      customer: '',
      product: TICKET_PRODUCTS[0],
      category: ASSIGNMENT_CATEGORIES[0],
      priority: 'Medium',
      currentAssignee: TEAM_LEVELS[0],
      assignedTo: TICKET_AGENTS[0],
      status: 'Open',
      slaDue: '01 Dec 2026, 05:00 PM',
      escalationLevel: 'L0',
    });
    setTicketModalOpen(true);
  };

  const openEditModal = (t: AssignmentTicket) => {
    setEditingTicket(t);
    setTicketForm({
      subject: t.subject,
      customer: t.customer,
      product: t.product,
      category: t.category,
      priority: t.priority,
      currentAssignee: t.currentAssignee,
      assignedTo: t.assignedTo,
      status: t.status,
      slaDue: t.slaDue,
      escalationLevel: t.escalationLevel,
    });
    setOpenMenuId(null);
    setTicketModalOpen(true);
  };

  const handleSaveTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketForm.subject.trim() || !ticketForm.customer.trim()) {
      toast.error('Please enter Subject and Customer');
      return;
    }

    if (editingTicket) {
      setTickets((prev) =>
        prev.map((item) =>
          item.id === editingTicket.id
            ? {
                ...item,
                ...ticketForm,
                subject: ticketForm.subject.trim(),
                customer: ticketForm.customer.trim(),
              }
            : item
        )
      );
      toast.success(`Updated ${editingTicket.ticketId}`);
    } else {
      const nextNum = 459 + tickets.length;
      const created: AssignmentTicket = {
        id: String(Date.now()),
        ticketId: `TKT-2026-0${nextNum}`,
        ...ticketForm,
        subject: ticketForm.subject.trim(),
        customer: ticketForm.customer.trim(),
      };
      setTickets((prev) => [created, ...prev]);
      setCurrentPage(1);
      toast.success(`Created ${created.ticketId}`);
    }
    setTicketModalOpen(false);
  };

  const handleEscalateTicket = (t: AssignmentTicket) => {
    const nextLevel =
      t.escalationLevel === 'L0' || t.escalationLevel === '–'
        ? 'L1'
        : t.escalationLevel === 'L1'
          ? 'L2'
          : 'L3';
    setTickets((prev) =>
      prev.map((item) =>
        item.id === t.id
          ? {
              ...item,
              escalationLevel: nextLevel,
              currentAssignee: nextLevel === 'L2' ? 'L2 – Technical' : nextLevel === 'L3' ? 'L2 – Senior Support' : item.currentAssignee,
            }
          : item
      )
    );
    setOpenMenuId(null);
    toast.success(`${t.ticketId} escalated to ${nextLevel}`);
  };

  const handleSaveBottomRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim() || !ruleField1.trim()) {
      toast.error('Please fill in the required fields');
      return;
    }
    if (addRuleType === 'assignment') {
      setAssignmentRules((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          ruleName: ruleName.trim(),
          condition: ruleField1.trim(),
          assignTo: ruleField2.trim() || 'L1 – Support',
        },
      ]);
      toast.success('Assignment rule added');
    } else if (addRuleType === 'escalation') {
      setEscalationRules((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          ruleName: ruleName.trim(),
          criteria: ruleField1.trim(),
        },
      ]);
      toast.success('Escalation rule added');
    } else if (addRuleType === 'workflow') {
      setWorkflows((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          workflowName: ruleName.trim(),
          description: ruleField1.trim(),
        },
      ]);
      toast.success('Assignment workflow added');
    }
    setAddRuleType(null);
    setRuleName('');
    setRuleField1('');
    setRuleField2('');
  };

  const startIndex = totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, totalCount);

  return (
    <div
      className="flex flex-col gap-4 w-full pb-8"
      onClick={() => openMenuId && setOpenMenuId(null)}
    >
      {/* 1. Header */}
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] dark:bg-purple-950/60 text-[#6222cc] flex items-center justify-center shrink-0">
          <Network className="h-5 w-5 stroke-[2.2]" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Ticket Assignment &amp; Escalation
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Define rules, assign tickets manually or automatically, and manage escalation workflows.
          </p>
        </div>
      </div>

      {/* 2. Tabs + Create Ticket Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-0">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'Ticket Assignment', icon: <Users className="h-4 w-4 text-[#6222cc]" /> },
              { key: 'Escalation Rules', icon: <Clock className="h-4 w-4 text-slate-600" /> },
              { key: 'Assignment Workflows', icon: <Network className="h-4 w-4 text-slate-600" /> },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2.5 text-xs rounded-t-lg border border-b-0 transition-all cursor-pointer whitespace-nowrap',
                  isActive
                    ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-[#6222cc] font-bold border-b-2 border-b-[#6222cc] -mb-px shadow-2xs'
                    : 'bg-slate-50/80 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800/80 text-slate-700 dark:text-slate-300 font-semibold hover:bg-white'
                )}
              >
                {tab.icon}
                <span>{tab.key}</span>
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          onClick={openCreateModal}
          className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs sm:text-sm px-4 h-9 rounded-lg flex items-center gap-1.5 shadow-xs mb-1.5 cursor-pointer"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Create Ticket</span>
        </Button>
      </div>

      {/* 3. Main Ticket Assignment Card */}
      {activeTab === 'Ticket Assignment' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
          {/* Filter Row */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleApply();
                  }}
                  placeholder="Search by Ticket ID, Subject, Customer..."
                  className="pl-9 h-9 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <select
                value={productInput}
                onChange={(e) => setProductInput(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
              >
                <option value="All">Product: All</option>
                {TICKET_PRODUCTS.map((p) => (
                  <option key={p} value={p}>
                    Product: {p}
                  </option>
                ))}
              </select>

              <select
                value={categoryInput}
                onChange={(e) => setCategoryInput(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
              >
                <option value="All">Category: All</option>
                {ASSIGNMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    Category: {c}
                  </option>
                ))}
              </select>

              <select
                value={priorityInput}
                onChange={(e) => setPriorityInput(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
              >
                <option value="All">Priority: All</option>
                <option value="Critical">Priority: Critical</option>
                <option value="High">Priority: High</option>
                <option value="Medium">Priority: Medium</option>
                <option value="Low">Priority: Low</option>
              </select>

              <select
                value={assigneeInput}
                onChange={(e) => setAssigneeInput(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
              >
                <option value="All">Assignee: All</option>
                {TICKET_AGENTS.map((a) => (
                  <option key={a} value={a}>
                    Assignee: {a}
                  </option>
                ))}
              </select>

              <select
                value={statusInput}
                onChange={(e) => setStatusInput(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
              >
                <option value="All">Status: All</option>
                <option value="Open">Status: Open</option>
                <option value="In Progress">Status: In Progress</option>
                <option value="On Hold">Status: On Hold</option>
                <option value="Resolved">Status: Resolved</option>
                <option value="Closed">Status: Closed</option>
              </select>

              <Button
                type="button"
                variant="outline"
                onClick={handleApply}
                className="h-9 px-3.5 text-xs font-semibold border-[#6222cc]/40 text-[#6222cc] bg-purple-50/40 hover:bg-purple-50 rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" />
                Apply
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                className="h-9 px-3.5 text-xs font-medium border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                Reset
              </Button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
                <tr>
                  <th className="p-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={allOnPageSelected}
                      onChange={(e) => {
                        const ids = paginatedTickets.map((t) => t.id);
                        setSelectedIds((prev) =>
                          e.target.checked
                            ? Array.from(new Set([...prev, ...ids]))
                            : prev.filter((id) => !ids.includes(id))
                        );
                      }}
                      className="rounded border-slate-300 text-[#6222cc] cursor-pointer"
                    />
                  </th>
                  <th className="p-3.5 font-bold w-10">#</th>
                  <th className="p-3.5 font-bold whitespace-nowrap">Ticket ID</th>
                  <th className="p-3.5 font-bold">Subject</th>
                  <th className="p-3.5 font-bold whitespace-nowrap">Customer</th>
                  <th className="p-3.5 font-bold whitespace-nowrap">Category</th>
                  <th className="p-3.5 font-bold whitespace-nowrap">Priority</th>
                  <th className="p-3.5 font-bold whitespace-nowrap">Current Assignee</th>
                  <th className="p-3.5 font-bold whitespace-nowrap">Assigned To</th>
                  <th className="p-3.5 font-bold whitespace-nowrap">Status</th>
                  <th className="p-3.5 font-bold whitespace-nowrap">SLA Due</th>
                  <th className="p-3.5 font-bold text-center whitespace-nowrap">Escalation Level</th>
                  <th className="px-2.5 py-3 font-bold text-center whitespace-nowrap min-w-[108px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginatedTickets.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="p-8 text-center text-slate-400">
                      No tickets found matching your filters.
                    </td>
                  </tr>
                ) : (
                  paginatedTickets.map((t, idx) => {
                    const rowNo = (safePage - 1) * pageSize + idx + 1;
                    const isChecked = selectedIds.includes(t.id);
                    return (
                      <tr
                        key={t.id}
                        className={cn(
                          'hover:bg-purple-50/25 dark:hover:bg-purple-950/20',
                          isChecked && 'bg-purple-50/40'
                        )}
                      >
                        <td className="p-3.5 text-center">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() =>
                              setSelectedIds((prev) =>
                                prev.includes(t.id)
                                  ? prev.filter((x) => x !== t.id)
                                  : [...prev, t.id]
                              )
                            }
                            className="rounded border-slate-300 text-[#6222cc] cursor-pointer"
                          />
                        </td>
                        <td className="p-3.5 font-semibold text-slate-800 dark:text-slate-200">{rowNo}</td>
                        <td className="p-3.5 font-bold text-[#6222cc] whitespace-nowrap">{t.ticketId}</td>
                        <td className="p-3.5 font-semibold text-slate-900 dark:text-slate-100">{t.subject}</td>
                        <td className="p-3.5 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {t.customer}
                        </td>
                        <td className="p-3.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {t.category}
                        </td>
                        <td className="p-3.5 whitespace-nowrap">
                          <span
                            className={cn(
                              'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                              getPriorityBadgeClass(t.priority)
                            )}
                          >
                            {t.priority}
                          </span>
                        </td>
                        <td className="p-3.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {t.currentAssignee}
                        </td>
                        <td className="p-3.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {t.assignedTo}
                        </td>
                        <td className="p-3.5 whitespace-nowrap">
                          <span
                            className={cn(
                              'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                              getStatusBadgeClass(t.status)
                            )}
                          >
                            {t.status}
                          </span>
                        </td>
                        <td className="p-3.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {t.slaDue}
                        </td>
                        <td className="p-3.5 text-center font-bold text-slate-800 dark:text-slate-200">
                          {t.escalationLevel}
                        </td>
                        <td className="px-2.5 py-3 text-center relative whitespace-nowrap min-w-[108px]">
                          <div
                            className="inline-flex items-center justify-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => openEditModal(t)}
                              title="Edit Assignment"
                              className="p-1.5 rounded-md text-slate-900 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 cursor-pointer shrink-0"
                            >
                              <SquarePen className="h-4 w-4 stroke-[2.2] shrink-0" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(t)}
                              title="Reassign Agent"
                              className="p-1.5 rounded-md text-slate-900 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 cursor-pointer shrink-0"
                            >
                              <UserCog className="h-4 w-4 stroke-[2.2] shrink-0" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setOpenMenuId((prev) => (prev === t.id ? null : t.id))}
                              title="More Actions"
                              className="p-1.5 rounded-md text-slate-900 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 cursor-pointer shrink-0"
                            >
                              <MoreVertical className="h-4 w-4 stroke-[2.2] shrink-0" />
                            </button>
                          </div>

                          {openMenuId === t.id && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-4 top-11 w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1.5 z-50 flex flex-col text-left text-xs"
                            >
                              <button
                                type="button"
                                onClick={() => handleEscalateTicket(t)}
                                className="w-full px-3 py-1.5 hover:bg-purple-50 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer"
                              >
                                <ArrowUpRight className="h-3.5 w-3.5 text-[#6222cc]" />
                                Escalate Next Level
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setTickets((prev) =>
                                    prev.map((item) =>
                                      item.id === t.id ? { ...item, status: 'Resolved' } : item
                                    )
                                  );
                                  setOpenMenuId(null);
                                  toast.success(`${t.ticketId} marked Resolved`);
                                }}
                                className="w-full px-3 py-1.5 hover:bg-emerald-50 text-emerald-700 flex items-center gap-1.5 cursor-pointer"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Mark Resolved
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setDeleteTarget(t);
                                }}
                                className="w-full px-3 py-1.5 hover:bg-rose-50 text-rose-600 border-t border-slate-100 mt-1 pt-1.5 flex items-center gap-1.5 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 gap-3">
            <div className="font-medium text-slate-600 dark:text-slate-400">
              Showing {startIndex} - {endIndex} of {totalCount.toLocaleString()} tickets
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  className={cn(
                    'w-8 h-8 rounded-md text-xs font-semibold flex items-center justify-center cursor-pointer',
                    safePage === pageNum
                      ? 'bg-[#6222cc] text-white shadow-xs'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-700 hover:bg-slate-50'
                  )}
                >
                  {pageNum}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Bottom 3 Rule / Workflow Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Card 1: Assignment Rules */}
        {(activeTab === 'Ticket Assignment' || activeTab === 'Escalation Rules') && (
          <div
            className={cn(
              'bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden',
              activeTab === 'Escalation Rules' && 'lg:col-span-3'
            )}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#6222cc]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Assignment Rules
                </h3>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddRuleType('assignment')}
                className="h-7 px-2.5 text-xs font-semibold border-[#6222cc]/40 text-[#6222cc] hover:bg-purple-50 cursor-pointer"
              >
                + Add Rule
              </Button>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
                <tr>
                  <th className="p-3 font-bold">#</th>
                  <th className="p-3 font-bold">Rule Name</th>
                  <th className="p-3 font-bold">Condition</th>
                  <th className="p-3 font-bold">Assign To</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {assignmentRules.map((r, i) => (
                  <tr key={r.id} className="hover:bg-purple-50/25">
                    <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{i + 1}</td>
                    <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">{r.ruleName}</td>
                    <td className="p-3 font-medium text-slate-700 dark:text-slate-300">{r.condition}</td>
                    <td className="p-3 font-medium text-slate-800 dark:text-slate-200">{r.assignTo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Card 2: Escalation Rules */}
        {(activeTab === 'Ticket Assignment' || activeTab === 'Escalation Rules') && (
          <div
            className={cn(
              'bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden',
              activeTab === 'Escalation Rules' && 'lg:col-span-3'
            )}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#6222cc]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Escalation Rules
                </h3>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddRuleType('escalation')}
                className="h-7 px-2.5 text-xs font-semibold border-[#6222cc]/40 text-[#6222cc] hover:bg-purple-50 cursor-pointer"
              >
                + Add Rule
              </Button>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
                <tr>
                  <th className="p-3 font-bold">#</th>
                  <th className="p-3 font-bold">Rule Name</th>
                  <th className="p-3 font-bold">Escalation Criteria</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {escalationRules.map((r, i) => (
                  <tr key={r.id} className="hover:bg-purple-50/25">
                    <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{i + 1}</td>
                    <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">{r.ruleName}</td>
                    <td className="p-3 font-medium text-slate-700 dark:text-slate-300">{r.criteria}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Card 3: Assignment Workflows */}
        {(activeTab === 'Ticket Assignment' || activeTab === 'Assignment Workflows') && (
          <div
            className={cn(
              'bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden',
              activeTab === 'Assignment Workflows' && 'lg:col-span-3'
            )}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Network className="h-4 w-4 text-[#6222cc]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Assignment Workflows
                </h3>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddRuleType('workflow')}
                className="h-7 px-2.5 text-xs font-semibold border-[#6222cc]/40 text-[#6222cc] hover:bg-purple-50 cursor-pointer"
              >
                + Add Workflow
              </Button>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
                <tr>
                  <th className="p-3 font-bold">#</th>
                  <th className="p-3 font-bold">Workflow Name</th>
                  <th className="p-3 font-bold">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {workflows.map((w, i) => (
                  <tr key={w.id} className="hover:bg-purple-50/25">
                    <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{i + 1}</td>
                    <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">{w.workflowName}</td>
                    <td className="p-3 font-medium text-slate-700 dark:text-slate-300">{w.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Assignment Ticket Modal */}
      <Dialog open={ticketModalOpen} onOpenChange={setTicketModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {editingTicket ? `Edit Assignment (${editingTicket.ticketId})` : 'Create Ticket'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Assign team tier, agent, priority, and escalation level.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveTicket} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Subject *</label>
                <Input
                  value={ticketForm.subject}
                  onChange={(e) => setTicketForm((s) => ({ ...s, subject: e.target.value }))}
                  className="h-9 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Customer *</label>
                <Input
                  value={ticketForm.customer}
                  onChange={(e) => setTicketForm((s) => ({ ...s, customer: e.target.value }))}
                  className="h-9 text-xs"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold mb-1">Product</label>
                <select
                  value={ticketForm.product}
                  onChange={(e) => setTicketForm((s) => ({ ...s, product: e.target.value }))}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                >
                  {TICKET_PRODUCTS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Category</label>
                <select
                  value={ticketForm.category}
                  onChange={(e) => setTicketForm((s) => ({ ...s, category: e.target.value }))}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                >
                  {ASSIGNMENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Priority</label>
                <select
                  value={ticketForm.priority}
                  onChange={(e) => setTicketForm((s) => ({ ...s, priority: e.target.value as TicketPriority }))}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold mb-1">Current Assignee</label>
                <select
                  value={ticketForm.currentAssignee}
                  onChange={(e) => setTicketForm((s) => ({ ...s, currentAssignee: e.target.value }))}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                >
                  {TEAM_LEVELS.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Assigned To</label>
                <select
                  value={ticketForm.assignedTo}
                  onChange={(e) => setTicketForm((s) => ({ ...s, assignedTo: e.target.value }))}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                >
                  {TICKET_AGENTS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Escalation Level</label>
                <select
                  value={ticketForm.escalationLevel}
                  onChange={(e) => setTicketForm((s) => ({ ...s, escalationLevel: e.target.value }))}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                >
                  <option value="L0">L0</option>
                  <option value="L1">L1</option>
                  <option value="L2">L2</option>
                  <option value="L3">L3</option>
                  <option value="–">–</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTicketModalOpen(false)} className="text-xs h-9">
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs h-9 font-semibold">
                {editingTicket ? 'Save Changes' : 'Create Ticket'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Rule / Workflow Modal */}
      <Dialog open={Boolean(addRuleType)} onOpenChange={(o) => !o && setAddRuleType(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {addRuleType === 'assignment'
                ? 'Add Assignment Rule'
                : addRuleType === 'escalation'
                  ? 'Add Escalation Rule'
                  : 'Add Assignment Workflow'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveBottomRule} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">
                {addRuleType === 'workflow' ? 'Workflow Name *' : 'Rule Name *'}
              </label>
              <Input value={ruleName} onChange={(e) => setRuleName(e.target.value)} className="h-9 text-xs" required />
            </div>
            <div>
              <label className="block font-semibold mb-1">
                {addRuleType === 'assignment'
                  ? 'Condition *'
                  : addRuleType === 'escalation'
                    ? 'Escalation Criteria *'
                    : 'Description (Flow) *'}
              </label>
              <Input value={ruleField1} onChange={(e) => setRuleField1(e.target.value)} className="h-9 text-xs" required />
            </div>
            {addRuleType === 'assignment' && (
              <div>
                <label className="block font-semibold mb-1">Assign To</label>
                <Input
                  value={ruleField2}
                  onChange={(e) => setRuleField2(e.target.value)}
                  placeholder="e.g. L2 – Technical"
                  className="h-9 text-xs"
                />
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddRuleType(null)} className="text-xs h-9">
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs h-9 font-semibold">
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          setTickets((prev) => prev.filter((x) => x.id !== deleteTarget.id));
          toast.success(`Deleted ${deleteTarget.ticketId}`);
          setDeleteTarget(null);
        }}
        title="Delete Ticket"
        description={`Are you sure you want to delete "${deleteTarget?.ticketId}"?`}
      />
    </div>
  );
}
