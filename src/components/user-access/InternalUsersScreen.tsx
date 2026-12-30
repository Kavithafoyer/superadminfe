'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  Users,
  CheckCircle2,
  Clock,
  Ban,
  KeyRound,
  UserCheck,
  Search,
  UserPlus,
  Plus,
  Eye,
  Pencil,
  Trash2,
  Crown,
  Shield,
  Layers,
  TrendingUp,
  Wrench,
  Headphones,
  Wallet,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Send,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { cn } from '@/lib/utils';
import { useTicketIdentity } from '@/components/ticket-management/ticketUiHelpers';
import { extractTicketApiError } from '@/service/api/ticketManagementApi';
import { useGetSuperAdminRolesQuery } from '@/service/api/superAdminMenuRoleApi';
import {
  BackendInternalUserRecord,
  useDeleteInternalUserMutation,
  useFilterInternalUsersQuery,
  useGetInternalUsersDashboardKpiQuery,
  useGetInternalUsersListQuery,
  useInviteInternalUserMutation,
  useSearchInternalUsersQuery,
  useUpdateInternalUserMutation,
} from '@/service/api/internalUsersApi';

interface InternalUser {
  id: number;
  initials: string;
  avatarColor: string;
  name: string;
  email: string;
  employeeId: string;
  department: string;
  role: string;
  roleId: number | null;
  roleTone: string;
  accessGroups: string;
  accessGroupIds: number[];
  status: 'Active' | 'Pending' | 'Suspended';
  lastLogin: string;
  phone: string;
  username: string;
  userType: string;
  allRoles: string[];
  isSuperuser: boolean;
}

const AVATAR_TONES = [
  'bg-indigo-100 text-indigo-700',
  'bg-blue-100 text-blue-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-violet-100 text-violet-700',
  'bg-cyan-100 text-cyan-700',
];

const ROLE_TONES: Record<string, string> = {
  'Super Admin': 'bg-purple-100 text-purple-700',
  Admin: 'bg-sky-100 text-sky-700',
  'Product Manager': 'bg-indigo-100 text-indigo-700',
  'Sales Admin': 'bg-blue-100 text-blue-700',
  'Implementation Lead': 'bg-emerald-100 text-emerald-700',
  'Support Admin': 'bg-amber-100 text-amber-700',
  'Finance Manager': 'bg-purple-100 text-purple-700',
};

const roleIcon = (role: string) => {
  const low = role.toLowerCase();
  if (low.includes('super')) return Crown;
  if (low.includes('product')) return Layers;
  if (low.includes('sales')) return TrendingUp;
  if (low.includes('implementation')) return Wrench;
  if (low.includes('support')) return Headphones;
  if (low.includes('finance')) return Wallet;
  return Shield;
};

function formatLastLogin(raw?: string | null): string {
  if (!raw) return '—';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function mapBackendUser(u: BackendInternalUserRecord, idx: number): InternalUser {
  const fullName =
    [u.first_name, u.last_name].filter(Boolean).join(' ').trim() ||
    u.username ||
    u.email ||
    `User #${u.id}`;
  const initials =
    fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('') || 'U';
  const primaryRole =
    (Array.isArray(u.Role_Names) && u.Role_Names[0]) ||
    u.Roll_Name ||
    (u.is_superuser ? 'Super Admin' : 'User');
  const accessGroups =
    Array.isArray(u.Access_Group_Names) && u.Access_Group_Names.length > 0
      ? u.Access_Group_Names.join(', ')
      : u.is_superuser
        ? 'All Access'
        : '—';
  const status: InternalUser['status'] = u.is_active
    ? 'Active'
    : u.last_login
      ? 'Suspended'
      : 'Pending';

  return {
    id: u.id,
    initials,
    avatarColor: AVATAR_TONES[idx % AVATAR_TONES.length],
    name: fullName,
    email: u.email || '—',
    employeeId: u.UserId || `USR-${u.id}`,
    department: u.Designation || u.UserType || '—',
    role: primaryRole,
    roleId: Array.isArray(u.groups) && u.groups.length > 0 ? u.groups[0] : null,
    roleTone: ROLE_TONES[primaryRole] || 'bg-indigo-100 text-indigo-700',
    accessGroups,
    accessGroupIds: Array.isArray(u.Access_Group_Ids) ? u.Access_Group_Ids : [],
    status,
    lastLogin: formatLastLogin(u.last_login),
    phone: (u as any).PhoneNo || (u as any).phone || '—',
    username: u.username || '—',
    userType: u.UserType || 'User',
    allRoles: Array.isArray(u.Role_Names) && u.Role_Names.length > 0 ? u.Role_Names : [primaryRole],
    isSuperuser: Boolean(u.is_superuser),
  };
}

export function InternalUsersScreen() {
  const { identityReady, currentOrgId, currentUserId } = useTicketIdentity();
  const orgId = currentOrgId ?? 1;

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All Roles');
  const [statusFilter, setStatusFilter] = useState('Active');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [viewUser, setViewUser] = useState<InternalUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InternalUser | null>(null);
  const [form, setForm] = useState({
    email: '',
    userType: 'User',
    role: '',
  });

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  // Determine active backend query mode:
  // - List: GET useradmin/UserAdditional/?is_active=True&Organization_Id=1&page=1
  // - Search: PUT useradmin/UserAdditional/ { page, search, Organization_Id, is_active }
  // - Filter: POST useradmin/UserAdditional/ { page, Organization_Id, role, status, is_active, search }
  const hasRoleFilter = roleFilter !== 'All Roles';
  const hasSpecialStatus = statusFilter === 'Pending' || statusFilter === 'Suspended' || statusFilter === 'All Status';
  const isActiveParam = statusFilter === 'Active' ? true : undefined;

  const queryMode: 'filter' | 'search' | 'list' = useMemo(() => {
    if (hasRoleFilter || hasSpecialStatus) return 'filter';
    if (debouncedSearch) return 'search';
    return 'list';
  }, [hasRoleFilter, hasSpecialStatus, debouncedSearch]);

  const listQuery = useGetInternalUsersListQuery(
    identityReady && queryMode === 'list'
      ? {
          Organization_Id: orgId,
          is_active: 'True',
          page,
        }
      : skipToken
  );

  const searchQuery = useSearchInternalUsersQuery(
    identityReady && queryMode === 'search'
      ? {
          page,
          search: debouncedSearch,
          Organization_Id: orgId,
          is_active: true,
        }
      : skipToken
  );

  const filterQuery = useFilterInternalUsersQuery(
    identityReady && queryMode === 'filter'
      ? {
          page,
          Organization_Id: orgId,
          ...(isActiveParam !== undefined ? { is_active: isActiveParam } : {}),
          ...(statusFilter !== 'All Status' ? { status: statusFilter } : {}),
          ...(hasRoleFilter ? { role: roleFilter } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        }
      : skipToken
  );

  const activeQuery =
    queryMode === 'filter'
      ? filterQuery
      : queryMode === 'search'
        ? searchQuery
        : listQuery;

  const { data: kpiData, refetch: refetchKpi } = useGetInternalUsersDashboardKpiQuery(
    identityReady ? { Organization_Id: orgId } : skipToken
  );

  const { data: superAdminRoles = [] } = useGetSuperAdminRolesQuery();
  const [inviteInternalUser, { isLoading: isInvitingUser }] = useInviteInternalUserMutation();
  const [updateInternalUser, { isLoading: isUpdatingUser }] = useUpdateInternalUserMutation();
  const [deleteInternalUser, { isLoading: isDeletingUser }] = useDeleteInternalUserMutation();
  const isSavingUser = isInvitingUser || isUpdatingUser;

  const users: InternalUser[] = useMemo(() => {
    const raw = activeQuery.data?.results || [];
    return raw.map(mapBackendUser);
  }, [activeQuery.data]);

  const totalCount = activeQuery.data?.count ?? users.length;
  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const isLoading = activeQuery.isLoading || activeQuery.isFetching;

  const roleOptions = useMemo(() => {
    return superAdminRoles.filter((r) => r.is_active !== false && Boolean(r.name));
  }, [superAdminRoles]);
  const uniqueRoles = useMemo(() => {
    const set = new Set<string>();
    roleOptions.forEach((r) => {
      if (r.name) set.add(r.name);
    });
    return ['All Roles', ...Array.from(set)];
  }, [roleOptions]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      email: '',
      userType: 'User',
      role: '',
    });
    setModalOpen(true);
  };

  const openEdit = (u: InternalUser) => {
    setEditingId(u.id);
    setForm({
      email: u.email === '—' ? '' : u.email,
      userType: u.department === 'Admin' ? 'Admin' : 'User',
      role: u.role === '—' ? '' : u.role,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email.trim()) {
      toast.error('Email Id is required');
      return;
    }

    const matchedRole = roleOptions.find(
      (r) =>
        String(r.id) === form.role ||
        r.name.toLowerCase() === form.role.trim().toLowerCase()
    );
    const roleLabel = matchedRole ? matchedRole.name : form.role.trim() || 'User';
    try {
      if (editingId) {
        await updateInternalUser({
          id: editingId,
          Organization_Id: orgId,
          email: form.email.trim(),
          username: form.email.trim(),
          UserType: form.userType || 'User',
          Roll_Name: roleLabel,
          Designation: roleLabel,
          is_active: true,
        }).unwrap();
        toast.success(`Updated user "${form.email.trim()}"`);
      } else {
        const origin =
          typeof window !== 'undefined' ? window.location.origin : 'https://crmfarmsa.crmfarm.in';
        const tenant =
          (typeof window !== 'undefined' && window.location.hostname.split('.')[0]) ||
          'pegatto_superadmin';
        const mailhtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
</head>
<body style="margin:0;padding:32px 16px;background-color:#f4f2fb;font-family:'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,'Helvetica Neue',Arial,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background-color:#ffffff;border:1px solid #e5dff5;border-radius:18px;overflow:hidden;box-shadow:0 12px 30px rgba(76,29,149,0.08);">
    <tr>
      <td style="background-color:#4c1d95;padding:30px 32px;color:#ffffff;">
        <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#6d28d9;color:#ede9fe;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">Pegatto Workspace Invite</span>
        <h1 style="margin:12px 0 4px;font-size:23px;font-weight:700;color:#ffffff;letter-spacing:-0.02em;">You&rsquo;re invited to Pegatto</h1>
        <p style="margin:0;font-size:13px;color:#ddd6fe;">Complete your account setup to access your team workspace.</p>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 32px;">
        <p style="margin:0 0 12px;font-size:15px;font-weight:600;color:#0f172a;">Hello,</p>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#475569;">
          An administrator has invited you to join <strong style="color:#0f172a;">Pegatto SuperAdmin</strong>. Review your assigned access details below and complete your registration within 24 hours.
        </p>

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;margin-bottom:22px;font-size:13px;">
          <tr style="border-bottom:1px solid #f1f5f9;">
            <td style="padding:10px 16px;background-color:#f8fafc;color:#64748b;font-weight:600;width:38%;">Email</td>
            <td style="padding:10px 16px;color:#0f172a;font-weight:600;">${form.email.trim()}</td>
          </tr>
          <tr style="border-bottom:1px solid #f1f5f9;">
            <td style="padding:10px 16px;background-color:#f8fafc;color:#64748b;font-weight:600;">Assigned Role</td>
            <td style="padding:10px 16px;color:#6222cc;font-weight:700;">${roleLabel}</td>
          </tr>
          <tr>
            <td style="padding:10px 16px;background-color:#f8fafc;color:#64748b;font-weight:600;">Account Type</td>
            <td style="padding:10px 16px;color:#0f172a;font-weight:500;">${form.userType || 'User'}</td>
          </tr>
        </table>

        <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 auto 22px;">
          <tr>
            <td align="center" style="border-radius:10px;background-color:#6222cc;">
              <a href="{{url}}" style="display:inline-block;padding:13px 30px;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;letter-spacing:0.01em;">
                Accept Invitation &amp; Register &rarr;
              </a>
            </td>
          </tr>
        </table>

        <div style="border-top:1px solid #e2e8f0;padding-top:16px;font-size:12px;color:#64748b;line-height:1.5;">
          Need help? Contact <a href="mailto:nrpatnaik@foyertech.com" style="color:#6222cc;font-weight:600;text-decoration:none;">nrpatnaik@foyertech.com</a><br />
          <strong style="color:#334155;">Pegatto SuperAdmin Team</strong>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;

        const res = await inviteInternalUser({
          Organization_Id: orgId,
          email: form.email.trim(),
          UserType: form.userType || 'User',
          Tenant: tenant,
          Url: `${origin}/registration`,
          groups: [],
          user_permissions: [],
          mailhtml,
          Created_by: currentUserId || 1,
          mailsubject: 'You are invited to Pegatto SuperAdmin',
          Designation: roleLabel,
          role: roleLabel,
          permissions: matchedRole?.permission_codes || [],
        }).unwrap();
        toast.success(res?.Message || `Invitation sent to "${form.email.trim()}"`);
      }
      setModalOpen(false);
      activeQuery.refetch();
      refetchKpi();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to send user invitation'));
    }
  };

  return (
    <UserAccessShell
      activeTab="internal-users"
      title="Internal Users"
      description="Manage internal users, roles, permissions and access for your organization."
    >
      {/* 6 Live Backend KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiTile label="Total Users" value={kpiData?.total_users ?? totalCount} icon={Users} tone="purple" />
        <KpiTile label="Active Users" value={kpiData?.active_users ?? 0} icon={CheckCircle2} tone="green" />
        <KpiTile label="Pending Approvals" value={kpiData?.pending_approvals ?? 0} icon={Clock} tone="amber" />
        <KpiTile label="Suspended" value={kpiData?.suspended ?? 0} icon={Ban} tone="rose" />
        <KpiTile label="Roles" value={kpiData?.roles ?? 0} icon={KeyRound} tone="blue" />
        <KpiTile label="Access Groups" value={kpiData?.access_groups ?? 0} icon={UserCheck} tone="indigo" />
      </div>

      {/* Main Directory Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">
              Internal Users ({totalCount})
            </h2>
            {isLoading && <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email or username"
                className="pl-8 h-9 text-xs bg-slate-50/70"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
            >
              {uniqueRoles.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                activeQuery.refetch();
                refetchKpi();
              }}
              className="h-9 text-xs gap-1.5 cursor-pointer"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
              Refresh
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={openCreate}
              className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add User
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                <th className="py-3 px-3 w-10">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === users.length && users.length > 0}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? users.map((u) => u.id) : [])
                    }
                    className="rounded border-slate-300 accent-[#6222cc]"
                  />
                </th>
                <th className="py-3 px-3">Employee ID</th>
                <th className="py-3 px-3">User</th>
                <th className="py-3 px-3">Email</th>
                <th className="py-3 px-3">Role</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Last Login</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && users.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                      Loading internal users...
                    </span>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No internal users found matching your current filters.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const RoleIcon = roleIcon(u.role);
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(u.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked ? [...prev, u.id] : prev.filter((x) => x !== u.id)
                            )
                          }
                          className="rounded border-slate-300 accent-[#6222cc]"
                        />
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-700 whitespace-nowrap">{u.employeeId}</td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className={cn('h-8 w-8 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0', u.avatarColor)}>
                            {u.initials}
                          </div>
                          <div className="font-semibold text-slate-900 whitespace-nowrap">{u.name}</div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{u.email}</td>
                      <td className="py-3 px-3">
                        <span className={cn('inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap', u.roleTone)}>
                          <RoleIcon className="h-3 w-3" />
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                            u.status === 'Active' && 'bg-emerald-50 text-emerald-700',
                            u.status === 'Pending' && 'bg-amber-50 text-amber-700',
                            u.status === 'Suspended' && 'bg-rose-50 text-rose-700'
                          )}
                        >
                          {u.status === 'Active' && <CheckCircle2 className="h-3 w-3" />}
                          {u.status === 'Pending' && <Clock className="h-3 w-3" />}
                          {u.status === 'Suspended' && <Ban className="h-3 w-3" />}
                          {u.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-500 whitespace-nowrap">{u.lastLogin}</td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewUser(u)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-indigo-600 hover:border-indigo-300 hover:bg-indigo-50 transition-colors cursor-pointer"
                            title="View Overview"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(u)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#6222cc] hover:border-purple-300 hover:bg-purple-50 transition-colors cursor-pointer"
                            title="Edit User"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete User"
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
        <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {users.length} of {totalCount} users
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 w-8 p-0 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-2.5 h-8 rounded-md bg-[#6222cc] text-white font-semibold flex items-center tabular-nums">
              {page} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 w-8 p-0 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* User Overview Modal */}
      <Dialog open={Boolean(viewUser)} onOpenChange={(open) => !open && setViewUser(null)}>
        <DialogContent className="sm:max-w-lg p-0 overflow-hidden rounded-2xl border-slate-200">
          {viewUser && (
            <>
              <div className="bg-gradient-to-r from-[#6222cc] to-[#8344e8] px-6 py-4 text-white">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        'h-11 w-11 rounded-full flex items-center justify-center font-bold text-sm border-2 border-white/40 shadow-xs shrink-0',
                        viewUser.avatarColor
                      )}
                    >
                      {viewUser.initials}
                    </span>
                    <div>
                      <DialogTitle className="text-base font-bold text-white">
                        {viewUser.name}
                      </DialogTitle>
                      <p className="text-xs text-purple-100 mt-0.5">
                        {viewUser.employeeId} &bull; {viewUser.email}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold',
                      viewUser.status === 'Active'
                        ? 'bg-emerald-500/20 text-emerald-100 border border-emerald-300/40'
                        : viewUser.status === 'Pending'
                          ? 'bg-amber-500/20 text-amber-100 border border-amber-300/40'
                          : 'bg-rose-500/20 text-rose-100 border border-rose-300/40'
                    )}
                  >
                    {viewUser.status}
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-4 bg-slate-50/40 text-xs">
                <div className="rounded-xl border border-slate-200/90 bg-white p-4 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-[#6222cc]">
                    Account &amp; Contact Information
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-slate-500 block">Employee ID</span>
                      <span className="font-semibold text-slate-900">{viewUser.employeeId}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Username</span>
                      <span className="font-semibold text-slate-900">{viewUser.username}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Email Address</span>
                      <span className="font-semibold text-slate-900 break-all">{viewUser.email}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Mobile Number</span>
                      <span className="font-semibold text-slate-900">{viewUser.phone}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">User Type</span>
                      <span className="font-semibold text-slate-900">{viewUser.userType}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Designation</span>
                      <span className="font-semibold text-slate-900">{viewUser.department}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/90 bg-white p-4 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-[#6222cc]">
                    Roles, Access &amp; Activity
                  </h4>
                  <div className="space-y-2.5">
                    <div>
                      <span className="text-slate-500 block mb-1">Assigned Roles</span>
                      <div className="flex flex-wrap gap-1.5">
                        {viewUser.allRoles.map((r) => (
                          <span
                            key={r}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-semibold"
                          >
                            <Shield className="h-3 w-3" />
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <span className="text-slate-500 block">Access Groups</span>
                        <span className="font-semibold text-slate-900">{viewUser.accessGroups}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Last Login</span>
                        <span className="font-semibold text-slate-900">{viewUser.lastLogin}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <DialogFooter className="pt-1">
                  <Button type="button" variant="outline" size="sm" onClick={() => setViewUser(null)}>
                    Close
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      const target = viewUser;
                      setViewUser(null);
                      openEdit(target);
                    }}
                    className="bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit User
                  </Button>
                </DialogFooter>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Add/Edit User Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg p-0 overflow-hidden rounded-2xl border-slate-200">
          <div className="bg-gradient-to-r from-[#6222cc] to-[#8344e8] px-6 py-4 text-white">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-white/15 flex items-center justify-center">
                {editingId ? <Pencil className="h-4 w-4 text-white" /> : <UserPlus className="h-4 w-4 text-white" />}
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-white">
                  {editingId ? 'Edit Internal User' : 'Add Internal User'}
                </DialogTitle>
                <p className="text-xs text-purple-100 mt-0.5">
                  {editingId
                    ? 'Update employee email, user type, and assigned role.'
                    : 'Send a secure registration invitation to onboard an internal employee.'}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSave} className="p-5 space-y-4 bg-slate-50/40 text-xs">
            <div className="rounded-xl border border-slate-200/90 bg-white p-4 space-y-3.5">
              <div>
                <label className="font-semibold text-slate-700 block mb-1.5">Email Id *</label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="e.g. employee@foyertech.com"
                  className="h-9 text-xs"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1.5">User Type</label>
                  <select
                    value={form.userType}
                    onChange={(e) => setForm({ ...form, userType: e.target.value })}
                    className="w-full h-9 rounded-lg border border-slate-200 px-3 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#6222cc]/30"
                  >
                    <option value="User">User</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1.5">Role</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full h-9 rounded-lg border border-slate-200 px-3 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#6222cc]/30"
                  >
                    <option value="">Select Role</option>
                    {roleOptions.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <DialogFooter className="pt-1">
              <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)} disabled={isSavingUser}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isSavingUser} className="bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5 cursor-pointer">
                {isSavingUser ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : editingId ? (
                  <span>Save Changes</span>
                ) : (
                  <>
                    <span>Send Request</span>
                    <Send className="h-3.5 w-3.5" />
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !isDeletingUser && !open && setDeleteTarget(null)}
        isDeleting={isDeletingUser}
        title="Delete Internal User"
        description={
          deleteTarget
            ? `Are you sure you want to remove ${deleteTarget.name} (${deleteTarget.email})?`
            : ''
        }
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteInternalUser(deleteTarget.id).unwrap();
            toast.success(`Deactivated "${deleteTarget.name}"`);
            setDeleteTarget(null);
            activeQuery.refetch();
            refetchKpi();
          } catch (err: any) {
            toast.error(extractTicketApiError(err, 'Failed to deactivate user'));
          }
        }}
      />
    </UserAccessShell>
  );
}
