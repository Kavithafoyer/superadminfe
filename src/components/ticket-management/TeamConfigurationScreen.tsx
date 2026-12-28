'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import Link from 'next/link';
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
  ExternalLink,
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
  AccessGroupRecord,
  SupportTeamLevel,
  SupportTeamRecord,
  useCreateSupportTeamMutation,
  useDeleteSupportTeamMutation,
  useFilterSupportTeamsQuery,
  useGetAccessGroupsWithoutPaginationQuery,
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
  AccessGroup_Id: string;
  Product_Id: string;
  Ticket_Level: SupportTeamLevel;
  Team_Lead: string;
  Description: string;
  is_active: boolean;
}

function createEmptyTeamForm(): TeamFormState {
  return {
    AccessGroup_Id: '',
    Product_Id: '',
    Ticket_Level: 'L1',
    Team_Lead: '',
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
  const [viewingTeam, setViewingTeam] = useState<SupportTeamRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SupportTeamRecord | null>(null);

  // Master Lookups
  const {
    data: accessGroups = [],
    isLoading: loadingAccessGroups,
    isError: accessGroupsError,
    refetch: refetchAccessGroups,
  } = useGetAccessGroupsWithoutPaginationQuery();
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
  const effectiveOrgName =
    organizations.find((o) => o.id === effectiveOrgId)?.name ||
    (effectiveOrgId ? `Organization #${effectiveOrgId}` : 'Default Organization');

  // Eligible active Access Groups belonging to the authorized organization
  const eligibleAccessGroups = useMemo(() => {
    return accessGroups.filter((ag) => {
      if (ag.Is_Deleted || ag.is_active === false) return false;
      if (effectiveOrgId) {
        const agOrgId = resolveFkId(ag.Organization_Id);
        if (agOrgId && agOrgId !== effectiveOrgId) return false;
      }
      return true;
    });
  }, [accessGroups, effectiveOrgId]);

  const selectedAccessGroup: AccessGroupRecord | null = useMemo(() => {
    if (!formState.AccessGroup_Id) return null;
    const agId = Number(formState.AccessGroup_Id);
    return (
      eligibleAccessGroups.find((ag) => ag.id === agId) ||
      accessGroups.find((ag) => ag.id === agId) ||
      null
    );
  }, [formState.AccessGroup_Id, eligibleAccessGroups, accessGroups]);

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

  // Products associated with the selected Access Group
  const groupProducts = useMemo(() => {
    if (!selectedAccessGroup) return [];
    const groupProdIds = new Set(
      (selectedAccessGroup.Products || [])
        .map((p) => resolveFkId(p))
        .filter((id): id is number => id !== null && id > 0)
    );
    return products.filter((p) => groupProdIds.has(Number(p.id)));
  }, [selectedAccessGroup, products]);

  // Active group users from the selected Access Group
  const groupUsers = useMemo(() => {
    if (!selectedAccessGroup) return [];
    const groupUserIds = new Set(
      (selectedAccessGroup.Users || [])
        .map((u) => resolveFkId(u))
        .filter((id): id is number => id !== null && id > 0)
    );
    return eligibleEmployees.filter((u) => groupUserIds.has(u.id));
  }, [selectedAccessGroup, eligibleEmployees]);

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
    setFormOpen(true);
  };

  const openEditModal = async (team: SupportTeamRecord) => {
    setEditingTeam(team);
    setFormState({
      AccessGroup_Id: resolveFkId(team.AccessGroup_Id)
        ? String(resolveFkId(team.AccessGroup_Id))
        : '',
      Product_Id: resolveFkId(team.Product_Id) ? String(resolveFkId(team.Product_Id)) : '',
      Ticket_Level: (team.Ticket_Level as SupportTeamLevel) || 'L1',
      Team_Lead: resolveFkId(team.Team_Lead) ? String(resolveFkId(team.Team_Lead)) : '',
      Description: team.Description || '',
      is_active: Boolean(team.is_active),
    });
    setFormOpen(true);

    try {
      const fresh = await triggerGetById(team.id).unwrap();
      setEditingTeam(fresh);
      setFormState({
        AccessGroup_Id: resolveFkId(fresh.AccessGroup_Id)
          ? String(resolveFkId(fresh.AccessGroup_Id))
          : '',
        Product_Id: resolveFkId(fresh.Product_Id)
          ? String(resolveFkId(fresh.Product_Id))
          : '',
        Ticket_Level: (fresh.Ticket_Level as SupportTeamLevel) || 'L1',
        Team_Lead: resolveFkId(fresh.Team_Lead) ? String(resolveFkId(fresh.Team_Lead)) : '',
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

  const handleAccessGroupChange = (newGroupId: string) => {
    const ag = eligibleAccessGroups.find((g) => String(g.id) === newGroupId) || null;
    const allowedProdIds = new Set(
      (ag?.Products || [])
        .map((p) => resolveFkId(p))
        .filter((id): id is number => id !== null && id > 0)
    );
    const allowedUserIds = new Set(
      (ag?.Users || [])
        .map((u) => resolveFkId(u))
        .filter((id): id is number => id !== null && id > 0)
    );
    setFormState((prev) => ({
      ...prev,
      AccessGroup_Id: newGroupId,
      Product_Id:
        prev.Product_Id && allowedProdIds.has(Number(prev.Product_Id))
          ? prev.Product_Id
          : '',
      Team_Lead:
        prev.Team_Lead && allowedUserIds.has(Number(prev.Team_Lead))
          ? prev.Team_Lead
          : '',
    }));
  };

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveOrgId) {
      toast.error('Organization context is required');
      return;
    }
    if (!formState.AccessGroup_Id) {
      toast.error('Access Group is required');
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
    const agIdNum = Number(formState.AccessGroup_Id);
    const groupLabel = selectedAccessGroup?.Group_Name || editingTeam?.Team_Name || 'Support Group';

    try {
      if (editingTeam) {
        const res = await updateTeam({
          id: editingTeam.id,
          Organization_Id: resolveFkId(editingTeam.Organization_Id) ?? effectiveOrgId,
          AccessGroup_Id: agIdNum,
          Product_Id: Number(formState.Product_Id),
          Ticket_Level: formState.Ticket_Level,
          Description: formState.Description.trim() || null,
          Team_Lead: leadIdNum,
          is_active: formState.is_active,
          ...(currentUserId ? { Updated_By: currentUserId } : {}),
        }).unwrap();
        toast.success(
          (res as any)?.Message || `Support group "${groupLabel}" updated successfully`
        );
      } else {
        const res = await createTeam({
          Organization_Id: effectiveOrgId,
          AccessGroup_Id: agIdNum,
          Product_Id: Number(formState.Product_Id),
          Ticket_Level: formState.Ticket_Level,
          Description: formState.Description.trim() || null,
          Team_Lead: leadIdNum,
          is_active: formState.is_active,
          ...(currentUserId ? { Created_By: currentUserId } : {}),
        }).unwrap();
        toast.success(
          (res as any)?.Message || `Support group "${groupLabel}" configured successfully`
        );
      }
      setFormOpen(false);
      setEditingTeam(null);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save support group configuration'));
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
              Support Group Configuration
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Configure Access Group-backed support groups, product mappings, support levels, and Team Leads.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Link
            href="/user-access/access-groups"
            className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[#6222cc] hover:bg-purple-50 dark:hover:bg-purple-950/40 font-medium text-xs sm:text-sm px-3 h-9 rounded-lg transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Manage Access Groups</span>
          </Link>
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
            <span>Configure Support Group</span>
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
                <th className="px-3 py-3 font-bold whitespace-nowrap">Access Group Name</th>
                <th className="px-3 py-3 font-bold whitespace-nowrap">Product</th>
                <th className="px-3 py-3 font-bold whitespace-nowrap">Team Lead</th>
                <th className="px-3 py-3 font-bold whitespace-nowrap">Eligible Members</th>
                <th className="px-3 py-3 font-bold whitespace-nowrap">Support Level</th>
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
                      <span>Loading support groups...</span>
                    </div>
                  </td>
                </tr>
              ) : teams.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-10 text-center text-slate-400">
                    No support groups configured matching your criteria.
                  </td>
                </tr>
              ) : (
                teams.map((team, idx) => {
                  const rowNo = (safePage - 1) * PAGE_SIZE + idx + 1;
                  const memberCount =
                    typeof team.Eligible_Members_Count === 'number'
                      ? team.Eligible_Members_Count
                      : team.Eligible_Members
                        ? team.Eligible_Members.length
                        : resolveMemberIds(team.Team_Members).length;
                  const groupName =
                    team.AccessGroup_Details?.Group_Name || team.Team_Name;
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
                          {groupName}
                        </button>
                      </td>
                      <td className="px-3 py-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {team.Product_Details?.Product_Name || resolveProductName(team.Product_Id)}
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {team.Team_Lead_Details?.Name || resolveUserName(team.Team_Lead)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-[11px]">
                          <Users className="h-3 w-3" />
                          {memberCount}
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950/60 text-[#6222cc] font-bold text-[11px]">
                          {team.Ticket_Level}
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
                            title="View Configuration"
                            className="p-1.5 rounded-md text-slate-700 dark:text-slate-200 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(team)}
                            title="Edit Configuration"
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

      {/* Configure / Edit Support Group Modal */}
      <Dialog open={formOpen} onOpenChange={(o) => !isSaving && setFormOpen(o)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {editingTeam
                ? `Edit Support Group — ${editingTeam.AccessGroup_Details?.Group_Name || editingTeam.Team_Name}`
                : 'Configure Support Group'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveTeam} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Organization
              </label>
              <Input
                value={effectiveOrgName}
                readOnly
                disabled
                className="h-9 text-xs bg-slate-50 dark:bg-slate-950/50 text-slate-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-semibold text-slate-700 dark:text-slate-200">
                  Access Group *
                </label>
                <Link
                  href="/user-access/access-groups"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6222cc] hover:underline"
                >
                  <span>Manage Access Groups</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
              <select
                value={formState.AccessGroup_Id}
                disabled={loadingAccessGroups}
                onChange={(e) => handleAccessGroupChange(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                required
              >
                <option value="">
                  {loadingAccessGroups
                    ? 'Loading Access Groups...'
                    : accessGroupsError
                      ? 'Failed to load Access Groups'
                      : eligibleAccessGroups.length === 0
                        ? 'No active Access Groups found'
                        : 'Select Access Group'}
                </option>
                {eligibleAccessGroups.map((ag) => (
                  <option key={ag.id} value={String(ag.id)}>
                    {ag.Group_Name}
                  </option>
                ))}
              </select>
              {accessGroupsError && (
                <button
                  type="button"
                  onClick={() => refetchAccessGroups()}
                  className="text-[11px] text-rose-600 underline mt-1 cursor-pointer"
                >
                  Retry loading Access Groups
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Product *
                </label>
                <select
                  value={formState.Product_Id}
                  disabled={!formState.AccessGroup_Id || loadingProducts}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, Product_Id: e.target.value }))
                  }
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs disabled:opacity-60"
                  required
                >
                  <option value="">
                    {!formState.AccessGroup_Id
                      ? 'Select Access Group first'
                      : loadingProducts
                        ? 'Loading products...'
                        : productsError
                          ? 'Failed to load products'
                          : groupProducts.length === 0
                            ? 'No products linked to this group'
                            : 'Select Product'}
                  </option>
                  {groupProducts.map((p) => (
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
                  Support Level *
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
                disabled={!formState.AccessGroup_Id || loadingUsers}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    Team_Lead: e.target.value,
                  }))
                }
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs disabled:opacity-60"
                required
              >
                <option value="">
                  {!formState.AccessGroup_Id
                    ? 'Select Access Group first'
                    : loadingUsers
                      ? 'Loading group members...'
                      : usersError
                        ? 'Failed to load employees'
                        : groupUsers.length === 0
                          ? 'No active users in this Access Group'
                          : 'Select Team Lead'}
                </option>
                {groupUsers.map((u) => (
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
                  Group Members — Read-Only Preview ({groupUsers.length})
                </label>
                <span className="text-[11px] text-slate-500">
                  Inherited from Access Group
                </span>
              </div>
              <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/40 p-2.5">
                {!formState.AccessGroup_Id ? (
                  <div className="text-center text-slate-400 py-2">
                    Select an Access Group to preview eligible members.
                  </div>
                ) : groupUsers.length === 0 ? (
                  <div className="text-center text-slate-400 py-2">
                    No active members assigned to this Access Group yet.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {groupUsers.map((u) => {
                      const isLead = String(u.id) === formState.Team_Lead;
                      return (
                        <span
                          key={u.id}
                          className={cn(
                            'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border',
                            isLead
                              ? 'bg-[#6222cc] text-white border-[#6222cc]'
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                          )}
                        >
                          <span>{u.name}</span>
                          {isLead && <span className="text-[10px] opacity-85">(Lead)</span>}
                        </span>
                      );
                    })}
                  </div>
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
                placeholder="Describe support group responsibilities..."
                className="text-xs"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2.5">
              <div>
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  Active Status
                </div>
                <div className="text-[11px] text-slate-500">
                  Inactive configurations cannot be selected for new ticket assignment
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
                {isSaving
                  ? 'Saving...'
                  : editingTeam
                    ? 'Update Configuration'
                    : 'Save Configuration'}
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
                  Eligible Group Members ({viewingTeam.Eligible_Members?.length ?? resolveMemberIds(viewingTeam.Team_Members).length})
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {viewingTeam.Eligible_Members && viewingTeam.Eligible_Members.length > 0 ? (
                    viewingTeam.Eligible_Members.map((m) => (
                      <span
                        key={m.id}
                        className="px-2.5 py-1 rounded-full bg-purple-50 dark:bg-purple-950/40 text-[#6222cc] font-medium border border-purple-100 dark:border-purple-900"
                      >
                        {m.Name}
                      </span>
                    ))
                  ) : resolveMemberIds(viewingTeam.Team_Members).length === 0 ? (
                    <span className="text-slate-400">No eligible members in Access Group.</span>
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

