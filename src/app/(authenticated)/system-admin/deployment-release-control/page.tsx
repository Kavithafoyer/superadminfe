'use client';

import React, { useState } from 'react';
import {
  Rocket, Package, GitBranch, Layers, RotateCcw, Settings,
  CheckCircle2, AlertCircle, Clock, Eye, MoreVertical, FileText,
  Zap, Plus, Code2, ShieldCheck, Box, ChevronRight, X, Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  PageHeader, TenantSelector, TabBar, SectionTitle, FeedbackBanner, StatusPill,
} from '@/components/system-admin/SystemAdminPrimitives';

type TabId = 'dashboard' | 'releases' | 'pipelines' | 'environments' | 'rollback' | 'settings';

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Deployment Dashboard', icon: Rocket },
  { id: 'releases', label: 'Release Management', icon: Package },
  { id: 'pipelines', label: 'Deployment Pipelines', icon: GitBranch },
  { id: 'environments', label: 'Environments', icon: Layers },
  { id: 'rollback', label: 'Rollback & Recovery', icon: RotateCcw },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const ENVIRONMENTS = [
  { name: 'Production', version: 'v2.5.8', uptime: '99.9%', status: 'Healthy', dot: 'bg-emerald-500', lastDeploy: '03 Dec 2026, 10:15 AM' },
  { name: 'Staging', version: 'v2.5.7', uptime: '99.8%', status: 'Healthy', dot: 'bg-emerald-500', lastDeploy: '02 Dec 2026, 05:20 PM' },
  { name: 'UAT', version: 'v2.5.6', uptime: '98.4%', status: 'Warning', dot: 'bg-amber-500', lastDeploy: '01 Dec 2026, 04:10 PM' },
  { name: 'Development', version: 'v2.5.5', uptime: '99.9%', status: 'Healthy', dot: 'bg-emerald-500', lastDeploy: '30 Nov 2026, 06:30 PM' },
];

const INITIAL_DEPLOYMENTS = [
  { date: '03 Dec 2026, 10:15 AM', version: 'v2.5.8', env: 'Production', status: 'Success', by: 'Ramesh Kumar', notes: 'Enhanced AI lead scoring, Improved dashboard UI', features: ['AI Lead Scoring', 'Performance Analytics', 'Bug Fixes'] },
  { date: '02 Dec 2026, 05:20 PM', version: 'v2.5.7', env: 'Staging', status: 'Success', by: 'Anita Sharma', notes: 'New analytics widgets & caching optimization', features: ['Analytics Widgets', 'Redis Cache Tuning'] },
  { date: '01 Dec 2026, 04:10 PM', version: 'v2.5.6', env: 'UAT', status: 'Failed', by: 'Suresh Babu', notes: 'Schema migration timeout on UAT DB', features: ['Billing Migration', 'Invoice Tax Rules'] },
  { date: '30 Nov 2026, 06:30 PM', version: 'v2.5.5', env: 'Development', status: 'Success', by: 'Priya Nair', notes: 'UI enhancements and role permissions patch', features: ['Role Permissions', 'UI Polish'] },
];

const RELEASE_HISTORY = [
  { version: 'v2.8.1', date: '03 Dec 2026', features: 'Bug fixes & Performance', status: 'Live' },
  { version: 'v2.8.0', date: '28 Nov 2026', features: 'New Analytics Dashboard', status: 'Live' },
  { version: 'v2.7.9', date: '25 Nov 2026', features: 'Security Updates', status: 'Live' },
  { version: 'v2.7.8', date: '20 Nov 2026', features: 'UI Enhancements', status: 'Live' },
];

export default function DeploymentReleaseControlPage() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [deployments, setDeployments] = useState(INITIAL_DEPLOYMENTS);
  const [selectedRelease, setSelectedRelease] = useState(INITIAL_DEPLOYMENTS[0]);
  const [strategy, setStrategy] = useState('Rolling Deployment');
  const [deployEnv, setDeployEnv] = useState('Production');
  const [deployVer, setDeployVer] = useState('v2.9.0');
  const [deployNotes, setDeployNotes] = useState('Enhancements to Pegatto Education and Performance Improvements');
  const [message, setMessage] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const handleDeployNow = (e: React.FormEvent) => {
    e.preventDefault();
    const newRow = {
      date: '08 Dec 2026, 03:45 PM',
      version: deployVer,
      env: deployEnv,
      status: 'Success',
      by: 'N R Patnaik',
      notes: deployNotes,
      features: ['Release Automation', 'Performance Updates'],
    };
    setDeployments([newRow, ...deployments]);
    setSelectedRelease(newRow);
    setMessage(`Deployment ${deployVer} to ${deployEnv} triggered successfully (${strategy}).`);
    setShowCreateModal(false);
  };

  return (
    <div className="min-h-screen space-y-5 bg-slate-50/70 p-4 sm:p-5 lg:p-6">
      <PageHeader
        breadcrumbs={['System Administration', 'Deployment & Release Control']}
        title="Deployment & Release Control"
        subtitle="Manage application deployments, releases and rollbacks across all tenants and environments."
        icon={Rocket}
        actions={
          <>
            <TenantSelector />
            {activeTab === 'releases' && (
              <>
                <Button variant="outline" size="sm" onClick={() => setMessage('Opened deployment logs stream.')} className="h-10 gap-1.5 border-purple-200 bg-white text-[#6d19e8]">
                  <FileText className="h-4 w-4" /> View Logs
                </Button>
                <Button size="sm" onClick={() => setShowCreateModal(true)} className="h-10 gap-1.5 bg-[#6d19e8] text-white hover:bg-[#5814bd]">
                  <Plus className="h-4 w-4" /> Create Release
                </Button>
              </>
            )}
          </>
        }
      />

      <TabBar tabs={TABS} activeTab={activeTab} onChange={(t) => { setActiveTab(t); setMessage(''); }} />

      <FeedbackBanner message={message} onClose={() => setMessage('')} />

      {/* TAB 1: DEPLOYMENT DASHBOARD (Screenshot 1) */}
      {activeTab === 'dashboard' && (
        <div className="space-y-4">
          {/* 5 Pastel KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <Card className="border-purple-100 bg-gradient-to-br from-purple-50/80 to-white shadow-sm">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
                    <Rocket className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">24</div>
                    <div className="text-xs text-slate-600">Total Deployments</div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-emerald-600">↑ 12%</span>
              </CardContent>
            </Card>

            <Card className="border-emerald-100 bg-gradient-to-br from-emerald-50/80 to-white shadow-sm">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">22</div>
                    <div className="text-xs text-slate-600">Successful</div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-emerald-600">↑ 10%</span>
              </CardContent>
            </Card>

            <Card className="border-rose-100 bg-gradient-to-br from-rose-50/80 to-white shadow-sm">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                    <AlertCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">1</div>
                    <div className="text-xs text-slate-600">Failed</div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-rose-600">↓ 1%</span>
              </CardContent>
            </Card>

            <Card className="border-sky-100 bg-gradient-to-br from-sky-50/80 to-white shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-11 w-11 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900">1</div>
                  <div className="text-xs text-slate-600">In Progress</div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-purple-100 bg-gradient-to-br from-purple-50/80 to-white shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-11 w-11 rounded-full bg-purple-100 text-[#6d19e8] flex items-center justify-center shrink-0">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900">7</div>
                  <div className="text-xs text-slate-600">Releases (Last 30 Days)</div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Middle Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Card className="lg:col-span-4 border-slate-200 shadow-sm">
              <SectionTitle title="Environments Status" icon={Layers} />
              <CardContent className="space-y-3">
                {ENVIRONMENTS.map((env) => (
                  <button
                    key={env.name}
                    onClick={() => setActiveTab('environments')}
                    className="w-full flex items-center justify-between text-xs py-2 border-b last:border-0 border-slate-100 hover:bg-slate-50 rounded px-1 cursor-pointer"
                  >
                    <span className="font-semibold text-slate-800 w-24 text-left">{env.name}</span>
                    <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                      <span className={`h-2.5 w-2.5 rounded-full ${env.dot}`} />
                      {env.status}
                    </span>
                    <span className="text-slate-500 flex items-center gap-1">
                      Last Deploy: {env.lastDeploy} <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                ))}
              </CardContent>
            </Card>

            <Card className="lg:col-span-5 border-slate-200 shadow-sm">
              <SectionTitle title="Release Pipeline" icon={GitBranch} />
              <CardContent className="pt-4">
                <div className="flex items-center justify-between gap-2">
                  {[
                    { label: 'Build', sub: '(Completed)', icon: Code2, done: true },
                    { label: 'Test', sub: '(Completed)', icon: ShieldCheck, done: true },
                    { label: 'Deploy to Staging', sub: '(Completed)', icon: Box, done: true },
                    { label: 'Deploy to Production', sub: '(In Progress)', icon: Rocket, done: false },
                  ].map((step, i) => {
                    const Icon = step.icon;
                    return (
                      <React.Fragment key={step.label}>
                        <div className="flex flex-col items-center text-center relative">
                          <div
                            className={`h-14 w-14 rounded-full flex items-center justify-center border-2 shadow-xs relative ${
                              step.done
                                ? 'bg-purple-50 border-purple-200 text-[#6d19e8]'
                                : 'bg-[#6d19e8] border-[#6d19e8] text-white'
                            }`}
                          >
                            <Icon className="h-5 w-5" />
                            {step.done && (
                              <span className="absolute -bottom-0.5 -right-0.5 h-5 w-5 rounded-full bg-emerald-500 text-white flex items-center justify-center border-2 border-white">
                                <Check className="h-3 w-3" />
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-semibold text-slate-800 mt-2.5 leading-tight">{step.label}</span>
                          <span className={`text-[11px] mt-0.5 ${step.done ? 'text-emerald-600' : 'text-[#6d19e8] font-semibold'}`}>
                            {step.sub}
                          </span>
                        </div>
                        {i < 3 && <div className="h-0.5 flex-1 bg-emerald-400 -mt-9" />}
                      </React.Fragment>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-3 border-slate-200 shadow-sm">
              <SectionTitle title="Quick Actions" icon={Zap} />
              <CardContent className="space-y-2.5">
                <Button onClick={() => { setActiveTab('releases'); setShowCreateModal(true); }} className="w-full bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs h-10 justify-center gap-2">
                  <Rocket className="h-4 w-4" /> Deploy New Release
                </Button>
                <Button variant="outline" onClick={() => { setActiveTab('releases'); setShowCreateModal(true); }} className="w-full text-xs h-10 justify-center gap-2 border-purple-200 text-[#6d19e8] hover:bg-purple-50">
                  <Plus className="h-4 w-4" /> Create Release
                </Button>
                <Button variant="outline" onClick={() => setActiveTab('rollback')} className="w-full text-xs h-10 justify-center gap-2 border-purple-200 text-[#6d19e8] hover:bg-purple-50">
                  <RotateCcw className="h-4 w-4" /> Rollback Release
                </Button>
                <Button variant="outline" onClick={() => setMessage('Viewing live deployment logs for v2.5.8.')} className="w-full text-xs h-10 justify-center gap-2 border-purple-200 text-[#6d19e8] hover:bg-purple-50">
                  <FileText className="h-4 w-4" /> View Logs
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Bottom Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Card className="lg:col-span-8 border-slate-200 shadow-sm">
              <SectionTitle
                title="Recent Deployments"
                icon={Clock}
                action={
                  <button onClick={() => setActiveTab('releases')} className="text-xs font-semibold text-[#6d19e8] hover:underline cursor-pointer">
                    View All →
                  </button>
                }
              />
              <CardContent className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-left">
                      <th className="py-2 font-semibold">Date &amp; Time</th>
                      <th className="py-2 font-semibold">Release Version</th>
                      <th className="py-2 font-semibold">Environment</th>
                      <th className="py-2 font-semibold">Status</th>
                      <th className="py-2 font-semibold">Deployed By</th>
                      <th className="py-2 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deployments.map((row) => (
                      <tr
                        key={`${row.version}-${row.date}`}
                        onClick={() => setSelectedRelease(row)}
                        className={`border-b last:border-0 border-slate-100 cursor-pointer ${
                          selectedRelease.version === row.version ? 'bg-purple-50/50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 text-slate-700">{row.date}</td>
                        <td className="py-2.5 font-semibold text-slate-900">{row.version}</td>
                        <td className="py-2.5 text-slate-700">{row.env}</td>
                        <td className="py-2.5"><StatusPill status={row.status} /></td>
                        <td className="py-2.5 text-slate-700">{row.by}</td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-2 text-[#6d19e8]">
                            <Eye className="h-3.5 w-3.5" />
                            <MoreVertical className="h-3.5 w-3.5" />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            <Card className="lg:col-span-4 border-slate-200 shadow-sm">
              <SectionTitle
                title="Release Details"
                icon={Package}
                action={
                  <Button variant="outline" size="sm" onClick={() => setMessage(`Viewing release notes for ${selectedRelease.version}.`)} className="h-7 text-xs border-purple-200 text-[#6d19e8]">
                    <FileText className="h-3 w-3 mr-1" /> View Release Notes
                  </Button>
                }
              />
              <CardContent className="text-xs space-y-2.5 pt-1">
                <div className="flex gap-2">
                  <span className="text-slate-500 w-28 shrink-0">Release Version</span>
                  <span className="font-semibold text-slate-900">: {selectedRelease.version}</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-slate-500 w-28 shrink-0">Release Notes</span>
                  <span className="text-slate-700">: {selectedRelease.notes}</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-slate-500 w-28 shrink-0">Features</span>
                  <ul className="text-slate-700 list-disc list-inside space-y-0.5">
                    {selectedRelease.features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
                <div className="flex gap-2">
                  <span className="text-slate-500 w-28 shrink-0">Released On</span>
                  <span className="text-slate-700">: {selectedRelease.date}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: RELEASE MANAGEMENT (Screenshot 5) */}
      {activeTab === 'releases' && (
        <div className={showCreateModal ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start' : 'space-y-4'}>
          <div className={showCreateModal ? 'lg:col-span-7 space-y-4' : 'space-y-4'}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <Card className="border-sky-100 bg-gradient-to-br from-sky-50/70 to-white shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-sky-100 text-[#6d19e8] flex items-center justify-center">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500">Current Version</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xl font-bold text-slate-900">v2.8.1</span>
                    <StatusPill status="Live" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-emerald-100 bg-gradient-to-br from-emerald-50/70 to-white shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <Rocket className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500">Last Deployment</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">03 Dec 2026, 03:15 PM</div>
                  <div className="text-[11px] text-slate-500">(2 days ago)</div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-purple-100 bg-gradient-to-br from-purple-50/70 to-white shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-purple-100 text-[#6d19e8] flex items-center justify-center">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500">Next Release</div>
                  <div className="text-xl font-bold text-slate-900">v2.9.0</div>
                  <div className="text-[11px] text-slate-500">15 Dec 2026</div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-amber-100 bg-gradient-to-br from-amber-50/70 to-white shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                  <Box className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500">Total Releases</div>
                  <div className="text-2xl font-bold text-slate-900 mt-0.5">24</div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-emerald-100 bg-gradient-to-br from-emerald-50/70 to-white shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500">Deployment Success Rate</div>
                  <div className="text-2xl font-bold text-slate-900 mt-0.5">98.5%</div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-slate-200 shadow-sm">
            <SectionTitle title="Deployment Pipeline" icon={GitBranch} />
            <CardContent className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-1 items-center justify-between gap-2 min-w-[340px]">
                {[
                  ['Code Commit', '(Git)'],
                  ['Build', '(CI)'],
                  ['Test', '(Automated)'],
                  ['Deploy', '(Staging)'],
                  ['Deploy', '(Production)'],
                ].map(([st, sub], idx) => (
                  <React.Fragment key={`${st}-${sub}`}>
                    <div className="flex flex-col items-center text-center">
                      <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ${idx < 4 ? 'bg-emerald-500 text-white' : 'bg-[#6d19e8] text-white'}`}>
                        {idx < 4 ? '✓' : '5'}
                      </div>
                      <span className="text-xs font-semibold text-slate-800 mt-1.5">{st}</span>
                      <span className="text-[11px] text-slate-500">{sub}</span>
                    </div>
                    {idx < 4 && <div className="h-0.5 flex-1 bg-emerald-400 -mt-7" />}
                  </React.Fragment>
                ))}
              </div>
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs space-y-0.5">
                <div className="font-bold text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> Deployment Successful
                </div>
                <div className="text-slate-600">03 Dec 2026, 03:15 PM</div>
                <div className="text-slate-600">by N R Patnaik</div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Card className="lg:col-span-5 border-slate-200 shadow-sm">
              <SectionTitle title="Environments Status" icon={Layers} />
              <CardContent className="grid grid-cols-3 gap-3 text-xs">
                {[
                  { name: 'Development', ver: 'v2.8.1', up: '99.9%', bg: 'bg-sky-50/70' },
                  { name: 'Staging', ver: 'v2.8.1', up: '99.8%', bg: 'bg-amber-50/70' },
                  { name: 'Production', ver: 'v2.8.1', up: '99.9%', bg: 'bg-emerald-50/70' },
                ].map((e) => (
                  <div key={e.name} className={`rounded-xl border border-slate-200 p-3 space-y-1.5 ${e.bg}`}>
                    <div className="font-bold text-slate-900">{e.name}</div>
                    <div className="text-emerald-600 font-semibold flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" /> Healthy
                    </div>
                    <div className="font-bold text-slate-900 text-sm">{e.ver}</div>
                    <div className="text-slate-500">Uptime: {e.up}</div>
                    <Button variant="outline" size="sm" onClick={() => setActiveTab('environments')} className="w-full h-7 text-[11px] bg-white mt-1">
                      View Details &gt;
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="lg:col-span-4 border-slate-200 shadow-sm">
              <SectionTitle title="Create Deployment" icon={Package} />
              <CardContent>
                <form onSubmit={handleDeployNow} className="space-y-2.5 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="font-medium text-slate-700">Environment *</label>
                      <select value={deployEnv} onChange={(e) => setDeployEnv(e.target.value)} className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs">
                        <option>Production</option>
                        <option>Staging</option>
                        <option>UAT</option>
                        <option>Development</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-medium text-slate-700">Version *</label>
                      <select value={deployVer} onChange={(e) => setDeployVer(e.target.value)} className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs">
                        <option>v2.9.0</option>
                        <option>v2.8.2</option>
                        <option>v2.8.1</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="font-medium text-slate-700">Release Notes</label>
                    <textarea
                      value={deployNotes}
                      onChange={(e) => setDeployNotes(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-200 p-2 text-xs h-16"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setDeployNotes('')} className="h-8 text-xs">Cancel</Button>
                    <Button type="submit" size="sm" className="h-8 bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs">
                      <Rocket className="h-3.5 w-3.5 mr-1" /> Deploy Now
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-3 border-slate-200 shadow-sm">
              <SectionTitle title="Release Strategy" icon={ShieldCheck} />
              <CardContent className="space-y-2.5 text-xs">
                {[
                  ['Rolling Deployment', '(Update gradually)'],
                  ['Blue-Green Deployment', '(Zero Downtime)'],
                  ['Canary Deployment', '(Gradual Rollout)'],
                ].map(([title, sub]) => (
                  <label key={title} className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="strategy"
                      checked={strategy === title}
                      onChange={() => setStrategy(title)}
                      className="mt-0.5 accent-[#6d19e8]"
                    />
                    <div>
                      <div className="font-semibold text-slate-800">{title}</div>
                      <div className="text-[11px] text-slate-500">{sub}</div>
                    </div>
                  </label>
                ))}
                <Button variant="outline" size="sm" onClick={() => setMessage(`Strategy updated to ${strategy}.`)} className="w-full h-8 text-xs border-purple-200 text-[#6d19e8]">
                  <Settings className="h-3.5 w-3.5 mr-1" /> Configure Strategy
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Card className="lg:col-span-7 border-slate-200 shadow-sm">
              <SectionTitle title="Recent Deployments" icon={Clock} />
              <CardContent className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-left">
                      <th className="py-2 font-semibold">Date &amp; Time</th>
                      <th className="py-2 font-semibold">Version</th>
                      <th className="py-2 font-semibold">Environment</th>
                      <th className="py-2 font-semibold">Status</th>
                      <th className="py-2 font-semibold">Deployed By</th>
                      <th className="py-2 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['03 Dec 2026, 03:15 PM', 'v2.8.1', 'Production', 'N R Patnaik'],
                      ['28 Nov 2026, 11:20 AM', 'v2.8.0', 'Staging', 'Renu Bala'],
                      ['25 Nov 2026, 09:30 AM', 'v2.7.9', 'Production', 'N R Patnaik'],
                      ['20 Nov 2026, 06:45 PM', 'v2.7.8', 'Development', 'Team Lead'],
                    ].map(([dt, v, env, by]) => (
                      <tr key={v} className="border-b last:border-0 border-slate-100">
                        <td className="py-2 text-slate-600">{dt}</td>
                        <td className="py-2 font-semibold text-slate-900">{v}</td>
                        <td className="py-2 text-slate-700">{env}</td>
                        <td className="py-2"><StatusPill status="Success" /></td>
                        <td className="py-2 text-slate-700">{by}</td>
                        <td className="py-2 text-right">
                          <button onClick={() => setMessage(`Inspecting deployment ${v} (${env}).`)} className="text-[#6d19e8] font-medium inline-flex items-center gap-1 cursor-pointer">
                            <Eye className="h-3.5 w-3.5" /> View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            <Card className="lg:col-span-5 border-slate-200 shadow-sm">
              <SectionTitle title="Release History" icon={RotateCcw} />
              <CardContent className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-left">
                      <th className="py-2 font-semibold">Version</th>
                      <th className="py-2 font-semibold">Release Date</th>
                      <th className="py-2 font-semibold">Features</th>
                      <th className="py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {RELEASE_HISTORY.map((rel) => (
                      <tr key={rel.version} className="border-b last:border-0 border-slate-100">
                        <td className="py-2 font-semibold text-slate-900">{rel.version}</td>
                        <td className="py-2 text-slate-600">{rel.date}</td>
                        <td className="py-2 text-slate-700">{rel.features}</td>
                        <td className="py-2"><StatusPill status={rel.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>
          </div>

          {showCreateModal && (
            <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-xl shadow-xs overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-purple-100 bg-[#f3eafa] p-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Create Release</h2>
                  <p className="text-xs text-slate-500">Fill in details to register and deploy a new release</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#008019] text-white">
                    Ready
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    aria-label="Close side panel"
                    className="rounded-lg p-1 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <form onSubmit={handleDeployNow} className="p-4 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-medium text-slate-700">Release Version *</label>
                    <Input value={deployVer} onChange={(e) => setDeployVer(e.target.value)} className="mt-1 h-9 text-xs" placeholder="e.g. v2.9.0" />
                  </div>
                  <div>
                    <label className="font-medium text-slate-700">Target Environment *</label>
                    <select value={deployEnv} onChange={(e) => setDeployEnv(e.target.value)} className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs">
                      <option>Production</option>
                      <option>Staging</option>
                      <option>UAT</option>
                      <option>Development</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-medium text-slate-700">Release Strategy *</label>
                  <select value={strategy} onChange={(e) => setStrategy(e.target.value)} className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs">
                    <option>Rolling Deployment</option>
                    <option>Blue-Green Deployment</option>
                    <option>Canary Deployment</option>
                  </select>
                </div>

                <div>
                  <label className="font-medium text-slate-700">Release Notes</label>
                  <textarea
                    value={deployNotes}
                    onChange={(e) => setDeployNotes(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 p-2.5 text-xs h-24"
                    placeholder="Describe release changes, fixes, and enhancements..."
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)} className="text-xs border-purple-200 text-[#6d19e8]">
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs">
                    <Rocket className="h-3.5 w-3.5 mr-1.5" /> Deploy Release
                  </Button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PIPELINES */}
      {activeTab === 'pipelines' && (
        <Card className="border-slate-200 shadow-sm">
          <SectionTitle title="CI/CD Deployment Pipelines" icon={GitBranch} />
          <CardContent className="space-y-3 text-xs">
            {[
              { name: 'Production Core API Pipeline', branch: 'main', lastRun: '03 Dec 2026, 03:15 PM', duration: '4m 18s', status: 'Success' },
              { name: 'Staging Web & Portal Pipeline', branch: 'release/v2.9', lastRun: '02 Dec 2026, 05:20 PM', duration: '3m 42s', status: 'Success' },
              { name: 'UAT Database Migration Pipeline', branch: 'uat', lastRun: '01 Dec 2026, 04:10 PM', duration: '6m 05s', status: 'Failed' },
            ].map((p) => (
              <div key={p.name} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-4">
                <div>
                  <div className="font-bold text-slate-900 text-sm">{p.name}</div>
                  <div className="text-slate-500 mt-0.5">Branch: <span className="font-mono text-slate-700">{p.branch}</span> • Last run: {p.lastRun} • Duration: {p.duration}</div>
                </div>
                <div className="flex items-center gap-3">
                  <StatusPill status={p.status} />
                  <Button size="sm" variant="outline" onClick={() => setMessage(`Triggered pipeline: ${p.name}`)} className="h-8 text-xs border-purple-200 text-[#6d19e8]">
                    Re-run Pipeline
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* TAB 4: ENVIRONMENTS */}
      {activeTab === 'environments' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ENVIRONMENTS.map((e) => (
            <Card key={e.name} className="border-slate-200 shadow-sm">
              <CardContent className="p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-base font-bold text-slate-900">{e.name}</span>
                  <StatusPill status={e.status} />
                </div>
                <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3">
                  <div><span className="text-slate-500 block">Version</span><span className="font-bold text-slate-900">{e.version}</span></div>
                  <div><span className="text-slate-500 block">Uptime</span><span className="font-bold text-slate-900">{e.uptime}</span></div>
                  <div><span className="text-slate-500 block">Last Deploy</span><span className="font-semibold text-slate-900">{e.lastDeploy}</span></div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="outline" onClick={() => setMessage(`Health check passed for ${e.name}.`)} className="h-8 text-xs">Run Health Check</Button>
                  <Button size="sm" onClick={() => { setDeployEnv(e.name); setActiveTab('releases'); setShowCreateModal(true); }} className="h-8 text-xs bg-[#6d19e8] hover:bg-[#5814bd] text-white">Deploy to {e.name}</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* TAB 5: ROLLBACK & RECOVERY */}
      {activeTab === 'rollback' && (
        <Card className="border-slate-200 shadow-sm">
          <SectionTitle title="Rollback & Recovery Points" icon={RotateCcw} />
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-left">
                  <th className="py-2 font-semibold">Release Version</th>
                  <th className="py-2 font-semibold">Environment</th>
                  <th className="py-2 font-semibold">Snapshot Date</th>
                  <th className="py-2 font-semibold">Status</th>
                  <th className="py-2 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {deployments.map((d) => (
                  <tr key={`${d.version}-${d.env}`} className="border-b last:border-0 border-slate-100">
                    <td className="py-2.5 font-semibold text-slate-900">{d.version}</td>
                    <td className="py-2.5 text-slate-700">{d.env}</td>
                    <td className="py-2.5 text-slate-600">{d.date}</td>
                    <td className="py-2.5"><StatusPill status={d.status} /></td>
                    <td className="py-2.5 text-right">
                      <Button size="sm" variant="outline" onClick={() => setMessage(`Rollback initiated to ${d.version} on ${d.env}.`)} className="h-7 text-xs border-purple-200 text-[#6d19e8]">
                        <RotateCcw className="h-3 w-3 mr-1" /> Rollback
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* TAB 6: SETTINGS */}
      {activeTab === 'settings' && (
        <Card className="border-slate-200 shadow-sm">
          <SectionTitle title="Deployment Policies & Approval Settings" icon={Settings} />
          <CardContent className="space-y-3 text-xs max-w-2xl">
            {[
              'Require Super Admin approval before Production deployment',
              'Run automated smoke tests after every Staging & Production release',
              'Enable automatic rollback on health-check failure',
              'Notify engineering & ops channels on deployment status change',
            ].map((rule) => (
              <label key={rule} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 cursor-pointer">
                <span className="font-medium text-slate-800">{rule}</span>
                <input type="checkbox" defaultChecked className="accent-[#6d19e8] h-4 w-4" />
              </label>
            ))}
            <Button onClick={() => setMessage('Deployment control settings saved.')} className="bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs">
              Save Configuration
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
