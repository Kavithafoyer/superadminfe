'use client';

import React, { useState, useMemo } from 'react';
import {
  ClipboardList,
  Users,
  ShieldCheck,
  AlertTriangle,
  Download,
  Settings,
  Filter,
  RotateCcw,
  CheckCircle2,
  XCircle,
  UserPlus,
  Pencil,
  KeyRound,
  LogIn,
  Trash2,
  FileDown,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface ActivityLogItem {
  id: number;
  timestamp: string;
  initials: string;
  tone: string;
  user: string;
  activity: string;
  activityIcon: React.ElementType;
  module: string;
  details: string;
  ip: string;
  status: 'Success' | 'Failed';
}

const LOGS: ActivityLogItem[] = [
  { id: 1, timestamp: '02 Dec 2026, 10:24 AM', initials: 'NR', tone: 'bg-purple-100 text-purple-700', user: 'N. R. Patnaik', activity: 'Created User', activityIcon: UserPlus, module: 'Users', details: "Created user 'Rakesh K' (Partner Admin)", ip: '103.87.56.21', status: 'Success' },
  { id: 2, timestamp: '02 Dec 2026, 09:58 AM', initials: 'SV', tone: 'bg-emerald-100 text-emerald-700', user: 'Sridevi V', activity: 'Updated Role', activityIcon: Pencil, module: 'Roles', details: "Modified permissions for role 'Implementation Lead'", ip: '49.206.12.67', status: 'Success' },
  { id: 3, timestamp: '01 Dec 2026, 06:40 PM', initials: 'AK', tone: 'bg-amber-100 text-amber-700', user: 'Anand K', activity: 'Changed Access', activityIcon: KeyRound, module: 'Product Access', details: "Granted access to 'Education' for partner 'Vyabi Solutions'", ip: '27.62.88.14', status: 'Success' },
  { id: 4, timestamp: '01 Dec 2026, 04:22 PM', initials: 'PM', tone: 'bg-rose-100 text-rose-700', user: 'Priya M', activity: 'Updated Policy', activityIcon: Settings, module: 'Security', details: 'Updated password policy (min length: 10)', ip: '122.164.33.9', status: 'Success' },
  { id: 5, timestamp: '30 Nov 2026, 02:15 PM', initials: 'VM', tone: 'bg-sky-100 text-sky-700', user: 'Vimal M', activity: 'Login', activityIcon: LogIn, module: 'Security', details: 'Admin login (MFA verified)', ip: '49.206.12.67', status: 'Success' },
  { id: 6, timestamp: '30 Nov 2026, 11:03 AM', initials: 'DT', tone: 'bg-amber-100 text-amber-700', user: 'Divya T', activity: 'Failed Login', activityIcon: XCircle, module: 'Security', details: 'Login failed (invalid password)', ip: '176.32.91.8', status: 'Failed' },
  { id: 7, timestamp: '29 Nov 2026, 07:48 PM', initials: 'AR', tone: 'bg-violet-100 text-violet-700', user: 'Arun R', activity: 'Deleted User', activityIcon: Trash2, module: 'Users', details: "Deleted user 'Test User 2'", ip: '103.87.56.21', status: 'Success' },
  { id: 8, timestamp: '29 Nov 2026, 04:10 PM', initials: 'SP', tone: 'bg-indigo-100 text-indigo-700', user: 'Sangeetha P', activity: 'Exported Data', activityIcon: FileDown, module: 'Reports', details: "Exported 'User Access Report' (CSV)", ip: '49.206.12.67', status: 'Success' },
];

export function AdminActivityLogsScreen() {
  const [activityFilter, setActivityFilter] = useState('All Activities');
  const [userFilter, setUserFilter] = useState('All Admin Users');
  const [moduleFilter, setModuleFilter] = useState('All Modules');
  const [statusFilter, setStatusFilter] = useState('All Status');

  const filtered = useMemo(() => {
    return LOGS.filter((l) => {
      if (activityFilter !== 'All Activities' && l.activity !== activityFilter) return false;
      if (userFilter !== 'All Admin Users' && l.user !== userFilter) return false;
      if (moduleFilter !== 'All Modules' && l.module !== moduleFilter) return false;
      if (statusFilter !== 'All Status' && l.status !== statusFilter) return false;
      return true;
    });
  }, [activityFilter, userFilter, moduleFilter, statusFilter]);

  const handleExport = () => {
    const csv = [
      'Timestamp,User,Activity,Module,Details,IP Address,Status',
      ...filtered.map((l) => `"${l.timestamp}","${l.user}","${l.activity}","${l.module}","${l.details}","${l.ip}","${l.status}"`),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'admin-activity-logs.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported activity logs CSV');
  };

  return (
    <UserAccessShell
      activeTab="admin-activity-logs"
      title="Admin Activity Logs"
      description="Track and monitor all administrative activities, changes and critical actions in the system."
    >
      {/* Top KPI + Trend Chart Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiTile label="Total Activities" value="24,580" icon={ClipboardList} tone="purple" />
          <KpiTile label="Admin Users" value={18} icon={Users} tone="green" />
          <KpiTile label="Critical Actions" value={142} icon={ShieldCheck} tone="blue" />
          <KpiTile label="Failed / Blocked" value={21} icon={AlertTriangle} tone="amber" />
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3.5 flex flex-col justify-between">
          <div className="text-xs font-bold text-slate-900 mb-1">Activity Trend (Last 30 Days)</div>
          <svg viewBox="0 0 300 72" className="w-full h-16">
            <defs>
              <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <path d="M 10 56 L 45 48 L 80 35 L 115 38 L 150 32 L 185 24 L 220 14 L 255 30 L 290 16 L 290 68 L 10 68 Z" fill="url(#trendGrad)" />
            <path d="M 10 56 L 45 48 L 80 35 L 115 38 L 150 32 L 185 24 L 220 14 L 255 30 L 290 16" fill="none" stroke="#6366f1" strokeWidth="2" />
            {[
              [10, 56], [45, 48], [80, 35], [115, 38], [150, 32], [185, 24], [220, 14], [255, 30], [290, 16],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="2.5" fill="#ffffff" stroke="#6366f1" strokeWidth="1.5" />
            ))}
          </svg>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-3 flex flex-wrap items-center gap-2.5 text-xs">
        <select className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700">
          <option>Last 30 Days</option>
          <option>Last 7 Days</option>
          <option>Today</option>
        </select>
        <select value={activityFilter} onChange={(e) => setActivityFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700">
          <option value="All Activities">All Activities</option>
          {Array.from(new Set(LOGS.map((l) => l.activity))).map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <select value={userFilter} onChange={(e) => setUserFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700">
          <option value="All Admin Users">All Admin Users</option>
          {Array.from(new Set(LOGS.map((l) => l.user))).map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
        <select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700">
          <option value="All Modules">All Modules</option>
          {Array.from(new Set(LOGS.map((l) => l.module))).map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 font-medium text-slate-700">
          <option value="All Status">All Status</option>
          <option value="Success">Success</option>
          <option value="Failed">Failed</option>
        </select>
        <Button type="button" size="sm" onClick={() => toast.success(`Showing ${filtered.length} matching logs`)} className="h-9 bg-[#6366f1] hover:bg-[#4f46e5] text-white gap-1.5">
          <Filter className="h-3.5 w-3.5" /> Apply Filters
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setActivityFilter('All Activities');
            setUserFilter('All Admin Users');
            setModuleFilter('All Modules');
            setStatusFilter('All Status');
          }}
          className="h-9 gap-1.5"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </Button>
      </div>

      {/* Bottom Grid: Logs Table + Breakdown & Critical Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[#6366f1]" /> Activity Logs (24,580)
            </h2>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={handleExport} className="h-8 text-xs gap-1.5">
                <Download className="h-3.5 w-3.5" /> Export Logs
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => toast.info('Log retention: 365 days')} className="h-8 text-xs gap-1.5">
                <Settings className="h-3.5 w-3.5" /> Log Settings
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                  <th className="py-2.5 px-2 w-8"><input type="checkbox" className="rounded border-slate-300 accent-[#6366f1]" /></th>
                  <th className="py-2.5 px-2">Timestamp</th>
                  <th className="py-2.5 px-2">User</th>
                  <th className="py-2.5 px-2">Activity</th>
                  <th className="py-2.5 px-2">Module</th>
                  <th className="py-2.5 px-2">Details</th>
                  <th className="py-2.5 px-2">IP Address</th>
                  <th className="py-2.5 px-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((l) => {
                  const Icon = l.activityIcon;
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-2"><input type="checkbox" className="rounded border-slate-300 accent-[#6366f1]" /></td>
                      <td className="py-2.5 px-2 text-slate-600 whitespace-nowrap">{l.timestamp}</td>
                      <td className="py-2.5 px-2">
                        <div className="flex items-center gap-2">
                          <span className={cn('h-6 w-6 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0', l.tone)}>{l.initials}</span>
                          <span className="font-semibold text-slate-900 whitespace-nowrap">{l.user}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                          <Icon className="h-3.5 w-3.5 text-[#6366f1]" /> {l.activity}
                        </span>
                      </td>
                      <td className="py-2.5 px-2">
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-semibold">{l.module}</span>
                      </td>
                      <td className="py-2.5 px-2 text-slate-600">{l.details}</td>
                      <td className="py-2.5 px-2 font-mono text-slate-600">{l.ip}</td>
                      <td className="py-2.5 px-2">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold',
                            l.status === 'Success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          )}
                        >
                          {l.status === 'Success' ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                          {l.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            <div className="flex items-center gap-1">
              {['«', '‹', '1', '2', '3', '4', '5', '...', '246', '›'].map((p, idx) => (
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
            <div className="flex items-center gap-2">
              <span>Showing 1–{filtered.length} of 24,580 logs</span>
              <span className="px-2 py-0.5 rounded border border-slate-200 bg-white font-semibold text-slate-700">8 per page</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-4">
          {/* Activity by Module Donut */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <ClipboardList className="h-4 w-4 text-[#6366f1]" /> Activity by Module
            </h3>
            <div className="flex items-center gap-3">
              <div className="relative h-24 w-24 shrink-0">
                <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                  <circle cx="18" cy="18" r="14" fill="none" stroke="#e2e8f0" strokeWidth="4" />
                  <circle cx="18" cy="18" r="14" fill="none" stroke="#7c3aed" strokeWidth="4" strokeDasharray="31 88" />
                  <circle cx="18" cy="18" r="14" fill="none" stroke="#2563eb" strokeWidth="4" strokeDasharray="16 88" strokeDashoffset="-31" />
                  <circle cx="18" cy="18" r="14" fill="none" stroke="#16a34a" strokeWidth="4" strokeDasharray="14 88" strokeDashoffset="-47" />
                  <circle cx="18" cy="18" r="14" fill="none" stroke="#f59e0b" strokeWidth="4" strokeDasharray="12 88" strokeDashoffset="-61" />
                  <circle cx="18" cy="18" r="14" fill="none" stroke="#ec4899" strokeWidth="4" strokeDasharray="15 88" strokeDashoffset="-73" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xs font-bold text-slate-900">24,580</span>
                  <span className="text-[9px] text-slate-500">Activities</span>
                </div>
              </div>
              <div className="flex-1 space-y-1 text-[11px]">
                {[
                  { label: 'Users', pct: '35%', color: 'bg-violet-600' },
                  { label: 'Roles', pct: '18%', color: 'bg-blue-600' },
                  { label: 'Security', pct: '16%', color: 'bg-emerald-600' },
                  { label: 'Product Access', pct: '14%', color: 'bg-amber-500' },
                  { label: 'Others', pct: '17%', color: 'bg-pink-500' },
                ].map((m) => (
                  <div key={m.label} className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-700"><span className={cn('h-2 w-2 rounded-full', m.color)} />{m.label}</span>
                    <span className="font-semibold text-slate-900">{m.pct}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Critical Actions */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-rose-600" /> Recent Critical Actions
              </h3>
              <span className="text-[11px] font-semibold text-[#6366f1]">View All &rarr;</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="p-2 rounded-lg bg-rose-50/60 border border-rose-100">
                <div className="font-semibold text-slate-900 flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5 text-rose-600" /> Role permission change (Admin)</div>
                <div className="text-[10px] text-slate-500 ml-5">02 Dec 2026, 09:58 AM</div>
              </div>
              <div className="p-2 rounded-lg bg-rose-50/60 border border-rose-100">
                <div className="font-semibold text-slate-900 flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5 text-rose-600" /> User deleted: Test User 2</div>
                <div className="text-[10px] text-slate-500 ml-5">29 Nov 2026, 07:48 PM</div>
              </div>
              <div className="p-2 rounded-lg bg-rose-50/60 border border-rose-100">
                <div className="font-semibold text-slate-900 flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5 text-rose-600" /> Failed login attempts (3)</div>
                <div className="text-[10px] text-slate-500 ml-5">30 Nov 2026, 11:03 AM</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </UserAccessShell>
  );
}
