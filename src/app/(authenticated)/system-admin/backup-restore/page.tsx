'use client';

import React, { useState } from 'react';
import {
  Database, RotateCcw, Download, Play, ShieldCheck, Calendar, Eye, Trash2, Layers
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const TABS = ['Overview', 'Backup Jobs', 'Restore Jobs', 'Schedules', 'Retention & Cleanup', 'Configuration'];

export default function BackupRestorePage() {
  const [activeTab, setActiveTab] = useState('Overview');

  return (
    <div className="space-y-5 p-6 bg-slate-50/60 min-h-screen">
      <div>
        <p className="text-xs font-medium text-slate-500">System Administration &gt; <span className="text-slate-900 font-semibold">Backup & Restore</span></p>
        <div className="flex items-center gap-2.5 mt-1">
          <div className="p-2 rounded-lg bg-purple-100 text-[#6d19e8]"><Database className="h-5 w-5" /></div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Backup & Restore</h1>
            <p className="text-xs text-slate-500">Configure automated backups, run on-demand backups, and restore data safely.</p>
          </div>
        </div>
      </div>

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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Last Successful Backup', value: '03 Dec 2026, 02:00 AM', badge: 'Success', icon: Database },
          { label: 'Last Restore', value: '28 Nov 2026, 04:20 PM', badge: 'Success', icon: RotateCcw },
          { label: 'Total Backups', value: '964', sub: '(Last 30 days)', icon: Layers },
          { label: 'Backup Storage Used', value: '320 GB / 500 GB', pct: 'w-[64%]', icon: Database },
          { label: 'Backup Health', value: 'Healthy', badge: 'Healthy', icon: ShieldCheck },
        ].map((kpi) => (
          <Card key={kpi.label} className="bg-white border-slate-200/80 shadow-none">
            <CardContent className="p-4 space-y-1.5">
              <p className="text-xs text-slate-500">{kpi.label}</p>
              <p className="text-sm font-bold text-slate-900">{kpi.value}</p>
              {kpi.badge && <Badge className="bg-emerald-100 text-emerald-700 border-0">{kpi.badge}</Badge>}
              {kpi.sub && <p className="text-[11px] text-slate-500">{kpi.sub}</p>}
              {kpi.pct && <div className="h-1.5 bg-purple-100 rounded-full overflow-hidden"><div className={`h-full bg-[#6d19e8] ${kpi.pct}`} /></div>}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 space-y-4">
          <Card className="bg-white">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Backup Operations</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Button className="bg-[#6d19e8] hover:bg-[#5814bd] text-white gap-2"><Play className="h-4 w-4" /> Run Backup Now</Button>
              <Button variant="outline" className="border-purple-200 text-[#6d19e8] gap-2"><RotateCcw className="h-4 w-4" /> Restore from Backup</Button>
              <Button variant="outline" className="border-purple-200 text-[#6d19e8] gap-2"><Download className="h-4 w-4" /> Download Backup</Button>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold">Backup Jobs</CardTitle>
              <span className="text-xs font-semibold text-[#6d19e8] cursor-pointer">View All →</span>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr><th className="py-2">Backup Name</th><th className="py-2">Type</th><th className="py-2">Scope</th><th className="py-2">Size</th><th className="py-2">Start Time</th><th className="py-2">Duration</th><th className="py-2">Status</th><th className="py-2">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    ['Auto_Backup_Daily', 'Scheduled', 'Full (DB + Files)', '28.4 GB', '03 Dec 2026, 02:00 AM', '18 min'],
                    ['Auto_Backup_Daily', 'Scheduled', 'Full (DB + Files)', '27.9 GB', '02 Dec 2026, 02:00 AM', '17 min'],
                    ['Manual_Backup', 'On-Demand', 'Database Only', '6.2 GB', '01 Dec 2026, 11:15 AM', '6 min'],
                  ].map(([n, t, sc, sz, st, du], idx) => (
                    <tr key={idx}><td className="py-2.5 font-medium">{n}</td><td>{t}</td><td>{sc}</td><td>{sz}</td><td>{st}</td><td>{du}</td><td><Badge className="bg-emerald-100 text-emerald-700 border-0">Success</Badge></td><td><Eye className="h-4 w-4 text-[#6d19e8]" /></td></tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold">Restore Jobs</CardTitle>
              <span className="text-xs font-semibold text-[#6d19e8] cursor-pointer">View All →</span>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr><th className="py-2">Restore From</th><th className="py-2">Restore To</th><th className="py-2">Scope</th><th className="py-2">Requested By</th><th className="py-2">Start Time</th><th className="py-2">Duration</th><th className="py-2">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    ['Backup_20261128_0200', 'Staging', 'Full (DB + Files)', 'N R Patnaik', '28 Nov 2026, 04:20 PM', '22 min'],
                    ['Backup_20261125_0200', 'Development', 'Database Only', 'Team Lead', '25 Nov 2026, 03:10 PM', '8 min'],
                    ['Backup_20261120_0200', 'Staging', 'Full (DB + Files)', 'Renu Bala', '20 Nov 2026, 04:15 PM', '20 min'],
                  ].map(([rf, rt, sc, rb, st, du], idx) => (
                    <tr key={idx}><td className="py-2.5 font-medium">{rf}</td><td>{rt}</td><td>{sc}</td><td>{rb}</td><td>{st}</td><td>{du}</td><td><Badge className="bg-emerald-100 text-emerald-700 border-0">Success</Badge></td></tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <Card className="bg-white">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold">Backup Configuration</CardTitle>
              <Button variant="outline" size="sm" className="h-7 text-xs border-purple-200 text-[#6d19e8]">Edit</Button>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {[
                ['Backup Schedule', 'Daily at 02:00 AM'],
                ['Backup Type (Default)', 'Full (Database + Files)'],
                ['Storage Location', 'AWS S3 (Primary)'],
                ['Retention Period', '90 Days'],
                ['Encryption', 'Enabled (AES-256)'],
                ['Compression', 'Enabled'],
                ['Backup Notifications', 'Email (Admin, Ops)'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between py-1 border-b border-slate-100 last:border-0">
                  <span className="text-slate-500">{k}</span>
                  <span className="font-semibold text-slate-800">{v}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Quick Actions</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-2 text-xs">
              <Button variant="outline" size="sm" className="justify-start gap-1.5"><Calendar className="h-3.5 w-3.5 text-[#6d19e8]" /> Manage Schedules</Button>
              <Button variant="outline" size="sm" className="justify-start gap-1.5"><Layers className="h-3.5 w-3.5 text-[#6d19e8]" /> Set Retention Policy</Button>
              <Button variant="outline" size="sm" className="justify-start gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-[#6d19e8]" /> Test Restore</Button>
              <Button variant="outline" size="sm" className="justify-start gap-1.5"><Trash2 className="h-3.5 w-3.5 text-[#6d19e8]" /> Cleanup Old Backups</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
