'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Edit2,
  FileText,
  Folder,
  KeyRound,
  Layers,
  Loader2,
  Plus,
  Save,
  Search,
  Settings2,
  Shield,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { SuperAdminMenuSetupPanel } from './SuperAdminMenuSetupPanel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { cn } from '@/lib/utils';
import { extractTicketApiError } from '@/service/api/ticketManagementApi';
import {
  SuperAdminMenuTreeNode,
  SuperAdminRoleRecord,
  useCreateSuperAdminRoleMutation,
  useDeleteSuperAdminRoleMutation,
  useGetSuperAdminMenuTreeQuery,
  useGetSuperAdminRolesQuery,
  useSaveSuperAdminRolePermissionsMutation,
  useSeedSuperAdminMenusMutation,
  useUpdateSuperAdminRoleMutation,
} from '@/service/api/superAdminMenuRoleApi';

type ScreenMode = 'roles' | 'menu_setup';
type RightPanelMode = 'view' | 'create' | 'edit';
type ActionKey = 'view' | 'create' | 'edit' | 'delete';
const ACTIONS: ActionKey[] = ['view', 'create', 'edit', 'delete'];

function flattenMenuTree(
  nodes: SuperAdminMenuTreeNode[],
  depth = 0,
): Array<{ node: SuperAdminMenuTreeNode; depth: number }> {
  const result: Array<{ node: SuperAdminMenuTreeNode; depth: number }> = [];
  for (const n of nodes) {
    result.push({ node: n, depth });
    if (n.children && n.children.length > 0) {
      result.push(...flattenMenuTree(n.children, depth + 1));
    }
  }
  return result;
}

export function RolesPermissionsScreen() {
  const [screenMode, setScreenMode] = useState<ScreenMode>('roles');
  const [rightMode, setRightMode] = useState<RightPanelMode>('view');
  const [viewSubTab, setViewSubTab] = useState<'overview' | 'permissions'>('overview');
  const [roleSearch, setRoleSearch] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [menuSearch, setMenuSearch] = useState('');
  const [selectedPermCodes, setSelectedPermCodes] = useState<string[]>([]);

  // Inline Create / Edit Role form state
  const [editingRole, setEditingRole] = useState<SuperAdminRoleRecord | null>(null);
  const [roleForm, setRoleForm] = useState({
    name: '',
    code: '',
    description: '',
    is_active: true,
    permission_codes: [] as string[],
  });
  const [deleteTarget, setDeleteTarget] = useState<SuperAdminRoleRecord | null>(null);

  const { data: roles = [], isLoading: isRolesLoading } = useGetSuperAdminRolesQuery({
    search: roleSearch.trim() || undefined,
  });

  const { data: menuTree = [], isLoading: isMenuLoading } = useGetSuperAdminMenuTreeQuery({
    is_active: true,
  });

  const [createRole, { isLoading: isCreatingRole }] = useCreateSuperAdminRoleMutation();
  const [updateRole, { isLoading: isUpdatingRole }] = useUpdateSuperAdminRoleMutation();
  const [deleteRole, { isLoading: isDeletingRole }] = useDeleteSuperAdminRoleMutation();
  const [saveRolePermissions, { isLoading: isSavingPerms }] = useSaveSuperAdminRolePermissionsMutation();
  const [seedMenus, { isLoading: isSeeding }] = useSeedSuperAdminMenusMutation();

  useEffect(() => {
    if (roles.length === 0) {
      setSelectedRoleId(null);
      return;
    }
    const exists = roles.some((r) => r.id === selectedRoleId);
    if (!selectedRoleId || !exists) {
      setSelectedRoleId(roles[0].id);
    }
  }, [roles, selectedRoleId]);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) || null,
    [roles, selectedRoleId],
  );

  useEffect(() => {
    if (!selectedRole) {
      setSelectedPermCodes([]);
      return;
    }
    setSelectedPermCodes(selectedRole.permission_codes || []);
  }, [selectedRole]);

  const flatMenus = useMemo(() => flattenMenuTree(menuTree), [menuTree]);
  const visibleFlatMenus = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return flatMenus;
    return flatMenus.filter(
      ({ node }) =>
        node.name.toLowerCase().includes(q) ||
        node.code.toLowerCase().includes(q) ||
        (node.route && node.route.toLowerCase().includes(q)),
    );
  }, [flatMenus, menuSearch]);

  const allPossibleCodes = useMemo(() => {
    const codes: string[] = [];
    for (const { node } of flatMenus) {
      for (const act of ACTIONS) {
        codes.push(`${node.code}:${act}`);
      }
    }
    return codes;
  }, [flatMenus]);

  const activePermList = rightMode === 'view' ? selectedPermCodes : roleForm.permission_codes;

  const setActivePermList = (updater: (prev: string[]) => string[]) => {
    if (rightMode === 'view') {
      setSelectedPermCodes(updater);
    } else {
      setRoleForm((f) => ({ ...f, permission_codes: updater(f.permission_codes) }));
    }
  };

  const togglePermCode = (code: string) => {
    setActivePermList((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const toggleRowAll = (menuCode: string) => {
    const rowCodes = ACTIONS.map((a) => `${menuCode}:${a}`);
    const allChecked = rowCodes.every((c) => activePermList.includes(c));
    setActivePermList((prev) =>
      allChecked
        ? prev.filter((c) => !rowCodes.includes(c))
        : Array.from(new Set([...prev, ...rowCodes])),
    );
  };

  const startCreateRole = () => {
    setEditingRole(null);
    setRoleForm({ name: '', code: '', description: '', is_active: true, permission_codes: [] });
    setMenuSearch('');
    setRightMode('create');
  };

  const startEditRole = (role: SuperAdminRoleRecord) => {
    setSelectedRoleId(role.id);
    setEditingRole(role);
    setRoleForm({
      name: role.name,
      code: role.code,
      description: role.description || '',
      is_active: role.is_active,
      permission_codes: role.permission_codes || [],
    });
    setMenuSearch('');
    setRightMode('edit');
  };

  const handleSelectRole = (role: SuperAdminRoleRecord) => {
    setSelectedRoleId(role.id);
    setRightMode('view');
    setEditingRole(null);
  };

  const handleDuplicateRole = async (role: SuperAdminRoleRecord) => {
    try {
      const created = await createRole({
        name: `${role.name} (Copy)`,
        description: role.description || '',
        is_active: role.is_active,
        permission_codes: role.permission_codes || [],
      }).unwrap();
      toast.success(`Role duplicated as "${created.name}".`);
      setSelectedRoleId(created.id);
      setRightMode('view');
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to duplicate role.'));
    }
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleForm.name.trim()) {
      toast.error('Role Name is required.');
      return;
    }
    try {
      if (rightMode === 'edit' && editingRole) {
        const updated = await updateRole({
          id: editingRole.id,
          name: roleForm.name.trim(),
          code: roleForm.code.trim() || undefined,
          description: roleForm.description.trim() || undefined,
          is_active: roleForm.is_active,
          permission_codes: roleForm.permission_codes,
        }).unwrap();
        toast.success('Role and permissions updated.');
        setSelectedRoleId(updated.id);
      } else {
        const created = await createRole({
          name: roleForm.name.trim(),
          code: roleForm.code.trim() || undefined,
          description: roleForm.description.trim() || undefined,
          is_active: roleForm.is_active,
          permission_codes: roleForm.permission_codes,
        }).unwrap();
        toast.success('Role and permissions created.');
        setSelectedRoleId(created.id);
      }
      setRightMode('view');
      setEditingRole(null);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save role.'));
    }
  };

  const handleConfirmDeleteRole = async () => {
    if (!deleteTarget) return;
    try {
      await deleteRole(deleteTarget.id).unwrap();
      toast.success('Role deleted.');
      if (editingRole?.id === deleteTarget.id) {
        setRightMode('view');
        setEditingRole(null);
      }
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to delete role.'));
    }
  };

  const handleSaveViewPermissions = async () => {
    if (!selectedRole) return;
    try {
      await saveRolePermissions({
        role_id: selectedRole.id,
        permission_codes: selectedPermCodes,
      }).unwrap();
      toast.success(`Permissions saved for "${selectedRole.name}".`);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save permissions.'));
    }
  };

  const activeRolesCount = useMemo(() => roles.filter((r) => r.is_active).length, [roles]);
  const totalMenuNodes = flatMenus.length;

  return (
    <UserAccessShell
      activeTab="roles-permissions"
      title="Roles & Permissions"
      description="Configure SuperAdmin Modules, Sub Modules & Forms, and assign role-based permissions."
    >
      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <KpiTile
          label="Total Roles"
          value={isRolesLoading ? '...' : String(roles.length)}
          icon={Shield}
          tone="purple"
        />
        <KpiTile
          label="Active Roles"
          value={isRolesLoading ? '...' : String(activeRolesCount)}
          icon={CheckCircle2}
          tone="green"
        />
        <KpiTile
          label="Selected Role Perms"
          value={String(activePermList.length)}
          icon={KeyRound}
          tone="amber"
        />
        <KpiTile
          label="Configured Menus"
          value={isMenuLoading ? '...' : String(totalMenuNodes)}
          icon={Layers}
          tone="blue"
        />
        <KpiTile
          label="Top Modules"
          value={isMenuLoading ? '...' : String(menuTree.length)}
          icon={Users}
          tone="rose"
        />
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200/80 p-2 shadow-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScreenMode('roles')}
            className={cn(
              'inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors',
              screenMode === 'roles'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100',
            )}
          >
            <Shield className="w-3.5 h-3.5" />
            Roles &amp; Permissions
          </button>
          <button
            type="button"
            onClick={() => setScreenMode('menu_setup')}
            className={cn(
              'inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors',
              screenMode === 'menu_setup'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100',
            )}
          >
            <Settings2 className="w-3.5 h-3.5" />
            Menu &amp; Module Setup
          </button>
        </div>
      </div>

      {screenMode === 'menu_setup' ? (
        <SuperAdminMenuSetupPanel />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT PANEL — ROLES LIST */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900">Roles ({roles.length})</h2>
              <Button
                size="sm"
                onClick={startCreateRole}
                className="h-8 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Role
              </Button>
            </div>

            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={roleSearch}
                onChange={(e) => setRoleSearch(e.target.value)}
                placeholder="Search roles..."
                className="pl-9 h-9 text-xs bg-slate-50/70 border-slate-200 rounded-xl"
              />
            </div>

            {isRolesLoading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                Loading roles...
              </div>
            ) : roles.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No roles created yet. Click &ldquo;Add Role&rdquo; to create one.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
                {roles.map((r) => {
                  const isSelected = r.id === selectedRoleId && rightMode !== 'create';
                  return (
                    <div
                      key={r.id}
                      onClick={() => handleSelectRole(r)}
                      className={cn(
                        'flex items-center justify-between px-3 py-2.5 rounded-xl border cursor-pointer transition-all',
                        isSelected
                          ? 'bg-purple-50/80 border-purple-300 shadow-xs'
                          : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200',
                      )}
                    >
                      <div className="min-w-0">
                        <p className={cn('text-xs font-semibold truncate', isSelected ? 'text-purple-900' : 'text-slate-800')}>
                          {r.name}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {r.code} • {(r.permission_codes || []).length} perms
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          title="Duplicate Role"
                          onClick={() => handleDuplicateRole(r)}
                          className="p-1 rounded-lg text-slate-400 hover:text-purple-700 hover:bg-purple-50"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Edit Role"
                          onClick={() => startEditRole(r)}
                          className="p-1 rounded-lg text-slate-400 hover:text-blue-700 hover:bg-blue-50"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Delete Role"
                          onClick={() => setDeleteTarget(r)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT PANEL — INLINE OVERVIEW / CREATE / EDIT */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
            {rightMode === 'create' || rightMode === 'edit' ? (
              <form onSubmit={handleSaveRole} className="space-y-4 text-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {rightMode === 'edit' && editingRole
                        ? `Edit Role — ${editingRole.name}`
                        : 'Roles Permission — New Role'}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Enter role details and configure Module, Sub Module &amp; Form permissions ({roleForm.permission_codes.length} selected).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRightMode('view');
                      setEditingRole(null);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Role Name *</label>
                    <Input
                      value={roleForm.name}
                      onChange={(e) => setRoleForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder="Enter Role Name"
                      required
                      className="h-9 text-xs rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Description</label>
                    <Input
                      value={roleForm.description}
                      onChange={(e) => setRoleForm((f) => ({ ...f, description: e.target.value }))}
                      placeholder="Enter role description..."
                      className="h-9 text-xs rounded-xl"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={roleForm.is_active}
                        onChange={(e) => setRoleForm((f) => ({ ...f, is_active: e.target.checked }))}
                        className="w-4 h-4 rounded text-purple-600"
                      />
                      <span className="font-semibold text-slate-700">Active</span>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="relative w-72">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                      placeholder="Search module / sub module / form..."
                      className="pl-8 h-8 text-xs rounded-xl bg-slate-50/70"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setActivePermList(() => allPossibleCodes)}
                      className="h-8 text-xs rounded-xl"
                    >
                      Select All
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setActivePermList(() => [])}
                      className="h-8 text-xs rounded-xl"
                    >
                      Clear
                    </Button>
                  </div>
                </div>

                {flatMenus.length === 0 ? (
                  <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 space-y-2">
                    <p className="text-xs text-slate-600">No SuperAdmin menus configured yet.</p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setScreenMode('menu_setup')}
                      className="h-8 text-xs rounded-xl bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      Open Menu &amp; Module Setup
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200/80 rounded-xl max-h-[420px] overflow-y-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 z-10">
                        <tr>
                          <th className="py-2.5 px-3">Module / Sub Module / Form</th>
                          <th className="py-2.5 px-3 text-center">Full</th>
                          <th className="py-2.5 px-3 text-center">View</th>
                          <th className="py-2.5 px-3 text-center">Create</th>
                          <th className="py-2.5 px-3 text-center">Edit</th>
                          <th className="py-2.5 px-3 text-center">Delete</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {visibleFlatMenus.map(({ node, depth }) => {
                          const rowAllChecked = ACTIONS.every((a) =>
                            activePermList.includes(`${node.code}:${a}`),
                          );
                          return (
                            <tr
                              key={node.id}
                              className={cn(
                                'hover:bg-slate-50/70',
                                node.menu_type === 'module' && 'bg-slate-50/40 font-semibold',
                              )}
                            >
                              <td className="py-2 px-3">
                                <div className="flex items-center gap-2" style={{ paddingLeft: depth * 18 }}>
                                  {node.menu_type === 'module' ? (
                                    <Folder className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                  ) : node.menu_type === 'submodule' ? (
                                    <Layers className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                  ) : (
                                    <FileText className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                  )}
                                  <span className="text-slate-800">{node.name}</span>
                                  <span className="text-[10px] text-slate-400">({node.menu_type})</span>
                                </div>
                              </td>
                              <td className="py-2 px-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={rowAllChecked}
                                  onChange={() => toggleRowAll(node.code)}
                                  className="w-4 h-4 rounded text-purple-600 cursor-pointer"
                                />
                              </td>
                              {ACTIONS.map((act) => {
                                const code = `${node.code}:${act}`;
                                const checked = activePermList.includes(code);
                                return (
                                  <td key={act} className="py-2 px-3 text-center">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => togglePermCode(code)}
                                      className="w-4 h-4 rounded text-purple-600 cursor-pointer"
                                    />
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

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setRightMode('view');
                      setEditingRole(null);
                    }}
                    className="h-9 px-4 rounded-xl text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isCreatingRole || isUpdatingRole}
                    className="h-9 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold gap-1.5"
                  >
                    {(isCreatingRole || isUpdatingRole) && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {rightMode === 'edit' ? 'Update Role' : 'Create Role'}
                  </Button>
                </div>
              </form>
            ) : !selectedRole ? (
              <div className="py-16 text-center text-xs text-slate-400">
                Select a role from the left or click &ldquo;Add Role&rdquo; to create a new role and configure permissions.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900">{selectedRole.name}</h2>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-50 text-purple-700 border border-purple-200">
                        {selectedRole.code}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {selectedRole.description || 'Configure View, Create, Edit, and Delete permissions across SuperAdmin menus.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => startEditRole(selectedRole)}
                      className="h-8 text-xs rounded-xl gap-1"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      Edit Role
                    </Button>
                    {viewSubTab === 'permissions' && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActivePermList(() => allPossibleCodes)}
                          className="h-8 text-xs rounded-xl"
                        >
                          Select All
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActivePermList(() => [])}
                          className="h-8 text-xs rounded-xl"
                        >
                          Clear
                        </Button>
                        <Button
                          size="sm"
                          disabled={isSavingPerms}
                          onClick={handleSaveViewPermissions}
                          className="h-8 px-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold gap-1.5"
                        >
                          {isSavingPerms ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                          Save Permissions
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {/* Sub-tabs: Overview | Permissions */}
                <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2.5">
                  <button
                    type="button"
                    onClick={() => setViewSubTab('overview')}
                    className={cn(
                      'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors',
                      viewSubTab === 'overview'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100',
                    )}
                  >
                    Overview
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewSubTab('permissions')}
                    className={cn(
                      'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors',
                      viewSubTab === 'permissions'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100',
                    )}
                  >
                    Permissions ({selectedPermCodes.length})
                  </button>
                </div>

                {viewSubTab === 'overview' ? (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2">
                        <h4 className="font-bold text-slate-900">Role Details</h4>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Role Name</span>
                          <span className="font-semibold text-slate-900">{selectedRole.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Role Code</span>
                          <span className="font-medium text-purple-700">{selectedRole.code}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Status</span>
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-full text-[11px] font-medium',
                              selectedRole.is_active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600',
                            )}
                          >
                            {selectedRole.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>

                      <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2">
                        <h4 className="font-bold text-slate-900">Summary &amp; Audit</h4>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Granted Permissions</span>
                          <span className="font-semibold text-slate-900">{selectedPermCodes.length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Created Date</span>
                          <span className="font-medium text-slate-800">
                            {selectedRole.created_at ? String(selectedRole.created_at).slice(0, 10) : '-'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Updated Date</span>
                          <span className="font-medium text-slate-800">
                            {selectedRole.updated_at ? String(selectedRole.updated_at).slice(0, 10) : '-'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-slate-200/80 bg-white space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-slate-900">Assigned Menu Permissions</h4>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setViewSubTab('permissions')}
                          className="h-7 text-[11px] rounded-lg"
                        >
                          Configure Permissions
                        </Button>
                      </div>
                      {(() => {
                        const grantedRows = flatMenus.filter(({ node }) =>
                          ACTIONS.some((a) => selectedPermCodes.includes(`${node.code}:${a}`)),
                        );
                        if (grantedRows.length === 0) {
                          return (
                            <p className="text-slate-400 py-3 text-center">
                              No menu permissions assigned to this role yet.
                            </p>
                          );
                        }
                        return (
                          <div className="divide-y divide-slate-100 border border-slate-100 rounded-lg">
                            {grantedRows.map(({ node }) => {
                              const acts = ACTIONS.filter((a) =>
                                selectedPermCodes.includes(`${node.code}:${a}`),
                              );
                              return (
                                <div key={node.id} className="flex items-center justify-between px-3 py-2">
                                  <span className="font-medium text-slate-800">
                                    {node.name}{' '}
                                    <span className="text-[10px] text-slate-400">({node.menu_type})</span>
                                  </span>
                                  <div className="flex items-center gap-1">
                                    {acts.map((a) => (
                                      <span
                                        key={a}
                                        className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 text-[10px] font-semibold uppercase"
                                      >
                                        {a}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                ) : (
                  <>

                <div className="flex items-center justify-between gap-2">
                  <div className="relative w-72">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                      placeholder="Filter modules, sub modules, forms..."
                      className="pl-8 h-8 text-xs rounded-xl bg-slate-50/70"
                    />
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {selectedPermCodes.length} permissions selected
                  </span>
                </div>

                {flatMenus.length === 0 ? (
                  <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 space-y-2.5">
                    <p className="text-xs font-medium text-slate-600">
                      No SuperAdmin menus configured yet. Go to <strong>Menu &amp; Module Setup</strong> or load default menus.
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isSeeding}
                        onClick={() => seedMenus()}
                        className="h-8 text-xs rounded-xl gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                        Load Default SuperAdmin Menus
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => setScreenMode('menu_setup')}
                        className="h-8 text-xs rounded-xl bg-purple-600 hover:bg-purple-700 text-white"
                      >
                        Open Menu &amp; Module Setup
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200/80 rounded-xl max-h-[460px] overflow-y-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 z-10">
                        <tr>
                          <th className="py-2.5 px-3">Module / Sub Module / Form</th>
                          <th className="py-2.5 px-3 text-center">Full</th>
                          <th className="py-2.5 px-3 text-center">View</th>
                          <th className="py-2.5 px-3 text-center">Create</th>
                          <th className="py-2.5 px-3 text-center">Edit</th>
                          <th className="py-2.5 px-3 text-center">Delete</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {visibleFlatMenus.map(({ node, depth }) => {
                          const rowAllChecked = ACTIONS.every((a) =>
                            activePermList.includes(`${node.code}:${a}`),
                          );
                          return (
                            <tr
                              key={node.id}
                              className={cn(
                                'hover:bg-slate-50/70',
                                node.menu_type === 'module' && 'bg-slate-50/40 font-semibold',
                              )}
                            >
                              <td className="py-2 px-3">
                                <div className="flex items-center gap-2" style={{ paddingLeft: depth * 18 }}>
                                  {node.menu_type === 'module' ? (
                                    <Folder className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                  ) : node.menu_type === 'submodule' ? (
                                    <Layers className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                  ) : (
                                    <FileText className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                  )}
                                  <span className="text-slate-800">{node.name}</span>
                                  <span className="text-[10px] text-slate-400">({node.menu_type})</span>
                                </div>
                              </td>
                              <td className="py-2 px-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={rowAllChecked}
                                  onChange={() => toggleRowAll(node.code)}
                                  className="w-4 h-4 rounded text-purple-600 cursor-pointer"
                                />
                              </td>
                              {ACTIONS.map((act) => {
                                const code = `${node.code}:${act}`;
                                const checked = activePermList.includes(code);
                                return (
                                  <td key={act} className="py-2 px-3 text-center">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => togglePermCode(code)}
                                      className="w-4 h-4 rounded text-purple-600 cursor-pointer"
                                    />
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
                </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete SuperAdmin Role"
        description={`Are you sure you want to delete "${deleteTarget?.name || ''}"?`}
        onConfirm={handleConfirmDeleteRole}
        isLoading={isDeletingRole}
      />
    </UserAccessShell>
  );
}
