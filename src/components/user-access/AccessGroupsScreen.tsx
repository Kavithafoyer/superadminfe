'use client';

import React, { useState, useMemo } from 'react';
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
  MoreVertical,
  Shield,
  Layers,
  Calendar,
  ChevronRight,
  Building2,
  CreditCard,
  BarChart3,
  Headphones,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type GroupPermKey = 'view' | 'create' | 'edit' | 'delete';

interface GroupModulePerm {
  id: string;
  name: string;
  icon: React.ElementType;
  perms: Record<GroupPermKey, boolean>;
}

interface AccessGroupItem {
  id: string;
  name: string;
  description: string;
  usersCount: number;
  rolesCount: number;
  productsCount: number;
  createdOn: string;
  status: 'Active' | 'Inactive';
  iconTone: string;
  modules: GroupModulePerm[];
}

const BASE_MODULES: GroupModulePerm[] = [
  { id: 'uam', name: 'User & Access Management', icon: Users, perms: { view: true, create: true, edit: true, delete: false } },
  { id: 'tenant', name: 'Tenant Management', icon: Building2, perms: { view: true, create: true, edit: true, delete: true } },
  { id: 'product', name: 'Product Management', icon: Layers, perms: { view: true, create: true, edit: true, delete: true } },
  { id: 'sub', name: 'Subscription & Billing', icon: CreditCard, perms: { view: true, create: true, edit: true, delete: false } },
  { id: 'reports', name: 'Reports & Analytics', icon: BarChart3, perms: { view: true, create: false, edit: false, delete: false } },
  { id: 'support', name: 'Support & Tickets', icon: Headphones, perms: { view: true, create: true, edit: true, delete: false } },
];

const INITIAL_GROUPS: AccessGroupItem[] = [
  { id: 'g1', name: 'System Administrators', description: 'Full system access and configuration', usersCount: 8, rolesCount: 4, productsCount: 6, createdOn: '10 Jan 2026', status: 'Active', iconTone: 'bg-purple-50 text-purple-600', modules: BASE_MODULES },
  { id: 'g2', name: 'Product Administrators', description: 'Manage product setup and settings across assigned products.', usersCount: 24, rolesCount: 3, productsCount: 6, createdOn: '15 Jan 2026', status: 'Active', iconTone: 'bg-blue-50 text-blue-600', modules: BASE_MODULES },
  { id: 'g3', name: 'Partner Administrators', description: 'Partner portal and partner management', usersCount: 36, rolesCount: 3, productsCount: 5, createdOn: '20 Jan 2026', status: 'Active', iconTone: 'bg-amber-50 text-amber-600', modules: BASE_MODULES },
  { id: 'g4', name: 'Sales Team', description: 'CRM, leads and customer access', usersCount: 72, rolesCount: 2, productsCount: 3, createdOn: '02 Feb 2026', status: 'Active', iconTone: 'bg-emerald-50 text-emerald-600', modules: BASE_MODULES },
  { id: 'g5', name: 'Implementation Team', description: 'Project implementation and onboarding', usersCount: 48, rolesCount: 2, productsCount: 4, createdOn: '11 Feb 2026', status: 'Active', iconTone: 'bg-rose-50 text-rose-600', modules: BASE_MODULES },
  { id: 'g6', name: 'Support Team', description: 'Customer support and ticket management', usersCount: 32, rolesCount: 2, productsCount: 6, createdOn: '19 Feb 2026', status: 'Active', iconTone: 'bg-sky-50 text-sky-600', modules: BASE_MODULES },
  { id: 'g7', name: 'Finance Team', description: 'Invoices, payments and subscriptions', usersCount: 12, rolesCount: 2, productsCount: 6, createdOn: '01 Mar 2026', status: 'Active', iconTone: 'bg-violet-50 text-violet-600', modules: BASE_MODULES },
  { id: 'g8', name: 'Read Only Users', description: 'View-only access to selected modules', usersCount: 78, rolesCount: 1, productsCount: 6, createdOn: '14 Mar 2026', status: 'Active', iconTone: 'bg-slate-100 text-slate-600', modules: BASE_MODULES },
];

export function AccessGroupsScreen() {
  const [groups, setGroups] = useState<AccessGroupItem[]>(INITIAL_GROUPS);
  const [selectedId, setSelectedId] = useState('g2');
  const [search, setSearch] = useState('');
  const [subTab, setSubTab] = useState<'permissions' | 'users' | 'products'>('permissions');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });

  const filteredGroups = useMemo(
    () =>
      groups.filter(
        (g) =>
          g.name.toLowerCase().includes(search.toLowerCase()) ||
          g.description.toLowerCase().includes(search.toLowerCase())
      ),
    [groups, search]
  );

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === selectedId) || groups[0],
    [groups, selectedId]
  );

  const toggleGroupPerm = (moduleId: string, key: GroupPermKey) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== selectedGroup.id) return g;
        return {
          ...g,
          modules: g.modules.map((m) =>
            m.id === moduleId ? { ...m, perms: { ...m.perms, [key]: !m.perms[key] } } : m
          ),
        };
      })
    );
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Group name is required');
    const created: AccessGroupItem = {
      id: `g-${Date.now()}`,
      name: form.name.trim(),
      description: form.description.trim() || 'Custom access group.',
      usersCount: 0,
      rolesCount: 1,
      productsCount: 2,
      createdOn: '04 Dec 2026',
      status: 'Active',
      iconTone: 'bg-indigo-50 text-[#6366f1]',
      modules: BASE_MODULES.map((m) => ({ ...m, perms: { ...m.perms } })),
    };
    setGroups((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setForm({ name: '', description: '' });
    setCreateOpen(false);
    toast.success('Access group created');
  };

  return (
    <UserAccessShell
      activeTab="access-groups"
      title="Access Groups"
      description="Create and manage access groups to organize users and control their permissions efficiently."
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiTile label="Total Groups" value={groups.length + 20} icon={Users} tone="purple" />
        <KpiTile label="Active Groups" value={26} icon={CheckCircle2} tone="green" />
        <KpiTile label="Users in Groups" value={426} icon={UserCheck} tone="blue" />
        <KpiTile label="Avg. Users / Group" value={15} icon={TrendingUp} tone="amber" />
        <KpiTile label="Groups with Custom Access" value={9} icon={Settings} tone="rose" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="h-4 w-4 text-[#6366f1]" /> Access Groups
            </h2>
            <Button type="button" size="sm" onClick={() => setCreateOpen(true)} className="h-8 text-xs bg-[#6366f1] hover:bg-[#4f46e5] text-white gap-1">
              <Plus className="h-3.5 w-3.5" /> Create Group
            </Button>
          </div>
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search groups by name or description..." className="pl-8 h-9 text-xs bg-slate-50/70" />
          </div>

          <div className="divide-y divide-slate-100">
            <div className="grid grid-cols-12 py-2 px-2 text-[11px] font-semibold text-slate-500 items-center">
              <span className="col-span-6 flex items-center gap-2"><input type="checkbox" className="rounded border-slate-300 accent-[#6366f1]" /> Group Name</span>
              <span className="col-span-2 text-center">Users</span>
              <span className="col-span-4 text-right">Status</span>
            </div>
            {filteredGroups.map((g) => {
              const isSelected = g.id === selectedGroup.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedId(g.id)}
                  className={cn(
                    'w-full grid grid-cols-12 items-center py-2.5 px-2 text-left text-xs rounded-lg transition-colors cursor-pointer',
                    isSelected ? 'bg-indigo-50/80' : 'hover:bg-slate-50'
                  )}
                >
                  <div className="col-span-6 flex items-center gap-2 min-w-0 pr-2">
                    <input type="checkbox" checked={isSelected} readOnly className="rounded border-slate-300 accent-[#6366f1] shrink-0" />
                    <span className={cn('h-8 w-8 rounded-full flex items-center justify-center shrink-0', g.iconTone)}>
                      <Users className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{g.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">{g.description}</div>
                    </div>
                  </div>
                  <div className="col-span-2 text-center font-semibold text-slate-700">{g.usersCount}</div>
                  <div className="col-span-4 flex items-center justify-end gap-1">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                      <CheckCircle2 className="h-3 w-3" /> {g.status}
                    </span>
                    <Pencil className="h-3.5 w-3.5 text-slate-400" />
                    <MoreVertical className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            <div className="flex items-center gap-1">
              {['«', '‹', '1', '2', '3', '4', '5', '...', '28', '›'].map((p, idx) => (
                <span
                  key={idx}
                  className={cn(
                    'h-6 min-w-6 px-1.5 rounded-md flex items-center justify-center font-semibold',
                    p === '1' ? 'bg-[#6366f1] text-white' : 'hover:bg-slate-100 text-slate-600'
                  )}
                >
                  {p}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <span>Rows per page:</span>
              <span className="px-2 py-0.5 rounded border border-slate-200 bg-white font-semibold text-slate-700">10</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="h-4 w-4 text-[#6366f1]" /> Group Details
            </h2>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => toast.info(`Editing ${selectedGroup.name}`)} className="h-8 text-xs gap-1">
                <Pencil className="h-3.5 w-3.5" /> Edit Group
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (groups.length <= 1) return toast.error('At least one group must remain');
                  setGroups((prev) => prev.filter((g) => g.id !== selectedGroup.id));
                  toast.success(`Deleted "${selectedGroup.name}"`);
                }}
                className="h-8 text-xs gap-1 text-rose-600 border-rose-200 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className={cn('h-11 w-11 rounded-full flex items-center justify-center shrink-0', selectedGroup.iconTone)}>
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">{selectedGroup.name}</h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">{selectedGroup.status}</span>
              </div>
              <p className="text-xs text-slate-500">{selectedGroup.description}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2">
              <Users className="h-4 w-4 text-sky-600" />
              <div><div className="text-[10px] text-slate-500">Users</div><div className="text-sm font-bold text-slate-900">{selectedGroup.usersCount}</div></div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2">
              <Shield className="h-4 w-4 text-purple-600" />
              <div><div className="text-[10px] text-slate-500">Roles</div><div className="text-sm font-bold text-slate-900">{selectedGroup.rolesCount}</div></div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2">
              <Layers className="h-4 w-4 text-indigo-600" />
              <div><div className="text-[10px] text-slate-500">Products</div><div className="text-sm font-bold text-slate-900">{selectedGroup.productsCount}</div></div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-violet-600" />
              <div><div className="text-[10px] text-slate-500">Created On</div><div className="text-xs font-bold text-slate-900">{selectedGroup.createdOn}</div></div>
            </div>
          </div>

          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            {[
              { id: 'permissions', label: 'Permissions (48)' },
              { id: 'users', label: `Users (${selectedGroup.usersCount})` },
              { id: 'products', label: `Products (${selectedGroup.productsCount})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as any)}
                className={cn(
                  'px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer',
                  subTab === t.id ? 'bg-[#6366f1] text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {subTab === 'permissions' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                    <th className="py-2.5 px-3">Module / Feature</th>
                    <th className="py-2.5 px-3 text-center">View</th>
                    <th className="py-2.5 px-3 text-center">Create</th>
                    <th className="py-2.5 px-3 text-center">Edit</th>
                    <th className="py-2.5 px-3 text-center">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedGroup.modules.map((mod) => {
                    const Icon = mod.icon;
                    return (
                      <tr key={mod.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-medium text-slate-800">
                          <div className="flex items-center gap-2">
                            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                            <Icon className="h-4 w-4 text-[#6366f1]" />
                            <span>{mod.name}</span>
                          </div>
                        </td>
                        {(['view', 'create', 'edit', 'delete'] as GroupPermKey[]).map((k) => (
                          <td key={k} className="py-2.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={mod.perms[k]}
                              onChange={() => toggleGroupPerm(mod.id, k)}
                              className="h-4 w-4 rounded border-slate-300 accent-[#6366f1] cursor-pointer"
                            />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
              Showing <strong>{subTab}</strong> for <strong>{selectedGroup.name}</strong>.
            </div>
          )}
        </div>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Create Access Group</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Group Name *</label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Security Auditors" className="h-9 text-xs" />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Description</label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe access scope..." className="h-9 text-xs" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-[#6366f1] text-white">Create Group</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </UserAccessShell>
  );
}
