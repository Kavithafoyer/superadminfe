'use client';

import React, { useState } from 'react';
import {
  Database, HardDrive, RotateCcw, Calendar, Archive, Settings,
  Play, Download, Eye, ShieldCheck, Zap, Clock, Edit3,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  PageHeader, TenantSelector, TabBar, SectionTitle, FeedbackBanner, StatusPill,
} from '@/components/system-admin/SystemAdminPrimitives';

type TabId = 'overview' | 'backup-jobs' | 'restore-jobs' | 'schedules' | 'retention' | 'config';

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: Database },
  { id: 'backup-jobs', label: 'Backup Jobs', icon: HardDrive },
  { id: 'restore-jobs', label: 'Restore Jobs', icon: RotateCcw },
  { id: 'schedules', label: 'Schedules', icon: Calendar },
  { id: 'retention', label: 'Retention & Cleanup', icon: Archive },
  { id: 'config', label: 'Configuration', icon: Settings },
];

const INITIAL_BACKUPS = [
  { name: 'Auto_Backup_Daily', type: 'Scheduled', scope: 'Full (DB + Files)', size: '28.4 GB', start: '03 Dec 2026, 02:00 AM', duration: '18 min', status: 'Success' },
  { name: 'Auto_Backup_Daily', type: 'Scheduled', scope: 'Full (DB + Files)', size: '27.9 GB', start: '02 Dec 2026, 02:00 AM', duration: '17 min', status: 'Success' },
  { name: 'Manual_Backup', type: 'On-Demand', scope: 'Database Only', size: '6.2 GB', start: '01 Dec 2026, 11:15 AM', duration: '6 min', status: 'Success' },
];

const RESTORE_JOBS = [
  { from: 'Backup_20261128_0200', to: 'Staging', scope: 'Full (DB + Files)', by: 'N R Patnaik', start: '28 Nov 2026, 04:20 PM', duration: '22 min', status: 'Success' },
  { from: 'Backup_20261125_0200', to: 'Development', scope: 'Database Only', by: 'Team Lead', start: '25 Nov 2026, 03:10 PM', duration: '8 min', status: 'Success' },
  { from: 'Backup_20261120_0200', to: 'Staging', scope: 'Full (DB + Files)', by: 'Renu Bala', start: '20 Nov 2026, 04:15 PM', duration: '20 min', status: 'Success' },
];

export default function BackupRestorePage() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [backups, setBackups] = useState(INITIAL_BACKUPS);
  const [message, setMessage] = useState('');

  const runBackupNow = () => {
    setBackups([
      {
        name: 'Manual_Backup_Now',
        type: 'On-Demand',
        scope: 'Full (DB + Files)',
        size: '28.6 GB',
        start: '08 Dec 2026, 03:50 PM',
        duration: '14 min',
        status: 'Success',
      },
      ...backups,
    ]);
    setMessage('On-demand full backup completed and stored in AWS S3 (Primary).');
  };

  return (
    <div className="min-h-screen space-y-5 bg-slate-50/70 p-4 sm:p-5 lg:p-6">
      <PageHeader
        breadcrumbs={['System Administration', 'Backup & Restore']}
        title="Backup & Restore"
        subtitle="Configure automated backups, run on-demand backups, and restore data safely."
        icon={Database}
        actions={<TenantSelector />}
      />

      <TabBar tabs={TABS} activeTab={activeTab} onChange={(t) => { setActiveTab(t); setMessage(''); }} />

      <FeedbackBanner message={message} onClose={() => setMessage('')} />

      {activeTab === 'overview' && (
        <>
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="border-purple-100 bg-gradient-to-br from-purple-50/60 to-white shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-11 w-11 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Last Successful Backup</div>
              <div className="text-sm font-bold text-slate-900">03 Dec 2026, 02:00 AM</div>
              <div className="mt-1"><StatusPill status="Success" /></div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-11 w-11 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
              <RotateCcw className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Last Restore</div>
              <div className="text-sm font-bold text-slate-900">28 Nov 2026, 04:20 PM</div>
              <div className="mt-1"><StatusPill status="Success" /></div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-11 w-11 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
              <Archive className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Total Backups</div>
              <div className="text-2xl font-bold text-slate-900">964</div>
              <div className="text-[11px] text-slate-500">(Last 30 days)</div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 space-y-2">
            <div className="text-xs text-slate-500">Backup Storage Used</div>
            <div className="text-sm font-bold text-slate-900">320 GB / 500 GB</div>
            <div className="flex items-center gap-2">
              <div className="h-2.5 flex-1 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-[#6d19e8] rounded-full" style={{ width: '64%' }} />
              </div>
              <span className="text-xs font-bold text-slate-700">64%</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-100 bg-gradient-to-br from-emerald-50/60 to-white shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-11 w-11 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Backup Health</div>
              <div className="mt-1"><StatusPill status="Healthy" /></div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 space-y-4">
            <Card className="border-slate-200 shadow-sm">
              <SectionTitle title="Backup Operations" icon={Database} />
              <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Button onClick={runBackupNow} className="bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs h-10 gap-2">
                  <Play className="h-3.5 w-3.5" /> Run Backup Now
                </Button>
                <Button variant="outline" onClick={() => setMessage('Select a snapshot from Backup Jobs to restore.')} className="text-xs h-10 gap-2 border-purple-200 text-[#6d19e8] hover:bg-purple-50">
                  <RotateCcw className="h-3.5 w-3.5" /> Restore from Backup
                </Button>
                <Button variant="outline" onClick={() => setMessage('Downloading latest archive Auto_Backup_Daily.tar.gz...')} className="text-xs h-10 gap-2 border-purple-200 text-[#6d19e8] hover:bg-purple-50">
                  <Download className="h-3.5 w-3.5" /> Download Backup
                </Button>
              </CardContent>
            </Card>

            {(activeTab === 'overview' || activeTab === 'backup-jobs') && (
              <Card className="border-slate-200 shadow-sm">
                <SectionTitle
                  title="Backup Jobs"
                  icon={HardDrive}
                  action={<button onClick={() => setActiveTab('backup-jobs')} className="text-xs font-semibold text-[#6d19e8] hover:underline cursor-pointer">View All →</button>}
                />
                <CardContent className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 text-left">
                        <th className="py-2 font-semibold">Backup Name</th>
                        <th className="py-2 font-semibold">Type</th>
                        <th className="py-2 font-semibold">Scope</th>
                        <th className="py-2 font-semibold">Size</th>
                        <th className="py-2 font-semibold">Start Time</th>
                        <th className="py-2 font-semibold">Duration</th>
                        <th className="py-2 font-semibold">Status</th>
                        <th className="py-2 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {backups.map((job, idx) => (
                        <tr key={idx} className="border-b last:border-0 border-slate-100 hover:bg-slate-50">
                          <td className="py-2.5 font-semibold text-slate-900">{job.name}</td>
                          <td className="py-2.5 text-slate-600">{job.type}</td>
                          <td className="py-2.5 text-slate-600">{job.scope}</td>
                          <td className="py-2.5 text-slate-700">{job.size}</td>
                          <td className="py-2.5 text-slate-600">{job.start}</td>
                          <td className="py-2.5 text-slate-600">{job.duration}</td>
                          <td className="py-2.5"><StatusPill status={job.status} /></td>
                          <td className="py-2.5 text-right text-[#6d19e8]">
                            <div className="inline-flex items-center gap-2">
                              <Eye onClick={() => setMessage(`Viewing logs for ${job.name}.`)} className="h-3.5 w-3.5 cursor-pointer" />
                              <Download onClick={() => setMessage(`Downloading ${job.name}...`)} className="h-3.5 w-3.5 cursor-pointer" />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            )}

            {(activeTab === 'overview' || activeTab === 'restore-jobs') && (
              <Card className="border-slate-200 shadow-sm">
                <SectionTitle
                  title="Restore Jobs"
                  icon={Clock}
                  action={<button onClick={() => setActiveTab('restore-jobs')} className="text-xs font-semibold text-[#6d19e8] hover:underline cursor-pointer">View All →</button>}
                />
                <CardContent className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 text-left">
                        <th className="py-2 font-semibold">Restore From</th>
                        <th className="py-2 font-semibold">Restore To</th>
                        <th className="py-2 font-semibold">Scope</th>
                        <th className="py-2 font-semibold">Requested By</th>
                        <th className="py-2 font-semibold">Start Time</th>
                        <th className="py-2 font-semibold">Duration</th>
                        <th className="py-2 font-semibold">Status</th>
                        <th className="py-2 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {RESTORE_JOBS.map((job, idx) => (
                        <tr key={idx} className="border-b last:border-0 border-slate-100 hover:bg-slate-50">
                          <td className="py-2.5 font-semibold text-slate-900">{job.from}</td>
                          <td className="py-2.5 text-slate-700">{job.to}</td>
                          <td className="py-2.5 text-slate-600">{job.scope}</td>
                          <td className="py-2.5 text-slate-700">{job.by}</td>
                          <td className="py-2.5 text-slate-600">{job.start}</td>
                          <td className="py-2.5 text-slate-600">{job.duration}</td>
                          <td className="py-2.5"><StatusPill status={job.status} /></td>
                          <td className="py-2.5 text-right text-[#6d19e8]">
                            <Eye onClick={() => setMessage(`Viewing restore summary for ${job.from}.`)} className="h-3.5 w-3.5 inline cursor-pointer" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="lg:col-span-4 space-y-4">
            <Card className="border-slate-200 shadow-sm">
              <SectionTitle
                title="Backup Configuration"
                icon={Settings}
                action={
                  <Button variant="outline" size="sm" onClick={() => setActiveTab('config')} className="h-7 text-xs border-purple-200 text-[#6d19e8]">
                    <Edit3 className="h-3 w-3 mr-1" /> Edit
                  </Button>
                }
              />
              <CardContent className="text-xs space-y-2.5 pt-1">
                {[
                  ['Backup Schedule', 'Daily at 02:00 AM'],
                  ['Backup Type (Default)', 'Full (Database + Files)'],
                  ['Storage Location', 'AWS S3 (Primary)'],
                  ['Retention Period', '90 Days'],
                  ['Encryption', 'Enabled (AES-256)'],
                  ['Compression', 'Enabled'],
                  ['Backup Notifications', 'Email (Admin, Ops)'],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2 border-b last:border-0 border-slate-100 pb-1.5">
                    <span className="text-slate-500">{k}</span>
                    <span className="font-semibold text-slate-900 text-right">{v}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-sm">
              <SectionTitle title="Quick Actions" icon={Zap} />
              <CardContent className="grid grid-cols-2 gap-2.5 text-xs">
                {[
                  { label: 'Manage Schedules', tab: 'schedules' as TabId, icon: Calendar },
                  { label: 'Set Retention Policy', tab: 'retention' as TabId, icon: Archive },
                  { label: 'Test Restore', tab: 'restore-jobs' as TabId, icon: ShieldCheck },
                  { label: 'Cleanup Old Backups', tab: 'retention' as TabId, icon: RotateCcw },
                ].map((act) => {
                  const Icon = act.icon;
                  return (
                    <button
                      key={act.label}
                      onClick={() => { setActiveTab(act.tab); setMessage(`Opened ${act.label}.`); }}
                      className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-slate-200 p-3 text-center font-medium text-slate-700 hover:bg-purple-50 hover:text-[#6d19e8] hover:border-purple-200 cursor-pointer"
                    >
                      <Icon className="h-4 w-4 text-[#6d19e8]" />
                      {act.label}
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </div>
        </>
      )}

      {activeTab === 'backup-jobs' && (
        <Card className="border-slate-200 shadow-sm">
          <SectionTitle
            title="Backup Jobs"
            icon={HardDrive}
            action={
              <Button size="sm" onClick={runBackupNow} className="h-8 bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs gap-1.5">
                <Play className="h-3.5 w-3.5" /> Run Backup Now
              </Button>
            }
          />
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-left">
                  <th className="py-2 font-semibold">Backup Name</th>
                  <th className="py-2 font-semibold">Type</th>
                  <th className="py-2 font-semibold">Scope</th>
                  <th className="py-2 font-semibold">Size</th>
                  <th className="py-2 font-semibold">Start Time</th>
                  <th className="py-2 font-semibold">Duration</th>
                  <th className="py-2 font-semibold">Status</th>
                  <th className="py-2 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {backups.map((job, idx) => (
                  <tr key={idx} className="border-b last:border-0 border-slate-100 hover:bg-slate-50">
                    <td className="py-2.5 font-semibold text-slate-900">{job.name}</td>
                    <td className="py-2.5 text-slate-600">{job.type}</td>
                    <td className="py-2.5 text-slate-600">{job.scope}</td>
                    <td className="py-2.5 text-slate-700">{job.size}</td>
                    <td className="py-2.5 text-slate-600">{job.start}</td>
                    <td className="py-2.5 text-slate-600">{job.duration}</td>
                    <td className="py-2.5"><StatusPill status={job.status} /></td>
                    <td className="py-2.5 text-right text-[#6d19e8]">
                      <div className="inline-flex items-center gap-2">
                        <Eye onClick={() => setMessage(`Viewing logs for ${job.name}.`)} className="h-3.5 w-3.5 cursor-pointer" />
                        <Download onClick={() => setMessage(`Downloading ${job.name}...`)} className="h-3.5 w-3.5 cursor-pointer" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'restore-jobs' && (
        <Card className="border-slate-200 shadow-sm">
          <SectionTitle
            title="Restore Jobs"
            icon={RotateCcw}
            action={
              <Button size="sm" variant="outline" onClick={() => setMessage('Select a snapshot to start a new restore job.')} className="h-8 border-purple-200 text-[#6d19e8] text-xs gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" /> Restore from Backup
              </Button>
            }
          />
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-left">
                  <th className="py-2 font-semibold">Restore From</th>
                  <th className="py-2 font-semibold">Restore To</th>
                  <th className="py-2 font-semibold">Scope</th>
                  <th className="py-2 font-semibold">Requested By</th>
                  <th className="py-2 font-semibold">Start Time</th>
                  <th className="py-2 font-semibold">Duration</th>
                  <th className="py-2 font-semibold">Status</th>
                  <th className="py-2 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {RESTORE_JOBS.map((job, idx) => (
                  <tr key={idx} className="border-b last:border-0 border-slate-100 hover:bg-slate-50">
                    <td className="py-2.5 font-semibold text-slate-900">{job.from}</td>
                    <td className="py-2.5 text-slate-700">{job.to}</td>
                    <td className="py-2.5 text-slate-600">{job.scope}</td>
                    <td className="py-2.5 text-slate-700">{job.by}</td>
                    <td className="py-2.5 text-slate-600">{job.start}</td>
                    <td className="py-2.5 text-slate-600">{job.duration}</td>
                    <td className="py-2.5"><StatusPill status={job.status} /></td>
                    <td className="py-2.5 text-right text-[#6d19e8]">
                      <Eye onClick={() => setMessage(`Viewing restore summary for ${job.from}.`)} className="h-3.5 w-3.5 inline cursor-pointer" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* TAB 4: SCHEDULES */}
      {activeTab === 'schedules' && (
        <Card className="border-slate-200 shadow-sm">
          <SectionTitle
            title="Automated Backup Schedules"
            icon={Calendar}
            action={
              <Button size="sm" onClick={() => setMessage('Created new automated backup schedule.')} className="h-8 bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs">
                + Create Schedule
              </Button>
            }
          />
          <CardContent className="space-y-3 text-xs">
            {[
              { name: 'Daily Full Backup', cron: 'Every day at 02:00 AM IST', target: 'AWS S3 (Primary)', status: 'Active' },
              { name: 'Hourly Incremental DB Snapshot', cron: 'Every 1 hour', target: 'PostgreSQL Read Replica', status: 'Active' },
              { name: 'Weekly Compliance Archive', cron: 'Every Sunday at 04:00 AM IST', target: 'AWS S3 Glacier', status: 'Active' },
            ].map((s) => (
              <div key={s.name} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-4">
                <div>
                  <div className="font-bold text-slate-900">{s.name}</div>
                  <div className="text-slate-500 mt-0.5">{s.cron} • Destination: {s.target}</div>
                </div>
                <StatusPill status={s.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* TAB 5: RETENTION & CLEANUP */}
      {activeTab === 'retention' && (
        <Card className="border-slate-200 shadow-sm">
          <SectionTitle title="Retention & Cleanup Policy" icon={Archive} />
          <CardContent className="space-y-3 text-xs max-w-xl">
            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-slate-600">Daily Backup Retention</span>
              <span className="font-bold text-slate-900">90 Days</span>
            </div>
            <div className="flex justify-between items-center border-b pb-2">
              <span className="text-slate-600">Monthly Archive Retention</span>
              <span className="font-bold text-slate-900">365 Days</span>
            </div>
            <Button onClick={() => setMessage('Cleaned up 14 expired backup snapshots (reclaimed 42 GB).')} className="bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs">
              Run Cleanup Now
            </Button>
          </CardContent>
        </Card>
      )}

      {/* TAB 6: CONFIGURATION */}
      {activeTab === 'config' && (
        <Card className="border-slate-200 shadow-sm">
          <SectionTitle title="Storage & Encryption Configuration" icon={Settings} />
          <CardContent className="space-y-3 text-xs max-w-xl">
            {[
              'AES-256 Server-Side Encryption',
              'GZIP Archive Compression',
              'Cross-Region Replication (ap-south-1 → ap-southeast-1)',
              'Send email alerts on backup failure',
            ].map((item) => (
              <label key={item} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 cursor-pointer">
                <span className="font-medium text-slate-800">{item}</span>
                <input type="checkbox" defaultChecked className="accent-[#6d19e8] h-4 w-4" />
              </label>
            ))}
            <Button onClick={() => setMessage('Backup configuration updated.')} className="bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs">
              Save Configuration
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
