'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  Clock,
  Plus,
  Search,
  RotateCcw,
  SquarePen,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertTriangle,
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
} from '@/service/api/ticketManagementApi';
import {
  EscalationModeChoice,
  EscalationTypeChoice,
  TicketEscalationRuleRecord,
  TicketPriorityChoice,
  useCreateTicketEscalationRuleMutation,
  useDeleteTicketEscalationRuleMutation,
  useFilterTicketEscalationRulesQuery,
  useGetSupportTeamsWithoutPaginationQuery,
  useGetTicketEscalationRuleListWithPaginationQuery,
  useGetTicketEscalationRulesWithoutPaginationQuery,
  useGetTicketWorkflowStepsWithoutPaginationQuery,
  useGetTicketWorkflowsWithoutPaginationQuery,
  useSearchTicketEscalationRulesQuery,
  useUpdateTicketEscalationRuleMutation,
} from '@/service/api/ticketAssignmentApi';
import { useTicketIdentity } from './ticketUiHelpers';

const PAGE_SIZE = 10;

const ESCALATION_TYPE_OPTIONS: Array<{ value: EscalationTypeChoice; label: string; requiresHours: boolean; manualOnly: boolean }> = [
  { value: 'Manual_Request', label: 'Manual Request (Executable Now)', requiresHours: false, manualOnly: true },
  { value: 'No_Allocation', label: 'No Allocation (Automatic On Hold)', requiresHours: true, manualOnly: false },
  { value: 'No_Update', label: 'No Update (Automatic On Hold)', requiresHours: true, manualOnly: false },
  { value: 'No_Resolution', label: 'No Resolution (Automatic On Hold)', requiresHours: true, manualOnly: false },
  { value: 'SLA_Breach', label: 'SLA Breach (Automatic On Hold)', requiresHours: false, manualOnly: false },
  { value: 'Customer_Request', label: 'Customer Request (Verification On Hold)', requiresHours: false, manualOnly: true },
];

const PRIORITY_CHOICES: TicketPriorityChoice[] = [
  'P0-Critical',
  'P1-High',
  'P2-Medium',
  'P3-Low',
];

export function EscalationRulesPanel() {
  const { currentUserId, currentOrgId } = useTicketIdentity();

  const [currentPage, setCurrentPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [appliedFilters, setAppliedFilters] = useState({
    mode: 'All',
    type: 'All',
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

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<TicketEscalationRuleRecord | null>(null);
  const [ruleName, setRuleName] = useState('');
  const [productId, setProductId] = useState('');
  const [workflowId, setWorkflowId] = useState('');
  const [workflowStepId, setWorkflowStepId] = useState('');
  const [escalationType, setEscalationType] = useState<EscalationTypeChoice>('Manual_Request');
  const [escalationMode, setEscalationMode] = useState<EscalationModeChoice>('Manual');
  const [priority, setPriority] = useState('');
  const [escalationHours, setEscalationHours] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<TicketEscalationRuleRecord | null>(null);

  // Lookups
  const { data: products = [] } = useGetTicketModulesDropdownQuery();
  const { data: organizations = [] } = useGetTicketOrganizationsQuery();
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

  const maxStepOrderByWorkflow = useMemo(() => {
    const m = new Map<number, number>();
    workflowSteps.forEach((s) => {
      const wid = resolveFkId(s.Workflow_Id);
      if (!wid) return;
      m.set(wid, Math.max(m.get(wid) || 0, s.Step_Order));
    });
    return m;
  }, [workflowSteps]);

  // Query strategy
  const hasExtraFilters =
    appliedFilters.mode !== 'All' ||
    appliedFilters.type !== 'All' ||
    appliedFilters.status !== 'All';
  const hasPriorityOnly = !hasExtraFilters && appliedFilters.priority !== 'All';
  const hasSearch = Boolean(debouncedSearch);

  const queryMode: 'unpaginated' | 'filter' | 'search' | 'list' = hasExtraFilters
    ? 'unpaginated'
    : hasPriorityOnly
      ? 'filter'
      : hasSearch
        ? 'search'
        : 'list';

  const listQuery = useGetTicketEscalationRuleListWithPaginationQuery(
    queryMode === 'list' ? { page: currentPage, page_size: PAGE_SIZE } : skipToken
  );
  const searchQuery = useSearchTicketEscalationRulesQuery(
    queryMode === 'search'
      ? { search: debouncedSearch, page: currentPage, page_size: PAGE_SIZE }
      : skipToken
  );
  const filterQuery = useFilterTicketEscalationRulesQuery(
    queryMode === 'filter'
      ? { Priority: appliedFilters.priority, page: currentPage }
      : skipToken
  );
  const unpaginatedQuery = useGetTicketEscalationRulesWithoutPaginationQuery(
    queryMode === 'unpaginated' ? undefined : skipToken
  );

  const [createRule, { isLoading: creating }] = useCreateTicketEscalationRuleMutation();
  const [updateRule, { isLoading: updating }] = useUpdateTicketEscalationRuleMutation();
  const [deleteRule, { isLoading: deleting }] = useDeleteTicketEscalationRuleMutation();
  const isSaving = creating || updating;

  const { rules, totalCount, isLoading, errorObj, refetchActive } = useMemo(() => {
    if (queryMode === 'unpaginated') {
      const raw = unpaginatedQuery.data || [];
      const filtered = raw.filter((r) => {
        if (effectiveOrgId) {
          const rOrg = resolveFkId(r.Organization_Id);
          if (rOrg && rOrg !== effectiveOrgId) return false;
        }
        if (appliedFilters.mode !== 'All' && r.Escalation_Mode !== appliedFilters.mode) {
          return false;
        }
        if (appliedFilters.type !== 'All' && r.Escalation_Type !== appliedFilters.type) {
          return false;
        }
        if (appliedFilters.priority !== 'All' && (r.Priority || '') !== appliedFilters.priority) {
          return false;
        }
        if (
          appliedFilters.status !== 'All' &&
          Boolean(r.is_active) !== (appliedFilters.status === 'active')
        ) {
          return false;
        }
        if (debouncedSearch) {
          const q = debouncedSearch.toLowerCase();
          const hay = `${r.Rule_Name} ${r.Escalation_Type} ${r.Escalation_Mode} ${r.Priority || ''}`.toLowerCase();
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

  // Dependent dropdowns inside modal
  const eligibleWorkflows = useMemo(() => {
    const pid = Number(productId);
    if (!Number.isFinite(pid) || pid <= 0) return [];
    return workflows.filter(
      (w) => w.is_active && !w.Is_Deleted && resolveFkId(w.Product_Id) === pid
    );
  }, [workflows, productId]);

  const eligibleSteps = useMemo(() => {
    const wid = Number(workflowId);
    if (!Number.isFinite(wid) || wid <= 0) return [];
    const maxOrder = maxStepOrderByWorkflow.get(wid) || 0;
    return workflowSteps
      .filter((s) => resolveFkId(s.Workflow_Id) === wid)
      .sort((a, b) => a.Step_Order - b.Step_Order)
      .map((s) => ({
        step: s,
        isFinal: s.Step_Order >= maxOrder,
      }));
  }, [workflowSteps, workflowId, maxStepOrderByWorkflow]);

  const selectedTypeConfig = useMemo(
    () => ESCALATION_TYPE_OPTIONS.find((t) => t.value === escalationType),
    [escalationType]
  );

  const isSelectedStepFinal = useMemo(() => {
    const sid = Number(workflowStepId);
    if (!sid) return false;
    const found = eligibleSteps.find((item) => item.step.id === sid);
    return Boolean(found?.isFinal);
  }, [eligibleSteps, workflowStepId]);

  const openCreateModal = () => {
    setEditingRule(null);
    setRuleName('');
    setProductId('');
    setWorkflowId('');
    setWorkflowStepId('');
    setEscalationType('Manual_Request');
    setEscalationMode('Manual');
    setPriority('');
    setEscalationHours('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (rule: TicketEscalationRuleRecord) => {
    const sid = resolveFkId(rule.WorkflowStep_Id);
    const step = sid ? stepMap.get(sid) : undefined;
    const wid = step ? resolveFkId(step.Workflow_Id) : null;
    const wf = wid ? workflowMap.get(wid) : undefined;
    const pid = wf ? resolveFkId(wf.Product_Id) : null;

    setEditingRule(rule);
    setRuleName(rule.Rule_Name || '');
    setProductId(pid ? String(pid) : '');
    setWorkflowId(wid ? String(wid) : '');
    setWorkflowStepId(sid ? String(sid) : '');
    setEscalationType((rule.Escalation_Type as EscalationTypeChoice) || 'Manual_Request');
    setEscalationMode((rule.Escalation_Mode as EscalationModeChoice) || 'Manual');
    setPriority(rule.Priority || '');
    setEscalationHours(
      rule.Escalation_Hours !== null && rule.Escalation_Hours !== undefined
        ? String(rule.Escalation_Hours)
        : ''
    );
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
    if (!workflowStepId) {
      toast.error('Current Workflow Step is required');
      return;
    }
    if (isSelectedStepFinal) {
      toast.error(
        'Cannot configure an executable escalation rule on the final workflow step'
      );
      return;
    }

    const requiresHours = Boolean(selectedTypeConfig?.requiresHours);
    const hoursVal = requiresHours ? Number(escalationHours) : null;
    if (requiresHours && (!Number.isFinite(hoursVal) || (hoursVal || 0) < 1)) {
      toast.error('Escalation Hours (minimum 1) is required for this escalation type');
      return;
    }

    const finalMode: EscalationModeChoice = selectedTypeConfig?.manualOnly
      ? 'Manual'
      : escalationMode;

    const payload = {
      Organization_Id: editingRule
        ? resolveFkId(editingRule.Organization_Id) ?? effectiveOrgId
        : effectiveOrgId,
      Rule_Name: ruleName.trim(),
      WorkflowStep_Id: Number(workflowStepId),
      Escalation_Type: escalationType,
      Escalation_Mode: finalMode,
      Priority: priority || null,
      Escalation_Hours: requiresHours ? hoursVal : null,
      is_active: isActive,
    };

    try {
      if (editingRule) {
        await updateRule({
          id: editingRule.id,
          ...payload,
          ...(currentUserId ? { Updated_By: currentUserId } : {}),
        }).unwrap();
        toast.success(`Escalation rule "${ruleName.trim()}" updated`);
      } else {
        await createRule({
          ...payload,
          ...(currentUserId ? { Created_By: currentUserId } : {}),
        }).unwrap();
        toast.success(`Escalation rule "${ruleName.trim()}" created`);
      }
      setModalOpen(false);
      setEditingRule(null);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save escalation rule'));
    }
  };

  const handleDeleteRule = async () => {
    if (!deleteTarget) return;
    try {
      await deleteRule(deleteTarget.id).unwrap();
      toast.success(`Escalation rule "${deleteTarget.Rule_Name}" deleted`);
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to delete escalation rule'));
    }
  };

  const startIndex = totalCount === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, totalCount);

  return (
    <div className="space-y-4">
      {/* On-Hold Notice */}
      <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Automatic Escalation Execution is ON HOLD:</span>{' '}
          Celery / Celery Beat background timers and automatic ticket transfers are currently disabled. Only{' '}
          <code className="px-1 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 font-semibold">
            Manual_Request
          </code>{' '}
          rules with{' '}
          <code className="px-1 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 font-semibold">
            Manual
          </code>{' '}
          mode can be executed manually.
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#6222cc]" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Ticket Escalation Rules
              </h3>
              <p className="text-[11px] text-slate-500">
                Configure manual escalation triggers per workflow step. Next destination team is derived from the workflow.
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
              Add Escalation Rule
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
              placeholder="Search rule name, escalation type, mode..."
              className="pl-9 h-9 text-xs"
            />
          </div>

          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium cursor-pointer"
          >
            <option value="All">Mode: All</option>
            <option value="Manual">Mode: Manual</option>
            <option value="Automatic">Mode: Automatic (On Hold)</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium cursor-pointer"
          >
            <option value="All">Type: All</option>
            {ESCALATION_TYPE_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>
                Type: {t.value}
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
                mode: modeFilter,
                type: typeFilter,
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
              setModeFilter('All');
              setTypeFilter('All');
              setPriorityFilter('All');
              setStatusFilter('All');
              setAppliedFilters({
                mode: 'All',
                type: 'All',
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
            {extractTicketApiError(errorObj, 'Failed to load escalation rules')}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
              <tr>
                <th className="px-3 py-3 w-10">#</th>
                <th className="px-3 py-3">Rule Name</th>
                <th className="px-3 py-3">Product</th>
                <th className="px-3 py-3">Workflow &amp; Step</th>
                <th className="px-3 py-3">Type</th>
                <th className="px-3 py-3">Mode</th>
                <th className="px-3 py-3">Priority</th>
                <th className="px-3 py-3">Hours</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading && rules.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-slate-500">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                      <span>Loading escalation rules...</span>
                    </div>
                  </td>
                </tr>
              ) : rules.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-slate-400">
                    No escalation rules configured.
                  </td>
                </tr>
              ) : (
                rules.map((r, idx) => {
                  const sid = resolveFkId(r.WorkflowStep_Id);
                  const step = sid ? stepMap.get(sid) : undefined;
                  const wid = step ? resolveFkId(step.Workflow_Id) : null;
                  const wf = wid ? workflowMap.get(wid) : undefined;
                  const pid = wf ? resolveFkId(wf.Product_Id) : null;
                  const tid = step ? resolveFkId(step.Team_Id) : null;
                  const team = tid ? teamMap.get(tid) : undefined;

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
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {wf ? wf.Workflow_Name : sid ? `Step #${sid}` : '—'}
                        </div>
                        {step && (
                          <div className="text-[11px] text-slate-500">
                            Step {step.Step_Order} — {team?.Team_Name || `Team #${tid}`} (
                            {team?.Ticket_Level || ''})
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap font-medium">
                        {r.Escalation_Type}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-full text-[11px] font-semibold',
                            r.Escalation_Mode === 'Manual'
                              ? 'bg-purple-100 text-[#6222cc]'
                              : 'bg-amber-100 text-amber-800'
                          )}
                        >
                          {r.Escalation_Mode}
                          {r.Escalation_Mode === 'Automatic' ? ' (On Hold)' : ''}
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">{r.Priority || 'Any'}</td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        {r.Escalation_Hours ?? '—'}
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
                            title="Edit Escalation Rule"
                            className="p-1.5 rounded-md text-slate-700 hover:text-[#6222cc] hover:bg-slate-100 cursor-pointer"
                          >
                            <SquarePen className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(r)}
                            title="Delete Escalation Rule"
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
            Showing {startIndex} - {endIndex} of {totalCount} escalation rules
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
      </div>

      {/* Add / Edit Escalation Rule Modal */}
      <Dialog open={modalOpen} onOpenChange={(o) => !isSaving && setModalOpen(o)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {editingRule
                ? `Edit Escalation Rule — ${editingRule.Rule_Name}`
                : 'Add Escalation Rule'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveRule} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">Rule Name *</label>
              <Input
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                placeholder="e.g. Education L1 Technical Escalation"
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Product (Filter) *</label>
                <select
                  value={productId}
                  onChange={(e) => {
                    setProductId(e.target.value);
                    setWorkflowId('');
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
                <label className="block font-semibold mb-1">Workflow (Filter) *</label>
                <select
                  value={workflowId}
                  disabled={!productId}
                  onChange={(e) => {
                    setWorkflowId(e.target.value);
                    setWorkflowStepId('');
                  }}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs disabled:opacity-50"
                  required
                >
                  <option value="">
                    {productId ? 'Select Workflow' : 'Select Product first'}
                  </option>
                  {eligibleWorkflows.map((w) => (
                    <option key={w.id} value={String(w.id)}>
                      {w.Workflow_Name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Current Workflow Step *</label>
              <select
                value={workflowStepId}
                disabled={!workflowId}
                onChange={(e) => setWorkflowStepId(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs disabled:opacity-50"
                required
              >
                <option value="">
                  {workflowId ? 'Select Current Workflow Step' : 'Select Workflow first'}
                </option>
                {eligibleSteps.map(({ step, isFinal }) => {
                  const tid = resolveFkId(step.Team_Id);
                  const team = tid ? teamMap.get(tid) : undefined;
                  return (
                    <option key={step.id} value={String(step.id)} disabled={isFinal}>
                      Step {step.Step_Order} — {team?.Team_Name || `Team #${tid}`} (
                      {team?.Ticket_Level || ''})
                      {isFinal ? ' [Final Step — Cannot Escalate]' : ''}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Escalation Type *</label>
                <select
                  value={escalationType}
                  onChange={(e) => {
                    const nextType = e.target.value as EscalationTypeChoice;
                    setEscalationType(nextType);
                    const cfg = ESCALATION_TYPE_OPTIONS.find((t) => t.value === nextType);
                    if (cfg?.manualOnly) {
                      setEscalationMode('Manual');
                    }
                    if (!cfg?.requiresHours) {
                      setEscalationHours('');
                    }
                  }}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                  required
                >
                  {ESCALATION_TYPE_OPTIONS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Escalation Mode *</label>
                <select
                  value={selectedTypeConfig?.manualOnly ? 'Manual' : escalationMode}
                  disabled={Boolean(selectedTypeConfig?.manualOnly)}
                  onChange={(e) =>
                    setEscalationMode(e.target.value as EscalationModeChoice)
                  }
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs disabled:opacity-60"
                  required
                >
                  <option value="Manual">Manual</option>
                  {!selectedTypeConfig?.manualOnly && (
                    <option value="Automatic">Automatic (Execution On Hold)</option>
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
              <div>
                <label className="block font-semibold mb-1">
                  Escalation Hours {selectedTypeConfig?.requiresHours ? '*' : '(N/A)'}
                </label>
                <Input
                  type="number"
                  min={1}
                  disabled={!selectedTypeConfig?.requiresHours}
                  value={selectedTypeConfig?.requiresHours ? escalationHours : ''}
                  onChange={(e) => setEscalationHours(e.target.value)}
                  placeholder={selectedTypeConfig?.requiresHours ? 'e.g. 4' : 'Null for Manual/SLA'}
                  className="h-9 text-xs disabled:opacity-50"
                  required={Boolean(selectedTypeConfig?.requiresHours)}
                />
              </div>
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
                disabled={isSaving || isSelectedStepFinal}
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
        title="Delete Escalation Rule"
        description={`Are you sure you want to delete escalation rule "${deleteTarget?.Rule_Name}"?`}
      />
    </div>
  );
}

