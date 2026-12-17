'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  Shield,
  Lock,
  Database,
  Monitor,
  ShieldCheck,
  BarChart3,
  Settings,
  Layers,
  Plus,
  MoreVertical,
  ChevronDown,
  ChevronRight,
  Eye,
  Pencil,
  Trash2,
  Folder,
  Package,
  CreditCard,
  Wrench,
  Info,
  Building2,
  RotateCcw,
  X,
  Save,
} from 'lucide-react';
import { toast } from 'sonner';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { InfoHint, ToggleSwitch } from '@/components/branding-ui/sharedControls';
import {
  DEFAULT_ACCESS_CONTROL_CONFIG,
  TENANT_SCOPE_OPTIONS,
  type AccessControlConfig,
  type ActionPermKey,
  type PermissionSetItem,
  type SystemRoleItem,
} from './types';

const SECURITY_TABS: {
  id: string;
  label: string;
  href: string;
  icon: React.ElementType;
}[] = [
  { id: 'general', label: 'General Security', href: '/general-security', icon: Shield },
  { id: 'authentication', label: 'Authentication', href: '/authentication', icon: Lock },
  { id: 'access-control', label: 'Access Control', href: '/access-control', icon: Users },
  { id: 'data-protection', label: 'Data Protection', href: '/data-protection', icon: Database },
  { id: 'session-access', label: 'Session & Access', href: '/session-access', icon: Monitor },
  { id: 'compliance', label: 'Compliance', href: '/compliance', icon: ShieldCheck },
  { id: 'audit-monitoring', label: 'Audit & Monitoring', href: '/audit-monitoring', icon: BarChart3 },
];

const MODULE_ICONS: Record<string, React.ElementType> = {
  'tenant-mgmt': Folder,
  'user-access-mgmt': Users,
  'products-addons': Package,
  'subscription-plans': CreditCard,
  implementation: Wrench,
  'reports-analytics': BarChart3,
};

const ACTION_COLUMNS: { key: ActionPermKey; label: string; icon: React.ElementType }[] = [
  { key: 'view', label: 'View', icon: Eye },
  { key: 'create', label: 'Create', icon: Plus },
  { key: 'edit', label: 'Edit', icon: Pencil },
  { key: 'delete', label: 'Delete', icon: Trash2 },
  { key: 'manage', label: 'Manage', icon: Settings },
];

const STORAGE_KEY_PREFIX = 'pegatto_access_control_';

export function AccessControlScreen() {
  const router = useRouter();
  const [selectedTenant, setSelectedTenant] = useState<string>('foyer-tech');
  const [savedConfig, setSavedConfig] = useState<AccessControlConfig>(
    DEFAULT_ACCESS_CONTROL_CONFIG
  );
  const [config, setConfig] = useState<AccessControlConfig>(
    DEFAULT_ACCESS_CONTROL_CONFIG
  );
  const [selectedRoleId, setSelectedRoleId] = useState<string>('tenant-admin');
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [selectedPermSetIds, setSelectedPermSetIds] = useState<string[]>([]);

  // Modals
  const [isCreateRoleOpen, setIsCreateRoleOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');

  const [isCreatePermSetOpen, setIsCreatePermSetOpen] = useState(false);
  const [newSetName, setNewSetName] = useState('');
  const [newSetDesc, setNewSetDesc] = useState('');
  const [newSetModules, setNewSetModules] = useState('6');

  useEffect(() => {
    let active = true;
    const loadAccessControl = async () => {
      let base = DEFAULT_ACCESS_CONTROL_CONFIG;
      try {
        const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${selectedTenant}`);
        if (raw) base = JSON.parse(raw) as AccessControlConfig;
      } catch {
        // Ignore storage errors
      }
      try {
        const res = await platformConfigApi.getAccessControlOverview();
        if (!active || !res) return;
        const mappedRoles: SystemRoleItem[] =
          Array.isArray(res.Roles) && res.Roles.length > 0
            ? res.Roles.map((r: any) => {
                const template =
                  base.roles.find((br) => br.name.toLowerCase() === String(r.Role_Name || '').toLowerCase()) ||
                  base.roles[0];
                return {
                  id: String(r.id),
                  name: r.Role_Name,
                  description: r.Role_Description || template?.description || '',
                  usersCount: Number(r.Users ?? 0),
                  status: (r.Status || 'Active') as SystemRoleItem['status'],
                  modules: template?.modules || DEFAULT_ACCESS_CONTROL_CONFIG.roles[0].modules,
                };
              })
            : base.roles;

        const merged: AccessControlConfig = {
          ...base,
          roles: mappedRoles,
          permissionSets: Array.isArray(res.Permission_Sets) && res.Permission_Sets.length > 0
            ? res.Permission_Sets.map((ps: any) => ({
                id: String(ps.id),
                name: ps.Name,
                description: ps.Description || '',
                modulesCount: ps.Modules_Count || '0',
                status: ps.Status || 'Active',
              }))
            : base.permissionSets,
          dataAccess: res.Data_Access
            ? {
                scope: res.Data_Access.Data_Access_Scope || base.dataAccess.scope,
                recordRestriction: res.Data_Access.Record_Restriction || base.dataAccess.recordRestriction,
                dataMasking: res.Data_Access.Data_Masking ?? base.dataAccess.dataMasking,
              }
            : base.dataAccess,
        };
        if (mappedRoles.length > 0 && !mappedRoles.some((r) => r.id === selectedRoleId)) {
          setSelectedRoleId(mappedRoles[0].id);
        }
        setSavedConfig(merged);
        setConfig(merged);
        return;
      } catch {
        // Fallback to localStorage/default if backend is offline
      }
      setSavedConfig(base);
      setConfig(base);
    };
    loadAccessControl();
    return () => { active = false; };
  }, [selectedTenant]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(config) !== JSON.stringify(savedConfig),
    [config, savedConfig]
  );

  const selectedTenantLabel = useMemo(
    () =>
      TENANT_SCOPE_OPTIONS.find((t) => t.id === selectedTenant)?.label ||
      'Tenant Foyer Technology Pvt. Ltd.',
    [selectedTenant]
  );

  const activeRole = useMemo(
    () => config.roles.find((r) => r.id === selectedRoleId) || config.roles[0],
    [config.roles, selectedRoleId]
  );

  const permissionStats = useMemo(() => {
    let total = 0;
    let granted = 0;
    activeRole.modules.forEach((group) => {
      group.features.forEach((f) => {
        ACTION_COLUMNS.forEach((col) => {
          total += 1;
          if (f.perms[col.key]) granted += 1;
        });
      });
    });
    const pct = total === 0 ? 0 : Math.round((granted / total) * 100);
    return { total, granted, pct };
  }, [activeRole]);

  const isAllSelected = permissionStats.total > 0 && permissionStats.granted === permissionStats.total;

  const toggleGroupExpand = (groupId: string) => {
    setConfig((prev) => ({
      ...prev,
      roles: prev.roles.map((r) =>
        r.id !== activeRole.id
          ? r
          : {
              ...r,
              modules: r.modules.map((m) =>
                m.id === groupId ? { ...m, expanded: !m.expanded } : m
              ),
            }
      ),
    }));
  };

  const toggleFeaturePerm = (
    groupId: string,
    featureId: string,
    permKey: ActionPermKey,
    checked: boolean
  ) => {
    setConfig((prev) => ({
      ...prev,
      roles: prev.roles.map((r) =>
        r.id !== activeRole.id
          ? r
          : {
              ...r,
              modules: r.modules.map((m) =>
                m.id !== groupId
                  ? m
                  : {
                      ...m,
                      features: m.features.map((f) =>
                        f.id !== featureId
                          ? f
                          : { ...f, perms: { ...f.perms, [permKey]: checked } }
                      ),
                    }
              ),
            }
      ),
    }));
  };

  const toggleGroupPerm = (groupId: string, permKey: ActionPermKey, checked: boolean) => {
    setConfig((prev) => ({
      ...prev,
      roles: prev.roles.map((r) =>
        r.id !== activeRole.id
          ? r
          : {
              ...r,
              modules: r.modules.map((m) =>
                m.id !== groupId
                  ? m
                  : {
                      ...m,
                      features: m.features.map((f) => ({
                        ...f,
                        perms: { ...f.perms, [permKey]: checked },
                      })),
                    }
              ),
            }
      ),
    }));
  };

  const toggleSelectAllPerms = (checked: boolean) => {
    setConfig((prev) => ({
      ...prev,
      roles: prev.roles.map((r) =>
        r.id !== activeRole.id
          ? r
          : {
              ...r,
              modules: r.modules.map((m) => ({
                ...m,
                features: m.features.map((f) => ({
                  ...f,
                  perms: {
                    view: checked,
                    create: checked,
                    edit: checked,
                    delete: checked,
                    manage: checked,
                  },
                })),
              })),
            }
      ),
    }));
  };

  const handleSave = async () => {
    try {
      await platformConfigApi.saveDataAccessRestriction({
        Data_Access_Scope: config.dataAccess.scope,
        Record_Restriction: config.dataAccess.recordRestriction,
        Data_Masking: config.dataAccess.dataMasking,
      });
      if (/^\d+$/.test(activeRole.id)) {
        const matrix = activeRole.modules.flatMap((m) =>
          m.features.map((f) => ({
            Module_Name: m.label,
            Feature_Name: f.label,
            Can_View: f.perms.view,
            Can_Create: f.perms.create,
            Can_Edit: f.perms.edit,
            Can_Delete: f.perms.delete,
            Can_Manage: f.perms.manage,
          }))
        );
        await platformConfigApi.saveAccessControlMatrix({ Role_Id: Number(activeRole.id), Matrix: matrix });
      }
    } catch {
      // Fallback to localStorage if backend is offline
    }
    try {
      window.localStorage.setItem(
        `${STORAGE_KEY_PREFIX}${selectedTenant}`,
        JSON.stringify(config)
      );
    } catch {
      // Ignore storage quota errors
    }
    setSavedConfig(config);
    toast.success(`Access Control settings saved for ${selectedTenantLabel}`);
  };

  const handleCancel = () => {
    setConfig(savedConfig);
    toast.info('Reverted unsaved changes');
  };

  const handleResetDefault = () => {
    setConfig(DEFAULT_ACCESS_CONTROL_CONFIG);
    toast.info('Reset to default roles and permissions. Click Save Changes to apply.');
  };

  const handleCreateRole = () => {
    if (!newRoleName.trim()) {
      toast.error('Role name is required');
      return;
    }
    const newRole: SystemRoleItem = {
      id: `role-${Date.now()}`,
      name: newRoleName.trim(),
      description: newRoleDesc.trim() || 'Custom organization role',
      usersCount: 0,
      status: 'Active',
      modules: DEFAULT_ACCESS_CONTROL_CONFIG.roles[1].modules,
    };
    setConfig((prev) => ({ ...prev, roles: [...prev.roles, newRole] }));
    setSelectedRoleId(newRole.id);
    setNewRoleName('');
    setNewRoleDesc('');
    setIsCreateRoleOpen(false);
    toast.success(`Created role "${newRole.name}"`);
  };

  const handleCreatePermSet = () => {
    if (!newSetName.trim()) {
      toast.error('Permission set name is required');
      return;
    }
    const newSet: PermissionSetItem = {
      id: `ps-${Date.now()}`,
      name: newSetName.trim(),
      description: newSetDesc.trim() || 'Custom permission template',
      modulesBadge: newSetModules.trim() || '6',
      status: 'Active',
    };
    setConfig((prev) => ({
      ...prev,
      permissionSets: [...prev.permissionSets, newSet],
    }));
    setNewSetName('');
    setNewSetDesc('');
    setIsCreatePermSetOpen(false);
    toast.success(`Created permission set "${newSet.name}"`);
  };

  const applyPermSetToActiveRole = (set: PermissionSetItem) => {
    if (set.name === 'Full Access') {
      toggleSelectAllPerms(true);
    } else if (set.name === 'Read Only') {
      setConfig((prev) => ({
        ...prev,
        roles: prev.roles.map((r) =>
          r.id !== activeRole.id
            ? r
            : {
                ...r,
                modules: r.modules.map((m) => ({
                  ...m,
                  features: m.features.map((f) => ({
                    ...f,
                    perms: { view: true, create: false, edit: false, delete: false, manage: false },
                  })),
                })),
              }
        ),
      }));
    } else {
      toggleSelectAllPerms(false);
    }
    toast.success(`Applied "${set.name}" to ${activeRole.name}`);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300 border border-[#6222cc]/15">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Access Control
              </h1>
              {hasUnsavedChanges && (
                <Badge
                  variant="ghost"
                  className="bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 text-[11px]"
                >
                  Unsaved Changes
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Define roles, permissions, resource access, and data-level controls for users, partners, and tenants.
            </p>
          </div>
        </div>

        {/* Tenant Scope Selector */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex items-center">
            <Building2 className="h-4 w-4 text-muted-foreground absolute left-3 pointer-events-none" />
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              aria-label="Select tenant scope"
              className="h-9 rounded-lg border border-border bg-card pl-9 pr-8 text-xs font-semibold text-foreground shadow-xs focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {TENANT_SCOPE_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Security Configuration Sub-Tabs */}
      <div className="bg-card border border-border rounded-xl p-1.5 shadow-xs overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {SECURITY_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === 'access-control';
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => !isActive && router.push(tab.href)}
                className={cn(
                  'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap',
                  isActive
                    ? 'bg-[#6222cc] text-white font-semibold shadow-xs'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Column (6 cols): Role Management + Permission Sets + Data Access */}
        <div className="xl:col-span-6 space-y-5">
          {/* 1. Role Management */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                  <Users className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Role Management</h2>
                  <p className="text-xs text-muted-foreground">
                    Create and maintain system roles (e.g., Super Admin, Tenant Admin, Partner Admin, User).
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreateRoleOpen(true)}
                className="h-8 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] dark:text-purple-300 shrink-0 gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Role
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground text-[11px]">
                    <th className="py-2 w-7" />
                    <th className="py-2 pr-2 text-left font-semibold">Role Name</th>
                    <th className="py-2 pr-2 text-left font-semibold">Description</th>
                    <th className="py-2 pr-2 text-center font-semibold">Users</th>
                    <th className="py-2 pr-2 text-center font-semibold">Status</th>
                    <th className="py-2 w-7" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {config.roles.map((role) => {
                    const isActiveRow = role.id === selectedRoleId;
                    const isChecked = selectedRoleIds.includes(role.id);
                    return (
                      <tr
                        key={role.id}
                        onClick={() => setSelectedRoleId(role.id)}
                        className={cn(
                          'cursor-pointer transition-colors',
                          isActiveRow ? 'bg-[#6222cc]/5' : 'hover:bg-muted/30'
                        )}
                      >
                        <td
                          className="py-2.5 pr-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Checkbox
                            checked={isChecked}
                            onCheckedChange={(c) =>
                              setSelectedRoleIds((prev) =>
                                c
                                  ? [...prev, role.id]
                                  : prev.filter((id) => id !== role.id)
                              )
                            }
                          />
                        </td>
                        <td className="py-2.5 pr-2 font-semibold text-foreground whitespace-nowrap">
                          {role.name}
                        </td>
                        <td className="py-2.5 pr-2 text-muted-foreground truncate max-w-[180px]">
                          {role.description}
                        </td>
                        <td className="py-2.5 pr-2 text-center">
                          <span className="inline-flex items-center gap-1 font-medium text-foreground">
                            <Users className="h-3 w-3 text-[#6222cc] dark:text-purple-400" />
                            {role.usersCount}
                          </span>
                        </td>
                        <td className="py-2.5 pr-2 text-center">
                          <Badge
                            variant="ghost"
                            className={cn(
                              'text-[10px] px-2 py-0 rounded-full',
                              role.status === 'Active'
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-600'
                            )}
                          >
                            {role.status}
                          </Badge>
                        </td>
                        <td
                          className="py-2.5 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <button
                                  type="button"
                                  aria-label={`Actions for ${role.name}`}
                                  className="text-muted-foreground hover:text-foreground cursor-pointer p-0.5"
                                >
                                  <MoreVertical className="h-3.5 w-3.5" />
                                </button>
                              }
                            />
                            <DropdownMenuContent align="end" className="w-40">
                              <DropdownMenuItem onClick={() => setSelectedRoleId(role.id)}>
                                Configure Permissions
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  setConfig((prev) => ({
                                    ...prev,
                                    roles: prev.roles.map((r) =>
                                      r.id === role.id
                                        ? {
                                            ...r,
                                            status:
                                              r.status === 'Active' ? 'Inactive' : 'Active',
                                          }
                                        : r
                                    ),
                                  }))
                                }
                              >
                                {role.status === 'Active' ? 'Set Inactive' : 'Set Active'}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* 2. Permission Sets */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                  <Layers className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Permission Sets</h2>
                  <p className="text-xs text-muted-foreground">
                    Define reusable permission sets and apply to roles.
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreatePermSetOpen(true)}
                className="h-8 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] dark:text-purple-300 shrink-0 gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Permission Set
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground text-[11px]">
                    <th className="py-2 w-7" />
                    <th className="py-2 pr-2 text-left font-semibold">Permission Set</th>
                    <th className="py-2 pr-2 text-left font-semibold">Description</th>
                    <th className="py-2 pr-2 text-center font-semibold">Modules</th>
                    <th className="py-2 pr-2 text-center font-semibold">Status</th>
                    <th className="py-2 w-7" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {config.permissionSets.map((set) => (
                    <tr key={set.id} className="hover:bg-muted/30">
                      <td className="py-2.5 pr-1">
                        <Checkbox
                          checked={selectedPermSetIds.includes(set.id)}
                          onCheckedChange={(c) =>
                            setSelectedPermSetIds((prev) =>
                              c ? [...prev, set.id] : prev.filter((id) => id !== set.id)
                            )
                          }
                        />
                      </td>
                      <td className="py-2.5 pr-2 font-semibold text-foreground whitespace-nowrap">
                        {set.name}
                      </td>
                      <td className="py-2.5 pr-2 text-muted-foreground truncate max-w-[175px]">
                        {set.description}
                      </td>
                      <td className="py-2.5 pr-2 text-center">
                        <span className="inline-flex items-center justify-center rounded-full bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300 px-2 py-0.5 text-[10px] font-semibold">
                          {set.modulesBadge}
                        </span>
                      </td>
                      <td className="py-2.5 pr-2 text-center">
                        <Badge
                          variant="ghost"
                          className="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 text-[10px] px-2 py-0 rounded-full"
                        >
                          {set.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <button
                                type="button"
                                aria-label={`Actions for ${set.name}`}
                                className="text-muted-foreground hover:text-foreground cursor-pointer p-0.5"
                              >
                                <MoreVertical className="h-3.5 w-3.5" />
                              </button>
                            }
                          />
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onClick={() => applyPermSetToActiveRole(set)}>
                              Apply to {activeRole.name}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 3. Data Access & Restrictions */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Database className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Data Access &amp; Restrictions
                </h2>
                <p className="text-xs text-muted-foreground">
                  Control data visibility and access at tenant, partner, or user level.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-1">
              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  Data Access Scope <span className="text-destructive">*</span>
                </Label>
                <select
                  value={config.dataAccess.scope}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      dataAccess: { ...prev.dataAccess, scope: e.target.value },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="Tenant Level">Tenant Level</option>
                  <option value="Global (All Tenants)">Global (All Tenants)</option>
                  <option value="Partner Level">Partner Level</option>
                  <option value="User Level">User Level</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">Record Restriction</Label>
                <select
                  value={config.dataAccess.recordRestriction}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      dataAccess: {
                        ...prev.dataAccess,
                        recordRestriction: e.target.value,
                      },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="Own & Assigned">Own &amp; Assigned</option>
                  <option value="Department / Team">Department / Team</option>
                  <option value="All Organization Records">All Organization Records</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-foreground block">Data Masking</span>
                <div className="flex items-center gap-2 h-9">
                  <ToggleSwitch
                    checked={config.dataAccess.dataMasking}
                    onCheckedChange={(v) =>
                      setConfig((prev) => ({
                        ...prev,
                        dataAccess: { ...prev.dataAccess, dataMasking: v },
                      }))
                    }
                    label="Data Masking"
                  />
                  <InfoHint text="Masks sensitive PII fields when viewed by restricted roles." />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column (6 cols): Role & Permission Configuration Matrix */}
        <div className="xl:col-span-6 space-y-4">
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                  <Settings className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Role &amp; Permission Configuration
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Assign module and feature permissions to a role.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-medium text-muted-foreground">
                  Select Role <span className="text-destructive">*</span>
                </span>
                <select
                  value={selectedRoleId}
                  onChange={(e) => setSelectedRoleId(e.target.value)}
                  aria-label="Select role"
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-semibold text-foreground"
                >
                  {config.roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Matrix Table */}
            <div className="overflow-x-auto border border-border rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-muted/40">
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-2.5 px-3 text-left font-semibold">Module / Feature</th>
                    {ACTION_COLUMNS.map((col) => {
                      const Icon = col.icon;
                      return (
                        <th key={col.key} className="py-2 px-2 text-center font-semibold">
                          <div className="flex flex-col items-center gap-0.5">
                            <Icon className="h-3.5 w-3.5 text-[#6222cc] dark:text-purple-400" />
                            <span className="text-[11px]">{col.label}</span>
                          </div>
                        </th>
                      );
                    })}
                    <th className="py-2 px-2.5 text-right font-semibold">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <Checkbox
                          checked={isAllSelected}
                          onCheckedChange={(c) => toggleSelectAllPerms(Boolean(c))}
                        />
                        <span className="text-[11px]">Select All</span>
                      </label>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {activeRole.modules.map((group) => {
                    const GroupIcon = MODULE_ICONS[group.id] || Folder;
                    return (
                      <React.Fragment key={group.id}>
                        {/* Group Header Row */}
                        <tr className="bg-[#6222cc]/5 dark:bg-[#6222cc]/15">
                          <td className="py-2 px-3">
                            <button
                              type="button"
                              onClick={() => toggleGroupExpand(group.id)}
                              className="inline-flex items-center gap-2 font-semibold text-foreground cursor-pointer"
                            >
                              {group.expanded ? (
                                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                              )}
                              <GroupIcon className="h-4 w-4 text-[#6222cc] dark:text-purple-400" />
                              <span>{group.label}</span>
                            </button>
                          </td>
                          {ACTION_COLUMNS.map((col) => {
                            const allGroupChecked = group.features.every(
                              (f) => f.perms[col.key]
                            );
                            return (
                              <td key={col.key} className="py-2 px-2 text-center">
                                {!group.expanded && (
                                  <div className="flex justify-center">
                                    <Checkbox
                                      checked={allGroupChecked}
                                      onCheckedChange={(c) =>
                                        toggleGroupPerm(group.id, col.key, Boolean(c))
                                      }
                                    />
                                  </div>
                                )}
                              </td>
                            );
                          })}
                          <td className="py-2 px-2.5" />
                        </tr>

                        {/* Feature Child Rows */}
                        {group.expanded &&
                          group.features.map((feat) => (
                            <tr key={feat.id} className="hover:bg-muted/25">
                              <td className="py-2 pl-9 pr-3 text-foreground font-medium">
                                {feat.label}
                              </td>
                              {ACTION_COLUMNS.map((col) => (
                                <td key={col.key} className="py-2 px-2 text-center">
                                  <div className="flex justify-center">
                                    <Checkbox
                                      checked={feat.perms[col.key]}
                                      onCheckedChange={(c) =>
                                        toggleFeaturePerm(
                                          group.id,
                                          feat.id,
                                          col.key,
                                          Boolean(c)
                                        )
                                      }
                                    />
                                  </div>
                                </td>
                              ))}
                              <td className="py-2 px-2.5" />
                            </tr>
                          ))}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Role Preview Bar */}
            <div className="flex items-center gap-2 rounded-xl border border-[#6222cc]/20 bg-[#6222cc]/5 px-3.5 py-2.5 text-xs">
              <Info className="h-4 w-4 text-[#6222cc] dark:text-purple-300 shrink-0" />
              <span className="text-foreground font-medium">
                Role Preview: <strong>{activeRole.name}</strong> has{' '}
                <strong>{permissionStats.granted}</strong> of{' '}
                <strong>{permissionStats.total}</strong> permissions ({permissionStats.pct}%)
              </span>
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border rounded-xl px-5 py-3.5 shadow-sm">
        <Button
          type="button"
          variant="outline"
          onClick={handleResetDefault}
          className="h-9 text-xs font-medium gap-1.5 border-[#6222cc]/30 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to Default
        </Button>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={!hasUnsavedChanges}
            className="h-9 text-xs font-medium gap-1.5"
          >
            <X className="h-3.5 w-3.5" />
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold px-4 gap-1.5 shadow-xs"
          >
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </Button>
        </div>
      </div>

      {/* Create Role Modal */}
      <Dialog open={isCreateRoleOpen} onOpenChange={setIsCreateRoleOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create System Role</DialogTitle>
            <DialogDescription>
              Add a new role and configure its module permissions.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">Role Name</Label>
              <Input
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                placeholder="e.g. Security Auditor"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Description</Label>
              <Input
                value={newRoleDesc}
                onChange={(e) => setNewRoleDesc(e.target.value)}
                placeholder="Describe role responsibilities..."
                className="h-9 text-xs"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setIsCreateRoleOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleCreateRole}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
            >
              Create Role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Permission Set Modal */}
      <Dialog open={isCreatePermSetOpen} onOpenChange={setIsCreatePermSetOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Permission Set</DialogTitle>
            <DialogDescription>
              Define a reusable permission bundle that can be applied to roles.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">Set Name</Label>
              <Input
                value={newSetName}
                onChange={(e) => setNewSetName(e.target.value)}
                placeholder="e.g. Billing Operations"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Description</Label>
              <Input
                value={newSetDesc}
                onChange={(e) => setNewSetDesc(e.target.value)}
                placeholder="e.g. Invoices, refunds, and tax settings"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Modules Count</Label>
              <Input
                value={newSetModules}
                onChange={(e) => setNewSetModules(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setIsCreatePermSetOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleCreatePermSet}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
            >
              Create Permission Set
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
