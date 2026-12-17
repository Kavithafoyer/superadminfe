'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Flag,
  Layers,
  Rocket,
  Settings,
  ShieldCheck,
  Sliders,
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
import { SettingsMasterHeader } from './SettingsMasterShared';

const STEPS = [
  { id: 1, label: 'General Details', icon: Sliders },
  { id: 2, label: 'Targeting & Rollout', icon: Rocket },
  { id: 3, label: 'Rules & Conditions', icon: Settings },
  { id: 4, label: 'Dependencies', icon: Layers },
  { id: 5, label: 'Review & Create', icon: ShieldCheck },
];

export function FeatureFlagCreateScreen() {
  const [step, setStep] = useState(1);

  const [flagName, setFlagName] = useState('AI_LEAD_SCORING');
  const [displayName, setDisplayName] = useState('AI Lead Scoring');
  const [description, setDescription] = useState(
    'Enable AI-based lead scoring to prioritize high-potential leads in CRM.'
  );
  const [category, setCategory] = useState('AI / Analytics');
  const [products, setProducts] = useState<string[]>(['CRM', 'Education']);
  const [modules, setModules] = useState<string[]>(['Leads', 'Analytics']);

  const [flagType, setFlagType] = useState<
    'Boolean (On/Off)' | 'Release (Versioned)' | 'Configuration (Values)'
  >('Boolean (On/Off)');
  const [defaultEnabled, setDefaultEnabled] = useState(true);
  const [defaultValue, setDefaultValue] = useState('On');
  const [keyCode, setKeyCode] = useState('ai.lead.scoring');

  const [environments, setEnvironments] = useState<string[]>(['Production', 'UAT']);
  const [rolloutStrategy, setRolloutStrategy] = useState<
    'All Tenants (100%)' | 'Percentage Rollout' | 'Selected Tenants / Tenant Groups' | 'By Plan'
  >('Percentage Rollout');
  const [rolloutPercent, setRolloutPercent] = useState(50);

  const [allowTenantOverride, setAllowTenantOverride] = useState(true);
  const [auditLogChanges, setAuditLogChanges] = useState(true);
  const [timeBoundFlag, setTimeBoundFlag] = useState(false);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [ownerNotify, setOwnerNotify] = useState(false);

  const toggleEnv = (env: string) => {
    setEnvironments((prev) =>
      prev.includes(env) ? prev.filter((e) => e !== env) : [...prev, env]
    );
  };

  const handleCopyKey = async () => {
    try {
      await navigator.clipboard.writeText(keyCode);
      toast.success('Flag key copied to clipboard.');
    } catch {
      toast.error('Unable to copy key.');
    }
  };

  const handleNext = () => {
    if (step === 1 && (!flagName.trim() || !displayName.trim() || !keyCode.trim())) {
      toast.error('Flag Name, Display Name, and Key / Code are required.');
      return;
    }
    if (step < 5) {
      setStep((s) => s + 1);
    } else {
      toast.success(`Feature flag "${displayName}" created!`);
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <SettingsMasterHeader
        breadcrumbs={['Platform Configuration', 'Global Feature Flags', 'Create Feature Flag']}
        icon={Flag}
        title="Create Feature Flag"
        subtitle="Define a platform feature flag to enable, disable, or gradually roll out a feature across tenants, products, and environments."
      />

      {/* 5-Step Stepper */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-2.5 shadow-2xs overflow-x-auto">
        <div className="flex items-center justify-between gap-2 min-w-[650px]">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isCurrent = s.id === step;
            const isDone = s.id < step;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={cn(
                  'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                  isCurrent
                    ? 'bg-gradient-to-r from-[#6222cc] to-[#7c3aed] text-white shadow-md shadow-indigo-500/20'
                    : isDone
                      ? 'text-emerald-700 bg-emerald-50/70'
                      : 'text-slate-500 hover:bg-slate-50'
                )}
              >
                {isDone ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Icon className="h-3.5 w-3.5" />
                )}
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {step === 1 && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* General Details */}
            <Card className="lg:col-span-7 border-slate-200/90 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold text-slate-900">
                  General Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3.5 text-xs">
                <div className="grid grid-cols-12 gap-3 items-center">
                  <Label className="col-span-4 font-semibold text-slate-700">
                    Flag Name <span className="text-rose-500">*</span>
                  </Label>
                  <div className="col-span-8">
                    <Input
                      value={flagName}
                      onChange={(e) => setFlagName(e.target.value)}
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-3 items-center">
                  <Label className="col-span-4 font-semibold text-slate-700">
                    Display Name <span className="text-rose-500">*</span>
                  </Label>
                  <div className="col-span-8">
                    <Input
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-3 items-start">
                  <Label className="col-span-4 font-semibold text-slate-700 pt-1.5">
                    Description
                  </Label>
                  <div className="col-span-8 space-y-1">
                    <Textarea
                      rows={3}
                      maxLength={250}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="text-xs"
                    />
                    <div className="text-right text-[11px] text-slate-400">
                      {description.length}/250
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-3 items-center">
                  <Label className="col-span-4 font-semibold text-slate-700">
                    Category <span className="text-rose-500">*</span>
                  </Label>
                  <div className="col-span-8">
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="h-8 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                    >
                      <option value="AI / Analytics">AI / Analytics</option>
                      <option value="Billing & Subscriptions">Billing &amp; Subscriptions</option>
                      <option value="Security & Access">Security &amp; Access</option>
                      <option value="UI & Experience">UI &amp; Experience</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1.5">
                    <Label className="font-semibold text-slate-700">
                      Product(s) <span className="text-rose-500">*</span>
                    </Label>
                    <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-200 p-2">
                      {products.map((p) => (
                        <span
                          key={p}
                          className="inline-flex items-center gap-1 rounded bg-purple-50 border border-purple-200 px-2 py-0.5 text-[11px] font-medium text-[#6222cc]"
                        >
                          {p}
                          <button
                            type="button"
                            onClick={() =>
                              setProducts((prev) => prev.filter((x) => x !== p))
                            }
                            className="cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="font-semibold text-slate-700">
                      Module(s) <span className="text-rose-500">*</span>
                    </Label>
                    <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-200 p-2">
                      {modules.map((m) => (
                        <span
                          key={m}
                          className="inline-flex items-center gap-1 rounded bg-purple-50 border border-purple-200 px-2 py-0.5 text-[11px] font-medium text-[#6222cc]"
                        >
                          {m}
                          <button
                            type="button"
                            onClick={() =>
                              setModules((prev) => prev.filter((x) => x !== m))
                            }
                            className="cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Flag Type & Default Behavior */}
            <Card className="lg:col-span-5 border-slate-200/90 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold text-slate-900">
                  Flag Type &amp; Default Behavior
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="space-y-2">
                  <Label className="font-semibold text-slate-700">
                    Flag Type <span className="text-rose-500">*</span>
                  </Label>
                  <div className="flex flex-wrap gap-3">
                    {(
                      [
                        'Boolean (On/Off)',
                        'Release (Versioned)',
                        'Configuration (Values)',
                      ] as const
                    ).map((ft) => (
                      <label
                        key={ft}
                        className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="flagType"
                          checked={flagType === ft}
                          onChange={() => setFlagType(ft)}
                          className="h-3.5 w-3.5 accent-[#6222cc]"
                        />
                        <span>{ft}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <Label className="font-semibold text-slate-700">
                    Default Status <span className="text-rose-500">*</span>
                  </Label>
                  <div className="flex items-center gap-2">
                    <ToggleSwitch
                      checked={defaultEnabled}
                      onChange={setDefaultEnabled}
                      ariaLabel="Default Status"
                    />
                    <span className="font-semibold text-slate-800">
                      {defaultEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="font-semibold text-slate-700">Default Value</Label>
                  <select
                    value={defaultValue}
                    onChange={(e) => setDefaultValue(e.target.value)}
                    className="h-8 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                  >
                    <option value="On">On</option>
                    <option value="Off">Off</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="font-semibold text-slate-700">
                    Key / Code <span className="text-rose-500">*</span>
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      value={keyCode}
                      onChange={(e) => setKeyCode(e.target.value)}
                      className="h-8 text-xs font-mono"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={handleCopyKey}
                      className="h-8 w-8 shrink-0"
                      aria-label="Copy Key Code"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Bottom 3 Cards: Environment Settings, Rollout Strategy, Advanced Options */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start text-xs">
            <Card className="lg:col-span-3 border-slate-200/90 shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-slate-900">
                  Environment Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {['Production', 'UAT', 'Staging', 'Development'].map((env) => (
                  <label
                    key={env}
                    className="flex items-center gap-2.5 font-medium text-slate-700 cursor-pointer"
                  >
                    <Checkbox
                      checked={environments.includes(env)}
                      onCheckedChange={() => toggleEnv(env)}
                    />
                    <span>{env}</span>
                  </label>
                ))}
              </CardContent>
            </Card>

            <Card className="lg:col-span-5 border-slate-200/90 shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-slate-900">
                  Rollout Strategy
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {(
                  [
                    'All Tenants (100%)',
                    'Percentage Rollout',
                    'Selected Tenants / Tenant Groups',
                    'By Plan',
                  ] as const
                ).map((rs) => (
                  <div key={rs} className="space-y-2">
                    <label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="rolloutStrategy"
                        checked={rolloutStrategy === rs}
                        onChange={() => setRolloutStrategy(rs)}
                        className="h-3.5 w-3.5 accent-[#6222cc]"
                      />
                      <span>{rs}</span>
                    </label>
                    {rs === 'Percentage Rollout' && rolloutStrategy === 'Percentage Rollout' && (
                      <div className="flex items-center gap-3 pl-5">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={rolloutPercent}
                          onChange={(e) => setRolloutPercent(Number(e.target.value))}
                          className="flex-1 accent-[#6222cc]"
                        />
                        <span className="rounded border border-slate-200 px-2 py-0.5 font-semibold text-slate-800">
                          {rolloutPercent} %
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="lg:col-span-4 border-slate-200/90 shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-slate-900">
                  Advanced Options
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">
                    Allow Override at Tenant Level
                  </span>
                  <ToggleSwitch
                    checked={allowTenantOverride}
                    onChange={setAllowTenantOverride}
                    ariaLabel="Allow Override at Tenant Level"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">Audit Log Changes</span>
                  <ToggleSwitch
                    checked={auditLogChanges}
                    onChange={setAuditLogChanges}
                    ariaLabel="Audit Log Changes"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-700">Time-bound Flag</span>
                    <ToggleSwitch
                      checked={timeBoundFlag}
                      onChange={setTimeBoundFlag}
                      ariaLabel="Time-bound Flag"
                    />
                  </div>
                  {timeBoundFlag && (
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        type="date"
                        value={fromDate}
                        onChange={(e) => setFromDate(e.target.value)}
                        className="h-8 text-xs"
                      />
                      <Input
                        type="date"
                        value={toDate}
                        onChange={(e) => setToDate(e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">Owner / Notification</span>
                  <ToggleSwitch
                    checked={ownerNotify}
                    onChange={setOwnerNotify}
                    ariaLabel="Owner Notification"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {step > 1 && step < 5 && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardContent className="p-6 text-xs text-slate-600">
            Configure <strong className="text-slate-900">{STEPS[step - 1].label}</strong> for{' '}
            <strong className="text-slate-900">{displayName}</strong> ({keyCode}).
          </CardContent>
        </Card>
      )}

      {step === 5 && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-sm font-bold text-slate-900">
              Review Feature Flag
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-slate-500">Flag Name:</span>{' '}
              <strong className="font-mono text-slate-900">{flagName}</strong>
            </div>
            <div>
              <span className="text-slate-500">Key / Code:</span>{' '}
              <strong className="font-mono text-slate-900">{keyCode}</strong>
            </div>
            <div>
              <span className="text-slate-500">Environments:</span>{' '}
              <strong className="text-slate-900">{environments.join(', ')}</strong>
            </div>
            <div>
              <span className="text-slate-500">Rollout:</span>{' '}
              <strong className="text-slate-900">
                {rolloutStrategy}
                {rolloutStrategy === 'Percentage Rollout' ? ` (${rolloutPercent}%)` : ''}
              </strong>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-200">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (step > 1) setStep((s) => s - 1);
            else toast.info('Feature flag creation cancelled.');
          }}
          className="h-9 border-slate-200 text-slate-700 text-xs"
        >
          {step > 1 ? (
            <>
              <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
              Previous
            </>
          ) : (
            <>
              <X className="h-3.5 w-3.5 mr-1.5" />
              Cancel
            </>
          )}
        </Button>

        <Button
          type="button"
          onClick={handleNext}
          className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs px-4"
        >
          <span>
            {step < 5 ? `Next: ${STEPS[step].label}` : 'Create Feature Flag'}
          </span>
          <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
        </Button>
      </div>
    </div>
  );
}
