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
  Upload,
  Plus,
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
import { useGetAccessRolesListQuery } from '@/service/api/accessGroupsApi';
import { useGetAccessGroupsWithoutPaginationQuery } from '@/service/api/ticketAssignmentApi';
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

  const { data: accessRoles = [] } = useGetAccessRolesListQuery();
  const { data: accessGroupOptions = [] } = useGetAccessGroupsWithoutPaginationQuery();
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
    return accessRoles.filter((r) => !r.Is_Deleted && (r.Role_Name || r.name));
  }, [accessRoles]);
  const uniqueRoles = useMemo(() => {
    const set = new Set<string>();
    roleOptions.forEach((r) => {
      const label = r.Role_Name || r.name;
      if (label) set.add(label);
    });
    users.forEach((u) => {
      if (u.role && u.role !== '—') set.add(u.role);
    });
    return ['All Roles', ...Array.from(set)];
  }, [roleOptions, users]);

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
        (r.Role_Name || r.name).toLowerCase() === form.role.trim().toLowerCase()
    );
    const roleLabel = matchedRole ? matchedRole.Role_Name || matchedRole.name : form.role.trim() || 'User';
    try {
      if (editingId) {
        await updateInternalUser({
          id: editingId,
          Organization_Id: orgId,
          email: form.email.trim(),
          username: form.email.trim(),
          UserType: form.userType || 'User',
          Roll_Name: roleLabel,
          groups: matchedRole ? [matchedRole.id] : [],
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
<html>
<body style="margin:0;padding:24px;background-color:#f5f3ff;font-family:'Segoe UI',Arial,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e9d5ff;box-shadow:0 8px 24px rgba(98,34,204,0.08);">
    <tr>
      <td style="background:linear-gradient(135deg,#6222cc 0%,#7c3aed 50%,#4f46e5 100%);padding:28px 32px;color:#ffffff;">
        <div style="font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#e9d5ff;">Pegatto SuperAdmin</div>
        <h1 style="margin:6px 0 0;font-size:22px;font-weight:700;color:#ffffff;">Welcome to Pegatto Platform!</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 32px;">
        <p style="margin:0 0 12px;font-size:15px;font-weight:700;color:#0f172a;">Dear User,</p>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
          We are delighted to welcome you to our platform! In order to register and create your account, please follow the steps below:
        </p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:22px;">
          <tr>
            <td style="padding:10px 14px;background:#faf5ff;border-left:4px solid #7c3aed;border-radius:8px;margin-bottom:8px;font-size:13px;color:#334155;">
              <strong style="color:#6222cc;">Step 1:</strong> Go to our registration portal using the button below (<a href="{{url}}" style="color:#6222cc;font-weight:600;text-decoration:underline;">Click Here</a>).
            </td>
          </tr>
          <tr><td style="height:8px;"></td></tr>
          <tr>
            <td style="padding:10px 14px;background:#eff6ff;border-left:4px solid #3b82f6;border-radius:8px;font-size:13px;color:#334155;">
              <strong style="color:#2563eb;">Step 2:</strong> Enter your personal details, including your full name, email address, and a secure password.
            </td>
          </tr>
          <tr><td style="height:8px;"></td></tr>
          <tr>
            <td style="padding:10px 14px;background:#ecfdf5;border-left:4px solid #10b981;border-radius:8px;font-size:13px;color:#334155;">
              <strong style="color:#059669;">Step 3:</strong> Click the <strong>"Complete Registration"</strong> button to verify and activate your account, then log in.
            </td>
          </tr>
        </table>
        <div style="text-align:center;margin:24px 0;">
          <a href="{{url}}" style="display:inline-block;padding:12px 28px;background:linear-gradient(135deg,#6222cc,#4f46e5);color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;border-radius:10px;">
            Click Here to Register &rarr;
          </a>
        </div>
        <p style="margin:0 0 10px;font-size:13px;line-height:1.6;color:#64748b;">
          If you have any issues during the registration process or require any assistance, please contact us at <a href="mailto:nrpatnaik@foyertech.com" style="color:#6222cc;font-weight:600;">nrpatnaik@foyertech.com</a>.
        </p>
        <p style="margin:0 0 20px;font-size:13px;line-height:1.6;color:#64748b;">
          Thank you for choosing our platform, and we look forward to having you as a member.
        </p>
        <div style="border-top:1px solid #f1f5f9;padding-top:16px;font-size:13px;color:#334155;">
          Best regards,<br/>
          <strong style="color:#6222cc;">Administrator</strong>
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
          groups: matchedRole ? [matchedRole.id] : [],
          user_permissions: matchedRole?.permissions || [],
          mailhtml,
          Created_by: currentUserId || 1,
          mailsubject: 'Mail for registration',
          Designation: roleLabel,
          role: roleLabel,
          permissions: matchedRole?.permissions || [],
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
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
            >
              <option value="Active">Active</option>
              <option value="All Status">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Suspended">Suspended</option>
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
              variant="outline"
              size="sm"
              onClick={() => toast.info('CSV import template ready')}
              className="h-9 text-xs gap-1.5 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Import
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
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(u)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#6222cc] hover:bg-indigo-50 cursor-pointer"
                            title="Edit User"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Delete User"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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

      {/* Add/Edit User Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Internal User' : 'Add Internal User'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Email Id *</label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Enter Email Id"
                className="h-9 text-xs"
                required
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">User Type</label>
              <select
                value={form.userType}
                onChange={(e) => setForm({ ...form, userType: e.target.value })}
                className="w-full h-9 rounded-lg border border-slate-200 px-2.5 text-xs bg-white"
              >
                <option value="User">User</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full h-9 rounded-lg border border-slate-200 px-2.5 text-xs bg-white"
              >
                <option value="">Select Role</option>
                {roleOptions.map((r) => {
                  const label = r.Role_Name || r.name;
                  return (
                    <option key={r.id} value={label}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)} disabled={isSavingUser}>Cancel</Button>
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
