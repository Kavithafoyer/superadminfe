'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2, Package, Store, Layers, KeyRound, Rocket,
  Users, CheckCircle2, Clock, PauseCircle, XCircle, Search, Download,
  Plus, Eye, Edit, MoreVertical, Zap, TrendingUp, PieChart,
  CheckSquare, Play, RefreshCw, BarChart3,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  PageHeader, TenantSelector, TabBar, SectionTitle, FeedbackBanner,
  DonutChart, StatusPill,
} from '@/components/system-admin/SystemAdminPrimitives';

type TabId = 'products' | 'tenants' | 'addons' | 'plans' | 'licenses' | 'impl';

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'products', label: 'Product Management', icon: Package },
  { id: 'tenants', label: 'Tenant Management', icon: Building2 },
  { id: 'addons', label: 'Add-on Marketplace', icon: Store },
  { id: 'plans', label: 'Subscription Plans', icon: Layers },
  { id: 'licenses', label: 'License & Entitlement', icon: KeyRound },
  { id: 'impl', label: 'Implementation Requests', icon: Rocket },
];

const INITIAL_TENANTS = [
  { id: 'TEN-1048', name: 'Green Valley School', product: 'Education', badgeCls: 'bg-purple-100 text-[#6d19e8]', plan: 'Professional', users: 120, status: 'Active', start: '01 Apr 2026', renewal: '31 Mar 2027', domain: 'greenvalley.edu.in' },
  { id: 'TEN-1047', name: 'Indra Store', product: 'Retail', badgeCls: 'bg-amber-100 text-amber-700', plan: 'Standard', users: 18, status: 'Active', start: '15 Mar 2026', renewal: '14 Mar 2027', domain: 'indrastore.in' },
  { id: 'TEN-1046', name: 'Vertex IT Services', product: 'IT', badgeCls: 'bg-sky-100 text-sky-700', plan: 'Professional', users: 75, status: 'Paying', start: '10 Mar 2026', renewal: '09 Mar 2027', domain: 'vertexit.com' },
  { id: 'TEN-1045', name: 'Urban Estates', product: 'Real Estate', badgeCls: 'bg-emerald-100 text-emerald-700', plan: 'Standard', users: 25, status: 'Trial', start: '28 Nov 2026', renewal: '28 Dec 2026', domain: 'urbanestates.in' },
  { id: 'TEN-1044', name: 'Foyer Internal', product: 'People (HRMS)', badgeCls: 'bg-rose-100 text-rose-700', plan: 'Enterprise', users: 220, status: 'Active', start: '01 Jan 2026', renewal: '31 Dec 2026', domain: 'foyertech.com' },
];

const GROWTH_BARS = [
  { month: 'Jun', total: 420, active: 360 },
  { month: 'Jul', total: 510, active: 440 },
  { month: 'Aug', total: 640, active: 540 },
  { month: 'Sep', total: 780, active: 650 },
  { month: 'Oct', total: 910, active: 760 },
  { month: 'Nov', total: 1060, active: 890 },
  { month: 'Dec', total: 1248, active: 1040 },
];

export default function TenantManagementPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>('tenants');
  const [tenants, setTenants] = useState(INITIAL_TENANTS);
  const [selectedTenant, setSelectedTenant] = useState(INITIAL_TENANTS[0]);
  const [detailTab, setDetailTab] = useState('Overview');
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('All Products');
  const [planFilter, setPlanFilter] = useState('All Plans');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [message, setMessage] = useState('');

  const filteredTenants = useMemo(() => {
    return tenants.filter((t) => {
      if (search && !`${t.id} ${t.name} ${t.domain}`.toLowerCase().includes(search.toLowerCase())) return false;
      if (productFilter !== 'All Products' && t.product !== productFilter) return false;
      if (planFilter !== 'All Plans' && t.plan !== planFilter) return false;
      if (statusFilter !== 'All Status' && t.status !== statusFilter) return false;
      return true;
    });
  }, [tenants, search, productFilter, planFilter, statusFilter]);

  const updateTenantStatus = (nextStatus: string) => {
    setTenants((prev) => prev.map((t) => (t.id === selectedTenant.id ? { ...t, status: nextStatus } : t)));
    setSelectedTenant((prev) => ({ ...prev, status: nextStatus }));
    setMessage(`Updated ${selectedTenant.name} (${selectedTenant.id}) status to ${nextStatus}.`);
  };

  return (
    <div className="min-h-screen space-y-5 bg-slate-50/70 p-4 sm:p-5 lg:p-6">
      <PageHeader
        breadcrumbs={['System Administration', 'Platform Configuration', 'Tenant Management']}
        title="Tenant Management"
        subtitle="Manage tenants (customers) – create, approve, configure plans, monitor usage, and control lifecycle."
        icon={Building2}
        actions={<TenantSelector />}
      />

      <TabBar tabs={TABS} activeTab={activeTab} onChange={(t) => { setActiveTab(t); setMessage(''); }} />

      <FeedbackBanner message={message} onClose={() => setMessage('')} />

      {/* TAB-SPECIFIC VIEWS WHEN NOT ON 'tenants' */}
      {activeTab !== 'tenants' && (
        <Card className="border-slate-200 shadow-sm">
          <SectionTitle
            title={TABS.find((t) => t.id === activeTab)?.label || ''}
            icon={TABS.find((t) => t.id === activeTab)?.icon || Building2}
            action={
              <Button size="sm" onClick={() => setMessage(`Created new item in ${TABS.find((t) => t.id === activeTab)?.label}.`)} className="h-8 bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs">
                <Plus className="h-3.5 w-3.5 mr-1" /> Create New
              </Button>
            }
          />
          <CardContent className="overflow-x-auto">
            {activeTab === 'products' && (
              <table className="w-full text-xs">
                <thead><tr className="border-b border-slate-200 text-slate-500 text-left"><th className="py-2">Product</th><th className="py-2">Active Tenants</th><th className="py-2">Version</th><th className="py-2">Status</th></tr></thead>
                <tbody>
                  {[
                    ['Pegatto Education', '412', 'v2.8.1', 'Active'],
                    ['Pegatto CRM', '328', 'v2.8.1', 'Active'],
                    ['Pegatto Retail', '214', 'v2.7.9', 'Active'],
                    ['Pegatto IT & HRMS', '294', 'v2.8.0', 'Active'],
                  ].map(([p, cnt, ver, st]) => (
                    <tr key={p} className="border-b last:border-0 border-slate-100">
                      <td className="py-2.5 font-semibold text-slate-900">{p}</td>
                      <td className="py-2.5 text-slate-700">{cnt}</td>
                      <td className="py-2.5 text-slate-700">{ver}</td>
                      <td className="py-2.5"><StatusPill status={st} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {activeTab === 'addons' && (
              <table className="w-full text-xs">
                <thead><tr className="border-b border-slate-200 text-slate-500 text-left"><th className="py-2">Add-on</th><th className="py-2">Category</th><th className="py-2">Subscribed Tenants</th><th className="py-2">Status</th></tr></thead>
                <tbody>
                  {[
                    ['AI Assistant', 'AI & Automation', '186', 'Active'],
                    ['Workflow Automation', 'Automation', '242', 'Active'],
                    ['WhatsApp Gateway', 'Communication', '310', 'Active'],
                  ].map(([a, c, cnt, st]) => (
                    <tr key={a} className="border-b last:border-0 border-slate-100">
                      <td className="py-2.5 font-semibold text-slate-900">{a}</td>
                      <td className="py-2.5 text-slate-700">{c}</td>
                      <td className="py-2.5 text-slate-700">{cnt}</td>
                      <td className="py-2.5"><StatusPill status={st} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {activeTab === 'plans' && (
              <table className="w-full text-xs">
                <thead><tr className="border-b border-slate-200 text-slate-500 text-left"><th className="py-2">Plan Name</th><th className="py-2">Users Limit</th><th className="py-2">Storage Limit</th><th className="py-2">Tenants</th><th className="py-2">Status</th></tr></thead>
                <tbody>
                  {[
                    ['Standard', '50', '50 GB', '420', 'Active'],
                    ['Professional', '200', '100 GB', '618', 'Active'],
                    ['Enterprise', 'Unlimited', '1 TB', '210', 'Active'],
                  ].map(([n, u, s, cnt, st]) => (
                    <tr key={n} className="border-b last:border-0 border-slate-100">
                      <td className="py-2.5 font-semibold text-slate-900">{n}</td>
                      <td className="py-2.5 text-slate-700">{u}</td>
                      <td className="py-2.5 text-slate-700">{s}</td>
                      <td className="py-2.5 text-slate-700">{cnt}</td>
                      <td className="py-2.5"><StatusPill status={st} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {activeTab === 'licenses' && (
              <table className="w-full text-xs">
                <thead><tr className="border-b border-slate-200 text-slate-500 text-left"><th className="py-2">License Key</th><th className="py-2">Tenant</th><th className="py-2">Seats</th><th className="py-2">Expiry</th><th className="py-2">Status</th></tr></thead>
                <tbody>
                  {tenants.map((t) => (
                    <tr key={t.id} className="border-b last:border-0 border-slate-100">
                      <td className="py-2.5 font-mono text-slate-900">LIC-{t.id}</td>
                      <td className="py-2.5 font-semibold text-slate-900">{t.name}</td>
                      <td className="py-2.5 text-slate-700">{t.users} / 200</td>
                      <td className="py-2.5 text-slate-600">{t.renewal}</td>
                      <td className="py-2.5"><StatusPill status={t.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {activeTab === 'impl' && (
              <table className="w-full text-xs">
                <thead><tr className="border-b border-slate-200 text-slate-500 text-left"><th className="py-2">Request ID</th><th className="py-2">Tenant</th><th className="py-2">Product</th><th className="py-2">Owner</th><th className="py-2">Status</th></tr></thead>
                <tbody>
                  {[
                    ['IMP-301', 'Green Valley School', 'Pegatto Education', 'Ramesh Kumar', 'Active'],
                    ['IMP-302', 'Urban Estates', 'Pegatto Real Estate', 'Anita Sharma', 'Trial'],
                  ].map(([id, n, p, o, st]) => (
                    <tr key={id} className="border-b last:border-0 border-slate-100">
                      <td className="py-2.5 font-semibold text-slate-900">{id}</td>
                      <td className="py-2.5 text-slate-800">{n}</td>
                      <td className="py-2.5 text-slate-700">{p}</td>
                      <td className="py-2.5 text-slate-700">{o}</td>
                      <td className="py-2.5"><StatusPill status={st} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'tenants' && (
        <>
      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Tenants', val: '1,248', icon: Users, bg: 'from-purple-50/80 to-white border-purple-100', iconCls: 'text-[#6d19e8] bg-purple-100' },
          { label: 'Active', val: '842', icon: CheckCircle2, bg: 'from-emerald-50/80 to-white border-emerald-100', iconCls: 'text-emerald-600 bg-emerald-100' },
          { label: 'Trial', val: '146', icon: Clock, bg: 'from-sky-50/80 to-white border-sky-100', iconCls: 'text-sky-600 bg-sky-100' },
          { label: 'Paying', val: '210', icon: Layers, bg: 'from-purple-50/80 to-white border-purple-100', iconCls: 'text-[#6d19e8] bg-purple-100' },
          { label: 'Suspended', val: '28', icon: PauseCircle, bg: 'from-amber-50/80 to-white border-amber-100', iconCls: 'text-amber-600 bg-amber-100' },
          { label: 'Inactive', val: '22', icon: XCircle, bg: 'from-rose-50/80 to-white border-rose-100', iconCls: 'text-rose-600 bg-rose-100' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className={`bg-gradient-to-br ${kpi.bg} shadow-sm`}>
              <CardContent className="p-3.5 flex items-center gap-3">
                <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${kpi.iconCls}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xl font-bold text-slate-900">{kpi.val}</div>
                  <div className="text-[11px] text-slate-600">{kpi.label}</div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative w-64">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Tenant Name / Domain / ID"
              className="pl-8 h-8 text-xs"
            />
          </div>
          <select value={productFilter} onChange={(e) => setProductFilter(e.target.value)} className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs">
            <option>All Products</option>
            <option>Education</option>
            <option>Retail</option>
            <option>IT</option>
            <option>Real Estate</option>
            <option>People (HRMS)</option>
          </select>
          <select value={planFilter} onChange={(e) => setPlanFilter(e.target.value)} className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs">
            <option>All Plans</option>
            <option>Standard</option>
            <option>Professional</option>
            <option>Enterprise</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs">
            <option>All Status</option>
            <option>Active</option>
            <option>Paying</option>
            <option>Trial</option>
            <option>Suspended</option>
          </select>
          <Button size="sm" onClick={() => setMessage(`Found ${filteredTenants.length} matching tenants.`)} className="h-8 bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs">
            <Search className="h-3.5 w-3.5 mr-1" /> Search
          </Button>
          <Button variant="outline" size="sm" onClick={() => setMessage('Exported tenants_list.csv.')} className="h-8 text-xs border-purple-200 text-[#6d19e8]">
            <Download className="h-3.5 w-3.5 mr-1" /> Export
          </Button>
        </div>
        <Button size="sm" onClick={() => router.push('/system-admin/create-tenant')} className="h-8 bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs">
          <Plus className="h-3.5 w-3.5 mr-1" /> Add Tenant
        </Button>
      </div>

      {/* Main Table + Tenant Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-8 border-slate-200 shadow-sm">
          <CardContent className="p-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-left">
                  <th className="py-2 font-semibold">Tenant ID</th>
                  <th className="py-2 font-semibold">Tenant Name</th>
                  <th className="py-2 font-semibold">Product(s)</th>
                  <th className="py-2 font-semibold">Plan</th>
                  <th className="py-2 font-semibold">Users</th>
                  <th className="py-2 font-semibold">Status</th>
                  <th className="py-2 font-semibold">Start Date</th>
                  <th className="py-2 font-semibold">Renewal Date</th>
                  <th className="py-2 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTenants.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => setSelectedTenant(t)}
                    className={`border-b last:border-0 border-slate-100 cursor-pointer ${
                      selectedTenant.id === t.id ? 'bg-purple-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 font-semibold text-slate-900">{t.id}</td>
                    <td className="py-2.5 font-semibold text-slate-900">{t.name}</td>
                    <td className="py-2.5">
                      <Badge className={`${t.badgeCls} border-0`}>{t.product}</Badge>
                    </td>
                    <td className="py-2.5 text-slate-700">{t.plan}</td>
                    <td className="py-2.5 text-slate-700">{t.users}</td>
                    <td className="py-2.5"><StatusPill status={t.status} /></td>
                    <td className="py-2.5 text-slate-600">{t.start}</td>
                    <td className="py-2.5 text-slate-600">{t.renewal}</td>
                    <td className="py-2.5 text-right text-[#6d19e8]">
                      <div className="inline-flex items-center gap-1.5">
                        <Eye className="h-3.5 w-3.5" />
                        <Edit className="h-3.5 w-3.5" />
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
            title="Tenant Details"
            icon={Building2}
            action={<StatusPill status={selectedTenant.status} />}
          />
          <CardContent className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-2">
              {['Overview', 'Plan & Limits', 'Modules', 'Usage', 'Lifecycle'].map((dt) => (
                <button
                  key={dt}
                  onClick={() => setDetailTab(dt)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                    detailTab === dt ? 'bg-[#6d19e8] text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {dt}
                </button>
              ))}
            </div>
            {detailTab === 'Overview' && (
              <div className="space-y-2">
                {[
                  ['Tenant Name', selectedTenant.name],
                  ['Tenant ID', selectedTenant.id],
                  ['Domain', selectedTenant.domain],
                  ['Product(s)', `Pegatto ${selectedTenant.product}`],
                  ['Plan', selectedTenant.plan],
                  ['Start Date', selectedTenant.start],
                  ['Renewal Date', selectedTenant.renewal],
                  ['Users (Active/Limit)', `${selectedTenant.users} / 200`],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2">
                    <span className="text-slate-500">{k}</span>
                    <span className="font-semibold text-slate-900">: {v}</span>
                  </div>
                ))}
                <div className="pt-1">
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span>Storage Used</span>
                    <span className="font-semibold text-slate-900">48 GB / 100 GB (48%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-purple-100 overflow-hidden">
                    <div className="h-full bg-[#6d19e8] rounded-full" style={{ width: '48%' }} />
                  </div>
                </div>
              </div>
            )}
            {detailTab !== 'Overview' && (
              <div className="rounded-lg bg-slate-50 p-3 space-y-2">
                <div className="font-semibold text-slate-900">{detailTab} — {selectedTenant.name}</div>
                <p className="text-slate-600">
                  Subscription: <strong>{selectedTenant.plan}</strong> • Active Users: <strong>{selectedTenant.users}/200</strong> • Product: <strong>Pegatto {selectedTenant.product}</strong>.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Growth Trend | Tenants by Status | Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-4 border-slate-200 shadow-sm">
          <SectionTitle
            title="Tenant Growth Trend"
            icon={TrendingUp}
            action={
              <div className="flex items-center gap-3 text-[10px] text-slate-600">
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#8b5cf6]" /> Total Tenants</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Active Tenants</span>
              </div>
            }
          />
          <CardContent>
            <div className="flex gap-2">
              <div className="flex flex-col justify-between text-[10px] text-slate-500 h-28 pr-1">
                {['1,400', '1,000', '600', '200', '0'].map((y) => <span key={y}>{y}</span>)}
              </div>
              <div className="flex-1 flex items-end justify-between gap-2 h-28 border-b border-slate-200 relative">
                {GROWTH_BARS.map((b) => (
                  <div key={b.month} className="flex flex-col items-center justify-end h-full flex-1">
                    <div className="w-6 rounded-t bg-gradient-to-t from-[#6d19e8]/70 to-purple-400/80 relative flex justify-center" style={{ height: `${(b.total / 1400) * 100}%` }}>
                      <span className="h-2 w-2 rounded-full bg-emerald-500 border border-white absolute" style={{ bottom: `${(b.active / b.total) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-between text-[10px] text-slate-500 pl-8 mt-1.5">
              {GROWTH_BARS.map((b) => <span key={b.month}>{b.month}</span>)}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4 border-slate-200 shadow-sm">
          <SectionTitle title="Tenants by Status" icon={PieChart} />
          <CardContent>
            <DonutChart
              centerValue="1,248"
              centerLabel="Tenants"
              segments={[
                { label: 'Active', valueText: '842 (67.5%)', percent: 67.5, color: '#22c55e' },
                { label: 'Trial', valueText: '146 (11.7%)', percent: 11.7, color: '#0ea5e9' },
                { label: 'Paying', valueText: '210 (16.8%)', percent: 16.8, color: '#6d19e8' },
                { label: 'Suspended', valueText: '28 (2.2%)', percent: 2.2, color: '#eab308' },
                { label: 'Inactive', valueText: '22 (1.8%)', percent: 1.8, color: '#f43f5e' },
              ]}
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-4 border-slate-200 shadow-sm">
          <SectionTitle title="Quick Actions" icon={Zap} />
          <CardContent className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-[11px]">
            {[
              { label: 'Create Tenant', icon: Plus, onClick: () => router.push('/system-admin/create-tenant') },
              { label: 'Approve Tenant', icon: CheckSquare, onClick: () => updateTenantStatus('Active') },
              { label: 'Suspend Tenant', icon: PauseCircle, onClick: () => updateTenantStatus('Suspended') },
              { label: 'Reactivate Tenant', icon: Play, onClick: () => updateTenantStatus('Active') },
              { label: 'Change Plan', icon: RefreshCw, onClick: () => setMessage(`Opened plan change for ${selectedTenant.name}.`) },
              { label: 'View Usage', icon: BarChart3, onClick: () => setDetailTab('Usage') },
            ].map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.label}
                  onClick={act.onClick}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-slate-200 p-2.5 text-center font-medium text-slate-700 hover:bg-purple-50 hover:text-[#6d19e8] hover:border-purple-200 cursor-pointer"
                >
                  <Icon className="h-4 w-4 text-[#6d19e8]" />
                  {act.label}
                </button>
              );
            })}
          </CardContent>
        </Card>
      </div>
        </>
      )}
    </div>
  );
}
