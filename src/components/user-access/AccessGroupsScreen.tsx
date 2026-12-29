'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  Users,
  CheckCircle2,
  UserCheck,
  TrendingUp,
  Settings,
  Search,
  Plus,
  Pencil,
  Trash2,
  Shield,
  Layers,
  Calendar,
  Loader2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  AlertCircle,
  Lock,
  X,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  extractTicketApiError,
  resolveFkId,
  useGetTicketModulesDropdownQuery,
  useGetTicketOrganizationsQuery,
  useGetTicketSupportUsersQuery,
} from '@/service/api/ticketManagementApi';
import {
  AccessGroupAccessType,
  AccessGroupDetailRecord,
  AccessGroupEffectivePreviewResponse,
  PermissionOptionRecord,
  useCreateAccessGroupMutation,
  useDeleteAccessGroupMutation,
  useGetAccessGroupByIdQuery,
  useGetAccessGroupDashboardQuery,
  useGetAccessGroupListWithPaginationQuery,
  useGetAccessPermissionsListQuery,
  useGetAccessProductModulesQuery,
  usePreviewAccessGroupEffectivePermissionsMutation,
  useSearchAccessGroupsQuery,
  useUpdateAccessGroupMutation,
} from '@/service/api/accessGroupsApi';
import { useGetSuperAdminRolesQuery } from '@/service/api/superAdminMenuRoleApi';
import { formatTicketDateCell, useTicketIdentity } from '../ticket-management/ticketUiHelpers';

const PAGE_SIZE = 10;

type PermAction = 'view' | 'add' | 'change' | 'delete';

interface ModulePermRow {
  modelKey: string;
  label: string;
  viewId?: number;
  addId?: number;
  changeId?: number;
  deleteId?: number;
}

interface GroupFormState {
  Organization_Id: string;
  Group_Name: string;
  Description: string;
  Access_Type: AccessGroupAccessType;
  Users: number[];
  Roles: number[];
  Products: number[];
  Permissions: number[];
  is_active: boolean;
}

function createEmptyForm(orgId: number | null): GroupFormState {
  return {
    Organization_Id: orgId ? String(orgId) : '',
    Group_Name: '',
    Description: '',
    Access_Type: 'Existing',
    Users: [],
    Roles: [],
    Products: [],
    Permissions: [],
    is_active: true,
  };
}

interface DropdownOption {
  id: number;
  label: string;
  sublabel?: string;
}

function MultiSelectDropdown({
  label,
  placeholder,
  options,
  selectedIds,
  onToggle,
  onClear,
  loading,
}: {
  label: string;
  placeholder: string;
  options: DropdownOption[];
  selectedIds: number[];
  onToggle: (id: number) => void;
  onClear: () => void;
  loading?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.sublabel && o.sublabel.toLowerCase().includes(q))
    );
  }, [options, query]);

  const selectedLabels = useMemo(() => {
    const map = new Map(options.map((o) => [o.id, o.label]));
    return selectedIds.map((id) => ({ id, label: map.get(id) || `#${id}` }));
  }, [options, selectedIds]);

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between mb-1">
        <label className="font-semibold text-slate-700">{label}</label>
        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="text-[10px] font-semibold text-[#6222cc] hover:underline cursor-pointer"
          >
            Clear ({selectedIds.length})
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs flex items-center justify-between gap-2 hover:border-slate-300 cursor-pointer text-left"
      >
        <span
          className={cn(
            'truncate',
            selectedIds.length === 0 ? 'text-slate-400' : 'text-slate-800 font-medium'
          )}
        >
          {loading
            ? 'Loading...'
            : selectedIds.length === 0
              ? placeholder
              : `${selectedLabels
                .slice(0, 2)
                .map((s) => s.label)
                .join(', ')}${selectedLabels.length > 2 ? ` +${selectedLabels.length - 2}` : ''}`}
        </span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 text-slate-400 shrink-0 transition-transform',
            open && 'rotate-180'
          )}
        />
      </button>

      {selectedLabels.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1.5">
          {selectedLabels.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 text-[#6222cc] border border-purple-100 text-[10px] font-medium"
            >
              <span className="truncate max-w-[140px]">{item.label}</span>
              <button
                type="button"
                onClick={() => onToggle(item.id)}
                className="hover:text-rose-600 cursor-pointer"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      {open && (
        <div className="absolute z-50 left-0 right-0 mt-1 rounded-xl border border-slate-200 bg-white shadow-lg p-2 space-y-1.5">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search..."
            className="h-7 text-[11px]"
            autoFocus
          />
          <div className="max-h-44 overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <div className="py-3 text-center text-[11px] text-slate-400">
                Loading options...
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-3 text-center text-[11px] text-slate-400">
                No matching records
              </div>
            ) : (
              filtered.map((opt) => {
                const checked = selectedIds.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onToggle(opt.id)}
                    className={cn(
                      'w-full py-1.5 px-2 flex items-center justify-between text-left hover:bg-purple-50/50 rounded cursor-pointer',
                      checked && 'bg-purple-50/70'
                    )}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-medium text-slate-800 truncate text-[11px]">
                        {opt.label}
                      </div>
                      {opt.sublabel && (
                        <div className="text-[10px] text-slate-400 truncate">
                          {opt.sublabel}
                        </div>
                      )}
                    </div>
                    <span
                      className={cn(
                        'h-3.5 w-3.5 rounded border flex items-center justify-center shrink-0',
                        checked
                          ? 'bg-[#6222cc] border-[#6222cc] text-white'
                          : 'border-slate-300'
                      )}
                    >
                      {checked && <Check className="h-2.5 w-2.5" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function formatModelLabel(modelKey: string): string {
  return modelKey
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function buildPermissionMatrix(allPermissions: PermissionOptionRecord[]): ModulePermRow[] {
  const map = new Map<string, ModulePermRow>();
  allPermissions.forEach((p) => {
    const code = (p.codename || '').toLowerCase();
    let action: PermAction | null = null;
    let modelKey = '';

    if (code.startsWith('view_')) {
      action = 'view';
      modelKey = code.slice(5);
    } else if (code.startsWith('add_')) {
      action = 'add';
      modelKey = code.slice(4);
    } else if (code.startsWith('change_')) {
      action = 'change';
      modelKey = code.slice(7);
    } else if (code.startsWith('delete_')) {
      action = 'delete';
      modelKey = code.slice(7);
    } else {
      return;
    }

    if (!modelKey) return;
    let row = map.get(modelKey);
    if (!row) {
      row = {
        modelKey,
        label: formatModelLabel(modelKey),
      };
      map.set(modelKey, row);
    }
    if (action === 'view') row.viewId = p.id;
    if (action === 'add') row.addId = p.id;
    if (action === 'change') row.changeId = p.id;
    if (action === 'delete') row.deleteId = p.id;
  });

  return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
}

export function AccessGroupsScreen() {
  const { currentOrgId, currentOrgName } = useTicketIdentity();

  const [currentPage, setCurrentPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [subTab, setSubTab] = useState<'permissions' | 'users' | 'products'>('permissions');
  const [permSearch, setPermSearch] = useState('');

  // Create / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<AccessGroupDetailRecord | null>(null);
  const [formState, setFormState] = useState<GroupFormState>(() => createEmptyForm(null));
  const [userSearch, setUserSearch] = useState('');
  const [roleSearch, setRoleSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [modalPermSearch, setModalPermSearch] = useState('');

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState<AccessGroupDetailRecord | null>(null);

  // Effective Access Preview state
  const [previewUserId, setPreviewUserId] = useState<string>('');
  const [previewData, setPreviewData] = useState<AccessGroupEffectivePreviewResponse | null>(null);
  const [previewEffectivePermissions, { isLoading: isPreviewLoading }] =
    usePreviewAccessGroupEffectivePermissionsMutation();

  // 400ms search debounce & page reset
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim();
      setDebouncedSearch(next);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Organizations & Lookups
  const { data: organizations = [] } = useGetTicketOrganizationsQuery();
  const effectiveOrgId = currentOrgId ?? organizations[0]?.id ?? null;
  const resolvedOrgName = useMemo(() => {
    const targetId = Number(formState.Organization_Id) || effectiveOrgId;
    const matched = organizations.find((o) => o.id === targetId);
    if (matched?.name) return matched.name;
    if (currentOrgName) return currentOrgName;
    return targetId ? `Organization #${targetId}` : 'Loading organization...';
  }, [organizations, formState.Organization_Id, effectiveOrgId, currentOrgName]);

  useEffect(() => {
    if (effectiveOrgId && !formState.Organization_Id && !editingGroup) {
      setFormState((s) => ({ ...s, Organization_Id: String(effectiveOrgId) }));
    }
  }, [effectiveOrgId, formState.Organization_Id, editingGroup]);

  const { data: usersList = [], isLoading: loadingUsers } = useGetTicketSupportUsersQuery();
  const { data: productsList = [], isLoading: loadingProducts } =
    useGetTicketModulesDropdownQuery();
  const { data: superAdminRolesList = [], isLoading: loadingRoles } = useGetSuperAdminRolesQuery();
  const { data: permissionsList = [], isLoading: loadingPerms } =
    useGetAccessPermissionsListQuery();
  const {
    data: productModules = [],
    isLoading: loadingModules,
    isFetching: fetchingModules,
  } = useGetAccessProductModulesQuery(
    formState.Products.length > 0 ? formState.Products : skipToken
  );

  // Dashboard Metrics
  const dashboardQuery = useGetAccessGroupDashboardQuery(
    effectiveOrgId ? { Organization_Id: effectiveOrgId } : undefined
  );

  // Group Listing (Paginated List vs Search)
  const hasSearch = Boolean(debouncedSearch);
  const listQuery = useGetAccessGroupListWithPaginationQuery(
    !hasSearch
      ? {
        page: currentPage,
        page_size: PAGE_SIZE,
        ...(effectiveOrgId ? { Organization_Id: effectiveOrgId } : {}),
      }
      : skipToken
  );

  const searchQuery = useSearchAccessGroupsQuery(
    hasSearch
      ? {
        search: debouncedSearch,
        page: currentPage,
        page_size: PAGE_SIZE,
        ...(effectiveOrgId ? { Organization_Id: effectiveOrgId } : {}),
      }
      : skipToken
  );

  const activeListQuery = hasSearch ? searchQuery : listQuery;
  const groups = activeListQuery.data?.results || [];
  const totalCount = activeListQuery.data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (totalCount > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalCount, currentPage, totalPages]);

  const [autoOpenedCreate, setAutoOpenedCreate] = useState(false);

  // Auto-select first group when list loads, or open Create panel by default if no groups exist
  useEffect(() => {
    if (activeListQuery.isLoading || activeListQuery.isFetching) return;
    if (groups.length === 0) {
      setSelectedId(null);
      if (!hasSearch && !autoOpenedCreate) {
        setAutoOpenedCreate(true);
        setEditingGroup(null);
        setFormState(createEmptyForm(effectiveOrgId));
        setModalOpen(true);
      }
      return;
    }
    if (!selectedId || !groups.some((g) => g.id === selectedId)) {
      setSelectedId(groups[0].id);
    }
  }, [
    groups,
    selectedId,
    activeListQuery.isLoading,
    activeListQuery.isFetching,
    hasSearch,
    autoOpenedCreate,
    effectiveOrgId,
  ]);

  // Individual Retrieve API for Group Details
  const detailQuery = useGetAccessGroupByIdQuery(selectedId ?? skipToken);
  const selectedGroup: AccessGroupDetailRecord | null = useMemo(() => {
    if (!selectedId) return null;
    if (detailQuery.data && detailQuery.data.id === selectedId) {
      return detailQuery.data;
    }
    return groups.find((g) => g.id === selectedId) || null;
  }, [selectedId, detailQuery.data, groups]);

  // Mutations
  const [createGroup, { isLoading: isCreating }] = useCreateAccessGroupMutation();
  const [updateGroup, { isLoading: isUpdating }] = useUpdateAccessGroupMutation();
  const [deleteGroup, { isLoading: isDeleting }] = useDeleteAccessGroupMutation();
  const isSaving = isCreating || isUpdating;

  // Permission Matrix
  const permissionMatrix = useMemo(
    () => buildPermissionMatrix(permissionsList),
    [permissionsList]
  );

  const filteredDetailPermMatrix = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    const directSet = new Set(selectedGroup?.Permissions || []);
    const inheritedSet = new Set(selectedGroup?.Inherited_Permission_Ids || []);

    return permissionMatrix.filter((row) => {
      const hasAnyPerm =
        (row.viewId && (directSet.has(row.viewId) || inheritedSet.has(row.viewId))) ||
        (row.addId && (directSet.has(row.addId) || inheritedSet.has(row.addId))) ||
        (row.changeId && (directSet.has(row.changeId) || inheritedSet.has(row.changeId))) ||
        (row.deleteId && (directSet.has(row.deleteId) || inheritedSet.has(row.deleteId)));

      if (q) {
        return row.label.toLowerCase().includes(q) || row.modelKey.toLowerCase().includes(q);
      }
      // Show configured modules first, or all if none configured yet
      return Boolean(hasAnyPerm);
    });
  }, [permissionMatrix, permSearch, selectedGroup]);

  const filteredModalPermMatrix = useMemo(() => {
    const q = modalPermSearch.trim().toLowerCase();
    if (!q) return permissionMatrix.slice(0, 60);
    return permissionMatrix
      .filter(
        (row) =>
          row.label.toLowerCase().includes(q) || row.modelKey.toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [permissionMatrix, modalPermSearch]);

  const orgEligibleUsers = useMemo(() => {
    const targetOrg = Number(formState.Organization_Id) || effectiveOrgId;
    return usersList.filter((u) => {
      if (u.is_active === false) return false;
      if (targetOrg && u.organizationId && u.organizationId !== targetOrg) return false;
      const q = userSearch.trim().toLowerCase();
      if (!q) return true;
      return `${u.name} ${u.email || ''} ${u.username || ''}`.toLowerCase().includes(q);
    });
  }, [usersList, formState.Organization_Id, effectiveOrgId, userSearch]);

  const filteredRoles = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    const activeOnly = superAdminRolesList.filter((r) => r.is_active);
    if (!q) return activeOnly;
    return activeOnly.filter((r) => r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q));
  }, [superAdminRolesList, roleSearch]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return productsList;
    return productsList.filter((p) => p.name.toLowerCase().includes(q));
  }, [productsList, productSearch]);

  const openCreateModal = () => {
    setEditingGroup(null);
    setFormState(createEmptyForm(effectiveOrgId));
    setUserSearch('');
    setRoleSearch('');
    setProductSearch('');
    setModalPermSearch('');
    setPreviewUserId('');
    setPreviewData(null);
    setModalOpen(true);
  };

  const openEditModal = (group: AccessGroupDetailRecord) => {
    setEditingGroup(group);
    const orgIdVal = resolveFkId(group.Organization_Id) ?? effectiveOrgId;
    setFormState({
      Organization_Id: orgIdVal ? String(orgIdVal) : '',
      Group_Name: group.Group_Name || '',
      Description: group.Description || '',
      Access_Type: group.Access_Type || 'Existing',
      Users: Array.isArray(group.Users) ? group.Users : [],
      Roles: Array.isArray(group.SuperAdmin_Roles) && group.SuperAdmin_Roles.length > 0
        ? group.SuperAdmin_Roles
        : Array.isArray(group.Roles)
          ? group.Roles
          : [],
      Products: Array.isArray(group.Products) ? group.Products : [],
      Permissions: Array.isArray(group.Permissions) ? group.Permissions : [],
      is_active: Boolean(group.is_active),
    });
    setUserSearch('');
    setRoleSearch('');
    setProductSearch('');
    setModalPermSearch('');
    setPreviewUserId('');
    setPreviewData(null);
    setModalOpen(true);
  };

  const toggleIdInList = (
    field: 'Users' | 'Roles' | 'Products' | 'Permissions',
    id: number
  ) => {
    setFormState((prev) => {
      const exists = prev[field].includes(id);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((x) => x !== id) : [...prev[field], id],
      };
    });
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const orgIdNum = Number(formState.Organization_Id) || effectiveOrgId;
    if (!orgIdNum) {
      toast.error('Organization is required');
      return;
    }
    if (!formState.Group_Name.trim()) {
      toast.error('Group Name is required');
      return;
    }
    if (formState.Access_Type === 'Role_Based' && formState.Roles.length === 0) {
      toast.error('Please select at least one Role for Role-Based Access.');
      return;
    }

    const sanitizedSuperAdminRoles = formState.Access_Type === 'Role_Based' ? formState.Roles : [];
    const sanitizedPermissions = formState.Access_Type === 'Custom' ? formState.Permissions : [];

    try {
      if (editingGroup) {
        await updateGroup({
          id: editingGroup.id,
          Organization_Id: orgIdNum,
          Group_Name: formState.Group_Name.trim(),
          Description: formState.Description.trim() || null,
          Access_Type: formState.Access_Type,
          Users: formState.Users,
          Roles: [],
          SuperAdmin_Roles: sanitizedSuperAdminRoles,
          Products: formState.Products,
          Permissions: sanitizedPermissions,
          is_active: formState.is_active,
        }).unwrap();
        toast.success(`Access group "${formState.Group_Name.trim()}" updated`);
      } else {
        const created = await createGroup({
          Organization_Id: orgIdNum,
          Group_Name: formState.Group_Name.trim(),
          Description: formState.Description.trim() || null,
          Access_Type: formState.Access_Type,
          Users: formState.Users,
          Roles: [],
          SuperAdmin_Roles: sanitizedSuperAdminRoles,
          Products: formState.Products,
          Permissions: sanitizedPermissions,
          is_active: formState.is_active,
        }).unwrap();
        toast.success(`Access group "${formState.Group_Name.trim()}" created`);
        if (created?.id) {
          setSelectedId(created.id);
        }
      }
      setModalOpen(false);
      setEditingGroup(null);
      activeListQuery.refetch();
      dashboardQuery.refetch();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save access group'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteGroup(deleteTarget.id).unwrap();
      toast.success(`Deleted "${deleteTarget.Group_Name}"`);
      if (selectedId === deleteTarget.id) {
        setSelectedId(null);
      }
      setDeleteTarget(null);
      activeListQuery.refetch();
      dashboardQuery.refetch();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to delete access group'));
    }
  };

  const directPermSet = useMemo(
    () => new Set(selectedGroup?.Permissions || []),
    [selectedGroup]
  );
  const inheritedPermSet = useMemo(
    () => new Set(selectedGroup?.Inherited_Permission_Ids || []),
    [selectedGroup]
  );
  const totalConfiguredPermCount = useMemo(() => {
    const combined = new Set<number>([
      ...(selectedGroup?.Permissions || []),
      ...(selectedGroup?.Inherited_Permission_Ids || []),
    ]);
    return combined.size;
  }, [selectedGroup]);

  return (
    <UserAccessShell
      activeTab="access-groups"
      title="Access Groups"
      description="Create and manage access groups to organize users and control their permissions efficiently."
    >
      {/* 5 Backend-Driven Dashboard Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiTile
          label="Total Groups"
          value={dashboardQuery.data?.Total_Groups ?? 0}
          icon={Users}
          tone="purple"
        />
        <KpiTile
          label="Active Groups"
          value={dashboardQuery.data?.Active_Groups ?? 0}
          icon={CheckCircle2}
          tone="green"
        />
        <KpiTile
          label="Users in Groups"
          value={dashboardQuery.data?.Users_In_Groups ?? 0}
          icon={UserCheck}
          tone="blue"
        />
        <KpiTile
          label="Avg. Users / Group"
          value={dashboardQuery.data?.Avg_Users_Per_Group ?? 0}
          icon={TrendingUp}
          tone="amber"
        />
        <KpiTile
          label="Groups with Custom Access"
          value={dashboardQuery.data?.Groups_With_Custom_Access ?? 0}
          icon={Settings}
          tone="rose"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left-Side Access Groups Listing */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="h-4 w-4 text-[#6222cc]" /> Access Groups
            </h2>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  activeListQuery.refetch();
                  dashboardQuery.refetch();
                }}
                disabled={activeListQuery.isFetching}
                className="h-8 text-xs px-2.5"
              >
                <RefreshCw
                  className={cn(
                    'h-3.5 w-3.5',
                    activeListQuery.isFetching && 'animate-spin'
                  )}
                />
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={openCreateModal}
                className="h-8 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Create Group
              </Button>
            </div>
          </div>

          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search groups by name or description..."
              className="pl-8 h-9 text-xs bg-slate-50/70"
            />
          </div>

          {activeListQuery.isError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {extractTicketApiError(activeListQuery.error, 'Failed to load access groups')}
              </span>
              <button
                type="button"
                onClick={() => activeListQuery.refetch()}
                className="font-semibold underline cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          <div className="divide-y divide-slate-100">
            <div className="grid grid-cols-12 py-2 px-2 text-[11px] font-semibold text-slate-500 items-center">
              <span className="col-span-6">Group Name</span>
              <span className="col-span-2 text-center">Users</span>
              <span className="col-span-4 text-right">Status & Actions</span>
            </div>

            {activeListQuery.isLoading ? (
              <div className="py-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                <span>Loading access groups...</span>
              </div>
            ) : groups.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                {debouncedSearch
                  ? `No access groups found matching "${debouncedSearch}".`
                  : 'No access groups configured yet. Click "Create Group" to add one.'}
              </div>
            ) : (
              groups.map((g) => {
                const isSelected = selectedGroup?.id === g.id;
                const userCount = g.User_Count ?? g.Users?.length ?? 0;
                return (
                  <div
                    key={g.id}
                    onClick={() => setSelectedId(g.id)}
                    className={cn(
                      'w-full grid grid-cols-12 items-center py-2.5 px-2 text-left text-xs rounded-lg transition-colors cursor-pointer',
                      isSelected ? 'bg-indigo-50/80' : 'hover:bg-slate-50'
                    )}
                  >
                    <div className="col-span-6 flex items-center gap-2 min-w-0 pr-2">
                      <span
                        className={cn(
                          'h-8 w-8 rounded-full flex items-center justify-center shrink-0',
                          isSelected
                            ? 'bg-[#6222cc] text-white'
                            : 'bg-purple-50 text-[#6222cc]'
                        )}
                      >
                        <Users className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">
                          {g.Group_Name}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {g.Description || 'No description'}
                        </div>
                      </div>
                    </div>
                    <div className="col-span-2 text-center font-semibold text-slate-700">
                      {userCount}
                    </div>
                    <div
                      className="col-span-4 flex items-center justify-end gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold',
                          g.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        )}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {g.is_active ? 'Active' : 'Inactive'}
                      </span>
                      <button
                        type="button"
                        title="Edit Group"
                        onClick={() => openEditModal(g)}
                        className="p-1 rounded hover:bg-slate-200/70 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Delete Group"
                        onClick={() => setDeleteTarget(g)}
                        className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Backend Pagination */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            <span>
              Total: <strong className="text-slate-700">{totalCount}</strong> groups (Page{' '}
              {safePage} of {totalPages})
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1 || activeListQuery.isFetching}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="h-7 w-7 rounded-md border border-slate-200 flex items-center justify-center hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 font-semibold text-slate-700">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages || activeListQuery.isFetching}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="h-7 w-7 rounded-md border border-slate-200 flex items-center justify-center hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right-Side Panel: Create / Edit Form OR Group Details */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
          {modalOpen ? (
            <form onSubmit={handleSaveGroup} className="space-y-4 text-xs">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-purple-50 text-[#6222cc] flex items-center justify-center shrink-0">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      {editingGroup
                        ? `Edit Access Group — ${editingGroup.Group_Name}`
                        : 'Create Access Group'}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {editingGroup
                        ? 'Update access group users, roles, products, and permissions.'
                        : 'Configure a new access group with users, roles, products, and permissions.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !isSaving && setModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* 1. Group & Organization Details */}
              <div className="space-y-3">
                <div className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                  1. Group &amp; Organization Details
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Organization *
                    </label>
                    <Input
                      value={resolvedOrgName}
                      readOnly
                      disabled
                      className="w-full h-9 rounded-lg border border-slate-200 bg-slate-100 px-2.5 text-xs text-slate-700 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Group Name *
                    </label>
                    <Input
                      value={formState.Group_Name}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, Group_Name: e.target.value }))
                      }
                      placeholder="e.g. Education Functional Support"
                      className="h-9 text-xs"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Description
                  </label>
                  <Textarea
                    value={formState.Description}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, Description: e.target.value }))
                    }
                    rows={2}
                    placeholder="Describe access scope and responsibilities..."
                    className="text-xs"
                  />
                </div>
              </div>

              {/* 2. Users & Products */}
              <div className="space-y-3 pt-1">
                <div className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                  2. Users &amp; Products
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <MultiSelectDropdown
                    label="Users"
                    placeholder="Select Users"
                    loading={loadingUsers}
                    selectedIds={formState.Users}
                    onToggle={(id) => toggleIdInList('Users', id)}
                    onClear={() => setFormState((s) => ({ ...s, Users: [] }))}
                    options={orgEligibleUsers.map((u) => ({
                      id: u.id,
                      label: u.name,
                      sublabel: u.email || undefined,
                    }))}
                  />

                  <MultiSelectDropdown
                    label="Products"
                    placeholder="Select Products"
                    loading={loadingProducts}
                    selectedIds={formState.Products}
                    onToggle={(id) => toggleIdInList('Products', id)}
                    onClear={() => setFormState((s) => ({ ...s, Products: [] }))}
                    options={filteredProducts.map((p) => ({
                      id: Number(p.id),
                      label: p.name,
                    }))}
                  />
                </div>
              </div>

              {/* 3. Access Configuration */}
              <div className="space-y-3 pt-1">
                <div className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                  3. Access Configuration
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Access Type *
                    </label>
                    <select
                      value={formState.Access_Type}
                      onChange={(e) => {
                        const nextType = e.target.value as AccessGroupAccessType;
                        setFormState((s) => ({
                          ...s,
                          Access_Type: nextType,
                          Roles: nextType === 'Role_Based' ? s.Roles : [],
                          Permissions: nextType === 'Custom' ? s.Permissions : [],
                        }));
                        setPreviewData(null);
                      }}
                      className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                    >
                      <option value="Existing">Existing User Permissions</option>
                      <option value="Role_Based">Role-Based Access</option>
                      <option value="Custom">Custom Access</option>
                    </select>
                  </div>

                  {formState.Access_Type === 'Role_Based' && (
                    <MultiSelectDropdown
                      label="Roles *"
                      placeholder="Select Roles"
                      loading={loadingRoles}
                      selectedIds={formState.Roles}
                      onToggle={(id) => toggleIdInList('Roles', id)}
                      onClear={() => setFormState((s) => ({ ...s, Roles: [] }))}
                      options={filteredRoles.map((r) => ({
                        id: r.id,
                        label: r.name,
                      }))}
                    />
                  )}
                </div>

                {formState.Access_Type === 'Existing' && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/60 px-3.5 py-2.5 text-xs text-blue-900">
                    Members retain their existing individual permissions. This group does not grant additional access.
                  </div>
                )}

                {formState.Access_Type === 'Role_Based' && (
                  <div className="rounded-xl border border-purple-200 bg-purple-50/60 px-3.5 py-2.5 text-xs text-purple-900">
                    Selected role permissions will be granted through this group. Existing individual roles will remain unchanged.
                  </div>
                )}

                {formState.Users.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-700">
                        Effective Access Preview (Non-Destructive)
                      </span>
                      <div className="flex items-center gap-2">
                        <select
                          value={previewUserId}
                          onChange={(e) => {
                            setPreviewUserId(e.target.value);
                            setPreviewData(null);
                          }}
                          className="h-7 px-2 text-[11px] rounded-lg border border-slate-200 bg-white"
                        >
                          <option value="">Select member to preview...</option>
                          {formState.Users.map((uid) => {
                            const u = usersList.find((x) => x.id === uid);
                            return (
                              <option key={uid} value={uid}>
                                {u ? u.name : `User #${uid}`}
                              </option>
                            );
                          })}
                        </select>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={!previewUserId || isPreviewLoading}
                          onClick={async () => {
                            if (!previewUserId) return;
                            try {
                              const res = await previewEffectivePermissions({
                                User_Id: Number(previewUserId),
                                Organization_Id: Number(formState.Organization_Id) || effectiveOrgId || undefined,
                                Group_Id: editingGroup?.id,
                                Access_Type: formState.Access_Type,
                                Roles: formState.Access_Type === 'Role_Based' ? formState.Roles : [],
                                Permissions: formState.Access_Type === 'Custom' ? formState.Permissions : [],
                              }).unwrap();
                              setPreviewData(res);
                            } catch {
                              toast.error('Failed to preview effective access.');
                            }
                          }}
                          className="h-7 text-[11px] rounded-lg"
                        >
                          {isPreviewLoading ? 'Calculating...' : 'Preview'}
                        </Button>
                      </div>
                    </div>
                    {previewData && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1">
                        <div className="bg-white rounded-lg p-2 border border-slate-200">
                          <div className="text-slate-500">Individual Roles</div>
                          <div className="font-semibold text-slate-900 truncate">
                            {previewData.Individual_Roles.join(', ') || 'None'}
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-2 border border-slate-200">
                          <div className="text-slate-500">Individual Perms</div>
                          <div className="font-semibold text-slate-900">
                            {previewData.Individual_Permission_Ids.length}
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-2 border border-slate-200">
                          <div className="text-slate-500">This Group Grant</div>
                          <div className="font-semibold text-purple-700">
                            +{previewData.Proposed_Group_Permission_Ids.length}
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-2 border border-slate-200">
                          <div className="text-slate-500">Final Effective</div>
                          <div className="font-semibold text-emerald-700">
                            {previewData.Effective_Permission_Ids.length}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 4. Product Modules, Features & Permissions (Only for Role_Based or Custom) */}
              {formState.Access_Type !== 'Existing' && (
              <div className="space-y-3 pt-1">
                <div className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                  4. Product Modules, Features &amp; Permissions{' '}
                  {formState.Access_Type === 'Role_Based' ? '(Read-Only Role Inheritance)' : '(Custom Selection)'}
                </div>

                {formState.Products.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-purple-200 bg-purple-50/40 px-4 py-3.5 text-center text-xs text-slate-600">
                    Select a <strong>Product</strong> above to view modules &amp; features.
                  </div>
                ) : (
                  (() => {
                    const q = modalPermSearch.trim().toLowerCase();
                    const visibleModules = productModules.filter((m) => {
                      if (m.Is_Deleted) return false;
                      if (!q) return true;
                      const modName = (m.Module_Name || m.Module_name || '').toLowerCase();
                      const featMatch = (m.features || []).some((f) =>
                        (f.Feature_Name || '').toLowerCase().includes(q)
                      );
                      return modName.includes(q) || featMatch;
                    });

                    // Match permissions by module/feature name or codename
                    const findPermIdsForName = (name: string) => {
                      const clean = name.toLowerCase().replace(/[^a-z0-9]/g, '');
                      if (!clean) return {};
                      const match = permissionMatrix.find((row) => {
                        const rKey = row.modelKey.toLowerCase().replace(/[^a-z0-9]/g, '');
                        return rKey === clean || rKey.includes(clean) || clean.includes(rKey);
                      });
                      return match
                        ? {
                          viewId: match.viewId,
                          addId: match.addId,
                          changeId: match.changeId,
                          deleteId: match.deleteId,
                        }
                        : {};
                    };

                    return (
                      <div className="border border-slate-200 rounded-xl p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800">
                            Modules &amp; Features ({visibleModules.length})
                          </span>
                          <div className="flex items-center gap-2">
                            {(loadingModules || fetchingModules) && (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                            )}
                            <Input
                              value={modalPermSearch}
                              onChange={(e) => setModalPermSearch(e.target.value)}
                              placeholder="Search module or feature..."
                              className="h-7 text-[11px] w-48"
                            />
                          </div>
                        </div>

                        <div className="max-h-52 overflow-y-auto border border-slate-100 rounded-lg">
                          {loadingModules || fetchingModules ? (
                            <div className="p-4 text-center text-[11px] text-slate-500 flex items-center justify-center gap-2">
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                              <span>Loading product modules &amp; features...</span>
                            </div>
                          ) : visibleModules.length === 0 ? (
                            <div className="p-3 text-center text-[11px] text-slate-400">
                              No modules or features found for the selected product.
                            </div>
                          ) : (
                            <table className="w-full text-left text-[11px]">
                              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                                <tr>
                                  <th className="py-1.5 px-2.5">Module / Feature</th>
                                  <th className="py-1.5 px-2 text-center">View</th>
                                  <th className="py-1.5 px-2 text-center">Create</th>
                                  <th className="py-1.5 px-2 text-center">Edit</th>
                                  <th className="py-1.5 px-2 text-center">Delete</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {visibleModules.map((mod) => {
                                  const modName =
                                    mod.Module_Name || mod.Module_name || `Module #${mod.id}`;
                                  const modPerms = findPermIdsForName(modName);
                                  const modIds = [
                                    modPerms.viewId,
                                    modPerms.addId,
                                    modPerms.changeId,
                                    modPerms.deleteId,
                                  ];
                                  const activeFeatures = (mod.features || []).filter(
                                    (f) => f.Is_Active !== false
                                  );

                                  return (
                                    <React.Fragment key={mod.id}>
                                      <tr className="bg-slate-50/40 hover:bg-purple-50/30">
                                        <td className="py-1.5 px-2.5 font-semibold text-slate-900">
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            <span>{modName}</span>
                                            {mod.product_name && (
                                              <span className="px-1.5 py-0.5 rounded bg-purple-50 text-[#6222cc] text-[10px] font-medium">
                                                {mod.product_name}
                                              </span>
                                            )}
                                          </div>
                                        </td>
                                        {modIds.map((permId, idx) => (
                                          <td key={idx} className="py-1.5 px-2 text-center">
                                            {permId ? (
                                              <input
                                                type="checkbox"
                                                disabled={formState.Access_Type === 'Role_Based'}
                                                checked={
                                                  formState.Access_Type === 'Role_Based'
                                                    ? formState.Roles.some((rid) => {
                                                        const r = superAdminRolesList.find((x) => x.id === rid);
                                                        return (r?.permission_codes || []).length > 0 && formState.Permissions.includes(permId);
                                                      })
                                                    : formState.Permissions.includes(permId)
                                                }
                                                onChange={() =>
                                                  toggleIdInList('Permissions', permId)
                                                }
                                                className="h-3.5 w-3.5 rounded border-slate-300 accent-[#6222cc] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                                              />
                                            ) : (
                                              <span className="text-slate-300">—</span>
                                            )}
                                          </td>
                                        ))}
                                      </tr>
                                      {activeFeatures.map((feat) => {
                                        const featName =
                                          feat.Feature_Name || `Feature #${feat.id}`;
                                        const featPerms = findPermIdsForName(featName);
                                        const featIds = [
                                          featPerms.viewId,
                                          featPerms.addId,
                                          featPerms.changeId,
                                          featPerms.deleteId,
                                        ];
                                        return (
                                          <tr
                                            key={`feat-${mod.id}-${feat.id}`}
                                            className="hover:bg-slate-50/70"
                                          >
                                            <td className="py-1.5 pl-6 pr-2.5 text-slate-700">
                                              <span className="text-slate-400 mr-1.5">↳</span>
                                              {featName}
                                            </td>
                                            {featIds.map((permId, idx) => (
                                              <td
                                                key={idx}
                                                className="py-1.5 px-2 text-center"
                                              >
                                                {permId ? (
                                                  <input
                                                    type="checkbox"
                                                    checked={formState.Permissions.includes(
                                                      permId
                                                    )}
                                                    onChange={() =>
                                                      toggleIdInList('Permissions', permId)
                                                    }
                                                    className="h-3.5 w-3.5 rounded border-slate-300 accent-[#6222cc] cursor-pointer"
                                                  />
                                                ) : (
                                                  <span className="text-slate-300">—</span>
                                                )}
                                              </td>
                                            ))}
                                          </tr>
                                        );
                                      })}
                                    </React.Fragment>
                                  );
                                })}
                              </tbody>
                            </table>
                          )}
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
              )}

                <div className="inline-flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-1.5">
                  <span className="font-semibold text-slate-800 text-xs">Active Status</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={formState.is_active}
                    onClick={() =>
                      setFormState((s) => ({ ...s, is_active: !s.is_active }))
                    }
                    className={cn(
                      'relative inline-flex h-4 w-7 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors',
                      formState.is_active ? 'bg-[#6222cc]' : 'bg-slate-300'
                    )}
                  >
                    <span
                      className={cn(
                        'pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow transition',
                        formState.is_active ? 'translate-x-3' : 'translate-x-0'
                      )}
                    />
                  </button>
                </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setModalOpen(false)}
                  disabled={isSaving}
                  className="h-9 px-4 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSaving}
                  className="bg-[#6222cc] hover:bg-[#521cb0] text-white h-9 px-4 text-xs font-semibold"
                >
                  {isSaving
                    ? 'Saving...'
                    : editingGroup
                      ? 'Update Group'
                      : 'Create Group'}
                </Button>
              </div>
            </form>
          ) : !selectedGroup ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Select an Access Group from the list or create a new one to view its details,
              permissions, users, and products.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#6222cc]" /> Group Details
                  {detailQuery.isFetching && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                  )}
                </h2>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEditModal(selectedGroup)}
                    className="h-8 text-xs gap-1 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit Group
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteTarget(selectedGroup)}
                    className="h-8 text-xs gap-1 text-rose-600 border-rose-200 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </Button>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-full bg-purple-50 text-[#6222cc] flex items-center justify-center shrink-0">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      {selectedGroup.Group_Name}
                    </h3>
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-full text-[10px] font-semibold',
                        selectedGroup.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      )}
                    >
                      {selectedGroup.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {selectedGroup.Description || 'No description provided.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2">
                  <Users className="h-4 w-4 text-sky-600" />
                  <div>
                    <div className="text-[10px] text-slate-500">Users</div>
                    <div className="text-sm font-bold text-slate-900">
                      {selectedGroup.User_Count ?? selectedGroup.Users?.length ?? 0}
                    </div>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2">
                  <Shield className="h-4 w-4 text-purple-600" />
                  <div>
                    <div className="text-[10px] text-slate-500">Roles</div>
                    <div className="text-sm font-bold text-slate-900">
                      {selectedGroup.Role_Count ?? selectedGroup.Roles?.length ?? 0}
                    </div>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2">
                  <Layers className="h-4 w-4 text-indigo-600" />
                  <div>
                    <div className="text-[10px] text-slate-500">Products</div>
                    <div className="text-sm font-bold text-slate-900">
                      {selectedGroup.Product_Count ?? selectedGroup.Products?.length ?? 0}
                    </div>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-violet-600" />
                  <div>
                    <div className="text-[10px] text-slate-500">Created On</div>
                    <div className="text-xs font-bold text-slate-900">
                      {formatTicketDateCell(selectedGroup.Created_Date).date}
                    </div>
                  </div>
                </div>
              </div>

              {/* Sub-Tabs */}
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                {[
                  { id: 'permissions', label: `Permissions (${totalConfiguredPermCount})` },
                  {
                    id: 'users',
                    label: `Users (${selectedGroup.Users_Details?.length ??
                      selectedGroup.User_Count ??
                      0
                      })`,
                  },
                  {
                    id: 'products',
                    label: `Products (${selectedGroup.Products_Details?.length ??
                      selectedGroup.Product_Count ??
                      0
                      })`,
                  },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSubTab(t.id as any)}
                    className={cn(
                      'px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer',
                      subTab === t.id
                        ? 'bg-[#6222cc] text-white'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Permissions Tab (Read-Only) */}
              {subTab === 'permissions' && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <Input
                        value={permSearch}
                        onChange={(e) => setPermSearch(e.target.value)}
                        placeholder="Search configured module permissions..."
                        className="pl-8 h-8 text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Lock className="h-3 w-3 text-[#6222cc]" /> Read-only (use Edit Group
                        to modify)
                      </span>
                    </div>
                  </div>

                  {loadingPerms ? (
                    <div className="py-8 text-center text-xs text-slate-500">
                      Loading permissions...
                    </div>
                  ) : filteredDetailPermMatrix.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                      No custom or role-inherited permissions configured for this group yet.
                      Click <strong>Edit Group</strong> to assign roles or permissions.
                    </div>
                  ) : (
                    <div className="overflow-x-auto max-h-[340px] overflow-y-auto border border-slate-100 rounded-xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="sticky top-0 bg-slate-50 z-10">
                          <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                            <th className="py-2.5 px-3">Module / Feature</th>
                            <th className="py-2.5 px-3 text-center">View</th>
                            <th className="py-2.5 px-3 text-center">Create</th>
                            <th className="py-2.5 px-3 text-center">Edit</th>
                            <th className="py-2.5 px-3 text-center">Delete</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredDetailPermMatrix.map((row) => {
                            const ids = [row.viewId, row.addId, row.changeId, row.deleteId];
                            return (
                              <tr key={row.modelKey} className="hover:bg-slate-50/70">
                                <td className="py-2.5 px-3 font-medium text-slate-800">
                                  {row.label}
                                </td>
                                {ids.map((permId, idx) => {
                                  const isDirect = Boolean(
                                    permId && directPermSet.has(permId)
                                  );
                                  const isInherited = Boolean(
                                    permId && inheritedPermSet.has(permId)
                                  );
                                  const checked = isDirect || isInherited;
                                  return (
                                    <td key={idx} className="py-2.5 px-3 text-center">
                                      {permId ? (
                                        <span
                                          title={
                                            isDirect && isInherited
                                              ? 'Direct + Role Inherited'
                                              : isInherited
                                                ? 'Inherited from Role'
                                                : isDirect
                                                  ? 'Direct Group Permission'
                                                  : 'Not Granted'
                                          }
                                          className={cn(
                                            'inline-flex h-4 w-4 rounded border items-center justify-center',
                                            isDirect
                                              ? 'bg-[#6222cc] border-[#6222cc] text-white'
                                              : isInherited
                                                ? 'bg-purple-100 border-purple-300 text-[#6222cc]'
                                                : 'border-slate-300 bg-white'
                                          )}
                                        >
                                          {checked && <Check className="h-3 w-3" />}
                                        </span>
                                      ) : (
                                        <span className="text-slate-300">—</span>
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Users Tab */}
              {subTab === 'users' && (
                <div className="overflow-x-auto border border-slate-100 rounded-xl">
                  {!selectedGroup.Users_Details ||
                    selectedGroup.Users_Details.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      No users assigned to this Access Group.
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                        <tr>
                          <th className="py-2.5 px-3">Employee Name</th>
                          <th className="py-2.5 px-3">Email</th>
                          <th className="py-2.5 px-3">Role / Designation</th>
                          <th className="py-2.5 px-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedGroup.Users_Details.map((u) => (
                          <tr key={u.id} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-3 font-semibold text-slate-900">
                              {u.Name}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              {u.Email || '—'}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              {u.Role_Name || '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <span
                                className={cn(
                                  'px-2 py-0.5 rounded-full text-[10px] font-semibold',
                                  u.is_active
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-slate-100 text-slate-600'
                                )}
                              >
                                {u.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* Products Tab */}
              {subTab === 'products' && (
                <div className="overflow-x-auto border border-slate-100 rounded-xl">
                  {!selectedGroup.Products_Details ||
                    selectedGroup.Products_Details.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      No products associated with this Access Group.
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                        <tr>
                          <th className="py-2.5 px-3">Product Name</th>
                          <th className="py-2.5 px-3">Product Code</th>
                          <th className="py-2.5 px-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedGroup.Products_Details.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-3 font-semibold text-slate-900">
                              {p.Product_Name}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              {p.Product_Code || '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <span
                                className={cn(
                                  'px-2 py-0.5 rounded-full text-[10px] font-semibold',
                                  p.is_active
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-slate-100 text-slate-600'
                                )}
                              >
                                {p.Status || (p.is_active ? 'Active' : 'Inactive')}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
        title="Delete Access Group"
        description={`Are you sure you want to delete access group "${deleteTarget?.Group_Name}"?`}
      />
    </UserAccessShell>
  );
}
