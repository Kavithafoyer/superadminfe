'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  Network,
  Plus,
  Search,
  RotateCcw,
  SquarePen,
  Trash2,
  ListOrdered,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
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
  TicketAssignmentWorkflowRecord,
  TicketAssignmentWorkflowStepRecord,
  useCreateTicketWorkflowMutation,
  useCreateTicketWorkflowStepMutation,
  useDeleteTicketWorkflowMutation,
  useDeleteTicketWorkflowStepMutation,
  useGetSupportTeamsWithoutPaginationQuery,
  useGetTicketWorkflowListWithPaginationQuery,
  useGetTicketWorkflowStepsWithoutPaginationQuery,
  useGetTicketWorkflowsWithoutPaginationQuery,
  useSearchTicketWorkflowsQuery,
  useUpdateTicketWorkflowMutation,
  useUpdateTicketWorkflowStepMutation,
} from '@/service/api/ticketAssignmentApi';
import { useTicketIdentity } from './ticketUiHelpers';

const PAGE_SIZE = 10;

interface DraftStep {
  localKey: string;
  id?: number;
  Team_Id: string;
  Step_Order: number;
}

export function AssignmentWorkflowsPanel() {
  const { currentUserId, currentOrgId } = useTicketIdentity();

  const [currentPage, setCurrentPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [productFilter, setProductFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [appliedFilters, setAppliedFilters] = useState({
    productId: 'All',
    status: 'All',
  });

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Workflow Modal State
  const [workflowModalOpen, setWorkflowModalOpen] = useState(false);
  const [editingWorkflow, setEditingWorkflow] =
    useState<TicketAssignmentWorkflowRecord | null>(null);
  const [wfName, setWfName] = useState('');
  const [wfProductId, setWfProductId] = useState('');
  const [wfDescription, setWfDescription] = useState('');
  const [wfActive, setWfActive] = useState(true);
  const [draftSteps, setDraftSteps] = useState<DraftStep[]>([]);
  const [stepCreationError, setStepCreationError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<TicketAssignmentWorkflowRecord | null>(null);

  // Separate Steps Modal State
  const [stepsModalWorkflow, setStepsModalWorkflow] =
    useState<TicketAssignmentWorkflowRecord | null>(null);
  const [newStepTeamId, setNewStepTeamId] = useState('');
  const [newStepOrder, setNewStepOrder] = useState(1);
  const [editingStepId, setEditingStepId] = useState<number | null>(null);
  const [editingStepTeamId, setEditingStepTeamId] = useState('');
  const [editingStepOrder, setEditingStepOrder] = useState(1);

  // Lookups
  const { data: products = [] } = useGetTicketModulesDropdownQuery();
  const { data: organizations = [] } = useGetTicketOrganizationsQuery();
  const { data: users = [] } = useGetTicketSupportUsersQuery();
  const { data: allTeams = [] } = useGetSupportTeamsWithoutPaginationQuery();
  const {
    data: allSteps = [],
    error: stepsError,
    refetch: refetchSteps,
  } = useGetTicketWorkflowStepsWithoutPaginationQuery();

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

  const teamMap = useMemo(() => {
    const m = new Map<number, (typeof allTeams)[number]>();
    allTeams.forEach((t) => m.set(t.id, t));
    return m;
  }, [allTeams]);

  const stepsByWorkflowId = useMemo(() => {
    const map = new Map<number, TicketAssignmentWorkflowStepRecord[]>();
    allSteps.forEach((step) => {
      const wfId = resolveFkId(step.Workflow_Id);
      if (!wfId) return;
      const list = map.get(wfId) || [];
      list.push(step);
      map.set(wfId, list);
    });
    map.forEach((list) => list.sort((a, b) => a.Step_Order - b.Step_Order));
    return map;
  }, [allSteps]);

  // Query mode
  const hasFilters =
    appliedFilters.productId !== 'All' || appliedFilters.status !== 'All';
  const hasSearch = Boolean(debouncedSearch);
  const queryMode: 'unpaginated' | 'search' | 'list' = hasFilters
    ? 'unpaginated'
    : hasSearch
      ? 'search'
      : 'list';

  const listQuery = useGetTicketWorkflowListWithPaginationQuery(
    queryMode === 'list' ? { page: currentPage, page_size: PAGE_SIZE } : skipToken
  );
  const searchQuery = useSearchTicketWorkflowsQuery(
    queryMode === 'search'
      ? { search: debouncedSearch, page: currentPage, page_size: PAGE_SIZE }
      : skipToken
  );
  const unpaginatedQuery = useGetTicketWorkflowsWithoutPaginationQuery(
    queryMode === 'unpaginated' ? undefined : skipToken
  );

  const [createWorkflow, { isLoading: creatingWf }] = useCreateTicketWorkflowMutation();
  const [updateWorkflow, { isLoading: updatingWf }] = useUpdateTicketWorkflowMutation();
  const [deleteWorkflow, { isLoading: deletingWf }] = useDeleteTicketWorkflowMutation();
  const [createStep, { isLoading: creatingStep }] = useCreateTicketWorkflowStepMutation();
  const [updateStep, { isLoading: updatingStep }] = useUpdateTicketWorkflowStepMutation();
  const [deleteStep, { isLoading: deletingStep }] = useDeleteTicketWorkflowStepMutation();

  const isSavingWorkflow = creatingWf || updatingWf || creatingStep;

  const { workflows, totalCount, isLoading, errorObj, refetchActive } = useMemo(() => {
    if (queryMode === 'unpaginated') {
      const raw = unpaginatedQuery.data || [];
      const filtered = raw.filter((wf) => {
        if (effectiveOrgId) {
          const wfOrg = resolveFkId(wf.Organization_Id);
          if (wfOrg && wfOrg !== effectiveOrgId) return false;
        }
        if (appliedFilters.productId !== 'All') {
          if (String(resolveFkId(wf.Product_Id)) !== appliedFilters.productId) {
            return false;
          }
        }
        if (appliedFilters.status !== 'All') {
          if (Boolean(wf.is_active) !== (appliedFilters.status === 'active')) {
            return false;
          }
        }
        if (debouncedSearch) {
          const q = debouncedSearch.toLowerCase();
          const prod = productMap.get(resolveFkId(wf.Product_Id) || 0) || '';
          const hay = `${wf.Workflow_Name} ${wf.Description || ''} ${prod}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      const start = (currentPage - 1) * PAGE_SIZE;
      return {
        workflows: filtered.slice(start, start + PAGE_SIZE),
        totalCount: filtered.length,
        isLoading: unpaginatedQuery.isLoading || unpaginatedQuery.isFetching,
        errorObj: unpaginatedQuery.error,
        refetchActive: unpaginatedQuery.refetch,
      };
    }

    const activeQ = queryMode === 'search' ? searchQuery : listQuery;

    return {
      workflows: activeQ.data?.results || [],
      totalCount: activeQ.data?.count ?? 0,
      isLoading: activeQ.isLoading || activeQ.isFetching,
      errorObj: activeQ.error,
      refetchActive: activeQ.refetch,
    };
  }, [
    queryMode,
    unpaginatedQuery,
    searchQuery,
    listQuery,
    appliedFilters,
    debouncedSearch,
    currentPage,
    effectiveOrgId,
    productMap,
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  // Eligible teams for a given product & org
  const getEligibleTeamsForProduct = (productIdStr: string) => {
    const pid = Number(productIdStr);
    if (!Number.isFinite(pid) || pid <= 0) return [];
    return allTeams.filter((t) => {
      if (!t.is_active || t.Is_Deleted) return false;
      if (resolveFkId(t.Product_Id) !== pid) return false;
      if (effectiveOrgId) {
        const tOrg = resolveFkId(t.Organization_Id);
        if (tOrg && tOrg !== effectiveOrgId) return false;
      }
      return true;
    });
  };

  const openCreateWorkflowModal = () => {
    setEditingWorkflow(null);
    setWfName('');
    setWfProductId('');
    setWfDescription('');
    setWfActive(true);
    setDraftSteps([]);
    setStepCreationError(null);
    setWorkflowModalOpen(true);
  };

  const openEditWorkflowModal = (wf: TicketAssignmentWorkflowRecord) => {
    setEditingWorkflow(wf);
    setWfName(wf.Workflow_Name || '');
    setWfProductId(resolveFkId(wf.Product_Id) ? String(resolveFkId(wf.Product_Id)) : '');
    setWfDescription(wf.Description || '');
    setWfActive(Boolean(wf.is_active));
    setDraftSteps([]);
    setStepCreationError(null);
    setWorkflowModalOpen(true);
  };

  const addDraftStepRow = () => {
    const nextOrder =
      draftSteps.length > 0
        ? Math.max(...draftSteps.map((s) => s.Step_Order)) + 1
        : 1;
    setDraftSteps((prev) => [
      ...prev,
      {
        localKey: `${Date.now()}-${Math.random()}`,
        Team_Id: '',
        Step_Order: nextOrder,
      },
    ]);
  };

  const handleSaveWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    setStepCreationError(null);

    if (!effectiveOrgId) {
      toast.error('Organization context is required');
      return;
    }
    if (!wfName.trim()) {
      toast.error('Workflow Name is required');
      return;
    }
    if (!wfProductId) {
      toast.error('Product is required');
      return;
    }

    // Validate draft steps on creation
    if (!editingWorkflow && draftSteps.length > 0) {
      const seenOrders = new Set<number>();
      const seenTeams = new Set<number>();
      for (const s of draftSteps) {
        const tid = Number(s.Team_Id);
        if (!Number.isFinite(tid) || tid <= 0) {
          toast.error(`Please select a Support Team for Step ${s.Step_Order}`);
          return;
        }
        if (!Number.isFinite(s.Step_Order) || s.Step_Order < 1) {
          toast.error('Step Order must be at least 1');
          return;
        }
        if (seenOrders.has(s.Step_Order)) {
          toast.error(`Duplicate Step Order ${s.Step_Order} is not allowed`);
          return;
        }
        if (seenTeams.has(tid)) {
          toast.error('The same Support Team cannot appear twice in one workflow');
          return;
        }
        seenOrders.add(s.Step_Order);
        seenTeams.add(tid);
      }
    }

    try {
      if (editingWorkflow) {
        await updateWorkflow({
          id: editingWorkflow.id,
          Organization_Id:
            resolveFkId(editingWorkflow.Organization_Id) ?? effectiveOrgId,
          Workflow_Name: wfName.trim(),
          Product_Id: Number(wfProductId),
          Description: wfDescription.trim() || null,
          is_active: wfActive,
          ...(currentUserId ? { Updated_By: currentUserId } : {}),
        }).unwrap();
        toast.success(`Workflow "${wfName.trim()}" updated successfully`);
        setWorkflowModalOpen(false);
        setEditingWorkflow(null);
        return;
      }

      // 1. Create workflow master
      const createdWf = await createWorkflow({
        Organization_Id: effectiveOrgId,
        Workflow_Name: wfName.trim(),
        Product_Id: Number(wfProductId),
        Description: wfDescription.trim() || null,
        is_active: wfActive,
        ...(currentUserId ? { Created_By: currentUserId } : {}),
      }).unwrap();

      const workflowId = createdWf?.id;
      if (!workflowId) {
        toast.error('Workflow created but response did not return Workflow ID');
        return;
      }

      // 2. Create workflow steps sequentially
      const orderedDrafts = [...draftSteps].sort((a, b) => a.Step_Order - b.Step_Order);
      let createdStepsCount = 0;
      for (const s of orderedDrafts) {
        try {
          await createStep({
            Workflow_Id: workflowId,
            Team_Id: Number(s.Team_Id),
            Step_Order: Number(s.Step_Order),
          }).unwrap();
          createdStepsCount += 1;
        } catch (stepErr: any) {
          const msg = extractTicketApiError(
            stepErr,
            `Failed creating Step ${s.Step_Order}`
          );
          setStepCreationError(
            `Workflow "${wfName.trim()}" (ID #${workflowId}) was created, but Step ${s.Step_Order} failed: ${msg}. Complete the remaining steps in Manage Steps.`
          );
          toast.error(msg);
          setWorkflowModalOpen(false);
          setStepsModalWorkflow(createdWf);
          return;
        }
      }

      toast.success(
        orderedDrafts.length > 0
          ? `Workflow "${wfName.trim()}" and ${createdStepsCount} step(s) created successfully`
          : `Workflow "${wfName.trim()}" created successfully`
      );
      setWorkflowModalOpen(false);
      refetchSteps();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save workflow'));
    }
  };

  // Manage Steps Modal handlers
  const openManageStepsModal = (wf: TicketAssignmentWorkflowRecord) => {
    setStepsModalWorkflow(wf);
    setEditingStepId(null);
    const existing = stepsByWorkflowId.get(wf.id) || [];
    const nextOrder =
      existing.length > 0 ? Math.max(...existing.map((s) => s.Step_Order)) + 1 : 1;
    setNewStepOrder(nextOrder);
    setNewStepTeamId('');
  };

  const currentModalSteps = useMemo(() => {
    if (!stepsModalWorkflow) return [];
    return stepsByWorkflowId.get(stepsModalWorkflow.id) || [];
  }, [stepsModalWorkflow, stepsByWorkflowId]);

  const modalEligibleTeams = useMemo(() => {
    if (!stepsModalWorkflow) return [];
    const pid = resolveFkId(stepsModalWorkflow.Product_Id);
    return pid ? getEligibleTeamsForProduct(String(pid)) : [];
  }, [stepsModalWorkflow, allTeams, effectiveOrgId]);

  const handleAddWorkflowStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stepsModalWorkflow) return;
    const teamIdNum = Number(newStepTeamId);
    if (!Number.isFinite(teamIdNum) || teamIdNum <= 0) {
      toast.error('Please select a Support Team');
      return;
    }
    if (!Number.isFinite(newStepOrder) || newStepOrder < 1) {
      toast.error('Step Order must be at least 1');
      return;
    }
    if (currentModalSteps.some((s) => s.Step_Order === newStepOrder)) {
      toast.error(`Step Order ${newStepOrder} already exists in this workflow`);
      return;
    }
    if (currentModalSteps.some((s) => resolveFkId(s.Team_Id) === teamIdNum)) {
      toast.error('Selected Support Team is already part of this workflow');
      return;
    }

    try {
      await createStep({
        Workflow_Id: stepsModalWorkflow.id,
        Team_Id: teamIdNum,
        Step_Order: newStepOrder,
      }).unwrap();
      toast.success('Workflow step added');
      setNewStepTeamId('');
      setNewStepOrder(newStepOrder + 1);
      refetchSteps();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to add workflow step'));
    }
  };

  const handleUpdateStep = async (step: TicketAssignmentWorkflowStepRecord) => {
    if (!stepsModalWorkflow) return;
    const tid = Number(editingStepTeamId);
    if (!Number.isFinite(tid) || tid <= 0) {
      toast.error('Support Team is required');
      return;
    }
    if (!Number.isFinite(editingStepOrder) || editingStepOrder < 1) {
      toast.error('Step Order must be at least 1');
      return;
    }
    if (
      currentModalSteps.some(
        (s) => s.id !== step.id && s.Step_Order === editingStepOrder
      )
    ) {
      toast.error(`Step Order ${editingStepOrder} already exists`);
      return;
    }
    if (
      currentModalSteps.some(
        (s) => s.id !== step.id && resolveFkId(s.Team_Id) === tid
      )
    ) {
      toast.error('This Support Team is already assigned to another step');
      return;
    }

    try {
      await updateStep({
        id: step.id,
        Workflow_Id: stepsModalWorkflow.id,
        Team_Id: tid,
        Step_Order: editingStepOrder,
      }).unwrap();
      toast.success('Workflow step updated');
      setEditingStepId(null);
      refetchSteps();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to update workflow step'));
    }
  };

  const handleDeleteStep = async (stepId: number) => {
    try {
      await deleteStep(stepId).unwrap();
      toast.success('Workflow step deleted');
      refetchSteps();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to delete workflow step'));
    }
  };

  const handleDeleteWorkflow = async () => {
    if (!deleteTarget) return;
    try {
      await deleteWorkflow(deleteTarget.id).unwrap();
      toast.success(`Workflow "${deleteTarget.Workflow_Name}" deleted`);
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to delete workflow'));
    }
  };

  const startIndex = totalCount === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, totalCount);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-[#6222cc]" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Assignment Workflows &amp; Escalation Paths
            </h3>
            <p className="text-[11px] text-slate-500">
              Define ordered support teams (L1 → L2 → L3) for product-wise ticket escalation.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              refetchActive();
              refetchSteps();
            }}
            className="h-8 px-2.5 text-xs cursor-pointer"
          >
            <RefreshCw className={cn('h-3.5 w-3.5 mr-1', isLoading && 'animate-spin')} />
            Refresh
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={openCreateWorkflowModal}
            className="h-8 px-3 text-xs font-semibold bg-[#6222cc] hover:bg-[#5219b0] text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Workflow
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search workflow name or description..."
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
            setAppliedFilters({ productId: productFilter, status: statusFilter });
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
            setStatusFilter('All');
            setAppliedFilters({ productId: 'All', status: 'All' });
            setCurrentPage(1);
          }}
          className="h-9 px-3 text-xs cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5 mr-1" />
          Reset
        </Button>
      </div>

      {stepsError && (
        <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            Workflow steps endpoint notice:{' '}
            {extractTicketApiError(stepsError, 'Unable to load workflow steps')}
          </span>
        </div>
      )}

      {errorObj && (
        <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/30 border-b border-rose-200 text-xs text-rose-700">
          {extractTicketApiError(errorObj, 'Failed to load workflows')}
        </div>
      )}

      {/* Workflows Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
            <tr>
              <th className="px-3 py-3 w-10">#</th>
              <th className="px-3 py-3">Workflow Name</th>
              <th className="px-3 py-3">Product</th>
              <th className="px-3 py-3 min-w-[260px]">Workflow Path</th>
              <th className="px-3 py-3">Steps</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {isLoading && workflows.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-500">
                  <div className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                    <span>Loading assignment workflows...</span>
                  </div>
                </td>
              </tr>
            ) : workflows.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-400">
                  No assignment workflows configured.
                </td>
              </tr>
            ) : (
              workflows.map((wf, idx) => {
                const steps = stepsByWorkflowId.get(wf.id) || [];
                const prodId = resolveFkId(wf.Product_Id);
                return (
                  <tr key={wf.id} className="hover:bg-purple-50/25">
                    <td className="px-3 py-3 font-semibold">
                      {(safePage - 1) * PAGE_SIZE + idx + 1}
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {wf.Workflow_Name}
                      </div>
                      {wf.Description && (
                        <div className="text-[11px] text-slate-500 truncate max-w-[220px]">
                          {wf.Description}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {prodId ? productMap.get(prodId) || `Product #${prodId}` : '—'}
                    </td>
                    <td className="px-3 py-3">
                      {steps.length === 0 ? (
                        <span className="text-slate-400 italic">No steps configured</span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1">
                          {steps.map((s, sIdx) => {
                            const tid = resolveFkId(s.Team_Id);
                            const team = tid ? teamMap.get(tid) : undefined;
                            return (
                              <React.Fragment key={s.id}>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/40 text-[#6222cc] font-semibold text-[11px] border border-purple-100 dark:border-purple-900">
                                  <span>{s.Step_Order}.</span>
                                  <span>{team?.Team_Name || `Team #${tid}`}</span>
                                  {team?.Ticket_Level && (
                                    <span className="opacity-75">({team.Ticket_Level})</span>
                                  )}
                                </span>
                                {sIdx < steps.length - 1 && (
                                  <ArrowRight className="h-3 w-3 text-slate-400 shrink-0" />
                                )}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 font-semibold">{steps.length}</td>
                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[11px] font-semibold',
                          wf.is_active
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                        )}
                      >
                        {wf.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openManageStepsModal(wf)}
                          title="Manage Workflow Steps"
                          className="p-1.5 rounded-md text-[#6222cc] hover:bg-purple-50 cursor-pointer"
                        >
                          <ListOrdered className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditWorkflowModal(wf)}
                          title="Edit Workflow"
                          className="p-1.5 rounded-md text-slate-700 hover:text-[#6222cc] hover:bg-slate-100 cursor-pointer"
                        >
                          <SquarePen className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(wf)}
                          title="Delete Workflow"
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
          Showing {startIndex} - {endIndex} of {totalCount} workflows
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

      {/* Add / Edit Workflow Modal */}
      <Dialog
        open={workflowModalOpen}
        onOpenChange={(o) => !isSavingWorkflow && setWorkflowModalOpen(o)}
      >
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {editingWorkflow
                ? `Edit Workflow — ${editingWorkflow.Workflow_Name}`
                : 'Add Assignment Workflow'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveWorkflow} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold mb-1">Workflow Name *</label>
              <Input
                value={wfName}
                onChange={(e) => setWfName(e.target.value)}
                placeholder="e.g. Education Standard Support"
                className="h-9 text-xs"
                required
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Product *</label>
              <select
                value={wfProductId}
                onChange={(e) => {
                  setWfProductId(e.target.value);
                  setDraftSteps([]);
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
              <label className="block font-semibold mb-1">Description</label>
              <Textarea
                value={wfDescription}
                onChange={(e) => setWfDescription(e.target.value)}
                rows={2}
                placeholder="Standard product ticket escalation workflow..."
                className="text-xs"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
              <span className="font-semibold">Active Status</span>
              <button
                type="button"
                role="switch"
                aria-checked={wfActive}
                onClick={() => setWfActive(!wfActive)}
                className={cn(
                  'relative inline-flex h-5 w-9 rounded-full transition-colors cursor-pointer',
                  wfActive ? 'bg-[#6222cc]' : 'bg-slate-300'
                )}
              >
                <span
                  className={cn(
                    'inline-block h-4 w-4 mt-0.5 ml-0.5 rounded-full bg-white transition-transform',
                    wfActive && 'translate-x-4'
                  )}
                />
              </button>
            </div>

            {!editingWorkflow && (
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    Workflow Steps (Ordered Escalation Path)
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!wfProductId}
                    onClick={addDraftStepRow}
                    className="h-7 px-2.5 text-[11px] border-[#6222cc]/40 text-[#6222cc] cursor-pointer"
                  >
                    + Add Step
                  </Button>
                </div>
                {!wfProductId ? (
                  <p className="text-[11px] text-slate-400">
                    Select a Product first to choose product-specific Support Teams.
                  </p>
                ) : draftSteps.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    Click &quot;+ Add Step&quot; to attach ordered teams (or configure steps right after saving).
                  </p>
                ) : (
                  <div className="space-y-2">
                    {draftSteps.map((ds, index) => {
                      const eligible = getEligibleTeamsForProduct(wfProductId);
                      const pickedTeam = teamMap.get(Number(ds.Team_Id));
                      const leadName = pickedTeam
                        ? userMap.get(resolveFkId(pickedTeam.Team_Lead) || 0) ||
                          `User #${resolveFkId(pickedTeam.Team_Lead)}`
                        : null;
                      return (
                        <div
                          key={ds.localKey}
                          className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40 space-y-1.5"
                        >
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              min={1}
                              value={ds.Step_Order}
                              onChange={(e) => {
                                const val = Number(e.target.value) || 1;
                                setDraftSteps((prev) =>
                                  prev.map((item, idx) =>
                                    idx === index ? { ...item, Step_Order: val } : item
                                  )
                                );
                              }}
                              className="w-16 h-8 text-xs"
                              title="Step Order"
                            />
                            <select
                              value={ds.Team_Id}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDraftSteps((prev) =>
                                  prev.map((item, idx) =>
                                    idx === index ? { ...item, Team_Id: val } : item
                                  )
                                );
                              }}
                              className="flex-1 h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs"
                            >
                              <option value="">Select Support Team</option>
                              {eligible.map((t) => (
                                <option key={t.id} value={String(t.id)}>
                                  {t.Team_Name} ({t.Ticket_Level})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                setDraftSteps((prev) =>
                                  prev.filter((_, idx) => idx !== index)
                                )
                              }
                              className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {pickedTeam && (
                            <div className="text-[11px] text-slate-500 pl-1">
                              Level: <strong>{pickedTeam.Ticket_Level}</strong> • Team Lead:{' '}
                              <strong>{leadName}</strong>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setWorkflowModalOpen(false)}
                disabled={isSavingWorkflow}
                className="text-xs h-9"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSavingWorkflow}
                className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs h-9 font-semibold"
              >
                {isSavingWorkflow
                  ? 'Saving...'
                  : editingWorkflow
                    ? 'Update Workflow'
                    : 'Create Workflow'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manage Workflow Steps Modal */}
      <Dialog
        open={Boolean(stepsModalWorkflow)}
        onOpenChange={(o) => {
          if (!o) {
            setStepsModalWorkflow(null);
            setStepCreationError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Workflow Steps — {stepsModalWorkflow?.Workflow_Name}
            </DialogTitle>
          </DialogHeader>

          {stepCreationError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
              {stepCreationError}
            </div>
          )}

          <div className="space-y-4 text-xs">
            {/* Existing Steps List */}
            <div className="space-y-2">
              <div className="font-bold text-slate-800 dark:text-slate-200">
                Configured Steps (Ascending Step Order)
              </div>
              {currentModalSteps.length === 0 ? (
                <div className="p-4 rounded-lg border border-dashed text-center text-slate-400">
                  No steps added to this workflow yet.
                </div>
              ) : (
                <div className="divide-y rounded-lg border border-slate-200 dark:border-slate-700">
                  {currentModalSteps.map((step) => {
                    const tid = resolveFkId(step.Team_Id);
                    const team = tid ? teamMap.get(tid) : undefined;
                    const leadName = team
                      ? userMap.get(resolveFkId(team.Team_Lead) || 0) ||
                        `User #${resolveFkId(team.Team_Lead)}`
                      : '—';
                    const isEditing = editingStepId === step.id;

                    return (
                      <div key={step.id} className="p-3 flex items-center justify-between gap-2">
                        {isEditing ? (
                          <div className="flex-1 flex flex-wrap items-center gap-2">
                            <Input
                              type="number"
                              min={1}
                              value={editingStepOrder}
                              onChange={(e) => setEditingStepOrder(Number(e.target.value) || 1)}
                              className="w-16 h-8 text-xs"
                            />
                            <select
                              value={editingStepTeamId}
                              onChange={(e) => setEditingStepTeamId(e.target.value)}
                              className="flex-1 h-8 rounded-md border border-slate-200 bg-white dark:bg-slate-900 px-2 text-xs"
                            >
                              {modalEligibleTeams.map((t) => (
                                <option key={t.id} value={String(t.id)}>
                                  {t.Team_Name} ({t.Ticket_Level})
                                </option>
                              ))}
                            </select>
                            <Button
                              type="button"
                              size="sm"
                              disabled={updatingStep}
                              onClick={() => handleUpdateStep(step)}
                              className="h-8 bg-[#6222cc] text-white text-xs"
                            >
                              Save
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingStepId(null)}
                              className="h-8 text-xs"
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 dark:text-slate-100">
                                Step {step.Step_Order} — {team?.Team_Name || `Team #${tid}`}{' '}
                                {team?.Ticket_Level && (
                                  <span className="ml-1 px-1.5 py-0.5 rounded bg-purple-100 text-[#6222cc] text-[10px]">
                                    {team.Ticket_Level}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                Team Lead: {leadName}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingStepId(step.id);
                                  setEditingStepOrder(step.Step_Order);
                                  setEditingStepTeamId(tid ? String(tid) : '');
                                }}
                                className="p-1.5 rounded hover:bg-slate-100 text-slate-700 cursor-pointer"
                              >
                                <SquarePen className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={deletingStep}
                                onClick={() => handleDeleteStep(step.id)}
                                className="p-1.5 rounded hover:bg-rose-50 text-rose-600 cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Add New Step Form */}
            <form
              onSubmit={handleAddWorkflowStep}
              className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40 space-y-2.5"
            >
              <div className="font-bold text-slate-800 dark:text-slate-200">
                Add Workflow Step
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Step Order *</label>
                  <Input
                    type="number"
                    min={1}
                    value={newStepOrder}
                    onChange={(e) => setNewStepOrder(Number(e.target.value) || 1)}
                    className="h-8 text-xs"
                    required
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-semibold mb-1">
                    Support Team (Same Product &amp; Org) *
                  </label>
                  <select
                    value={newStepTeamId}
                    onChange={(e) => setNewStepTeamId(e.target.value)}
                    className="w-full h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs"
                    required
                  >
                    <option value="">Select Support Team</option>
                    {modalEligibleTeams.map((t) => {
                      const leadName =
                        userMap.get(resolveFkId(t.Team_Lead) || 0) ||
                        `User #${resolveFkId(t.Team_Lead)}`;
                      return (
                        <option key={t.id} value={String(t.id)}>
                          {t.Team_Name} ({t.Ticket_Level}) — Lead: {leadName}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={creatingStep}
                  className="h-8 bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs font-semibold cursor-pointer"
                >
                  {creatingStep ? 'Adding...' : 'Add Step'}
                </Button>
              </div>
            </form>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setStepsModalWorkflow(null)}
              className="text-xs h-8"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => !deletingWf && setDeleteTarget(null)}
        onConfirm={handleDeleteWorkflow}
        isDeleting={deletingWf}
        title="Delete Assignment Workflow"
        description={`Are you sure you want to delete workflow "${deleteTarget?.Workflow_Name}"?`}
      />
    </div>
  );
}

