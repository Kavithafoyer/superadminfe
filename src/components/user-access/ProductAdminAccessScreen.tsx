'use client';

import React, { useState, useMemo } from 'react';
import {
  Layers,
  UserCheck,
  Users,
  KeyRound,
  CheckCircle2,
  Search,
  ChevronRight,
  Plus,
  Pencil,
  Key,
  MoreVertical,
  GraduationCap,
  Code2,
  ShoppingBag,
  Building2,
  Handshake,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface ProductAdminUser {
  id: number;
  initials: string;
  avatarTone: string;
  name: string;
  email: string;
  role: string;
  roleTone: string;
  scope: string;
  modules: string[];
  status: 'Active' | 'Inactive';
}

interface ProductItem {
  id: string;
  name: string;
  adminsCount: number;
  icon: React.ElementType;
  iconTone: string;
  assignments: ProductAdminUser[];
}

const DEFAULT_ASSIGNMENTS: ProductAdminUser[] = [
  { id: 1, initials: 'NR', avatarTone: 'bg-indigo-100 text-indigo-700', name: 'N. R. Patnaik', email: 'nr.patnaik@foyertech.com', role: 'Product Admin', roleTone: 'bg-purple-100 text-purple-700', scope: 'All Schools', modules: ['All Modules'], status: 'Active' },
  { id: 2, initials: 'SV', avatarTone: 'bg-emerald-100 text-emerald-700', name: 'Sridevi V', email: 'sridevi.v@foyertech.com', role: 'Configuration Admin', roleTone: 'bg-sky-100 text-sky-700', scope: 'All Schools', modules: ['Users', 'Settings', 'Integrations'], status: 'Active' },
  { id: 3, initials: 'AK', avatarTone: 'bg-amber-100 text-amber-700', name: 'Anand K', email: 'anand.k@foyertech.com', role: 'Operations Admin', roleTone: 'bg-amber-100 text-amber-700', scope: 'Assigned Schools (3)', modules: ['Admissions', 'Fees', 'Reports'], status: 'Active' },
  { id: 4, initials: 'PM', avatarTone: 'bg-rose-100 text-rose-700', name: 'Priya M', email: 'priya.m@foyertech.com', role: 'Reports Admin', roleTone: 'bg-indigo-100 text-indigo-700', scope: 'All Schools', modules: ['Dashboards', 'Reports', 'Analytics'], status: 'Active' },
];

const INITIAL_PRODUCTS: ProductItem[] = [
  { id: 'edu', name: 'Pegatto Education', adminsCount: 4, icon: GraduationCap, iconTone: 'text-purple-600 bg-purple-50', assignments: DEFAULT_ASSIGNMENTS },
  { id: 'it', name: 'Pegatto IT', adminsCount: 3, icon: Code2, iconTone: 'text-blue-600 bg-blue-50', assignments: DEFAULT_ASSIGNMENTS.slice(0, 3) },
  { id: 'hrms', name: 'Pegatto People (HRMS)', adminsCount: 3, icon: Users, iconTone: 'text-emerald-600 bg-emerald-50', assignments: DEFAULT_ASSIGNMENTS.slice(0, 3) },
  { id: 'retail', name: 'Pegatto Retail', adminsCount: 2, icon: ShoppingBag, iconTone: 'text-indigo-600 bg-indigo-50', assignments: DEFAULT_ASSIGNMENTS.slice(0, 2) },
  { id: 'realestate', name: 'Pegatto Real Estate', adminsCount: 2, icon: Building2, iconTone: 'text-violet-600 bg-violet-50', assignments: DEFAULT_ASSIGNMENTS.slice(0, 2) },
  { id: 'crm', name: 'Pegatto CRM', adminsCount: 4, icon: Handshake, iconTone: 'text-sky-600 bg-sky-50', assignments: DEFAULT_ASSIGNMENTS },
];

export function ProductAdminAccessScreen() {
  const [products, setProducts] = useState<ProductItem[]>(INITIAL_PRODUCTS);
  const [selectedId, setSelectedId] = useState('edu');
  const [search, setSearch] = useState('');
  const [activeOnly, setActiveOnly] = useState(true);
  const [subTab, setSubTab] = useState<'assignments' | 'modules' | 'permissions' | 'summary'>('assignments');
  const [assignOpen, setAssignOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', role: 'Product Admin', scope: 'All Tenants', modules: 'All Modules' });

  const filteredProducts = useMemo(
    () => products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase())),
    [products, search]
  );

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedId) || products[0],
    [products, selectedId]
  );

  const visibleAssignments = useMemo(
    () => selectedProduct.assignments.filter((a) => (!activeOnly ? true : a.status === 'Active')),
    [selectedProduct, activeOnly]
  );

  const handleAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Admin name is required');
    const initials = form.name.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0].toUpperCase()).join('');
    const nextAdmin: ProductAdminUser = {
      id: Date.now(),
      initials: initials || 'PA',
      avatarTone: 'bg-indigo-100 text-indigo-700',
      name: form.name.trim(),
      email: form.email.trim() || 'admin@foyertech.com',
      role: form.role,
      roleTone: 'bg-purple-100 text-purple-700',
      scope: form.scope,
      modules: form.modules.split(',').map((m) => m.trim()).filter(Boolean),
      status: 'Active',
    };
    setProducts((prev) =>
      prev.map((p) =>
        p.id === selectedProduct.id
          ? { ...p, adminsCount: p.adminsCount + 1, assignments: [nextAdmin, ...p.assignments] }
          : p
      )
    );
    setAssignOpen(false);
    setForm({ name: '', email: '', role: 'Product Admin', scope: 'All Tenants', modules: 'All Modules' });
    toast.success(`Assigned admin to ${selectedProduct.name}`);
  };

  return (
    <UserAccessShell
      activeTab="product-admin-access"
      title="Product Admin Access"
      description="Assign and manage product administrators, their permissions and module access across Pegatto products."
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiTile label="Total Products" value={6} icon={Layers} tone="purple" />
        <KpiTile label="Product Admins" value={18} icon={UserCheck} tone="green" />
        <KpiTile label="Users with Product Access" value={118} icon={Users} tone="amber" />
        <KpiTile label="Admin Roles" value={6} icon={KeyRound} tone="blue" />
        <KpiTile label="Active Assignments" value={112} icon={CheckCircle2} tone="green" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <h2 className="text-base font-bold text-slate-900">Products ({products.length})</h2>
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products..." className="pl-8 h-9 text-xs bg-slate-50/70" />
          </div>
          <div className="space-y-1.5">
            {filteredProducts.map((p) => {
              const Icon = p.icon;
              const isSelected = p.id === selectedProduct.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={cn(
                    'w-full flex items-center justify-between p-2.5 rounded-xl text-xs transition-all cursor-pointer border',
                    isSelected ? 'bg-indigo-50/80 border-indigo-200 text-indigo-950 font-semibold' : 'bg-white border-transparent hover:bg-slate-50 text-slate-700'
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={cn('h-8 w-8 rounded-lg flex items-center justify-center shrink-0', p.iconTone)}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="truncate">{p.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-500 shrink-0">
                    <span className="text-[11px]">{p.adminsCount} Admins</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center', selectedProduct.iconTone)}>
                <selectedProduct.icon className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{selectedProduct.name}</h3>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-[#6366f1] text-[10px] font-semibold">Product Admin Access</span>
                </div>
                <p className="text-xs text-slate-500">Manage product administrators, module access and administrative permissions for {selectedProduct.name}.</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input type="checkbox" checked={activeOnly} onChange={(e) => setActiveOnly(e.target.checked)} className="accent-[#6366f1] h-4 w-4 rounded" />
                Active Only
              </label>
              <Button type="button" size="sm" onClick={() => setAssignOpen(true)} className="h-8 text-xs bg-[#6366f1] hover:bg-[#4f46e5] text-white gap-1">
                <Plus className="h-3.5 w-3.5" /> Assign Admin
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3">
            {[
              { id: 'assignments', label: 'User Assignments' },
              { id: 'modules', label: 'Module Access' },
              { id: 'permissions', label: 'Admin Permissions' },
              { id: 'summary', label: 'Access Summary' },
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

          {subTab === 'assignments' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                    <th className="py-2.5 px-2 w-8"><input type="checkbox" className="rounded border-slate-300 accent-[#6366f1]" /></th>
                    <th className="py-2.5 px-3">User</th>
                    <th className="py-2.5 px-3">Role (in Product)</th>
                    <th className="py-2.5 px-3">Access Scope</th>
                    <th className="py-2.5 px-3">Key Modules Access</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleAssignments.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-2"><input type="checkbox" className="rounded border-slate-300 accent-[#6366f1]" /></td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span className={cn('h-8 w-8 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0', a.avatarTone)}>
                            {a.initials}
                          </span>
                          <div>
                            <div className="font-semibold text-slate-900">{a.name}</div>
                            <div className="text-[11px] text-slate-500">{a.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className={cn('inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold', a.roleTone)}>
                          {a.role}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-700">{a.scope}</td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          {a.modules.map((m) => (
                            <span key={m} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-medium">
                              {m}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                          <CheckCircle2 className="h-3 w-3" /> {a.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => toast.info(`Editing ${a.name}`)} className="p-1 text-slate-400 hover:text-[#6366f1] cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => toast.info(`Permissions for ${a.name}`)} className="p-1 text-slate-400 hover:text-amber-600 cursor-pointer"><Key className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => toast.info(`Actions for ${a.name}`)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"><MoreVertical className="h-3.5 w-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
              Showing <strong>{subTab}</strong> configuration for <strong>{selectedProduct.name}</strong> ({selectedProduct.adminsCount} product admins).
            </div>
          )}
        </div>
      </div>

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Assign Product Admin — {selectedProduct.name}</DialogTitle></DialogHeader>
          <form onSubmit={handleAssign} className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Admin Name *</label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Karthik M" className="h-9 text-xs" />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Email</label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="karthik@foyertech.com" className="h-9 text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Role</label>
                <Input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="h-9 text-xs" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Scope</label>
                <Input value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })} className="h-9 text-xs" />
              </div>
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Modules (comma-separated)</label>
              <Input value={form.modules} onChange={(e) => setForm({ ...form, modules: e.target.value })} className="h-9 text-xs" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setAssignOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-[#6366f1] text-white">Assign Admin</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </UserAccessShell>
  );
}
