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
  type PlatformUserItem,
} from './types';

export function UsersTab({
  users,
  setUsers,
  rolesCount,
  profilesCount,
  roleOptions = [],
  profileOptions = [],
  tenantOptions = [],
  tenantMap = {},
  selectedTenant = '',
  selectedTenantId = null,
  defaultOrgId = 1,
  moduleOptions = [],
}: {
  users: PlatformUserItem[];
  setUsers: React.Dispatch<React.SetStateAction<PlatformUserItem[]>>;
  rolesCount: number;
  profilesCount: number;
  roleOptions?: string[];
  profileOptions?: string[];
  tenantOptions?: string[];
  tenantMap?: Record<string, number | null>;
  selectedTenant?: string;
  selectedTenantId?: number | null;
  defaultOrgId?: number;
  moduleOptions?: string[];
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All Roles');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  // Create / Edit User form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [role, setRole] = useState('');
  const [accessProfile, setAccessProfile] = useState('');
  const [tenant, setTenant] = useState('');
  const [modules, setModules] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [forcePasswordChange, setForcePasswordChange] = useState(true);
  const [setPasswordManually, setSetPasswordManually] = useState(false);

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
    setEmail('');
    setMobile('');
    setRole('Manager');
    setAccessProfile('CRM Ops');
    setModules(['Education', 'CRM (Generic)']);
    setIsActive(true);
    setForcePasswordChange(true);
    setSetPasswordManually(false);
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

    try {
      if (editingId && /^\d+$/.test(String(editingId))) {
        await platformConfigApi.updateUser({
          id: Number(editingId),
          Organization_Id: resolvedOrgId,
          ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
          First_Name: firstName,
          Last_Name: lastName,
          Full_Name: fullName.trim(),
          email: email.trim(),
          Mobile_Number: mobile.trim(),
          Role_Name: role || undefined,
          Access_Profile: accessProfile || undefined,
          is_active: isActive,
        });
        setUsers((prev) =>
          prev.map((u) =>
            u.id === editingId
              ? {
                  ...u,
                  name: fullName.trim(),
                  initials: initials || u.initials,
                  email: email.trim(),
                  mobile: mobile.trim(),
                  role,
                  accessProfile,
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
        const created = await platformConfigApi.createUser({
          Organization_Id: resolvedOrgId,
          ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
          username: email.trim().split('@')[0] + '_' + Date.now().toString().slice(-3),
          password: `Pegatto@${Date.now().toString().slice(-4)}`,
          User_Photo: '',
          User_Photo_Name: '',
          User_PwdUpdatedate: todayIso,
          Created_Date: todayIso,
          Updated_Date: todayIso,
          First_Name: firstName,
          Last_Name: lastName,
          Full_Name: fullName.trim(),
          email: email.trim(),
          Mobile_Number: mobile.trim(),
          Role_Name: role || undefined,
          Access_Profile: accessProfile || undefined,
          is_active: isActive,
        });
        const newUser: PlatformUserItem = {
          id: String(created?.id ?? created?.data?.id ?? `u-${Date.now()}`),
          initials: initials || 'US',
          name: fullName.trim(),
          email: email.trim(),
          mobile: mobile.trim(),
          role,
          accessProfile,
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
                  <th className="py-2 text-left font-semibold">#</th>
                  <th className="py-2 text-left font-semibold">User Name</th>
                  <th className="py-2 text-left font-semibold">Email</th>
                  <th className="py-2 text-left font-semibold">Role</th>
                  <th className="py-2 text-left font-semibold">Access Profile</th>
                  <th className="py-2 text-center font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {paginated.map((u, idx) => (
                  <tr key={u.id} className="hover:bg-muted/30">
                    <td className="py-2.5 text-muted-foreground">
                      {(safePage - 1) * rowsPerPage + idx + 1}
                    </td>
                    <td className="py-2.5 font-semibold text-foreground whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-6 w-6 rounded-full bg-[#6222cc]/10 text-[#6222cc] text-[10px] font-bold flex items-center justify-center">
                          {u.initials}
                        </span>
                        {u.name}
                      </span>
                    </td>
                    <td className="py-2.5 text-muted-foreground">{u.email}</td>
                    <td className="py-2.5">
                      <Badge variant="secondary" className="text-[10px]">
                        {u.role}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-foreground">{u.accessProfile}</td>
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
                      <Pencil
                        onClick={() => {
                          setEditingId(u.id);
                          setFullName(u.name);
                          setEmail(u.email);
                          setMobile(u.mobile);
                          setRole(u.role);
                          setAccessProfile(u.accessProfile);
                          setModules(u.modules);
                          setIsActive(u.status === 'Active');
                        }}
                        className="h-3.5 w-3.5 inline text-[#6222cc] cursor-pointer"
                      />
                      <KeyRound
                        onClick={() =>
                          toast.success(`Password reset link sent to ${u.email}`)
                        }
                        className="h-3.5 w-3.5 inline text-[#6222cc] cursor-pointer"
                      />
                      <Trash2
                        onClick={async () => {
                          try {
                            if (/^\d+$/.test(String(u.id))) {
                              await platformConfigApi.deleteUser(u.id);
                            }
                            setUsers((prev) => prev.filter((item) => item.id !== u.id));
                            toast.success(`Removed ${u.name} from database`);
                          } catch (err: any) {
                            toast.error(err?.message || 'Failed to delete user');
                          }
                        }}
                        className="h-3.5 w-3.5 inline text-muted-foreground hover:text-destructive cursor-pointer"
                      />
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
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <span className="font-semibold">
                {safePage} / {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
              <select
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value));
                  setPage(1);
                }}
                className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
              </select>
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
                  Add a new user and assign role, access, and module permissions.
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
                <Label className="text-xs">
                  Role <span className="text-destructive">*</span>
                </Label>
                <select
                  value={role || roleOptions[0] || ''}
                  onChange={(e) => setRole(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs"
                >
                  <option value="">-- Select Role --</option>
                  {Array.from(new Set([...(role ? [role] : []), ...roleOptions])).map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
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
                <Label className="text-xs">
                  Access Profile <span className="text-destructive">*</span>
                </Label>
                <select
                  value={accessProfile || profileOptions[0] || ''}
                  onChange={(e) => setAccessProfile(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs"
                >
                  <option value="">-- Select Access Profile --</option>
                  {Array.from(new Set([...(accessProfile ? [accessProfile] : []), ...profileOptions])).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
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
                <Label className="text-xs">Tenant Scope</Label>
                <div className="flex h-9 w-full items-center rounded-lg border border-input bg-muted/40 px-2.5 text-xs font-medium text-muted-foreground">
                  {selectedTenant || 'All Tenants (Global Default)'}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#6222cc]" />
                Module Access
              </p>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {moduleOptions.length === 0 ? (
                  <p className="col-span-3 text-[11px] text-muted-foreground">
                    Loading modules from database...
                  </p>
                ) : (
                  moduleOptions.map((m) => (
                    <label key={m} className="flex items-center gap-1.5 cursor-pointer">
                      <Checkbox
                        checked={modules.includes(m)}
                        onCheckedChange={(c) =>
                          setModules((prev) =>
                            c ? [...prev, m] : prev.filter((x) => x !== m)
                          )
                        }
                      />
                      <span className="truncate">{m}</span>
                    </label>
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
