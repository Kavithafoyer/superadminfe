'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Database,
  FileText,
  Flag,
  Layers,
  Lock,
  Palette,
  Plus,
  Search,
  Settings,
  Shield,
  Sliders,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { StatusPill, ToggleSwitch } from '@/components/integrations/IntegrationShared';
import { MasterKpiCard, SettingsMasterHeader } from './SettingsMasterShared';

type PlatformTab =
  | 'general'
  | 'tenant'
  | 'modules'
  | 'plans'
  | 'branding'
  | 'data-retention'
  | 'notifications'
  | 'security'
  | 'feature-flags';

type PolicySubTab = 'details' | 'scope' | 'retention' | 'post-action' | 'review';

interface RetentionPolicyItem {
  id: string;
  name: string;
  module: string;
  dataType: string;
  retentionValue: number;
  retentionUnit: 'Years' | 'Months' | 'Days';
  active: boolean;
  description: string;
  basis: string;
  keepBackup: boolean;
  backupDays: number;
  postAction: 'Delete Permanently' | 'Archive (Read-Only)' | 'Anonymize (Mask PII)' | 'Export & Then Delete';
  scopes: string[];
}

const PLATFORM_TABS: Array<{ id: PlatformTab; label: string; icon: React.ElementType }> = [
  { id: 'general', label: 'General Settings', icon: Settings },
  { id: 'tenant', label: 'Tenant Settings', icon: Sliders },
  { id: 'modules', label: 'Modules', icon: Layers },
  { id: 'plans', label: 'Plans & Pricing', icon: FileText },
  { id: 'branding', label: 'Branding', icon: Palette },
  { id: 'data-retention', label: 'Data Retention', icon: Database },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'feature-flags', label: 'Global Feature Flags', icon: Flag },
];

const INITIAL_POLICIES: RetentionPolicyItem[] = [
  {
    id: 'pol-1',
    name: 'Student Records',
    module: 'Education',
    dataType: 'Student',
    retentionValue: 7,
    retentionUnit: 'Years',
    active: true,
    description: 'Retain student master, academic, attendance and performance data for 7 years as per education regulations.',
    basis: 'From Last Activity Date',
    keepBackup: true,
    backupDays: 30,
    postAction: 'Delete Permanently',
    scopes: [
      'Student Master (Profile, Enrollment, Status)',
      'Academic Records (Marks, Results, Grade)',
      'Attendance Records',
      'Fees & Payments',
    ],
  },
  {
    id: 'pol-2',
    name: 'Admission Documents',
    module: 'Education',
    dataType: 'Documents',
    retentionValue: 5,
    retentionUnit: 'Years',
    active: true,
    description: 'Retain scanned admission and verification documents for 5 years.',
    basis: 'From Creation Date',
    keepBackup: true,
    backupDays: 30,
    postAction: 'Archive (Read-Only)',
    scopes: ['Admission Forms', 'ID Proofs'],
  },
  {
    id: 'pol-3',
    name: 'Employee HR Data',
    module: 'People (HRMS)',
    dataType: 'Employee',
    retentionValue: 7,
    retentionUnit: 'Years',
    active: true,
    description: 'Retain employee lifecycle and compliance records for 7 years post-exit.',
    basis: 'From Exit Date',
    keepBackup: true,
    backupDays: 30,
    postAction: 'Archive (Read-Only)',
    scopes: ['Employee Profile', 'Contracts'],
  },
  {
    id: 'pol-4',
    name: 'Payroll & Statutory',
    module: 'People (HRMS)',
    dataType: 'Payroll',
    retentionValue: 8,
    retentionUnit: 'Years',
    active: true,
    description: 'Statutory payroll, PF, TDS and payslip records.',
    basis: 'From Financial Year End',
    keepBackup: true,
    backupDays: 60,
    postAction: 'Export & Then Delete',
    scopes: ['Payslips', 'Tax Filings'],
  },
  {
    id: 'pol-5',
    name: 'CRM Lead & Activity',
    module: 'CRM',
    dataType: 'Leads & Activities',
    retentionValue: 3,
    retentionUnit: 'Years',
    active: true,
    description: 'Inactive leads and call/email activity logs.',
    basis: 'From Last Activity Date',
    keepBackup: false,
    backupDays: 15,
    postAction: 'Anonymize (Mask PII)',
    scopes: ['Lead Master', 'Call Logs'],
  },
  {
    id: 'pol-6',
    name: 'Project Data',
    module: 'IT',
    dataType: 'Projects',
    retentionValue: 5,
    retentionUnit: 'Years',
    active: true,
    description: 'Completed project deliverables and timesheets.',
    basis: 'From Completion Date',
    keepBackup: true,
    backupDays: 30,
    postAction: 'Archive (Read-Only)',
    scopes: ['Tasks', 'Timesheets'],
  },
  {
    id: 'pol-7',
    name: 'System Audit Logs',
    module: 'Platform',
    dataType: 'Logs',
    retentionValue: 1,
    retentionUnit: 'Years',
    active: true,
    description: 'Security and admin audit trail logs.',
    basis: 'From Event Timestamp',
    keepBackup: false,
    backupDays: 7,
    postAction: 'Delete Permanently',
    scopes: ['Auth Logs', 'API Audit Logs'],
  },
];

const ALL_SCOPES = [
  'Student Master (Profile, Enrollment, Status)',
  'Academic Records (Marks, Results, Grade)',
  'Attendance Records',
  'Fees & Payments',
  'Communication & Activity Logs',
];

export function DataRetentionPoliciesScreen() {
  const [platformTab, setPlatformTab] = useState<PlatformTab>('data-retention');
  const [policies, setPolicies] = useState<RetentionPolicyItem[]>(INITIAL_POLICIES);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_POLICIES[0].id);
  const [subTab, setSubTab] = useState<PolicySubTab>('details');
  const [searchQuery, setSearchQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const selectedPolicy =
    policies.find((p) => p.id === selectedId) ?? policies[0];
  const [draft, setDraft] = useState<RetentionPolicyItem>(INITIAL_POLICIES[0]);

  const handleSelectPolicy = (pol: RetentionPolicyItem) => {
    setSelectedId(pol.id);
    setDraft(pol);
  };

  const filteredPolicies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return policies.filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.module.toLowerCase().includes(q) ||
        p.dataType.toLowerCase().includes(q);
      const matchModule = moduleFilter === 'All' || p.module === moduleFilter;
      const matchStatus =
        statusFilter === 'All' ||
        (statusFilter === 'Active' ? p.active : !p.active);
      return matchSearch && matchModule && matchStatus;
    });
  }, [policies, searchQuery, moduleFilter, statusFilter]);

  const handleCreatePolicy = () => {
    const created: RetentionPolicyItem = {
      id: `pol-${Date.now()}`,
      name: 'New Retention Policy',
      module: 'Platform',
      dataType: 'General',
      retentionValue: 3,
      retentionUnit: 'Years',
      active: true,
      description: 'Custom data retention policy.',
      basis: 'From Last Activity Date',
      keepBackup: true,
      backupDays: 30,
      postAction: 'Archive (Read-Only)',
      scopes: ['Student Master (Profile, Enrollment, Status)'],
    };
    setPolicies((prev) => [created, ...prev]);
    handleSelectPolicy(created);
    toast.success('New retention policy created. Edit details on the right.');
  };

  const handleSavePolicy = () => {
    setPolicies((prev) =>
      prev.map((p) => (p.id === draft.id ? draft : p))
    );
    toast.success(`Retention policy "${draft.name}" saved.`);
  };

  return (
    <div className="space-y-5 pb-8">
      <SettingsMasterHeader
        breadcrumbs={['Platform Configuration', 'Data Retention Policies']}
        icon={Database}
        title="Data Retention Policies"
        subtitle="Define how long data is retained, archived, or deleted to meet business, regulatory, and compliance requirements."
      />

      {/* Top Platform Configuration Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {PLATFORM_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = platformTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPlatformTab(tab.id)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer',
                active
                  ? 'bg-gradient-to-r from-[#6222cc] to-[#7c3aed] text-white border-transparent shadow-md shadow-indigo-500/20'
                  : 'bg-white text-slate-600 border-slate-200/80 shadow-2xs hover:bg-slate-50'
              )}
            >
              <Icon className={cn('h-3.5 w-3.5', active ? 'text-white' : 'text-[#6222cc]')} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 5 Pastel KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <MasterKpiCard icon={Database} value={12} label="Retention Policies" tone="purple" />
        <MasterKpiCard icon={CheckCircle2} value={10} label="Active Policies" tone="green" />
        <MasterKpiCard icon={Clock} value={1} label="Expiring (30 Days)" tone="amber" />
        <MasterKpiCard icon={AlertTriangle} value={1} label="Non-Compliant" tone="rose" />
        <MasterKpiCard icon={Lock} value={4} label="Archived Policies" tone="sky" />
      </div>

      {platformTab === 'data-retention' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Panel: Retention Policies List */}
          <Card className="xl:col-span-7 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Database className="h-4 w-4 text-[#6222cc]" />
                Retention Policies ({policies.length})
              </CardTitle>
              <Button
                type="button"
                size="sm"
                onClick={handleCreatePolicy}
                className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Create Policy
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search policy by name, module or data type..."
                  className="pl-8 h-8 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={moduleFilter}
                  onChange={(e) => setModuleFilter(e.target.value)}
                  className="h-8 rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  <option value="All">Module: All</option>
                  <option value="Education">Education</option>
                  <option value="People (HRMS)">People (HRMS)</option>
                  <option value="CRM">CRM</option>
                  <option value="IT">IT</option>
                  <option value="Platform">Platform</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-8 rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  <option value="All">Status: All</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-2 px-2">Policy Name</th>
                      <th className="py-2 px-2">Module / Data Type</th>
                      <th className="py-2 px-2">Retention</th>
                      <th className="py-2 px-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPolicies.map((pol) => {
                      const isSelected = pol.id === selectedPolicy.id;
                      return (
                        <tr
                          key={pol.id}
                          onClick={() => handleSelectPolicy(pol)}
                          className={cn(
                            'cursor-pointer transition-colors',
                            isSelected ? 'bg-purple-50/70' : 'hover:bg-slate-50/70'
                          )}
                        >
                          <td className="py-2.5 px-2 font-semibold text-slate-900">
                            {pol.name}
                          </td>
                          <td className="py-2.5 px-2 text-slate-600">
                            {pol.module} / {pol.dataType}
                          </td>
                          <td className="py-2.5 px-2 font-medium text-slate-700 whitespace-nowrap">
                            {pol.retentionValue} {pol.retentionUnit}
                          </td>
                          <td className="py-2.5 px-2">
                            <StatusPill
                              active={pol.active}
                              activeLabel="Active"
                              inactiveLabel="Inactive"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Right Panel: Edit Retention Policy */}
          <Card className="xl:col-span-5 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-bold text-slate-900">
                Edit Retention Policy - {draft.name}
              </CardTitle>
              <div className="flex items-center gap-2">
                <ToggleSwitch
                  checked={draft.active}
                  onChange={(val) => setDraft((prev) => ({ ...prev, active: val }))}
                  ariaLabel="Policy Active Status"
                />
                <span className="text-xs font-semibold text-slate-700">
                  {draft.active ? 'Active' : 'Inactive'}
                </span>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Sub-tabs */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {(
                  [
                    { id: 'details', label: 'Policy Details' },
                    { id: 'scope', label: 'Scope & Data' },
                    { id: 'retention', label: 'Retention Settings' },
                    { id: 'post-action', label: 'Post Action' },
                    { id: 'review', label: 'Review & Save' },
                  ] as Array<{ id: PolicySubTab; label: string }>
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSubTab(t.id)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors',
                      subTab === t.id
                        ? 'bg-[#6222cc] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Policy Details + Scope */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                <div className="md:col-span-7 space-y-3">
                  <div className="space-y-1">
                    <Label className="font-semibold text-slate-700">
                      Policy Name <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      value={draft.name}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="font-semibold text-slate-700">
                        Module <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        value={draft.module}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, module: e.target.value }))
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="font-semibold text-slate-700">
                        Data Type <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        value={draft.dataType}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, dataType: e.target.value }))
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="font-semibold text-slate-700">Description</Label>
                    <Textarea
                      rows={3}
                      maxLength={250}
                      value={draft.description}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, description: e.target.value }))
                      }
                      className="text-xs"
                    />
                    <div className="text-right text-[11px] text-slate-400">
                      {draft.description.length}/250
                    </div>
                  </div>
                </div>

                <div className="md:col-span-5 rounded-xl border border-slate-200 p-3 space-y-2.5 bg-slate-50/50">
                  <div className="font-bold text-slate-900">
                    Scope (What data is covered?)
                  </div>
                  <div className="space-y-2">
                    {ALL_SCOPES.map((sc) => {
                      const checked = draft.scopes.includes(sc);
                      return (
                        <label
                          key={sc}
                          className="flex items-start gap-2 text-[11px] font-medium text-slate-700 cursor-pointer"
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(c) =>
                              setDraft((prev) => ({
                                ...prev,
                                scopes: c
                                  ? [...prev.scopes, sc]
                                  : prev.scopes.filter((x) => x !== sc),
                              }))
                            }
                          />
                          <span>{sc}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Retention Settings + Post Action + Lifecycle */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                <div className="md:col-span-5 rounded-xl border border-slate-200 p-3 space-y-3">
                  <div className="font-bold text-slate-900">Retention Settings</div>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="number"
                      min={1}
                      value={draft.retentionValue}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          retentionValue: Number(e.target.value) || 1,
                        }))
                      }
                      className="h-8 text-xs"
                    />
                    <select
                      value={draft.retentionUnit}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          retentionUnit: e.target.value as RetentionPolicyItem['retentionUnit'],
                        }))
                      }
                      className="h-8 rounded-md border border-input bg-white px-2 text-xs"
                    >
                      <option value="Years">Years</option>
                      <option value="Months">Months</option>
                      <option value="Days">Days</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 text-[11px] font-medium text-slate-700 cursor-pointer">
                    <Checkbox
                      checked={draft.keepBackup}
                      onCheckedChange={(c) =>
                        setDraft((prev) => ({ ...prev, keepBackup: Boolean(c) }))
                      }
                    />
                    <span>Keep a short-term backup after deletion</span>
                  </label>
                  {draft.keepBackup && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500">Backup Period:</span>
                      <Input
                        type="number"
                        min={1}
                        value={draft.backupDays}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            backupDays: Number(e.target.value) || 30,
                          }))
                        }
                        className="h-7 w-16 text-xs"
                      />
                      <span className="text-[11px] text-slate-500">Days</span>
                    </div>
                  )}
                </div>

                <div className="md:col-span-4 rounded-xl border border-slate-200 p-3 space-y-2">
                  <div className="font-bold text-slate-900">
                    Post Action (After retention period)
                  </div>
                  {(
                    [
                      'Delete Permanently',
                      'Archive (Read-Only)',
                      'Anonymize (Mask PII)',
                      'Export & Then Delete',
                    ] as const
                  ).map((act) => (
                    <label
                      key={act}
                      className="flex items-center gap-2 text-[11px] font-medium text-slate-700 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="postAction"
                        checked={draft.postAction === act}
                        onChange={() =>
                          setDraft((prev) => ({ ...prev, postAction: act }))
                        }
                        className="h-3.5 w-3.5 accent-[#6222cc]"
                      />
                      <span>{act}</span>
                    </label>
                  ))}
                </div>

                <div className="md:col-span-3 rounded-xl border border-slate-200 p-3 space-y-2.5">
                  <div className="font-bold text-slate-900">Policy Lifecycle</div>
                  <div className="flex flex-col gap-2 text-[11px]">
                    <div className="rounded-lg bg-sky-50 border border-sky-200 p-2 text-center font-semibold text-sky-700">
                      Active (0-{draft.retentionValue} {draft.retentionUnit})
                    </div>
                    <div className="flex justify-center">
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 rotate-90" />
                    </div>
                    <div className="rounded-lg bg-amber-50 border border-amber-200 p-2 text-center font-semibold text-amber-700">
                      <Archive className="h-3.5 w-3.5 inline mr-1" />
                      Archive ({draft.backupDays} Days)
                    </div>
                    <div className="flex justify-center">
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 rotate-90" />
                    </div>
                    <div className="rounded-lg bg-rose-50 border border-rose-200 p-2 text-center font-semibold text-rose-700">
                      <Trash2 className="h-3.5 w-3.5 inline mr-1" />
                      Delete (Permanent)
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDraft(selectedPolicy)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleSavePolicy}
                  className="bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
                >
                  Review &amp; Save
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="border-slate-200/90 shadow-xs">
          <CardContent className="p-6 flex items-center justify-between text-xs">
            <span className="text-slate-600">
              Platform Configuration section:{' '}
              <strong className="text-slate-900">{platformTab}</strong>
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPlatformTab('data-retention')}
            >
              Back to Data Retention
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
