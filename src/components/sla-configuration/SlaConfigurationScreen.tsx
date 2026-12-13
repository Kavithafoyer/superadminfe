'use client';

import React, { useState } from 'react';
import {
  Settings,
  Clock,
  Network,
  Calendar,
  CalendarDays,
  Target,
  Plus,
  SquarePen,
  Copy,
  Trash2,
  BarChart2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';

type SlaTab = 'SLA Policies' | 'SLA Rules' | 'Business Hours' | 'Holidays' | 'Escalation Matrix';

interface SlaPolicy {
  id: string;
  name: string;
  appliesTo: string;
  appliesType: 'All Products' | 'Specific Product' | 'Category' | 'Customer Type';
  priority: 'All' | 'Critical' | 'High' | 'Medium' | 'Low';
  ticketCategory: string;
  responseValue: string;
  responseUnit: 'Hours' | 'Minutes';
  resolutionValue: string;
  resolutionUnit: 'Hours' | 'Minutes';
  enableEscalation: boolean;
  escLevel1: string;
  escAfter1Value: string;
  escAfter1Unit: 'Hours' | 'Minutes';
  escLevel2: string;
  escAfter2Value: string;
  escAfter2Unit: 'Hours' | 'Minutes';
  active: boolean;
}

const INITIAL_POLICIES: SlaPolicy[] = [
  {
    id: 'sla-1',
    name: 'Standard Support',
    appliesTo: 'All Products',
    appliesType: 'All Products',
    priority: 'All',
    ticketCategory: 'All Categories',
    responseValue: '4',
    responseUnit: 'Hours',
    resolutionValue: '24',
    resolutionUnit: 'Hours',
    enableEscalation: true,
    escLevel1: 'L2 – Technical',
    escAfter1Value: '8',
    escAfter1Unit: 'Hours',
    escLevel2: 'Manager – Support',
    escAfter2Value: '16',
    escAfter2Unit: 'Hours',
    active: true,
  },
  {
    id: 'sla-2',
    name: 'High Priority',
    appliesTo: 'All Products',
    appliesType: 'All Products',
    priority: 'High',
    ticketCategory: 'All Categories',
    responseValue: '1',
    responseUnit: 'Hours',
    resolutionValue: '8',
    resolutionUnit: 'Hours',
    enableEscalation: true,
    escLevel1: 'L2 – Technical',
    escAfter1Value: '4',
    escAfter1Unit: 'Hours',
    escLevel2: 'Manager – Support',
    escAfter2Value: '8',
    escAfter2Unit: 'Hours',
    active: true,
  },
  {
    id: 'sla-3',
    name: 'Education – Admission',
    appliesTo: 'Education',
    appliesType: 'Specific Product',
    priority: 'Medium',
    ticketCategory: 'Product Support',
    responseValue: '2',
    responseUnit: 'Hours',
    resolutionValue: '16',
    resolutionUnit: 'Hours',
    enableEscalation: true,
    escLevel1: 'L2 – Technical',
    escAfter1Value: '6',
    escAfter1Unit: 'Hours',
    escLevel2: 'Manager – Support',
    escAfter2Value: '12',
    escAfter2Unit: 'Hours',
    active: true,
  },
  {
    id: 'sla-4',
    name: 'Partner Support',
    appliesTo: 'Partners',
    appliesType: 'Customer Type',
    priority: 'Medium',
    ticketCategory: 'All Categories',
    responseValue: '4',
    responseUnit: 'Hours',
    resolutionValue: '24',
    resolutionUnit: 'Hours',
    enableEscalation: true,
    escLevel1: 'L2 – Senior Support',
    escAfter1Value: '8',
    escAfter1Unit: 'Hours',
    escLevel2: 'Manager – Support',
    escAfter2Value: '16',
    escAfter2Unit: 'Hours',
    active: true,
  },
  {
    id: 'sla-5',
    name: 'Critical Incident',
    appliesTo: 'All Products',
    appliesType: 'All Products',
    priority: 'Critical',
    ticketCategory: 'Technical Issue',
    responseValue: '15',
    responseUnit: 'Minutes',
    resolutionValue: '4',
    resolutionUnit: 'Hours',
    enableEscalation: true,
    escLevel1: 'L2 – Technical',
    escAfter1Value: '1',
    escAfter1Unit: 'Hours',
    escLevel2: 'Manager – Support',
    escAfter2Value: '2',
    escAfter2Unit: 'Hours',
    active: true,
  },
];

const PRIORITY_MATRIX = [
  {
    priority: 'Critical',
    badge: 'bg-purple-100 text-[#6222cc]',
    response: '15 min',
    resolution: '4 hrs',
    esc1: '1 hr (→ L2)',
    esc2: '2 hrs (→ Manager)',
  },
  {
    priority: 'High',
    badge: 'bg-rose-100 text-rose-700',
    response: '1 hr',
    resolution: '8 hrs',
    esc1: '4 hrs (→ L2)',
    esc2: '8 hrs (→ Manager)',
  },
  {
    priority: 'Medium',
    badge: 'bg-amber-100 text-amber-700',
    response: '2 hrs',
    resolution: '16 hrs',
    esc1: '8 hrs (→ L2)',
    esc2: '16 hrs (→ Manager)',
  },
  {
    priority: 'Low',
    badge: 'bg-emerald-100 text-emerald-700',
    response: '4 hrs',
    resolution: '24 hrs',
    esc1: '12 hrs (→ L2)',
    esc2: '24 hrs (→ Manager)',
  },
];

const BUSINESS_HOURS = [
  { day: 'Monday – Friday', hours: '09:00 AM – 06:30 PM IST', enabled: true },
  { day: 'Saturday', hours: '10:00 AM – 02:00 PM IST', enabled: true },
  { day: 'Sunday', hours: 'Closed (Critical 24/7 On-Call)', enabled: false },
];

const HOLIDAYS = [
  { date: '26 Jan 2026', name: 'Republic Day', region: 'India (All Tenants)' },
  { date: '15 Aug 2026', name: 'Independence Day', region: 'India (All Tenants)' },
  { date: '02 Oct 2026', name: 'Gandhi Jayanti', region: 'India (All Tenants)' },
  { date: '25 Dec 2026', name: 'Christmas Day', region: 'Global' },
];

function formatDuration(val: string, unit: 'Hours' | 'Minutes') {
  const num = Number(val) || 0;
  if (unit === 'Minutes') return `${num} min`;
  return num === 1 ? '1 hr' : `${num} hrs`;
}

function getPriorityBadge(priority: SlaPolicy['priority']) {
  switch (priority) {
    case 'Critical':
      return 'bg-purple-100 text-[#6222cc]';
    case 'High':
      return 'bg-rose-100 text-rose-700';
    case 'Medium':
      return 'bg-amber-100 text-amber-700';
    case 'Low':
      return 'bg-emerald-100 text-emerald-700';
    case 'All':
    default:
      return 'bg-blue-100 text-blue-700';
  }
}

export function SlaConfigurationScreen() {
  const [activeTab, setActiveTab] = useState<SlaTab>('SLA Policies');
  const [policies, setPolicies] = useState<SlaPolicy[]>(INITIAL_POLICIES);
  const [editingId, setEditingId] = useState<string | null>(INITIAL_POLICIES[1].id);
  const [deleteTarget, setDeleteTarget] = useState<SlaPolicy | null>(null);

  const [form, setForm] = useState<Omit<SlaPolicy, 'id'>>({
    name: INITIAL_POLICIES[1].name,
    appliesTo: INITIAL_POLICIES[1].appliesTo,
    appliesType: INITIAL_POLICIES[1].appliesType,
    priority: INITIAL_POLICIES[1].priority,
    ticketCategory: INITIAL_POLICIES[1].ticketCategory,
    responseValue: INITIAL_POLICIES[1].responseValue,
    responseUnit: INITIAL_POLICIES[1].responseUnit,
    resolutionValue: INITIAL_POLICIES[1].resolutionValue,
    resolutionUnit: INITIAL_POLICIES[1].resolutionUnit,
    enableEscalation: INITIAL_POLICIES[1].enableEscalation,
    escLevel1: INITIAL_POLICIES[1].escLevel1,
    escAfter1Value: INITIAL_POLICIES[1].escAfter1Value,
    escAfter1Unit: INITIAL_POLICIES[1].escAfter1Unit,
    escLevel2: INITIAL_POLICIES[1].escLevel2,
    escAfter2Value: INITIAL_POLICIES[1].escAfter2Value,
    escAfter2Unit: INITIAL_POLICIES[1].escAfter2Unit,
    active: INITIAL_POLICIES[1].active,
  });

  const loadPolicyIntoForm = (p: SlaPolicy) => {
    setEditingId(p.id);
    const { id: _id, ...rest } = p;
    setForm(rest);
  };

  const resetFormForCreate = () => {
    setEditingId(null);
    setForm({
      name: '',
      appliesTo: 'All Products',
      appliesType: 'All Products',
      priority: 'High',
      ticketCategory: 'All Categories',
      responseValue: '1',
      responseUnit: 'Hours',
      resolutionValue: '8',
      resolutionUnit: 'Hours',
      enableEscalation: true,
      escLevel1: 'L2 – Technical',
      escAfter1Value: '4',
      escAfter1Unit: 'Hours',
      escLevel2: 'Manager – Support',
      escAfter2Value: '8',
      escAfter2Unit: 'Hours',
      active: true,
    });
  };

  const handleSavePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('SLA Policy Name is required');
      return;
    }

    const appliesLabel =
      form.appliesType === 'All Products'
        ? 'All Products'
        : form.appliesType === 'Customer Type'
          ? 'Partners'
          : form.appliesType === 'Specific Product'
            ? 'Education'
            : form.ticketCategory === 'All Categories'
              ? 'All Categories'
              : form.ticketCategory;

    if (editingId) {
      setPolicies((prev) =>
        prev.map((p) =>
          p.id === editingId ? { id: editingId, ...form, name: form.name.trim(), appliesTo: appliesLabel } : p
        )
      );
      toast.success(`Updated SLA policy "${form.name.trim()}"`);
    } else {
      const created: SlaPolicy = {
        id: `sla-${Date.now()}`,
        ...form,
        name: form.name.trim(),
        appliesTo: appliesLabel,
      };
      setPolicies((prev) => [...prev, created]);
      setEditingId(created.id);
      toast.success(`Created SLA policy "${created.name}"`);
    }
  };

  const handleDuplicate = (p: SlaPolicy) => {
    const copy: SlaPolicy = {
      ...p,
      id: `sla-${Date.now()}`,
      name: `${p.name} (Copy)`,
    };
    setPolicies((prev) => [...prev, copy]);
    toast.success(`Duplicated "${p.name}"`);
  };

  const handleToggleActive = (id: string) => {
    setPolicies((prev) =>
      prev.map((p) => (p.id === id ? { ...p, active: !p.active } : p))
    );
    if (editingId === id) {
      setForm((f) => ({ ...f, active: !f.active }));
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full pb-8">
      {/* 1. Header */}
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] dark:bg-purple-950/60 text-[#6222cc] flex items-center justify-center shrink-0">
          <Settings className="h-5 w-5 stroke-[2.2]" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            SLA Configuration
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Define and manage Service Level Agreements (SLA) for ticket resolution and escalation.
          </p>
        </div>
      </div>

      {/* 2. Tabs Strip */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-0">
        {(
          [
            { key: 'SLA Policies', icon: <Clock className="h-4 w-4 text-[#6222cc]" /> },
            { key: 'SLA Rules', icon: <Network className="h-4 w-4 text-slate-600" /> },
            { key: 'Business Hours', icon: <Calendar className="h-4 w-4 text-slate-600" /> },
            { key: 'Holidays', icon: <CalendarDays className="h-4 w-4 text-slate-600" /> },
            { key: 'Escalation Matrix', icon: <Network className="h-4 w-4 text-slate-600" /> },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 text-xs rounded-t-lg border border-b-0 transition-all cursor-pointer whitespace-nowrap',
                isActive
                  ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-[#6222cc] font-bold border-b-2 border-b-[#6222cc] -mb-px shadow-2xs'
                  : 'bg-slate-50/80 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800/80 text-slate-700 dark:text-slate-300 font-semibold hover:bg-white'
              )}
            >
              {tab.icon}
              <span>{tab.key}</span>
            </button>
          );
        })}
      </div>

      {/* 3. Tab Content */}
      {activeTab === 'SLA Policies' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column (7 cols): SLA Policies Table + Priority-wise SLA Matrix */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {/* SLA Policies Card */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-[#6222cc]" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    SLA Policies
                  </h2>
                </div>
                <Button
                  type="button"
                  onClick={resetFormForCreate}
                  className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs px-3.5 h-8 rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create SLA Policy
                </Button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
                    <tr>
                      <th className="p-3 font-bold">#</th>
                      <th className="p-3 font-bold">SLA Policy Name</th>
                      <th className="p-3 font-bold">Applies To</th>
                      <th className="p-3 font-bold">Priority</th>
                      <th className="p-3 font-bold">Response Time</th>
                      <th className="p-3 font-bold">Resolution Time</th>
                      <th className="p-3 font-bold">Escalation</th>
                      <th className="p-3 font-bold">Status</th>
                      <th className="p-3 font-bold text-center whitespace-nowrap min-w-[96px]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {policies.map((p, idx) => {
                      const isSelected = editingId === p.id;
                      return (
                        <tr
                          key={p.id}
                          onClick={() => loadPolicyIntoForm(p)}
                          className={cn(
                            'hover:bg-purple-50/30 dark:hover:bg-purple-950/20 cursor-pointer transition-colors',
                            isSelected && 'bg-[#f6f2fe] dark:bg-purple-950/30'
                          )}
                        >
                          <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">
                            {idx + 1}
                          </td>
                          <td className="p-3 font-bold text-[#6222cc] whitespace-nowrap">
                            {p.name}
                          </td>
                          <td className="p-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {p.appliesTo}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <span
                              className={cn(
                                'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                                getPriorityBadge(p.priority)
                              )}
                            >
                              {p.priority}
                            </span>
                          </td>
                          <td className="p-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {formatDuration(p.responseValue, p.responseUnit)}
                          </td>
                          <td className="p-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {formatDuration(p.resolutionValue, p.resolutionUnit)}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <span
                              className={cn(
                                'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                                p.enableEscalation
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-slate-100 text-slate-600'
                              )}
                            >
                              {p.enableEscalation ? 'Yes' : 'No'}
                            </span>
                          </td>
                          <td className="p-3" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={p.active}
                              onClick={() => handleToggleActive(p.id)}
                              className={cn(
                                'w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer flex items-center',
                                p.active ? 'bg-[#6222cc] justify-end' : 'bg-slate-300 justify-start'
                              )}
                            >
                              <span className="w-4 h-4 rounded-full bg-white shadow-2xs" />
                            </button>
                          </td>
                          <td className="p-3 text-center whitespace-nowrap min-w-[96px]" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => loadPolicyIntoForm(p)}
                                title="Edit Policy"
                                className="p-1 rounded-md text-slate-900 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 cursor-pointer shrink-0"
                              >
                                <SquarePen className="h-4 w-4 stroke-[2.2] shrink-0" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicate(p)}
                                title="Duplicate Policy"
                                className="p-1 rounded-md text-slate-900 dark:text-slate-100 hover:text-[#6222cc] hover:bg-slate-100 cursor-pointer shrink-0"
                              >
                                <Copy className="h-4 w-4 stroke-[2.2] shrink-0" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(p)}
                                title="Delete Policy"
                                className="p-1 rounded-md text-slate-900 dark:text-slate-100 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                              >
                                <Trash2 className="h-4 w-4 stroke-[2.2] shrink-0" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Priority-wise SLA Matrix Card */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                <BarChart2 className="h-4 w-4 text-[#6222cc]" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Priority-wise SLA Matrix
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
                    <tr>
                      <th className="p-3 font-bold">Priority</th>
                      <th className="p-3 font-bold">Initial Response</th>
                      <th className="p-3 font-bold">Resolution Time</th>
                      <th className="p-3 font-bold">Escalation Level 1 (After)</th>
                      <th className="p-3 font-bold">Escalation Level 2 (After)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {PRIORITY_MATRIX.map((row) => (
                      <tr key={row.priority} className="hover:bg-purple-50/20">
                        <td className="p-3">
                          <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold', row.badge)}>
                            {row.priority}
                          </span>
                        </td>
                        <td className="p-3 font-medium text-slate-800 dark:text-slate-200">{row.response}</td>
                        <td className="p-3 font-medium text-slate-800 dark:text-slate-200">{row.resolution}</td>
                        <td className="p-3 font-medium text-slate-800 dark:text-slate-200">{row.esc1}</td>
                        <td className="p-3 font-medium text-slate-800 dark:text-slate-200">{row.esc2}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column (5 cols): Add / Edit SLA Policy Form */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
              <SquarePen className="h-4 w-4 text-[#6222cc]" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Add / Edit SLA Policy
              </h2>
            </div>

            <form onSubmit={handleSavePolicy} className="p-5 space-y-4 text-xs">
              <div className="flex items-end justify-between gap-3">
                <div className="flex-1">
                  <label className="block font-semibold text-slate-800 dark:text-slate-200 mb-1">
                    SLA Policy Name <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. High Priority"
                    className="h-9 text-xs"
                    required
                  />
                </div>
                <div className="flex flex-col items-end gap-1 pb-1">
                  <span className="text-[11px] font-semibold text-slate-600">Status</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={form.active}
                      onClick={() => setForm((f) => ({ ...f, active: !f.active }))}
                      className={cn(
                        'w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer flex items-center',
                        form.active ? 'bg-[#6222cc] justify-end' : 'bg-slate-300 justify-start'
                      )}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-2xs" />
                    </button>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {form.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                  Applies To <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap items-center gap-4">
                  {(
                    ['All Products', 'Specific Product', 'Category', 'Customer Type'] as const
                  ).map((opt) => (
                    <label
                      key={opt}
                      className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="appliesType"
                        checked={form.appliesType === opt}
                        onChange={() => setForm((f) => ({ ...f, appliesType: opt }))}
                        className="accent-[#6222cc]"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-800 dark:text-slate-200 mb-1">
                    Priority <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, priority: e.target.value as SlaPolicy['priority'] }))
                    }
                    className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
                  >
                    <option value="All">All</option>
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 dark:text-slate-200 mb-1">
                    Ticket Category
                  </label>
                  <select
                    value={form.ticketCategory}
                    onChange={(e) => setForm((f) => ({ ...f, ticketCategory: e.target.value }))}
                    className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
                  >
                    <option value="All Categories">All Categories</option>
                    <option value="Product Support">Product Support</option>
                    <option value="Implementation">Implementation</option>
                    <option value="Billing & Payments">Billing &amp; Payments</option>
                    <option value="Technical Issue">Technical Issue</option>
                  </select>
                </div>
              </div>

              {/* Time Targets Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#f5f2ff] dark:bg-purple-950/40 text-slate-900 dark:text-slate-100 font-bold">
                  <Clock className="h-3.5 w-3.5 text-[#6222cc]" />
                  <span>Time Targets</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-800 dark:text-slate-200 mb-1">
                      Initial Response Time <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        min={1}
                        value={form.responseValue}
                        onChange={(e) => setForm((f) => ({ ...f, responseValue: e.target.value }))}
                        className="h-9 text-xs w-20"
                      />
                      <select
                        value={form.responseUnit}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            responseUnit: e.target.value as 'Hours' | 'Minutes',
                          }))
                        }
                        className="flex-1 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                      >
                        <option value="Hours">Hours</option>
                        <option value="Minutes">Minutes</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-800 dark:text-slate-200 mb-1">
                      Resolution Time <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        min={1}
                        value={form.resolutionValue}
                        onChange={(e) => setForm((f) => ({ ...f, resolutionValue: e.target.value }))}
                        className="h-9 text-xs w-20"
                      />
                      <select
                        value={form.resolutionUnit}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            resolutionUnit: e.target.value as 'Hours' | 'Minutes',
                          }))
                        }
                        className="flex-1 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                      >
                        <option value="Hours">Hours</option>
                        <option value="Minutes">Minutes</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Escalation Settings Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#f5f2ff] dark:bg-purple-950/40">
                  <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
                    <Network className="h-3.5 w-3.5 text-[#6222cc]" />
                    <span>Escalation Settings</span>
                  </div>
                  <label className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.enableEscalation}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, enableEscalation: e.target.checked }))
                      }
                      className="accent-[#6222cc] rounded"
                    />
                    <span>Enable Escalation</span>
                  </label>
                </div>

                {form.enableEscalation && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-12 gap-2.5 items-end">
                      <div className="col-span-6">
                        <label className="block font-semibold text-slate-800 dark:text-slate-200 mb-1">
                          Escalation Level 1 <span className="text-rose-500">*</span>
                        </label>
                        <select
                          value={form.escLevel1}
                          onChange={(e) => setForm((f) => ({ ...f, escLevel1: e.target.value }))}
                          className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                        >
                          <option value="L2 – Technical">L2 – Technical</option>
                          <option value="L2 – Senior Support">L2 – Senior Support</option>
                          <option value="Team Lead – Support">Team Lead – Support</option>
                        </select>
                      </div>
                      <div className="col-span-3">
                        <label className="block font-semibold text-slate-800 dark:text-slate-200 mb-1">
                          Escalate After
                        </label>
                        <Input
                          type="number"
                          min={1}
                          value={form.escAfter1Value}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, escAfter1Value: e.target.value }))
                          }
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="col-span-3">
                        <select
                          value={form.escAfter1Unit}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              escAfter1Unit: e.target.value as 'Hours' | 'Minutes',
                            }))
                          }
                          className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs"
                        >
                          <option value="Hours">Hours</option>
                          <option value="Minutes">Minutes</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-2.5 items-end">
                      <div className="col-span-6">
                        <label className="block font-semibold text-slate-800 dark:text-slate-200 mb-1">
                          Escalation Level 2 <span className="text-rose-500">*</span>
                        </label>
                        <select
                          value={form.escLevel2}
                          onChange={(e) => setForm((f) => ({ ...f, escLevel2: e.target.value }))}
                          className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                        >
                          <option value="Manager – Support">Manager – Support</option>
                          <option value="VP – Support">VP – Support</option>
                          <option value="Project Head">Project Head</option>
                        </select>
                      </div>
                      <div className="col-span-3">
                        <label className="block font-semibold text-slate-800 dark:text-slate-200 mb-1">
                          Escalate After
                        </label>
                        <Input
                          type="number"
                          min={1}
                          value={form.escAfter2Value}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, escAfter2Value: e.target.value }))
                          }
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="col-span-3">
                        <select
                          value={form.escAfter2Unit}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              escAfter2Unit: e.target.value as 'Hours' | 'Minutes',
                            }))
                          }
                          className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs"
                        >
                          <option value="Hours">Hours</option>
                          <option value="Minutes">Minutes</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetFormForCreate}
                  className="h-9 px-4 text-xs cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="h-9 px-5 text-xs font-semibold bg-[#6222cc] hover:bg-[#5219b0] text-white cursor-pointer"
                >
                  Save Policy
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'SLA Rules' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Active SLA Routing Rules</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {policies.map((p, i) => (
              <div key={p.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900 dark:text-slate-100">
                    {i + 1}. {p.name}
                  </p>
                  <p className="text-slate-500">
                    Applies to {p.appliesTo} • Priority: {p.priority} • Response:{' '}
                    {formatDuration(p.responseValue, p.responseUnit)} / Resolution:{' '}
                    {formatDuration(p.resolutionValue, p.resolutionUnit)}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full font-semibold bg-emerald-100 text-emerald-700">
                  {p.active ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'Business Hours' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Support Business Hours</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {BUSINESS_HOURS.map((bh) => (
              <div key={bh.day} className="py-3 flex items-center justify-between">
                <span className="font-bold text-slate-900 dark:text-slate-100">{bh.day}</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">{bh.hours}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'Holidays' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">SLA Holiday Calendar</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {HOLIDAYS.map((h) => (
              <div key={h.date} className="py-3 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900 dark:text-slate-100">{h.name}</p>
                  <p className="text-slate-500">{h.region}</p>
                </div>
                <span className="font-semibold text-[#6222cc]">{h.date}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'Escalation Matrix' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <BarChart2 className="h-4 w-4 text-[#6222cc]" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Priority-wise SLA &amp; Escalation Matrix
            </h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
              <tr>
                <th className="p-3 font-bold">Priority</th>
                <th className="p-3 font-bold">Initial Response</th>
                <th className="p-3 font-bold">Resolution Time</th>
                <th className="p-3 font-bold">Escalation Level 1</th>
                <th className="p-3 font-bold">Escalation Level 2</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {PRIORITY_MATRIX.map((row) => (
                <tr key={row.priority}>
                  <td className="p-3">
                    <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold', row.badge)}>
                      {row.priority}
                    </span>
                  </td>
                  <td className="p-3 font-medium">{row.response}</td>
                  <td className="p-3 font-medium">{row.resolution}</td>
                  <td className="p-3 font-medium">{row.esc1}</td>
                  <td className="p-3 font-medium">{row.esc2}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          setPolicies((prev) => prev.filter((p) => p.id !== deleteTarget.id));
          if (editingId === deleteTarget.id) resetFormForCreate();
          toast.success(`Deleted SLA policy "${deleteTarget.name}"`);
          setDeleteTarget(null);
        }}
        title="Delete SLA Policy"
        description={`Are you sure you want to delete SLA policy "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
