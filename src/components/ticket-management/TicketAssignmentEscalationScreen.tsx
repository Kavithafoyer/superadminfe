'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  Network,
  Users,
  Clock,
  Plus,
  Search,
  RotateCcw,
  Eye,
  SquarePen,
  UserCog,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Trash2,
  ArrowUpRight,
  CheckCircle2,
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
  CustomerSupportSidePanel,
  CustomerTicketFormState,
  TICKET_PRIORITY_OPTIONS,
  TICKET_STATUS_OPTIONS,
} from './CustomerSupportSidePanel';
import {
  TicketReassignFormState,
  TicketReassignSidePanel,
} from './TicketReassignSidePanel';
import {
  buildCreateTicketPayload,
  buildUpdateTicketPayload,
  createEmptyTicketFormState,
  formatTicketDateCell,
  getTicketPriorityBadgeClass,
  getTicketStatusBadgeClass,
  mapTicketRecordToFormState,
  resolveTicketEntityDisplayName,
  useTicketIdentity,
} from './ticketUiHelpers';
import {
  TicketManagementRecord,
  UpdateTicketManagementPayload,
  extractTicketApiError,
  resolveFkId,
  resolveOrganizationDisplayName,
  resolveUserDisplayName,
  useCreateTicketManagementMutation,
  useDeleteTicketManagementMutation,
  useFilterTicketManagementAssignedToQuery,
  useFilterTicketManagementCreatedByQuery,
  useGetTicketCustomerAccountsQuery,
  useGetTicketManagementByIdQuery,
  useGetTicketManagementCreatedByListQuery,
  useGetTicketModulesDropdownQuery,
  useGetTicketOrganizationsQuery,
  useGetTicketPartnersQuery,
  useGetTicketSupportUsersQuery,
  usePatchTicketManagementMutation,
  useSearchTicketManagementAssignedToQuery,
  useSearchTicketManagementCreatedByQuery,
  useUpdateTicketManagementMutation,
} from '@/service/api/ticketManagementApi';
import {
  useCreateAssignmentRuleMutation,
  useGetAssignmentRulesWithoutPaginationQuery,
} from '@/service/api/assignmentRulesApi';
import {
  useCreateSLAPolicyMutation,
  useGetSLAEscalationLevelsWithoutPaginationQuery,
  useGetSLAPoliciesWithoutPaginationQuery,
} from '@/service/api/slaEscalationsApi';
import {
  useCreateWorkflowTemplateMutation,
  useGetWorkflowTemplatesWithoutPaginationQuery,
} from '@/service/api/workflowTemplatesApi';

type AssignmentTab = 'Ticket Assignment' | 'Escalation Rules' | 'Assignment Workflows';
type TicketScope = 'assigned' | 'created';
type AssignmentPanelMode = 'closed' | 'view' | 'create' | 'edit' | 'reassign';

const PAGE_SIZE = 10;

function createEmptyReassignState(rec: TicketManagementRecord): TicketReassignFormState {
  const assignedToId = resolveFkId(rec.Assigned_To);
  const backupId = resolveFkId(rec.Backup_Assigned_To ?? rec.Backup_Assigned_To_id);
  const assignedPerson =
    rec.Assigned_Person ||
    (rec.Assigned_To ? resolveUserDisplayName(rec.Assigned_To, '') : '');

  return {
    Assigned_To: assignedToId ? String(assignedToId) : '',
    Assigned_Person: assignedPerson === 'Unassigned' ? '' : assignedPerson,
    Backup_Assigned_To: backupId ? String(backupId) : '',
    Team: rec.Team || '',
    Ticket_Level: rec.Ticket_Level || 'L1',
    Priority: rec.Priority || 'P1-High',
    Ticket_Status: rec.Ticket_Status || 'New',
    SLA: rec.SLA || '',
    Due_Date: rec.Due_Date ? String(rec.Due_Date).slice(0, 10) : '',
    Remarks: rec.Remarks || '',
  };
}

function getNextEscalationLevel(current?: string | null): string {
  const normalized = (current || '').trim().toUpperCase();
  if (!normalized || normalized === 'L0' || normalized === '–' || normalized === '-') {
    return 'L1';
  }
  if (normalized === 'L1') return 'L2';
  if (normalized === 'L2') return 'L3';
  return 'L3';
}

export function TicketAssignmentEscalationScreen() {
  const { identityReady, currentUserId, currentOrgId } = useTicketIdentity();

  const [activeTab, setActiveTab] = useState<AssignmentTab>('Ticket Assignment');
  const [ticketScope, setTicketScope] = useState<TicketScope>('assigned');
  const [currentPage, setCurrentPage] = useState(1);

  // Search (debounced -> Search API) & Filter inputs (-> POST Filter API)
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [productIdInput, setProductIdInput] = useState('All');
  const [categoryInput, setCategoryInput] = useState('');
  const [priorityInput, setPriorityInput] = useState('All');
  const [statusInput, setStatusInput] = useState('All');

  const [appliedFilters, setAppliedFilters] = useState({
    productId: 'All',
    category: '',
    priority: 'All',
    status: 'All',
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Row dropdown action menu state
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const closeMenu = () => {
      setOpenMenuId(null);
      setMenuPos(null);
    };
    window.addEventListener('scroll', closeMenu, true);
    window.addEventListener('resize', closeMenu);
    return () => {
      window.removeEventListener('scroll', closeMenu, true);
      window.removeEventListener('resize', closeMenu);
    };
  }, [openMenuId]);

  // Right-side panel (View / Create / Edit / Reassign PATCH) & Delete dialog
  const [panelMode, setPanelMode] = useState<AssignmentPanelMode>('closed');
  const [selectedTicketSummary, setSelectedTicketSummary] =
    useState<TicketManagementRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TicketManagementRecord | null>(null);

  const [formState, setFormState] = useState<CustomerTicketFormState>(() =>
    createEmptyTicketFormState(null, 'Customer')
  );
  const [reassignForm, setReassignForm] = useState<TicketReassignFormState>(() => ({
    Assigned_To: '',
    Assigned_Person: '',
    Backup_Assigned_To: '',
    Team: '',
    Ticket_Level: 'L1',
    Priority: 'P1-High',
    Ticket_Status: 'New',
    SLA: '',
    Due_Date: '',
    Remarks: '',
  }));

  // Bottom Card Add Modal (live AssignmentRule / SLAPolicy / WorkflowTemplate)
  const [addRuleType, setAddRuleType] = useState<
    'assignment' | 'escalation' | 'workflow' | null
  >(null);
  const [ruleName, setRuleName] = useState('');
  const [ruleField1, setRuleField1] = useState('');
  const [ruleField2, setRuleField2] = useState('');

  // Live Lookups (Zero static/mock data)
  const { data: usersList = [] } = useGetTicketSupportUsersQuery();
  const { data: customerAccounts = [] } = useGetTicketCustomerAccountsQuery();
  const { data: modulesDropdown = [] } = useGetTicketModulesDropdownQuery();
  const { data: organizationsList = [] } = useGetTicketOrganizationsQuery();
  const { data: partnersList = [] } = useGetTicketPartnersQuery();

  // Live Rules / SLA / Workflow APIs
  const {
    data: assignmentRules = [],
    isLoading: loadingAssignmentRules,
    isFetching: fetchingAssignmentRules,
  } = useGetAssignmentRulesWithoutPaginationQuery();
  const {
    data: slaPolicies = [],
    isLoading: loadingSlaPolicies,
    isFetching: fetchingSlaPolicies,
  } = useGetSLAPoliciesWithoutPaginationQuery();
  const { data: slaEscalationLevels = [] } =
    useGetSLAEscalationLevelsWithoutPaginationQuery();
  const {
    data: workflowTemplates = [],
    isLoading: loadingWorkflows,
    isFetching: fetchingWorkflows,
  } = useGetWorkflowTemplatesWithoutPaginationQuery();

  const [createAssignmentRule, { isLoading: savingAssignmentRule }] =
    useCreateAssignmentRuleMutation();
  const [createSLAPolicy, { isLoading: savingSlaPolicy }] =
    useCreateSLAPolicyMutation();
  const [createWorkflowTemplate, { isLoading: savingWorkflow }] =
    useCreateWorkflowTemplateMutation();

  const isSavingBottomRule = savingAssignmentRule || savingSlaPolicy || savingWorkflow;

  // Sync resolved or live API organization ID into create form when empty
  useEffect(() => {
    if (panelMode === 'create' && !formState.Organization_Id) {
      const resolvedOrg = currentOrgId ?? organizationsList[0]?.id ?? null;
      if (resolvedOrg) {
        setFormState((prev) =>
          prev.Organization_Id ? prev : { ...prev, Organization_Id: String(resolvedOrg) }
        );
      }
    }
  }, [currentOrgId, organizationsList, panelMode, formState.Organization_Id]);

  // Determine active ticket query mode: Filter (POST) vs Search (GET) vs List (GET)
  const isCreatedScope = ticketScope === 'created';
  const scopeTabParam = isCreatedScope ? 'my_tickets' : 'my_assignments';
  const hasStructuredFilters = Boolean(
    appliedFilters.productId !== 'All' ||
      appliedFilters.category.trim() ||
      appliedFilters.priority !== 'All' ||
      appliedFilters.status !== 'All'
  );
  const hasSearch = Boolean(debouncedSearch.trim());

  const queryMode:
    | 'filter_created'
    | 'filter_assigned'
    | 'search_created'
    | 'search_assigned'
    | 'list_created' = useMemo(() => {
    if (hasStructuredFilters) {
      return isCreatedScope ? 'filter_created' : 'filter_assigned';
    }
    if (hasSearch) {
      return isCreatedScope ? 'search_created' : 'search_assigned';
    }
    return 'list_created';
  }, [hasStructuredFilters, hasSearch, isCreatedScope]);

  // 1. CreatedBy List (GET) — serves both tab=my_assignments & tab=my_tickets
  const createdListQuery = useGetTicketManagementCreatedByListQuery(
    identityReady && queryMode === 'list_created'
      ? {
          tab: scopeTabParam,
          ...(isCreatedScope && currentUserId ? { Created_By: currentUserId } : {}),
          ...(!isCreatedScope && currentUserId ? { Assigned_To: currentUserId } : {}),
          page: currentPage,
          page_size: PAGE_SIZE,
        }
      : skipToken
  );

  // 2. AssignedTo Search (GET) — tab=my_assignments
  const assignedSearchQuery = useSearchTicketManagementAssignedToQuery(
    identityReady && queryMode === 'search_assigned'
      ? {
          tab: 'my_assignments',
          ...(currentUserId ? { Assigned_To: currentUserId } : {}),
          search: debouncedSearch,
          page: currentPage,
          page_size: PAGE_SIZE,
        }
      : skipToken
  );

  // 3. CreatedBy Search (GET) — tab=my_tickets
  const createdSearchQuery = useSearchTicketManagementCreatedByQuery(
    identityReady && queryMode === 'search_created'
      ? {
          tab: 'my_tickets',
          ...(currentUserId ? { Created_By: currentUserId } : {}),
          search: debouncedSearch,
          page: currentPage,
          page_size: PAGE_SIZE,
        }
      : skipToken
  );

  // 4. AssignedTo Filter (POST) — tab=my_assignments
  const assignedFilterQuery = useFilterTicketManagementAssignedToQuery(
    identityReady && queryMode === 'filter_assigned'
      ? {
          tab: 'my_assignments',
          ...(currentUserId ? { Assigned_To: currentUserId } : {}),
          ...(appliedFilters.productId !== 'All'
            ? { Product_Id: Number(appliedFilters.productId) }
            : {}),
          ...(appliedFilters.category.trim()
            ? { Category: appliedFilters.category.trim() }
            : {}),
          ...(appliedFilters.priority !== 'All'
            ? { Priority: appliedFilters.priority }
            : {}),
          ...(appliedFilters.status !== 'All'
            ? { Ticket_Status: appliedFilters.status }
            : {}),
          page: currentPage,
        }
      : skipToken
  );

  // 5. CreatedBy Filter (POST) — tab=my_tickets
  const createdFilterQuery = useFilterTicketManagementCreatedByQuery(
    identityReady && queryMode === 'filter_created'
      ? {
          tab: 'my_tickets',
          ...(currentUserId ? { Created_By: currentUserId } : {}),
          ...(appliedFilters.productId !== 'All'
            ? { Product_Id: Number(appliedFilters.productId) }
            : {}),
          ...(appliedFilters.category.trim()
            ? { Category: appliedFilters.category.trim() }
            : {}),
          ...(appliedFilters.priority !== 'All'
            ? { Priority: appliedFilters.priority }
            : {}),
          ...(appliedFilters.status !== 'All'
            ? { Ticket_Status: appliedFilters.status }
            : {}),
          page: currentPage,
        }
      : skipToken
  );

  const activeQuery = useMemo(() => {
    switch (queryMode) {
      case 'filter_created':
        return createdFilterQuery;
      case 'filter_assigned':
        return assignedFilterQuery;
      case 'search_created':
        return createdSearchQuery;
      case 'search_assigned':
        return assignedSearchQuery;
      case 'list_created':
      default:
        return createdListQuery;
    }
  }, [
    queryMode,
    createdFilterQuery,
    assignedFilterQuery,
    createdSearchQuery,
    assignedSearchQuery,
    createdListQuery,
  ]);

  const tickets: TicketManagementRecord[] = activeQuery.data?.results || [];
  const totalCount = activeQuery.data?.count ?? tickets.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (totalCount > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalCount, currentPage, totalPages]);

  const isTableLoading = activeQuery.isLoading || activeQuery.isFetching;
  const tableErrorMessage = activeQuery.isError
    ? extractTicketApiError(activeQuery.error, 'Failed to load assignment tickets')
    : null;

  const lastTableErrorRef = useRef<string | null>(null);
  useEffect(() => {
    if (tableErrorMessage && tableErrorMessage !== lastTableErrorRef.current) {
      lastTableErrorRef.current = tableErrorMessage;
      toast.error(tableErrorMessage);
    } else if (!tableErrorMessage) {
      lastTableErrorRef.current = null;
    }
  }, [tableErrorMessage]);

  // Single Ticket GET query (GET /superadmin/TicketManagementCRUD/?id=<ticket_pk>)
  const detailTicketId =
    panelMode === 'view' || panelMode === 'edit' || panelMode === 'reassign'
      ? selectedTicketSummary?.id ?? null
      : null;

  const singleTicketQuery = useGetTicketManagementByIdQuery(
    detailTicketId ? detailTicketId : skipToken
  );

  const detailErrorMessage = singleTicketQuery.isError
    ? extractTicketApiError(singleTicketQuery.error, 'Failed to load ticket details')
    : null;

  // Hydrate edit/reassign forms when singleTicketQuery returns full expanded details
  const hydratedPanelTicketRef = useRef<string | null>(null);
  useEffect(() => {
    const rec = singleTicketQuery.data;
    if (!rec || rec.id !== detailTicketId) return;
    const key = `${panelMode}:${rec.id}`;
    if (hydratedPanelTicketRef.current === key) return;

    if (panelMode === 'edit') {
      hydratedPanelTicketRef.current = key;
      const hydrated = mapTicketRecordToFormState(rec, currentOrgId, 'Customer');
      setFormState((prev) => ({
        ...hydrated,
        File: prev.File || hydrated.File,
        File_Name: prev.File_Name || hydrated.File_Name,
      }));
    } else if (panelMode === 'reassign') {
      hydratedPanelTicketRef.current = key;
      setReassignForm(createEmptyReassignState(rec));
    }
  }, [panelMode, singleTicketQuery.data, detailTicketId, currentOrgId]);

  // Core CRUD Mutations
  const [createTicket, { isLoading: isCreating }] = useCreateTicketManagementMutation();
  const [updateTicket, { isLoading: isUpdating }] = useUpdateTicketManagementMutation();
  const [patchTicket, { isLoading: isPatching }] = usePatchTicketManagementMutation();
  const [deleteTicket, { isLoading: isDeleting }] = useDeleteTicketManagementMutation();

  const isSaving = isCreating || isUpdating || isPatching;

  // Category suggestions derived from visible tickets
  const categorySuggestions = useMemo(() => {
    const set = new Set<string>();
    tickets.forEach((t) => {
      if (t.Category && t.Category.trim()) set.add(t.Category.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [tickets]);

  // Handlers
  const handleApplyFilters = () => {
    setDebouncedSearch(searchInput.trim());
    setAppliedFilters({
      productId: productIdInput,
      category: categoryInput.trim(),
      priority: priorityInput,
      status: statusInput,
    });
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setProductIdInput('All');
    setCategoryInput('');
    setPriorityInput('All');
    setStatusInput('All');
    setAppliedFilters({
      productId: 'All',
      category: '',
      priority: 'All',
      status: 'All',
    });
    setCurrentPage(1);
    toast.info('Filters reset');
  };

  const openCreatePanel = () => {
    hydratedPanelTicketRef.current = null;
    setSelectedTicketSummary(null);
    setFormState(
      createEmptyTicketFormState(currentOrgId ?? organizationsList[0]?.id ?? null, 'Customer')
    );
    setOpenMenuId(null);
    setActiveTab('Ticket Assignment');
    setPanelMode('create');
  };

  const openViewPanel = (ticket: TicketManagementRecord) => {
    hydratedPanelTicketRef.current = null;
    setSelectedTicketSummary(ticket);
    setOpenMenuId(null);
    setPanelMode('view');
  };

  const openEditPanel = (ticket: TicketManagementRecord) => {
    hydratedPanelTicketRef.current = null;
    setSelectedTicketSummary(ticket);
    setFormState(mapTicketRecordToFormState(ticket, currentOrgId, 'Customer'));
    setOpenMenuId(null);
    setPanelMode('edit');
  };

  const openReassignPanel = (ticket: TicketManagementRecord) => {
    hydratedPanelTicketRef.current = null;
    setSelectedTicketSummary(ticket);
    setReassignForm(createEmptyReassignState(ticket));
    setOpenMenuId(null);
    setPanelMode('reassign');
  };

  const closePanel = () => {
    hydratedPanelTicketRef.current = null;
    setPanelMode('closed');
    setSelectedTicketSummary(null);
  };

  const handleSaveTicket = async (e: React.FormEvent) => {
    e.preventDefault();

    const orgIdNum = Number(formState.Organization_Id);
    if (!Number.isFinite(orgIdNum) || orgIdNum <= 0) {
      toast.error('Organization ID is required');
      return;
    }
    if (!formState.Priority.trim()) {
      toast.error('Priority is required');
      return;
    }
    if (!formState.Ticket_Description.trim()) {
      toast.error('Ticket description is required');
      return;
    }

    if (panelMode === 'edit' && selectedTicketSummary) {
      const updatePayload = buildUpdateTicketPayload(
        selectedTicketSummary.id,
        formState,
        orgIdNum,
        currentUserId,
        'Customer'
      );

      try {
        const updated = await updateTicket(updatePayload).unwrap();
        toast.success(
          `Ticket ${updated?.TicketManagement_Id || selectedTicketSummary.TicketManagement_Id || `#${selectedTicketSummary.id}`} updated successfully`
        );
        closePanel();
      } catch (err: any) {
        toast.error(extractTicketApiError(err, 'Failed to update ticket'));
      }
      return;
    }

    const createPayload = buildCreateTicketPayload(
      formState,
      orgIdNum,
      currentUserId,
      'Customer'
    );

    try {
      const created = await createTicket(createPayload).unwrap();
      toast.success(
        `Ticket ${created?.TicketManagement_Id || ''} created successfully`.trim()
      );
      setCurrentPage(1);
      closePanel();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to create ticket'));
    }
  };

  // Reassign & Escalate via PATCH /superadmin/TicketManagementCRUD/
  const handleSaveReassignPatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicketSummary) return;

    const assignedToId = reassignForm.Assigned_To ? Number(reassignForm.Assigned_To) : null;
    const backupToId = reassignForm.Backup_Assigned_To
      ? Number(reassignForm.Backup_Assigned_To)
      : null;

    const patchPayload: UpdateTicketManagementPayload = {
      id: selectedTicketSummary.id,
      Assigned_To: assignedToId,
      Assigned_Person: reassignForm.Assigned_Person.trim() || null,
      Backup_Assigned_To: backupToId,
      Team: reassignForm.Team.trim() || null,
      Ticket_Level: reassignForm.Ticket_Level || null,
      Priority: reassignForm.Priority,
      Ticket_Status: reassignForm.Ticket_Status,
      SLA: reassignForm.SLA.trim() || null,
      Due_Date: reassignForm.Due_Date || null,
      Remarks: reassignForm.Remarks.trim() || null,
      ...(currentUserId ? { Updated_By: currentUserId } : {}),
    };

    try {
      const patched = await patchTicket(patchPayload).unwrap();
      toast.success(
        `Reassigned ${patched?.TicketManagement_Id || selectedTicketSummary.TicketManagement_Id || `#${selectedTicketSummary.id}`}`
      );
      closePanel();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to reassign ticket'));
    }
  };

  // Escalate Next Level via PATCH /superadmin/TicketManagementCRUD/
  const handleEscalateTicket = async (ticket: TicketManagementRecord) => {
    setOpenMenuId(null);
    setMenuPos(null);
    const nextLevel = getNextEscalationLevel(ticket.Ticket_Level);
    if ((ticket.Ticket_Level || '').trim().toUpperCase() === 'L3') {
      toast.info(`${ticket.TicketManagement_Id || `#${ticket.id}`} is already at highest escalation level (L3)`);
      return;
    }
    try {
      await patchTicket({
        id: ticket.id,
        Ticket_Level: nextLevel,
        ...(currentUserId ? { Updated_By: currentUserId } : {}),
      }).unwrap();
      toast.success(
        `${ticket.TicketManagement_Id || `#${ticket.id}`} escalated to ${nextLevel}`
      );
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to escalate ticket'));
    }
  };

  const handleQuickMarkFixed = async (ticket: TicketManagementRecord) => {
    setOpenMenuId(null);
    setMenuPos(null);
    try {
      await patchTicket({
        id: ticket.id,
        Ticket_Status: 'Fixed',
        ...(currentUserId ? { Updated_By: currentUserId } : {}),
      }).unwrap();
      toast.success(`${ticket.TicketManagement_Id || `#${ticket.id}`} marked as Fixed`);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to update ticket status'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteTicket(deleteTarget.id).unwrap();
      toast.success(`Deleted ${deleteTarget.TicketManagement_Id || `#${deleteTarget.id}`}`);
      if (selectedTicketSummary?.id === deleteTarget.id) {
        closePanel();
      }
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to delete ticket'));
    }
  };

  const handleSaveBottomRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim() || !ruleField1.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    const orgIdNum = currentOrgId ?? organizationsList[0]?.id ?? null;
    if (!orgIdNum) {
      toast.error('Organization ID is required to create a rule or workflow');
      return;
    }

    const codeSlug =
      ruleName
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .slice(0, 16) || 'RULE';

    try {
      if (addRuleType === 'assignment') {
        await createAssignmentRule({
          Organization_Id: orgIdNum,
          Rule_Name: ruleName.trim(),
          Rule_Code: `AR_${codeSlug}`,
          Applies_To: 'Ticket',
          Assignment_Type: 'Criteria-based',
          Criteria: [{ field: 'Rule Condition', operator: '=', value: ruleField1.trim() }],
          Criteria_Summary: ruleField1.trim(),
          Assign_To_Team: ruleField2.trim() || 'Support Team',
          Assignee_Users: [],
          Fallback_Assignee_Role: 'Team Lead',
          Priority: assignmentRules.length + 1,
          Enable_Reassignment: true,
          Consider_User_Workload: true,
          Skip_Inactive_Users: true,
          Notify_Assignee: true,
          Status: 'Active',
        }).unwrap();
        toast.success('Assignment rule created');
      } else if (addRuleType === 'escalation') {
        const resVal = Number(ruleField2.trim()) || 4;
        await createSLAPolicy({
          Organization_Id: orgIdNum,
          Policy_Name: ruleName.trim(),
          Policy_Code: `SLA_${codeSlug}`,
          Module: 'Support',
          Applies_To: ruleField1.trim(),
          Priority: 'High',
          Response_Time: 30,
          Response_Unit: 'Minutes',
          Resolution_Time: resVal,
          Resolution_Unit: 'Hours',
          Business_Hours_Label: 'Mon-Fri, 9:00 AM-6:00 PM',
          Notify_On_SLA_Breach: true,
          Notify_Before_Breach: true,
          Warning_Minutes: 15,
          Auto_Escalate_On_Breach: true,
          SLA_Compliance_Dashboard: true,
          Include_SLA_In_Reports: true,
          Status: 'Active',
        }).unwrap();
        toast.success('Escalation policy created');
      } else if (addRuleType === 'workflow') {
        await createWorkflowTemplate({
          Organization_Id: orgIdNum,
          Template_Name: ruleName.trim(),
          Template_Code: `WF_${codeSlug}`,
          Business_Process: 'Ticket Assignment',
          Workflow_Type: 'Escalation',
          Applies_To: ['Ticket'],
          Description: ruleField1.trim(),
          Is_Reusable: true,
          Version: 1,
          Tags: ['Ticket'],
          Status: 'Active',
        }).unwrap();
        toast.success('Assignment workflow created');
      }

      setAddRuleType(null);
      setRuleName('');
      setRuleField1('');
      setRuleField2('');
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save configuration'));
    }
  };

  const viewingRecord: TicketManagementRecord | null = useMemo(() => {
    if (!selectedTicketSummary) return null;
    if (
      singleTicketQuery.data &&
      singleTicketQuery.data.id === selectedTicketSummary.id
    ) {
      return singleTicketQuery.data;
    }
    return selectedTicketSummary;
  }, [selectedTicketSummary, singleTicketQuery.data]);

  const startIndex = totalCount === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, totalCount);

  return (
    <div
      className="flex flex-col gap-4 w-full pb-8"
      onClick={() => {
        if (openMenuId) {
          setOpenMenuId(null);
          setMenuPos(null);
        }
      }}
    >
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] dark:bg-purple-950/60 text-[#6222cc] flex items-center justify-center shrink-0">
            <Network className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Ticket Assignment &amp; Escalation
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Assign tickets, reassign agents via PATCH, escalate SLA levels, and manage live rules &amp; workflows.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Button
            type="button"
            variant="outline"
            onClick={() => activeQuery.refetch()}
            disabled={isTableLoading}
            className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium text-xs sm:text-sm px-3 h-9 rounded-lg flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <RefreshCw className={cn('h-4 w-4 text-slate-500', isTableLoading && 'animate-spin')} />
            <span>Refresh</span>
          </Button>
          <Button
            type="button"
            onClick={openCreatePanel}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs sm:text-sm px-4 h-9 rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Create Ticket</span>
          </Button>
        </div>
      </div>

      {/* 2. Tabs + Assigned/Created Scope Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-0">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {
                key: 'Ticket Assignment',
                icon: <Users className="h-4 w-4 text-[#6222cc]" />,
              },
              {
                key: 'Escalation Rules',
                icon: <Clock className="h-4 w-4 text-slate-600 dark:text-slate-400" />,
              },
              {
                key: 'Assignment Workflows',
                icon: <Network className="h-4 w-4 text-slate-600 dark:text-slate-400" />,
              },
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

        {activeTab === 'Ticket Assignment' && (
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-0.5 mb-1.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setTicketScope('assigned');
                setCurrentPage(1);
              }}
              className={cn(
                'px-3 py-1 rounded-md font-semibold transition-all cursor-pointer',
                ticketScope === 'assigned'
                  ? 'bg-white dark:bg-slate-800 text-[#6222cc] shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              )}
            >
              Assigned Queue
            </button>
            <button
              type="button"
              onClick={() => {
                setTicketScope('created');
                setCurrentPage(1);
              }}
              className={cn(
                'px-3 py-1 rounded-md font-semibold transition-all cursor-pointer',
                ticketScope === 'created'
                  ? 'bg-white dark:bg-slate-800 text-[#6222cc] shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              )}
            >
              Created By Me
            </button>
          </div>
        )}
      </div>

      {/* 3. Main Ticket Assignment Card + Right-Side View/Create/Edit/Reassign Panel */}
      {activeTab === 'Ticket Assignment' && (
        <div
          className={cn(
            panelMode !== 'closed' ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start' : 'w-full'
          )}
        >
          <div
            className={cn(
              'bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden',
              panelMode !== 'closed' && 'lg:col-span-8'
            )}
          >
            {/* Search & Structured Filter Row */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleApplyFilters();
                    }}
                    placeholder="Search Ticket ID, Module, Customer, Status, Priority, Assignee..."
                    className="pl-9 h-9 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>

                <select
                  value={productIdInput}
                  onChange={(e) => setProductIdInput(e.target.value)}
                  aria-label="Filter by Product"
                  className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer max-w-[180px]"
                >
                  <option value="All">Product: All</option>
                  {modulesDropdown.map((mod) => (
                    <option key={mod.id} value={String(mod.id)}>
                      Product: {mod.name}
                    </option>
                  ))}
                </select>

                <Input
                  value={categoryInput}
                  onChange={(e) => setCategoryInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleApplyFilters();
                  }}
                  list="assignment-ticket-categories"
                  placeholder="Category (e.g. Technical Issue)"
                  aria-label="Filter by Category"
                  className="w-44 h-9 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 rounded-lg"
                />
                <datalist id="assignment-ticket-categories">
                  {categorySuggestions.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>

                <select
                  value={priorityInput}
                  onChange={(e) => setPriorityInput(e.target.value)}
                  aria-label="Filter by Priority"
                  className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
                >
                  <option value="All">Priority: All</option>
                  {TICKET_PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      Priority: {p}
                    </option>
                  ))}
                </select>

                <select
                  value={statusInput}
                  onChange={(e) => setStatusInput(e.target.value)}
                  aria-label="Filter by Status"
                  className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
                >
                  <option value="All">Status: All</option>
                  {TICKET_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      Status: {st}
                    </option>
                  ))}
                </select>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleApplyFilters}
                  className="h-9 px-3.5 text-xs font-semibold border-[#6222cc]/40 text-[#6222cc] bg-purple-50/40 hover:bg-purple-50 rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5" />
                  Apply
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetFilters}
                  className="h-9 px-3.5 text-xs font-medium border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                  Reset
                </Button>
              </div>
            </div>

            {tableErrorMessage && (
              <div className="px-4 py-2.5 bg-rose-50 dark:bg-rose-950/30 border-b border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
                <span>{tableErrorMessage}</span>
                <button
                  type="button"
                  onClick={() => activeQuery.refetch()}
                  className="font-semibold underline cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
                  <tr>
                    <th className="px-2.5 py-3 font-bold w-8">#</th>
                    <th className="px-2.5 py-3 font-bold whitespace-nowrap">Ticket ID</th>
                    <th className="px-2.5 py-3 font-bold min-w-[160px]">Subject</th>
                    <th className="px-2.5 py-3 font-bold whitespace-nowrap">Customer / Partner</th>
                    <th className="px-2.5 py-3 font-bold whitespace-nowrap">Module</th>
                    <th className="px-2.5 py-3 font-bold whitespace-nowrap">Priority</th>
                    <th className="px-2.5 py-3 font-bold whitespace-nowrap">Team / Level</th>
                    <th className="px-2.5 py-3 font-bold whitespace-nowrap">Assigned To</th>
                    <th className="px-2.5 py-3 font-bold whitespace-nowrap">Backup Agent</th>
                    <th className="px-2.5 py-3 font-bold whitespace-nowrap">Status</th>
                    <th className="px-2.5 py-3 font-bold whitespace-nowrap">SLA / Due</th>
                    <th className="px-2.5 py-3 font-bold text-center whitespace-nowrap min-w-[132px]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {isTableLoading && tickets.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="p-10 text-center text-slate-500">
                        <div className="inline-flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                          <span>Loading ticket assignments...</span>
                        </div>
                      </td>
                    </tr>
                  ) : tickets.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="p-10 text-center text-slate-400">
                        {tableErrorMessage
                          ? 'Unable to load ticket assignments due to a server error.'
                          : 'No tickets found matching your criteria.'}
                      </td>
                    </tr>
                  ) : (
                    tickets.map((ticket, idx) => {
                      const rowNo = (safePage - 1) * PAGE_SIZE + idx + 1;
                      const ticketCode = ticket.TicketManagement_Id || `#${ticket.id}`;
                      const entityName = resolveTicketEntityDisplayName(
                        ticket,
                        resolveOrganizationDisplayName
                      );
                      const assigneeName = resolveUserDisplayName(
                        ticket.Assigned_To,
                        ticket.Assigned_Person
                      );
                      const backupRef =
                        ticket.Backup_Assigned_To ?? ticket.Backup_Assigned_To_id;
                      const backupName = backupRef
                        ? resolveUserDisplayName(backupRef, undefined)
                        : '—';
                      const dueParts = formatTicketDateCell(ticket.Due_Date);

                      return (
                        <tr
                          key={ticket.id}
                          className={cn(
                            'hover:bg-purple-50/25 dark:hover:bg-purple-950/20 transition-colors',
                            selectedTicketSummary?.id === ticket.id &&
                              panelMode !== 'closed' &&
                              'bg-purple-50/60 dark:bg-purple-950/40'
                          )}
                        >
                          <td className="px-2.5 py-3 text-slate-800 dark:text-slate-200 font-semibold">
                            {rowNo}
                          </td>
                          <td className="px-2.5 py-3 font-bold text-[#6222cc] whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openViewPanel(ticket)}
                              className="hover:underline cursor-pointer"
                            >
                              {ticketCode}
                            </button>
                          </td>
                          <td className="px-2.5 py-3 font-semibold text-slate-900 dark:text-slate-100 max-w-[220px]">
                            <div className="truncate" title={ticket.Subject || ticket.Ticket_Description}>
                              {ticket.Subject || ticket.Ticket_Description || '—'}
                            </div>
                          </td>
                          <td className="px-2.5 py-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {entityName}
                          </td>
                          <td className="px-2.5 py-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {ticket.Related_Module || ticket.Category || '—'}
                          </td>
                          <td className="px-2.5 py-3 whitespace-nowrap">
                            <span
                              className={cn(
                                'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                                getTicketPriorityBadgeClass(ticket.Priority)
                              )}
                            >
                              {ticket.Priority}
                            </span>
                          </td>
                          <td className="px-2.5 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              {ticket.Ticket_Level && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-[10px]">
                                  {ticket.Ticket_Level}
                                </span>
                              )}
                              <span className="text-slate-700 dark:text-slate-300 font-medium">
                                {ticket.Team || (ticket.Ticket_Level ? '' : '—')}
                              </span>
                            </div>
                          </td>
                          <td className="px-2.5 py-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {assigneeName}
                          </td>
                          <td className="px-2.5 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {backupName}
                          </td>
                          <td className="px-2.5 py-3 whitespace-nowrap">
                            <span
                              className={cn(
                                'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                                getTicketStatusBadgeClass(ticket.Ticket_Status || 'New')
                              )}
                            >
                              {ticket.Ticket_Status || 'New'}
                            </span>
                          </td>
                          <td className="px-2.5 py-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            <div className="leading-tight">
                              <div className="font-medium">{ticket.SLA || dueParts.date}</div>
                              {ticket.SLA && ticket.Due_Date && (
                                <div className="text-[11px] text-slate-500">Due: {dueParts.date}</div>
                              )}
                            </div>
                          </td>
                          <td className="px-2.5 py-3 text-center relative whitespace-nowrap min-w-[132px]">
                            <div
                              className="inline-flex items-center justify-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => openViewPanel(ticket)}
                                title="View Details"
                                className="p-1.5 rounded-md text-slate-900 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                              >
                                <Eye className="h-4 w-4 stroke-[2.2] shrink-0" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openReassignPanel(ticket)}
                                title="Reassign / Escalate (PATCH)"
                                className="p-1.5 rounded-md text-[#6222cc] hover:bg-purple-50 dark:hover:bg-purple-950/40 transition-colors cursor-pointer shrink-0"
                              >
                                <UserCog className="h-4 w-4 stroke-[2.2] shrink-0" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditPanel(ticket)}
                                title="Full Edit Ticket"
                                className="p-1.5 rounded-md text-slate-900 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                              >
                                <SquarePen className="h-4 w-4 stroke-[2.2] shrink-0" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  if (openMenuId === ticket.id) {
                                    setOpenMenuId(null);
                                    setMenuPos(null);
                                    return;
                                  }
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const menuW = 192;
                                  const left = Math.min(
                                    Math.max(8, rect.right - menuW),
                                    window.innerWidth - menuW - 8
                                  );
                                  const top = Math.min(rect.bottom + 6, window.innerHeight - 160);
                                  setMenuPos({ top, left });
                                  setOpenMenuId(ticket.id);
                                }}
                                title="More Actions"
                                className="p-1.5 rounded-md text-slate-900 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                              >
                                <MoreVertical className="h-4 w-4 stroke-[2.2] shrink-0" />
                              </button>
                            </div>

                            {openMenuId === ticket.id && menuPos && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                style={{ top: menuPos.top, left: menuPos.left }}
                                className="fixed w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1.5 z-50 flex flex-col text-left text-xs"
                              >
                                <button
                                  type="button"
                                  onClick={() => openReassignPanel(ticket)}
                                  className="w-full px-3 py-1.5 hover:bg-purple-50 dark:hover:bg-purple-950/30 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer"
                                >
                                  <UserCog className="h-3.5 w-3.5 text-[#6222cc]" />
                                  Reassign Agent (PATCH)
                                </button>
                                <button
                                  type="button"
                                  disabled={isPatching}
                                  onClick={() => handleEscalateTicket(ticket)}
                                  className="w-full px-3 py-1.5 hover:bg-purple-50 dark:hover:bg-purple-950/30 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                  <ArrowUpRight className="h-3.5 w-3.5 text-[#6222cc]" />
                                  Escalate Next Level
                                </button>
                                <button
                                  type="button"
                                  disabled={isPatching}
                                  onClick={() => handleQuickMarkFixed(ticket)}
                                  className="w-full px-3 py-1.5 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Mark Fixed
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setMenuPos(null);
                                    setDeleteTarget(ticket);
                                  }}
                                  className="w-full px-3 py-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 border-t border-slate-100 dark:border-slate-800 mt-1 pt-1.5 flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete Ticket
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
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                  .slice(Math.max(0, safePage - 3), Math.max(5, safePage + 2))
                  .map((pageNum) => (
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

          {/* Right-Side Reassign (PATCH) OR View/Create/Edit Panel */}
          {panelMode === 'reassign' && selectedTicketSummary && (
            <TicketReassignSidePanel
              ticket={viewingRecord || selectedTicketSummary}
              formState={reassignForm}
              setFormState={setReassignForm}
              users={usersList}
              isSaving={isPatching}
              onSubmit={handleSaveReassignPatch}
              onClose={closePanel}
              getPriorityBadgeClass={getTicketPriorityBadgeClass}
              getStatusBadgeClass={getTicketStatusBadgeClass}
            />
          )}

          {(panelMode === 'view' || panelMode === 'create' || panelMode === 'edit') && (
            <div className="lg:col-span-4">
              <CustomerSupportSidePanel
                mode={panelMode}
                entityLabel="Customer / Partner"
                showTypeSelector
                formState={formState}
                setFormState={setFormState}
                editingTicket={panelMode === 'edit' ? selectedTicketSummary : null}
                viewingTicket={viewingRecord}
                isLoadingDetail={singleTicketQuery.isLoading || singleTicketQuery.isFetching}
                detailError={detailErrorMessage}
                isSaving={isSaving}
                users={usersList}
                accounts={customerAccounts}
                partners={partnersList}
                organizations={organizationsList}
                modules={modulesDropdown}
                onSave={handleSaveTicket}
                onClose={closePanel}
                onSwitchToEdit={openEditPanel}
                getPriorityBadgeClass={getTicketPriorityBadgeClass}
                getStatusBadgeClass={getTicketStatusBadgeClass}
              />
            </div>
          )}
        </div>
      )}

      {/* 4. Bottom 3 Live Rule / SLA Escalation / Workflow Cards */}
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
                {loadingAssignmentRules || fetchingAssignmentRules ? (
                  <tr>
                    <td colSpan={4} className="p-4 text-center text-slate-400">
                      Loading assignment rules...
                    </td>
                  </tr>
                ) : assignmentRules.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-4 text-center text-slate-400">
                      No assignment rules configured.
                    </td>
                  </tr>
                ) : (
                  assignmentRules.map((r, i) => (
                    <tr key={r.id} className="hover:bg-purple-50/25">
                      <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{i + 1}</td>
                      <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                        {r.Rule_Name}
                      </td>
                      <td className="p-3 font-medium text-slate-700 dark:text-slate-300">
                        {r.Criteria_Summary ||
                          r.Criteria?.map((c) => `${c.field} ${c.operator} ${c.value}`).join(', ') ||
                          r.Applies_To}
                      </td>
                      <td className="p-3 font-medium text-slate-800 dark:text-slate-200">
                        {r.Assign_To_Team || r.Fallback_Assignee_Role || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Card 2: Escalation Rules (SLA Policies + Levels) */}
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
                  <th className="p-3 font-bold">Policy / Rule</th>
                  <th className="p-3 font-bold">Escalation Criteria</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loadingSlaPolicies || fetchingSlaPolicies ? (
                  <tr>
                    <td colSpan={3} className="p-4 text-center text-slate-400">
                      Loading escalation rules...
                    </td>
                  </tr>
                ) : slaPolicies.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-4 text-center text-slate-400">
                      No escalation policies configured.
                    </td>
                  </tr>
                ) : (
                  slaPolicies.map((p, i) => {
                    const matchedLevels = slaEscalationLevels.filter(
                      (lvl) => lvl.SLAPolicy_Id === p.id
                    );
                    const criteriaText =
                      matchedLevels.length > 0
                        ? matchedLevels
                            .map(
                              (lvl) =>
                                `${lvl.Level_Code}: ${lvl.Escalate_To_Role} after ${lvl.After_Breach_Value} ${lvl.After_Breach_Unit}`
                            )
                            .join(' · ')
                        : `${p.Priority} · Response ${p.Response_Time} ${p.Response_Unit} / Resolution ${p.Resolution_Time} ${p.Resolution_Unit}`;
                    return (
                      <tr key={p.id} className="hover:bg-purple-50/25">
                        <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{i + 1}</td>
                        <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                          {p.Policy_Name}
                        </td>
                        <td className="p-3 font-medium text-slate-700 dark:text-slate-300">
                          {criteriaText}
                        </td>
                      </tr>
                    );
                  })
                )}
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
                {loadingWorkflows || fetchingWorkflows ? (
                  <tr>
                    <td colSpan={3} className="p-4 text-center text-slate-400">
                      Loading workflows...
                    </td>
                  </tr>
                ) : workflowTemplates.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-4 text-center text-slate-400">
                      No workflows configured.
                    </td>
                  </tr>
                ) : (
                  workflowTemplates.map((w, i) => (
                    <tr key={w.id} className="hover:bg-purple-50/25">
                      <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{i + 1}</td>
                      <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">
                        {w.Template_Name}
                      </td>
                      <td className="p-3 font-medium text-slate-700 dark:text-slate-300">
                        {w.Description || w.Business_Process || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Assignment Rule / SLA Escalation Policy / Workflow Modal */}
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
                {addRuleType === 'workflow'
                  ? 'Workflow Name *'
                  : addRuleType === 'escalation'
                    ? 'Policy Name *'
                    : 'Rule Name *'}
              </label>
              <Input
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                className="h-9 text-xs"
                required
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">
                {addRuleType === 'assignment'
                  ? 'Condition *'
                  : addRuleType === 'escalation'
                    ? 'Applies To (e.g. Support Ticket) *'
                    : 'Description (Flow) *'}
              </label>
              <Input
                value={ruleField1}
                onChange={(e) => setRuleField1(e.target.value)}
                className="h-9 text-xs"
                required
              />
            </div>
            {addRuleType === 'assignment' && (
              <div>
                <label className="block font-semibold mb-1">Assign To Team</label>
                <Input
                  value={ruleField2}
                  onChange={(e) => setRuleField2(e.target.value)}
                  placeholder="e.g. L2 Technical"
                  className="h-9 text-xs"
                />
              </div>
            )}
            {addRuleType === 'escalation' && (
              <div>
                <label className="block font-semibold mb-1">Resolution Hours</label>
                <Input
                  type="number"
                  min={1}
                  value={ruleField2}
                  onChange={(e) => setRuleField2(e.target.value)}
                  placeholder="4"
                  className="h-9 text-xs"
                />
              </div>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddRuleType(null)}
                disabled={isSavingBottomRule}
                className="text-xs h-9"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSavingBottomRule}
                className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs h-9 font-semibold"
              >
                {isSavingBottomRule ? 'Saving...' : 'Save'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Ticket"
        description={`Are you sure you want to delete "${deleteTarget?.TicketManagement_Id || `#${deleteTarget?.id}`}"?`}
        isLoading={isDeleting}
      />
    </div>
  );
}
