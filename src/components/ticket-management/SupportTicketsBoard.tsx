'use client';

import React, { useMemo, useState } from 'react';
import {
  Headphones,
  Plus,
  Download,
  Settings,
  LayoutList,
  UserCheck,
  Users,
  AlertCircle,
  Clock,
  PauseCircle,
  CheckCircle2,
  FolderClosed,
  Search,
  RotateCcw,
  Eye,
  SquarePen,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Trash2,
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
import {
  CentralTicket,
  TicketPriority,
  TicketSlaStatus,
  TicketStatus,
} from './ticketTypes';
import { TICKET_PRODUCTS } from './ticketData';

type SupportTabKey =
  | 'All Tickets'
  | 'My Tickets'
  | 'Assigned to Me'
  | 'Open'
  | 'In Progress'
  | 'On Hold'
  | 'Resolved'
  | 'Closed';

export interface SupportTicketsBoardProps {
  title: string;
  subtitle: string;
  entityLabel: 'Customer' | 'Partner';
  searchPlaceholder: string;
  ticketPrefix: string;
  categories: string[];
  agents: string[];
  initialTickets: CentralTicket[];
  statusBeforeAssignee?: boolean;
  exportFileName: string;
}

function formatNowParts() {
  const now = new Date();
  const date = now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const time = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return { date, time };
}

function getPriorityBadgeClass(priority: TicketPriority) {
  switch (priority) {
    case 'Critical':
      return 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300';
    case 'High':
      return 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
    case 'Medium':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';
    case 'Low':
    default:
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
  }
}

function getStatusBadgeClass(status: TicketStatus) {
  switch (status) {
    case 'Open':
      return 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
    case 'In Progress':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300';
    case 'On Hold':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300';
    case 'Resolved':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
    case 'Closed':
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
}

export function SupportTicketsBoard({
  title,
  subtitle,
  entityLabel,
  searchPlaceholder,
  ticketPrefix,
  categories,
  agents,
  initialTickets,
  statusBeforeAssignee = false,
  exportFileName,
}: SupportTicketsBoardProps) {
  const [tickets, setTickets] = useState<CentralTicket[]>(initialTickets);
  const [activeTab, setActiveTab] = useState<SupportTabKey>('All Tickets');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [searchInput, setSearchInput] = useState('');
  const [productInput, setProductInput] = useState('All');
  const [categoryInput, setCategoryInput] = useState('All');
  const [priorityInput, setPriorityInput] = useState('All');
  const [statusInput, setStatusInput] = useState('All');

  const [appliedFilters, setAppliedFilters] = useState({
    search: '',
    product: 'All',
    category: 'All',
    priority: 'All',
    status: 'All',
  });

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [viewingTicket, setViewingTicket] = useState<CentralTicket | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<CentralTicket | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CentralTicket | null>(null);

  const [formState, setFormState] = useState({
    subject: '',
    description: '',
    product: TICKET_PRODUCTS[0],
    category: categories[0] || 'Product Issue',
    priority: 'Medium' as TicketPriority,
    assignedTo: agents[0] || 'Karthik R',
    customerTenant: '',
    status: 'Open' as TicketStatus,
    slaStatus: 'on_track' as TicketSlaStatus,
  });

  const statusCounts = useMemo(() => {
    return {
      open: tickets.filter((t) => t.status === 'Open').length,
      inProgress: tickets.filter((t) => t.status === 'In Progress').length,
      onHold: tickets.filter((t) => t.status === 'On Hold').length,
      resolved: tickets.filter((t) => t.status === 'Resolved').length,
    };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = appliedFilters.search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (activeTab === 'My Tickets' && !t.isMyTicket) return false;
      if (activeTab === 'Assigned to Me' && !t.isMyAssignment) return false;
      if (
        activeTab !== 'All Tickets' &&
        activeTab !== 'My Tickets' &&
        activeTab !== 'Assigned to Me' &&
        t.status !== activeTab
      ) {
        return false;
      }

      if (q) {
        const matchesQuery =
          t.ticketId.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q) ||
          t.customerTenant.toLowerCase().includes(q) ||
          t.assignedTo.toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }

      if (appliedFilters.product !== 'All' && t.product !== appliedFilters.product) return false;
      if (appliedFilters.category !== 'All' && t.category !== appliedFilters.category) return false;
      if (appliedFilters.priority !== 'All' && t.priority !== appliedFilters.priority) return false;
      if (appliedFilters.status !== 'All' && t.status !== appliedFilters.status) return false;

      return true;
    });
  }, [tickets, activeTab, appliedFilters]);

  const totalCount = filteredTickets.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedTickets = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredTickets.slice(start, start + pageSize);
  }, [filteredTickets, safePage]);

  const handleApplyFilters = () => {
    setAppliedFilters({
      search: searchInput,
      product: productInput,
      category: categoryInput,
      priority: priorityInput,
      status: statusInput,
    });
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setProductInput('All');
    setCategoryInput('All');
    setPriorityInput('All');
    setStatusInput('All');
    setAppliedFilters({
      search: '',
      product: 'All',
      category: 'All',
      priority: 'All',
      status: 'All',
    });
    setActiveTab('All Tickets');
    setCurrentPage(1);
    toast.info('Filters reset');
  };

  const handleTabChange = (tab: SupportTabKey) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const allOnPageSelected =
    paginatedTickets.length > 0 &&
    paginatedTickets.every((t) => selectedIds.includes(t.id));

  const handleSelectAll = (checked: boolean) => {
    const pageIds = paginatedTickets.map((t) => t.id);
    if (checked) {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    } else {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    }
  };

  const handleToggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const openCreateModal = () => {
    setEditingTicket(null);
    setFormState({
      subject: '',
      description: '',
      product: TICKET_PRODUCTS[0],
      category: categories[0] || 'Product Issue',
      priority: 'Medium',
      assignedTo: agents[0] || 'Karthik R',
      customerTenant: '',
      status: 'Open',
      slaStatus: 'on_track',
    });
    setFormOpen(true);
  };

  const openEditModal = (ticket: CentralTicket) => {
    setEditingTicket(ticket);
    setFormState({
      subject: ticket.subject,
      description: ticket.description,
      product: ticket.product,
      category: ticket.category,
      priority: ticket.priority,
      assignedTo: ticket.assignedTo,
      customerTenant: ticket.customerTenant,
      status: ticket.status,
      slaStatus: ticket.slaStatus,
    });
    setOpenMenuId(null);
    setFormOpen(true);
  };

  const handleSaveTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.subject.trim()) {
      toast.error('Please enter a ticket subject');
      return;
    }
    if (!formState.customerTenant.trim()) {
      toast.error(`Please enter a ${entityLabel.toLowerCase()} name`);
      return;
    }

    const now = formatNowParts();

    if (editingTicket) {
      setTickets((prev) =>
        prev.map((t) =>
          t.id === editingTicket.id
            ? {
                ...t,
                subject: formState.subject.trim(),
                description: formState.description.trim(),
                product: formState.product,
                category: formState.category,
                priority: formState.priority,
                assignedTo: formState.assignedTo,
                customerTenant: formState.customerTenant.trim(),
                status: formState.status,
                slaStatus: formState.slaStatus,
                updatedDate: now.date,
                updatedTime: now.time,
              }
            : t
        )
      );
      toast.success(`Updated ticket ${editingTicket.ticketId}`);
    } else {
      const nextSeq = String(875 + tickets.length).padStart(4, '0');
      const newTicket: CentralTicket = {
        id: String(Date.now()),
        ticketId: `${ticketPrefix}${nextSeq}`,
        subject: formState.subject.trim(),
        description: formState.description.trim(),
        product: formState.product,
        category: formState.category,
        priority: formState.priority,
        assignedTo: formState.assignedTo,
        isMyAssignment: true,
        isMyTicket: true,
        customerTenant: formState.customerTenant.trim(),
        status: formState.status,
        slaStatus: formState.slaStatus,
        createdDate: now.date,
        createdTime: now.time,
        updatedDate: now.date,
        updatedTime: now.time,
      };
      setTickets((prev) => [newTicket, ...prev]);
      setCurrentPage(1);
      toast.success(`Created ticket ${newTicket.ticketId}`);
    }

    setFormOpen(false);
  };

  const handleQuickStatusChange = (ticket: CentralTicket, nextStatus: TicketStatus) => {
    const now = formatNowParts();
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticket.id
          ? {
              ...t,
              status: nextStatus,
              updatedDate: now.date,
              updatedTime: now.time,
            }
          : t
      )
    );
    setOpenMenuId(null);
    toast.success(`${ticket.ticketId} marked as ${nextStatus}`);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    setTickets((prev) => prev.filter((t) => t.id !== deleteTarget.id));
    setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
    toast.success(`Deleted ticket ${deleteTarget.ticketId}`);
    setDeleteTarget(null);
  };

  const handleExportCsv = () => {
    const headers = [
      'Ticket ID',
      'Subject',
      entityLabel,
      'Product',
      'Category',
      'Priority',
      statusBeforeAssignee ? 'Status' : 'Assigned To',
      statusBeforeAssignee ? 'Assigned To' : 'Status',
      'SLA',
      'Created On',
      'Updated On',
    ];
    const rows = filteredTickets.map((t) => [
      t.ticketId,
      `"${t.subject.replace(/"/g, '""')}"`,
      `"${t.customerTenant.replace(/"/g, '""')}"`,
      t.product,
      t.category,
      t.priority,
      statusBeforeAssignee ? t.status : t.assignedTo,
      statusBeforeAssignee ? t.assignedTo : t.status,
      t.slaStatus === 'on_track' ? 'On Track' : t.slaStatus === 'at_risk' ? 'At Risk' : 'Breached',
      `${t.createdDate} ${t.createdTime}`,
      `${t.updatedDate} ${t.updatedTime}`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exportFileName;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredTickets.length} ticket(s) to CSV`);
  };

  const tabs: Array<{
    key: SupportTabKey;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'All Tickets',
      label: 'All Tickets',
      icon: <LayoutList className="h-4 w-4 text-[#6222cc]" />,
    },
    {
      key: 'My Tickets',
      label: 'My Tickets',
      icon: <UserCheck className="h-4 w-4 text-[#6222cc]" />,
    },
    {
      key: 'Assigned to Me',
      label: 'Assigned to Me',
      icon: <Users className="h-4 w-4 text-[#6222cc]" />,
    },
    {
      key: 'Open',
      label: `Open (${statusCounts.open})`,
      icon: <AlertCircle className="h-4 w-4 text-rose-500" />,
    },
    {
      key: 'In Progress',
      label: `In Progress (${statusCounts.inProgress})`,
      icon: <Clock className="h-4 w-4 text-amber-500" />,
    },
    {
      key: 'On Hold',
      label: `On Hold (${statusCounts.onHold})`,
      icon: <PauseCircle className="h-4 w-4 text-[#6222cc]" />,
    },
    {
      key: 'Resolved',
      label: `Resolved (${statusCounts.resolved})`,
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
    },
    {
      key: 'Closed',
      label: 'Closed',
      icon: <FolderClosed className="h-4 w-4 text-slate-700 dark:text-slate-300" />,
    },
  ];

  const startIndex = totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, totalCount);

  return (
    <div
      className="flex flex-col gap-5 w-full pb-8"
      onClick={() => openMenuId && setOpenMenuId(null)}
    >
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] dark:bg-purple-950/60 text-[#6222cc] flex items-center justify-center shrink-0">
            <Headphones className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            type="button"
            onClick={openCreateModal}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs sm:text-sm px-4 h-9 rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Create Ticket</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleExportCsv}
            className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium text-xs sm:text-sm px-3.5 h-9 rounded-lg flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Download className="h-4 w-4 text-slate-500" />
            <span>Export</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => toast.info(`${title} Settings screen will be linked once configured.`)}
            className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium text-xs sm:text-sm px-3.5 h-9 rounded-lg flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Settings className="h-4 w-4 text-slate-500" />
            <span>Settings</span>
          </Button>
        </div>
      </div>

      {/* 2. Status Tabs Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 border-b border-slate-200 dark:border-slate-800 pb-0">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={cn(
                'flex items-center justify-center gap-1.5 px-2.5 py-2.5 text-xs rounded-t-lg border border-b-0 transition-all cursor-pointer whitespace-nowrap',
                isActive
                  ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-[#6222cc] font-bold border-b-2 border-b-[#6222cc] -mb-px shadow-2xs'
                  : 'bg-slate-50/80 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800/80 text-slate-700 dark:text-slate-300 font-medium hover:bg-white dark:hover:bg-slate-900'
              )}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. Main Content Card: Filters + Table + Pagination */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        {/* Search & Filters */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleApplyFilters();
                }}
                placeholder={searchPlaceholder}
                className="pl-9 h-9 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            <select
              value={productInput}
              onChange={(e) => setProductInput(e.target.value)}
              aria-label="Filter by Product"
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
              aria-label="Filter by Category"
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
            >
              <option value="All">Category: All</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  Category: {c}
                </option>
              ))}
            </select>

            <select
              value={priorityInput}
              onChange={(e) => setPriorityInput(e.target.value)}
              aria-label="Filter by Priority"
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
            >
              <option value="All">Priority: All</option>
              <option value="Critical">Priority: Critical</option>
              <option value="High">Priority: High</option>
              <option value="Medium">Priority: Medium</option>
              <option value="Low">Priority: Low</option>
            </select>

            <select
              value={statusInput}
              onChange={(e) => setStatusInput(e.target.value)}
              aria-label="Filter by Status"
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
              onClick={handleApplyFilters}
              className="h-9 px-3.5 text-xs font-semibold border-[#6222cc]/40 text-[#6222cc] bg-purple-50/40 hover:bg-purple-50 dark:bg-purple-950/30 dark:hover:bg-purple-950/50 rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Apply</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={handleResetFilters}
              className="h-9 px-3.5 text-xs font-medium border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
              <span>Reset</span>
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
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    aria-label="Select all tickets on page"
                    className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] cursor-pointer"
                  />
                </th>
                <th className="p-3.5 font-bold w-10">#</th>
                <th className="p-3.5 font-bold whitespace-nowrap">Ticket ID</th>
                <th className="p-3.5 font-bold min-w-[180px]">Subject</th>
                <th className="p-3.5 font-bold whitespace-nowrap">{entityLabel}</th>
                <th className="p-3.5 font-bold whitespace-nowrap">Product</th>
                <th className="p-3.5 font-bold whitespace-nowrap">Category</th>
                <th className="p-3.5 font-bold whitespace-nowrap">Priority</th>
                {statusBeforeAssignee ? (
                  <>
                    <th className="p-3.5 font-bold whitespace-nowrap">Status</th>
                    <th className="p-3.5 font-bold whitespace-nowrap">Assigned To</th>
                  </>
                ) : (
                  <>
                    <th className="p-3.5 font-bold whitespace-nowrap">Assigned To</th>
                    <th className="p-3.5 font-bold whitespace-nowrap">Status</th>
                  </>
                )}
                <th className="p-3.5 font-bold text-center whitespace-nowrap">SLA</th>
                <th className="p-3.5 font-bold whitespace-nowrap">Created On</th>
                <th className="p-3.5 font-bold whitespace-nowrap">Updated On</th>
                <th className="px-2.5 py-3 font-bold text-center whitespace-nowrap min-w-[108px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedTickets.length === 0 ? (
                <tr>
                  <td colSpan={14} className="p-10 text-center text-slate-400">
                    No tickets found matching your filters.
                  </td>
                </tr>
              ) : (
                paginatedTickets.map((ticket, idx) => {
                  const rowNo = (safePage - 1) * pageSize + idx + 1;
                  const isChecked = selectedIds.includes(ticket.id);

                  const statusCell = (
                    <td className="p-3.5 whitespace-nowrap">
                      <span
                        className={cn(
                          'inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                          getStatusBadgeClass(ticket.status)
                        )}
                      >
                        {ticket.status}
                      </span>
                    </td>
                  );

                  const assigneeCell = (
                    <td className="p-3.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {ticket.assignedTo}
                    </td>
                  );

                  return (
                    <tr
                      key={ticket.id}
                      className={cn(
                        'hover:bg-purple-50/25 dark:hover:bg-purple-950/20 transition-colors',
                        isChecked && 'bg-purple-50/40 dark:bg-purple-950/30'
                      )}
                    >
                      <td className="p-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleRow(ticket.id)}
                          aria-label={`Select ${ticket.ticketId}`}
                          className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] cursor-pointer"
                        />
                      </td>
                      <td className="p-3.5 text-slate-800 dark:text-slate-200 font-semibold">
                        {rowNo}
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setViewingTicket(ticket)}
                          className="font-bold text-[#6222cc] hover:underline underline-offset-2 cursor-pointer"
                        >
                          {ticket.ticketId}
                        </button>
                      </td>
                      <td className="p-3.5 font-semibold text-slate-900 dark:text-slate-100 max-w-[200px]">
                        {ticket.subject}
                      </td>
                      <td className="p-3.5 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {ticket.customerTenant}
                      </td>
                      <td className="p-3.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {ticket.product}
                      </td>
                      <td className="p-3.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {ticket.category}
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                            getPriorityBadgeClass(ticket.priority)
                          )}
                        >
                          {ticket.priority}
                        </span>
                      </td>
                      {statusBeforeAssignee ? (
                        <>
                          {statusCell}
                          {assigneeCell}
                        </>
                      ) : (
                        <>
                          {assigneeCell}
                          {statusCell}
                        </>
                      )}
                      <td className="p-3.5 text-center">
                        <div className="inline-flex items-center justify-center">
                          {ticket.slaStatus === 'on_track' ? (
                            <span
                              title="SLA On Track"
                              className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-emerald-300 bg-emerald-50 text-emerald-600"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </span>
                          ) : ticket.slaStatus === 'at_risk' ? (
                            <span
                              title="SLA At Risk"
                              className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-amber-300 bg-amber-50 text-amber-500"
                            >
                              <Clock className="h-3.5 w-3.5" />
                            </span>
                          ) : (
                            <span
                              title="SLA Breached"
                              className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-rose-300 bg-rose-50 text-rose-600"
                            >
                              <AlertCircle className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        <div>{ticket.createdDate}</div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400">
                          {ticket.createdTime}
                        </div>
                      </td>
                      <td className="p-3.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        <div>{ticket.updatedDate}</div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400">
                          {ticket.updatedTime}
                        </div>
                      </td>
                      <td className="px-2.5 py-3 text-center relative whitespace-nowrap min-w-[108px]">
                        <div
                          className="inline-flex items-center justify-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => setViewingTicket(ticket)}
                            title="View Ticket"
                            className="p-1.5 rounded-md text-slate-900 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                          >
                            <Eye className="h-4 w-4 stroke-[2.2] shrink-0" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(ticket)}
                            title="Edit Ticket"
                            className="p-1.5 rounded-md text-slate-900 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                          >
                            <SquarePen className="h-4 w-4 stroke-[2.2] shrink-0" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuId((prev) => (prev === ticket.id ? null : ticket.id))
                            }
                            title="More Actions"
                            className="p-1.5 rounded-md text-slate-900 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                          >
                            <MoreVertical className="h-4 w-4 stroke-[2.2] shrink-0" />
                          </button>
                        </div>

                        {openMenuId === ticket.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-4 top-11 w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1.5 z-40 text-left text-xs"
                          >
                            <button
                              type="button"
                              onClick={() => handleQuickStatusChange(ticket, 'In Progress')}
                              className="w-full px-3 py-1.5 hover:bg-purple-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                            >
                              Mark In Progress
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickStatusChange(ticket, 'On Hold')}
                              className="w-full px-3 py-1.5 hover:bg-purple-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                            >
                              Put On Hold
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickStatusChange(ticket, 'Resolved')}
                              className="w-full px-3 py-1.5 hover:bg-emerald-50 dark:hover:bg-slate-800 text-emerald-700 cursor-pointer"
                            >
                              Mark Resolved
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickStatusChange(ticket, 'Closed')}
                              className="w-full px-3 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 cursor-pointer"
                            >
                              Close Ticket
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setDeleteTarget(ticket);
                              }}
                              className="w-full px-3 py-1.5 hover:bg-rose-50 text-rose-600 border-t border-slate-100 dark:border-slate-800 mt-1 pt-1.5 flex items-center gap-1.5 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete Ticket</span>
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

        {/* Pagination Footer */}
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
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setCurrentPage(pageNum)}
                className={cn(
                  'w-8 h-8 rounded-md text-xs font-semibold flex items-center justify-center cursor-pointer transition-colors',
                  safePage === pageNum
                    ? 'bg-[#6222cc] text-white shadow-xs'
                    : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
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
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* View Ticket Details Dialog */}
      <Dialog open={Boolean(viewingTicket)} onOpenChange={(open) => !open && setViewingTicket(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-center justify-between pr-6">
              <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
                {viewingTicket?.ticketId} — Ticket Details
              </DialogTitle>
              {viewingTicket && (
                <span
                  className={cn(
                    'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                    getStatusBadgeClass(viewingTicket.status)
                  )}
                >
                  {viewingTicket.status}
                </span>
              )}
            </div>
            <DialogDescription className="text-xs text-slate-500">
              {viewingTicket?.customerTenant} • {viewingTicket?.product}
            </DialogDescription>
          </DialogHeader>

          {viewingTicket && (
            <div className="space-y-4 text-xs">
              <div>
                <p className="font-semibold text-slate-500 mb-1">Subject</p>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {viewingTicket.subject}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-500 mb-1">Description</p>
                <p className="text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3 leading-relaxed">
                  {viewingTicket.description || 'No additional description provided.'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <p className="text-slate-500">Category</p>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                    {viewingTicket.category}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Priority</p>
                  <span
                    className={cn(
                      'inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                      getPriorityBadgeClass(viewingTicket.priority)
                    )}
                  >
                    {viewingTicket.priority}
                  </span>
                </div>
                <div>
                  <p className="text-slate-500">Assigned To</p>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                    {viewingTicket.assignedTo}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Updated On</p>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                    {viewingTicket.updatedDate}, {viewingTicket.updatedTime}
                  </p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setViewingTicket(null)}
              className="text-xs h-9"
            >
              Close
            </Button>
            {viewingTicket && (
              <Button
                type="button"
                onClick={() => {
                  const target = viewingTicket;
                  setViewingTicket(null);
                  openEditModal(target);
                }}
                className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs h-9"
              >
                Edit Ticket
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create / Edit Ticket Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {editingTicket ? `Edit Ticket (${editingTicket.ticketId})` : 'Create Ticket'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {editingTicket
                ? 'Update ticket details, assignment, priority, and status.'
                : `Create a new ${title.toLowerCase()} ticket.`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveTicket} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Subject <span className="text-rose-500">*</span>
              </label>
              <Input
                value={formState.subject}
                onChange={(e) => setFormState((s) => ({ ...s, subject: e.target.value }))}
                placeholder="Enter ticket subject"
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {entityLabel} <span className="text-rose-500">*</span>
                </label>
                <Input
                  value={formState.customerTenant}
                  onChange={(e) => setFormState((s) => ({ ...s, customerTenant: e.target.value }))}
                  placeholder={`Enter ${entityLabel.toLowerCase()} name`}
                  className="h-9 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Product
                </label>
                <select
                  value={formState.product}
                  onChange={(e) => setFormState((s) => ({ ...s, product: e.target.value }))}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
                >
                  {TICKET_PRODUCTS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Category
                </label>
                <select
                  value={formState.category}
                  onChange={(e) => setFormState((s) => ({ ...s, category: e.target.value }))}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Priority
                </label>
                <select
                  value={formState.priority}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, priority: e.target.value as TicketPriority }))
                  }
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Status
                </label>
                <select
                  value={formState.status}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, status: e.target.value as TicketStatus }))
                  }
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Assigned To
                </label>
                <select
                  value={formState.assignedTo}
                  onChange={(e) => setFormState((s) => ({ ...s, assignedTo: e.target.value }))}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
                >
                  {agents.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  SLA Health
                </label>
                <select
                  value={formState.slaStatus}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, slaStatus: e.target.value as TicketSlaStatus }))
                  }
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
                >
                  <option value="on_track">On Track</option>
                  <option value="at_risk">At Risk</option>
                  <option value="breached">Breached</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={formState.description}
                onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
                placeholder="Describe the issue or request..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs outline-hidden focus:ring-2 focus:ring-[#6222cc]"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
                className="text-xs h-9"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs h-9 font-semibold"
              >
                {editingTicket ? 'Save Changes' : 'Create Ticket'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Ticket"
        description={`Are you sure you want to delete ticket "${deleteTarget?.ticketId}" (${deleteTarget?.subject})?`}
      />
    </div>
  );
}
