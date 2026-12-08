
'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Building2, Users, CheckCircle2, Clock, CreditCard,
  PauseCircle, XCircle, Search, Download, Plus, Eye,
  Pencil, MoreVertical, ChevronRight, GraduationCap,
  Store, Code2, UserRound, House, FileText, Package,
  BarChart3, ArrowUpRight, ArrowRight, CalendarDays,
  HardDrive, Activity, Check, Ban, RotateCcw, ChartNoAxesCombined,
  SlidersHorizontal, X
} from 'lucide-react';

import {
  Card, CardContent, CardHeader, CardTitle
} from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type TenantStatus = 'Active' | 'Paying' | 'Trial' | 'Suspended' | 'Inactive';

type Tenant = {
  id: string;
  name: string;
  domain: string;
  product: string;
  plan: string;
  users: number;
  userLimit: number;
  status: TenantStatus;
  start: string;
  renewal: string;
  storage: number;
  storageLimit: number;
  industry: string;
};

// --------------------------------------------------
// SAMPLE TENANT DATA
// --------------------------------------------------

const INITIAL_TENANTS: Tenant[] = [
  {
    id: 'TEN-1048',
    name: 'Green Valley School',
    domain: 'greenvalley.edu.in',
    product: 'Education',
    plan: 'Professional',
    users: 120,
    userLimit: 200,
    status: 'Active',
    start: '01 Apr 2026',
    renewal: '31 Mar 2027',
    storage: 48,
    storageLimit: 100,
    industry: 'K-12 School',
  },
  {
    id: 'TEN-1047',
    name: 'Indra Store',
    domain: 'indrastore.in',
    product: 'Retail',
    plan: 'Standard',
    users: 18,
    userLimit: 50,
    status: 'Active',
    start: '15 Mar 2026',
    renewal: '14 Mar 2027',
    storage: 12,
    storageLimit: 50,
    industry: 'Retail',
  },
  {
    id: 'TEN-1046',
    name: 'Vertex IT Services',
    domain: 'vertexit.com',
    product: 'IT',
    plan: 'Professional',
    users: 75,
    userLimit: 100,
    status: 'Paying',
    start: '10 Mar 2026',
    renewal: '09 Mar 2027',
    storage: 65,
    storageLimit: 150,
    industry: 'IT Services',
  },
  {
    id: 'TEN-1045',
    name: 'Urban Estates',
    domain: 'urbanestates.in',
    product: 'Real Estate',
    plan: 'Standard',
    users: 25,
    userLimit: 50,
    status: 'Trial',
    start: '28 Nov 2026',
    renewal: '28 Dec 2026',
    storage: 15,
    storageLimit: 50,
    industry: 'Real Estate',
  },
  {
    id: 'TEN-1044',
    name: 'Foyer Internal',
    domain: 'foyer.internal',
    product: 'People (HRMS)',
    plan: 'Enterprise',
    users: 220,
    userLimit: 300,
    status: 'Active',
    start: '01 Jan 2026',
    renewal: '31 Dec 2026',
    storage: 48,
    storageLimit: 100,
    industry: 'Human Resources',
  },
];

const NAV_TABS = [
  { label: 'Product Management', icon: Building2, href: '/system-admin/product-management' },
  { label: 'Tenant Management', icon: Building2, href: '/system-admin/tenant-management' },
  { label: 'Add-on Marketplace', icon: Package, href: '/system-admin/addon-marketplace' },
  { label: 'Subscription Plans', icon: FileText, href: '/system-admin/subscription-plans' },
  { label: 'License & Entitlement', icon: CreditCard, href: '/system-admin/license-entitlement' },
  { label: 'Implementation Requests', icon: Users, href: '/system-admin/implementation-requests' },
];

const DETAIL_TABS = [
  'Overview',
  'Plan & Limits',
  'Modules',
  'Usage',
  'Lifecycle',
];

const GROWTH_DATA = [
  { month: 'Jun', total: 430, active: 350 },
  { month: 'Jul', total: 560, active: 430 },
  { month: 'Aug', total: 680, active: 530 },
  { month: 'Sep', total: 790, active: 620 },
  { month: 'Oct', total: 900, active: 710 },
  { month: 'Nov', total: 1020, active: 810 },
  { month: 'Dec', total: 1248, active: 960 },
];

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function statusStyle(status: TenantStatus) {
  const styles: Record<TenantStatus, string> = {
    Active: 'bg-emerald-100 text-emerald-700',
    Paying: 'bg-purple-100 text-purple-700',
    Trial: 'bg-sky-100 text-sky-700',
    Suspended: 'bg-amber-100 text-amber-700',
    Inactive: 'bg-rose-100 text-rose-700',
  };

  return styles[status];
}

function productStyle(product: string) {
  const styles: Record<string, string> = {
    Education: 'bg-purple-100 text-purple-700',
    Retail: 'bg-amber-100 text-amber-700',
    IT: 'bg-sky-100 text-sky-700',
    'Real Estate': 'bg-emerald-100 text-emerald-700',
    'People (HRMS)': 'bg-rose-100 text-rose-700',
  };

  return styles[product] || 'bg-slate-100 text-slate-700';
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function TenantManagementPage() {
  const [tenants, setTenants] = useState(INITIAL_TENANTS);
  const [activeTab, setActiveTab] = useState('Tenant Management');
  const [detailTab, setDetailTab] = useState('Overview');

  const [selectedTenantId, setSelectedTenantId] = useState('TEN-1048');
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('All Products');
  const [planFilter, setPlanFilter] = useState('All Plans');
  const [statusFilter, setStatusFilter] = useState('All Status');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  const selectedTenant =
    tenants.find(t => t.id === selectedTenantId) || tenants[0];

  // FILTER TENANTS

  const filteredTenants = useMemo(() => {
    return tenants.filter((tenant) => {
      const searchMatch =
        `${tenant.id} ${tenant.name} ${tenant.domain}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const productMatch =
        productFilter === 'All Products' ||
        tenant.product === productFilter;

      const planMatch =
        planFilter === 'All Plans' ||
        tenant.plan === planFilter;

      const statusMatch =
        statusFilter === 'All Status' ||
        tenant.status === statusFilter;

      return searchMatch && productMatch && planMatch && statusMatch;
    });
  }, [tenants, search, productFilter, planFilter, statusFilter]);

  // KPI COUNTS

  const totalCount = 1248;
  const statusCounts = {
    Active: 842,
    Trial: 146,
    Paying: 210,
    Suspended: 28,
    Inactive: 22,
  };

  // SELECT TENANT

  const selectTenant = (id: string) => {
    setSelectedTenantId(id);
    setDetailTab('Overview');
  };

  // SELECT ALL

  const toggleAll = () => {
    if (selectedIds.length === filteredTenants.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredTenants.map(t => t.id));
    }
  };

  const toggleSelected = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id)
        ? prev.filter(item => item !== id)
        : [...prev, id]
    );
  };

  // EXPORT CSV

  const exportTenants = () => {
    const headers = [
      'Tenant ID', 'Tenant Name', 'Domain',
      'Product', 'Plan', 'Users', 'Status',
      'Start Date', 'Renewal Date',
    ];

    const rows = filteredTenants.map(t => [
      t.id, t.name, t.domain, t.product,
      t.plan, t.users, t.status, t.start, t.renewal,
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row =>
        row.map(value =>
          `"${String(value).replace(/"/g, '""')}"`
        ).join(',')
      ),
    ].join('\n');

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'Pegatto-Tenant-Management.csv';
    link.click();

    URL.revokeObjectURL(url);
  };

  // CHANGE TENANT STATUS

  const updateStatus = (status: TenantStatus) => {
    if (!selectedTenant) return;

    setTenants(prev =>
      prev.map(t =>
        t.id === selectedTenant.id
          ? { ...t, status }
          : t
      )
    );
  };

  const resetFilters = () => {
    setSearch('');
    setProductFilter('All Products');
    setPlanFilter('All Plans');
    setStatusFilter('All Status');
  };

  if (!selectedTenant) return null;

  return (
    <div className="min-h-screen bg-[#f8f8fc] p-4 sm:p-5 lg:p-6 space-y-5">

      {/* PAGE HEADER */}

      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">

        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>System Administration</span>
            <ChevronRight className="h-3 w-3" />
            <span>Platform Configuration</span>
            <ChevronRight className="h-3 w-3" />
            <span className="font-semibold text-slate-900">
              Tenant Management
            </span>
          </div>

          <div className="flex items-center gap-3 mt-3">
            <div className="rounded-xl bg-purple-100 p-2.5 text-[#6815df]">
              <Building2 className="h-6 w-6" />
            </div>

            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                Tenant Management
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Manage tenants, subscription plans, usage and customer lifecycle.
              </p>
            </div>
          </div>
        </div>

        {/* TENANT SWITCHER */}

        <button className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:border-purple-300">
          <Building2 className="h-5 w-5 text-[#6815df]" />
          Tenant Foyer Technology Pvt. Ltd.
          <ChevronRight className="h-4 w-4 rotate-90" />
        </button>

      </div>

      {/* MAIN NAVIGATION */}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5">
        <div className="flex min-w-max gap-1">

          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.label;

            return (
              <button
                key={tab.label}
                onClick={() => setActiveTab(tab.label)}
                className={`flex items-center gap-2 rounded-lg px-4 py-3 text-xs sm:text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#5815ed] text-white shadow-md'
                    : 'text-slate-600 hover:bg-purple-50 hover:text-[#6815df]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}

        </div>
      </div>

      {/* KPI CARDS */}

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">

        {[
          {
            label: 'Total Tenants',
            value: totalCount.toLocaleString(),
            icon: Users,
            bg: 'bg-purple-50',
            color: 'text-purple-600',
          },
          {
            label: 'Active',
            value: statusCounts.Active,
            icon: CheckCircle2,
            bg: 'bg-emerald-50',
            color: 'text-emerald-600',
          },
          {
            label: 'Trial',
            value: statusCounts.Trial,
            icon: Clock,
            bg: 'bg-sky-50',
            color: 'text-sky-600',
          },
          {
            label: 'Paying',
            value: statusCounts.Paying,
            icon: CreditCard,
            bg: 'bg-violet-50',
            color: 'text-violet-600',
          },
          {
            label: 'Suspended',
            value: statusCounts.Suspended,
            icon: PauseCircle,
            bg: 'bg-amber-50',
            color: 'text-amber-600',
          },
          {
            label: 'Inactive',
            value: statusCounts.Inactive,
            icon: XCircle,
            bg: 'bg-rose-50',
            color: 'text-rose-600',
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <Card
              key={item.label}
              className={`${item.bg} border-slate-200/70 shadow-sm`}
            >
              <CardContent className="p-3.5 sm:p-4 flex items-center gap-3">
                <div className="rounded-xl bg-white p-2.5 shadow-sm">
                  <Icon className={`h-5 w-5 ${item.color}`} />
                </div>

                <div className="min-w-0">
                  <p className="text-xl sm:text-2xl font-bold text-slate-900">
                    {item.value}
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-600">
                    {item.label}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}

      </div>

      {/* SEARCH AND FILTERS */}

      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-3 sm:p-4 space-y-3">

          <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">

            <div className="flex flex-col sm:flex-row gap-2 flex-1">

              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by Tenant Name / Domain / ID"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-3 text-xs outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                />
              </div>

              <Button
                onClick={() => setShowFilters(!showFilters)}
                variant="outline"
                className="h-10 gap-2 border-purple-200 text-[#6815df]"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </Button>

              <Button
                onClick={exportTenants}
                variant="outline"
                className="h-10 gap-2 border-purple-200 text-[#6815df]"
              >
                <Download className="h-4 w-4" />
                Export
              </Button>

            </div>

            <Link href="/system-admin/create-tenant">
              <Button className="h-10 w-full bg-[#5815ed] hover:bg-[#4710c9] gap-2">
                <Plus className="h-4 w-4" />
                Add Tenant
              </Button>
            </Link>

          </div>

          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-slate-100 pt-3">

              <select
                value={productFilter}
                onChange={e => setProductFilter(e.target.value)}
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-purple-400"
              >
                <option>All Products</option>
                <option>Education</option>
                <option>Retail</option>
                <option>IT</option>
                <option>Real Estate</option>
                <option>People (HRMS)</option>
              </select>

              <select
                value={planFilter}
                onChange={e => setPlanFilter(e.target.value)}
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-purple-400"
              >
                <option>All Plans</option>
                <option>Standard</option>
                <option>Professional</option>
                <option>Enterprise</option>
              </select>

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-purple-400"
              >
                <option>All Status</option>
                <option>Active</option>
                <option>Paying</option>
                <option>Trial</option>
                <option>Suspended</option>
                <option>Inactive</option>
              </select>

              <div className="sm:col-span-3 flex justify-end">
                <Button
                  variant="ghost"
                  onClick={resetFilters}
                  className="text-xs text-purple-700 gap-1"
                >
                  <X className="h-3.5 w-3.5" />
                  Reset Filters
                </Button>
              </div>

            </div>
          )}

        </CardContent>
      </Card>

      {/* TENANT TABLE + DETAILS */}

      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-4">

        {/* TENANT TABLE */}

        <Card className="2xl:col-span-8 border-slate-200 shadow-sm overflow-hidden">

          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-bold text-slate-800">
                Tenant Directory
              </CardTitle>
              <p className="text-xs text-slate-500 mt-1">
                Showing {filteredTenants.length} of {tenants.length} sample tenants
              </p>
            </div>

            {selectedIds.length > 0 && (
              <Badge className="bg-purple-100 text-purple-700 border-0">
                {selectedIds.length} selected
              </Badge>
            )}
          </CardHeader>

          <CardContent className="p-0">

            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-xs">

                <thead className="bg-[#f5f3ff] text-slate-600">
                  <tr>
                    <th className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={
                          filteredTenants.length > 0 &&
                          selectedIds.length === filteredTenants.length
                        }
                        onChange={toggleAll}
                        className="accent-purple-600"
                      />
                    </th>
                    <th className="px-3 py-3 font-semibold">Tenant ID</th>
                    <th className="px-3 py-3 font-semibold">Tenant Name</th>
                    <th className="px-3 py-3 font-semibold">Product(s)</th>
                    <th className="px-3 py-3 font-semibold">Plan</th>
                    <th className="px-3 py-3 font-semibold">Users</th>
                    <th className="px-3 py-3 font-semibold">Status</th>
                    <th className="px-3 py-3 font-semibold">Start Date</th>
                    <th className="px-3 py-3 font-semibold">Renewal Date</th>
                    <th className="px-3 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {filteredTenants.map((tenant) => {
                    const selected = selectedTenantId === tenant.id;

                    return (
                      <tr
                        key={tenant.id}
                        onClick={() => selectTenant(tenant.id)}
                        className={`cursor-pointer transition-colors ${
                          selected
                            ? 'bg-purple-50'
                            : 'hover:bg-slate-50'
                        }`}
                      >

                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(tenant.id)}
                            onClick={e => e.stopPropagation()}
                            onChange={() => toggleSelected(tenant.id)}
                            className="accent-purple-600"
                          />
                        </td>

                        <td className="px-3 py-3 font-semibold text-slate-700">
                          {tenant.id}
                        </td>

                        <td className="px-3 py-3 font-semibold text-slate-900 whitespace-nowrap">
                          {tenant.name}
                        </td>

                        <td className="px-3 py-3">
                          <Badge className={`${productStyle(tenant.product)} border-0 whitespace-nowrap`}>
                            {tenant.product}
                          </Badge>
                        </td>

                        <td className="px-3 py-3 text-slate-600">
                          {tenant.plan}
                        </td>

                        <td className="px-3 py-3 font-medium">
                          {tenant.users}
                        </td>

                        <td className="px-3 py-3">
                          <Badge className={`${statusStyle(tenant.status)} border-0`}>
                            {tenant.status}
                          </Badge>
                        </td>

                        <td className="px-3 py-3 whitespace-nowrap text-slate-500">
                          {tenant.start}
                        </td>

                        <td className="px-3 py-3 whitespace-nowrap text-slate-500">
                          {tenant.renewal}
                        </td>

                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              title="View tenant"
                              onClick={e => {
                                e.stopPropagation();
                                selectTenant(tenant.id);
                              }}
                              className="text-[#6815df] hover:text-purple-900"
                            >
                              <Eye className="h-4 w-4" />
                            </button>

                            <button
                              title="Edit tenant"
                              onClick={e => {
                                e.stopPropagation();
                                selectTenant(tenant.id);
                              }}
                              className="text-slate-500 hover:text-purple-700"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>

                            <button
                              title="More actions"
                              onClick={e => {
                                e.stopPropagation();
                                selectTenant(tenant.id);
                              }}
                              className="text-slate-500 hover:text-purple-700"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>
                          </div>
                        </td>

                      </tr>
                    );
                  })}

                  {filteredTenants.length === 0 && (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-500">
                        <Search className="h-7 w-7 mx-auto mb-2 text-slate-300" />
                        No tenants found matching your filters.
                      </td>
                    </tr>
                  )}

                </tbody>
              </table>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-100 p-3 text-xs text-slate-500">
              <span>
                {selectedIds.length} tenant(s) selected
              </span>
              <span>Sample data · Pagination can be connected to your API</span>
            </div>

          </CardContent>
        </Card>

        {/* TENANT DETAILS */}

        <Card className="2xl:col-span-4 border-slate-200 shadow-sm">

          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-bold">
                Tenant Details
              </CardTitle>

              <Badge className={`${statusStyle(selectedTenant.status)} border-0`}>
                {selectedTenant.status}
              </Badge>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <div className="h-11 w-11 rounded-xl bg-purple-100 flex items-center justify-center text-purple-700">
                <Building2 className="h-6 w-6" />
              </div>

              <div className="min-w-0">
                <p className="font-bold text-sm text-slate-900">
                  {selectedTenant.name}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {selectedTenant.id}
                </p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">

            {/* DETAIL TABS */}

            <div className="flex gap-1 overflow-x-auto border-b border-slate-200">
              {DETAIL_TABS.map(tab => (
                <button
                  key={tab}
                  onClick={() => setDetailTab(tab)}
                  className={`whitespace-nowrap px-2.5 py-2 text-[11px] font-semibold border-b-2 transition-colors ${
                    detailTab === tab
                      ? 'border-purple-600 text-purple-700'
                      : 'border-transparent text-slate-500 hover:text-purple-700'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* OVERVIEW */}

            {detailTab === 'Overview' && (
              <div className="space-y-3 text-xs">

                {[
                  ['Tenant Name', selectedTenant.name],
                  ['Tenant ID', selectedTenant.id],
                  ['Domain', selectedTenant.domain],
                  ['Product(s)', `Pegatto ${selectedTenant.product}`],
                  ['Industry', selectedTenant.industry],
                  ['Plan', selectedTenant.plan],
                  ['Start Date', selectedTenant.start],
                  ['Renewal Date', selectedTenant.renewal],
                  ['Users (Active/Limit)', `${selectedTenant.users} / ${selectedTenant.userLimit}`],
                ].map(([key, value]) => (
                  <div
                    key={key}
                    className="flex justify-between gap-3 border-b border-slate-100 pb-2 last:border-0"
                  >
                    <span className="text-slate-500">{key}</span>
                    <span className="font-semibold text-slate-800 text-right break-all">
                      {value}
                    </span>
                  </div>
                ))}

                <div className="pt-1">
                  <div className="flex justify-between mb-2">
                    <span className="text-slate-500">Storage Used</span>
                    <span className="font-bold text-slate-800">
                      {selectedTenant.storage} GB / {selectedTenant.storageLimit} GB
                    </span>
                  </div>

                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-purple-600"
                      style={{
                        width: `${Math.min(100, (selectedTenant.storage / selectedTenant.storageLimit) * 100)}%`,
                      }}
                    />
                  </div>

                  <p className="text-right text-[10px] text-slate-500 mt-1">
                    {Math.round(selectedTenant.storage / selectedTenant.storageLimit * 100)}% utilized
                  </p>
                </div>

              </div>
            )}

            {/* PLAN AND LIMITS */}

            {detailTab === 'Plan & Limits' && (
              <div className="space-y-3 text-xs">

                <div className="rounded-xl bg-purple-50 p-3">
                  <p className="text-slate-500">Current Subscription Plan</p>
                  <p className="font-bold text-lg text-purple-800 mt-1">
                    {selectedTenant.plan}
                  </p>
                </div>

                {[
                  ['Total User Limit', `${selectedTenant.userLimit} users`],
                  ['Current Users', `${selectedTenant.users} users`],
                  ['Storage Limit', `${selectedTenant.storageLimit} GB`],
                  ['Storage Available', `${selectedTenant.storageLimit - selectedTenant.storage} GB`],
                  ['Billing Cycle', 'Annual'],
                  ['Renewal Date', selectedTenant.renewal],
                ].map(([key, value]) => (
                  <div key={key} className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">{key}</span>
                    <span className="font-semibold text-slate-800">{value}</span>
                  </div>
                ))}

              </div>
            )}

            {/* MODULES */}

            {detailTab === 'Modules' && (
              <div className="space-y-2 text-xs">

                {[
                  'Dashboard',
                  'User Management',
                  'Reports & Analytics',
                  'Access Management',
                  'Notifications',
                  'Document Management',
                ].map((module, index) => (
                  <div
                    key={module}
                    className="flex items-center justify-between rounded-lg border border-slate-100 p-3"
                  >
                    <span className="font-medium text-slate-700">{module}</span>
                    <Badge className={index < 4 ? 'bg-emerald-100 text-emerald-700 border-0' : 'bg-slate-100 text-slate-600 border-0'}>
                      {index < 4 ? 'Enabled' : 'Optional'}
                    </Badge>
                  </div>
                ))}

              </div>
            )}

            {/* USAGE */}

            {detailTab === 'Usage' && (
              <div className="space-y-4 text-xs">

                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-slate-500">User Utilization</span>
                    <span className="font-bold">{selectedTenant.users} / {selectedTenant.userLimit}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100">
                    <div
                      className="h-2 rounded-full bg-purple-600"
                      style={{ width: `${selectedTenant.users / selectedTenant.userLimit * 100}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-slate-500">Storage Utilization</span>
                    <span className="font-bold">{selectedTenant.storage} / {selectedTenant.storageLimit} GB</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100">
                    <div
                      className="h-2 rounded-full bg-sky-500"
                      style={{ width: `${selectedTenant.storage / selectedTenant.storageLimit * 100}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 space-y-2">
                  <p className="font-semibold text-slate-800">Usage Summary</p>
                  <p className="text-slate-500">API Calls: Sample data pending API integration</p>
                  <p className="text-slate-500">Records: Sample data pending API integration</p>
                </div>

              </div>
            )}

            {/* LIFECYCLE */}

            {detailTab === 'Lifecycle' && (
              <div className="space-y-3 text-xs">

                {[
                  ['Tenant Created', selectedTenant.start],
                  ['Subscription Activated', selectedTenant.start],
                  ['Last Status', selectedTenant.status],
                  ['Next Renewal', selectedTenant.renewal],
                ].map(([label, value]) => (
                  <div key={label} className="flex gap-3">
                    <div className="mt-1 h-2.5 w-2.5 rounded-full bg-purple-500" />
                    <div>
                      <p className="font-semibold text-slate-800">{label}</p>
                      <p className="text-slate-500 mt-1">{value}</p>
                    </div>
                  </div>
                ))}

              </div>
            )}

          </CardContent>
        </Card>

      </div>

      {/* ANALYTICS + QUICK ACTIONS */}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

        {/* TENANT GROWTH */}

        <Card className="lg:col-span-5 border-slate-200 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <ChartNoAxesCombined className="h-5 w-5 text-purple-600" />
              Tenant Growth Trend
            </CardTitle>
          </CardHeader>

          <CardContent>

            <div className="flex justify-end gap-4 text-[10px] mb-4">
              <span className="flex items-center gap-1 text-purple-700">
                <span className="h-2 w-2 rounded-full bg-purple-600" />
                Total Tenants
              </span>
              <span className="flex items-center gap-1 text-emerald-600">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Active Tenants
              </span>
            </div>

            <div className="relative h-52 flex items-end justify-around gap-2 border-b border-slate-200 px-2">

              {[0, 300, 600, 900, 1200].map(value => (
                <div
                  key={value}
                  className="absolute left-0 right-0 border-t border-dashed border-slate-100"
                  style={{ bottom: `${value / 1300 * 100}%` }}
                >
                  <span className="absolute -left-1 -top-4 text-[9px] text-slate-400">
                    {value}
                  </span>
                </div>
              ))}

              {GROWTH_DATA.map(item => (
                <div
                  key={item.month}
                  className="relative z-10 flex flex-1 h-full items-end justify-center gap-1"
                >
                  <div
                    title={`Total: ${item.total}`}
                    className="w-3 sm:w-5 rounded-t-sm bg-purple-500 hover:bg-purple-700 transition-colors"
                    style={{ height: `${item.total / 1300 * 100}%` }}
                  />

                  <div
                    title={`Active: ${item.active}`}
                    className="w-3 sm:w-5 rounded-t-sm bg-emerald-400 hover:bg-emerald-600 transition-colors"
                    style={{ height: `${item.active / 1300 * 100}%` }}
                  />

                  <span className="absolute -bottom-6 text-[10px] text-slate-500">
                    {item.month}
                  </span>
                </div>
              ))}

            </div>

            <div className="h-7" />

            <div className="flex justify-between items-center rounded-lg bg-purple-50 p-3">
              <span className="text-xs text-slate-600">Total tenant growth</span>
              <span className="flex items-center gap-1 text-sm font-bold text-emerald-600">
                <ArrowUpRight className="h-4 w-4" />
                +18.5%
              </span>
            </div>

          </CardContent>
        </Card>

        {/* TENANTS BY STATUS */}

        <Card className="lg:col-span-3 border-slate-200 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Tenants by Status</CardTitle>
          </CardHeader>

          <CardContent>

            <div className="flex flex-col items-center gap-5">

              <div
                className="relative h-40 w-40 rounded-full"
                style={{
                  background: 'conic-gradient(#16a34a 0% 67.5%, #0ea5e9 67.5% 79.2%, #8b5cf6 79.2% 96%, #f59e0b 96% 98.2%, #ef4444 98.2% 100%)',
                }}
              >
                <div className="absolute inset-5 rounded-full bg-white flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-slate-900">1,248</span>
                  <span className="text-xs text-slate-500">Tenants</span>
                </div>
              </div>

              <div className="w-full space-y-3">

                {[
                  { label: 'Active', value: '842 (67.5%)', color: 'bg-green-600' },
                  { label: 'Trial', value: '146 (11.7%)', color: 'bg-sky-500' },
                  { label: 'Paying', value: '210 (16.8%)', color: 'bg-violet-500' },
                  { label: 'Suspended', value: '28 (2.2%)', color: 'bg-amber-500' },
                  { label: 'Inactive', value: '22 (1.8%)', color: 'bg-red-500' },
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 text-slate-600">
                      <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                      {item.label}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {item.value}
                    </span>
                  </div>
                ))}

              </div>

            </div>

          </CardContent>
        </Card>

        {/* QUICK ACTIONS */}

        <Card className="lg:col-span-4 border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Activity className="h-5 w-5 text-purple-600" />
              Quick Actions
            </CardTitle>
          </CardHeader>

          <CardContent>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">

              <Link href="/system-admin/create-tenant" className="block">
                <button className="w-full h-24 rounded-xl border border-slate-200 bg-white hover:border-purple-400 hover:bg-purple-50 transition-all flex flex-col items-center justify-center gap-2 text-purple-700">
                  <Plus className="h-6 w-6" />
                  <span className="text-xs font-semibold">Create Tenant</span>
                </button>
              </Link>

              <button
                onClick={() => updateStatus('Active')}
                className="h-24 rounded-xl border border-slate-200 bg-white hover:border-purple-400 hover:bg-purple-50 transition-all flex flex-col items-center justify-center gap-2 text-purple-700"
              >
                <Check className="h-6 w-6" />
                <span className="text-xs font-semibold">Approve Tenant</span>
              </button>

              <button
                onClick={() => updateStatus('Suspended')}
                className="h-24 rounded-xl border border-slate-200 bg-white hover:border-amber-400 hover:bg-amber-50 transition-all flex flex-col items-center justify-center gap-2 text-amber-700"
              >
                <PauseCircle className="h-6 w-6" />
                <span className="text-xs font-semibold">Suspend Tenant</span>
              </button>

              <button
                onClick={() => updateStatus('Active')}
                className="h-24 rounded-xl border border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50 transition-all flex flex-col items-center justify-center gap-2 text-emerald-700"
              >
                <RotateCcw className="h-6 w-6" />
                <span className="text-xs font-semibold">Reactivate Tenant</span>
              </button>

              <button
                onClick={() => setDetailTab('Plan & Limits')}
                className="h-24 rounded-xl border border-slate-200 bg-white hover:border-purple-400 hover:bg-purple-50 transition-all flex flex-col items-center justify-center gap-2 text-purple-700"
              >
                <CreditCard className="h-6 w-6" />
                <span className="text-xs font-semibold">Change Plan</span>
              </button>

              <button
                onClick={() => setDetailTab('Usage')}
                className="h-24 rounded-xl border border-slate-200 bg-white hover:border-purple-400 hover:bg-purple-50 transition-all flex flex-col items-center justify-center gap-2 text-purple-700"
              >
                <BarChart3 className="h-6 w-6" />
                <span className="text-xs font-semibold">View Usage</span>
              </button>

            </div>

            <div className="mt-4 rounded-lg bg-purple-50 p-3">
              <p className="text-xs text-purple-800">
                Selected tenant:
                <span className="font-bold ml-1">{selectedTenant.name}</span>
              </p>
              <p className="text-[10px] text-purple-600 mt-1">
                Actions apply to the currently selected tenant.
              </p>
            </div>

          </CardContent>
        </Card>

      </div>

      {/* FOOTER */}

      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-200 pt-4 text-[11px] text-slate-400">
        <span>Pegatto System Administration · Tenant Management</span>
        <span>Sample dashboard data · Connect your backend APIs for live data</span>
      </div>

    </div>
  );
}
