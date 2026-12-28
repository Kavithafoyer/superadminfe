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
  organizationOptions = [],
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
  organizationOptions?: Array<{ id: number; name: string }>;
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
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [designation, setDesignation] = useState('');
  const [organizationId, setOrganizationId] = useState<number>(defaultOrgId || 1);
  const [userPhotoBase64, setUserPhotoBase64] = useState('');
  const [userPhotoName, setUserPhotoName] = useState('');
  const [buildingNo, setBuildingNo] = useState('');
  const [street, setStreet] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [country, setCountry] = useState('');
  const [userType, setUserType] = useState('User');
  const [urlVal, setUrlVal] = useState('');
  const [rollName, setRollName] = useState('');
  const [reportingTo, setReportingTo] = useState<number>(0);
  const [dailySummaryEmail, setDailySummaryEmail] = useState(true);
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
    setFirstName('');
    setLastName('');
    setUsername('');
    setDesignation('');
    setOrganizationId(organizationOptions[0]?.id ?? defaultOrgId ?? 1);
    setUserPhotoBase64('');
    setUserPhotoName('');
    setBuildingNo('');
    setStreet('');
    setArea('');
    setCity('');
    setStateVal('');
    setCountry('');
    setUserType('User');
    setUrlVal('');
    setRollName('');
    setReportingTo(0);
    setDailySummaryEmail(true);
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
    const combinedName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
    if (!firstName.trim() || !email.trim()) {
      toast.error('First Name and Email Address are required');
      return;
    }
    const initials = combinedName
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('');
    const fName = firstName.trim();
    const lName = lastName.trim();

    const resolvedOrgId = organizationId || organizationOptions[0]?.id || defaultOrgId || 1;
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
    const effectiveDesignation = (designation.trim() || effectiveRole).slice(0, 20);
    const effectiveCity = effectiveBranch;
    const parsedBuildingNo = buildingNo.trim() ? parseInt(buildingNo.trim(), 10) || 0 : 0;
    const reporterUser = reportingTo
      ? users.find((u) => Number(u.id) === Number(reportingTo))
      : undefined;
    const effectiveReporterName = reporterUser
      ? (reporterUser.username || reporterUser.name).slice(0, 20)
      : '';

    try {
      if (editingId && /^\d+$/.test(String(editingId))) {
        await platformConfigApi.updateUser({
          id: Number(editingId),
          Organization_Id: resolvedOrgId,
          ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
          username: effectiveUsername,
          First_Name: fName,
          Last_Name: lName,
          first_name: fName,
          last_name: lName,
          Full_Name: combinedName,
          email: email.trim(),
          Mobile_Number: mobile.trim(),
          PhoneNo: mobile.trim(),
          Role_Name: effectiveRole || undefined,
          Roll_Name: rollName.trim() || effectiveRole || '',
          Designation: effectiveDesignation,
          UserType: userType || 'User',
          BuildingHuseNo: parsedBuildingNo,
          Street: street.trim(),
          Area: area.trim(),
          City: effectiveCity,
          State: stateVal.trim(),
          Country: country.trim(),
          Url: urlVal.trim(),
          Edu_Reporting_to: reportingTo || 0,
          Edu_Reporter_Name: effectiveReporterName,
          Daily_Summary_Email: dailySummaryEmail,
          Password_Status: forcePasswordChange,
          ...(userPhotoBase64 && userPhotoName
            ? { User_Photo: userPhotoBase64, User_Photo_Name: userPhotoName }
            : {}),
          Access_Profile: effectiveProfile || undefined,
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
                  name: combinedName,
                  firstName: fName,
                  lastName: lName,
                  designation: effectiveDesignation,
                  organizationId: resolvedOrgId,
                  buildingNo: parsedBuildingNo,
                  street: street.trim(),
                  area: area.trim(),
                  city: effectiveCity,
                  state: stateVal.trim(),
                  country: country.trim(),
                  userType: userType || 'User',
                  url: urlVal.trim(),
                  rollName: rollName.trim(),
                  reportingTo: reportingTo || 0,
                  reporterName: effectiveReporterName,
                  dailySummaryEmail,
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
        toast.success(`Updated user "${combinedName}" in database`);
      } else {
        const todayIso = new Date().toISOString().slice(0, 10);
        const createdUsername = effectiveUsername || email.trim().split('@')[0] + '_' + Date.now().toString().slice(-3);
        const created = await platformConfigApi.createUser({
          Organization_Id: resolvedOrgId,
          ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
          username: createdUsername,
          password: setPasswordManually && manualPassword.trim() ? manualPassword.trim() : `Temp@${Date.now().toString().slice(-4)}`,
          User_Photo: userPhotoBase64 || '',
          User_Photo_Name: userPhotoBase64 ? (userPhotoName || 'user_photo.png') : '',
          User_PwdUpdatedate: todayIso,
          Created_Date: todayIso,
          Updated_Date: todayIso,
          First_Name: fName,
          Last_Name: lName,
          first_name: fName,
          last_name: lName,
          Full_Name: combinedName,
          email: email.trim(),
          Mobile_Number: mobile.trim(),
          PhoneNo: mobile.trim(),
          Role_Name: effectiveRole || undefined,
          Roll_Name: rollName.trim() || effectiveRole || '',
          Designation: effectiveDesignation,
          UserType: userType || 'User',
          BuildingHuseNo: parsedBuildingNo,
          Street: street.trim(),
          Area: area.trim(),
          City: effectiveCity,
          State: stateVal.trim(),
          Country: country.trim(),
          Url: urlVal.trim(),
          Edu_Reporting_to: reportingTo || 0,
          Edu_Reporter_Name: effectiveReporterName,
          Daily_Summary_Email: dailySummaryEmail,
          Password_Status: forcePasswordChange,
          Access_Profile: effectiveProfile || undefined,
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
          name: combinedName,
          firstName: fName,
          lastName: lName,
          designation: effectiveDesignation,
          organizationId: resolvedOrgId,
          buildingNo: parsedBuildingNo,
          street: street.trim(),
          area: area.trim(),
          city: effectiveCity,
          state: stateVal.trim(),
          country: country.trim(),
          userType: userType || 'User',
          url: urlVal.trim(),
          rollName: rollName.trim(),
          reportingTo: reportingTo || 0,
          reporterName: effectiveReporterName,
          dailySummaryEmail,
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
                          const nameParts = (u.name || '').trim().split(/\s+/);
                          setFirstName(u.firstName || nameParts[0] || '');
                          setLastName(u.lastName || nameParts.slice(1).join(' ') || '');
                          setUsername(u.username || '');
                          setDesignation(u.designation || u.role || '');
                          setOrganizationId(u.organizationId || organizationOptions[0]?.id || defaultOrgId || 1);
                          setBuildingNo(u.buildingNo ? String(u.buildingNo) : '');
                          setStreet(u.street || '');
                          setArea(u.area || '');
                          setCity(u.city || u.branch || '');
                          setStateVal(u.state || '');
                          setCountry(u.country || '');
                          setUserType(u.userType || 'User');
                          setUrlVal(u.url || '');
                          setRollName(u.rollName || '');
                          setReportingTo(u.reportingTo || 0);
                          setDailySummaryEmail(u.dailySummaryEmail !== undefined ? u.dailySummaryEmail : true);
                          setEmail(u.email);
                          setMobile(u.mobile === '-' ? '' : u.mobile);
                          setRole(u.role);
                          setAccessProfile(u.accessProfile);
                          setBranch(u.branch || '');
                          setModules(u.modules);
                          setIsActive(u.status === 'Active');
                          setForcePasswordChange(u.forcePasswordChange);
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
                  First Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="First name"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Last Name</Label>
                <Input
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Last name"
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
                <Label className="text-xs">Designation</Label>
                <Input
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  maxLength={20}
                  placeholder="e.g. Sales Exec"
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
                <Label className="text-xs">Organization</Label>
                <select
                  value={organizationId || organizationOptions[0]?.id || defaultOrgId || 1}
                  onChange={(e) => setOrganizationId(Number(e.target.value))}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs focus:border-[#6222cc] focus:outline-none"
                >
                  {organizationOptions.length === 0 ? (
                    <option value={defaultOrgId || 1}>Organization #{defaultOrgId || 1}</option>
                  ) : (
                    organizationOptions.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">User Type</Label>
                <select
                  value={userType}
                  onChange={(e) => setUserType(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs focus:border-[#6222cc] focus:outline-none"
                >
                  <option value="User">User</option>
                  <option value="Admin">Admin</option>
                  <option value="SuperAdmin">SuperAdmin</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Reporting To</Label>
                <select
                  value={reportingTo}
                  onChange={(e) => setReportingTo(Number(e.target.value))}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs focus:border-[#6222cc] focus:outline-none"
                >
                  <option value={0}>None</option>
                  {users
                    .filter((u) => /^\d+$/.test(String(u.id)) && String(u.id) !== String(editingId || ''))
                    .map((u) => (
                      <option key={u.id} value={Number(u.id)}>
                        {u.name} ({u.username || u.email})
                      </option>
                    ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">URL (Optional)</Label>
                <Input
                  value={urlVal}
                  onChange={(e) => setUrlVal(e.target.value)}
                  placeholder="https://..."
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">User Photo (Optional)</Label>
                <Input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) {
                      setUserPhotoBase64('');
                      setUserPhotoName('');
                      return;
                    }
                    setUserPhotoName(file.name);
                    const reader = new FileReader();
                    reader.onload = () => {
                      const result = String(reader.result || '');
                      setUserPhotoBase64(result.includes(',') ? result.split(',')[1] : result);
                    };
                    reader.readAsDataURL(file);
                  }}
                  className="h-9 text-xs file:mr-2 file:text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Building No</Label>
                <Input
                  type="number"
                  value={buildingNo}
                  onChange={(e) => setBuildingNo(e.target.value)}
                  placeholder="e.g. 12"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Street</Label>
                <Input
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Street"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Area</Label>
                <Input
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="Area"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">State</Label>
                <Input
                  value={stateVal}
                  onChange={(e) => setStateVal(e.target.value)}
                  placeholder="State"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Country</Label>
                <Input
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Country"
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
                  Branch (City) <span className="text-destructive">*</span>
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
                <span>Daily Summary Email</span>
                <ToggleSwitch
                  checked={dailySummaryEmail}
                  onCheckedChange={setDailySummaryEmail}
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
