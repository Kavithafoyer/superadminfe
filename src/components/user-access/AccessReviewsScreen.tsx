'use client';

import React, { useState, useMemo } from 'react';
import {
  Users,
  CheckCircle2,
  PlayCircle,
  Hourglass,
  Shield,
  Calendar,
  Plus,
  MoreVertical,
  BarChart3,
  Search,
  Filter,
  Pencil,
  XCircle,
  UserCog,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface ReviewCampaign {
  id: string;
  name: string;
  scope: string;
  frequency: string;
  dueDate: string;
  status: 'Completed' | 'In Progress' | 'Overdue' | 'Pending';
}

interface ReviewUser {
  id: number;
  initials: string;
  avatarTone: string;
  name: string;
  role: string;
  roleTone: string;
  scope: string;
  access: string;
  reviewer: string;
  status: 'Approved' | 'In Review' | 'Needs Action' | 'Revoked';
}

const INITIAL_CAMPAIGNS: ReviewCampaign[] = [
  { id: 'r1', name: 'Quarterly User Access Review', scope: 'All Users', frequency: 'Quarterly', dueDate: '15 Dec 2026', status: 'Completed' },
  { id: 'r2', name: 'Partner Admin Access Review', scope: 'Partners', frequency: 'Quarterly', dueDate: '20 Dec 2026', status: 'In Progress' },
  { id: 'r3', name: 'Product Admin Review', scope: 'Product Admins', frequency: 'Monthly', dueDate: '05 Dec 2026', status: 'Overdue' },
  { id: 'r4', name: 'High-Risk Access Review', scope: 'Privileged Users', frequency: 'Quarterly', dueDate: '30 Dec 2026', status: 'Pending' },
  { id: 'r5', name: 'Dormant User Access Review', scope: 'Inactive Users', frequency: 'Monthly', dueDate: '10 Dec 2026', status: 'Pending' },
];

const INITIAL_REVIEW_USERS: ReviewUser[] = [
  { id: 1, initials: 'RK', avatarTone: 'bg-sky-100 text-sky-700', name: 'Rakesh K', role: 'Partner Admin', roleTone: 'bg-purple-100 text-purple-700', scope: 'All Products', access: '12 Modules', reviewer: 'NR', status: 'Approved' },
  { id: 2, initials: 'SP', avatarTone: 'bg-indigo-100 text-indigo-700', name: 'Sangeetha P', role: 'Implementation Lead', roleTone: 'bg-slate-100 text-slate-700', scope: 'Education, CRM', access: '8 Modules', reviewer: 'VM', status: 'In Review' },
  { id: 3, initials: 'VM', avatarTone: 'bg-emerald-100 text-emerald-700', name: 'Vimal M', role: 'Sales Admin', roleTone: 'bg-sky-100 text-sky-700', scope: 'All Products', access: '6 Modules', reviewer: 'AK', status: 'Needs Action' },
  { id: 4, initials: 'DT', avatarTone: 'bg-amber-100 text-amber-700', name: 'Divya T', role: 'Support Admin', roleTone: 'bg-amber-100 text-amber-700', scope: 'Retail', access: '5 Modules', reviewer: 'SP', status: 'In Review' },
];

export function AccessReviewsScreen() {
  const [campaigns, setCampaigns] = useState<ReviewCampaign[]>(INITIAL_CAMPAIGNS);
  const [selectedCampaignId, setSelectedCampaignId] = useState('r2');
  const [users, setUsers] = useState<ReviewUser[]>(INITIAL_REVIEW_USERS);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: '', scope: 'All Users', frequency: 'Quarterly', dueDate: '31 Dec 2026' });

  const filteredUsers = useMemo(
    () =>
      users.filter(
        (u) =>
          u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
          u.role.toLowerCase().includes(userSearch.toLowerCase())
      ),
    [users, userSearch]
  );

  const applyBulkAction = (status: ReviewUser['status'], label: string) => {
    const targets = selectedUserIds.length > 0 ? selectedUserIds : users.map((u) => u.id);
    setUsers((prev) => prev.map((u) => (targets.includes(u.id) ? { ...u, status } : u)));
    toast.success(`${label} applied to ${targets.length} user(s)`);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Review name is required');
    const created: ReviewCampaign = { id: `r-${Date.now()}`, ...form, status: 'Pending' };
    setCampaigns((prev) => [created, ...prev]);
    setSelectedCampaignId(created.id);
    setCreateOpen(false);
    setForm({ name: '', scope: 'All Users', frequency: 'Quarterly', dueDate: '31 Dec 2026' });
    toast.success('Access review created');
  };

  return (
    <UserAccessShell
      activeTab="access-reviews"
      title="Access Reviews"
      description="Periodically review and validate user access to ensure appropriate and secure access."
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiTile label="Reviews Due" value={12} icon={Users} tone="purple" />
        <KpiTile label="Completed" value={28} icon={CheckCircle2} tone="green" />
        <KpiTile label="In Progress" value={5} icon={PlayCircle} tone="blue" />
        <KpiTile label="Overdue" value={3} icon={Hourglass} tone="amber" />
        <KpiTile label="Users Under Review" value={426} icon={Users} tone="rose" />
        <KpiTile label="Exceptions" value={8} icon={Shield} tone="indigo" />
      </div>

      {/* Top Grid: Access Reviews + Review Progress Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#6366f1]" /> Access Reviews
            </h2>
            <Button type="button" size="sm" onClick={() => setCreateOpen(true)} className="h-8 text-xs bg-[#6366f1] hover:bg-[#4f46e5] text-white gap-1">
              <Plus className="h-3.5 w-3.5" /> Create Review
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                  <th className="py-2.5 px-2">Review Name</th>
                  <th className="py-2.5 px-2">Scope</th>
                  <th className="py-2.5 px-2">Frequency</th>
                  <th className="py-2.5 px-2">Due Date</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {campaigns.map((c) => {
                  const isSelected = c.id === selectedCampaignId;
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedCampaignId(c.id)}
                      className={cn('cursor-pointer transition-colors', isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50')}
                    >
                      <td className="py-2.5 px-2 font-semibold text-[#4f46e5]">
                        <div className="flex items-center gap-2">
                          <input type="checkbox" checked={isSelected} readOnly className="accent-[#6366f1] rounded" />
                          <span>{c.name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-slate-700">{c.scope}</td>
                      <td className="py-2.5 px-2 text-slate-700">{c.frequency}</td>
                      <td className="py-2.5 px-2 text-slate-700 whitespace-nowrap">{c.dueDate}</td>
                      <td className="py-2.5 px-2">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold',
                            c.status === 'Completed' && 'bg-emerald-50 text-emerald-700',
                            c.status === 'In Progress' && 'bg-sky-50 text-sky-700',
                            c.status === 'Overdue' && 'bg-rose-50 text-rose-700',
                            c.status === 'Pending' && 'bg-slate-100 text-slate-600'
                          )}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <MoreVertical className="h-3.5 w-3.5 text-slate-400 inline" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Review Progress Donut */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#6366f1]" /> Review Progress
          </h2>
          <div className="flex items-center gap-4">
            <div className="relative h-32 w-32 shrink-0">
              <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                <circle cx="18" cy="18" r="14" fill="none" stroke="#e2e8f0" strokeWidth="4" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#16a34a" strokeWidth="4" strokeDasharray="42 88" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#2563eb" strokeWidth="4" strokeDasharray="8 88" strokeDashoffset="-42" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#f59e0b" strokeWidth="4" strokeDasharray="18 88" strokeDashoffset="-50" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#dc2626" strokeWidth="4" strokeDasharray="5 88" strokeDashoffset="-68" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-slate-900">48%</span>
                <span className="text-[10px] text-slate-500">Completed</span>
              </div>
            </div>
            <div className="flex-1 space-y-1.5 text-xs">
              {[
                { label: 'Completed (28)', pct: '48%', color: 'bg-emerald-600' },
                { label: 'In Progress (5)', pct: '9%', color: 'bg-blue-600' },
                { label: 'Pending (12)', pct: '21%', color: 'bg-amber-500' },
                { label: 'Overdue (3)', pct: '5%', color: 'bg-rose-600' },
                { label: 'Not Started (10)', pct: '17%', color: 'bg-slate-300' },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className={cn('h-2.5 w-2.5 rounded-full', item.color)} />
                    {item.label}
                  </span>
                  <span className="font-semibold text-slate-900">{item.pct}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Users in Current Review + Review Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="h-4 w-4 text-[#6366f1]" /> Users in Current Review (426)
            </h2>
            <div className="flex items-center gap-2">
              <div className="relative w-52">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Search users..." className="pl-8 h-8 text-xs bg-slate-50/70" />
              </div>
              <Button type="button" variant="outline" size="sm" className="h-8 text-xs">
                <Filter className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                  <th className="py-2.5 px-2 w-8"></th>
                  <th className="py-2.5 px-2">User</th>
                  <th className="py-2.5 px-2">Role</th>
                  <th className="py-2.5 px-2">Access Scope</th>
                  <th className="py-2.5 px-2">Current Access</th>
                  <th className="py-2.5 px-2">Reviewer</th>
                  <th className="py-2.5 px-2">Review Status</th>
                  <th className="py-2.5 px-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-2">
                      <input
                        type="checkbox"
                        checked={selectedUserIds.includes(u.id)}
                        onChange={(e) =>
                          setSelectedUserIds((prev) =>
                            e.target.checked ? [...prev, u.id] : prev.filter((x) => x !== u.id)
                          )
                        }
                        className="accent-[#6366f1] rounded"
                      />
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-center gap-2">
                        <span className={cn('h-7 w-7 rounded-full flex items-center justify-center font-bold text-[10px]', u.avatarTone)}>{u.initials}</span>
                        <span className="font-semibold text-slate-900">{u.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2">
                      <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-semibold', u.roleTone)}>{u.role}</span>
                    </td>
                    <td className="py-2.5 px-2 text-slate-700">{u.scope}</td>
                    <td className="py-2.5 px-2 text-slate-700">{u.access}</td>
                    <td className="py-2.5 px-2 font-semibold text-slate-600">{u.reviewer}</td>
                    <td className="py-2.5 px-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold',
                          u.status === 'Approved' && 'bg-emerald-50 text-emerald-700',
                          u.status === 'In Review' && 'bg-sky-50 text-sky-700',
                          u.status === 'Needs Action' && 'bg-amber-50 text-amber-700',
                          u.status === 'Revoked' && 'bg-rose-50 text-rose-700'
                        )}
                      >
                        {u.status === 'Needs Action' && <AlertTriangle className="h-3 w-3" />}
                        {u.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <button type="button" onClick={() => toast.info(`Reviewing ${u.name}`)} className="text-slate-400 hover:text-[#6366f1] cursor-pointer">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Review Actions 2x2 Grid */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#6366f1]" /> Review Actions
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => applyBulkAction('Approved', 'Approve Access')}
              className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100 text-left hover:bg-emerald-100/60 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="h-5 w-5 text-emerald-600 mb-1.5" />
              <div className="text-xs font-bold text-slate-900">Approve Access</div>
              <div className="text-[10px] text-slate-600">Confirm and retain user access</div>
            </button>
            <button
              type="button"
              onClick={() => applyBulkAction('Revoked', 'Revoke Access')}
              className="p-3 rounded-xl bg-rose-50/70 border border-rose-100 text-left hover:bg-rose-100/60 transition-colors cursor-pointer"
            >
              <XCircle className="h-5 w-5 text-rose-600 mb-1.5" />
              <div className="text-xs font-bold text-slate-900">Revoke Access</div>
              <div className="text-[10px] text-slate-600">Remove unnecessary access</div>
            </button>
            <button
              type="button"
              onClick={() => applyBulkAction('Needs Action', 'Modify Access')}
              className="p-3 rounded-xl bg-sky-50/70 border border-sky-100 text-left hover:bg-sky-100/60 transition-colors cursor-pointer"
            >
              <UserCog className="h-5 w-5 text-sky-600 mb-1.5" />
              <div className="text-xs font-bold text-slate-900">Modify Access</div>
              <div className="text-[10px] text-slate-600">Update roles, groups or permissions</div>
            </button>
            <button
              type="button"
              onClick={() => toast.info('Opening past review audit history')}
              className="p-3 rounded-xl bg-purple-50/70 border border-purple-100 text-left hover:bg-purple-100/60 transition-colors cursor-pointer"
            >
              <Clock className="h-5 w-5 text-purple-600 mb-1.5" />
              <div className="text-xs font-bold text-slate-900">Review History</div>
              <div className="text-[10px] text-slate-600">View past reviews and actions</div>
            </button>
          </div>
        </div>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Create Access Review</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Review Name *</label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Q1 SuperAdmin Review" className="h-9 text-xs" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div><label className="font-semibold text-slate-700 block mb-1">Scope</label><Input value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })} className="h-9 text-xs" /></div>
              <div><label className="font-semibold text-slate-700 block mb-1">Frequency</label><Input value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} className="h-9 text-xs" /></div>
              <div><label className="font-semibold text-slate-700 block mb-1">Due Date</label><Input value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="h-9 text-xs" /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-[#6366f1] text-white">Create Review</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </UserAccessShell>
  );
}
