'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  Users,
  Plus,
  Search,
  RotateCcw,
  SquarePen,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import {
  extractTicketApiError,
  resolveFkId,
  useGetTicketModulesDropdownQuery,
  useGetTicketOrganizationsQuery,
  useGetTicketSupportUsersQuery,
} from '@/service/api/ticketManagementApi';
import {
  AssignmentRuleTicketType,
  TicketAssignmentRuleRecord,
  TicketPriorityChoice,
  useCreateTicketAssignmentRuleMutation,
  useDeleteTicketAssignmentRuleMutation,
  useFilterTicketAssignmentRulesQuery,
  useGetSupportTeamsWithoutPaginationQuery,
  useGetTicketAssignmentRuleListWithPaginationQuery,
  useGetTicketAssignmentRulesWithoutPaginationQuery,
  useGetTicketWorkflowStepsWithoutPaginationQuery,
  useGetTicketWorkflowsWithoutPaginationQuery,
  useSearchTicketAssignmentRulesQuery,
  useUpdateTicketAssignmentRuleMutation,
} from '@/service/api/ticketAssignmentApi';
import { useTicketIdentity } from './ticketUiHelpers';

const PAGE_SIZE = 10;
const TICKET_TYPES: AssignmentRuleTicketType[] = ['Customer', 'Partner', 'Internal'];
const PRIORITY_CHOICES: TicketPriorityChoice[] = [
  'P0-Critical',
  'P1-High',
  'P2-Medium',
  'P3-Low',
];

export function AssignmentRulesPanel() {
  const { currentUserId, currentOrgId } = useTicketIdentity();

  const [currentPage, setCurrentPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [productFilter, setProductFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [appliedFilters, setAppliedFilters] = useState({
    productId: 'All',
    typeName: 'All',
    priority: 'All',
    status: 'All',
  });

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Form Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<TicketAssignmentRuleRecord | null>(null);
  const [ruleName, setRuleName] = useState('');
  const [productId, setProductId] = useState('');
  const [typeName, setTypeName] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');
  const [selectedWorkflowId, setSelectedWorkflowId] = useState('');
  const [workflowStepId, setWorkflowStepId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<TicketAssignmentRuleRecord | null>(null);

  // Lookups
  const { data: products = [] } = useGetTicketModulesDropdownQuery();
  const { data: organizations = [] } = useGetTicketOrganizationsQuery();
  const { data: users = [] } = useGetTicketSupportUsersQuery();
  const { data: workflows = [] } = useGetTicketWorkflowsWithoutPaginationQuery();
  const { data: workflowSteps = [] } = useGetTicketWorkflowStepsWithoutPaginationQuery();
  const { data: teams = [] } = useGetSupportTeamsWithoutPaginationQuery();

  const effectiveOrgId = currentOrgId ?? organizations[0]?.id ?? null;

  const productMap = useMemo(() => {
    const m = new Map<number, string>();
    products.forEach((p) => {
      const n = Number(p.id);
      if (Number.isFinite(n)) m.set(n, p.name);
    });
    return m;
  }, [products]);

  const userMap = useMemo(() => {
    const m = new Map<number, string>();
    users.forEach((u) => m.set(u.id, u.name));
    return m;
  }, [users]);

  const workflowMap = useMemo(() => {
    const m = new Map<number, (typeof workflows)[number]>();
    workflows.forEach((w) => m.set(w.id, w));
    return m;
  }, [workflows]);

  const teamMap = useMemo(() => {
    const m = new Map<number, (typeof teams)[number]>();
    teams.forEach((t) => m.set(t.id, t));
    return m;
  }, [teams]);

  const stepMap = useMemo(() => {
    const m = new Map<number, (typeof workflowSteps)[number]>();
    workflowSteps.forEach((s) => m.set(s.id, s));
    return m;
  }, [workflowSteps]);

  // Query strategy
  const hasExtraFilters =
    appliedFilters.productId !== 'All' ||
    appliedFilters.priority !== 'All' ||
    appliedFilters.status !== 'All';
  const hasTypeOnly = !hasExtraFilters && appliedFilters.typeName !== 'All';
  const hasSearch = Boolean(debouncedSearch);

  const queryMode: 'unpaginated' | 'filter' | 'search' | 'list' = hasExtraFilters
    ? 'unpaginated'
    : hasTypeOnly
      ? 'filter'
      : hasSearch
        ? 'search'
        : 'list';

  const listQuery = useGetTicketAssignmentRuleListWithPaginationQuery(
    queryMode === 'list' ? { page: currentPage, page_size: PAGE_SIZE } : skipToken
  );
  const searchQuery = useSearchTicketAssignmentRulesQuery(
    queryMode === 'search'
      ? { search: debouncedSearch, page: currentPage, page_size: PAGE_SIZE }
      : skipToken
  );
  const filterQuery = useFilterTicketAssignmentRulesQuery(
    queryMode === 'filter'
      ? { Type_Name: appliedFilters.typeName, page: currentPage }
      : skipToken
  );
  const unpaginatedQuery = useGetTicketAssignmentRulesWithoutPaginationQuery(
    queryMode === 'unpaginated' ? undefined : skipToken
  );

  const [createRule, { isLoading: creating }] = useCreateTicketAssignmentRuleMutation();
  const [updateRule, { isLoading: updating }] = useUpdateTicketAssignmentRuleMutation();
  const [deleteRule, { isLoading: deleting }] = useDeleteTicketAssignmentRuleMutation();
  const isSaving = creating || updating;

  const { rules, totalCount, isLoading, errorObj, refetchActive } = useMemo(() => {
    if (queryMode === 'unpaginated') {
      const raw = unpaginatedQuery.data || [];
      const filtered = raw.filter((r) => {
        if (effectiveOrgId) {
          const rOrg = resolveFkId(r.Organization_Id);
          if (rOrg && rOrg !== effectiveOrgId) return false;
        }
        if (appliedFilters.productId !== 'All') {
          if (String(resolveFkId(r.Product_Id)) !== appliedFilters.productId) {
            return false;
          }
        }
        if (appliedFilters.typeName !== 'All') {
          if ((r.Type_Name || '') !== appliedFilters.typeName) return false;
        }
        if (appliedFilters.priority !== 'All') {
          if ((r.Priority || '') !== appliedFilters.priority) return false;
        }
        if (appliedFilters.status !== 'All') {
          if (Boolean(r.is_active) !== (appliedFilters.status === 'active')) {
            return false;
          }
        }
        if (debouncedSearch) {
          const q = debouncedSearch.toLowerCase();
          const hay = `${r.Rule_Name} ${r.Type_Name || ''} ${r.Category || ''} ${r.Priority || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      const start = (currentPage - 1) * PAGE_SIZE;
      return {
        rules: filtered.slice(start, start + PAGE_SIZE),
        totalCount: filtered.length,
        isLoading: unpaginatedQuery.isLoading || unpaginatedQuery.isFetching,
        errorObj: unpaginatedQuery.error,
        refetchActive: unpaginatedQuery.refetch,
      };
    }

    const activeQ =
      queryMode === 'filter'
        ? filterQuery
        : queryMode === 'search'
          ? searchQuery
          : listQuery;

    return {
      rules: activeQ.data?.results || [],
      totalCount: activeQ.data?.count ?? 0,
      isLoading: activeQ.isLoading || activeQ.isFetching,
      errorObj: activeQ.error,
      refetchActive: activeQ.refetch,
    };
  }, [
    queryMode,
    unpaginatedQuery,
    filterQuery,
    searchQuery,
    listQuery,
    appliedFilters,
    debouncedSearch,
    currentPage,
    effectiveOrgId,
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  // Dependent dropdowns inside Add/Edit modal
  const eligibleWorkflowsForProduct = useMemo(() => {
    const pid = Number(productId);
    if (!Number.isFinite(pid) || pid <= 0) return [];
    return workflows.filter(
      (w) => w.is_active && !w.Is_Deleted && resolveFkId(w.Product_Id) === pid
    );
  }, [workflows, productId]);

  const eligibleStepsForWorkflow = useMemo(() => {
    const wid = Number(selectedWorkflowId);
    if (!Number.isFinite(wid) || wid <= 0) return [];
    return workflowSteps
      .filter((s) => resolveFkId(s.Workflow_Id) === wid)
      .sort((a, b) => a.Step_Order - b.Step_Order);
  }, [workflowSteps, selectedWorkflowId]);

  const openCreateModal = () => {
    setEditingRule(null);
    setRuleName('');
    setProductId('');
    setTypeName('');
    setCategory('');
    setPriority('');
    setSelectedWorkflowId('');
    setWorkflowStepId('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (rule: TicketAssignmentRuleRecord) => {
    const stepId = resolveFkId(rule.WorkflowStep_Id);
    const step = stepId ? stepMap.get(stepId) : undefined;
    const wfId = step ? resolveFkId(step.Workflow_Id) : null;

    setEditingRule(rule);
    setRuleName(rule.Rule_Name || '');
    setProductId(resolveFkId(rule.Product_Id) ? String(resolveFkId(rule.Product_Id)) : '');
    setTypeName(rule.Type_Name || '');
    setCategory(rule.Category || '');
    setPriority(rule.Priority || '');
    setSelectedWorkflowId(wfId ? String(wfId) : '');
    setWorkflowStepId(stepId ? String(stepId) : '');
    setIsActive(Boolean(rule.is_active));
    setModalOpen(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveOrgId) {
      toast.error('Organization context is required');
      return;
    }
    if (!ruleName.trim()) {
      toast.error('Rule Name is required');
      return;
    }
    if (!productId) {
      toast.error('Product is required');
      return;
    }
    if (!workflowStepId) {
      toast.error('Workflow Step is required');
      return;
    }

    const payload = {
      Organization_Id: editingRule
        ? resolveFkId(editingRule.Organization_Id) ?? effectiveOrgId
        : effectiveOrgId,
      Rule_Name: ruleName.trim(),
      Product_Id: Number(productId),
      Type_Name: typeName || null,
      Category: category.trim() || null,
      Priority: priority || null,
      WorkflowStep_Id: Number(workflowStepId),
      is_active: isActive,
    };

    try {
      if (editingRule) {
        await updateRule({
          id: editingRule.id,
          ...payload,
          ...(currentUserId ? { Updated_By: currentUserId } : {}),
        }).unwrap();
        toast.success(`Assignment rule "${ruleName.trim()}" updated`);
      } else {
        await createRule({
          ...payload,
          ...(currentUserId ? { Created_By: currentUserId } : {}),
        }).unwrap();
        toast.success(`Assignment rule "${ruleName.trim()}" created`);
      }
      setModalOpen(false);
      setEditingRule(null);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save assignment rule'));
    }
  };

  const handleDeleteRule = async () => {
    if (!deleteTarget) return;
    try {
      await deleteRule(deleteTarget.id).unwrap();
      toast.success(`Assignment rule "${deleteTarget.Rule_Name}" deleted`);
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to delete assignment rule'));
    }
  };

  const startIndex = totalCount === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, totalCount);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-[#6222cc]" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Assignment Rules (Recommendations Only)
            </h3>
            <p className="text-[11px] text-slate-500">
              Rules recommend the initial Workflow Step &amp; Team Lead for incoming tickets without auto-assigning.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetchActive()}
            className="h-8 px-2.5 text-xs cursor-pointer"
          >
            <RefreshCw className={cn('h-3.5 w-3.5 mr-1', isLoading && 'animate-spin')} />
            Refresh
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={openCreateModal}
            className="h-8 px-3 text-xs font-semibold bg-[#6222cc] hover:bg-[#5219b0] text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Assignment Rule
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search rule name, category, type, priority..."
            className="pl-9 h-9 text-xs"
          />
        </div>

        <select
          value={productFilter}
          onChange={(e) => setProductFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium cursor-pointer"
        >
          <option value="All">Product: All</option>
          {products.map((p) => (
            <option key={p.id} value={String(p.id)}>
              Product: {p.name}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium cursor-pointer"
        >
          <option value="All">Type: All</option>
          {TICKET_TYPES.map((t) => (
            <option key={t} value={t}>
              Type: {t}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium cursor-pointer"
        >
          <option value="All">Priority: All</option>
          {PRIORITY_CHOICES.map((p) => (
            <option key={p} value={p}>
              Priority: {p}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium cursor-pointer"
        >
          <option value="All">Status: All</option>
          <option value="active">Status: Active</option>
          <option value="inactive">Status: Inactive</option>
        </select>

        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setAppliedFilters({
              productId: productFilter,
              typeName: typeFilter,
              priority: priorityFilter,
              status: statusFilter,
            });
            setCurrentPage(1);
          }}
          className="h-9 px-3 text-xs font-semibold border-[#6222cc]/40 text-[#6222cc] cursor-pointer"
        >
          Apply
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setSearchInput('');
            setDebouncedSearch('');
            setProductFilter('All');
            setTypeFilter('All');
            setPriorityFilter('All');
            setStatusFilter('All');
            setAppliedFilters({
              productId: 'All',
              typeName: 'All',
              priority: 'All',
              status: 'All',
            });
            setCurrentPage(1);
          }}
          className="h-9 px-3 text-xs cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5 mr-1" />
          Reset
        </Button>
      </div>

      {errorObj && (
        <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/30 border-b text-xs text-rose-700">
          {extractTicketApiError(errorObj, 'Failed to load assignment rules')}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
            <tr>
              <th className="px-3 py-3 w-10">#</th>
              <th className="px-3 py-3">Rule Name</th>
              <th className="px-3 py-3">Product</th>
              <th className="px-3 py-3">Conditions</th>
              <th className="px-3 py-3">Recommended Workflow</th>
              <th className="px-3 py-3">Recommended Team</th>
              <th className="px-3 py-3">Team Lead</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {isLoading && rules.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-slate-500">
                  <div className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                    <span>Loading assignment rules...</span>
                  </div>
                </td>
              </tr>
            ) : rules.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-slate-400">
                  No assignment rules configured.
                </td>
              </tr>
            ) : (
              rules.map((r, idx) => {
                const pid = resolveFkId(r.Product_Id);
                const stepId = resolveFkId(r.WorkflowStep_Id);
                const step = stepId ? stepMap.get(stepId) : undefined;
                const wfId = step ? resolveFkId(step.Workflow_Id) : null;
                const wf = wfId ? workflowMap.get(wfId) : undefined;
                const tid = step ? resolveFkId(step.Team_Id) : null;
                const team = tid ? teamMap.get(tid) : undefined;
                const leadId = team ? resolveFkId(team.Team_Lead) : null;

                const conds: string[] = [];
                if (r.Type_Name) conds.push(`Type: ${r.Type_Name}`);
                if (r.Category) conds.push(`Category: ${r.Category}`);
                if (r.Priority) conds.push(`Priority: ${r.Priority}`);

                return (
                  <tr key={r.id} className="hover:bg-purple-50/25">
                    <td className="px-3 py-3 font-semibold">
                      {(safePage - 1) * PAGE_SIZE + idx + 1}
                    </td>
                    <td className="px-3 py-3 font-bold text-slate-900 dark:text-slate-100">
                      {r.Rule_Name}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {pid ? productMap.get(pid) || `Product #${pid}` : '—'}
                    </td>
                    <td className="px-3 py-3">
                      {conds.length === 0 ? (
                        <span className="text-slate-400">Any (All tickets of product)</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {conds.map((c) => (
                            <span
                              key={c}
                              className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-medium"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {wf
                        ? `${wf.Workflow_Name}${step ? ` (Step ${step.Step_Order})` : ''}`
                        : stepId
                          ? `Step #${stepId}`
                          : '—'}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {team ? `${team.Team_Name} (${team.Ticket_Level})` : '—'}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {leadId ? userMap.get(leadId) || `User #${leadId}` : '—'}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[11px] font-semibold',
                          r.is_active
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                        )}
                      >
                        {r.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(r)}
                          title="Edit Assignment Rule"
                          className="p-1.5 rounded-md text-slate-700 hover:text-[#6222cc] hover:bg-slate-100 cursor-pointer"
                        >
                          <SquarePen className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(r)}
                          title="Delete Assignment Rule"
                          className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
        <div>
          Showing {startIndex} - {endIndex} of {totalCount} rules
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1 || isLoading}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="w-8 h-8 rounded-md border flex items-center justify-center disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-2 font-semibold">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages || isLoading}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className="w-8 h-8 rounded-md border flex items-center justify-center disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={(o) => !isSaving && setModalOpen(o)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {editingRule ? `Edit Assignment Rule — ${editingRule.Rule_Name}` : 'Add Assignment Rule'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveRule} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">Rule Name *</label>
              <Input
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                placeholder="e.g. Education Customer Support"
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Product *</label>
                <select
                  value={productId}
                  onChange={(e) => {
                    setProductId(e.target.value);
                    setSelectedWorkflowId('');
                    setWorkflowStepId('');
                  }}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                  required
                >
                  <option value="">Select Product</option>
                  {products.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Ticket Type (Optional)</label>
                <select
                  value={typeName}
                  onChange={(e) => setTypeName(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                >
                  <option value="">Any Type</option>
                  {TICKET_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Category (Optional)</label>
                <Input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Leave empty for any category"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Priority (Optional)</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                >
                  <option value="">Any Priority</option>
                  {PRIORITY_CHOICES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">
                Assignment Workflow (Filter)
              </label>
              <select
                value={selectedWorkflowId}
                disabled={!productId}
                onChange={(e) => {
                  setSelectedWorkflowId(e.target.value);
                  setWorkflowStepId('');
                }}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs disabled:opacity-50"
              >
                <option value="">
                  {productId ? 'Select Workflow' : 'Select Product first'}
                </option>
                {eligibleWorkflowsForProduct.map((w) => (
                  <option key={w.id} value={String(w.id)}>
                    {w.Workflow_Name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1">
                Recommended Workflow Step *
              </label>
              <select
                value={workflowStepId}
                disabled={!selectedWorkflowId}
                onChange={(e) => setWorkflowStepId(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs disabled:opacity-50"
                required
              >
                <option value="">
                  {selectedWorkflowId ? 'Select Workflow Step' : 'Select Workflow first'}
                </option>
                {eligibleStepsForWorkflow.map((s) => {
                  const tid = resolveFkId(s.Team_Id);
                  const team = tid ? teamMap.get(tid) : undefined;
                  const leadId = team ? resolveFkId(team.Team_Lead) : null;
                  const leadName = leadId ? userMap.get(leadId) || `User #${leadId}` : '—';
                  return (
                    <option key={s.id} value={String(s.id)}>
                      Step {s.Step_Order} — {team?.Team_Name || `Team #${tid}`} (
                      {team?.Ticket_Level || ''}) • Lead: {leadName}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
              <span className="font-semibold">Active Status</span>
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive(!isActive)}
                className={cn(
                  'relative inline-flex h-5 w-9 rounded-full transition-colors cursor-pointer',
                  isActive ? 'bg-[#6222cc]' : 'bg-slate-300'
                )}
              >
                <span
                  className={cn(
                    'inline-block h-4 w-4 mt-0.5 ml-0.5 rounded-full bg-white transition-transform',
                    isActive && 'translate-x-4'
                  )}
                />
              </button>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={isSaving}
                className="text-xs h-9"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs h-9 font-semibold"
              >
                {isSaving
                  ? 'Saving...'
                  : editingRule
                    ? 'Update Rule'
                    : 'Create Rule'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleDeleteRule}
        isDeleting={deleting}
        title="Delete Assignment Rule"
        description={`Are you sure you want to delete assignment rule "${deleteTarget?.Rule_Name}"?`}
      />
    </div>
  );
}

