'use client';

import React, { useState } from 'react';
import {
  FileText, Calendar, Download, RefreshCw, Users, Shield, AlertTriangle,
  Filter, RotateCcw, Search, ChevronRight, Lock, UserCheck, Database
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const TABS = ['Overview', 'Activity Logs', 'Admin Logs', 'Security Logs', 'Data Change Logs', 'System Logs', 'Login Sessions'];

const LOG_ENTRIES = [
  { ts: '02 Dec 2026, 11:42 AM', user: 'n.r.patnaik', role: 'Super Admin', action: 'Update', actionColor: 'bg-blue-100 text-blue-700', module: 'Tenant Management', details: 'Updated tenant plan from Basic to Pro', ip: '103.76.21.5', severity: 'Medium', sevColor: 'bg-amber-100 text-amber-700' },
  { ts: '02 Dec 2026, 11:20 AM', user: 'renu.bala', role: 'Admin', action: 'Create', actionColor: 'bg-emerald-100 text-emerald-700', module: 'User Management', details: "Created new user 'sales@abc.com'", ip: '103.76.21.5', severity: 'Low', sevColor: 'bg-sky-100 text-sky-700' },
  { ts: '02 Dec 2026, 10:58 AM', user: 'system', role: 'System', action: 'Config', actionColor: 'bg-purple-100 text-purple-700', module: 'Security Policy', details: 'MFA policy updated (Enforced)', ip: '-', severity: 'Medium', sevColor: 'bg-amber-100 text-amber-700' },
  { ts: '02 Dec 2026, 09:36 AM', user: 'team.lead', role: 'Manager', action: 'Delete', actionColor: 'bg-rose-100 text-rose-700', module: 'Reports', details: "Deleted custom report 'Old_Leads'", ip: '49.205.12.8', severity: 'High', sevColor: 'bg-rose-100 text-rose-700' },
  { ts: '01 Dec 2026, 07:18 PM', user: 'praveen.k', role: 'User', action: 'Login', actionColor: 'bg-indigo-100 text-indigo-700', module: 'Authentication', details: 'Successful login (Web)', ip: '49.205.12.8', severity: 'Low', sevColor: 'bg-sky-100 text-sky-700' },
];

export default function AuditLogsPage() {
  const [activeTab, setActiveTab] = useState('Overview');

  return (
    <div className="space-y-5 p-6 bg-slate-50/60 min-h-screen">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">System Administration &gt; <span className="text-slate-900 font-semibold">Audit Logs</span></p>
          <div className="flex items-center gap-2.5 mt-1">
            <div className="p-2 rounded-lg bg-purple-100 text-[#6d19e8]"><FileText className="h-5 w-5" /></div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Audit Logs</h1>
              <p className="text-xs text-slate-500">Track and review all system, user and admin activities for security, compliance and troubleshooting.</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5 bg-white"><Calendar className="h-4 w-4 text-[#6d19e8]" /> Last 7 Days</Button>
          <Button variant="outline" size="sm" className="gap-1.5 bg-white"><Download className="h-4 w-4 text-[#6d19e8]" /> Export</Button>
          <Button variant="outline" size="sm" className="gap-1.5 bg-white border-purple-200 text-[#6d19e8]"><RefreshCw className="h-4 w-4" /> Refresh</Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-xl border border-slate-200">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === tab ? 'bg-[#6d19e8] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Events', value: '18,642', sub: '+12.4%', bg: 'bg-purple-50/70', badge: 'bg-emerald-100 text-emerald-700', icon: Calendar },
          { label: 'User Activities', value: '12,304', sub: '(66.0%)', bg: 'bg-emerald-50/70', icon: Users },
          { label: 'Admin Activities', value: '2,138', sub: '(11.5%)', bg: 'bg-indigo-50/70', icon: UserCheck },
          { label: 'Security Events', value: '3,460', sub: '(18.6%)', bg: 'bg-blue-50/70', icon: Shield },
          { label: 'Critical Events', value: '48', sub: '+50.0%', bg: 'bg-rose-50/70', badge: 'bg-rose-100 text-rose-700', icon: AlertTriangle },
        ].map((kpi) => (
          <Card key={kpi.label} className={`${kpi.bg} border-slate-200/80 shadow-none`}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-white shadow-xs text-[#6d19e8]">
                <kpi.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600">{kpi.label}</p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-xl font-bold text-slate-900">{kpi.value}</span>
                  {kpi.badge ? (
                    <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded ${kpi.badge}`}>{kpi.sub}</span>
                  ) : (
                    <span className="text-xs text-slate-500">{kpi.sub}</span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Middle Row: Trend, Distribution, Filters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-4 bg-white">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Activity Trend</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="h-40 flex items-end justify-between gap-2 pt-4 px-2 border-b border-slate-100">
              {[52, 55, 68, 62, 66, 92, 76].map((h, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full bg-purple-100 rounded-t-md relative" style={{ height: `${h}%` }}>
                    <div className="absolute inset-x-0 bottom-0 bg-[#6d19e8] rounded-t-md" style={{ height: `${Math.round(h * 0.65)}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>26 Nov</span><span>27 Nov</span><span>28 Nov</span><span>29 Nov</span><span>30 Nov</span><span>01 Dec</span><span>02 Dec</span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 bg-white">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Event Type Distribution</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 items-center">
            <div className="flex items-center justify-center">
              <div className="w-32 h-32 rounded-full border-[14px] border-[#6d19e8] flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-slate-900">18,642</span>
                <span className="text-[11px] text-slate-500">Events</span>
              </div>
            </div>
            <div className="space-y-2 text-xs">
              {[
                { label: 'Login / Access', val: '4,982 (26.7%)', dot: 'bg-purple-600' },
                { label: 'Create / Update', val: '6,210 (33.3%)', dot: 'bg-sky-500' },
                { label: 'Delete / Remove', val: '1,286 (6.9%)', dot: 'bg-emerald-500' },
                { label: 'Configuration', val: '1,044 (5.6%)', dot: 'bg-amber-400' },
                { label: 'Security / Policy', val: '3,460 (18.6%)', dot: 'bg-rose-500' },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-slate-600"><span className={`w-2.5 h-2.5 rounded-sm ${item.dot}`} />{item.label}</span>
                  <span className="font-semibold text-slate-800">{item.val}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3 bg-white">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-1.5"><Filter className="h-4 w-4 text-[#6d19e8]" /> Filters</CardTitle>
            <button className="text-xs text-[#6d19e8] flex items-center gap-1 cursor-pointer"><RotateCcw className="h-3 w-3" /> Reset</button>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {['Time Period: Last 7 Days', 'User / Admin: All Users', 'Event Type: All Event Types', 'Module: All Modules', 'Severity: All Severities'].map((f) => (
              <div key={f} className="flex items-center justify-between border border-slate-200 rounded-md px-2.5 py-1.5 bg-slate-50">
                <span className="text-slate-700">{f}</span>
              </div>
            ))}
            <Button variant="outline" size="sm" className="w-full border-purple-200 text-[#6d19e8] gap-1.5"><Search className="h-3.5 w-3.5" /> Apply Filters</Button>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Table + Quick Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-9 bg-white">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold">Audit Log Entries (18,642)</CardTitle>
            <span className="text-xs font-semibold text-[#6d19e8] cursor-pointer">View All Logs →</span>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 pr-3">Timestamp</th>
                  <th className="py-2.5 pr-3">User</th>
                  <th className="py-2.5 pr-3">Role</th>
                  <th className="py-2.5 pr-3">Action</th>
                  <th className="py-2.5 pr-3">Module / Resource</th>
                  <th className="py-2.5 pr-3">Details</th>
                  <th className="py-2.5 pr-3">IP Address</th>
                  <th className="py-2.5">Severity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {LOG_ENTRIES.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">{row.ts}</td>
                    <td className="py-2.5 pr-3 font-medium text-slate-800">{row.user}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{row.role}</td>
                    <td className="py-2.5 pr-3"><Badge className={`${row.actionColor} border-0 font-semibold`}>{row.action}</Badge></td>
                    <td className="py-2.5 pr-3 text-slate-700">{row.module}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{row.details}</td>
                    <td className="py-2.5 pr-3 text-slate-500">{row.ip}</td>
                    <td className="py-2.5"><Badge className={`${row.sevColor} border-0 font-semibold`}>{row.severity}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3 bg-white">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Quick Reports</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {[
              { label: 'User Activity Report', icon: Users },
              { label: 'Admin Activity Report', icon: UserCheck },
              { label: 'Security Events Report', icon: Lock },
              { label: 'Data Changes Report', icon: Database },
            ].map((r) => (
              <button key={r.label} className="w-full flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-purple-300 hover:bg-purple-50/40 text-xs font-medium text-slate-700 cursor-pointer">
                <span className="flex items-center gap-2"><r.icon className="h-4 w-4 text-[#6d19e8]" /> {r.label}</span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
