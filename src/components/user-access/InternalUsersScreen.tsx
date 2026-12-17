'use client';

import React, { useState, useMemo } from 'react';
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
  Key,
  MoreVertical,
  Crown,
  Shield,
  Layers,
  TrendingUp,
  Wrench,
  Headphones,
  Wallet,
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
import { cn } from '@/lib/utils';

interface InternalUser {
  id: number;
  initials: string;
  avatarColor: string;
  name: string;
  email: string;
  employeeId: string;
  department: string;
  role: string;
  roleTone: string;
  accessGroups: string;
  status: 'Active' | 'Pending' | 'Suspended';
  lastLogin: string;
}

const INITIAL_USERS: InternalUser[] = [
  { id: 1, initials: 'NR', avatarColor: 'bg-indigo-100 text-indigo-700', name: 'N. R. Patnaik', email: 'nr.patnaik@foyertech.com', employeeId: 'EMP001', department: 'Management', role: 'Super Admin', roleTone: 'bg-purple-100 text-purple-700', accessGroups: 'All Access', status: 'Active', lastLogin: '02 Dec 2026, 09:24 AM' },
  { id: 2, initials: 'RK', avatarColor: 'bg-blue-100 text-blue-700', name: 'Rajesh Kumar', email: 'rajesh.k@foyertech.com', employeeId: 'EMP002', department: 'Technology', role: 'Admin', roleTone: 'bg-sky-100 text-sky-700', accessGroups: 'Product, Implementation', status: 'Active', lastLogin: '02 Dec 2026, 08:47 AM' },
  { id: 3, initials: 'SV', avatarColor: 'bg-emerald-100 text-emerald-700', name: 'Sridevi V', email: 'sridevi.v@foyertech.com', employeeId: 'EMP003', department: 'Products', role: 'Product Manager', roleTone: 'bg-indigo-100 text-indigo-700', accessGroups: 'Education, CRM', status: 'Active', lastLogin: '01 Dec 2026, 06:15 PM' },
  { id: 4, initials: 'AK', avatarColor: 'bg-amber-100 text-amber-700', name: 'Anand K', email: 'anand.k@foyertech.com', employeeId: 'EMP004', department: 'Sales', role: 'Sales Admin', roleTone: 'bg-blue-100 text-blue-700', accessGroups: 'Sales & Marketing', status: 'Active', lastLogin: '01 Dec 2026, 04:22 PM' },
  { id: 5, initials: 'PM', avatarColor: 'bg-rose-100 text-rose-700', name: 'Priya M', email: 'priya.m@foyertech.com', employeeId: 'EMP005', department: 'Implementation', role: 'Implementation Lead', roleTone: 'bg-emerald-100 text-emerald-700', accessGroups: 'Implementation', status: 'Active', lastLogin: '01 Dec 2026, 11:38 AM' },
  { id: 6, initials: 'RG', avatarColor: 'bg-violet-100 text-violet-700', name: 'Raghav G', email: 'raghav.g@foyertech.com', employeeId: 'EMP006', department: 'Support', role: 'Support Admin', roleTone: 'bg-amber-100 text-amber-700', accessGroups: 'Support & Tickets', status: 'Pending', lastLogin: '—' },
  { id: 7, initials: 'MT', avatarColor: 'bg-cyan-100 text-cyan-700', name: 'Muthu T', email: 'muthu.t@foyertech.com', employeeId: 'EMP007', department: 'Finance', role: 'Finance Manager', roleTone: 'bg-purple-100 text-purple-700', accessGroups: 'Finance', status: 'Suspended', lastLogin: '28 Nov 2026, 05:14 PM' },
];

const roleIcon = (role: string) => {
  if (role.includes('Super')) return Crown;
  if (role.includes('Product')) return Layers;
  if (role.includes('Sales')) return TrendingUp;
  if (role.includes('Implementation')) return Wrench;
  if (role.includes('Support')) return Headphones;
  if (role.includes('Finance')) return Wallet;
  return Shield;
};

export function InternalUsersScreen() {
  const [users, setUsers] = useState<InternalUser[]>(INITIAL_USERS);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All Roles');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    employeeId: '',
    department: 'Technology',
    role: 'Admin',
    accessGroups: 'Product, Implementation',
    status: 'Active' as InternalUser['status'],
  });

  const filtered = useMemo(() => {
    return users.filter((u) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.employeeId.toLowerCase().includes(q);
      const matchesRole = roleFilter === 'All Roles' || u.role === roleFilter;
      const matchesStatus = statusFilter === 'All Status' || u.status === statusFilter;
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const uniqueRoles = useMemo(() => ['All Roles', ...Array.from(new Set(users.map((u) => u.role)))], [users]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      name: '',
      email: '',
      employeeId: `EMP00${users.length + 1}`,
      department: 'Technology',
      role: 'Admin',
      accessGroups: 'All Access',
      status: 'Active',
    });
    setModalOpen(true);
  };

  const openEdit = (u: InternalUser) => {
    setEditingId(u.id);
    setForm({
      name: u.name,
      email: u.email,
      employeeId: u.employeeId,
      department: u.department,
      role: u.role,
      accessGroups: u.accessGroups,
      status: u.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      toast.error('Name and email are required');
      return;
    }
    const initials = form.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('');
    if (editingId) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === editingId ? { ...u, ...form, initials: initials || u.initials } : u
        )
      );
      toast.success('Internal user updated');
    } else {
      setUsers((prev) => [
        {
          id: Date.now(),
          initials: initials || 'IU',
          avatarColor: 'bg-indigo-100 text-indigo-700',
          ...form,
          roleTone: 'bg-indigo-100 text-indigo-700',
          lastLogin: 'Just now',
        },
        ...prev,
      ]);
      toast.success('Internal user added');
    }
    setModalOpen(false);
  };

  return (
    <UserAccessShell
      activeTab="internal-users"
      title="Internal Users"
      description="Manage internal users, roles, permissions and access for your organization."
    >
      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiTile label="Total Users" value={123 + (users.length - INITIAL_USERS.length)} icon={Users} tone="purple" />
        <KpiTile label="Active Users" value={118} icon={CheckCircle2} tone="green" />
        <KpiTile label="Pending Approvals" value={3} icon={Clock} tone="amber" />
        <KpiTile label="Suspended" value={2} icon={Ban} tone="rose" />
        <KpiTile label="Roles" value={12} icon={KeyRound} tone="blue" />
        <KpiTile label="Access Groups" value={8} icon={UserCheck} tone="indigo" />
      </div>

      {/* Main Directory Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">
            Internal Users ({123 + (users.length - INITIAL_USERS.length)})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email or employee ID"
                className="pl-8 h-9 text-xs bg-slate-50/70"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
            >
              {uniqueRoles.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
            >
              <option value="All Status">All Status</option>
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Suspended">Suspended</option>
            </select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => toast.info('CSV import template ready')}
              className="h-9 text-xs gap-1.5"
            >
              <Upload className="h-3.5 w-3.5" />
              Import
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={openCreate}
              className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5"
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
                    checked={selectedIds.length === filtered.length && filtered.length > 0}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? filtered.map((u) => u.id) : [])
                    }
                    className="rounded border-slate-300 accent-[#6222cc]"
                  />
                </th>
                <th className="py-3 px-3">User</th>
                <th className="py-3 px-3">Employee ID</th>
                <th className="py-3 px-3">Department</th>
                <th className="py-3 px-3">Role</th>
                <th className="py-3 px-3">Access Groups</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Last Login</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => {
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
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <div className={cn('h-8 w-8 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0', u.avatarColor)}>
                          {u.initials}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">{u.name}</div>
                          <div className="text-[11px] text-slate-500">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-700">{u.employeeId}</td>
                    <td className="py-3 px-3 text-slate-700">{u.department}</td>
                    <td className="py-3 px-3">
                      <span className={cn('inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold', u.roleTone)}>
                        <RoleIcon className="h-3 w-3" />
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-medium">
                        {u.accessGroups}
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
                          onClick={() => toast.success(`Password reset link sent to ${u.email}`)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"
                          title="Reset Credentials"
                        >
                          <Key className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextStatus = u.status === 'Active' ? 'Suspended' : 'Active';
                            setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, status: nextStatus } : x)));
                            toast.success(`${u.name} marked ${nextStatus}`);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                          title="Toggle Status"
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit User Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Internal User' : 'Add Internal User'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Full Name *</label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Ananya R" className="h-9 text-xs" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Employee ID</label>
                <Input value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} className="h-9 text-xs" />
              </div>
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Work Email *</label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="user@foyertech.com" className="h-9 text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Department</label>
                <Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="h-9 text-xs" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Role</label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full h-9 rounded-lg border border-slate-200 px-2 text-xs">
                  <option value="Super Admin">Super Admin</option>
                  <option value="Admin">Admin</option>
                  <option value="Product Manager">Product Manager</option>
                  <option value="Sales Admin">Sales Admin</option>
                  <option value="Implementation Lead">Implementation Lead</option>
                  <option value="Support Admin">Support Admin</option>
                  <option value="Finance Manager">Finance Manager</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Access Groups</label>
                <Input value={form.accessGroups} onChange={(e) => setForm({ ...form, accessGroups: e.target.value })} className="h-9 text-xs" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as InternalUser['status'] })} className="w-full h-9 rounded-lg border border-slate-200 px-2 text-xs">
                  <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-[#6222cc] hover:bg-[#521cb0] text-white">
                {editingId ? 'Save Changes' : 'Add User'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </UserAccessShell>
  );
}
