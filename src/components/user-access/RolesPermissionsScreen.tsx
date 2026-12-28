'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  CheckCircle2,
  UserCheck,
  KeyRound,
  Layers,
  Search,
  Plus,
  Copy,
  Pencil,
  Trash2,
  ChevronRight,
  Shield,
  TrendingUp,
  Wrench,
  Headphones,
  Wallet,
  Crown,
  Loader2,
  RefreshCw,
  AlertCircle,
  Check,
  X,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useTicketIdentity } from '@/components/ticket-management/ticketUiHelpers';
import {
  extractTicketApiError,
  useGetTicketSupportUsersQuery,
} from '@/service/api/ticketManagementApi';
import {
  PermissionOptionRecord,
  useGetAccessPermissionsListQuery,
} from '@/service/api/accessGroupsApi';
import {
  BackendRoleRecord,
  useCreateRoleMutation,
  useDeleteRoleMutation,
  useGetRolesListQuery,
  useUpdateRoleMutation,
} from '@/service/api/rolesPermissionsApi';

interface ModulePermRow {
  modelKey: string;
  label: string;
  viewId?: number;
  addId?: number;
  changeId?: number;
  deleteId?: number;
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
    let action: 'view' | 'add' | 'change' | 'delete' | null = null;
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

const roleIcon = (role: string) => {
  const low = role.toLowerCase();
  if (low.includes('super') || low.includes('ceo')) return Crown;
  if (low.includes('product')) return Layers;
  if (low.includes('sales')) return TrendingUp;
  if (low.includes('implementation')) return Wrench;
  if (low.includes('support')) return Headphones;
  if (low.includes('finance')) return Wallet;
  return Shield;
};

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function RolesPermissionsScreen() {
  const { currentUserId, currentOrgId } = useTicketIdentity();
  const companyId = currentOrgId ?? 1;
  const actorId = currentUserId ?? 1;

  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [rightTab, setRightTab] = useState<'permissions' | 'users' | 'details'>('permissions');
  const [permSearch, setPermSearch] = useState('');

  // Create / Edit inline panel state (matching old Roles Permission screen)
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [editingRole, setEditingRole] = useState<BackendRoleRecord | null>(null);
  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [roleNameError, setRoleNameError] = useState('');
  const [selectedPermIds, setSelectedPermIds] = useState<number[]>([]);
  const [formPermSearch, setFormPermSearch] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<BackendRoleRecord | null>(null);

  // Backend Queries
  const rolesQuery = useGetRolesListQuery();
  const permissionsQuery = useGetAccessPermissionsListQuery();
  const usersQuery = useGetTicketSupportUsersQuery();

  const [createRole, { isLoading: isCreating }] = useCreateRoleMutation();
  const [updateRole, { isLoading: isUpdating }] = useUpdateRoleMutation();
  const [deleteRole, { isLoading: isDeleting }] = useDeleteRoleMutation();
  const isSaving = isCreating || isUpdating;

  const roles = useMemo(() => {
    return (rolesQuery.data || []).filter((r) => !r.Is_Deleted);
  }, [rolesQuery.data]);

  const permissionsList = permissionsQuery.data || [];
  const allUsers = usersQuery.data || [];

  const permissionMatrix = useMemo(
    () => buildPermissionMatrix(permissionsList),
    [permissionsList]
  );

  // Map roleId -> assigned users
  const usersByRoleId = useMemo(() => {
    const map = new Map<number, typeof allUsers>();
    allUsers.forEach((u) => {
      const groups = (u as any).groups;
      if (Array.isArray(groups)) {
        groups.forEach((gid: number) => {
          const arr = map.get(gid) || [];
          arr.push(u);
          map.set(gid, arr);
        });
      }
    });
    return map;
  }, [allUsers]);

  const totalAssignedUsers = useMemo(() => {
    const ids = new Set<number>();
    allUsers.forEach((u) => {
      const groups = (u as any).groups;
      if (Array.isArray(groups) && groups.length > 0) {
        ids.add(u.id);
      }
    });
    return ids.size;
  }, [allUsers]);

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter((r) => {
      const name = (r.Role_Name || r.name || '').toLowerCase();
      const code = (r.Role_Id || '').toLowerCase();
      const desc = (r.Description || '').toLowerCase();
      return name.includes(q) || code.includes(q) || desc.includes(q);
    });
  }, [roles, search]);

  useEffect(() => {
    if (roles.length === 0) {
      setSelectedRoleId(null);
      return;
    }
    if (!selectedRoleId || !roles.some((r) => r.id === selectedRoleId)) {
      setSelectedRoleId(roles[0].id);
    }
  }, [roles, selectedRoleId]);

  const activeRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) || roles[0] || null,
    [roles, selectedRoleId]
  );

  const activeRolePermSet = useMemo(
    () => new Set(activeRole?.permissions || []),
    [activeRole]
  );

  const filteredViewPermMatrix = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    return permissionMatrix.filter((row) => {
      const hasAny =
        (row.viewId && activeRolePermSet.has(row.viewId)) ||
        (row.addId && activeRolePermSet.has(row.addId)) ||
        (row.changeId && activeRolePermSet.has(row.changeId)) ||
        (row.deleteId && activeRolePermSet.has(row.deleteId));
      if (q) {
        return row.label.toLowerCase().includes(q) || row.modelKey.toLowerCase().includes(q);
      }
      return Boolean(hasAny);
    });
  }, [permissionMatrix, permSearch, activeRolePermSet]);

  const filteredFormPermMatrix = useMemo(() => {
    const q = formPermSearch.trim().toLowerCase();
    if (!q) return permissionMatrix;
    return permissionMatrix.filter(
      (row) => row.label.toLowerCase().includes(q) || row.modelKey.toLowerCase().includes(q)
    );
  }, [permissionMatrix, formPermSearch]);

  const openCreateForm = () => {
    setFormMode('create');
    setEditingRole(null);
    setRoleName('');
    setRoleDesc('');
    setRoleNameError('');
    setSelectedPermIds([]);
    setFormPermSearch('');
  };

  const openEditForm = (role: BackendRoleRecord) => {
    setFormMode('edit');
    setEditingRole(role);
    setRoleName(role.Role_Name || role.name || '');
    setRoleDesc(role.Description || role.Role_Description || '');
    setRoleNameError('');
    setSelectedPermIds(Array.isArray(role.permissions) ? [...role.permissions] : []);
    setFormPermSearch('');
  };

  const openDuplicateForm = (role: BackendRoleRecord) => {
    setFormMode('create');
    setEditingRole(null);
    setRoleName(`${role.Role_Name || role.name} Copy`);
    setRoleDesc(role.Description || role.Role_Description || '');
    setRoleNameError('');
    setSelectedPermIds(Array.isArray(role.permissions) ? [...role.permissions] : []);
    setFormPermSearch('');
  };

  const togglePermId = (id: number) => {
    setSelectedPermIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleRowPerms = (row: ModulePermRow) => {
    const rowIds = [row.viewId, row.addId, row.changeId, row.deleteId].filter(
      (id): id is number => typeof id === 'number'
    );
    if (rowIds.length === 0) return;
    const allChecked = rowIds.every((id) => selectedPermIds.includes(id));
    setSelectedPermIds((prev) => {
      if (allChecked) {
        return prev.filter((id) => !rowIds.includes(id));
      }
      const next = new Set(prev);
      rowIds.forEach((id) => next.add(id));
      return Array.from(next);
    });
  };

  const toggleAllVisiblePerms = () => {
    const allVisibleIds = filteredFormPermMatrix.flatMap((row) =>
      [row.viewId, row.addId, row.changeId, row.deleteId].filter(
        (id): id is number => typeof id === 'number'
      )
    );
    if (allVisibleIds.length === 0) return;
    const allChecked = allVisibleIds.every((id) => selectedPermIds.includes(id));
    setSelectedPermIds((prev) => {
      if (allChecked) {
        const drop = new Set(allVisibleIds);
        return prev.filter((id) => !drop.has(id));
      }
      const next = new Set(prev);
      allVisibleIds.forEach((id) => next.add(id));
      return Array.from(next);
    });
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = roleName.trim();
    if (!trimmedName) {
      setRoleNameError('Role name is required');
      return;
    }
    setRoleNameError('');
    const today = todayIsoDate();

    try {
      if (formMode === 'edit' && editingRole) {
        const updated = await updateRole({
          id: editingRole.id,
          Role_Id: editingRole.Role_Id,
          name: trimmedName,
          Role_Name: trimmedName,
          Role_Description: roleDesc.trim(),
          Description: roleDesc.trim(),
          permissions: selectedPermIds,
          FormNames: editingRole.FormNames || [],
          Modelname: editingRole.Modelname || [],
          RolePermissions: editingRole.RolePermissions || [],
          FormPermissions: editingRole.FormPermissions || [],
          Company_Id: editingRole.Company_Id || companyId,
          Created_By: editingRole.Created_By || actorId,
          Updated_By: actorId,
          Updated_Date: today,
        }).unwrap();
        toast.success(`Role "${trimmedName}" updated successfully`);
        if (updated?.id) setSelectedRoleId(updated.id);
      } else {
        const created = await createRole({
          name: trimmedName,
          Role_Name: trimmedName,
          Description: roleDesc.trim(),
          permissions: selectedPermIds,
          Company_Id: companyId,
          Created_By: actorId,
          Updated_By: actorId,
          Created_Date: today,
          Updated_Date: today,
        }).unwrap();
        toast.success(`Role "${trimmedName}" created successfully`);
        if (created?.id) setSelectedRoleId(created.id);
      }
      setFormMode(null);
      setEditingRole(null);
      rolesQuery.refetch();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save role'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteRole(deleteTarget.Role_Id).unwrap();
      toast.success(`Deleted role "${deleteTarget.Role_Name || deleteTarget.name}"`);
      if (selectedRoleId === deleteTarget.id) {
        setSelectedRoleId(null);
      }
      setDeleteTarget(null);
      rolesQuery.refetch();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to delete role'));
    }
  };

  const allVisibleIds = useMemo(
    () =>
      filteredFormPermMatrix.flatMap((row) =>
        [row.viewId, row.addId, row.changeId, row.deleteId].filter(
          (id): id is number => typeof id === 'number'
        )
      ),
    [filteredFormPermMatrix]
  );
  const allVisibleSelected =
    allVisibleIds.length > 0 && allVisibleIds.every((id) => selectedPermIds.includes(id));

  return (
    <UserAccessShell
      activeTab="roles-permissions"
      title="Roles & Permissions"
      description="Define roles, manage permissions, and control user access to modules, features and data."
    >
      {/* 5 Live Backend KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiTile label="Total Roles" value={roles.length} icon={Users} tone="purple" />
        <KpiTile label="Active Roles" value={roles.length} icon={CheckCircle2} tone="green" />
        <KpiTile label="Users Assigned" value={totalAssignedUsers} icon={UserCheck} tone="amber" />
        <KpiTile label="Total Permissions" value={permissionsList.length} icon={KeyRound} tone="blue" />
        <KpiTile label="Modules Covered" value={permissionMatrix.length} icon={Layers} tone="rose" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Role List */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">Roles ({roles.length})</h2>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => rolesQuery.refetch()}
                disabled={rolesQuery.isFetching}
                className="h-8 text-xs px-2.5"
              >
                <RefreshCw
                  className={cn('h-3.5 w-3.5', rolesQuery.isFetching && 'animate-spin')}
                />
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={openCreateForm}
                className="h-8 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Role
              </Button>
            </div>
          </div>

          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search roles..."
              className="pl-8 h-9 text-xs bg-slate-50/70"
            />
          </div>

          {rolesQuery.isError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {extractTicketApiError(rolesQuery.error, 'Failed to load roles')}
              </span>
              <button
                type="button"
                onClick={() => rolesQuery.refetch()}
                className="font-semibold underline cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          <div className="divide-y divide-slate-100">
            <div className="grid grid-cols-12 py-2 px-2 text-[11px] font-semibold text-slate-500">
              <span className="col-span-6">Role Name</span>
              <span className="col-span-2 text-center">Users</span>
              <span className="col-span-4 text-right">Status</span>
            </div>
            {rolesQuery.isLoading ? (
              <div className="py-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                <span>Loading roles...</span>
              </div>
            ) : filteredRoles.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No roles found.
              </div>
            ) : (
              filteredRoles.map((role) => {
                const roleLabel = role.Role_Name || role.name;
                const Icon = roleIcon(roleLabel);
                const isSelected = activeRole?.id === role.id && !formMode;
                const assignedCount = (usersByRoleId.get(role.id) || []).length;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => {
                      setFormMode(null);
                      setSelectedRoleId(role.id);
                    }}
                    className={cn(
                      'w-full grid grid-cols-12 items-center py-2.5 px-2 text-left text-xs rounded-lg transition-colors cursor-pointer',
                      isSelected ? 'bg-indigo-50/80 text-indigo-950' : 'hover:bg-slate-50'
                    )}
                  >
                    <span className="col-span-6 flex items-center gap-2 font-semibold truncate">
                      <Icon className="h-4 w-4 text-[#6222cc] shrink-0" />
                      <span className="truncate">{roleLabel}</span>
                    </span>
                    <span className="col-span-2 text-center font-semibold text-slate-700">
                      {assignedCount}
                    </span>
                    <span className="col-span-4 flex items-center justify-end gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                        <CheckCircle2 className="h-3 w-3" /> Active
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Panel: Create/Edit Role OR Role Details & Matrix */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
          {formMode ? (
            <form onSubmit={handleSaveRole} className="space-y-4 text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-[#6222cc]">
                    {formMode === 'edit'
                      ? `Edit Role — ${editingRole?.Role_Name || editingRole?.name}`
                      : 'Roles Permission'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Enter role name and select module permissions ({selectedPermIds.length}{' '}
                    selected)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => !isSaving && setFormMode(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Role Name <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={roleName}
                    onChange={(e) => {
                      setRoleName(e.target.value);
                      if (e.target.value.trim()) setRoleNameError('');
                    }}
                    placeholder="Enter Role Name"
                    className={cn('h-9 text-xs', roleNameError && 'border-rose-500')}
                  />
                  {roleNameError && (
                    <p className="text-[11px] text-rose-600 mt-1">{roleNameError}</p>
                  )}
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Description
                  </label>
                  <Input
                    value={roleDesc}
                    onChange={(e) => setRoleDesc(e.target.value)}
                    placeholder="Enter role description..."
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-800">
                    Module Permissions -{' '}
                    {formMode === 'edit' ? roleName || 'Edit Role' : 'New Role'}
                  </span>
                  <Input
                    value={formPermSearch}
                    onChange={(e) => setFormPermSearch(e.target.value)}
                    placeholder="Search module / form..."
                    className="h-8 text-xs w-56"
                  />
                </div>

                <div className="overflow-x-auto max-h-[380px] overflow-y-auto border border-slate-200 rounded-xl">
                  {permissionsQuery.isLoading ? (
                    <div className="py-10 text-center text-xs text-slate-500">
                      Loading permissions...
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-slate-50 z-10 border-b border-slate-200 text-slate-700 font-semibold text-[11px]">
                        <tr>
                          <th className="py-2.5 px-3">
                            <label className="inline-flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={allVisibleSelected}
                                onChange={toggleAllVisiblePerms}
                                className="h-4 w-4 rounded border-slate-300 accent-[#6222cc] cursor-pointer"
                              />
                              <span>Module / Form</span>
                            </label>
                          </th>
                          <th className="py-2.5 px-3 text-center">View</th>
                          <th className="py-2.5 px-3 text-center">Create</th>
                          <th className="py-2.5 px-3 text-center">Edit</th>
                          <th className="py-2.5 px-3 text-center">Delete</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredFormPermMatrix.map((row) => {
                          const rowIds = [
                            row.viewId,
                            row.addId,
                            row.changeId,
                            row.deleteId,
                          ].filter((id): id is number => typeof id === 'number');
                          const rowChecked =
                            rowIds.length > 0 &&
                            rowIds.every((id) => selectedPermIds.includes(id));

                          return (
                            <tr key={row.modelKey} className="hover:bg-slate-50/70">
                              <td className="py-2.5 px-3 font-medium text-slate-800">
                                <label className="inline-flex items-center gap-2 cursor-pointer">
                                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                                  <input
                                    type="checkbox"
                                    checked={rowChecked}
                                    onChange={() => toggleRowPerms(row)}
                                    className="h-4 w-4 rounded border-slate-300 accent-[#6222cc] cursor-pointer"
                                  />
                                  <span>{row.label}</span>
                                </label>
                              </td>
                              {[row.viewId, row.addId, row.changeId, row.deleteId].map(
                                (permId, idx) => (
                                  <td key={idx} className="py-2.5 px-3 text-center">
                                    {permId ? (
                                      <input
                                        type="checkbox"
                                        checked={selectedPermIds.includes(permId)}
                                        onChange={() => togglePermId(permId)}
                                        className="h-4 w-4 rounded border-slate-300 accent-[#6222cc] cursor-pointer"
                                      />
                                    ) : (
                                      <span className="text-slate-300">—</span>
                                    )}
                                  </td>
                                )
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFormMode(null)}
                  disabled={isSaving}
                  className="h-9 px-4 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSaving}
                  className="h-9 px-5 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold cursor-pointer"
                >
                  {isSaving
                    ? 'Saving...'
                    : formMode === 'edit'
                      ? 'Update Role'
                      : 'Create Role'}
                </Button>
              </div>
            </form>
          ) : !activeRole ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Select a role from the list or click &ldquo;+ Add Role&rdquo; to create a new role.
            </div>
          ) : (
            (() => {
              const activeLabel = activeRole.Role_Name || activeRole.name;
              const ActiveIcon = roleIcon(activeLabel);
              const assignedUsers = usersByRoleId.get(activeRole.id) || [];
              return (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-indigo-50 text-[#6222cc] flex items-center justify-center">
                        <ActiveIcon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">{activeLabel}</h3>
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                            {activeRole.Role_Id}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {activeRole.Description ||
                            activeRole.Role_Description ||
                            'No description provided.'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openDuplicateForm(activeRole)}
                        className="h-8 text-xs gap-1 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" /> Duplicate
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEditForm(activeRole)}
                        className="h-8 text-xs gap-1 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteTarget(activeRole)}
                        className="h-8 text-xs gap-1 text-rose-600 border-rose-200 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </Button>
                    </div>
                  </div>

                  {/* Sub Tabs */}
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    {[
                      {
                        id: 'permissions',
                        label: `Permissions (${activeRole.permissions?.length ?? 0})`,
                      },
                      { id: 'users', label: `Assigned Users (${assignedUsers.length})` },
                      { id: 'details', label: 'Role Details' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setRightTab(t.id as any)}
                        className={cn(
                          'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
                          rightTab === t.id
                            ? 'bg-[#6222cc] text-white'
                            : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                        )}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {rightTab === 'permissions' && (
                    <div className="space-y-2.5">
                      <div className="relative max-w-xs">
                        <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <Input
                          value={permSearch}
                          onChange={(e) => setPermSearch(e.target.value)}
                          placeholder="Search configured permissions..."
                          className="pl-8 h-8 text-xs"
                        />
                      </div>
                      {permissionsQuery.isLoading ? (
                        <div className="py-8 text-center text-xs text-slate-500">
                          Loading permissions...
                        </div>
                      ) : filteredViewPermMatrix.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                          No permissions assigned to this role. Click <strong>Edit</strong> to
                          configure permissions.
                        </div>
                      ) : (
                        <div className="overflow-x-auto max-h-[380px] overflow-y-auto border border-slate-100 rounded-xl">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead className="sticky top-0 bg-slate-50 z-10 border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                              <tr>
                                <th className="py-2.5 px-3">Module / Form</th>
                                <th className="py-2.5 px-3 text-center">View</th>
                                <th className="py-2.5 px-3 text-center">Create</th>
                                <th className="py-2.5 px-3 text-center">Edit</th>
                                <th className="py-2.5 px-3 text-center">Delete</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {filteredViewPermMatrix.map((row) => (
                                <tr key={row.modelKey} className="hover:bg-slate-50/70">
                                  <td className="py-2.5 px-3 font-medium text-slate-800">
                                    {row.label}
                                  </td>
                                  {[row.viewId, row.addId, row.changeId, row.deleteId].map(
                                    (permId, idx) => {
                                      const checked = Boolean(
                                        permId && activeRolePermSet.has(permId)
                                      );
                                      return (
                                        <td key={idx} className="py-2.5 px-3 text-center">
                                          {permId ? (
                                            <span
                                              className={cn(
                                                'inline-flex h-4 w-4 rounded border items-center justify-center',
                                                checked
                                                  ? 'bg-[#6222cc] border-[#6222cc] text-white'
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
                                    }
                                  )}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {rightTab === 'users' && (
                    <div className="overflow-x-auto border border-slate-100 rounded-xl">
                      {assignedUsers.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                          No users currently assigned to <strong>{activeLabel}</strong>.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                            <tr>
                              <th className="py-2.5 px-3">Name</th>
                              <th className="py-2.5 px-3">Email</th>
                              <th className="py-2.5 px-3 text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {assignedUsers.map((u) => (
                              <tr key={u.id} className="hover:bg-slate-50/70">
                                <td className="py-2.5 px-3 font-semibold text-slate-900">
                                  {u.name}
                                </td>
                                <td className="py-2.5 px-3 text-slate-600">
                                  {u.email || '—'}
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <span
                                    className={cn(
                                      'px-2 py-0.5 rounded-full text-[10px] font-semibold',
                                      u.is_active !== false
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : 'bg-slate-100 text-slate-600'
                                    )}
                                  >
                                    {u.is_active !== false ? 'Active' : 'Inactive'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                  {rightTab === 'details' && (
                    <div className="grid grid-cols-2 gap-3 text-xs p-4 bg-slate-50 rounded-xl border border-slate-200/80">
                      <div>
                        <span className="text-slate-500">Role ID:</span>{' '}
                        <strong className="text-slate-900">{activeRole.Role_Id}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Role Name:</span>{' '}
                        <strong className="text-slate-900">{activeLabel}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Created Date:</span>{' '}
                        <strong className="text-slate-900">
                          {activeRole.Created_Date || '—'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Updated Date:</span>{' '}
                        <strong className="text-slate-900">
                          {activeRole.Updated_Date || '—'}
                        </strong>
                      </div>
                      <div className="col-span-2">
                        <span className="text-slate-500">Description:</span>{' '}
                        <span className="text-slate-800">
                          {activeRole.Description ||
                            activeRole.Role_Description ||
                            'No description provided.'}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              );
            })()
          )}
        </div>
      </div>

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
        title="Delete Role"
        description={`Are you sure you want to delete role "${
          deleteTarget?.Role_Name || deleteTarget?.name
        }"?`}
      />
    </UserAccessShell>
  );
}
