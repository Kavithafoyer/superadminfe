'use client';

import React, { useState, useMemo } from 'react';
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
  MoreVertical,
  ChevronRight,
  ChevronDown,
  Folder,
  Shield,
  TrendingUp,
  Megaphone,
  Wrench,
  Headphones,
  Wallet,
  Building2,
  Eye,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type PermKey = 'full' | 'create' | 'read' | 'update' | 'delete' | 'export';

interface ModulePerm {
  id: string;
  name: string;
  expanded?: boolean;
  perms: Record<PermKey, boolean>;
}

interface RoleItem {
  id: string;
  name: string;
  description: string;
  usersCount: number;
  status: 'Active' | 'Inactive';
  icon: React.ElementType;
  modules: ModulePerm[];
}

const DEFAULT_MODULES: ModulePerm[] = [
  { id: 'leads', name: 'Lead & Enquiry Management', expanded: true, perms: { full: true, create: true, read: true, update: true, delete: true, export: true } },
  { id: 'pipeline', name: 'Sales Pipeline', perms: { full: false, create: true, read: true, update: true, delete: false, export: true } },
  { id: 'customers', name: 'Customer Management', perms: { full: false, create: true, read: true, update: true, delete: false, export: true } },
  { id: 'campaign', name: 'Campaign Management', perms: { full: false, create: true, read: true, update: true, delete: false, export: true } },
  { id: 'reports', name: 'Reports & Analytics', perms: { full: false, create: false, read: true, update: false, delete: false, export: true } },
  { id: 'products', name: 'Products & Add-ons', perms: { full: false, create: false, read: true, update: false, delete: false, export: false } },
  { id: 'admin', name: 'Administration', perms: { full: false, create: false, read: false, update: false, delete: false, export: false } },
];

const INITIAL_ROLES: RoleItem[] = [
  { id: 'sales-admin', name: 'Sales Admin', description: 'Manages leads, opportunities, customers and sales activities.', usersCount: 18, status: 'Active', icon: TrendingUp, modules: DEFAULT_MODULES },
  { id: 'marketing-mgr', name: 'Marketing Manager', description: 'Manages campaigns, email outreach and lead generation.', usersCount: 12, status: 'Active', icon: Megaphone, modules: DEFAULT_MODULES },
  { id: 'impl-lead', name: 'Implementation Lead', description: 'Oversees tenant onboarding, setup and training.', usersCount: 10, status: 'Active', icon: Wrench, modules: DEFAULT_MODULES },
  { id: 'support-admin', name: 'Support Admin', description: 'Handles support tickets, SLAs and escalations.', usersCount: 8, status: 'Active', icon: Headphones, modules: DEFAULT_MODULES },
  { id: 'finance-mgr', name: 'Finance Manager', description: 'Manages billing, invoices, renewals and payouts.', usersCount: 6, status: 'Active', icon: Wallet, modules: DEFAULT_MODULES },
  { id: 'product-mgr', name: 'Product Manager', description: 'Configures products, editions, pricing and add-ons.', usersCount: 14, status: 'Active', icon: Layers, modules: DEFAULT_MODULES },
  { id: 'tenant-admin', name: 'Tenant Admin', description: 'Full organization-level administration for tenants.', usersCount: 22, status: 'Active', icon: Building2, modules: DEFAULT_MODULES },
  { id: 'read-only', name: 'Read Only', description: 'View-only access across selected dashboards.', usersCount: 28, status: 'Active', icon: Eye, modules: DEFAULT_MODULES },
];

export function RolesPermissionsScreen() {
  const [roles, setRoles] = useState<RoleItem[]>(INITIAL_ROLES);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_ROLES[0].id);
  const [search, setSearch] = useState('');
  const [rightTab, setRightTab] = useState<'permissions' | 'users' | 'details'>('permissions');
  const [addOpen, setAddOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');

  const filteredRoles = useMemo(
    () => roles.filter((r) => r.name.toLowerCase().includes(search.toLowerCase())),
    [roles, search]
  );

  const activeRole = useMemo(
    () => roles.find((r) => r.id === selectedId) || roles[0],
    [roles, selectedId]
  );

  const togglePerm = (moduleId: string, key: PermKey) => {
    setRoles((prev) =>
      prev.map((role) => {
        if (role.id !== activeRole.id) return role;
        return {
          ...role,
          modules: role.modules.map((m) => {
            if (m.id !== moduleId) return m;
            if (key === 'full') {
              const next = !m.perms.full;
              return { ...m, perms: { full: next, create: next, read: next, update: next, delete: next, export: next } };
            }
            const nextPerms = { ...m.perms, [key]: !m.perms[key] };
            nextPerms.full = nextPerms.create && nextPerms.read && nextPerms.update && nextPerms.delete && nextPerms.export;
            return { ...m, perms: nextPerms };
          }),
        };
      })
    );
  };

  const handleDuplicate = () => {
    const copy: RoleItem = {
      ...activeRole,
      id: `${activeRole.id}-${Date.now()}`,
      name: `${activeRole.name} (Copy)`,
      usersCount: 0,
      modules: activeRole.modules.map((m) => ({ ...m, perms: { ...m.perms } })),
    };
    setRoles((prev) => [copy, ...prev]);
    setSelectedId(copy.id);
    toast.success(`Duplicated "${activeRole.name}"`);
  };

  const handleCreateRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return toast.error('Role name is required');
    const created: RoleItem = {
      id: `role-${Date.now()}`,
      name: newRoleName.trim(),
      description: newRoleDesc.trim() || 'Custom role configuration.',
      usersCount: 0,
      status: 'Active',
      icon: Shield,
      modules: DEFAULT_MODULES.map((m) => ({ ...m, perms: { ...m.perms } })),
    };
    setRoles((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setNewRoleName('');
    setNewRoleDesc('');
    setAddOpen(false);
    toast.success('Role created');
  };

  return (
    <UserAccessShell
      activeTab="roles-permissions"
      title="Roles & Permissions"
      description="Define roles, manage permissions, and control user access to modules, features and data."
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiTile label="Total Roles" value={roles.length + 4} icon={Users} tone="purple" />
        <KpiTile label="Active Roles" value={10} icon={CheckCircle2} tone="green" />
        <KpiTile label="Users Assigned" value={118} icon={UserCheck} tone="amber" />
        <KpiTile label="Total Permissions" value={162} icon={KeyRound} tone="blue" />
        <KpiTile label="Modules Covered" value={6} icon={Layers} tone="rose" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Role List */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Roles ({roles.length + 4})</h2>
            <Button type="button" size="sm" onClick={() => setAddOpen(true)} className="h-8 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1">
              <Plus className="h-3.5 w-3.5" /> Add Role
            </Button>
          </div>
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search roles..." className="pl-8 h-9 text-xs bg-slate-50/70" />
          </div>

          <div className="divide-y divide-slate-100">
            <div className="grid grid-cols-12 py-2 px-2 text-[11px] font-semibold text-slate-500">
              <span className="col-span-6">Role Name</span>
              <span className="col-span-2 text-center">Users</span>
              <span className="col-span-4 text-right">Status</span>
            </div>
            {filteredRoles.map((role) => {
              const Icon = role.icon;
              const isSelected = role.id === activeRole.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedId(role.id)}
                  className={cn(
                    'w-full grid grid-cols-12 items-center py-2.5 px-2 text-left text-xs rounded-lg transition-colors cursor-pointer',
                    isSelected ? 'bg-indigo-50/80 text-indigo-950' : 'hover:bg-slate-50'
                  )}
                >
                  <span className="col-span-6 flex items-center gap-2 font-semibold truncate">
                    <Icon className="h-4 w-4 text-[#6222cc] shrink-0" />
                    <span className="truncate">{role.name}</span>
                  </span>
                  <span className="col-span-2 text-center font-semibold text-slate-700">{role.usersCount}</span>
                  <span className="col-span-4 flex items-center justify-end gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                      <CheckCircle2 className="h-3 w-3" /> {role.status}
                    </span>
                    <MoreVertical className="h-3.5 w-3.5 text-slate-400" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Role Details & Matrix */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-50 text-[#6222cc] flex items-center justify-center">
                <activeRole.icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">{activeRole.name}</h3>
                <p className="text-xs text-slate-500">{activeRole.description}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={handleDuplicate} className="h-8 text-xs gap-1">
                <Copy className="h-3.5 w-3.5" /> Duplicate
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => toast.info(`Editing ${activeRole.name}`)} className="h-8 text-xs gap-1">
                <Pencil className="h-3.5 w-3.5" /> Edit
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (roles.length <= 1) return toast.error('At least one role must remain');
                  setRoles((prev) => prev.filter((r) => r.id !== activeRole.id));
                  toast.success(`Deleted "${activeRole.name}"`);
                }}
                className="h-8 text-xs gap-1 text-rose-600 border-rose-200 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
            </div>
          </div>

          {/* Sub Tabs */}
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            {[
              { id: 'permissions', label: 'Permissions' },
              { id: 'users', label: `Assigned Users (${activeRole.usersCount})` },
              { id: 'details', label: 'Role Details' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRightTab(t.id as any)}
                className={cn(
                  'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
                  rightTab === t.id ? 'bg-[#6222cc] text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {rightTab === 'permissions' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                    <th className="py-2.5 px-3">Modules &amp; Features</th>
                    <th className="py-2.5 px-2 text-center">Full Access</th>
                    <th className="py-2.5 px-2 text-center">Create</th>
                    <th className="py-2.5 px-2 text-center">Read</th>
                    <th className="py-2.5 px-2 text-center">Update</th>
                    <th className="py-2.5 px-2 text-center">Delete</th>
                    <th className="py-2.5 px-2 text-center">Export</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeRole.modules.map((mod, idx) => (
                    <tr key={mod.id} className={cn(idx === 0 && 'bg-indigo-50/40')}>
                      <td className="py-3 px-3 font-medium text-slate-800">
                        <div className="flex items-center gap-2">
                          {idx === 0 ? <ChevronDown className="h-3.5 w-3.5 text-slate-400" /> : <ChevronRight className="h-3.5 w-3.5 text-slate-400" />}
                          <Folder className="h-4 w-4 text-[#6222cc]" />
                          <span>{mod.name}</span>
                        </div>
                      </td>
                      {(['full', 'create', 'read', 'update', 'delete', 'export'] as PermKey[]).map((k) => (
                        <td key={k} className="py-3 px-2 text-center">
                          <input
                            type="checkbox"
                            checked={mod.perms[k]}
                            onChange={() => togglePerm(mod.id, k)}
                            className="h-4 w-4 rounded border-slate-300 accent-[#6222cc] cursor-pointer"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {rightTab === 'users' && (
            <div className="text-xs text-slate-600 p-4 bg-slate-50 rounded-xl border border-slate-200/80">
              <strong>{activeRole.usersCount}</strong> users are currently assigned to <strong>{activeRole.name}</strong>.
            </div>
          )}

          {rightTab === 'details' && (
            <div className="grid grid-cols-2 gap-3 text-xs p-4 bg-slate-50 rounded-xl border border-slate-200/80">
              <div><span className="text-slate-500">Role Name:</span> <strong className="text-slate-900">{activeRole.name}</strong></div>
              <div><span className="text-slate-500">Status:</span> <strong className="text-emerald-700">{activeRole.status}</strong></div>
              <div className="col-span-2"><span className="text-slate-500">Description:</span> <span className="text-slate-800">{activeRole.description}</span></div>
            </div>
          )}
        </div>
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Add New Role</DialogTitle></DialogHeader>
          <form onSubmit={handleCreateRole} className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Role Name *</label>
              <Input value={newRoleName} onChange={(e) => setNewRoleName(e.target.value)} placeholder="e.g. Compliance Auditor" className="h-9 text-xs" />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Description</label>
              <Input value={newRoleDesc} onChange={(e) => setNewRoleDesc(e.target.value)} placeholder="Brief role responsibility..." className="h-9 text-xs" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-[#6222cc] text-white">Create Role</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </UserAccessShell>
  );
}
