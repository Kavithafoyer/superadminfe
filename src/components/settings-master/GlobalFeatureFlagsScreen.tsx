'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Flag,
  FlaskConical,
  PauseCircle,
  Pencil,
  Plus,
  Rocket,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ToggleSwitch } from '@/components/integrations/IntegrationShared';
import { FeatureFlagCreateScreen } from './FeatureFlagCreateScreen';
import { MasterKpiCard, SettingsMasterHeader } from './SettingsMasterShared';

interface FeatureFlagRecord {
  id: string;
  flagName: string;
  displayName: string;
  description: string;
  products: string[];
  modules: string[];
  rolloutPercent: number;
  status: 'Enabled' | 'In Rollout' | 'Disabled' | 'Beta';
  rolloutType: 'All Tenants' | 'Percentage' | 'Selected Tenants';
  environments: string[];
}

const INITIAL_FLAGS: FeatureFlagRecord[] = [
  {
    id: 'ff-1',
    flagName: 'AI_LEAD_SCORING',
    displayName: 'AI Lead Scoring',
    description: 'Enable AI-based lead scoring.',
    products: ['Education', 'CRM'],
    modules: ['Leads'],
    rolloutPercent: 100,
    status: 'Enabled',
    rolloutType: 'All Tenants',
    environments: ['Production', 'UAT'],
  },
  {
    id: 'ff-2',
    flagName: 'WHATSAPP_INTEGRATION',
    displayName: 'WhatsApp Integration',
    description: 'Enable WhatsApp Cloud integration.',
    products: ['Platform'],
    modules: ['Integrations'],
    rolloutPercent: 100,
    status: 'Enabled',
    rolloutType: 'All Tenants',
    environments: ['Production', 'UAT'],
  },
  {
    id: 'ff-3',
    flagName: 'MULTI_SCHOOL_DASHBOARD',
    displayName: 'Multi-School Dashboard',
    description: 'Enable group of schools consolidated performance dashboard for directors/owners.',
    products: ['Education', 'Analytics'],
    modules: ['Dashboard', 'Reports'],
    rolloutPercent: 50,
    status: 'In Rollout',
    rolloutType: 'Percentage',
    environments: ['Production', 'UAT'],
  },
  {
    id: 'ff-4',
    flagName: 'AI_CALLING_AGENT',
    displayName: 'AI Calling Agent',
    description: 'Enable AI voice calling agent.',
    products: ['CRM'],
    modules: ['Automation'],
    rolloutPercent: 0,
    status: 'Disabled',
    rolloutType: 'Selected Tenants',
    environments: ['UAT'],
  },
  {
    id: 'ff-5',
    flagName: 'ADVANCED_ANALYTICS',
    displayName: 'Advanced Analytics',
    description: 'Advanced analytics & prediction models.',
    products: ['All Products'],
    modules: ['Analytics'],
    rolloutPercent: 100,
    status: 'Enabled',
    rolloutType: 'All Tenants',
    environments: ['Production'],
  },
  {
    id: 'ff-6',
    flagName: 'WHITE_LABEL',
    displayName: 'White Label',
    description: 'Tenant-level white labeling (logo, theme, domain).',
    products: ['Platform'],
    modules: ['Branding'],
    rolloutPercent: 100,
    status: 'Enabled',
    rolloutType: 'All Tenants',
    environments: ['Production', 'UAT'],
  },
  {
    id: 'ff-7',
    flagName: 'BETA_GEN_AI_ASSISTANT',
    displayName: 'Beta Gen AI Assistant',
    description: 'Generative AI assistant (beta).',
    products: ['Platform'],
    modules: ['AI'],
    rolloutPercent: 25,
    status: 'Beta',
    rolloutType: 'Percentage',
    environments: ['UAT', 'Staging'],
  },
];

const STATUS_BADGE: Record<FeatureFlagRecord['status'], string> = {
  Enabled: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'In Rollout': 'bg-sky-50 text-sky-700 border-sky-200',
  Disabled: 'bg-amber-50 text-amber-700 border-amber-200',
  Beta: 'bg-purple-50 text-[#6222cc] border-purple-200',
};

export function GlobalFeatureFlagsScreen() {
  const [creating, setCreating] = useState(false);
  const [flags, setFlags] = useState<FeatureFlagRecord[]>(INITIAL_FLAGS);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_FLAGS[2].id);
  const [draft, setDraft] = useState<FeatureFlagRecord>(INITIAL_FLAGS[2]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const filteredFlags = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return flags.filter((f) => {
      const matchSearch =
        !q ||
        f.flagName.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.modules.some((m) => m.toLowerCase().includes(q));
      const matchStatus = statusFilter === 'All' || f.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [flags, searchQuery, statusFilter]);

  if (creating) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setCreating(false)}
            className="text-xs"
          >
            Back to Global Feature Flags
          </Button>
        </div>
        <FeatureFlagCreateScreen />
      </div>
    );
  }

  const handleSaveChanges = () => {
    setFlags((prev) => prev.map((f) => (f.id === draft.id ? draft : f)));
    toast.success(`Feature flag "${draft.flagName}" updated.`);
  };

  return (
    <div className="space-y-5 pb-8">
      <SettingsMasterHeader
        breadcrumbs={['Platform Configuration', 'Global Feature Flags']}
        icon={Flag}
        title="Global Feature Flags"
        subtitle="Enable, disable, or gradually roll out platform features across tenants, products, and environments."
      />

      {/* 5 Pastel KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <MasterKpiCard icon={Flag} value={86} label="Total Flags" tone="purple" />
        <MasterKpiCard icon={CheckCircle2} value={62} label="Enabled" tone="green" />
        <MasterKpiCard icon={PauseCircle} value={6} label="Disabled" tone="amber" />
        <MasterKpiCard icon={FlaskConical} value={10} label="In Rollout" tone="sky" />
        <MasterKpiCard icon={Rocket} value={8} label="Beta / Experimental" tone="indigo" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Feature Flags Table */}
        <Card className="xl:col-span-8 border-slate-200/90 shadow-xs">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Flag className="h-4 w-4 text-[#6222cc]" />
              Feature Flags (86)
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => setCreating(true)}
                className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Create Feature Flag
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toast.info('Import feature flags JSON')}
                className="h-8 text-xs"
              >
                <Download className="h-3.5 w-3.5 mr-1" />
                Import
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toast.success('Feature flags exported.')}
                className="h-8 text-xs"
              >
                <Upload className="h-3.5 w-3.5 mr-1" />
                Export
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by flag name, feature or module..."
                  className="pl-8 h-8 text-xs"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-8 rounded-md border border-input bg-white px-2.5 text-xs"
              >
                <option value="All">Status: All</option>
                <option value="Enabled">Enabled</option>
                <option value="In Rollout">In Rollout</option>
                <option value="Disabled">Disabled</option>
                <option value="Beta">Beta</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2 px-2">Flag Name</th>
                    <th className="py-2 px-2">Feature / Description</th>
                    <th className="py-2 px-2">Product / Module</th>
                    <th className="py-2 px-2">Rollout</th>
                    <th className="py-2 px-2">Status</th>
                    <th className="py-2 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredFlags.map((flag) => {
                    const isSelected = flag.id === selectedId;
                    return (
                      <tr
                        key={flag.id}
                        onClick={() => {
                          setSelectedId(flag.id);
                          setDraft(flag);
                        }}
                        className={cn(
                          'cursor-pointer transition-colors',
                          isSelected ? 'bg-purple-50/60' : 'hover:bg-slate-50/70'
                        )}
                      >
                        <td className="py-2.5 px-2 font-mono text-[11px] font-bold text-slate-900 whitespace-nowrap">
                          {flag.flagName}
                        </td>
                        <td className="py-2.5 px-2 text-slate-600 max-w-[200px] truncate">
                          {flag.description}
                        </td>
                        <td className="py-2.5 px-2 text-slate-700 whitespace-nowrap">
                          {flag.products[0]} / {flag.modules[0]}
                        </td>
                        <td className="py-2.5 px-2 font-semibold text-slate-800">
                          {flag.rolloutPercent}%
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={cn(
                              'inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold border whitespace-nowrap',
                              STATUS_BADGE[flag.status]
                            )}
                          >
                            {flag.status}
                          </span>
                        </td>
                        <td
                          className="py-2.5 px-2 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5 text-slate-500">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedId(flag.id);
                                setDraft(flag);
                              }}
                              className="p-1 hover:text-[#6222cc] cursor-pointer"
                              aria-label={`Edit ${flag.flagName}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toast.info(`Duplicated ${flag.flagName}`)}
                              className="p-1 hover:text-slate-800 cursor-pointer"
                              aria-label={`Copy ${flag.flagName}`}
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFlags((prev) => prev.filter((f) => f.id !== flag.id));
                                toast.success(`${flag.flagName} deleted.`);
                              }}
                              className="p-1 hover:text-rose-600 cursor-pointer"
                              aria-label={`Delete ${flag.flagName}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Right: Edit Feature Flag */}
        <Card className="xl:col-span-4 border-slate-200/90 shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Pencil className="h-4 w-4 text-[#6222cc]" />
              Edit Feature Flag
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="space-y-1">
              <Label className="font-semibold text-slate-700">Flag Name *</Label>
              <Input
                value={draft.flagName}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, flagName: e.target.value }))
                }
                className="h-8 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <Label className="font-semibold text-slate-700">Display Name *</Label>
              <Input
                value={draft.displayName}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, displayName: e.target.value }))
                }
                className="h-8 text-xs"
              />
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
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700">Default Status</span>
              <div className="flex items-center gap-2">
                <ToggleSwitch
                  checked={draft.status !== 'Disabled'}
                  onChange={(val) =>
                    setDraft((prev) => ({
                      ...prev,
                      status: val ? 'Enabled' : 'Disabled',
                    }))
                  }
                  ariaLabel="Default Status"
                />
                <span className="font-medium text-slate-700">
                  {draft.status !== 'Disabled' ? 'Enabled' : 'Disabled'}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="font-semibold text-slate-700">Rollout Percentage</Label>
              <div className="flex items-center gap-2.5">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={draft.rolloutPercent}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      rolloutPercent: Number(e.target.value),
                    }))
                  }
                  className="flex-1 accent-[#6222cc]"
                />
                <span className="rounded border border-slate-200 px-2 py-0.5 font-semibold">
                  {draft.rolloutPercent} %
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="font-semibold text-slate-700">Environment</Label>
              <div className="grid grid-cols-2 gap-2">
                {['Production', 'UAT', 'Staging', 'Development'].map((env) => (
                  <label
                    key={env}
                    className="flex items-center gap-2 text-[11px] font-medium text-slate-700 cursor-pointer"
                  >
                    <Checkbox
                      checked={draft.environments.includes(env)}
                      onCheckedChange={(c) =>
                        setDraft((prev) => ({
                          ...prev,
                          environments: c
                            ? [...prev.environments, env]
                            : prev.environments.filter((e) => e !== env),
                        }))
                      }
                    />
                    <span>{env}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => toast.info('Changes discarded.')}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSaveChanges}
                className="bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
              >
                Save Changes
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
