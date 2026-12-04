'use client';

import React, { useState, useMemo } from 'react';
import {
  Building2,
  CheckCircle2,
  UserPlus,
  Box,
  Wrench,
  Clock,
  Search,
  Plus,
  ChevronRight,
  Pencil,
  Settings,
  Key,
  MoreVertical,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface PartnerAdminUser {
  id: number;
  initials: string;
  avatarTone: string;
  name: string;
  email: string;
  role: string;
  roleTone: string;
  products: string[];
  status: 'Active' | 'Inactive';
  lastLogin: string;
}

interface PartnerItem {
  id: string;
  name: string;
  code: string;
  type: string;
  joined: string;
  status: 'Active' | 'Inactive';
  users: PartnerAdminUser[];
}

const DEFAULT_PARTNER_USERS: PartnerAdminUser[] = [
  { id: 1, initials: 'RK', avatarTone: 'bg-sky-100 text-sky-700', name: 'Rakesh K', email: 'rakesh@vyabi.com', role: 'Partner Admin', roleTone: 'bg-purple-100 text-purple-700', products: ['Education', 'IT', 'CRM'], status: 'Active', lastLogin: '02 Dec 2026, 10:24 AM' },
  { id: 2, initials: 'SP', avatarTone: 'bg-indigo-100 text-indigo-700', name: 'Sangeetha P', email: 'sangeetha@vyabi.com', role: 'Implementation Lead', roleTone: 'bg-slate-100 text-slate-700', products: ['Education', 'People'], status: 'Active', lastLogin: '01 Dec 2026, 04:10 PM' },
  { id: 3, initials: 'VM', avatarTone: 'bg-blue-100 text-blue-700', name: 'Vimal M', email: 'vimal@vyabi.com', role: 'Sales Admin', roleTone: 'bg-sky-100 text-sky-700', products: ['All Products'], status: 'Active', lastLogin: '01 Dec 2026, 11:36 AM' },
  { id: 4, initials: 'DT', avatarTone: 'bg-amber-100 text-amber-700', name: 'Divya T', email: 'divya@vyabi.com', role: 'Support Admin', roleTone: 'bg-amber-100 text-amber-700', products: ['Education', 'Retail'], status: 'Active', lastLogin: '30 Nov 2026, 06:22 PM' },
  { id: 5, initials: 'AR', avatarTone: 'bg-violet-100 text-violet-700', name: 'Arun R', email: 'arun@vyabi.com', role: 'Training Admin', roleTone: 'bg-indigo-100 text-indigo-700', products: ['Education', 'People'], status: 'Active', lastLogin: '29 Nov 2026, 03:18 PM' },
];

const INITIAL_PARTNERS: PartnerItem[] = [
  { id: 'p1', name: 'Vyabi Solutions', code: 'P-0001', type: 'Implementation Partner', joined: '15 Jan 2026', status: 'Active', users: DEFAULT_PARTNER_USERS },
  { id: 'p2', name: 'TechBridge Consulting', code: 'P-0002', type: 'Implementation Partner', joined: '02 Feb 2026', status: 'Active', users: DEFAULT_PARTNER_USERS.slice(0, 3) },
  { id: 'p3', name: 'EduServe Partners', code: 'P-0003', type: 'Reseller Partner', joined: '11 Mar 2026', status: 'Active', users: DEFAULT_PARTNER_USERS.slice(0, 4) },
  { id: 'p4', name: 'RetailNext Systems', code: 'P-0004', type: 'Solution Partner', joined: '19 Apr 2026', status: 'Active', users: DEFAULT_PARTNER_USERS.slice(0, 2) },
  { id: 'p5', name: 'RealEdge Tech', code: 'P-0005', type: 'Implementation Partner', joined: '04 May 2026', status: 'Active', users: DEFAULT_PARTNER_USERS.slice(0, 3) },
  { id: 'p6', name: 'Ainovaq Technologies', code: 'P-0006', type: 'Reseller Partner', joined: '12 Jun 2026', status: 'Inactive', users: DEFAULT_PARTNER_USERS.slice(0, 2) },
  { id: 'p7', name: 'Calsoft Solutions', code: 'P-0007', type: 'Implementation Partner', joined: '20 Jul 2026', status: 'Active', users: DEFAULT_PARTNER_USERS.slice(0, 4) },
];

export function PartnerAdminAccessScreen() {
  const [partners, setPartners] = useState<PartnerItem[]>(INITIAL_PARTNERS);
  const [selectedId, setSelectedId] = useState('p1');
  const [partnerSearch, setPartnerSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [subTab, setSubTab] = useState<'users' | 'products' | 'permissions' | 'portal' | 'summary'>('users');
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [userForm, setUserForm] = useState({ name: '', email: '', role: 'Partner Admin', products: 'Education, CRM' });

  const filteredPartners = useMemo(
    () =>
      partners.filter(
        (p) =>
          p.name.toLowerCase().includes(partnerSearch.toLowerCase()) ||
          p.code.toLowerCase().includes(partnerSearch.toLowerCase())
      ),
    [partners, partnerSearch]
  );

  const selectedPartner = useMemo(
    () => partners.find((p) => p.id === selectedId) || partners[0],
    [partners, selectedId]
  );

  const filteredUsers = useMemo(
    () =>
      selectedPartner.users.filter(
        (u) =>
          u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
          u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
          u.role.toLowerCase().includes(userSearch.toLowerCase())
      ),
    [selectedPartner, userSearch]
  );

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForm.name.trim()) return toast.error('User name is required');
    const initials = userForm.name.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0].toUpperCase()).join('');
    const newUser: PartnerAdminUser = {
      id: Date.now(),
      initials: initials || 'PA',
      avatarTone: 'bg-indigo-100 text-indigo-700',
      name: userForm.name.trim(),
      email: userForm.email.trim() || 'user@partner.com',
      role: userForm.role,
      roleTone: 'bg-purple-100 text-purple-700',
      products: userForm.products.split(',').map((s) => s.trim()).filter(Boolean),
      status: 'Active',
      lastLogin: 'Just now',
    };
    setPartners((prev) =>
      prev.map((p) => (p.id === selectedPartner.id ? { ...p, users: [newUser, ...p.users] } : p))
    );
    setAddUserOpen(false);
    setUserForm({ name: '', email: '', role: 'Partner Admin', products: 'Education, CRM' });
    toast.success(`Added user to ${selectedPartner.name}`);
  };

  return (
    <UserAccessShell
      activeTab="partner-admin-access"
      title="Partner Admin Access"
      description="Manage partner administrators, their permissions, product access and portal privileges."
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiTile label="Total Partners" value="3,420" icon={Building2} tone="purple" />
        <KpiTile label="Active Partners" value="3,120" icon={CheckCircle2} tone="green" />
        <KpiTile label="Partner Admins" value="6,840" icon={UserPlus} tone="amber" />
        <KpiTile label="Products Assigned" value={6} icon={Box} tone="blue" />
        <KpiTile label="Active Logins (30 Days)" value="5,780" icon={Wrench} tone="rose" />
        <KpiTile label="Pending Approvals" value={120} icon={Clock} tone="indigo" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Partners (3,420)</h2>
            <Button type="button" size="sm" onClick={() => toast.info('Partner onboarding form ready')} className="h-8 text-xs bg-[#6366f1] hover:bg-[#4f46e5] text-white gap-1">
              <Plus className="h-3.5 w-3.5" /> Add Partner
            </Button>
          </div>
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={partnerSearch} onChange={(e) => setPartnerSearch(e.target.value)} placeholder="Search partner by name, code or email..." className="pl-8 h-9 text-xs bg-slate-50/70" />
          </div>
          <div className="space-y-1.5">
            {filteredPartners.map((p) => {
              const isSelected = p.id === selectedPartner.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={cn(
                    'w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs transition-colors border cursor-pointer',
                    isSelected ? 'bg-indigo-50/80 border-indigo-200' : 'bg-white border-transparent hover:bg-slate-50'
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="h-8 w-8 rounded-lg bg-indigo-50 text-[#6366f1] flex items-center justify-center shrink-0">
                      <Building2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{p.name}</div>
                      <div className="text-[11px] text-slate-500">{p.code}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold',
                        p.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      )}
                    >
                      {p.status}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-center gap-1 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            {['«', '‹', '1', '2', '3', '4', '5', '...', '342', '›'].map((p, idx) => (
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
        </div>

        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-50 text-[#6366f1] flex items-center justify-center">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{selectedPartner.name}</h3>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">{selectedPartner.status}</span>
                </div>
                <p className="text-xs text-slate-500">
                  Partner Code: {selectedPartner.code} &nbsp;|&nbsp; Type: {selectedPartner.type} &nbsp;|&nbsp; Joined: {selectedPartner.joined}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => toast.info(`Editing ${selectedPartner.name}`)} className="h-8 text-xs gap-1">
                <Pencil className="h-3.5 w-3.5" /> Edit Partner
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => toast.info(`Assign products to ${selectedPartner.name}`)} className="h-8 text-xs gap-1">
                <Settings className="h-3.5 w-3.5" /> Assign Products
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3">
            {[
              { id: 'users', label: `Partner Admin Users (${selectedPartner.users.length})` },
              { id: 'products', label: 'Product Access' },
              { id: 'permissions', label: 'Permissions' },
              { id: 'portal', label: 'Portal Privileges' },
              { id: 'summary', label: 'Access Summary' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as any)}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer',
                  subTab === t.id ? 'bg-[#6366f1] text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {subTab === 'users' ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-900">Partner Admin Users ({selectedPartner.users.length})</h4>
                <div className="flex items-center gap-2">
                  <div className="relative w-56">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Search by name, email or role..." className="pl-8 h-8 text-xs bg-slate-50/70" />
                  </div>
                  <Button type="button" size="sm" onClick={() => setAddUserOpen(true)} className="h-8 text-xs bg-[#6366f1] hover:bg-[#4f46e5] text-white gap-1">
                    <Plus className="h-3.5 w-3.5" /> Add User
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                      <th className="py-2.5 px-2 w-8"><input type="checkbox" className="rounded border-slate-300 accent-[#6366f1]" /></th>
                      <th className="py-2.5 px-2">User</th>
                      <th className="py-2.5 px-2">Email</th>
                      <th className="py-2.5 px-2">Role (Partner)</th>
                      <th className="py-2.5 px-2">Product Access</th>
                      <th className="py-2.5 px-2">Status</th>
                      <th className="py-2.5 px-2">Last Login</th>
                      <th className="py-2.5 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-2"><input type="checkbox" className="rounded border-slate-300 accent-[#6366f1]" /></td>
                        <td className="py-2.5 px-2">
                          <div className="flex items-center gap-2">
                            <span className={cn('h-7 w-7 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0', u.avatarTone)}>{u.initials}</span>
                            <span className="font-semibold text-slate-900">{u.name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-slate-600">{u.email}</td>
                        <td className="py-2.5 px-2">
                          <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-semibold', u.roleTone)}>{u.role}</span>
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="flex flex-wrap gap-1">
                            {u.products.map((prod) => (
                              <span key={prod} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-medium">{prod}</span>
                            ))}
                          </div>
                        </td>
                        <td className="py-2.5 px-2">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                            <CheckCircle2 className="h-3 w-3" /> {u.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-slate-500 whitespace-nowrap">{u.lastLogin}</td>
                        <td className="py-2.5 px-2 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button type="button" onClick={() => toast.info(`Edit ${u.name}`)} className="p-1 text-slate-400 hover:text-[#6366f1] cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                            <button type="button" onClick={() => toast.info(`Reset key for ${u.name}`)} className="p-1 text-slate-400 hover:text-amber-600 cursor-pointer"><Key className="h-3.5 w-3.5" /></button>
                            <button type="button" onClick={() => toast.info(`More for ${u.name}`)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"><MoreVertical className="h-3.5 w-3.5" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
              Viewing <strong>{subTab}</strong> for partner <strong>{selectedPartner.name}</strong>.
            </div>
          )}
        </div>
      </div>

      <Dialog open={addUserOpen} onOpenChange={setAddUserOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Add Partner Admin User — {selectedPartner.name}</DialogTitle></DialogHeader>
          <form onSubmit={handleAddUser} className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">User Name *</label>
              <Input value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} placeholder="e.g. Suresh N" className="h-9 text-xs" />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Email</label>
              <Input type="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} placeholder="suresh@partner.com" className="h-9 text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Partner Role</label>
                <Input value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })} className="h-9 text-xs" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Products</label>
                <Input value={userForm.products} onChange={(e) => setUserForm({ ...userForm, products: e.target.value })} className="h-9 text-xs" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setAddUserOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-[#6366f1] text-white">Add User</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </UserAccessShell>
  );
}
