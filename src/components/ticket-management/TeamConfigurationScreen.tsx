'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  Users,
  Plus,
  Search,
  RotateCcw,
  Eye,
  SquarePen,
  Trash2,
  RefreshCw,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Check,
  X,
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
  SupportTeamLevel,
  SupportTeamRecord,
  useCreateSupportTeamMutation,
  useDeleteSupportTeamMutation,
  useFilterSupportTeamsQuery,
  useGetSupportTeamListWithPaginationQuery,
  useGetSupportTeamsWithoutPaginationQuery,
  useLazyGetSupportTeamByIdQuery,
  useSearchSupportTeamsQuery,
  useUpdateSupportTeamMutation,
} from '@/service/api/ticketAssignmentApi';
import { formatTicketDateCell, useTicketIdentity } from './ticketUiHelpers';

const PAGE_SIZE = 10;
const TEAM_LEVEL_OPTIONS: SupportTeamLevel[] = ['L1', 'L2', 'L3', 'L4'];

interface TeamFormState {
  Team_Name: string;
  Product_Id: string;
  Ticket_Level: SupportTeamLevel;
  Team_Lead: string;
  Team_Members: number[];
  Description: string;
  is_active: boolean;
}

function createEmptyTeamForm(): TeamFormState {
  return {
    Team_Name: '',
    Product_Id: '',
    Ticket_Level: 'L1',
    Team_Lead: '',
    Team_Members: [],
    Description: '',
    is_active: true,
  };
}

export function TeamConfigurationScreen() {
  const { currentUserId, currentOrgId } = useTicketIdentity();

  const [currentPage, setCurrentPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [productFilter, setProductFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('All');
  const [leadFilter, setLeadFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [appliedFilters, setAppliedFilters] = useState({
    productId: 'All',
    level: 'All',
    leadId: 'All',
    status: 'All',
  });

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Modal & View states
  const [formOpen, setFormOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<SupportTeamRecord | null>(null);
  const [formState, setFormState] = useState<TeamFormState>(() => createEmptyTeamForm());
  const [memberSearch, setMemberSearch] = useState('');
  const [viewingTeam, setViewingTeam] = useState<SupportTeamRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SupportTeamRecord | null>(null);

  // Master Lookups
  const {
    data: products = [],
    isLoading: loadingProducts,
    isError: productsError,
    refetch: refetchProducts,
  } = useGetTicketModulesDropdownQuery();
  const {
    data: allUsers = [],
    isLoading: loadingUsers,
    isError: usersError,
    refetch: refetchUsers,
  } = useGetTicketSupportUsersQuery();
  const { data: organizations = [] } = useGetTicketOrganizationsQuery();

  const effectiveOrgId = currentOrgId ?? organizations[0]?.id ?? null;

  // Eligible active employees belonging to the authorized organization
  const eligibleEmployees = useMemo(() => {
    return allUsers.filter((u) => {
      if (u.is_active === false) return false;
      if (effectiveOrgId && u.organizationId && u.organizationId !== effectiveOrgId) {
        return false;
      }
      return true;
    });
  }, [allUsers, effectiveOrgId]);

  const productMap = useMemo(() => {
    const map = new Map<number, string>();
    products.forEach((p) => {
      const idNum = Number(p.id);
      if (Number.isFinite(idNum)) map.set(idNum, p.name);
    });
    return map;
  }, [products]);

  const userMap = useMemo(() => {
    const map = new Map<number, { name: string; email?: string }>();
    allUsers.forEach((u) => {
      map.set(u.id, { name: u.name, email: u.email });
    });
    return map;
  }, [allUsers]);

  // Query strategy:
  // - If Product, Team Lead, or Active/Inactive filters are used (which backend SupportTeamFilter does not filter),
  //   query unpaginated authorized teams and filter+paginate cleanly.
  // - If only Ticket Level filter is set, use SupportTeamFilter.
  // - If search text is set without structured filters, use SupportTeamSearch.
  // - Otherwise use SupportTeamListwithPagination.
  const hasExtraFilters =
    appliedFilters.productId !== 'All' ||
    appliedFilters.leadId !== 'All' ||
    appliedFilters.status !== 'All';
  const hasLevelFilter = appliedFilters.level !== 'All';
  const hasSearch = Boolean(debouncedSearch);

  const queryMode: 'unpaginated' | 'filter' | 'search' | 'list' = hasExtraFilters
    ? 'unpaginated'
    : hasLevelFilter
      ? 'filter'
      : hasSearch
        ? 'search'
        : 'list';

  const listQuery = useGetSupportTeamListWithPaginationQuery(
    queryMode === 'list' ? { page: currentPage, page_size: PAGE_SIZE } : skipToken
  );

  const searchQuery = useSearchSupportTeamsQuery(
    queryMode === 'search'
      ? { search: debouncedSearch, page: currentPage, page_size: PAGE_SIZE }
      : skipToken
  );

  const filterQuery = useFilterSupportTeamsQuery(
    queryMode === 'filter'
      ? {
          Ticket_Level: appliedFilters.level,
          page: currentPage,
        }
      : skipToken
  );

  const allTeamsQuery = useGetSupportTeamsWithoutPaginationQuery(
    queryMode === 'unpaginated' ? undefined : skipToken
  );

  const [triggerGetById, { isFetching: loadingTeamDetail }] =
    useLazyGetSupportTeamByIdQuery();
  const [createTeam, { isLoading: isCreating }] = useCreateSupportTeamMutation();
  const [updateTeam, { isLoading: isUpdating }] = useUpdateSupportTeamMutation();
  const [deleteTeam, { isLoading: isDeleting }] = useDeleteSupportTeamMutation();
  const isSaving = isCreating || isUpdating;

  // Compute displayed rows & total count
  const { teams, totalCount, isLoading, errorObj, refetchActive } = useMemo(() => {
    if (queryMode === 'unpaginated') {
      const raw = allTeamsQuery.data || [];
      const filtered = raw.filter((team) => {
        if (effectiveOrgId) {
          const teamOrg = resolveFkId(team.Organization_Id);
          if (teamOrg && teamOrg !== effectiveOrgId) return false;
        }
        if (appliedFilters.productId !== 'All') {
          if (String(resolveFkId(team.Product_Id)) !== appliedFilters.productId) {
            return false;
          }
        }
        if (appliedFilters.level !== 'All') {
          if ((team.Ticket_Level || '').toUpperCase() !== appliedFilters.level) {
            return false;
          }
        }
        if (appliedFilters.leadId !== 'All') {
          if (String(resolveFkId(team.Team_Lead)) !== appliedFilters.leadId) {
            return false;
          }
        }
        if (appliedFilters.status !== 'All') {
          const wantActive = appliedFilters.status === 'active';
          if (Boolean(team.is_active) !== wantActive) return false;
        }
        if (debouncedSearch) {
          const q = debouncedSearch.toLowerCase();
          const prodName = productMap.get(resolveFkId(team.Product_Id) || 0) || '';
          const leadName = userMap.get(resolveFkId(team.Team_Lead) || 0)?.name || '';
          const haystack = `${team.Team_Name} ${team.Ticket_Level} ${team.Description || ''} ${prodName} ${leadName}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      });
      const start = (currentPage - 1) * PAGE_SIZE;
      return {
        teams: filtered.slice(start, start + PAGE_SIZE),
        totalCount: filtered.length,
        isLoading: allTeamsQuery.isLoading || allTeamsQuery.isFetching,
        errorObj: allTeamsQuery.error,
        refetchActive: allTeamsQuery.refetch,
      };
    }

    const activeQ =
      queryMode === 'filter'
        ? filterQuery
        : queryMode === 'search'
          ? searchQuery
          : listQuery;

    return {
      teams: activeQ.data?.results || [],
      totalCount: activeQ.data?.count ?? 0,
      isLoading: activeQ.isLoading || activeQ.isFetching,
      errorObj: activeQ.error,
      refetchActive: activeQ.refetch,
    };
  }, [
    queryMode,
    allTeamsQuery,
    filterQuery,
    searchQuery,
    listQuery,
    appliedFilters,
    debouncedSearch,
    currentPage,
    effectiveOrgId,
    productMap,
    userMap,
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (totalCount > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalCount, currentPage, totalPages]);

  const errorMessage = errorObj
    ? extractTicketApiError(errorObj, 'Failed to load support teams')
    : null;

  const resolveProductName = (ref: number | Record<string, any> | null | undefined) => {
    if (ref && typeof ref === 'object' && ref.Product_Name) return String(ref.Product_Name);
    const id = resolveFkId(ref);
    if (!id) return '—';
    return productMap.get(id) || `Product #${id}`;
  };

  const resolveUserName = (ref: number | Record<string, any> | null | undefined) => {
    if (ref && typeof ref === 'object') {
      const full = [ref.first_name, ref.last_name].filter(Boolean).join(' ').trim();
      if (full) return full;
      if (ref.username) return String(ref.username);
    }
    const id = resolveFkId(ref);
    if (!id) return '—';
    return userMap.get(id)?.name || `User #${id}`;
  };

  const resolveMemberIds = (members?: Array<number | Record<string, any>>): number[] => {
    if (!Array.isArray(members)) return [];
    return members
      .map((m) => resolveFkId(m))
      .filter((id): id is number => id !== null && id > 0);
  };

  const handleApplyFilters = () => {
    setDebouncedSearch(searchInput.trim());
    setAppliedFilters({
      productId: productFilter,
      level: levelFilter,
      leadId: leadFilter,
      status: statusFilter,
    });
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setProductFilter('All');
    setLevelFilter('All');
    setLeadFilter('All');
    setStatusFilter('All');
    setAppliedFilters({
      productId: 'All',
      level: 'All',
      leadId: 'All',
      status: 'All',
    });
    setCurrentPage(1);
  };

  const openCreateModal = () => {
    setEditingTeam(null);
    setFormState(createEmptyTeamForm());
    setMemberSearch('');
    setFormOpen(true);
  };

  const openEditModal = async (team: SupportTeamRecord) => {
    setEditingTeam(team);
    setMemberSearch('');
    setFormState({
      Team_Name: team.Team_Name || '',
      Product_Id: resolveFkId(team.Product_Id) ? String(resolveFkId(team.Product_Id)) : '',
      Ticket_Level: (team.Ticket_Level as SupportTeamLevel) || 'L1',
      Team_Lead: resolveFkId(team.Team_Lead) ? String(resolveFkId(team.Team_Lead)) : '',
      Team_Members: resolveMemberIds(team.Team_Members),
      Description: team.Description || '',
      is_active: Boolean(team.is_active),
    });
    setFormOpen(true);

    try {
      const fresh = await triggerGetById(team.id).unwrap();
      setEditingTeam(fresh);
      setFormState({
        Team_Name: fresh.Team_Name || '',
        Product_Id: resolveFkId(fresh.Product_Id)
          ? String(resolveFkId(fresh.Product_Id))
          : '',
        Ticket_Level: (fresh.Ticket_Level as SupportTeamLevel) || 'L1',
        Team_Lead: resolveFkId(fresh.Team_Lead) ? String(resolveFkId(fresh.Team_Lead)) : '',
        Team_Members: resolveMemberIds(fresh.Team_Members),
        Description: fresh.Description || '',
        is_active: Boolean(fresh.is_active),
      });
    } catch {
      // Keep summary data if detail lookup fails
    }
  };

  const openViewModal = async (team: SupportTeamRecord) => {
    setViewingTeam(team);
    try {
      const fresh = await triggerGetById(team.id).unwrap();
      setViewingTeam(fresh);
    } catch {
      // Keep summary data
    }
  };

  const toggleMemberSelection = (userId: number) => {
    setFormState((prev) => {
      const exists = prev.Team_Members.includes(userId);
      return {
        ...prev,
        Team_Members: exists
          ? prev.Team_Members.filter((id) => id !== userId)
          : [...prev.Team_Members, userId],
      };
    });
  };

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveOrgId) {
      toast.error('Organization context is required');
      return;
    }
    if (!formState.Team_Name.trim()) {
      toast.error('Team Name is required');
      return;
    }
    if (!formState.Product_Id) {
      toast.error('Product is required');
      return;
    }
    if (!formState.Team_Lead) {
      toast.error('Team Lead is required');
      return;
    }

    const leadIdNum = Number(formState.Team_Lead);
    const cleanedMembers = formState.Team_Members.filter((id) => id !== leadIdNum);

    try {
      if (editingTeam) {
        const res = await updateTeam({
          id: editingTeam.id,
          Organization_Id: resolveFkId(editingTeam.Organization_Id) ?? effectiveOrgId,
          Team_Name: formState.Team_Name.trim(),
          Product_Id: Number(formState.Product_Id),
          Ticket_Level: formState.Ticket_Level,
          Description: formState.Description.trim() || null,
          Team_Lead: leadIdNum,
          Team_Members: cleanedMembers,
          is_active: formState.is_active,
          ...(currentUserId ? { Updated_By: currentUserId } : {}),
        }).unwrap();
        toast.success(
          (res as any)?.Message || `Support team "${formState.Team_Name.trim()}" updated successfully`
        );
      } else {
        const res = await createTeam({
          Organization_Id: effectiveOrgId,
          Team_Name: formState.Team_Name.trim(),
          Product_Id: Number(formState.Product_Id),
          Ticket_Level: formState.Ticket_Level,
          Description: formState.Description.trim() || null,
          Team_Lead: leadIdNum,
          Team_Members: cleanedMembers,
          is_active: formState.is_active,
          ...(currentUserId ? { Created_By: currentUserId } : {}),
        }).unwrap();
        toast.success(
          (res as any)?.Message || `Support team "${formState.Team_Name.trim()}" created successfully`
        );
      }
      setFormOpen(false);
      setEditingTeam(null);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save support team'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await deleteTeam(deleteTarget.id).unwrap();
      toast.success(
        (res as any)?.Message || `Support team "${deleteTarget.Team_Name}" deleted successfully`
      );
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to delete support team'));
    }
  };

  const filteredMemberOptions = useMemo(() => {
    const leadIdNum = Number(formState.Team_Lead);
    const q = memberSearch.trim().toLowerCase();
    return eligibleEmployees.filter((u) => {
      if (leadIdNum && u.id === leadIdNum) return false;
      if (!q) return true;
      return `${u.name} ${u.email || ''} ${u.username || ''}`.toLowerCase().includes(q);
    });
  }, [eligibleEmployees, formState.Team_Lead, memberSearch]);

  const startIndex = totalCount === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, totalCount);

  return (
    <div className="flex flex-col gap-5 w-full pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] dark:bg-purple-950/60 text-[#6222cc] flex items-center justify-center shrink-0">
            <ShieldCheck className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Team Configuration
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Configure product-wise support teams, ticket levels, Team Leads, and eligible Team Members.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Button
            type="button"
            variant="outline"
            onClick={() => refetchActive()}
            disabled={isLoading}
            className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium text-xs sm:text-sm px-3 h-9 rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={cn('h-4 w-4 text-slate-500', isLoading && 'animate-spin')} />
            <span>Refresh</span>
          </Button>
          <Button
            type="button"
            onClick={openCreateModal}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs sm:text-sm px-4 h-9 rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Add Team</span>
          </Button>
        </div>
      </div>

      {/* Filters & Table Card */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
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
                placeholder="Search team name, level, description..."
                className="pl-9 h-9 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            <select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              aria-label="Filter by Product"
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer max-w-[180px]"
            >
              <option value="All">Product: All</option>
              {products.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  Product: {p.name}
                </option>
              ))}
            </select>

            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              aria-label="Filter by Ticket Level"
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
            >
              <option value="All">Level: All</option>
              {TEAM_LEVEL_OPTIONS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  Level: {lvl}
                </option>
              ))}
            </select>

            <select
              value={leadFilter}
              onChange={(e) => setLeadFilter(e.target.value)}
              aria-label="Filter by Team Lead"
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer max-w-[180px]"
            >
              <option value="All">Team Lead: All</option>
              {eligibleEmployees.map((u) => (
                <option key={u.id} value={String(u.id)}>
                  Lead: {u.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by Status"
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
            >
              <option value="All">Status: All</option>
              <option value="active">Status: Active</option>
              <option value="inactive">Status: Inactive</option>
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

        {errorMessage && (
          <div className="px-4 py-2.5 bg-rose-50 dark:bg-rose-950/30 border-b border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => refetchActive()}
              className="font-semibold underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
              <tr>
                <th className="px-3 py-3 font-bold w-12">S.No</th>
                <th className="px-3 py-3 font-bold whitespace-nowrap">Team Name</th>
                <th className="px-3 py-3 font-bold whitespace-nowrap">Product</th>
                <th className="px-3 py-3 font-bold whitespace-nowrap">Ticket Level</th>
                <th className="px-3 py-3 font-bold whitespace-nowrap">Team Lead</th>
                <th className="px-3 py-3 font-bold whitespace-nowrap">Team Members Count</th>
                <th className="px-3 py-3 font-bold whitespace-nowrap">Status</th>
                <th className="px-3 py-3 font-bold whitespace-nowrap">Created Date</th>
                <th className="px-3 py-3 font-bold text-center whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading && teams.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-10 text-center text-slate-500">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                      <span>Loading support teams...</span>
                    </div>
                  </td>
                </tr>
              ) : teams.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-10 text-center text-slate-400">
                    No support teams configured matching your criteria.
                  </td>
                </tr>
              ) : (
                teams.map((team, idx) => {
                  const rowNo = (safePage - 1) * PAGE_SIZE + idx + 1;
                  const memberIds = resolveMemberIds(team.Team_Members);
                  const created = formatTicketDateCell(team.Created_Date);

                  return (
                    <tr
                      key={team.id}
                      className="hover:bg-purple-50/25 dark:hover:bg-purple-950/20 transition-colors"
                    >
                      <td className="px-3 py-3 font-semibold text-slate-800 dark:text-slate-200">
                        {rowNo}
                      </td>
                      <td className="px-3 py-3 font-bold text-slate-900 dark:text-slate-100">
                        <button
                          type="button"
                          onClick={() => openViewModal(team)}
                          className="text-left hover:text-[#6222cc] hover:underline cursor-pointer"
                        >
                          {team.Team_Name}
                        </button>
                      </td>
                      <td className="px-3 py-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {resolveProductName(team.Product_Id)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950/60 text-[#6222cc] font-bold text-[11px]">
                          {team.Ticket_Level}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {resolveUserName(team.Team_Lead)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-[11px]">
                          <Users className="h-3 w-3" />
                          {memberIds.length}
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={cn(
                            'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                            team.is_active
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          )}
                        >
                          {team.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {created.date}
                      </td>
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <div className="inline-flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => openViewModal(team)}
                            title="View Team"
                            className="p-1.5 rounded-md text-slate-700 dark:text-slate-200 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(team)}
                            title="Edit Team"
                            className="p-1.5 rounded-md text-slate-700 dark:text-slate-200 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <SquarePen className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(team)}
                            title="Delete Team"
                            className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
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
        <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 gap-3">
          <div className="font-medium text-slate-600 dark:text-slate-400">
            Showing {startIndex} - {endIndex} of {totalCount.toLocaleString()} teams
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1 || isLoading}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-semibold text-slate-700 dark:text-slate-300">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages || isLoading}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Team Modal */}
      <Dialog open={formOpen} onOpenChange={(o) => !isSaving && setFormOpen(o)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {editingTeam ? `Edit Support Team — ${editingTeam.Team_Name}` : 'Add Support Team'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveTeam} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Team Name *
              </label>
              <Input
                value={formState.Team_Name}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, Team_Name: e.target.value }))
                }
                placeholder="e.g. Education Functional"
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Product *
                </label>
                <select
                  value={formState.Product_Id}
                  disabled={loadingProducts}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, Product_Id: e.target.value }))
                  }
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                  required
                >
                  <option value="">
                    {loadingProducts
                      ? 'Loading products...'
                      : productsError
                        ? 'Failed to load products'
                        : 'Select Product'}
                  </option>
                  {products.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.name}
                    </option>
                  ))}
                </select>
                {productsError && (
                  <button
                    type="button"
                    onClick={() => refetchProducts()}
                    className="text-[11px] text-rose-600 underline mt-1 cursor-pointer"
                  >
                    Retry loading products
                  </button>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Ticket Level *
                </label>
                <select
                  value={formState.Ticket_Level}
                  onChange={(e) =>
                    setFormState((s) => ({
                      ...s,
                      Ticket_Level: e.target.value as SupportTeamLevel,
                    }))
                  }
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                  required
                >
                  {TEAM_LEVEL_OPTIONS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Team Lead *
              </label>
              <select
                value={formState.Team_Lead}
                disabled={loadingUsers}
                onChange={(e) => {
                  const newLead = e.target.value;
                  const newLeadNum = Number(newLead);
                  setFormState((s) => ({
                    ...s,
                    Team_Lead: newLead,
                    Team_Members: s.Team_Members.filter((id) => id !== newLeadNum),
                  }));
                }}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                required
              >
                <option value="">
                  {loadingUsers
                    ? 'Loading active employees...'
                    : usersError
                      ? 'Failed to load employees'
                      : 'Select Team Lead'}
                </option>
                {eligibleEmployees.map((u) => (
                  <option key={u.id} value={String(u.id)}>
                    {u.name} {u.email ? `(${u.email})` : ''}
                  </option>
                ))}
              </select>
              {usersError && (
                <button
                  type="button"
                  onClick={() => refetchUsers()}
                  className="text-[11px] text-rose-600 underline mt-1 cursor-pointer"
                >
                  Retry loading employees
                </button>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-700 dark:text-slate-200">
                  Team Members ({formState.Team_Members.length} selected)
                </label>
                {formState.Team_Members.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setFormState((s) => ({ ...s, Team_Members: [] }))}
                    className="text-[11px] text-[#6222cc] hover:underline cursor-pointer"
                  >
                    Clear selection
                  </button>
                )}
              </div>
              <Input
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search eligible employees..."
                className="h-8 text-xs mb-1.5"
              />
              <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800">
                {loadingUsers ? (
                  <div className="p-3 text-center text-slate-500 inline-flex items-center justify-center gap-2 w-full">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                    <span>Loading active employees from UsersList...</span>
                  </div>
                ) : usersError ? (
                  <div className="p-3 text-center text-rose-600">
                    Failed to load employees.{' '}
                    <button
                      type="button"
                      onClick={() => refetchUsers()}
                      className="underline font-semibold cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                ) : filteredMemberOptions.length === 0 ? (
                  <div className="p-3 text-center text-slate-400">
                    No eligible active employees found.
                  </div>
                ) : (
                  filteredMemberOptions.map((u) => {
                    const checked = formState.Team_Members.includes(u.id);
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => toggleMemberSelection(u.id)}
                        className={cn(
                          'w-full px-3 py-2 flex items-center justify-between text-left hover:bg-purple-50/40 dark:hover:bg-purple-950/30 cursor-pointer',
                          checked && 'bg-purple-50/70 dark:bg-purple-950/40'
                        )}
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                            {u.name}
                          </div>
                          {u.email && (
                            <div className="text-[11px] text-slate-500 truncate">
                              {u.email}
                            </div>
                          )}
                        </div>
                        <span
                          className={cn(
                            'w-4 h-4 rounded border flex items-center justify-center shrink-0',
                            checked
                              ? 'bg-[#6222cc] border-[#6222cc] text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          )}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Description
              </label>
              <Textarea
                value={formState.Description}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, Description: e.target.value }))
                }
                rows={2}
                placeholder="Describe team responsibilities..."
                className="text-xs"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2.5">
              <div>
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  Active Status
                </div>
                <div className="text-[11px] text-slate-500">
                  Inactive teams cannot be selected for new ticket assignment
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={formState.is_active}
                onClick={() => setFormState((s) => ({ ...s, is_active: !s.is_active }))}
                className={cn(
                  'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors',
                  formState.is_active ? 'bg-[#6222cc]' : 'bg-slate-300 dark:bg-slate-700'
                )}
              >
                <span
                  className={cn(
                    'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition',
                    formState.is_active ? 'translate-x-4' : 'translate-x-0'
                  )}
                />
              </button>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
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
                {isSaving ? 'Saving...' : editingTeam ? 'Update Team' : 'Create Team'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Team Modal */}
      <Dialog open={Boolean(viewingTeam)} onOpenChange={(o) => !o && setViewingTeam(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center justify-between pr-6">
              <span>{viewingTeam?.Team_Name}</span>
            </DialogTitle>
          </DialogHeader>
          {viewingTeam && (
            <div className="space-y-3 text-xs">
              {loadingTeamDetail && (
                <div className="flex items-center gap-2 text-[#6222cc]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Loading latest details...</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-950/50 rounded-lg p-3 border border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-slate-500">Product</span>
                  <p className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {resolveProductName(viewingTeam.Product_Id)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Ticket Level</span>
                  <p className="font-semibold text-[#6222cc] mt-0.5">
                    {viewingTeam.Ticket_Level}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Team Lead</span>
                  <p className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {resolveUserName(viewingTeam.Team_Lead)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Status</span>
                  <p className="font-semibold mt-0.5">
                    {viewingTeam.is_active ? 'Active' : 'Inactive'}
                  </p>
                </div>
              </div>
              <div>
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Description
                </span>
                <p className="text-slate-700 dark:text-slate-300 mt-1">
                  {viewingTeam.Description || 'No description provided.'}
                </p>
              </div>
              <div>
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Team Members ({resolveMemberIds(viewingTeam.Team_Members).length})
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {resolveMemberIds(viewingTeam.Team_Members).length === 0 ? (
                    <span className="text-slate-400">No team members configured.</span>
                  ) : (
                    resolveMemberIds(viewingTeam.Team_Members).map((mId) => (
                      <span
                        key={mId}
                        className="px-2.5 py-1 rounded-full bg-purple-50 dark:bg-purple-950/40 text-[#6222cc] font-medium border border-purple-100 dark:border-purple-900"
                      >
                        {resolveUserName(mId)}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setViewingTeam(null)}
              className="text-xs h-8"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
        title="Delete Support Team"
        description={`Are you sure you want to delete support team "${deleteTarget?.Team_Name}"?`}
      />
    </div>
  );
}

