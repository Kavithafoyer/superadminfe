'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  useTicketIdentity,
  buildCreateTicketPayload,
  buildUpdateTicketPayload,
  createEmptyTicketFormState,
  mapTicketRecordToFormState,
  getTicketPriorityBadgeClass,
  getTicketStatusBadgeClass,
  formatTicketDateCell,
} from './ticketUiHelpers';
import {
  Headphones,
  Plus,
  Download,
  Settings,
  LayoutList,
  UserCheck,
  Users,
  Sparkles,
  AlertCircle,
  Clock,
  PauseCircle,
  CheckCircle2,
  FlaskConical,
  Search,
  RotateCcw,
  Eye,
  SquarePen,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Loader2,
  RefreshCw,
  Paperclip,
  History,
} from 'lucide-react';
import { TicketAssignmentHistoryModal } from './TicketAssignmentHistoryModal';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import {
  CustomerSupportSidePanel,
  CustomerTicketFormState,
  TICKET_PRIORITY_OPTIONS,
  TICKET_STATUS_OPTIONS,
} from './CustomerSupportSidePanel';
import {
  TicketManagementRecord,
  extractTicketApiError,
  resolveFkId,
  resolveOrganizationDisplayName,
  resolveUserDisplayName,
  useCreateTicketManagementMutation,
  useDeleteTicketManagementMutation,
  useFilterTicketManagementAssignedToQuery,
  useFilterTicketManagementCreatedByQuery,
  useGetTicketCustomerAccountsQuery,
  useGetTicketManagementAssignedToListQuery,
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

type SupportTabKey =
  | 'All Tickets'
  | 'My Tickets'
  | 'Assigned to Me'
  | 'New'
  | 'Open'
  | 'In Progress'
  | 'Pending'
  | 'Testing'
  | 'Fixed'
  | 'Reopen';

const STATUS_TABS: SupportTabKey[] = [
  'New',
  'Open',
  'In Progress',
  'Pending',
  'Testing',
  'Fixed',
  'Reopen',
];

const PAGE_SIZE = 10;

export interface CustomerSupportScreenProps {
  title?: string;
  subtitle?: string;
  entityLabel?: string;
  defaultTypeName?: string;
  typeFilter?: string;
  showTypeSelector?: boolean;
  showStatusTabs?: boolean;
  unifiedFilterMode?: boolean;
  centralFilterMode?: boolean;
  assignedTabParam?: string;
  assignedTabLabel?: string;
  showAssigneeFilter?: boolean;
  exportFilePrefix?: string;
  allTicketsEndpoint?: 'assignedTo' | 'createdBy';
}

const createEmptyFormState = createEmptyTicketFormState;
const mapRecordToFormState = mapTicketRecordToFormState;
const getPriorityBadgeClass = getTicketPriorityBadgeClass;
const getStatusBadgeClass = getTicketStatusBadgeClass;
const formatDateCell = formatTicketDateCell;

export function CustomerSupportScreen({
  title = 'Customer Support',
  subtitle = 'Manage customer queries, incidents, service requests and resolutions.',
  entityLabel = 'Customer',
  defaultTypeName = 'Customer',
  typeFilter,
  showTypeSelector = false,
  showStatusTabs = true,
  unifiedFilterMode = false,
  centralFilterMode = false,
  assignedTabParam,
  assignedTabLabel,
  showAssigneeFilter,
  exportFilePrefix = 'customer-support-tickets',
  allTicketsEndpoint = 'createdBy',
}: CustomerSupportScreenProps = {}) {
  const isUnifiedMode = unifiedFilterMode || centralFilterMode;
  const resolvedAssignedTabParam =
    assignedTabParam ?? (centralFilterMode ? 'my_assignments' : 'assigned_to_me');
  const resolvedAssignedTabLabel =
    assignedTabLabel ?? (centralFilterMode ? 'My Assignments' : 'Assigned to Me');
  const resolvedShowAssigneeFilter = showAssigneeFilter ?? centralFilterMode;
  const router = useRouter();

  // Client-resolved logged-in identity (no hardcoded fallback IDs)
  const { identityReady, currentUserId, currentOrgId } = useTicketIdentity();

  // Navigation / table state
  const [activeTab, setActiveTab] = useState<SupportTabKey>('All Tickets');
  const [currentPage, setCurrentPage] = useState(1);

  // Search (debounced -> Search APIs) & Filter inputs (-> POST Filter APIs)
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [ticketIdInput, setTicketIdInput] = useState('');
  const [customerInput, setCustomerInput] = useState('');
  const [moduleInput, setModuleInput] = useState('All');
  const [productIdInput, setProductIdInput] = useState('All');
  const [categoryInput, setCategoryInput] = useState('');
  const [assigneeIdInput, setAssigneeIdInput] = useState('All');
  const [priorityInput, setPriorityInput] = useState('All');
  const [statusInput, setStatusInput] = useState('All');

  const [appliedFilters, setAppliedFilters] = useState({
    ticketId: '',
    customer: '',
    module: 'All',
    productId: 'All',
    category: '',
    assigneeId: 'All',
    priority: 'All',
    status: 'All',
  });

  // Debounce general search bar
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

  // Side panel (View / Create / Edit) & Delete state
  const [panelMode, setPanelMode] = useState<'closed' | 'view' | 'create' | 'edit'>('closed');
  const [selectedTicketSummary, setSelectedTicketSummary] =
    useState<TicketManagementRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TicketManagementRecord | null>(null);
  const [historyModalTicket, setHistoryModalTicket] =
    useState<TicketManagementRecord | null>(null);
  const [formState, setFormState] = useState<CustomerTicketFormState>(() =>
    createEmptyFormState(null, defaultTypeName)
  );

  // Live Lookup Queries (Zero static/mock data)
  const { data: usersList = [] } = useGetTicketSupportUsersQuery();
  const { data: customerAccounts = [] } = useGetTicketCustomerAccountsQuery();
  const { data: modulesDropdown = [] } = useGetTicketModulesDropdownQuery();
  const { data: organizationsList = [] } = useGetTicketOrganizationsQuery();
  const { data: partnersList = [] } = useGetTicketPartnersQuery(undefined, {
    skip: entityLabel !== 'Partner' && !showTypeSelector,
  });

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

  // Determine active query mode: Filter (POST) vs Search (GET) vs List (GET)
  const isMyTicketsTab = activeTab === 'My Tickets';
  const isAssignedToMeTab = activeTab === 'Assigned to Me';
  const resolvedTypeFilter = centralFilterMode
    ? ''
    : typeFilter !== undefined
      ? typeFilter.trim()
      : showTypeSelector
        ? ''
        : defaultTypeName;
  const unifiedTabParam = isUnifiedMode
    ? isMyTicketsTab
      ? 'my_tickets'
      : isAssignedToMeTab
        ? resolvedAssignedTabParam
        : 'all'
    : undefined;
  const useCreatedByFamily =
    isMyTicketsTab || (allTicketsEndpoint === 'createdBy' && !isAssignedToMeTab);
  const tabStatus = STATUS_TABS.includes(activeTab) ? activeTab : '';
  const effectiveStatusFilter =
    tabStatus || (appliedFilters.status !== 'All' ? appliedFilters.status : '');

  const hasStructuredFilters = isUnifiedMode
    ? Boolean(
        appliedFilters.productId !== 'All' ||
          appliedFilters.category.trim() ||
          appliedFilters.priority !== 'All' ||
          effectiveStatusFilter ||
          (resolvedShowAssigneeFilter &&
            !isAssignedToMeTab &&
            appliedFilters.assigneeId !== 'All')
      )
    : Boolean(
        appliedFilters.ticketId.trim() ||
          appliedFilters.customer.trim() ||
          appliedFilters.module !== 'All' ||
          appliedFilters.priority !== 'All' ||
          effectiveStatusFilter
      );

  const hasSearch = Boolean(debouncedSearch.trim());

  const queryMode: 'filter_created' | 'filter_assigned' | 'search_created' | 'search_assigned' | 'list_created' | 'list_assigned' =
    useMemo(() => {
      if (hasStructuredFilters) {
        if (isUnifiedMode) {
          return isAssignedToMeTab ? 'filter_assigned' : 'filter_created';
        }
        return useCreatedByFamily ? 'filter_created' : 'filter_assigned';
      }
      if (hasSearch) {
        if (isUnifiedMode) {
          return isAssignedToMeTab ? 'search_assigned' : 'search_created';
        }
        return useCreatedByFamily ? 'search_created' : 'search_assigned';
      }
      if (isUnifiedMode) {
        return 'list_created';
      }
      return useCreatedByFamily ? 'list_created' : 'list_assigned';
    }, [hasStructuredFilters, hasSearch, isAssignedToMeTab, isUnifiedMode, useCreatedByFamily]);

  // 1. AssignedTo List (Assigned to Me on legacy/Partner Support mode)
  const assignedListQuery = useGetTicketManagementAssignedToListQuery(
    identityReady && queryMode === 'list_assigned'
      ? {
          ...(currentUserId ? { Assigned_To: currentUserId } : {}),
          ...(resolvedTypeFilter ? { Type_Name: resolvedTypeFilter } : {}),
          page: currentPage,
          page_size: PAGE_SIZE,
        }
      : skipToken
  );

  // 2. CreatedBy List (All Tickets, My Tickets, and Unified Assigned/My Assignments)
  const includeUserScopeParams = isUnifiedMode;

  const createdListQuery = useGetTicketManagementCreatedByListQuery(
    identityReady && queryMode === 'list_created'
      ? {
          ...(resolvedTypeFilter ? { Type_Name: resolvedTypeFilter } : {}),
          ...(includeUserScopeParams && isMyTicketsTab && currentUserId
            ? { Created_By: currentUserId }
            : {}),
          ...(includeUserScopeParams && isAssignedToMeTab && currentUserId
            ? { Assigned_To: currentUserId }
            : {}),
          ...(unifiedTabParam
            ? { tab: unifiedTabParam }
            : isMyTicketsTab
              ? { tab: 'my_tickets' }
              : {}),
          page: currentPage,
          page_size: PAGE_SIZE,
        }
      : skipToken
  );

  // 3. AssignedTo Search
  const assignedSearchQuery = useSearchTicketManagementAssignedToQuery(
    identityReady && queryMode === 'search_assigned'
      ? {
          search: debouncedSearch,
          ...(resolvedTypeFilter ? { Type_Name: resolvedTypeFilter } : {}),
          ...(isUnifiedMode
            ? {
                tab: resolvedAssignedTabParam,
                ...(includeUserScopeParams && currentUserId ? { Assigned_To: currentUserId } : {}),
              }
            : currentUserId
              ? { Assigned_To: currentUserId }
              : {}),
          page: currentPage,
          page_size: PAGE_SIZE,
        }
      : skipToken
  );

  // 4. CreatedBy Search
  const createdSearchQuery = useSearchTicketManagementCreatedByQuery(
    identityReady && queryMode === 'search_created'
      ? {
          search: debouncedSearch,
          ...(resolvedTypeFilter ? { Type_Name: resolvedTypeFilter } : {}),
          ...(includeUserScopeParams && isMyTicketsTab && currentUserId
            ? { Created_By: currentUserId }
            : {}),
          ...(unifiedTabParam
            ? { tab: unifiedTabParam }
            : isMyTicketsTab
              ? { tab: 'my_tickets' }
              : {}),
          page: currentPage,
          page_size: PAGE_SIZE,
        }
      : skipToken
  );

  // 5. AssignedTo Filter (POST)
  const assignedFilterQuery = useFilterTicketManagementAssignedToQuery(
    identityReady && queryMode === 'filter_assigned'
      ? isUnifiedMode
        ? {
            ...(resolvedTypeFilter ? { Type_Name: resolvedTypeFilter } : {}),
            tab: resolvedAssignedTabParam,
            ...(includeUserScopeParams && currentUserId ? { Assigned_To: currentUserId } : {}),
            ...(appliedFilters.productId !== 'All'
              ? { Product_Id: Number(appliedFilters.productId) }
              : {}),
            ...(appliedFilters.category.trim()
              ? { Category: appliedFilters.category.trim() }
              : {}),
            ...(appliedFilters.priority !== 'All'
              ? { Priority: appliedFilters.priority }
              : {}),
            ...(effectiveStatusFilter ? { Ticket_Status: effectiveStatusFilter } : {}),
            page: currentPage,
          }
        : {
            page: currentPage,
            ...(currentUserId ? { Assigned_To: currentUserId } : {}),
            ...(resolvedTypeFilter ? { Type_Name: resolvedTypeFilter } : {}),
            ...(appliedFilters.ticketId.trim()
              ? { TicketManagement_Id: appliedFilters.ticketId.trim() }
              : {}),
            ...(appliedFilters.module !== 'All'
              ? { Related_Module: appliedFilters.module }
              : {}),
            ...(appliedFilters.customer.trim()
              ? { Name: appliedFilters.customer.trim() }
              : debouncedSearch.trim()
                ? { Name: debouncedSearch.trim() }
                : {}),
            ...(effectiveStatusFilter ? { Ticket_Status: effectiveStatusFilter } : {}),
            ...(appliedFilters.priority !== 'All'
              ? { Priority: appliedFilters.priority }
              : {}),
          }
      : skipToken
  );

  // 6. CreatedBy Filter (POST)
  const createdFilterQuery = useFilterTicketManagementCreatedByQuery(
    identityReady && queryMode === 'filter_created'
      ? isUnifiedMode
        ? {
            ...(resolvedTypeFilter ? { Type_Name: resolvedTypeFilter } : {}),
            tab: unifiedTabParam || 'all',
            ...(includeUserScopeParams && isMyTicketsTab && currentUserId
              ? { Created_By: currentUserId }
              : {}),
            ...(appliedFilters.productId !== 'All'
              ? { Product_Id: Number(appliedFilters.productId) }
              : {}),
            ...(appliedFilters.category.trim()
              ? { Category: appliedFilters.category.trim() }
              : {}),
            ...(appliedFilters.priority !== 'All'
              ? { Priority: appliedFilters.priority }
              : {}),
            ...(effectiveStatusFilter ? { Ticket_Status: effectiveStatusFilter } : {}),
            ...(resolvedShowAssigneeFilter &&
            !isAssignedToMeTab &&
            appliedFilters.assigneeId !== 'All'
              ? { Assigned_To: Number(appliedFilters.assigneeId) }
              : {}),
            page: currentPage,
          }
        : {
            page: currentPage,
            ...(resolvedTypeFilter ? { Type_Name: resolvedTypeFilter } : {}),
            ...(isMyTicketsTab ? { tab: 'my_tickets' } : {}),
            ...(appliedFilters.ticketId.trim()
              ? { TicketManagement_Id: appliedFilters.ticketId.trim() }
              : {}),
            ...(appliedFilters.module !== 'All'
              ? { Related_Module: appliedFilters.module }
              : {}),
            ...(appliedFilters.customer.trim()
              ? { Name: appliedFilters.customer.trim() }
              : debouncedSearch.trim()
                ? { Name: debouncedSearch.trim() }
                : {}),
            ...(effectiveStatusFilter ? { Ticket_Status: effectiveStatusFilter } : {}),
            ...(appliedFilters.priority !== 'All'
              ? { Priority: appliedFilters.priority }
              : {}),
          }
      : skipToken
  );

  // Resolve active query response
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
        return createdListQuery;
      case 'list_assigned':
      default:
        return assignedListQuery;
    }
  }, [
    queryMode,
    createdFilterQuery,
    assignedFilterQuery,
    createdSearchQuery,
    assignedSearchQuery,
    createdListQuery,
    assignedListQuery,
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
    ? extractTicketApiError(activeQuery.error, 'Failed to load support tickets')
    : null;

  // Notify once when active list/search/filter query fails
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
    panelMode === 'view' || panelMode === 'edit' ? selectedTicketSummary?.id ?? null : null;

  const singleTicketQuery = useGetTicketManagementByIdQuery(
    detailTicketId ? detailTicketId : skipToken
  );

  const detailErrorMessage = singleTicketQuery.isError
    ? extractTicketApiError(singleTicketQuery.error, 'Failed to load ticket details')
    : null;

  // Hydrate edit form when singleTicketQuery finishes loading in edit mode
  const hydratedEditIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (
      panelMode === 'edit' &&
      singleTicketQuery.data &&
      singleTicketQuery.data.id === detailTicketId &&
      hydratedEditIdRef.current !== singleTicketQuery.data.id
    ) {
      hydratedEditIdRef.current = singleTicketQuery.data.id;
      const hydrated = mapRecordToFormState(
        singleTicketQuery.data,
        currentOrgId,
        defaultTypeName
      );
      setFormState((prev) => ({
        ...hydrated,
        // Preserve newly chosen attachment if user picked a file before detail query returned
        File: prev.File || hydrated.File,
        File_Name: prev.File_Name || hydrated.File_Name,
      }));
    }
  }, [panelMode, singleTicketQuery.data, detailTicketId, currentOrgId, defaultTypeName]);

  // Core CRUD Mutations
  const [createTicket, { isLoading: isCreating }] = useCreateTicketManagementMutation();
  const [updateTicket, { isLoading: isUpdating }] = useUpdateTicketManagementMutation();
  const [patchTicket, { isLoading: isPatching }] = usePatchTicketManagementMutation();
  const [deleteTicket, { isLoading: isDeleting }] = useDeleteTicketManagementMutation();

  const isSaving = isCreating || isUpdating || isPatching;

  // Module filter options derived from live dropdown + visible ticket records
  const moduleFilterOptions = useMemo(() => {
    const set = new Set<string>();
    modulesDropdown.forEach((m) => {
      if (m.name) set.add(m.name);
    });
    tickets.forEach((t) => {
      if (t.Related_Module) set.add(t.Related_Module);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [modulesDropdown, tickets]);

  const categorySuggestions = useMemo(() => {
    const set = new Set<string>();
    tickets.forEach((t) => {
      if (t.Category && t.Category.trim()) set.add(t.Category.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [tickets]);

  // Handlers
  const handleTabChange = (tab: SupportTabKey) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const handleApplyFilters = () => {
    setDebouncedSearch(searchInput.trim());
    setAppliedFilters({
      ticketId: ticketIdInput.trim(),
      customer: customerInput.trim(),
      module: moduleInput,
      productId: productIdInput,
      category: categoryInput.trim(),
      assigneeId: assigneeIdInput,
      priority: priorityInput,
      status: statusInput,
    });
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setTicketIdInput('');
    setCustomerInput('');
    setModuleInput('All');
    setProductIdInput('All');
    setCategoryInput('');
    setAssigneeIdInput('All');
    setPriorityInput('All');
    setStatusInput('All');
    setAppliedFilters({
      ticketId: '',
      customer: '',
      module: 'All',
      productId: 'All',
      category: '',
      assigneeId: 'All',
      priority: 'All',
      status: 'All',
    });
    setActiveTab('All Tickets');
    setCurrentPage(1);
    toast.info('Filters reset');
  };

  const openCreatePanel = () => {
    hydratedEditIdRef.current = null;
    setSelectedTicketSummary(null);
    setFormState(
      createEmptyFormState(currentOrgId ?? organizationsList[0]?.id ?? null, defaultTypeName)
    );
    setOpenMenuId(null);
    setPanelMode('create');
  };

  const openViewPanel = (ticket: TicketManagementRecord) => {
    hydratedEditIdRef.current = null;
    setSelectedTicketSummary(ticket);
    setOpenMenuId(null);
    setPanelMode('view');
  };

  const openEditPanel = (ticket: TicketManagementRecord) => {
    hydratedEditIdRef.current = null;
    setSelectedTicketSummary(ticket);
    setFormState(mapRecordToFormState(ticket, currentOrgId, defaultTypeName));
    setOpenMenuId(null);
    setPanelMode('edit');
  };

  const closePanel = () => {
    hydratedEditIdRef.current = null;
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

    const effectiveFormState = showTypeSelector
      ? formState
      : { ...formState, Type_Name: defaultTypeName };

    if (panelMode === 'edit' && selectedTicketSummary) {
      const updatePayload = buildUpdateTicketPayload(
        selectedTicketSummary.id,
        effectiveFormState,
        orgIdNum,
        currentUserId,
        defaultTypeName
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

    // Create (POST /superadmin/TicketManagementCRUD/)
    const createPayload = buildCreateTicketPayload(
      effectiveFormState,
      orgIdNum,
      currentUserId,
      defaultTypeName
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

  const handleQuickStatusChange = async (
    ticket: TicketManagementRecord,
    nextStatus: string
  ) => {
    setOpenMenuId(null);
    setMenuPos(null);
    try {
      await patchTicket({
        id: ticket.id,
        Ticket_Status: nextStatus,
        ...(currentUserId ? { Updated_By: currentUserId } : {}),
      }).unwrap();
      toast.success(
        `${ticket.TicketManagement_Id || `Ticket #${ticket.id}`} marked as ${nextStatus}`
      );
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to update ticket status'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    try {
      await deleteTicket(target.id).unwrap();
      if (selectedTicketSummary?.id === target.id) {
        closePanel();
      }
      toast.success(
        `Deleted ticket ${target.TicketManagement_Id || `#${target.id}`}`
      );
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to delete ticket'));
    }
  };

  const handleExportCsv = () => {
    if (tickets.length === 0) {
      toast.info('No tickets available to export');
      return;
    }

    const rowsToExport = tickets;

    const headers = [
      'Ticket ID',
      'Subject',
      entityLabel,
      'Related Module',
      'Category',
      'Priority',
      'Assigned To',
      'Status',
      'SLA',
      'Due Date',
      'Created On',
      'Updated On',
    ];

    const escapeCsv = (val: any) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = rowsToExport.map((t) => [
      escapeCsv(t.TicketManagement_Id || `#${t.id}`),
      escapeCsv(t.Subject || ''),
      escapeCsv(t.Name || resolveOrganizationDisplayName(t.Organization_Id)),
      escapeCsv(t.Related_Module || ''),
      escapeCsv(t.Category || ''),
      escapeCsv(t.Priority || ''),
      escapeCsv(resolveUserDisplayName(t.Assigned_To, t.Assigned_Person)),
      escapeCsv(t.Ticket_Status || ''),
      escapeCsv(t.SLA || ''),
      escapeCsv(t.Due_Date || ''),
      escapeCsv(t.Created_Date || t.created_at || ''),
      escapeCsv(t.Updated_Date || t.updated_at || ''),
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportFilePrefix}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rowsToExport.length} ticket(s) to CSV`);
  };

  const baseTabs: Array<{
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
      label: resolvedAssignedTabLabel,
      icon: <Users className="h-4 w-4 text-[#6222cc]" />,
    },
  ];

  const statusTabs: Array<{
    key: SupportTabKey;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'New',
      label: 'New',
      icon: <Sparkles className="h-4 w-4 text-indigo-500" />,
    },
    {
      key: 'Open',
      label: 'Open',
      icon: <AlertCircle className="h-4 w-4 text-rose-500" />,
    },
    {
      key: 'In Progress',
      label: 'In Progress',
      icon: <Clock className="h-4 w-4 text-amber-500" />,
    },
    {
      key: 'Pending',
      label: 'Pending',
      icon: <PauseCircle className="h-4 w-4 text-[#6222cc]" />,
    },
    {
      key: 'Testing',
      label: 'Testing',
      icon: <FlaskConical className="h-4 w-4 text-amber-600" />,
    },
    {
      key: 'Fixed',
      label: 'Fixed',
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
    },
    {
      key: 'Reopen',
      label: 'Reopen',
      icon: <RotateCcw className="h-4 w-4 text-orange-600" />,
    },
  ];

  const tabs = showStatusTabs ? [...baseTabs, ...statusTabs] : baseTabs;

  const startIndex = totalCount === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, totalCount);
  const viewingRecord =
    panelMode === 'view'
      ? singleTicketQuery.data || selectedTicketSummary
      : null;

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

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <Button
            type="button"
            onClick={openCreatePanel}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs sm:text-sm px-4 h-9 rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Create Ticket</span>
          </Button>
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
            onClick={() => router.push('/ticket-management/assignment-escalation')}
            className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium text-xs sm:text-sm px-3.5 h-9 rounded-lg flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Settings className="h-4 w-4 text-slate-500" />
            <span>Settings</span>
          </Button>
        </div>
      </div>

      {/* 2. Tabs Strip */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-0">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={cn(
                'flex items-center justify-center gap-2 px-4 py-2.5 text-xs rounded-t-lg border border-b-0 transition-all cursor-pointer whitespace-nowrap',
                isActive
                  ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-[#6222cc] font-bold border-b-2 border-b-[#6222cc] -mb-px shadow-2xs'
                  : 'bg-slate-50/80 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800/80 text-slate-700 dark:text-slate-300 font-medium hover:bg-white dark:hover:bg-slate-900'
              )}
            >
              <span className="shrink-0">{tab.icon}</span>
              <span>{tab.label}</span>
              {isActive && !isTableLoading && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-[#6222cc] text-[11px] font-bold leading-none tabular-nums">
                  {totalCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 3. Main Content Area: Table + Right-Side View/Create/Edit Panel */}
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
          {/* Search & Structured Filters */}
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
                  placeholder={`Search by Ticket ID, Module, ${entityLabel}, Status, Priority, Assignee...`}
                  className="pl-9 h-9 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              {isUnifiedMode ? (
                <>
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
                    list="central-ticket-categories"
                    placeholder="Category (e.g. Technical Issue)"
                    aria-label="Filter by Category"
                    className="w-44 h-9 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                  <datalist id="central-ticket-categories">
                    {categorySuggestions.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>

                  {resolvedShowAssigneeFilter && !isAssignedToMeTab && (
                    <select
                      value={assigneeIdInput}
                      onChange={(e) => setAssigneeIdInput(e.target.value)}
                      aria-label="Filter by Assigned To"
                      className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer max-w-[180px]"
                    >
                      <option value="All">Assigned To: All</option>
                      {usersList.map((u) => (
                        <option key={u.id} value={String(u.id)}>
                          Assignee: {u.name}
                        </option>
                      ))}
                    </select>
                  )}
                </>
              ) : (
                <>
                  <Input
                    value={ticketIdInput}
                    onChange={(e) => setTicketIdInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleApplyFilters();
                    }}
                    placeholder="Ticket ID (TKM...)"
                    aria-label="Filter by Ticket ID"
                    className="w-32 h-9 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 rounded-lg"
                  />

                  <Input
                    value={customerInput}
                    onChange={(e) => setCustomerInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleApplyFilters();
                    }}
                    placeholder={`${entityLabel} Name`}
                    aria-label={`Filter by ${entityLabel} Name`}
                    className="w-36 h-9 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 rounded-lg"
                  />

                  <select
                    value={moduleInput}
                    onChange={(e) => setModuleInput(e.target.value)}
                    aria-label="Filter by Related Module"
                    className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer max-w-[170px]"
                  >
                    <option value="All">Module: All</option>
                    {moduleFilterOptions.map((mod) => (
                      <option key={mod} value={mod}>
                        Module: {mod}
                      </option>
                    ))}
                  </select>
                </>
              )}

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
                {TICKET_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    Status: {s}
                  </option>
                ))}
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

          {/* Error Banner if API call failed */}
          {tableErrorMessage && (
            <div className="mx-4 mt-4 flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 dark:border-rose-900/60 dark:bg-rose-950/30 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{tableErrorMessage}</span>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => activeQuery.refetch()}
                className="h-7 text-[11px] border-rose-300 text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                Retry
              </Button>
            </div>
          )}

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
                <tr>
                  <th className="px-2.5 py-3 font-bold w-8">#</th>
                  <th className="px-2.5 py-3 font-bold whitespace-nowrap">Ticket ID</th>
                  <th className="px-2.5 py-3 font-bold min-w-[170px]">Subject</th>
                  <th className="px-2.5 py-3 font-bold whitespace-nowrap">{entityLabel}</th>
                  <th className="px-2.5 py-3 font-bold whitespace-nowrap">Module</th>
                  <th className="px-2.5 py-3 font-bold whitespace-nowrap">Category</th>
                  <th className="px-2.5 py-3 font-bold whitespace-nowrap">Priority</th>
                  <th className="px-2.5 py-3 font-bold whitespace-nowrap">Assigned To</th>
                  <th className="px-2.5 py-3 font-bold whitespace-nowrap">Status</th>
                  <th className="px-2.5 py-3 font-bold whitespace-nowrap">SLA / Due</th>
                  <th className="px-2.5 py-3 font-bold whitespace-nowrap">Created On</th>
                  <th className="px-2.5 py-3 font-bold text-center whitespace-nowrap min-w-[108px]">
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
                        <span>Loading tickets...</span>
                      </div>
                    </td>
                  </tr>
                ) : tickets.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="p-10 text-center text-slate-400">
                      {tableErrorMessage
                        ? 'Unable to display tickets due to a server error.'
                        : 'No support tickets found matching your criteria.'}
                    </td>
                  </tr>
                ) : (
                  tickets.map((ticket, idx) => {
                    const rowNo = (safePage - 1) * PAGE_SIZE + idx + 1;
                    const ticketCode = ticket.TicketManagement_Id || `#${ticket.id}`;
                    const partnerObj =
                      ticket.Partner_Id && typeof ticket.Partner_Id === 'object'
                        ? (ticket.Partner_Id as Record<string, unknown>)
                        : null;
                    const partnerDisplay =
                      (typeof partnerObj?.Trade_Name === 'string' && partnerObj.Trade_Name) ||
                      (typeof partnerObj?.Legal_Name === 'string' && partnerObj.Legal_Name) ||
                      '';
                    const customerName =
                      ticket.Name ||
                      partnerDisplay ||
                      resolveOrganizationDisplayName(ticket.Organization_Id);
                    const assigneeName = resolveUserDisplayName(
                      ticket.Assigned_To,
                      ticket.Assigned_Person
                    );
                    const createdParts = formatDateCell(
                      ticket.Created_Date || ticket.created_at
                    );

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
                        <td className="px-2.5 py-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openViewPanel(ticket)}
                            className="font-bold text-[#6222cc] hover:underline underline-offset-2 cursor-pointer"
                          >
                            {ticketCode}
                          </button>
                        </td>
                        <td className="px-2.5 py-3 font-semibold text-slate-900 dark:text-slate-100 max-w-[200px]">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="truncate"
                              title={ticket.Subject || ticket.Ticket_Description}
                            >
                              {ticket.Subject || ticket.Ticket_Description || '—'}
                            </span>
                            {(ticket.File ||
                              (Array.isArray(ticket.Attachment) && ticket.Attachment.length > 0)) && (
                              <Paperclip
                                className="h-3 w-3 text-[#6222cc] shrink-0"
                                aria-label="Has attachment"
                              />
                            )}
                          </div>
                        </td>
                        <td className="px-2.5 py-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {customerName}
                        </td>
                        <td className="px-2.5 py-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {ticket.Related_Module || '—'}
                        </td>
                        <td className="px-2.5 py-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {ticket.Category || '—'}
                        </td>
                        <td className="px-2.5 py-3 whitespace-nowrap">
                          <span
                            className={cn(
                              'inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                              getPriorityBadgeClass(ticket.Priority || 'P2-Medium')
                            )}
                          >
                            {ticket.Priority || 'P2-Medium'}
                          </span>
                        </td>
                        <td className="px-2.5 py-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          <div>{assigneeName}</div>
                          {(ticket.Team || ticket.Ticket_Level) && (
                            <div className="text-[11px] text-slate-500">
                              {[ticket.Team, ticket.Ticket_Level].filter(Boolean).join(' • ')}
                            </div>
                          )}
                        </td>
                        <td className="px-2.5 py-3 whitespace-nowrap">
                          <span
                            className={cn(
                              'inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                              getStatusBadgeClass(ticket.Ticket_Status || 'New')
                            )}
                          >
                            {ticket.Ticket_Status || 'New'}
                          </span>
                        </td>
                        <td className="px-2.5 py-3 whitespace-nowrap text-slate-700 dark:text-slate-300">
                          <div>{ticket.SLA || '—'}</div>
                          {(ticket.SLA_Due_Date || ticket.Due_Date) && (
                            <div className="text-[11px] text-slate-500">
                              Due:{' '}
                              {ticket.SLA_Due_Date
                                ? formatDateCell(ticket.SLA_Due_Date).date
                                : ticket.Due_Date}
                            </div>
                          )}
                        </td>
                        <td className="px-2.5 py-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          <div>{createdParts.date}</div>
                          {createdParts.time && (
                            <div className="text-[11px] text-slate-500">
                              {createdParts.time}
                            </div>
                          )}
                        </td>
                        <td className="px-2.5 py-3 text-center relative whitespace-nowrap min-w-[108px]">
                          <div
                            className="inline-flex items-center justify-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => openViewPanel(ticket)}
                              title="View Ticket"
                              className="p-1.5 rounded-md text-slate-900 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                            >
                              <Eye className="h-4 w-4 stroke-[2.2] shrink-0" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditPanel(ticket)}
                              title="Edit Ticket"
                              className="p-1.5 rounded-md text-slate-900 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                            >
                              <SquarePen className="h-4 w-4 stroke-[2.2] shrink-0" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                if (openMenuId === ticket.id) {
                                  setOpenMenuId(null);
                                  setMenuPos(null);
                                } else {
                                  const menuHeight = 250;
                                  const openUp = rect.bottom + menuHeight > window.innerHeight;
                                  setOpenMenuId(ticket.id);
                                  setMenuPos({
                                    top: openUp ? rect.top - menuHeight - 4 : rect.bottom + 4,
                                    left: Math.max(8, rect.right - 176),
                                  });
                                }
                              }}
                              title="More Actions"
                              className="p-1.5 rounded-md text-slate-900 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                            >
                              <MoreVertical className="h-4 w-4 stroke-[2.2] shrink-0" />
                            </button>
                          </div>

                          {openMenuId === ticket.id && menuPos && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              style={{ top: menuPos.top, left: menuPos.left }}
                              className="fixed w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl py-1.5 z-50 flex flex-col text-left text-xs"
                            >
                              <button
                                type="button"
                                onClick={() => handleQuickStatusChange(ticket, 'In Progress')}
                                className="block w-full text-left px-3 py-1.5 hover:bg-purple-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                Mark In Progress
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickStatusChange(ticket, 'Pending')}
                                className="block w-full text-left px-3 py-1.5 hover:bg-purple-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                Mark Pending
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickStatusChange(ticket, 'Testing')}
                                className="block w-full text-left px-3 py-1.5 hover:bg-amber-50 dark:hover:bg-slate-800 text-amber-700 cursor-pointer"
                              >
                                Move to Testing
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickStatusChange(ticket, 'Fixed')}
                                className="block w-full text-left px-3 py-1.5 hover:bg-emerald-50 dark:hover:bg-slate-800 text-emerald-700 cursor-pointer"
                              >
                                Mark Fixed
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickStatusChange(ticket, 'Closed')}
                                className="block w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                Mark Closed
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickStatusChange(ticket, 'Reopen')}
                                className="block w-full text-left px-3 py-1.5 hover:bg-orange-50 dark:hover:bg-slate-800 text-orange-700 cursor-pointer"
                              >
                                Reopen Ticket
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setMenuPos(null);
                                  setHistoryModalTicket(ticket);
                                }}
                                className="w-full text-left px-3 py-1.5 hover:bg-purple-50 dark:hover:bg-slate-800 text-[#6222cc] flex items-center gap-1.5 cursor-pointer"
                              >
                                <History className="h-3.5 w-3.5" />
                                <span>Assignment History</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setMenuPos(null);
                                  setDeleteTarget(ticket);
                                }}
                                className="w-full text-left px-3 py-1.5 hover:bg-rose-50 text-rose-600 border-t border-slate-100 dark:border-slate-800 mt-1 pt-1.5 flex items-center gap-1.5 cursor-pointer"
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
                disabled={safePage <= 1 || isTableLoading}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {buildPageNumbers(safePage, totalPages).map((item, idx) =>
                item === 'ellipsis' ? (
                  <span key={`e-${idx}`} className="px-1.5 text-slate-400">
                    ...
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    disabled={isTableLoading}
                    onClick={() => setCurrentPage(item)}
                    className={cn(
                      'w-8 h-8 rounded-md text-xs font-semibold flex items-center justify-center cursor-pointer transition-colors',
                      safePage === item
                        ? 'bg-[#6222cc] text-white shadow-xs'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    )}
                  >
                    {item}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={safePage >= totalPages || isTableLoading}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Side Panel (View / Create / Edit) */}
        {panelMode !== 'closed' && (
          <div className="lg:col-span-4">
            <CustomerSupportSidePanel
              mode={panelMode}
              entityLabel={entityLabel}
              showTypeSelector={showTypeSelector}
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
              onOpenHistory={(t) => setHistoryModalTicket(t)}
              getPriorityBadgeClass={getPriorityBadgeClass}
              getStatusBadgeClass={getStatusBadgeClass}
            />
          </div>
        )}
      </div>

      {/* Delete Confirmation */}
      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
        title="Delete Ticket"
        description={`Are you sure you want to delete ticket "${deleteTarget?.TicketManagement_Id || `#${deleteTarget?.id}`}"${deleteTarget?.Subject ? ` (${deleteTarget.Subject})` : ''}?`}
      />

      <TicketAssignmentHistoryModal
        ticket={historyModalTicket}
        open={Boolean(historyModalTicket)}
        onClose={() => setHistoryModalTicket(null)}
      />
    </div>
  );
}

function backupIdOrNull(id: number | null): number | null {
  return id && Number.isFinite(id) && id > 0 ? id : null;
}

function buildPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  if (current > 3) pages.push('ellipsis');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }
  if (current < total - 2) pages.push('ellipsis');
  pages.push(total);
  return pages;
}
