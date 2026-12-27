'use client';

import React, { useMemo, useState } from 'react';
import {
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  Layers,
  Search,
  Upload,
  Download,
  Plus,
  Pencil,
  KeyRound,
  Trash2,
  PauseCircle,
  PlayCircle,
  UserPlus,
  Settings,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { ToggleSwitch } from '@/components/branding-ui/sharedControls';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import {
  type AccessProfileItem,
  type PlatformUserItem,
  type SetupRoleItem,
  type UserOnboardingDefaults,
} from './types';

export function UsersTab({
  users,
  setUsers,
  rolesCount,
  profilesCount,
  roles = [],
  profiles = [],
  roleOptions = [],
  profileOptions = [],
  branchOptions = [],
  onboardingDefaults,
  onGoRoles,
  selectedTenant = '',
  selectedTenantId = null,
  selectedTenantDb = undefined,
  defaultOrgId = 1,
  onAssignUserProfile,
}: {
  users: PlatformUserItem[];
  setUsers: React.Dispatch<React.SetStateAction<PlatformUserItem[]>>;
  rolesCount: number;
  profilesCount: number;
  roles?: SetupRoleItem[];
  profiles?: AccessProfileItem[];
  roleOptions?: string[];
  profileOptions?: string[];
  branchOptions?: string[];
  onboardingDefaults?: UserOnboardingDefaults;
  onGoRoles?: () => void;
  tenantOptions?: string[];
  tenantMap?: Record<string, number | null>;
  selectedTenant?: string;
  selectedTenantId?: number | null;
  selectedTenantDb?: string;
  defaultOrgId?: number;
  moduleOptions?: string[];
  onAssignUserProfile?: (username: string, profileName: string) => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All Roles');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  // Create / Edit User form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [role, setRole] = useState('');
  const [accessProfile, setAccessProfile] = useState('');
  const [branch, setBranch] = useState('');
  const [tenant, setTenant] = useState('');
  const [modules, setModules] = useState<string[]>([]);

  const effectiveRoleName = role || onboardingDefaults?.defaultRole || roleOptions[0] || '';
  const selectedRoleObj = useMemo(
    () => roles.find((r) => r.name.toLowerCase() === effectiveRoleName.toLowerCase()),
    [roles, effectiveRoleName]
  );
  const filteredProfileOptions = useMemo(() => {
    if (!effectiveRoleName) return [];
    const linked = profiles
      .filter((p) => (p.roleName || '').trim().toLowerCase() === effectiveRoleName.toLowerCase())
      .map((p) => p.name);
    return Array.from(new Set(linked));
  }, [profiles, effectiveRoleName]);
  const roleModulePreview = useMemo(() => {
    if (!selectedRoleObj) return [];
    const actions = selectedRoleObj.actionRows[0]?.actions;
    const actionLabels = actions
      ? [
          actions.view && 'View',
          actions.create && 'Create',
          actions.edit && 'Edit',
          actions.delete && 'Delete',
          actions.approve && 'Approve',
          actions.export && 'Export',
        ].filter(Boolean) as string[]
      : [];
    const summary = actionLabels.length > 0 ? actionLabels.join(', ') : 'View';
    if (selectedRoleObj.modulePerms.length > 0) {
      return selectedRoleObj.modulePerms
        .filter((m) => m.enabled)
        .map((m) => ({ module: m.module, summary: m.accessLevel === 'View' ? 'View' : summary }));
    }
    if (selectedRoleObj.savedModulePerms && selectedRoleObj.savedModulePerms.length > 0) {
      return selectedRoleObj.savedModulePerms.map((m) => ({
        module: m.name,
        summary: m.accessLevel === 'View' ? 'View' : summary,
      }));
    }
    return [];
  }, [selectedRoleObj]);
  const [isActive, setIsActive] = useState(true);
  const [forcePasswordChange, setForcePasswordChange] = useState(true);
  const [setPasswordManually, setSetPasswordManually] = useState(false);
  const [manualPassword, setManualPassword] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'All Roles' && u.role !== roleFilter) return false;
      if (statusFilter !== 'All Status' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * rowsPerPage,
    safePage * rowsPerPage
  );

  const activeCount = users.filter((u) => u.status === 'Active').length;
  const inactiveCount = users.length - activeCount;

  const resetForm = () => {
    setEditingId(null);
    setFullName('');
    setUsername('');
    setEmail('');
    setMobile('');
    setRole('');
    setAccessProfile('');
    setBranch('');
    setModules([]);
    setIsActive(true);
    setForcePasswordChange(true);
    setSetPasswordManually(false);
    setManualPassword('');
  };

  const handleSubmitUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      toast.error('Full Name and Email Address are required');
      return;
    }
    const initials = fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('');
    const parts = fullName.trim().split(/\s+/);
    const firstName = parts[0] || fullName.trim();
    const lastName = parts.slice(1).join(' ') || '';

    const resolvedOrgId = defaultOrgId || 1;
    const effectiveUsername = username.trim() || email.trim().split('@')[0];
    const effectiveRole = role || onboardingDefaults?.defaultRole || roleOptions[0] || '';
    if (!effectiveRole) {
      toast.error('First create a role in Roles & Access');
      return;
    }
    const effectiveProfile =
      accessProfile && filteredProfileOptions.includes(accessProfile)
        ? accessProfile
        : filteredProfileOptions[0] || '';
    const effectiveBranch = branch || onboardingDefaults?.defaultBranch || branchOptions[0] || '';
    if (!effectiveBranch) {
      toast.error('Branch is required');
      return;
    }

    try {
      if (editingId && /^\d+$/.test(String(editingId))) {
        await platformConfigApi.updateUser({
          id: Number(editingId),
          Organization_Id: resolvedOrgId,
          ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
          username: effectiveUsername,
          First_Name: firstName,
          Last_Name: lastName,
          first_name: firstName,
          last_name: lastName,
          Full_Name: fullName.trim(),
          email: email.trim(),
          Mobile_Number: mobile.trim(),
          PhoneNo: mobile.trim(),
          Role_Name: effectiveRole || undefined,
          Roll_Name: effectiveRole || undefined,
          Designation: effectiveRole || undefined,
          UserType: 'User',
          Access_Profile: effectiveProfile || undefined,
          City: effectiveBranch || undefined,
          Branch: effectiveBranch || undefined,
          ...(setPasswordManually && manualPassword.trim() ? { password: manualPassword.trim() } : {}),
          is_active: isActive,
        }, selectedTenantDb);
        if (onAssignUserProfile && effectiveUsername && effectiveProfile) {
          await onAssignUserProfile(effectiveUsername, effectiveProfile).catch(() => null);
        }
        setUsers((prev) =>
          prev.map((u) =>
            u.id === editingId
              ? {
                  ...u,
                  username: effectiveUsername,
                  name: fullName.trim(),
                  initials: initials || u.initials,
                  email: email.trim(),
                  mobile: mobile.trim(),
                  role: effectiveRole,
                  accessProfile: effectiveProfile,
                  branch: effectiveBranch,
                  tenant,
                  modules,
                  status: isActive ? 'Active' : 'Inactive',
                  forcePasswordChange,
                }
              : u
          )
        );
        toast.success(`Updated user "${fullName.trim()}" in database`);
      } else {
        const todayIso = new Date().toISOString().slice(0, 10);
        const createdUsername = effectiveUsername || email.trim().split('@')[0] + '_' + Date.now().toString().slice(-3);
        const created = await platformConfigApi.createUser({
          Organization_Id: resolvedOrgId,
          ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
          username: createdUsername,
          password: setPasswordManually && manualPassword.trim() ? manualPassword.trim() : `Temp@${Date.now().toString().slice(-4)}`,
          User_Photo: '',
          User_Photo_Name: '',
          User_PwdUpdatedate: todayIso,
          Created_Date: todayIso,
          Updated_Date: todayIso,
          First_Name: firstName,
          Last_Name: lastName,
          first_name: firstName,
          last_name: lastName,
          Full_Name: fullName.trim(),
          email: email.trim(),
          Mobile_Number: mobile.trim(),
          PhoneNo: mobile.trim(),
          Role_Name: effectiveRole || undefined,
          Roll_Name: effectiveRole || undefined,
          Designation: effectiveRole || undefined,
          UserType: 'User',
          Access_Profile: effectiveProfile || undefined,
          City: effectiveBranch || undefined,
          Branch: effectiveBranch || undefined,
          is_active: isActive,
        }, selectedTenantDb);
        if (onAssignUserProfile && createdUsername && effectiveProfile) {
          await onAssignUserProfile(createdUsername, effectiveProfile).catch(() => null);
        }
        const newUser: PlatformUserItem = {
          id: String(created?.id ?? created?.data?.id ?? `u-${Date.now()}`),
          username: created?.username || createdUsername,
          initials: initials || 'US',
          name: fullName.trim(),
          email: email.trim(),
          mobile: mobile.trim(),
          role: effectiveRole,
          accessProfile: effectiveProfile,
          branch: effectiveBranch,
          tenant,
          status: isActive ? 'Active' : 'Inactive',
          lastLogin: 'Just added',
          modules,
          forcePasswordChange,
        };
        setUsers((prev) => [newUser, ...prev]);
        toast.success(`Created user "${newUser.name}" in database`);
      }
      resetForm();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save user in database');
    }
  };

  const handleExport = () => {
    const csv =
      'Name,Email,Role,Access Profile,Status\n' +
      filtered
        .map((u) => `"${u.name}","${u.email}","${u.role}","${u.accessProfile}","${u.status}"`)
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'platform-users.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Exported users CSV');
  };

  return (
    <div className="space-y-5">
      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Users', value: `${users.length}`, icon: Users, tone: '' },
          {
            label: 'Active Users',
            value: `${activeCount}`,
            icon: UserCheck,
            tone: 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200',
          },
          {
            label: 'Inactive Users',
            value: `${inactiveCount}`,
            icon: UserX,
            tone: 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200',
          },
          { label: 'Total Roles', value: `${rolesCount}`, icon: ShieldCheck, tone: '' },
          { label: 'Access Profiles', value: `${profilesCount}`, icon: Layers, tone: '' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={cn(
                'bg-card border border-border rounded-xl p-4 shadow-sm flex items-center gap-3',
                kpi.tone
              )}
            >
              <Icon className="h-5 w-5 text-[#6222cc] shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">{kpi.label}</p>
                <p className="text-lg font-bold text-foreground">{kpi.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Split: User Management Table (7 cols) + Create User Form (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section className="xl:col-span-7 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <Users className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-foreground">User Management</h2>
                <p className="text-xs text-muted-foreground">
                  Create, manage and control platform users.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Hidden Import Users button
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toast.info('CSV import wizard ready')}
                className="h-8 text-xs gap-1"
              >
                <Upload className="h-3.5 w-3.5" />
                Import Users
              </Button>
              */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExport}
                className="h-8 text-xs gap-1"
              >
                <Download className="h-3.5 w-3.5" />
                Export
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={resetForm}
                className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Create User
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px_120px] gap-2.5">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, email or role..."
                className="pl-8 h-9 text-xs"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
            >
              <option value="All Roles">All Roles</option>
              {Array.from(new Set([...roleOptions, ...users.map((u) => u.role).filter(Boolean)])).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
            >
              <option value="All Status">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-2 text-left font-semibold">User</th>
                  <th className="py-2 text-left font-semibold">Role</th>
                  <th className="py-2 text-left font-semibold">Access Profile</th>
                  <th className="py-2 text-left font-semibold">Branch</th>
                  <th className="py-2 text-center font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {paginated.map((u) => (
                  <tr key={u.id} className="hover:bg-muted/30">
                    <td className="py-2.5 whitespace-nowrap">
                      <div className="font-semibold text-foreground">{u.name}</div>
                      <div className="text-[11px] text-muted-foreground">{u.email}</div>
                    </td>
                    <td className="py-2.5">
                      <Badge variant="secondary" className="text-[10px]">
                        {u.role}
                      </Badge>
                    </td>
                    <td className="py-2.5">
                      {u.accessProfile ? (
                        <span className="text-foreground">{u.accessProfile}</span>
                      ) : (
                        <span className="text-rose-600 font-medium">Not assigned</span>
                      )}
                    </td>
                    <td className="py-2.5">
                      {u.branch ? (
                        <span className="text-foreground">{u.branch}</span>
                      ) : (
                        <span className="text-rose-600 font-medium">Not assigned</span>
                      )}
                    </td>
                    <td className="py-2.5 text-center">
                      <Badge
                        variant="ghost"
                        className={cn(
                          'text-[10px] px-2 py-0 rounded-full',
                          u.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        )}
                      >
                        {u.status}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        aria-label={u.status === 'Active' ? `Deactivate ${u.name}` : `Activate ${u.name}`}
                        title={u.status === 'Active' ? 'Deactivate user' : 'Activate user'}
                        onClick={async () => {
                          const nextActive = u.status !== 'Active';
                          const nextStatus: 'Active' | 'Inactive' = nextActive ? 'Active' : 'Inactive';
                          try {
                            if (/^\d+$/.test(String(u.id))) {
                              await platformConfigApi.updateUser(
                                {
                                  id: Number(u.id),
                                  username: u.username || u.name,
                                  is_active: nextActive,
                                },
                                selectedTenantDb
                              );
                            }
                            setUsers((prev) =>
                              prev.map((item) =>
                                item.id === u.id ? { ...item, status: nextStatus } : item
                              )
                            );
                            toast.success(
                              nextActive
                                ? `Activated "${u.name}"`
                                : `Deactivated "${u.name}" (Inactive)`
                            );
                          } catch (err: any) {
                            toast.error(err?.message || 'Failed to update user status');
                          }
                        }}
                        className="inline-flex items-center cursor-pointer align-middle"
                      >
                        {u.status === 'Active' ? (
                          <PauseCircle className="h-3.5 w-3.5 text-amber-600 hover:text-amber-700" />
                        ) : (
                          <PlayCircle className="h-3.5 w-3.5 text-emerald-600 hover:text-emerald-700" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${u.name}`}
                        title="Edit user"
                        onClick={() => {
                          setEditingId(u.id);
                          setFullName(u.name);
                          setUsername(u.username || '');
                          setEmail(u.email);
                          setMobile(u.mobile);
                          setRole(u.role);
                          setAccessProfile(u.accessProfile);
                          setBranch(u.branch || '');
                          setModules(u.modules);
                          setIsActive(u.status === 'Active');
                        }}
                        className="inline-flex items-center cursor-pointer align-middle"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[#6222cc]" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Reset password for ${u.name}`}
                        title="Reset password"
                        onClick={async () => {
                          if (!u.email) {
                            toast.error('User does not have an email address');
                            return;
                          }
                          try {
                            const res = await platformConfigApi.sendUserPasswordReset(
                              {
                                id: u.id,
                                username: u.username || u.name,
                                email: u.email,
                                tenantSlug: selectedTenantDb || selectedTenant,
                              },
                              selectedTenantDb
                            );
                            toast.success(
                              res?.Message || `Password reset email sent to ${u.email}`
                            );
                          } catch (err: any) {
                            toast.error(err?.message || 'Failed to send password reset email');
                          }
                        }}
                        className="inline-flex items-center cursor-pointer align-middle"
                      >
                        <KeyRound className="h-3.5 w-3.5 text-[#6222cc]" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${u.name}`}
                        title="Delete user"
                        onClick={async () => {
                          try {
                            if (/^\d+$/.test(String(u.id))) {
                              await platformConfigApi.deleteUser(u.id, selectedTenantDb, u.username || u.name);
                            }
                            setUsers((prev) => prev.filter((item) => item.id !== u.id));
                            toast.success(`Removed ${u.name} from database`);
                          } catch (err: any) {
                            toast.error(err?.message || 'Failed to delete user');
                          }
                        }}
                        className="inline-flex items-center cursor-pointer align-middle"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border text-xs">
            <span className="text-muted-foreground">
              Showing {filtered.length === 0 ? 0 : (safePage - 1) * rowsPerPage + 1} –{' '}
              {Math.min(safePage * rowsPerPage, filtered.length)} of {filtered.length} users
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  onClick={() => setPage(pNum)}
                  className={cn(
                    'h-7 w-7 rounded-md text-xs font-semibold cursor-pointer border',
                    pNum === safePage
                      ? 'bg-[#6222cc] text-white border-[#6222cc]'
                      : 'bg-background text-foreground border-border hover:bg-muted'
                  )}
                >
                  {pNum}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right Column: Create / Edit User */}
        <section className="xl:col-span-5 bg-card border border-border rounded-xl p-5 shadow-sm">
          <form onSubmit={handleSubmitUser} className="space-y-4">
            <div className="flex items-start gap-2.5">
              <UserPlus className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  {editingId ? 'Edit User' : 'Create User'}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Connect the user to a role, profile and branch.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <Label className="text-xs">
                  Full Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Username</Label>
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. doremon"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">
                  Email Address <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Mobile Number</Label>
                <Input
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">
                  Role <span className="text-destructive">*</span>
                </Label>
                {roles.length === 0 ? (
                  <div className="flex h-9 items-center justify-between rounded-lg border border-amber-300 bg-amber-50/70 px-2.5 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                    <span>First create a role</span>
                    <button
                      type="button"
                      onClick={onGoRoles}
                      className="font-semibold text-[#6222cc] underline hover:text-[#521bb0]"
                    >
                      Roles &amp; Access
                    </button>
                  </div>
                ) : (
                  <select
                    value={effectiveRoleName}
                    onChange={(e) => {
                      const nextRole = e.target.value;
                      setRole(nextRole);
                      const validForRole = profiles
                        .filter((p) => (p.roleName || '').trim().toLowerCase() === nextRole.toLowerCase())
                        .map((p) => p.name);
                      if (!validForRole.includes(accessProfile)) {
                        setAccessProfile(validForRole[0] || '');
                      }
                    }}
                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs focus:border-[#6222cc] focus:outline-none"
                  >
                    {roleOptions.map((rOpt) => (
                      <option key={rOpt} value={rOpt}>
                        {rOpt}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="space-y-1">
                <Label className="text-xs">
                  Access Profile <span className="text-destructive">*</span>
                </Label>
                <select
                  value={
                    filteredProfileOptions.includes(accessProfile)
                      ? accessProfile
                      : filteredProfileOptions[0] || ''
                  }
                  onChange={(e) => setAccessProfile(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs focus:border-[#6222cc] focus:outline-none"
                >
                  {filteredProfileOptions.length === 0 ? (
                    <option value="">No access profile linked to this role</option>
                  ) : (
                    filteredProfileOptions.map((pOpt) => (
                      <option key={pOpt} value={pOpt}>
                        {pOpt}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">
                  Branch <span className="text-destructive">*</span>
                </Label>
                <select
                  required
                  value={branch || onboardingDefaults?.defaultBranch || branchOptions[0] || ''}
                  onChange={(e) => setBranch(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs focus:border-[#6222cc] focus:outline-none"
                >
                  <option value="">Select branch...</option>
                  {Array.from(new Set([...(branch ? [branch] : []), ...branchOptions])).map((bOpt) => (
                    <option key={bOpt} value={bOpt}>
                      {bOpt}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Tenant</Label>
                <div className="flex h-9 w-full items-center rounded-lg border border-input bg-muted/40 px-2.5 text-xs font-medium text-muted-foreground">
                  {selectedTenant || 'All Tenants (Global Default)'}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <p className="text-xs font-semibold text-foreground">
                Module Access{' '}
                <span className="font-normal text-muted-foreground">
                  (from the role, view only)
                </span>
              </p>
              <div className="rounded-lg border border-border divide-y divide-border/60 text-xs">
                {roleModulePreview.length === 0 ? (
                  <p className="p-2.5 text-[11px] text-muted-foreground">
                    No modules enabled for this role.
                  </p>
                ) : (
                  roleModulePreview.map((item) => (
                    <div
                      key={item.module}
                      className="px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <span className="font-semibold text-foreground">{item.module}</span>
                      <span className="text-[11px] text-muted-foreground">{item.summary}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-2 pt-1 text-xs">
              <p className="font-semibold text-foreground flex items-center gap-1.5">
                <Settings className="h-3.5 w-3.5 text-[#6222cc]" />
                User Settings
              </p>
              <div className="flex items-center justify-between">
                <span>Active User</span>
                <ToggleSwitch checked={isActive} onCheckedChange={setIsActive} />
              </div>
              <div className="flex items-center justify-between">
                <span>Force Password Change at First Login</span>
                <ToggleSwitch
                  checked={forcePasswordChange}
                  onCheckedChange={setForcePasswordChange}
                />
              </div>
              <div className="flex items-center justify-between">
                <span>Set Password Manually</span>
                <ToggleSwitch
                  checked={setPasswordManually}
                  onCheckedChange={setSetPasswordManually}
                />
              </div>
              {setPasswordManually && (
                <div className="space-y-1 pt-1">
                  <Label className="text-xs">Password</Label>
                  <Input
                    type="password"
                    value={manualPassword}
                    onChange={(e) => setManualPassword(e.target.value)}
                    placeholder="Enter user password"
                    className="h-9 text-xs"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <Button type="button" variant="outline" size="sm" onClick={resetForm}>
                <X className="h-3.5 w-3.5 mr-1" />
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                className="bg-[#6222cc] hover:bg-[#521bb0] text-white font-semibold"
              >
                <Check className="h-3.5 w-3.5 mr-1" />
                {editingId ? 'Save User' : 'Create User'}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
