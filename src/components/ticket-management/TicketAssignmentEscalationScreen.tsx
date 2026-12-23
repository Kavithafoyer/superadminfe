'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  Network,
  Users,
  Clock,
  Search,
  RotateCcw,
  Eye,
  UserCheck,
  UserCog,
  ArrowUpRight,
  History,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  CustomerSupportSidePanel,
  CustomerTicketFormState,
  TICKET_PRIORITY_OPTIONS,
  TICKET_STATUS_OPTIONS,
} from './CustomerSupportSidePanel';
import {
  createEmptyTicketFormState,
  formatTicketDateCell,
  getTicketPriorityBadgeClass,
  getTicketStatusBadgeClass,
  isTicketTerminalStatus,
  resolveTicketEntityDisplayName,
  useTicketIdentity,
  useTicketPermissions,
} from './ticketUiHelpers';
import {
  TicketManagementRecord,
  extractTicketApiError,
  resolveFkId,
  resolveOrganizationDisplayName,
  resolveUserDisplayName,
  useFilterTicketManagementAssignedToQuery,
  useFilterTicketManagementCreatedByQuery,
  useGetTicketCustomerAccountsQuery,
  useGetTicketManagementByIdQuery,
  useGetTicketManagementCreatedByListQuery,
  useGetTicketManagementDashboardQuery,
  useGetTicketModulesDropdownQuery,
  useGetTicketOrganizationsQuery,
  useGetTicketPartnersQuery,
  useGetTicketSupportUsersQuery,
  useSearchTicketManagementAssignedToQuery,
  useSearchTicketManagementCreatedByQuery,
} from '@/service/api/ticketManagementApi';
import {
  useGetSupportTeamsWithoutPaginationQuery,
} from '@/service/api/ticketAssignmentApi';
import { AssignmentWorkflowsPanel } from './AssignmentWorkflowsPanel';
import { AssignmentRulesPanel } from './AssignmentRulesPanel';
import { EscalationRulesPanel } from './EscalationRulesPanel';
import { TicketAssignModal } from './TicketAssignModal';
import { TicketAllocateModal } from './TicketAllocateModal';
import { TicketEscalateModal } from './TicketEscalateModal';
import { TicketAssignmentHistoryModal } from './TicketAssignmentHistoryModal';

type AssignmentTab =
  | 'Ticket Assignment'
  | 'Assignment Rules'
  | 'Escalation Rules'
  | 'Assignment Workflows';
type TicketScope =
  | 'all'
  | 'unassigned'
  | 'awaiting_allocation'
  | 'assigned'
  | 'allocated'
  | 'escalated';

const PAGE_SIZE = 10;
const TICKET_TYPE_FILTERS = ['Customer', 'Partner', 'Internal'] as const;
const LEVEL_FILTERS = ['L1', 'L2', 'L3', 'L4'] as const;

export function TicketAssignmentEscalationScreen() {
  const router = useRouter();
  const { identityReady, currentUserId } = useTicketIdentity();
  const permissions = useTicketPermissions();

  const [activeTab, setActiveTab] = useState<AssignmentTab>('Ticket Assignment');
  const [ticketScope, setTicketScope] = useState<TicketScope>('all');
  const [currentPage, setCurrentPage] = useState(1);

  // Search & Structured Filters (only backend-supported TicketManagementCommonFilter params)
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [productIdInput, setProductIdInput] = useState('All');
  const [typeInput, setTypeInput] = useState('All');
  const [categoryInput, setCategoryInput] = useState('');
  const [priorityInput, setPriorityInput] = useState('All');
  const [assigneeIdInput, setAssigneeIdInput] = useState('All');
  const [statusInput, setStatusInput] = useState('All');
  const [teamInput, setTeamInput] = useState('All');
  const [levelInput, setLevelInput] = useState('All');
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const [appliedFilters, setAppliedFilters] = useState({
    productId: 'All',
    typeName: 'All',
    category: '',
    priority: 'All',
    assigneeId: 'All',
    status: 'All',
    team: 'All',
    level: 'All',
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

  // Modals & View Panel
  const [viewingTicketSummary, setViewingTicketSummary] =
    useState<TicketManagementRecord | null>(null);
  const [assignModalTicket, setAssignModalTicket] =
    useState<TicketManagementRecord | null>(null);
  const [allocateModalTicket, setAllocateModalTicket] =
    useState<TicketManagementRecord | null>(null);
  const [escalateModalTicket, setEscalateModalTicket] =
    useState<TicketManagementRecord | null>(null);
  const [historyModalTicket, setHistoryModalTicket] =
    useState<TicketManagementRecord | null>(null);

  // Dummy form state for read-only CustomerSupportSidePanel view mode
  const [viewFormState, setViewFormState] = useState<CustomerTicketFormState>(() =>
    createEmptyTicketFormState(null, 'Customer')
  );

  // Master Lookups
  const { data: usersList = [] } = useGetTicketSupportUsersQuery();
  const { data: customerAccounts = [] } = useGetTicketCustomerAccountsQuery();
  const { data: modulesDropdown = [] } = useGetTicketModulesDropdownQuery();
  const { data: organizationsList = [] } = useGetTicketOrganizationsQuery();
  const { data: partnersList = [] } = useGetTicketPartnersQuery();
  const { data: supportTeams = [] } = useGetSupportTeamsWithoutPaginationQuery();

  const teamLeadMap = useMemo(() => {
    const map = new Map<string, string>();
    const userNameById = new Map(usersList.map((u) => [u.id, u.name]));
    supportTeams.forEach((team) => {
      const leadId = resolveFkId(team.Team_Lead);
      if (team.Team_Name && leadId) {
        map.set(team.Team_Name.toLowerCase(), userNameById.get(leadId) || `User #${leadId}`);
      }
    });
    return map;
  }, [supportTeams, usersList]);

  const eligibleSupportGroups = useMemo(() => {
    return supportTeams.filter((t) => {
      if (t.Is_Deleted || !t.is_active) return false;
      if (productIdInput !== 'All') {
        const pid = resolveFkId(t.Product_Id);
        if (pid && String(pid) !== productIdInput) return false;
      }
      return true;
    });
  }, [supportTeams, productIdInput]);

  // Query mode routing
  const isAssignedScope = ticketScope === 'assigned';
  const scopeTabParam =
    ticketScope === 'assigned'
      ? 'my_assignments'
      : ticketScope;

  const effectiveTypeFilter =
    appliedFilters.typeName !== 'All' ? appliedFilters.typeName : undefined;

  const hasStructuredFilters = Boolean(
    appliedFilters.productId !== 'All' ||
      appliedFilters.category.trim() ||
      appliedFilters.priority !== 'All' ||
      appliedFilters.assigneeId !== 'All' ||
      appliedFilters.status !== 'All' ||
      appliedFilters.team !== 'All' ||
      appliedFilters.level !== 'All'
  );
  const hasSearch = Boolean(debouncedSearch.trim());

  const queryMode:
    | 'filter_created'
    | 'filter_assigned'
    | 'search_created'
    | 'search_assigned'
    | 'list_created' = useMemo(() => {
    if (hasStructuredFilters) {
      return isAssignedScope ? 'filter_assigned' : 'filter_created';
    }
    if (hasSearch) {
      return isAssignedScope ? 'search_assigned' : 'search_created';
    }
    return 'list_created';
  }, [hasStructuredFilters, hasSearch, isAssignedScope]);

  const createdListQuery = useGetTicketManagementCreatedByListQuery(
    identityReady && queryMode === 'list_created'
      ? {
          tab: scopeTabParam,
          ...(effectiveTypeFilter ? { Type_Name: effectiveTypeFilter } : {}),
          ...(isAssignedScope && currentUserId ? { Assigned_To: currentUserId } : {}),
          page: currentPage,
          page_size: PAGE_SIZE,
        }
      : skipToken
  );

  const dashboardQuery = useGetTicketManagementDashboardQuery(
    identityReady
      ? {
          ...(effectiveTypeFilter ? { Type_Name: effectiveTypeFilter } : {}),
        }
      : skipToken
  );

  const assignedSearchQuery = useSearchTicketManagementAssignedToQuery(
    identityReady && queryMode === 'search_assigned'
      ? {
          tab: 'my_assignments',
          ...(effectiveTypeFilter ? { Type_Name: effectiveTypeFilter } : {}),
          ...(currentUserId ? { Assigned_To: currentUserId } : {}),
          search: debouncedSearch,
          page: currentPage,
          page_size: PAGE_SIZE,
        }
      : skipToken
  );

  const createdSearchQuery = useSearchTicketManagementCreatedByQuery(
    identityReady && queryMode === 'search_created'
      ? {
          tab: scopeTabParam,
          ...(effectiveTypeFilter ? { Type_Name: effectiveTypeFilter } : {}),
          search: debouncedSearch,
          page: currentPage,
          page_size: PAGE_SIZE,
        }
      : skipToken
  );

  const structuredFilterFields = {
    ...(appliedFilters.productId !== 'All'
      ? { Product_Id: Number(appliedFilters.productId) }
      : {}),
    ...(effectiveTypeFilter ? { Type_Name: effectiveTypeFilter } : {}),
    ...(appliedFilters.category.trim()
      ? { Category: appliedFilters.category.trim() }
      : {}),
    ...(appliedFilters.priority !== 'All' ? { Priority: appliedFilters.priority } : {}),
    ...(appliedFilters.assigneeId !== 'All'
      ? { Assigned_To: Number(appliedFilters.assigneeId) }
      : {}),
    ...(appliedFilters.status !== 'All' ? { Ticket_Status: appliedFilters.status } : {}),
    ...(appliedFilters.team !== 'All'
      ? { SupportTeam_Id: Number(appliedFilters.team) }
      : {}),
    ...(appliedFilters.level !== 'All' ? { Ticket_Level: appliedFilters.level } : {}),
  };

  const assignedFilterQuery = useFilterTicketManagementAssignedToQuery(
    identityReady && queryMode === 'filter_assigned'
      ? {
          tab: 'my_assignments',
          ...(currentUserId ? { Assigned_To: currentUserId } : {}),
          ...structuredFilterFields,
          page: currentPage,
        }
      : skipToken
  );

  const createdFilterQuery = useFilterTicketManagementCreatedByQuery(
    identityReady && queryMode === 'filter_created'
      ? {
          tab: scopeTabParam,
          ...structuredFilterFields,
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
    ? extractTicketApiError(activeQuery.error, 'Failed to load tickets')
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

  const singleTicketQuery = useGetTicketManagementByIdQuery(
    viewingTicketSummary ? viewingTicketSummary.id : skipToken
  );

  const detailErrorMessage = singleTicketQuery.isError
    ? extractTicketApiError(singleTicketQuery.error, 'Failed to load ticket details')
    : null;

  const viewingRecord: TicketManagementRecord | null = useMemo(() => {
    if (!viewingTicketSummary) return null;
    if (singleTicketQuery.data && singleTicketQuery.data.id === viewingTicketSummary.id) {
      return singleTicketQuery.data;
    }
    return viewingTicketSummary;
  }, [viewingTicketSummary, singleTicketQuery.data]);

  const categorySuggestions = useMemo(() => {
    const set = new Set<string>();
    tickets.forEach((t) => {
      if (t.Category && t.Category.trim()) set.add(t.Category.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [tickets]);

  const handleTicketTypeChange = (nextType: string) => {
    setTypeInput(nextType);
    setAppliedFilters((prev) => ({ ...prev, typeName: nextType }));
    setCurrentPage(1);
  };

  const handleApplyFilters = () => {
    setDebouncedSearch(searchInput.trim());
    setAppliedFilters({
      productId: productIdInput,
      typeName: typeInput,
      category: categoryInput.trim(),
      priority: priorityInput,
      assigneeId: assigneeIdInput,
      status: statusInput,
      team: teamInput,
      level: levelInput,
    });
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setProductIdInput('All');
    setTypeInput('All');
    setCategoryInput('');
    setPriorityInput('All');
    setAssigneeIdInput('All');
    setStatusInput('All');
    setTeamInput('All');
    setLevelInput('All');
    setAppliedFilters({
      productId: 'All',
      typeName: 'All',
      category: '',
      priority: 'All',
      assigneeId: 'All',
      status: 'All',
      team: 'All',
      level: 'All',
    });
    setCurrentPage(1);
  };

  const handleMutationSuccess = () => {
    activeQuery.refetch();
    dashboardQuery.refetch();
    if (viewingTicketSummary) {
      singleTicketQuery.refetch();
    }
  };

  const resolveProductDisplay = (ticket: TicketManagementRecord) => {
    if (ticket.Product_Name) return ticket.Product_Name;
    if (ticket.Product_Id && typeof ticket.Product_Id === 'object') {
      return (ticket.Product_Id as any).Product_Name || (ticket.Product_Id as any).name || '—';
    }
    const pid = resolveFkId(ticket.Product_Id);
    if (!pid) return '—';
    return modulesDropdown.find((m) => Number(m.id) === pid)?.name || `Product #${pid}`;
  };

  const resolveTeamLeadDisplay = (ticket: TicketManagementRecord) => {
    const tlId = resolveFkId(ticket.Team_Lead);
    if (tlId) {
      return usersList.find((u) => u.id === tlId)?.name || `User #${tlId}`;
    }
    if (ticket.Team) {
      const found = teamLeadMap.get(ticket.Team.toLowerCase());
      if (found) return found;
    }
    return '—';
  };

  const startIndex = totalCount === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, totalCount);

  return (
    <div
      className="flex flex-col gap-5 w-full pb-8"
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
              Assign tickets using rule recommendations, allocate to team members, escalate manually, and audit history.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push('/ticket-management/settings/team-configuration')}
            className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium text-xs sm:text-sm px-3 h-9 rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4 text-[#6222cc]" />
            <span>Support Group Configuration</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              activeQuery.refetch();
              dashboardQuery.refetch();
            }}
            disabled={isTableLoading}
            className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium text-xs sm:text-sm px-3 h-9 rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={cn('h-4 w-4 text-slate-500', isTableLoading && 'animate-spin')} />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Compact Dashboard Cards (Backend-driven across all authorized records) */}
      {activeTab === 'Ticket Assignment' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 px-4 py-3 flex items-center justify-between shadow-2xs">
            <div>
              <div className="text-[11px] font-semibold text-slate-500">Total Tickets</div>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {dashboardQuery.data?.Total_Tickets ?? 0}
              </div>
            </div>
            <div className="w-9 h-9 rounded-lg bg-purple-100 dark:bg-purple-950/60 text-[#6222cc] flex items-center justify-center">
              <Network className="h-4 w-4" />
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 px-4 py-3 flex items-center justify-between shadow-2xs">
            <div>
              <div className="text-[11px] font-semibold text-slate-500">Unassigned Tickets</div>
              <div className="text-xl font-bold text-amber-600 mt-0.5">
                {dashboardQuery.data?.Unassigned ?? 0}
              </div>
            </div>
            <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
              <UserCheck className="h-4 w-4" />
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 px-4 py-3 flex items-center justify-between shadow-2xs">
            <div>
              <div className="text-[11px] font-semibold text-slate-500">Awaiting Allocation</div>
              <div className="text-xl font-bold text-sky-600 mt-0.5">
                {dashboardQuery.data?.Awaiting_Allocation ?? 0}
              </div>
            </div>
            <div className="w-9 h-9 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-600 flex items-center justify-center">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 px-4 py-3 flex items-center justify-between shadow-2xs">
            <div>
              <div className="text-[11px] font-semibold text-slate-500">Escalated Tickets</div>
              <div className="text-xl font-bold text-rose-600 mt-0.5">
                {dashboardQuery.data?.Escalated ?? 0}
              </div>
            </div>
            <div className="w-9 h-9 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>
        </div>
      )}

      {/* 2. Existing Tabs + Scope Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-0">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {
                key: 'Ticket Assignment',
                icon: <Users className="h-4 w-4 text-[#6222cc]" />,
              },
              {
                key: 'Assignment Rules',
                icon: <ShieldCheck className="h-4 w-4 text-slate-600 dark:text-slate-400" />,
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
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <div className="inline-flex flex-wrap items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-0.5 text-xs">
              {(
                [
                  { key: 'all', label: 'All Tickets' },
                  { key: 'unassigned', label: 'Unassigned' },
                  { key: 'awaiting_allocation', label: 'Awaiting Allocation' },
                  { key: 'assigned', label: 'Assigned to Me' },
                  { key: 'allocated', label: 'Allocated' },
                  { key: 'escalated', label: 'Escalated' },
                ] as const
              ).map((sc) => (
                <button
                  key={sc.key}
                  type="button"
                  onClick={() => {
                    setTicketScope(sc.key);
                    setCurrentPage(1);
                  }}
                  className={cn(
                    'px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer whitespace-nowrap',
                    ticketScope === sc.key
                      ? 'bg-white dark:bg-slate-800 text-[#6222cc] shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  )}
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Tab 1: Ticket Assignment */}
      {activeTab === 'Ticket Assignment' && (
        <div
          className={cn(
            viewingTicketSummary
              ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'
              : 'w-full'
          )}
        >
            <div
              className={cn(
                'bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden',
                viewingTicketSummary && 'lg:col-span-8'
              )}
            >
              {/* Search & Structured Filter Row */}
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleApplyFilters();
                      }}
                      placeholder="Search Ticket ID, Subject, Customer or Partner..."
                      className="pl-9 h-9 text-xs"
                    />
                  </div>

                  <select
                    value={productIdInput}
                    onChange={(e) => {
                      setProductIdInput(e.target.value);
                      setTeamInput('All');
                      setAssigneeIdInput('All');
                    }}
                    aria-label="Filter by Product"
                    className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium cursor-pointer max-w-[170px]"
                  >
                    <option value="All">Product: All</option>
                    {modulesDropdown.map((mod) => (
                      <option key={mod.id} value={String(mod.id)}>
                        Product: {mod.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={typeInput}
                    onChange={(e) => handleTicketTypeChange(e.target.value)}
                    aria-label="Filter by Ticket Type"
                    className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium cursor-pointer"
                  >
                    <option value="All">Ticket Type: All</option>
                    {TICKET_TYPE_FILTERS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>

                  <select
                    value={priorityInput}
                    onChange={(e) => setPriorityInput(e.target.value)}
                    aria-label="Filter by Priority"
                    className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium cursor-pointer"
                  >
                    <option value="All">Priority: All</option>
                    {TICKET_PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        Priority: {p}
                      </option>
                    ))}
                  </select>

                  <select
                    value={teamInput}
                    onChange={(e) => setTeamInput(e.target.value)}
                    aria-label="Filter by Support Group"
                    className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium cursor-pointer max-w-[190px]"
                  >
                    <option value="All">Support Group: All</option>
                    {eligibleSupportGroups.map((g) => (
                      <option key={g.id} value={String(g.id)}>
                        {g.AccessGroup_Details?.Group_Name || g.Team_Name} ({g.Ticket_Level})
                      </option>
                    ))}
                  </select>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowMoreFilters((v) => !v)}
                    className="h-9 px-3 text-xs font-medium rounded-lg cursor-pointer"
                  >
                    {showMoreFilters ? 'Less Filters' : 'More Filters'}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleApplyFilters}
                    className="h-9 px-3.5 text-xs font-semibold border-[#6222cc]/40 text-[#6222cc] bg-purple-50/40 hover:bg-purple-50 rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <Search className="h-3.5 w-3.5" />
                    Apply Filters
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleResetFilters}
                    className="h-9 px-3.5 text-xs font-medium rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                    Reset
                  </Button>
                </div>

                {showMoreFilters && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Input
                      value={categoryInput}
                      onChange={(e) => setCategoryInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleApplyFilters();
                      }}
                      list="assignment-ticket-categories"
                      placeholder="Category"
                      aria-label="Filter by Category"
                      className="w-40 h-9 text-xs"
                    />
                    <datalist id="assignment-ticket-categories">
                      {categorySuggestions.map((cat) => (
                        <option key={cat} value={cat} />
                      ))}
                    </datalist>

                    <select
                      value={assigneeIdInput}
                      onChange={(e) => setAssigneeIdInput(e.target.value)}
                      aria-label="Filter by Assigned To"
                      className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium cursor-pointer max-w-[180px]"
                    >
                      <option value="All">Assigned To: All</option>
                      {usersList.map((u) => (
                        <option key={u.id} value={String(u.id)}>
                          {u.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={statusInput}
                      onChange={(e) => setStatusInput(e.target.value)}
                      aria-label="Filter by Ticket Status"
                      className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium cursor-pointer"
                    >
                      <option value="All">Ticket Status: All</option>
                      {TICKET_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                      <option value="Escalated">Escalated</option>
                      <option value="Closed">Closed</option>
                    </select>

                    <select
                      value={levelInput}
                      onChange={(e) => setLevelInput(e.target.value)}
                      aria-label="Filter by Escalation Level"
                      className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium cursor-pointer"
                    >
                      <option value="All">Escalation Level: All</option>
                      {LEVEL_FILTERS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {tableErrorMessage && (
                <div className="px-4 py-2.5 bg-rose-50 dark:bg-rose-950/30 border-b border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-2">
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

              {/* Ticket Assignment Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
                    <tr>
                      <th className="px-2.5 py-3 w-10">S.No</th>
                      <th className="px-2.5 py-3 whitespace-nowrap">Ticket ID</th>
                      <th className="px-2.5 py-3 whitespace-nowrap">Ticket Type</th>
                      <th className="px-2.5 py-3 min-w-[160px]">Subject</th>
                      <th className="px-2.5 py-3 whitespace-nowrap">Product</th>
                      <th className="px-2.5 py-3 whitespace-nowrap">Customer / Partner</th>
                      <th className="px-2.5 py-3 whitespace-nowrap">Category</th>
                      <th className="px-2.5 py-3 whitespace-nowrap">Priority</th>
                      <th className="px-2.5 py-3 whitespace-nowrap">Support Group</th>
                      <th className="px-2.5 py-3 whitespace-nowrap">Team Lead</th>
                      <th className="px-2.5 py-3 whitespace-nowrap">Current Assignee</th>
                      <th className="px-2.5 py-3 whitespace-nowrap">Status</th>
                      <th className="px-2.5 py-3 whitespace-nowrap">SLA Due</th>
                      <th className="px-2.5 py-3 whitespace-nowrap">Escalation Level</th>
                      <th className="px-2.5 py-3 text-center whitespace-nowrap min-w-[155px] sticky right-0 bg-white dark:bg-slate-900 shadow-[-6px_0_10px_-6px_rgba(15,23,42,0.15)]">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {isTableLoading && tickets.length === 0 ? (
                      <tr>
                        <td colSpan={15} className="p-10 text-center text-slate-500">
                          <div className="inline-flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                            <span>Loading tickets...</span>
                          </div>
                        </td>
                      </tr>
                    ) : tickets.length === 0 ? (
                      <tr>
                        <td colSpan={15} className="p-10 text-center text-slate-400">
                          No tickets found matching your criteria.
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
                        const slaParts = formatTicketDateCell(ticket.SLA_Due_Date);

                        const isTerminal = isTicketTerminalStatus(ticket.Ticket_Status);
                        const isAssignedToWorkflow = Boolean(
                          resolveFkId(ticket.Current_WorkflowStep) ||
                            resolveFkId(ticket.Assigned_To)
                        );
                        const canInitialAssign =
                          !isTerminal && !isAssignedToWorkflow && permissions.canAssignTicket;
                        const canAllocateOrReassign =
                          !isTerminal &&
                          Boolean(resolveFkId(ticket.Current_WorkflowStep)) &&
                          permissions.canAllocateThisTicket(ticket, currentUserId);
                        const canEscalate =
                          !isTerminal &&
                          Boolean(resolveFkId(ticket.Current_WorkflowStep)) &&
                          permissions.canEscalateTicket(ticket, currentUserId);

                        const teamLeadId = resolveFkId(ticket.Team_Lead);
                        const assignedId = resolveFkId(ticket.Assigned_To);
                        const isAllocatedToMember = Boolean(
                          assignedId && teamLeadId && assignedId !== teamLeadId
                        );

                        return (
                          <tr
                            key={ticket.id}
                            className={cn(
                              'hover:bg-purple-50/25 dark:hover:bg-purple-950/20 transition-colors',
                              viewingTicketSummary?.id === ticket.id &&
                                'bg-purple-50/60 dark:bg-purple-950/40'
                            )}
                          >
                            <td className="px-2.5 py-3 font-semibold">{rowNo}</td>
                            <td className="px-2.5 py-3 font-bold text-[#6222cc] whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setViewingTicketSummary(ticket)}
                                className="hover:underline cursor-pointer"
                              >
                                {ticketCode}
                              </button>
                            </td>
                            <td className="px-2.5 py-3 whitespace-nowrap">
                              <span
                                className={cn(
                                  'px-2 py-0.5 rounded-full text-[11px] font-semibold',
                                  ticket.Type_Name === 'Partner'
                                    ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                                    : ticket.Type_Name === 'Internal'
                                      ? 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                                      : 'bg-purple-100 text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-300'
                                )}
                              >
                                {ticket.Type_Name || '—'}
                              </span>
                            </td>
                            <td className="px-2.5 py-3 font-semibold text-slate-900 dark:text-slate-100 max-w-[200px]">
                              <div
                                className="truncate"
                                title={ticket.Subject || ticket.Ticket_Description}
                              >
                                {ticket.Subject || ticket.Ticket_Description || '—'}
                              </div>
                            </td>
                            <td className="px-2.5 py-3 whitespace-nowrap">
                              {resolveProductDisplay(ticket)}
                            </td>
                            <td className="px-2.5 py-3 font-medium whitespace-nowrap">
                              {entityName}
                            </td>
                            <td className="px-2.5 py-3 whitespace-nowrap">
                              {ticket.Category || '—'}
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
                              {ticket.Team || (
                                <span className="text-slate-400 italic">Not Assigned</span>
                              )}
                            </td>
                            <td className="px-2.5 py-3 whitespace-nowrap">
                              {resolveFkId(ticket.Current_WorkflowStep)
                                ? resolveTeamLeadDisplay(ticket)
                                : '—'}
                            </td>
                            <td className="px-2.5 py-3 font-medium whitespace-nowrap">
                              {resolveFkId(ticket.Assigned_To) ? (
                                assigneeName
                              ) : (
                                <span className="text-slate-400 italic">Unassigned</span>
                              )}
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
                            <td className="px-2.5 py-3 whitespace-nowrap">
                              {ticket.SLA_Due_Date ? (
                                <div className="leading-tight">
                                  <div className="font-medium">{slaParts.date}</div>
                                  {slaParts.time && (
                                    <div className="text-[11px] text-slate-500">
                                      {slaParts.time}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-slate-400 italic">Not Configured</span>
                              )}
                            </td>
                            <td className="px-2.5 py-3 whitespace-nowrap">
                              {ticket.Ticket_Level ? (
                                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-bold text-[11px]">
                                  {ticket.Ticket_Level}
                                </span>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="px-2.5 py-3 text-center relative whitespace-nowrap sticky right-0 bg-white dark:bg-slate-900 shadow-[-6px_0_10px_-6px_rgba(15,23,42,0.12)]">
                              <div
                                className="inline-flex items-center justify-center gap-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {canInitialAssign && (
                                  <button
                                    type="button"
                                    onClick={() => setAssignModalTicket(ticket)}
                                    title="Assign Ticket"
                                    className="px-2 py-1 rounded-md bg-[#6222cc] hover:bg-[#5219b0] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                                  >
                                    <UserCheck className="h-3.5 w-3.5" />
                                    <span>Assign</span>
                                  </button>
                                )}
                                {!canInitialAssign && canAllocateOrReassign && (
                                  <button
                                    type="button"
                                    onClick={() => setAllocateModalTicket(ticket)}
                                    title={isAllocatedToMember ? 'Reassign Ticket' : 'Allocate Ticket'}
                                    className="px-2 py-1 rounded-md bg-purple-100 hover:bg-purple-200 text-[#6222cc] text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                                  >
                                    <UserCog className="h-3.5 w-3.5" />
                                    <span>{isAllocatedToMember ? 'Reassign' : 'Allocate'}</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setViewingTicketSummary(ticket)}
                                  title="View Ticket Details"
                                  className="p-1.5 rounded-md text-slate-800 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 cursor-pointer"
                                >
                                  <Eye className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setHistoryModalTicket(ticket)}
                                  title="View Assignment History"
                                  className="p-1.5 rounded-md text-slate-800 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 cursor-pointer"
                                >
                                  <History className="h-4 w-4" />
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
                                    const menuW = 205;
                                    const left = Math.min(
                                      Math.max(8, rect.right - menuW),
                                      window.innerWidth - menuW - 8
                                    );
                                    const top = Math.min(
                                      rect.bottom + 6,
                                      window.innerHeight - 190
                                    );
                                    setMenuPos({ top, left });
                                    setOpenMenuId(ticket.id);
                                  }}
                                  title="Assignment & Escalation Actions"
                                  className="p-1.5 rounded-md text-[#6222cc] hover:bg-purple-50 cursor-pointer"
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </button>
                              </div>

                              {openMenuId === ticket.id && menuPos && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  style={{ top: menuPos.top, left: menuPos.left }}
                                  className="fixed w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1.5 z-50 flex flex-col text-left text-xs"
                                >
                                  {canInitialAssign && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setAssignModalTicket(ticket);
                                      }}
                                      className="w-full px-3 py-1.5 hover:bg-purple-50 dark:hover:bg-purple-950/30 text-slate-800 dark:text-slate-200 flex items-center gap-2 cursor-pointer font-medium"
                                    >
                                      <UserCheck className="h-3.5 w-3.5 text-[#6222cc]" />
                                      Assign Ticket
                                    </button>
                                  )}
                                  {canAllocateOrReassign && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setAllocateModalTicket(ticket);
                                      }}
                                      className="w-full px-3 py-1.5 hover:bg-purple-50 dark:hover:bg-purple-950/30 text-slate-800 dark:text-slate-200 flex items-center gap-2 cursor-pointer font-medium"
                                    >
                                      <UserCog className="h-3.5 w-3.5 text-[#6222cc]" />
                                      {isAllocatedToMember ? 'Reassign Ticket' : 'Allocate Ticket'}
                                    </button>
                                  )}
                                  {canEscalate && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setEscalateModalTicket(ticket);
                                      }}
                                      className="w-full px-3 py-1.5 hover:bg-amber-50 dark:hover:bg-amber-950/30 text-amber-800 dark:text-amber-300 flex items-center gap-2 cursor-pointer font-medium"
                                    >
                                      <ArrowUpRight className="h-3.5 w-3.5" />
                                      Escalate Ticket
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setHistoryModalTicket(ticket);
                                    }}
                                    className="w-full px-3 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-2 cursor-pointer"
                                  >
                                    <History className="h-3.5 w-3.5 text-slate-500" />
                                    View Assignment History
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setViewingTicketSummary(ticket);
                                    }}
                                    className="w-full px-3 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-2 cursor-pointer"
                                  >
                                    <Eye className="h-3.5 w-3.5 text-slate-500" />
                                    View Ticket Details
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
                    className="w-8 h-8 rounded-md border flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 font-semibold">
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages || isTableLoading}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="w-8 h-8 rounded-md border flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Read-only Ticket Details Side Panel */}
            {viewingTicketSummary && (
              <div className="lg:col-span-4 space-y-3">
                <CustomerSupportSidePanel
                  mode="view"
                  entityLabel="Customer / Partner"
                  showTypeSelector
                  formState={viewFormState}
                  setFormState={setViewFormState}
                  editingTicket={null}
                  viewingTicket={viewingRecord}
                  isLoadingDetail={
                    singleTicketQuery.isLoading || singleTicketQuery.isFetching
                  }
                  detailError={detailErrorMessage}
                  isSaving={false}
                  users={usersList}
                  accounts={customerAccounts}
                  partners={partnersList}
                  organizations={organizationsList}
                  modules={modulesDropdown}
                  onSave={(e) => e.preventDefault()}
                  onClose={() => setViewingTicketSummary(null)}
                  onSwitchToEdit={() => {
                    toast.info(
                      'Use Assign, Allocate, or Escalate actions on the ticket row to update ownership.'
                    );
                  }}
                  onOpenHistory={(ticket) => setHistoryModalTicket(ticket)}
                  hideEditButton
                  getPriorityBadgeClass={getTicketPriorityBadgeClass}
                  getStatusBadgeClass={getTicketStatusBadgeClass}
                />
              </div>
            )}
        </div>
      )}

      {/* 4. Tab 2: Assignment Rules */}
      {activeTab === 'Assignment Rules' && <AssignmentRulesPanel />}

      {/* 5. Tab 3: Escalation Rules */}
      {activeTab === 'Escalation Rules' && <EscalationRulesPanel />}

      {/* 6. Tab 4: Assignment Workflows */}
      {activeTab === 'Assignment Workflows' && <AssignmentWorkflowsPanel />}

      {/* Action Modals */}
      <TicketAssignModal
        ticket={assignModalTicket}
        open={Boolean(assignModalTicket)}
        onClose={() => setAssignModalTicket(null)}
        onSuccess={handleMutationSuccess}
      />

      <TicketAllocateModal
        ticket={allocateModalTicket}
        open={Boolean(allocateModalTicket)}
        onClose={() => setAllocateModalTicket(null)}
        onSuccess={handleMutationSuccess}
      />

      <TicketEscalateModal
        ticket={escalateModalTicket}
        open={Boolean(escalateModalTicket)}
        onClose={() => setEscalateModalTicket(null)}
        onSuccess={handleMutationSuccess}
      />

      <TicketAssignmentHistoryModal
        ticket={historyModalTicket}
        open={Boolean(historyModalTicket)}
        onClose={() => setHistoryModalTicket(null)}
      />
    </div>
  );
}
