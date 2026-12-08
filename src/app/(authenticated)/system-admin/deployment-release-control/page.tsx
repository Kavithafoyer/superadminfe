
'use client';

import React, { useMemo, useState } from 'react';
import {
  Rocket, CheckCircle2, AlertCircle, Clock, Package, Eye,
  RotateCcw, FileText, Plus, Code2, ShieldCheck, Server,
  Search, RefreshCw, X, GitBranch, Settings, Activity,
  Download, ChevronRight, Layers, Zap, History, CircleDot,
  Building2, MoreVertical, CalendarDays, Terminal
} from 'lucide-react';

import {
  Card, CardContent, CardHeader, CardTitle
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const tabs = [
  'Deployment Dashboard',
  'Release Management',
  'Deployment Pipelines',
  'Environments',
  'Rollback & Recovery',
  'Settings',
];

const purple = 'bg-[#4b12ed] hover:bg-[#3d0fc5]';

const initialDeployments = [
  { id: 'DEP-1024', date: '03 Dec 2026, 03:15 PM', version: 'v2.8.1', env: 'Production', status: 'Success', by: 'N R Patnaik', duration: '4m 32s' },
  { id: 'DEP-1023', date: '28 Nov 2026, 11:20 AM', version: 'v2.8.0', env: 'Staging', status: 'Success', by: 'Renu Bala', duration: '3m 18s' },
  { id: 'DEP-1022', date: '25 Nov 2026, 09:30 AM', version: 'v2.7.9', env: 'Production', status: 'Success', by: 'N R Patnaik', duration: '3m 45s' },
  { id: 'DEP-1021', date: '20 Nov 2026, 06:45 PM', version: 'v2.7.8', env: 'Development', status: 'Success', by: 'Team Lead', duration: '2m 55s' },
];

const initialReleases = [
  { version: 'v2.8.1', name: 'Performance Release', date: '03 Dec 2026', features: 'Bug fixes & Performance', status: 'Live', notes: 'Performance improvements and bug fixes.' },
  { version: 'v2.8.0', name: 'Analytics Release', date: '28 Nov 2026', features: 'New Analytics Dashboard', status: 'Live', notes: 'Introduced the new analytics dashboard.' },
  { version: 'v2.7.9', name: 'Security Release', date: '25 Nov 2026', features: 'Security Updates', status: 'Live', notes: 'Security improvements and patches.' },
  { version: 'v2.7.8', name: 'UI Release', date: '20 Nov 2026', features: 'UI Enhancements', status: 'Live', notes: 'Interface improvements.' },
  { version: 'v2.9.0', name: 'Upcoming Release', date: '15 Dec 2026', features: 'Education and Performance Improvements', status: 'Planned', notes: 'Enhancements to Pegatto Education and Performance Improvements.' },
];

const initialEnvironments = [
  { name: 'Development', status: 'Healthy', version: 'v2.8.1', uptime: '99.9%', color: 'blue' },
  { name: 'Staging', status: 'Healthy', version: 'v2.8.1', uptime: '99.8%', color: 'amber' },
  { name: 'Production', status: 'Healthy', version: 'v2.8.1', uptime: '99.9%', color: 'green' },
];

const initialPipelines = [
  { name: 'Production Deployment Pipeline', branch: 'main', environment: 'Production', status: 'Active', lastRun: '03 Dec 2026, 03:15 PM' },
  { name: 'Staging Validation Pipeline', branch: 'develop', environment: 'Staging', status: 'Active', lastRun: '02 Dec 2026, 05:20 PM' },
  { name: 'Development Build Pipeline', branch: 'development', environment: 'Development', status: 'Active', lastRun: '01 Dec 2026, 10:30 AM' },
];

const initialRollbacks = [
  { id: 'RB-201', version: 'v2.7.9', environment: 'Production', date: '25 Nov 2026', reason: 'Previous stable release', status: 'Completed', by: 'N R Patnaik' },
];

const inputStyle = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100';
const labelStyle = 'mb-1.5 block text-xs font-semibold text-slate-600';

function Status({ value }: { value: string }) {
  const colors: Record<string, string> = {
    Success: 'bg-emerald-100 text-emerald-700',
    Healthy: 'bg-emerald-100 text-emerald-700',
    Live: 'bg-emerald-100 text-emerald-700',
    Completed: 'bg-emerald-100 text-emerald-700',
    Failed: 'bg-rose-100 text-rose-700',
    Warning: 'bg-amber-100 text-amber-700',
    Planned: 'bg-blue-100 text-blue-700',
    Active: 'bg-emerald-100 text-emerald-700',
    Paused: 'bg-amber-100 text-amber-700',
    Draft: 'bg-slate-100 text-slate-700',
    Running: 'bg-blue-100 text-blue-700',
  };

  return (
    <Badge className={`border-0 ${colors[value] || 'bg-slate-100 text-slate-600'}`}>
      {value}
    </Badge>
  );
}

function Modal({ title, onClose, children }: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h3 className="font-bold text-slate-900">{title}</h3>
          <button onClick={onClose} className="rounded-md p-1 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

function SectionHeading({ title, subtitle, action }: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export default function DeploymentReleaseControlPage() {
  const [activeTab, setActiveTab] = useState('Deployment Dashboard');
  const [dashboardView, setDashboardView] = useState<'overview' | 'control'>('overview');

  const [deployments, setDeployments] = useState(initialDeployments);
  const [releases, setReleases] = useState(initialReleases);
  const [environments, setEnvironments] = useState(initialEnvironments);
  const [pipelines, setPipelines] = useState(initialPipelines);
  const [rollbacks, setRollbacks] = useState(initialRollbacks);

  const [modal, setModal] = useState('');
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [notice, setNotice] = useState('');

  const [releaseForm, setReleaseForm] = useState({
    version: '', name: '', features: '', notes: '',
  });

  const [deployForm, setDeployForm] = useState({
    environment: 'Production', version: 'v2.9.0',
    notes: 'Enhancements to Pegatto Education and Performance Improvements',
  });

  const [rollbackForm, setRollbackForm] = useState({
    version: 'v2.8.0', environment: 'Production', reason: '',
  });

  const [strategy, setStrategy] = useState('Rolling Deployment');

  const [settings, setSettings] = useState({
    approval: true,
    automatedTesting: true,
    notifications: true,
    backup: true,
    automaticRollback: false,
    maintenanceMode: false,
  });

  const filteredDeployments = useMemo(() => deployments.filter(item => {
    const text = `${item.id} ${item.version} ${item.env} ${item.by}`.toLowerCase();
    return text.includes(search.toLowerCase()) &&
      (statusFilter === 'All' || item.status === statusFilter);
  }), [deployments, search, statusFilter]);

  const filteredReleases = useMemo(() => releases.filter(item => {
    const text = `${item.version} ${item.name} ${item.features}`.toLowerCase();
    return text.includes(search.toLowerCase()) &&
      (statusFilter === 'All' || item.status === statusFilter);
  }), [releases, search, statusFilter]);

  const notify = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3000);
  };

  const showDetails = (item: any) => {
    setSelectedItem(item);
    setModal('details');
  };

  const createRelease = () => {
    if (!releaseForm.version.trim() || !releaseForm.name.trim()) {
      notify('Enter the release version and release name.');
      return;
    }

    setReleases(prev => [{
      ...releaseForm,
      date: new Date().toLocaleDateString('en-GB'),
      features: releaseForm.features || 'General improvements',
      status: 'Draft',
    }, ...prev]);

    setReleaseForm({ version: '', name: '', features: '', notes: '' });
    setModal('');
    notify('Release created successfully.');
  };

  const deployRelease = () => {
    const newDeployment = {
      id: `DEP-${1025 + deployments.length - initialDeployments.length}`,
      date: new Date().toLocaleString(),
      version: deployForm.version,
      env: deployForm.environment,
      status: 'Success',
      by: 'Current User',
      duration: '3m 45s',
    };

    setDeployments(prev => [newDeployment, ...prev]);
    setEnvironments(prev => prev.map(env =>
      env.name === deployForm.environment
        ? { ...env, version: deployForm.version, status: 'Healthy' }
        : env
    ));

    setModal('');
    notify(`Deployment to ${deployForm.environment} completed.`);
  };

  const performRollback = () => {
    if (!rollbackForm.reason.trim()) {
      notify('Please provide a rollback reason.');
      return;
    }

    const record = {
      id: `RB-${201 + rollbacks.length}`,
      version: rollbackForm.version,
      environment: rollbackForm.environment,
      date: new Date().toLocaleString(),
      reason: rollbackForm.reason,
      status: 'Completed',
      by: 'Current User',
    };

    setRollbacks(prev => [record, ...prev]);
    setEnvironments(prev => prev.map(env =>
      env.name === rollbackForm.environment
        ? { ...env, version: rollbackForm.version, status: 'Healthy' }
        : env
    ));

    setModal('');
    notify('Rollback completed successfully.');
  };

  const exportCsv = () => {
    const rows = [
      ['ID', 'Date', 'Version', 'Environment', 'Status', 'Deployed By'],
      ...deployments.map(d => [d.id, d.date, d.version, d.env, d.status, d.by]),
    ];
    const csv = rows.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'deployment-history.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  // FIRST SCREENSHOT: Deployment Dashboard
  const renderOverview = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: 'Total Deployments', value: '24', sub: '↑ 12%', icon: Rocket, color: 'text-purple-700', bg: 'bg-purple-50' },
          { label: 'Successful', value: '22', sub: '↑ 10%', icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Failed', value: '1', sub: '↓ 1%', icon: AlertCircle, color: 'text-rose-600', bg: 'bg-rose-50' },
          { label: 'In Progress', value: '1', sub: '', icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Releases (Last 30 Days)', value: '7', sub: '', icon: Package, color: 'text-purple-700', bg: 'bg-violet-50' },
        ].map(kpi => (
          <Card key={kpi.label} className="border-slate-200 shadow-none">
            <CardContent className={`flex items-center gap-3 rounded-lg p-4 ${kpi.bg}`}>
              <kpi.icon className={`h-8 w-8 ${kpi.color}`} />
              <div>
                <p className="text-2xl font-bold text-slate-900">{kpi.value}</p>
                <p className="text-xs font-medium text-slate-700">{kpi.label}</p>
                {kpi.sub && <p className="mt-1 text-[11px] font-semibold text-emerald-600">{kpi.sub}</p>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-4">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm"><Layers className="h-5 w-5 text-purple-600" /> Environments Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {[
              { name: 'Production', status: 'Healthy', date: '03 Dec 2026, 10:15 AM' },
              { name: 'Staging', status: 'Healthy', date: '02 Dec 2026, 05:20 PM' },
              { name: 'UAT', status: 'Warning', date: '01 Dec 2026, 04:10 PM' },
              { name: 'Development', status: 'Healthy', date: '30 Nov 2026, 06:30 PM' },
            ].map(env => (
              <div key={env.name} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-3 last:border-0">
                <span className="w-24 text-xs font-semibold text-slate-800">{env.name}</span>
                <Status value={env.status} />
                <span className="text-[10px] text-slate-500">Last Deploy: {env.date}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm"><GitBranch className="h-5 w-5 text-purple-600" /> Release Pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between gap-1 py-7">
              {[
                { name: 'Build', icon: Code2 },
                { name: 'Test', icon: ShieldCheck },
                { name: 'Deploy to Staging', icon: Package },
                { name: 'Deploy to Production', icon: Rocket },
              ].map((step, i) => (
                <React.Fragment key={step.name}>
                  <div className="flex min-w-0 flex-1 flex-col items-center text-center">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-full ${i === 3 ? 'bg-purple-600 text-white' : 'border border-emerald-200 bg-emerald-50 text-emerald-600'}`}>
                      <step.icon className="h-5 w-5" />
                    </div>
                    <p className="mt-2 text-[11px] font-semibold text-slate-800">{step.name}</p>
                    <p className={`text-[10px] ${i === 3 ? 'text-blue-600' : 'text-emerald-600'}`}>
                      {i === 3 ? '(In Progress)' : '(Completed)'}
                    </p>
                  </div>
                  {i < 3 && <ChevronRight className="h-5 w-5 shrink-0 text-emerald-600" />}
                </React.Fragment>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm"><Zap className="h-5 w-5 text-purple-600" /> Quick Actions</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <Button className={`w-full gap-2 ${purple}`} size="sm" onClick={() => setModal('deploy')}><Rocket className="h-4 w-4" /> Deploy New Release</Button>
            <Button variant="outline" className="w-full gap-2 border-purple-200 text-purple-700" size="sm" onClick={() => setModal('create')}><Plus className="h-4 w-4" /> Create Release</Button>
            <Button variant="outline" className="w-full gap-2 border-purple-200 text-purple-700" size="sm" onClick={() => setModal('rollback')}><RotateCcw className="h-4 w-4" /> Rollback Release</Button>
            <Button variant="outline" className="w-full gap-2 border-purple-200 text-purple-700" size="sm" onClick={() => notify('Sample deployment logs opened.')}><FileText className="h-4 w-4" /> View Logs</Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm"><Clock className="h-5 w-5 text-purple-600" /> Recent Deployments</CardTitle>
            <button onClick={() => setActiveTab('Deployment Pipelines')} className="text-xs font-semibold text-purple-700">View All →</button>
          </CardHeader>
          <CardContent><DeploymentTable data={deployments.slice(0, 4)} onView={showDetails} /></CardContent>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm"><Package className="h-5 w-5 text-purple-600" /> Release Details</CardTitle>
            <Button variant="outline" size="sm" onClick={() => showDetails(releases[0])}>View Notes</Button>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <Detail label="Release Version" value="v2.5.8" />
            <Detail label="Release Notes" value="Enhanced AI lead scoring, Improved dashboard UI" />
            <Detail label="Features" value="AI Lead Scoring, Performance Analytics, Bug Fixes" />
            <Detail label="Released On" value="03 Dec 2026, 10:15 AM" />
          </CardContent>
        </Card>
      </div>
    </div>
  );

  // SECOND SCREENSHOT: Deployment Control Dashboard
  const renderControl = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: 'Current Version', value: 'v2.8.1', sub: '● Live', icon: Package, bg: 'bg-blue-50', color: 'text-blue-700' },
          { label: 'Last Deployment', value: '03 Dec 2026, 03:15 PM', sub: '2 days ago', icon: Rocket, bg: 'bg-emerald-50', color: 'text-emerald-700' },
          { label: 'Next Release', value: 'v2.9.0', sub: '15 Dec 2026', icon: Clock, bg: 'bg-violet-50', color: 'text-violet-700' },
          { label: 'Total Releases', value: '24', sub: 'All releases', icon: Layers, bg: 'bg-orange-50', color: 'text-orange-600' },
          { label: 'Deployment Success Rate', value: '98.5%', sub: 'Overall success', icon: CheckCircle2, bg: 'bg-green-50', color: 'text-green-700' },
        ].map(kpi => (
          <Card key={kpi.label} className="border-slate-200 shadow-none">
            <CardContent className={`flex min-h-24 items-center gap-3 rounded-lg p-4 ${kpi.bg}`}>
              <kpi.icon className={`h-8 w-8 shrink-0 ${kpi.color}`} />
              <div className="min-w-0">
                <p className="text-[11px] text-slate-600">{kpi.label}</p>
                <p className="mt-1 break-words text-base font-bold text-slate-900">{kpi.value}</p>
                <p className="mt-0.5 text-[10px] text-slate-500">{kpi.sub}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><GitBranch className="h-5 w-5 text-purple-600" /> Deployment Pipeline</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_250px]">
            <div className="flex flex-wrap items-center justify-between gap-4 py-3">
              {[
                ['Code Commit', '(Git)'],
                ['Build', '(CI)'],
                ['Test', '(Automated)'],
                ['Deploy', '(Staging)'],
                ['Deploy', '(Production)'],
              ].map(([name, sub], i) => (
                <React.Fragment key={`${name}-${i}`}>
                  <div className="flex min-w-[85px] flex-1 flex-col items-center text-center">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-full font-bold ${i < 4 ? 'bg-green-600 text-white' : 'border-4 border-purple-100 bg-purple-600 text-white'}`}>
                      {i < 4 ? <CheckCircle2 className="h-6 w-6" /> : '5'}
                    </div>
                    <p className="mt-2 text-xs font-semibold">{name}</p>
                    <p className="text-[11px] text-slate-500">{sub}</p>
                  </div>
                  {i < 4 && <div className="hidden h-0.5 min-w-5 flex-1 bg-green-500 sm:block" />}
                </React.Fragment>
              ))}
            </div>
            <div className="flex flex-col items-center justify-center border-t pt-4 text-center lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
              <div className="flex items-center gap-2 rounded-lg bg-green-100 px-4 py-3 text-sm font-bold text-green-700">
                <CheckCircle2 className="h-5 w-5" /> Deployment Successful
              </div>
              <p className="mt-2 text-xs text-slate-600">03 Dec 2026, 03:15 PM</p>
              <p className="text-xs text-slate-600">by N R Patnaik</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-5">
          <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><Server className="h-5 w-5 text-purple-600" /> Environments Status</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {environments.map((env, i) => (
              <div key={env.name} className={`rounded-xl border p-3 ${i === 0 ? 'border-blue-100 bg-blue-50' : i === 1 ? 'border-amber-100 bg-amber-50' : 'border-green-100 bg-green-50'}`}>
                <p className="text-sm font-bold text-slate-900">{env.name}</p>
                <div className="mt-2 flex items-center gap-1.5 text-xs text-green-700"><CheckCircle2 className="h-4 w-4" /> {env.status}</div>
                <p className="mt-2 text-sm font-bold">{env.version}</p>
                <p className="mt-1 text-xs text-slate-600">Uptime: {env.uptime}</p>
                <Button variant="outline" size="sm" className="mt-4 w-full border-purple-300 text-purple-700" onClick={() => showDetails(env)}>
                  View Details <ChevronRight className="ml-1 h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><Rocket className="h-5 w-5 text-purple-600" /> Create Deployment</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className={labelStyle}>Environment *</label>
              <select className={inputStyle} value={deployForm.environment} onChange={e => setDeployForm(p => ({ ...p, environment: e.target.value }))}>
                {environments.map(env => <option key={env.name}>{env.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelStyle}>Version *</label>
              <select className={inputStyle} value={deployForm.version} onChange={e => setDeployForm(p => ({ ...p, version: e.target.value }))}>
                {releases.map(r => <option key={r.version} value={r.version}>{r.version}</option>)}
              </select>
            </div>
            <div>
              <label className={labelStyle}>Release Notes</label>
              <textarea className={`${inputStyle} min-h-20`} value={deployForm.notes} onChange={e => setDeployForm(p => ({ ...p, notes: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setDeployForm({ environment: 'Production', version: 'v2.9.0', notes: '' })}>Cancel</Button>
              <Button size="sm" className={purple} onClick={deployRelease}><Rocket className="mr-1 h-4 w-4" /> Deploy Now</Button>
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><ShieldCheck className="h-5 w-5 text-purple-600" /> Release Strategy</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {[
              ['Rolling Deployment', 'Update gradually'],
              ['Blue-Green Deployment', 'Zero Downtime'],
              ['Canary Deployment', 'Gradual Rollout'],
            ].map(([name, desc]) => (
              <label key={name} className="flex cursor-pointer items-start gap-2">
                <input type="radio" name="strategy" className="mt-1 accent-purple-600" checked={strategy === name} onChange={() => setStrategy(name)} />
                <span><span className="block text-xs font-semibold text-slate-800">{name}</span><span className="text-[11px] text-slate-500">({desc})</span></span>
              </label>
            ))}
            <Button variant="outline" className="w-full border-purple-300 text-purple-700" size="sm" onClick={() => setModal('strategy')}>
              <Settings className="mr-1 h-4 w-4" /> Configure Strategy
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm"><Activity className="h-5 w-5 text-purple-600" /> Recent Deployments</CardTitle>
            <button onClick={() => setActiveTab('Deployment Pipelines')} className="text-xs font-semibold text-purple-700">View All →</button>
          </CardHeader>
          <CardContent><DeploymentTable data={deployments} onView={showDetails} /></CardContent>
        </Card>
        <Card className="xl:col-span-5">
          <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><History className="h-5 w-5 text-purple-600" /> Release History</CardTitle></CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[400px] text-left text-xs">
                <thead className="border-b bg-slate-50 text-slate-500">
                  <tr><th className="p-2">Version</th><th className="p-2">Release Date</th><th className="p-2">Features</th><th className="p-2">Status</th></tr>
                </thead>
                <tbody className="divide-y">
                  {releases.slice(0, 4).map(r => (
                    <tr key={r.version}>
                      <td className="p-2 font-bold text-purple-700">{r.version}</td>
                      <td className="p-2">{r.date}</td>
                      <td className="max-w-32 truncate p-2">{r.features}</td>
                      <td className="p-2"><Status value={r.status === 'Live' ? 'Live' : r.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderReleaseManagement = () => (
    <div className="space-y-4">
      <SectionHeading
        title="Release Management"
        subtitle="Create, manage and track application releases."
        action={<Button className={purple} onClick={() => setModal('create')}><Plus className="mr-1 h-4 w-4" /> Create Release</Button>}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Metric label="Total Releases" value={releases.length} icon={Package} />
        <Metric label="Live Releases" value={releases.filter(r => r.status === 'Live').length} icon={CheckCircle2} />
        <Metric label="Planned Releases" value={releases.filter(r => r.status === 'Planned' || r.status === 'Draft').length} icon={CalendarDays} />
      </div>
      <Card>
        <CardContent className="p-4">
          <SearchFilters search={search} setSearch={setSearch} status={statusFilter} setStatus={setStatusFilter} options={['All', 'Live', 'Planned', 'Draft']} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b bg-slate-50 text-slate-500">
                <tr>{['Version', 'Release Name', 'Date', 'Features', 'Status', 'Actions'].map(x => <th key={x} className="p-3">{x}</th>)}</tr>
              </thead>
              <tbody className="divide-y">
                {filteredReleases.map(r => (
                  <tr key={r.version} className="hover:bg-slate-50">
                    <td className="p-3 font-bold text-purple-700">{r.version}</td>
                    <td className="p-3 font-semibold">{r.name}</td>
                    <td className="p-3">{r.date}</td>
                    <td className="p-3">{r.features}</td>
                    <td className="p-3"><Status value={r.status} /></td>
                    <td className="p-3"><button onClick={() => showDetails(r)} className="text-purple-700"><Eye className="h-4 w-4" /></button></td>
                  </tr>
                ))}
                {!filteredReleases.length && <EmptyRow columns={6} />}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderPipelines = () => (
    <div className="space-y-4">
      <SectionHeading title="Deployment Pipelines" subtitle="Manage build, test and deployment workflows." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {pipelines.map(p => (
          <Card key={p.name}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="rounded-lg bg-purple-50 p-2 text-purple-700"><GitBranch className="h-5 w-5" /></div>
              <Status value={p.status} />
            </CardHeader>
            <CardContent className="space-y-3">
              <h3 className="text-sm font-bold">{p.name}</h3>
              <Detail label="Branch" value={p.branch} />
              <Detail label="Environment" value={p.environment} />
              <Detail label="Last Run" value={p.lastRun} />
              <div className="flex gap-2">
                <Button size="sm" className={`flex-1 ${purple}`} onClick={() => notify(`${p.name} started (simulation).`)}><Terminal className="mr-1 h-4 w-4" /> Run</Button>
                <Button size="sm" variant="outline" onClick={() => setPipelines(prev => prev.map(x => x.name === p.name ? { ...x, status: x.status === 'Active' ? 'Paused' : 'Active' } : x))}>{p.status === 'Active' ? 'Pause' : 'Activate'}</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader><CardTitle className="text-sm">Pipeline Stages</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {['Code Commit', 'Build', 'Automated Test', 'Staging Deploy', 'Production Deploy'].map((stage, i) => (
            <div key={stage} className="rounded-lg border p-4 text-center">
              <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600" />
              <p className="mt-2 text-xs font-semibold">{stage}</p>
              <p className="mt-1 text-[10px] text-emerald-600">{i === 4 ? 'Ready' : 'Completed'}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );

  const renderEnvironments = () => (
    <div className="space-y-4">
      <SectionHeading title="Environments" subtitle="Monitor application health across all deployment environments." />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {environments.map(env => (
          <Card key={env.name}>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm">{env.name}</CardTitle>
              <Status value={env.status} />
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Current Version</p>
                <p className="mt-1 text-xl font-bold">{env.version}</p>
                <p className="mt-3 text-xs text-slate-500">Uptime</p>
                <p className="mt-1 text-lg font-semibold text-emerald-600">{env.uptime}</p>
              </div>
              <Button className={`w-full ${purple}`} size="sm" onClick={() => { setDeployForm(p => ({ ...p, environment: env.name })); setModal('deploy'); }}>Deploy to {env.name}</Button>
              <Button variant="outline" className="w-full" size="sm" onClick={() => showDetails(env)}>View Environment Details</Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderRollback = () => (
    <div className="space-y-4">
      <SectionHeading
        title="Rollback & Recovery"
        subtitle="Restore a previous release version and review recovery history."
        action={<Button className={purple} onClick={() => setModal('rollback')}><RotateCcw className="mr-1 h-4 w-4" /> Initiate Rollback</Button>}
      />
      <Card className="border-amber-200 bg-amber-50/50">
        <CardContent className="flex gap-3 p-4 text-xs text-amber-800">
          <AlertCircle className="h-5 w-5 shrink-0" />
          Verify the target version and environment before initiating a rollback.
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Metric label="Total Rollbacks" value={rollbacks.length} icon={History} />
        <Metric label="Completed" value={rollbacks.filter(r => r.status === 'Completed').length} icon={CheckCircle2} />
        <Metric label="Pending" value="0" icon={Clock} />
      </div>
      <Card>
        <CardHeader><CardTitle className="text-sm">Rollback History</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-xs">
            <thead className="border-b bg-slate-50"><tr>{['Rollback ID', 'Version', 'Environment', 'Date', 'Reason', 'Status', 'Performed By'].map(x => <th key={x} className="p-3">{x}</th>)}</tr></thead>
            <tbody className="divide-y">
              {rollbacks.map(r => <tr key={r.id}>
                <td className="p-3 font-semibold">{r.id}</td><td className="p-3 font-bold text-purple-700">{r.version}</td>
                <td className="p-3">{r.environment}</td><td className="p-3">{r.date}</td><td className="p-3">{r.reason}</td>
                <td className="p-3"><Status value={r.status} /></td><td className="p-3">{r.by}</td>
              </tr>)}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );

  const renderSettings = () => (
    <div className="space-y-4">
      <SectionHeading title="Deployment Settings" subtitle="Configure deployment policies and release controls." />
      <Card>
        <CardHeader><CardTitle className="text-sm">Deployment Policies</CardTitle></CardHeader>
        <CardContent className="divide-y">
          {[
            ['approval', 'Require Deployment Approval', 'Require approval before production deployment.'],
            ['automatedTesting', 'Automated Testing', 'Run automated tests before deployment.'],
            ['notifications', 'Deployment Notifications', 'Notify users about deployment status.'],
            ['backup', 'Backup Before Deployment', 'Create a backup before deployment.'],
            ['automaticRollback', 'Automatic Rollback', 'Enable automatic rollback when deployment fails.'],
            ['maintenanceMode', 'Maintenance Mode', 'Enable maintenance mode during deployment.'],
          ].map(([key, title, desc]) => (
            <div key={key} className="flex items-center justify-between gap-4 py-4">
              <div><p className="text-sm font-semibold">{title}</p><p className="mt-1 text-xs text-slate-500">{desc}</p></div>
              <button
                aria-label={`Toggle ${title}`}
                onClick={() => setSettings(prev => ({ ...prev, [key]: !prev[key as keyof typeof prev] }))}
                className={`relative h-6 w-11 shrink-0 rounded-full ${settings[key as keyof typeof settings] ? 'bg-purple-600' : 'bg-slate-300'}`}
              >
                <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${settings[key as keyof typeof settings] ? 'left-6' : 'left-1'}`} />
              </button>
            </div>
          ))}
        </CardContent>
      </Card>
      <div className="flex justify-end"><Button className={purple} onClick={() => notify('Settings saved locally.')}>Save Settings</Button></div>
    </div>
  );

  return (
    <div className="min-h-screen space-y-5 bg-slate-50/60 p-4 sm:p-6">
      {notice && (
        <div className="fixed right-5 top-5 z-[70] flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" /> {notice}
          <button onClick={() => setNotice('')}><X className="h-4 w-4" /></button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">System Administration <ChevronRight className="mx-1 inline h-3 w-3" /> <span className="font-semibold text-slate-900">Deployment & Release Control</span></p>
          <h1 className="mt-2 flex items-center gap-3 text-xl font-bold text-slate-900 sm:text-2xl">
            <Rocket className="h-7 w-7 text-purple-600" /> Deployment & Release Control
          </h1>
          <p className="mt-1 text-xs text-slate-500">Manage application deployments, releases and rollbacks across all tenants and environments.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => notify('Sample deployment logs opened.')}><FileText className="mr-1 h-4 w-4" /> View Logs</Button>
          <Button size="sm" className={purple} onClick={() => setModal('create')}><Plus className="mr-1 h-4 w-4" /> Create Release</Button>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5">
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); setSearch(''); setStatusFilter('All'); }}
            className={`shrink-0 rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors ${activeTab === tab ? 'bg-[#4b12ed] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'Deployment Dashboard' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-500">Dashboard View</p>
            <div className="flex gap-2">
              <Button size="sm" variant={dashboardView === 'overview' ? 'default' : 'outline'} className={dashboardView === 'overview' ? purple : ''} onClick={() => setDashboardView('overview')}>Overview Dashboard</Button>
              <Button size="sm" variant={dashboardView === 'control' ? 'default' : 'outline'} className={dashboardView === 'control' ? purple : ''} onClick={() => setDashboardView('control')}>Deployment Control</Button>
              <Button size="sm" variant="outline" onClick={() => notify('Dashboard refreshed.')}><RefreshCw className="mr-1 h-4 w-4" /> Refresh</Button>
            </div>
          </div>
          {dashboardView === 'overview' ? renderOverview() : renderControl()}
          <div className="flex justify-end"><Button variant="outline" size="sm" onClick={exportCsv}><Download className="mr-1 h-4 w-4" /> Export Deployment History</Button></div>
        </>
      )}

      {activeTab === 'Release Management' && renderReleaseManagement()}
      {activeTab === 'Deployment Pipelines' && renderPipelines()}
      {activeTab === 'Environments' && renderEnvironments()}
      {activeTab === 'Rollback & Recovery' && renderRollback()}
      {activeTab === 'Settings' && renderSettings()}

      {modal === 'create' && (
        <Modal title="Create Release" onClose={() => setModal('')}>
          <div className="space-y-3">
            <div><label className={labelStyle}>Release Version *</label><input className={inputStyle} placeholder="e.g. v2.9.1" value={releaseForm.version} onChange={e => setReleaseForm(p => ({ ...p, version: e.target.value }))} /></div>
            <div><label className={labelStyle}>Release Name *</label><input className={inputStyle} placeholder="Enter release name" value={releaseForm.name} onChange={e => setReleaseForm(p => ({ ...p, name: e.target.value }))} /></div>
            <div><label className={labelStyle}>Features</label><input className={inputStyle} placeholder="Feature summary" value={releaseForm.features} onChange={e => setReleaseForm(p => ({ ...p, features: e.target.value }))} /></div>
            <div><label className={labelStyle}>Release Notes</label><textarea className={`${inputStyle} min-h-24`} placeholder="Enter release notes..." value={releaseForm.notes} onChange={e => setReleaseForm(p => ({ ...p, notes: e.target.value }))} /></div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button variant="outline" onClick={() => setModal('')}>Cancel</Button><Button className={purple} onClick={createRelease}>Create Release</Button></div>
          </div>
        </Modal>
      )}

      {modal === 'deploy' && (
        <Modal title="Create Deployment" onClose={() => setModal('')}>
          <div className="space-y-3">
            <div><label className={labelStyle}>Environment *</label><select className={inputStyle} value={deployForm.environment} onChange={e => setDeployForm(p => ({ ...p, environment: e.target.value }))}>{environments.map(env => <option key={env.name}>{env.name}</option>)}</select></div>
            <div><label className={labelStyle}>Version *</label><select className={inputStyle} value={deployForm.version} onChange={e => setDeployForm(p => ({ ...p, version: e.target.value }))}>{releases.map(r => <option key={r.version}>{r.version}</option>)}</select></div>
            <div><label className={labelStyle}>Release Notes</label><textarea className={`${inputStyle} min-h-24`} value={deployForm.notes} onChange={e => setDeployForm(p => ({ ...p, notes: e.target.value }))} /></div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button variant="outline" onClick={() => setModal('')}>Cancel</Button><Button className={purple} onClick={deployRelease}><Rocket className="mr-1 h-4 w-4" /> Deploy Now</Button></div>
          </div>
        </Modal>
      )}

      {modal === 'rollback' && (
        <Modal title="Rollback Release" onClose={() => setModal('')}>
          <div className="space-y-3">
            <div><label className={labelStyle}>Version to Restore</label><select className={inputStyle} value={rollbackForm.version} onChange={e => setRollbackForm(p => ({ ...p, version: e.target.value }))}>{releases.map(r => <option key={r.version}>{r.version}</option>)}</select></div>
            <div><label className={labelStyle}>Environment</label><select className={inputStyle} value={rollbackForm.environment} onChange={e => setRollbackForm(p => ({ ...p, environment: e.target.value }))}>{environments.map(env => <option key={env.name}>{env.name}</option>)}</select></div>
            <div><label className={labelStyle}>Reason *</label><textarea className={`${inputStyle} min-h-24`} placeholder="Enter rollback reason..." value={rollbackForm.reason} onChange={e => setRollbackForm(p => ({ ...p, reason: e.target.value }))} /></div>
            <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Confirm the target version and environment before proceeding.</div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button variant="outline" onClick={() => setModal('')}>Cancel</Button><Button className="bg-rose-600 hover:bg-rose-700" onClick={performRollback}>Confirm Rollback</Button></div>
          </div>
        </Modal>
      )}

      {modal === 'strategy' && (
        <Modal title="Configure Release Strategy" onClose={() => setModal('')}>
          <div className="space-y-3">
            <p className="text-xs text-slate-500">Selected strategy: <strong>{strategy}</strong></p>
            <p className="text-xs text-slate-600">Choose a deployment strategy from the Deployment Control Dashboard. This selection is local to the current page.</p>
            <div className="flex justify-end"><Button className={purple} onClick={() => { setModal(''); notify(`${strategy} selected.`); }}>Save Strategy</Button></div>
          </div>
        </Modal>
      )}

      {modal === 'details' && selectedItem && (
        <Modal title="Details" onClose={() => setModal('')}>
          <div className="space-y-3">
            {Object.entries(selectedItem).map(([key, value]) => (
              <Detail key={key} label={key.replace(/([A-Z])/g, ' $1')} value={String(value)} />
            ))}
          </div>
          <div className="mt-5 flex justify-end"><Button className={purple} onClick={() => setModal('')}>Close</Button></div>
        </Modal>
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col justify-between gap-1 border-b border-slate-100 pb-2 text-xs sm:flex-row">
      <span className="font-medium capitalize text-slate-500">{label}</span>
      <span className="font-semibold text-slate-800 sm:max-w-[65%] sm:text-right">{value}</span>
    </div>
  );
}

function Metric({ label, value, icon: Icon }: { label: string; value: string | number; icon: any }) {
  return (
    <Card><CardContent className="flex items-center gap-3 p-4">
      <div className="rounded-lg bg-purple-50 p-3 text-purple-700"><Icon className="h-5 w-5" /></div>
      <div><p className="text-xl font-bold">{value}</p><p className="text-xs text-slate-500">{label}</p></div>
    </CardContent></Card>
  );
}

function SearchFilters({ search, setSearch, status, setStatus, options }: {
  search: string;
  setSearch: (value: string) => void;
  status: string;
  setStatus: (value: string) => void;
  options: string[];
}) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      <div className="relative min-w-[200px] flex-1">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input className={`${inputStyle} pl-9`} placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      <select className={`${inputStyle} max-w-40`} value={status} onChange={e => setStatus(e.target.value)}>
        {options.map(option => <option key={option}>{option}</option>)}
      </select>
    </div>
  );
}

function DeploymentTable({ data, onView }: { data: any[]; onView: (item: any) => void }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[650px] text-left text-xs">
        <thead className="border-b bg-slate-50 text-slate-500">
          <tr>{['Date & Time', 'Version', 'Environment', 'Status', 'Deployed By', 'Actions'].map(h => <th key={h} className="p-3 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y">
          {data.map(item => (
            <tr key={item.id} className="hover:bg-slate-50">
              <td className="p-3">{item.date}</td>
              <td className="p-3 font-bold text-purple-700">{item.version}</td>
              <td className="p-3">{item.env}</td>
              <td className="p-3"><Status value={item.status} /></td>
              <td className="p-3">{item.by}</td>
              <td className="p-3"><button onClick={() => onView(item)} className="text-purple-700"><Eye className="h-4 w-4" /></button></td>
            </tr>
          ))}
          {!data.length && <EmptyRow columns={6} />}
        </tbody>
      </table>
    </div>
  );
}

function EmptyRow({ columns }: { columns: number }) {
  return <tr><td colSpan={columns} className="p-8 text-center text-slate-400">No records found.</td></tr>;
}
