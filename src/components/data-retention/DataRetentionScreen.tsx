'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Database,
  Building2,
  Plus,
  Pencil,
  Trash2,
  Check,
  ChevronLeft,
  ChevronRight,
  X,
  FileText,
  Layers,
  LayoutGrid,
  Calendar,
  Briefcase,
  ShieldCheck,
  Zap,
  Settings,
  Bell,
  Info,
  CheckCircle2,
  GraduationCap,
  Monitor,
  Store,
  Users,
  Handshake,
  Archive,
  Download,
  Code2,
  Mail,
  EyeOff,
  ClipboardList,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { InfoHint, ToggleSwitch } from '@/components/branding-ui/sharedControls';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import {
  DEFAULT_RETENTION_DRAFT,
  EXCLUDE_DATA_OPTIONS,
  MODULE_DATA_TYPES,
  RETENTION_MODULES,
  type PostActionType,
  type RetentionRuleDraft,
  type RetentionScopeType,
} from './types';

const WIZARD_STEPS = [
  { num: 1, label: 'Rule Details' },
  { num: 2, label: 'Scope & Data' },
  { num: 3, label: 'Retention Settings' },
  { num: 4, label: 'Post Action' },
  { num: 5, label: 'Review & Create' },
];

const MODULE_ICONS: Record<string, React.ElementType> = {
  education: GraduationCap,
  it: Monitor,
  retail: Store,
  'real-estate': Building2,
  people: Users,
  crm: Handshake,
  others: Layers,
};

export function DataRetentionScreen() {
  const { tenants, selectedTenant, setSelectedTenant } = usePlatformTenants();
  const [rules, setRules] = useState<RetentionRuleDraft[]>([]);
  const [viewMode, setViewMode] = useState<'wizard' | 'list'>('wizard');
  const [step, setStep] = useState<number>(1);
  const [draft, setDraft] = useState<RetentionRuleDraft>(DEFAULT_RETENTION_DRAFT);
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await platformConfigApi.getRetentionSettings();
        if (!active) return;
        const list = Array.isArray(res) ? res : (res?.data || res?.results || []);
        const mapped: RetentionRuleDraft[] = list.map((r: any, idx: number) => {
          const retStr = String(r.data_retention || '5 Years');
          const numMatch = retStr.match(/\d+/);
          const unit: RetentionRuleDraft['activePeriodUnit'] = retStr.toLowerCase().includes('day')
            ? 'Days'
            : retStr.toLowerCase().includes('month')
              ? 'Months'
              : 'Years';
          const actionLower = String(r.post_retention_action || '').toLowerCase();
          const postAction: PostActionType = actionLower.includes('delete')
            ? 'delete-permanently'
            : actionLower.includes('anonymize')
              ? 'anonymize-data'
              : 'move-to-archive';
          return {
            ...DEFAULT_RETENTION_DRAFT,
            id: String(r.id ?? idx),
            ruleName: `${r.tenant_name || 'Tenant'} Retention Policy`,
            description: `Retention: ${r.data_retention || '5 Years'} · Action: ${r.post_retention_action || 'Archive'}`,
            status: r.status === 'Inactive' ? 'Inactive' : 'Active',
            scopeType: 'tenants',
            selectedTenants: r.tenant_name ? [r.tenant_name] : [],
            activePeriodValue: numMatch ? Number(numMatch[0]) : 5,
            activePeriodUnit: unit,
            postActionType: postAction,
          };
        });
        setRules(mapped);
      } catch (err) {
        console.error('Failed to load retention settings:', err);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const persistRules = (next: RetentionRuleDraft[]) => {
    setRules(next);
  };

  const totalLifecycleYears = useMemo(() => {
    const active = draft.activePeriodValue || 0;
    const arch = draft.enableArchival ? draft.archivePeriodValue || 0 : 0;
    return active + arch;
  }, [draft.activePeriodValue, draft.archivePeriodValue, draft.enableArchival]);

  const moduleLabels = useMemo(
    () =>
      draft.selectedModules
        .map((id) => RETENTION_MODULES.find((m) => m.id === id)?.label || id)
        .join(', ') || 'None',
    [draft.selectedModules]
  );

  const dataTypeLabels = useMemo(
    () =>
      draft.selectedDataTypes
        .map((id) => MODULE_DATA_TYPES.find((d) => d.id === id)?.label.split(' (')[0] || id)
        .join(', ') || 'All Data',
    [draft.selectedDataTypes]
  );

  const openCreateWizard = () => {
    setIsEditingExisting(false);
    setDraft({
      ...DEFAULT_RETENTION_DRAFT,
      id: `ret-${Date.now()}`,
      ruleName: '',
      description: '',
    });
    setStep(1);
    setViewMode('wizard');
  };

  const openEditWizard = (rule: RetentionRuleDraft) => {
    setIsEditingExisting(true);
    setDraft({ ...rule });
    setStep(1);
    setViewMode('wizard');
  };

  const handleNext = () => {
    if (step === 1 && !draft.ruleName.trim()) {
      toast.error('Please enter a Rule Name before continuing');
      return;
    }
    if (step === 2 && draft.selectedModules.length === 0) {
      toast.error('Select at least one module');
      return;
    }
    setStep((s) => Math.min(5, s + 1));
  };

  const handleSaveRule = async () => {
    if (!draft.ruleName.trim()) {
      toast.error('Rule Name is required');
      setStep(1);
      return;
    }
    const postActionLabel =
      draft.postActionType === 'delete-permanently'
        ? 'Permanent Deletion'
        : draft.postActionType === 'anonymize-data'
          ? 'Anonymize Data'
          : 'Archive & Purge';
    try {
      await platformConfigApi.createRetentionSetting({
        tenant_name: draft.selectedTenants[0] || draft.ruleName.trim(),
        data_retention: `${draft.activePeriodValue} ${draft.activePeriodUnit}`,
        post_retention_action: postActionLabel,
        status: draft.status,
      });
      const updated: RetentionRuleDraft = {
        ...draft,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      const nextList = isEditingExisting
        ? rules.map((r) => (r.id === updated.id ? updated : r))
        : [updated, ...rules];
      persistRules(nextList);
      toast.success(
        isEditingExisting
          ? `Updated retention rule "${updated.ruleName}"`
          : `Created & saved retention rule "${updated.ruleName}" in database`
      );
      setViewMode('list');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save retention rule');
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteId) return;
    persistRules(rules.filter((r) => r.id !== deleteId));
    setDeleteId(null);
    toast.success('Retention rule deleted');
  };

  const toggleModule = (modId: string) => {
    setDraft((prev) => ({
      ...prev,
      selectedModules: prev.selectedModules.includes(modId)
        ? prev.selectedModules.filter((m) => m !== modId)
        : [...prev.selectedModules, modId],
    }));
  };

  const toggleDataType = (dtId: string) => {
    setDraft((prev) => ({
      ...prev,
      selectedDataTypes: prev.selectedDataTypes.includes(dtId)
        ? prev.selectedDataTypes.filter((d) => d !== dtId)
        : [...prev.selectedDataTypes, dtId],
    }));
  };

  const toggleExcludedType = (label: string) => {
    setDraft((prev) => ({
      ...prev,
      excludedDataTypes: prev.excludedDataTypes.includes(label)
        ? prev.excludedDataTypes.filter((x) => x !== label)
        : [...prev.excludedDataTypes, label],
    }));
  };

  const renderRuleSummaryCard = () => (
    <aside className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
      <div className="flex items-center gap-2.5 pb-2 border-b border-border">
        <ClipboardList className="h-4.5 w-4.5 text-[#6222cc] dark:text-purple-300" />
        <h3 className="text-sm font-semibold text-foreground">Rule Summary</h3>
      </div>

      <div className="space-y-2.5 text-xs">
        <div className="grid grid-cols-[105px_1fr] gap-2">
          <span className="text-muted-foreground">Rule Name</span>
          <span className="font-semibold text-foreground">
            {draft.ruleName || 'Untitled Rule'}
          </span>
        </div>
        <div className="grid grid-cols-[105px_1fr] gap-2">
          <span className="text-muted-foreground">Scope</span>
          <span className="font-medium text-foreground">
            {draft.scopeType === 'all'
              ? 'All Tenants (Global)'
              : draft.scopeType === 'tenants'
                ? 'Selected Tenants'
                : 'Selected Business Units'}
          </span>
        </div>
        <div className="grid grid-cols-[105px_1fr] gap-2">
          <span className="text-muted-foreground">Modules</span>
          <span className="font-medium text-foreground">{moduleLabels}</span>
        </div>
        <div className="grid grid-cols-[105px_1fr] gap-2">
          <span className="text-muted-foreground">Data Types</span>
          <span className="font-medium text-foreground">{dataTypeLabels}</span>
        </div>
        <div className="grid grid-cols-[105px_1fr] gap-2">
          <span className="text-muted-foreground">Active Period</span>
          <span className="font-medium text-foreground">
            0 – {draft.activePeriodValue} {draft.activePeriodUnit}
          </span>
        </div>
        <div className="grid grid-cols-[105px_1fr] gap-2">
          <span className="text-muted-foreground">Archive Period</span>
          <span className="font-medium text-foreground">
            {draft.enableArchival
              ? `${draft.activePeriodValue} – ${totalLifecycleYears} ${draft.archivePeriodUnit}`
              : 'Disabled'}
          </span>
        </div>
        <div className="grid grid-cols-[105px_1fr] gap-2">
          <span className="text-muted-foreground">Archival</span>
          <span className="font-medium text-foreground">
            {draft.enableArchival
              ? `Enabled (${draft.compressArchivedData ? 'Compressed' : 'Standard'})`
              : 'Disabled'}
          </span>
        </div>
        <div className="grid grid-cols-[105px_1fr] gap-2">
          <span className="text-muted-foreground">Purge</span>
          <span className="font-medium text-foreground">
            {draft.enablePurge
              ? `Enabled (${draft.runPurgeAutomatically ? 'Auto' : 'Manual'}, ${draft.runScheduleFreq})`
              : 'Disabled'}
          </span>
        </div>
        <div className="grid grid-cols-[105px_1fr] gap-2">
          <span className="text-muted-foreground">Exceptions</span>
          <span className="font-medium text-foreground">
            {[
              draft.retainLegalHold ? 'Legal Hold' : null,
              ...(draft.excludeSpecificDataTypes ? draft.excludedDataTypes : []),
            ]
              .filter(Boolean)
              .join(', ') || 'None'}
          </span>
        </div>
        <div className="grid grid-cols-[105px_1fr] items-center gap-2 pt-1">
          <span className="text-muted-foreground">Status</span>
          <Badge
            variant="ghost"
            className={cn(
              'text-[11px] px-2.5 py-0.5 rounded-full w-fit',
              draft.status === 'Active'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'bg-slate-100 text-slate-600'
            )}
          >
            {draft.status}
          </Badge>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300 border border-[#6222cc]/15">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {viewMode === 'wizard' ? 'Create Retention Rule' : 'Data & Retention Rules'}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Define data retention rules to automatically archive or purge data based on your policy.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              viewMode === 'wizard' ? setViewMode('list') : openCreateWizard()
            }
            className="h-9 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] dark:text-purple-300"
          >
            {viewMode === 'wizard' ? 'View Saved Rules' : '+ Create Retention Rule'}
          </Button>

          <div className="relative flex items-center">
            <Building2 className="h-4 w-4 text-muted-foreground absolute left-3 pointer-events-none" />
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              aria-label="Select tenant scope"
              className="h-9 rounded-lg border border-border bg-card pl-9 pr-8 text-xs font-semibold text-foreground shadow-xs focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {tenants.map((t) => (
                <option key={t} value={t}>
                  Tenant: {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {viewMode === 'list' ? (
        /* Saved Retention Rules List */
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Configured Retention Policies ({rules.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                Active archival and purge schedules across modules.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={openCreateWizard}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Retention Rule
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-2 pr-3 text-left font-semibold">Rule Name</th>
                  <th className="py-2 pr-3 text-left font-semibold">Modules</th>
                  <th className="py-2 pr-3 text-left font-semibold">Lifecycle</th>
                  <th className="py-2 pr-3 text-left font-semibold">Post Action</th>
                  <th className="py-2 pr-3 text-left font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {rules.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/30">
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-foreground">{r.ruleName}</p>
                      <p className="text-[11px] text-muted-foreground">{r.description}</p>
                    </td>
                    <td className="py-3 pr-3 text-foreground capitalize">
                      {r.selectedModules.join(', ')}
                    </td>
                    <td className="py-3 pr-3 text-muted-foreground">
                      {r.activePeriodValue} {r.activePeriodUnit} active &bull;{' '}
                      {r.archivePeriodValue} {r.archivePeriodUnit} archive
                    </td>
                    <td className="py-3 pr-3 text-foreground capitalize">
                      {r.postActionType.replace(/-/g, ' ')}
                    </td>
                    <td className="py-3 pr-3">
                      <Badge
                        variant="ghost"
                        className={cn(
                          'text-[10px] px-2 py-0 rounded-full',
                          r.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600'
                        )}
                      >
                        {r.status}
                      </Badge>
                    </td>
                    <td className="py-3 text-right space-x-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => openEditWizard(r)}
                      >
                        <Pencil className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => setDeleteId(r.id)}
                        className="text-destructive border-destructive/30 hover:bg-destructive/10"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        /* 5-Step Wizard */
        <div className="space-y-5">
          {/* Stepper Bar */}
          <div className="bg-card border border-border rounded-xl px-4 py-3.5 shadow-xs overflow-x-auto">
            <div className="flex items-center justify-between min-w-[600px]">
              {WIZARD_STEPS.map((s, idx) => {
                const isDone = step > s.num;
                const isCurrent = step === s.num;
                return (
                  <React.Fragment key={s.num}>
                    <button
                      type="button"
                      onClick={() => setStep(s.num)}
                      className="flex flex-col items-center gap-1.5 cursor-pointer group shrink-0"
                    >
                      <span
                        className={cn(
                          'flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors',
                          isDone || isCurrent
                            ? 'bg-[#6222cc] text-white'
                            : 'bg-muted text-muted-foreground group-hover:bg-muted/80'
                        )}
                      >
                        {isDone ? <Check className="h-3.5 w-3.5" /> : s.num}
                      </span>
                      <span
                        className={cn(
                          'text-xs font-medium',
                          isCurrent
                            ? 'text-[#6222cc] dark:text-purple-300 font-semibold'
                            : 'text-muted-foreground'
                        )}
                      >
                        {s.label}
                      </span>
                    </button>
                    {idx < WIZARD_STEPS.length - 1 && (
                      <div
                        className={cn(
                          'flex-1 h-0.5 mx-3 -mt-4',
                          step > s.num ? 'bg-[#6222cc]' : 'bg-border'
                        )}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Step 1: Rule Details (4-Card Overview + Rule Summary) */}
          {step === 1 && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* 1. Rule Details */}
                <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                      <FileText className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        1. Rule Details
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Provide basic information for the retention rule.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-[95px_1fr] items-center gap-2">
                      <Label className="text-xs font-medium">
                        Rule Name <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        value={draft.ruleName}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, ruleName: e.target.value }))
                        }
                        placeholder="e.g. Student Data Retention"
                        className="h-9 text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-[95px_1fr] items-start gap-2">
                      <Label className="text-xs font-medium pt-2">Description</Label>
                      <Textarea
                        value={draft.description}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, description: e.target.value }))
                        }
                        rows={3}
                        placeholder="Archive student records after 3 years and purge after 7 years."
                        className="text-xs resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-[95px_1fr] items-center gap-2">
                      <span className="text-xs font-medium text-foreground">Status</span>
                      <div className="flex items-center gap-2">
                        <ToggleSwitch
                          checked={draft.status === 'Active'}
                          onCheckedChange={(v) =>
                            setDraft((p) => ({ ...p, status: v ? 'Active' : 'Inactive' }))
                          }
                          label="Rule status"
                        />
                        <span className="text-xs font-semibold text-foreground">
                          {draft.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 2. Scope & Data */}
                <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                      <Layers className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        2. Scope &amp; Data
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Select the module(s) and data types this rule will apply to.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 pt-1 text-xs">
                    <div className="grid grid-cols-[85px_1fr] items-center gap-2">
                      <span className="font-medium">
                        Apply To <span className="text-destructive">*</span>
                      </span>
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="radio"
                            name="step1-apply-to"
                            checked={draft.scopeType === 'all'}
                            onChange={() =>
                              setDraft((p) => ({ ...p, scopeType: 'all' }))
                            }
                            className="accent-[#6222cc]"
                          />
                          <span>All Tenants</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="radio"
                            name="step1-apply-to"
                            checked={draft.scopeType === 'tenants'}
                            onChange={() =>
                              setDraft((p) => ({ ...p, scopeType: 'tenants' }))
                            }
                            className="accent-[#6222cc]"
                          />
                          <span>Selected Tenants</span>
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-[85px_1fr] items-start gap-2">
                      <span className="font-medium pt-1.5">
                        Modules <span className="text-destructive">*</span>
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {RETENTION_MODULES.slice(0, 5).map((m) => {
                          const selected = draft.selectedModules.includes(m.id);
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => toggleModule(m.id)}
                              className={cn(
                                'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium border cursor-pointer',
                                selected
                                  ? 'bg-[#6222cc]/10 text-[#6222cc] border-[#6222cc]/30 dark:text-purple-300'
                                  : 'bg-muted/40 text-muted-foreground border-border'
                              )}
                            >
                              <span>{m.label}</span>
                              {selected && <X className="h-2.5 w-2.5" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-[85px_1fr] items-center gap-2">
                      <Label className="text-xs font-medium">
                        Data Type <span className="text-destructive">*</span>
                      </Label>
                      <select
                        value={draft.dataTypeCategory}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, dataTypeCategory: e.target.value }))
                        }
                        className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
                      >
                        <option value="All Data (Module Records, Files & Attachments)">
                          All Data (Module Records, Files &amp; Attachments)
                        </option>
                        <option value="Module Records Only">Module Records Only</option>
                        <option value="Files & Attachments Only">
                          Files &amp; Attachments Only
                        </option>
                      </select>
                    </div>
                  </div>
                </section>

                {/* 3. Retention Settings */}
                <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                      <Calendar className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        3. Retention Settings
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Define how long data should be kept and its lifecycle.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-[125px_65px_1fr_auto] items-center gap-2">
                      <Label className="text-xs font-medium">
                        Retention (Active) <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        value={draft.activePeriodValue}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            activePeriodValue: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                        className="h-9 text-xs text-center"
                      />
                      <select
                        value={draft.activePeriodUnit}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            activePeriodUnit: e.target.value as 'Days' | 'Months' | 'Years',
                          }))
                        }
                        className="h-9 rounded-lg border border-input bg-background px-2 text-xs"
                      >
                        <option value="Days">Days</option>
                        <option value="Months">Months</option>
                        <option value="Years">Years</option>
                      </select>
                      <InfoHint text="Duration data stays in primary active storage." />
                    </div>

                    <div className="grid grid-cols-[125px_65px_1fr_auto] items-center gap-2">
                      <Label className="text-xs font-medium">
                        Archive Period <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        value={draft.archivePeriodValue}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            archivePeriodValue: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                        className="h-9 text-xs text-center"
                      />
                      <select
                        value={draft.archivePeriodUnit}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            archivePeriodUnit: e.target.value as 'Days' | 'Months' | 'Years',
                          }))
                        }
                        className="h-9 rounded-lg border border-input bg-background px-2 text-xs"
                      >
                        <option value="Days">Days</option>
                        <option value="Months">Months</option>
                        <option value="Years">Years</option>
                      </select>
                      <InfoHint text="Duration data stays in archive before purge." />
                    </div>

                    <div className="rounded-lg border border-[#6222cc]/20 bg-[#6222cc]/5 p-2.5 text-[11px]">
                      <p className="font-semibold text-foreground">Total Lifecycle</p>
                      <p className="text-muted-foreground">
                        Total Lifecycle: {totalLifecycleYears} {draft.archivePeriodUnit} (Active: 0 –{' '}
                        {draft.activePeriodValue} {draft.activePeriodUnit} | Archived:{' '}
                        {draft.activePeriodValue} – {totalLifecycleYears} {draft.archivePeriodUnit})
                      </p>
                    </div>
                  </div>
                </section>

                {/* 4. Post Action */}
                <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                      <Settings className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        4. Post Action
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Choose what happens when the retention period ends.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="space-y-1.5">
                      <p className="font-semibold text-foreground">
                        On Archive (after {draft.activePeriodValue}{' '}
                        {draft.activePeriodUnit.toLowerCase()})
                      </p>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={draft.enableArchival}
                          onCheckedChange={(c) =>
                            setDraft((p) => ({ ...p, enableArchival: Boolean(c) }))
                          }
                        />
                        <span>Move data to Archive</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={draft.keepReadOnlyAccess}
                          onCheckedChange={(c) =>
                            setDraft((p) => ({ ...p, keepReadOnlyAccess: Boolean(c) }))
                          }
                        />
                        <span>Keep read-only access</span>
                        <InfoHint text="Users can view archived records without modifying them." />
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={draft.compressArchivedData}
                          onCheckedChange={(c) =>
                            setDraft((p) => ({ ...p, compressArchivedData: Boolean(c) }))
                          }
                        />
                        <span>Compress archived data (optional)</span>
                      </label>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <p className="font-semibold text-foreground">
                        On Purge (after {totalLifecycleYears}{' '}
                        {draft.archivePeriodUnit.toLowerCase()})
                      </p>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={draft.enablePurge}
                          onCheckedChange={(c) =>
                            setDraft((p) => ({ ...p, enablePurge: Boolean(c) }))
                          }
                        />
                        <span>Permanently delete data</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={draft.notifyBeforePurge}
                          onCheckedChange={(c) =>
                            setDraft((p) => ({ ...p, notifyBeforePurge: Boolean(c) }))
                          }
                        />
                        <span>Notify before purge</span>
                      </label>
                      {draft.notifyBeforePurge && (
                        <div className="flex items-center gap-2 pl-6">
                          <span className="text-muted-foreground">Notify (days before)</span>
                          <select
                            value={draft.notifyDaysBefore}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                notifyDaysBefore: Number(e.target.value),
                              }))
                            }
                            className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
                          >
                            {[7, 15, 30, 60].map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              </div>

              <div className="xl:col-span-4">{renderRuleSummaryCard()}</div>
            </div>
          )}

          {/* Step 2: Scope & Data */}
          {step === 2 && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-8 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* 2.1 Select Scope */}
                  <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
                    <div className="flex items-start gap-2.5">
                      <Layers className="h-4.5 w-4.5 text-[#6222cc] dark:text-purple-300 mt-0.5" />
                      <div>
                        <h2 className="text-sm font-semibold text-foreground">
                          2.1 Select Scope
                        </h2>
                        <p className="text-xs text-muted-foreground">
                          Choose where this rule will apply.
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5 text-xs pt-1">
                      {(
                        [
                          { id: 'all', label: 'All Tenants (Global)' },
                          { id: 'tenants', label: 'Selected Tenants' },
                          { id: 'business-units', label: 'Selected Business Units / Locations' },
                        ] as { id: RetentionScopeType; label: string }[]
                      ).map((opt) => (
                        <label
                          key={opt.id}
                          className="flex items-center gap-2 cursor-pointer font-medium"
                        >
                          <input
                            type="radio"
                            name="retention-scope"
                            checked={draft.scopeType === opt.id}
                            onChange={() =>
                              setDraft((p) => ({ ...p, scopeType: opt.id }))
                            }
                            className="h-3.5 w-3.5 accent-[#6222cc]"
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </section>

                  {/* 2.2 Select Module(s) */}
                  <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
                    <div className="flex items-start gap-2.5">
                      <LayoutGrid className="h-4.5 w-4.5 text-[#6222cc] dark:text-purple-300 mt-0.5" />
                      <div>
                        <h2 className="text-sm font-semibold text-foreground">
                          2.2 Select Module(s)
                        </h2>
                        <p className="text-xs text-muted-foreground">
                          Choose the module(s) whose data will be retained.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                      {RETENTION_MODULES.map((mod) => {
                        const Icon = MODULE_ICONS[mod.id] || Layers;
                        const active = draft.selectedModules.includes(mod.id);
                        return (
                          <button
                            key={mod.id}
                            type="button"
                            onClick={() => toggleModule(mod.id)}
                            className={cn(
                              'flex flex-col items-center justify-center gap-1 rounded-xl border p-2.5 text-[11px] font-medium cursor-pointer transition-all',
                              active
                                ? 'border-[#6222cc] bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300 font-semibold'
                                : 'border-border bg-muted/20 text-muted-foreground hover:text-foreground'
                            )}
                          >
                            <Icon className="h-4 w-4" />
                            <span className="truncate w-full text-center">{mod.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </div>

                {/* 2.3 Select Data Type(s) */}
                <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Database className="h-4.5 w-4.5 text-[#6222cc] dark:text-purple-300 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        2.3 Select Data Type(s)
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Choose the specific data within the selected module(s) to apply the retention rule.
                      </p>
                    </div>
                  </div>

                  <div className="border border-border rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-3.5 py-2 bg-[#6222cc]/5 border-b border-border text-xs font-semibold">
                      <span>Selected Module – Data Types</span>
                      <span className="text-muted-foreground">Estimated Records</span>
                    </div>
                    <div className="divide-y divide-border/60">
                      {MODULE_DATA_TYPES.map((dt) => {
                        const checked = draft.selectedDataTypes.includes(dt.id);
                        return (
                          <label
                            key={dt.id}
                            className="flex items-center justify-between px-3.5 py-2.5 text-xs hover:bg-muted/30 cursor-pointer gap-2"
                          >
                            <span className="flex items-center gap-2.5">
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() => toggleDataType(dt.id)}
                              />
                              <span className="text-foreground">{dt.label}</span>
                            </span>
                            <span className="font-mono font-semibold text-foreground shrink-0">
                              {dt.estimatedRecords}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </section>
              </div>

              <div className="xl:col-span-4">{renderRuleSummaryCard()}</div>
            </div>
          )}

          {/* Step 3: Retention Settings */}
          {step === 3 && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* 3.1 Retention Periods */}
                <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
                  <div className="flex items-start gap-2.5">
                    <Calendar className="h-4.5 w-4.5 text-[#6222cc] dark:text-purple-300 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        3.1 Retention Periods
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Set how long data should be kept in each stage.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-[100px_70px_1fr_auto] items-center gap-2">
                      <Label className="text-xs font-medium">
                        Active Period <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        value={draft.activePeriodValue}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            activePeriodValue: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                        className="h-9 text-xs text-center"
                      />
                      <select
                        value={draft.activePeriodUnit}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            activePeriodUnit: e.target.value as 'Days' | 'Months' | 'Years',
                          }))
                        }
                        className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
                      >
                        <option value="Days">Days</option>
                        <option value="Months">Months</option>
                        <option value="Years">Years</option>
                      </select>
                      <InfoHint text="Duration data stays in primary active storage." />
                    </div>

                    <div className="grid grid-cols-[100px_70px_1fr_auto] items-center gap-2">
                      <Label className="text-xs font-medium">
                        Archive Period <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        value={draft.archivePeriodValue}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            archivePeriodValue: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                        className="h-9 text-xs text-center"
                      />
                      <select
                        value={draft.archivePeriodUnit}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            archivePeriodUnit: e.target.value as 'Days' | 'Months' | 'Years',
                          }))
                        }
                        className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
                      >
                        <option value="Days">Days</option>
                        <option value="Months">Months</option>
                        <option value="Years">Years</option>
                      </select>
                      <InfoHint text="Duration data stays in archive storage before purge." />
                    </div>

                    <div className="rounded-lg border border-[#6222cc]/20 bg-[#6222cc]/5 p-3 flex items-start gap-2">
                      <Info className="h-4 w-4 text-[#6222cc] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-foreground">
                          Total Lifecycle: {totalLifecycleYears} {draft.archivePeriodUnit}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Active: 0 – {draft.activePeriodValue} {draft.activePeriodUnit} | Archived:{' '}
                          {draft.activePeriodValue} – {totalLifecycleYears}{' '}
                          {draft.archivePeriodUnit}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 3.2 Archival Settings */}
                <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Briefcase className="h-4.5 w-4.5 text-[#6222cc] dark:text-purple-300 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        3.2 Archival Settings
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Configure how data is archived.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={draft.enableArchival}
                        onCheckedChange={(c) =>
                          setDraft((p) => ({ ...p, enableArchival: Boolean(c) }))
                        }
                      />
                      <span>Enable Archival</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={draft.compressArchivedData}
                        onCheckedChange={(c) =>
                          setDraft((p) => ({ ...p, compressArchivedData: Boolean(c) }))
                        }
                      />
                      <span>Compress archived data (reduce storage)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={draft.moveToColdStorage}
                        onCheckedChange={(c) =>
                          setDraft((p) => ({ ...p, moveToColdStorage: Boolean(c) }))
                        }
                      />
                      <span>Move to cold storage (e.g., AWS S3 / Glacier)</span>
                    </label>

                    <div className="grid grid-cols-[110px_1fr] items-center gap-2 pt-1">
                      <Label className="text-xs font-medium">Archive Storage</Label>
                      <select
                        value={draft.archiveStorage}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, archiveStorage: e.target.value }))
                        }
                        className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
                      >
                        <option value="Cloud (AWS S3)">Cloud (AWS S3)</option>
                        <option value="Azure Cool Blob">Azure Cool Blob</option>
                        <option value="Google Archive Storage">Google Archive Storage</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-[110px_1fr] items-center gap-2">
                      <Label className="text-xs font-medium">Archive Format</Label>
                      <select
                        value={draft.archiveFormat}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, archiveFormat: e.target.value }))
                        }
                        className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
                      >
                        <option value="Original (with metadata)">
                          Original (with metadata)
                        </option>
                        <option value="Compressed (ZIP)">Compressed (ZIP)</option>
                        <option value="Parquet">Parquet</option>
                      </select>
                    </div>
                  </div>
                </section>

                {/* 3.3 Purge Settings */}
                <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Trash2 className="h-4.5 w-4.5 text-[#6222cc] dark:text-purple-300 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        3.3 Purge Settings
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Configure permanent deletion of data after the archive period.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={draft.enablePurge}
                        onCheckedChange={(c) =>
                          setDraft((p) => ({ ...p, enablePurge: Boolean(c) }))
                        }
                      />
                      <span>Enable Purge (Permanent Deletion)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={draft.runPurgeAutomatically}
                        onCheckedChange={(c) =>
                          setDraft((p) => ({ ...p, runPurgeAutomatically: Boolean(c) }))
                        }
                      />
                      <span>Run purge automatically after archive period</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={draft.secureDelete}
                        onCheckedChange={(c) =>
                          setDraft((p) => ({ ...p, secureDelete: Boolean(c) }))
                        }
                      />
                      <span>Secure delete (overwrite data)</span>
                    </label>

                    <div className="grid grid-cols-[100px_1fr] items-center gap-2 pt-1">
                      <Label className="text-xs font-medium">Purge Batch Size</Label>
                      <Input
                        value={draft.purgeBatchSize}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, purgeBatchSize: e.target.value }))
                        }
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-[100px_1fr_1fr] items-center gap-2">
                      <Label className="text-xs font-medium">Run Schedule</Label>
                      <select
                        value={draft.runScheduleFreq}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, runScheduleFreq: e.target.value }))
                        }
                        className="h-9 rounded-lg border border-input bg-background px-2 text-xs"
                      >
                        <option value="Daily">Daily</option>
                        <option value="Weekly">Weekly</option>
                        <option value="Monthly">Monthly</option>
                      </select>
                      <Input
                        value={draft.runScheduleTime}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, runScheduleTime: e.target.value }))
                        }
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                </section>

                {/* 3.4 Exceptions & Controls */}
                <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="h-4.5 w-4.5 text-[#6222cc] dark:text-purple-300 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        3.4 Exceptions &amp; Controls
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Define exceptions and additional conditions.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={draft.retainLegalHold}
                        onCheckedChange={(c) =>
                          setDraft((p) => ({ ...p, retainLegalHold: Boolean(c) }))
                        }
                      />
                      <span>Retain flagged / legal hold data (do not delete)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={draft.excludeSpecificDataTypes}
                        onCheckedChange={(c) =>
                          setDraft((p) => ({
                            ...p,
                            excludeSpecificDataTypes: Boolean(c),
                          }))
                        }
                      />
                      <span>Exclude specific data types</span>
                    </label>

                    {draft.excludeSpecificDataTypes && (
                      <div className="flex flex-wrap gap-1.5 pl-6">
                        {EXCLUDE_DATA_OPTIONS.map((item) => {
                          const selected = draft.excludedDataTypes.includes(item);
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => toggleExcludedType(item)}
                              className={cn(
                                'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium border cursor-pointer',
                                selected
                                  ? 'bg-[#6222cc]/10 text-[#6222cc] border-[#6222cc]/30 dark:text-purple-300'
                                  : 'bg-muted/40 text-muted-foreground border-border'
                              )}
                            >
                              <span>{item}</span>
                              {selected && <X className="h-2.5 w-2.5" />}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={draft.retainForCompliance}
                        onCheckedChange={(c) =>
                          setDraft((p) => ({ ...p, retainForCompliance: Boolean(c) }))
                        }
                      />
                      <span>Retain data for compliance (e.g., GDPR, ISO, Audit)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={draft.allowManualOverride}
                        onCheckedChange={(c) =>
                          setDraft((p) => ({ ...p, allowManualOverride: Boolean(c) }))
                        }
                      />
                      <span>Allow manual override (Admin only)</span>
                    </label>
                  </div>
                </section>
              </div>

              <div className="xl:col-span-4">{renderRuleSummaryCard()}</div>
            </div>
          )}

          {/* Step 4: Post Action */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Post Action Options */}
                <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Zap className="h-4.5 w-4.5 text-[#6222cc] dark:text-purple-300 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        Post Action Options
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Choose what to do after the retention period ends.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    {(
                      [
                        {
                          id: 'move-to-archive',
                          title: 'Move to Archive',
                          desc: 'Move data to archive storage for long-term retention.',
                          icon: Archive,
                        },
                        {
                          id: 'delete-permanently',
                          title: 'Delete Permanently',
                          desc: 'Permanently delete the data.',
                          icon: Trash2,
                        },
                        {
                          id: 'notify-users',
                          title: 'Notify Users',
                          desc: 'Send notifications before action is taken.',
                          icon: Mail,
                        },
                        {
                          id: 'export-data',
                          title: 'Export Data',
                          desc: 'Export data to a file (CSV/Excel).',
                          icon: Download,
                        },
                        {
                          id: 'anonymize-data',
                          title: 'Anonymize Data',
                          desc: 'Mask personal or sensitive information.',
                          icon: EyeOff,
                        },
                        {
                          id: 'custom-script',
                          title: 'Run Custom Script',
                          desc: 'Execute a custom script or webhook.',
                          icon: Code2,
                        },
                      ] as {
                        id: PostActionType;
                        title: string;
                        desc: string;
                        icon: React.ElementType;
                      }[]
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const active = draft.postActionType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({ ...p, postActionType: opt.id }))
                          }
                          className={cn(
                            'flex items-start gap-2.5 w-full rounded-xl border p-2.5 text-left cursor-pointer transition-all',
                            active
                              ? 'border-[#6222cc] bg-[#6222cc]/5'
                              : 'border-border hover:bg-muted/30'
                          )}
                        >
                          <input
                            type="radio"
                            checked={active}
                            readOnly
                            className="mt-1 accent-[#6222cc]"
                          />
                          <Icon className="h-4 w-4 text-[#6222cc] dark:text-purple-300 mt-0.5 shrink-0" />
                          <div>
                            <p className="font-semibold text-foreground">{opt.title}</p>
                            <p className="text-[11px] text-muted-foreground">{opt.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Action Configuration */}
                <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
                  <div className="flex items-start gap-2.5">
                    <Settings className="h-4.5 w-4.5 text-[#6222cc] dark:text-purple-300 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        Action Configuration
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Configure the selected post action.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">Archive Destination</Label>
                      <select
                        value={draft.archiveDestination}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, archiveDestination: e.target.value }))
                        }
                        className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs"
                      >
                        <option value="Cloud Storage (AWS S3)">
                          Cloud Storage (AWS S3)
                        </option>
                        <option value="Azure Blob Archive">Azure Blob Archive</option>
                        <option value="Google Coldline">Google Coldline</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Archive Format</Label>
                      <div className="flex flex-wrap gap-3">
                        {(
                          ['Original (with metadata)', 'Compressed (ZIP)'] as const
                        ).map((fmt) => (
                          <label key={fmt} className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              checked={draft.postActionFormat === fmt}
                              onChange={() =>
                                setDraft((p) => ({ ...p, postActionFormat: fmt }))
                              }
                              className="accent-[#6222cc]"
                            />
                            <span>{fmt}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-[120px_65px_1fr] items-center gap-2">
                      <Label className="text-xs font-medium">Archive Retention</Label>
                      <Input
                        type="number"
                        min={1}
                        value={draft.postActionRetentionValue}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            postActionRetentionValue: Math.max(
                              1,
                              Number(e.target.value) || 1
                            ),
                          }))
                        }
                        className="h-9 text-xs text-center"
                      />
                      <select
                        value={draft.postActionRetentionUnit}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            postActionRetentionUnit: e.target.value as
                              | 'Days'
                              | 'Months'
                              | 'Years',
                          }))
                        }
                        className="h-9 rounded-lg border border-input bg-background px-2 text-xs"
                      >
                        <option value="Days">Days</option>
                        <option value="Months">Months</option>
                        <option value="Years">Years</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-medium">After Archive Action</Label>
                      <select
                        value={draft.afterArchiveAction}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, afterArchiveAction: e.target.value }))
                        }
                        className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs"
                      >
                        <option value="Delete after Archive Period">
                          Delete after Archive Period
                        </option>
                        <option value="Keep Indefinitely">Keep Indefinitely</option>
                        <option value="Require Admin Sign-off">
                          Require Admin Sign-off
                        </option>
                      </select>
                    </div>

                    <div className="rounded-lg border border-[#6222cc]/20 bg-[#6222cc]/5 p-3 flex items-start gap-2">
                      <Info className="h-4 w-4 text-[#6222cc] shrink-0 mt-0.5" />
                      <p className="text-[11px] text-foreground">
                        Data will be processed using{' '}
                        <strong>{draft.postActionType.replace(/-/g, ' ')}</strong> and retained
                        for {draft.postActionRetentionValue}{' '}
                        {draft.postActionRetentionUnit.toLowerCase()}.
                      </p>
                    </div>
                  </div>
                </section>

                {/* Notification Settings */}
                <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
                  <div className="flex items-start gap-2.5">
                    <Bell className="h-4.5 w-4.5 text-[#6222cc] dark:text-purple-300 mt-0.5" />
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        Notification Settings
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Configure notifications for this action.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={draft.notifyAdmins}
                        onCheckedChange={(c) =>
                          setDraft((p) => ({ ...p, notifyAdmins: Boolean(c) }))
                        }
                      />
                      <span>Notify Admins</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={draft.notifyUsers}
                        onCheckedChange={(c) =>
                          setDraft((p) => ({ ...p, notifyUsers: Boolean(c) }))
                        }
                      />
                      <span>Notify Users (Tenant Admins)</span>
                    </label>

                    <div className="space-y-1">
                      <Label className="text-xs font-medium">Notification Template</Label>
                      <select
                        value={draft.notificationTemplate}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, notificationTemplate: e.target.value }))
                        }
                        className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs"
                      >
                        <option value="Retention Action Notice">
                          Retention Action Notice
                        </option>
                        <option value="Data Retention Action Completed">
                          Data Retention Action Completed
                        </option>
                      </select>
                    </div>

                    <div className="grid grid-cols-[110px_60px_1fr] items-center gap-2">
                      <Label className="text-xs font-medium">Send Before Action</Label>
                      <Input
                        type="number"
                        min={1}
                        value={draft.sendBeforeValue}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            sendBeforeValue: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                        className="h-9 text-xs text-center"
                      />
                      <select
                        value={draft.sendBeforeUnit}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            sendBeforeUnit: e.target.value as 'Days' | 'Hours',
                          }))
                        }
                        className="h-9 rounded-lg border border-input bg-background px-2 text-xs"
                      >
                        <option value="Days">Days</option>
                        <option value="Hours">Hours</option>
                      </select>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <span className="font-medium block">Notification Channels</span>
                      <div className="flex flex-wrap gap-3">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <Checkbox
                            checked={draft.notifyEmail}
                            onCheckedChange={(c) =>
                              setDraft((p) => ({ ...p, notifyEmail: Boolean(c) }))
                            }
                          />
                          <span>Email</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <Checkbox
                            checked={draft.notifyInApp}
                            onCheckedChange={(c) =>
                              setDraft((p) => ({ ...p, notifyInApp: Boolean(c) }))
                            }
                          />
                          <span>In-App</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <Checkbox
                            checked={draft.notifySms}
                            onCheckedChange={(c) =>
                              setDraft((p) => ({ ...p, notifySms: Boolean(c) }))
                            }
                          />
                          <span>SMS</span>
                        </label>
                      </div>
                    </div>

                    <label className="flex items-center gap-2 pt-1 cursor-pointer">
                      <Checkbox
                        checked={draft.createAuditLog}
                        onCheckedChange={(c) =>
                          setDraft((p) => ({ ...p, createAuditLog: Boolean(c) }))
                        }
                      />
                      <span>Create Audit Log</span>
                    </label>
                  </div>
                </section>
              </div>

              <div className="bg-card border border-border rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs">
                <CheckCircle2 className="h-4 w-4 text-[#6222cc] shrink-0" />
                <span>
                  <strong>Post Action Summary:</strong>{' '}
                  {draft.postActionType.replace(/-/g, ' ')} via {draft.archiveDestination} (
                  {draft.postActionFormat}), retain for {draft.postActionRetentionValue}{' '}
                  {draft.postActionRetentionUnit}.
                </span>
              </div>
            </div>
          )}

          {/* Step 5: Review & Create */}
          {step === 5 && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-8 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* 1. Rule Details */}
                  <section className="bg-card border border-border rounded-xl p-4 shadow-sm space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">1. Rule Details</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => setStep(1)}
                      >
                        <Pencil className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                    </div>
                    <p>
                      <span className="text-muted-foreground">Rule Name:</span>{' '}
                      <strong>{draft.ruleName || 'Untitled Rule'}</strong>
                    </p>
                    <p className="text-muted-foreground">{draft.description}</p>
                    <Badge
                      variant="ghost"
                      className="bg-emerald-50 text-emerald-700 text-[10px]"
                    >
                      {draft.status}
                    </Badge>
                  </section>

                  {/* 2. Scope & Data */}
                  <section className="bg-card border border-border rounded-xl p-4 shadow-sm space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">2. Scope &amp; Data</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => setStep(2)}
                      >
                        <Pencil className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                    </div>
                    <p>
                      <span className="text-muted-foreground">Apply To:</span>{' '}
                      <strong>
                        {draft.scopeType === 'all'
                          ? 'All Tenants (Global)'
                          : 'Selected Tenants'}
                      </strong>
                    </p>
                    <p>
                      <span className="text-muted-foreground">Modules:</span>{' '}
                      <strong>{moduleLabels}</strong>
                    </p>
                    <p>
                      <span className="text-muted-foreground">Data Type:</span>{' '}
                      <strong>{dataTypeLabels}</strong>
                    </p>
                  </section>

                  {/* 3. Retention Settings */}
                  <section className="bg-card border border-border rounded-xl p-4 shadow-sm space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">
                        3. Retention Settings
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => setStep(3)}
                      >
                        <Pencil className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                    </div>
                    <p>
                      <span className="text-muted-foreground">Retention (Active):</span>{' '}
                      <strong>
                        {draft.activePeriodValue} {draft.activePeriodUnit}
                      </strong>
                    </p>
                    <p>
                      <span className="text-muted-foreground">Archive Period:</span>{' '}
                      <strong>
                        {draft.archivePeriodValue} {draft.archivePeriodUnit}
                      </strong>
                    </p>
                    <div className="rounded-lg bg-[#6222cc]/5 p-2 text-[11px] font-medium">
                      Total Lifecycle: {totalLifecycleYears} {draft.archivePeriodUnit}
                    </div>
                  </section>

                  {/* 4. Post Action */}
                  <section className="bg-card border border-border rounded-xl p-4 shadow-sm space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">4. Post Action</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => setStep(4)}
                      >
                        <Pencil className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                    </div>
                    <p>
                      <span className="text-muted-foreground">On Archive:</span>{' '}
                      <strong>
                        {draft.enableArchival
                          ? `Move to Archive (${draft.compressArchivedData ? 'Compressed' : 'Original'})`
                          : 'Disabled'}
                      </strong>
                    </p>
                    <p>
                      <span className="text-muted-foreground">On Purge:</span>{' '}
                      <strong>
                        {draft.enablePurge ? 'Permanently delete data' : 'Disabled'}
                      </strong>
                    </p>
                  </section>
                </div>

                <div className="rounded-xl border border-[#6222cc]/20 bg-[#6222cc]/5 p-3.5 flex items-start gap-2.5 text-xs">
                  <Info className="h-4 w-4 text-[#6222cc] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-foreground">What happens next?</p>
                    <p className="text-muted-foreground">
                      The rule will be created and activated. Data will be archived after{' '}
                      {draft.activePeriodValue} {draft.activePeriodUnit.toLowerCase()} and
                      processed after {totalLifecycleYears}{' '}
                      {draft.archivePeriodUnit.toLowerCase()} as configured.
                    </p>
                  </div>
                </div>
              </div>

              <div className="xl:col-span-4">{renderRuleSummaryCard()}</div>
            </div>
          )}

          {/* Wizard Footer Navigation */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border rounded-xl px-5 py-3.5 shadow-sm">
            <Button
              type="button"
              variant="outline"
              onClick={() => setViewMode('list')}
              className="h-9 text-xs font-medium gap-1.5"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </Button>

            <div className="flex items-center gap-2.5">
              {step > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep((s) => Math.max(1, s - 1))}
                  className="h-9 text-xs font-medium gap-1"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </Button>
              )}

              {step < 5 ? (
                <Button
                  type="button"
                  onClick={handleNext}
                  className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold px-4 gap-1 shadow-xs"
                >
                  <span>Next: {WIZARD_STEPS[step]?.label}</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleSaveRule}
                  className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold px-4 gap-1.5 shadow-xs"
                >
                  <Check className="h-3.5 w-3.5" />
                  {isEditingExisting ? 'Save Rule' : 'Create Rule'}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleConfirmDelete}
        title="Delete retention rule?"
        itemType="retention rule"
      />
    </div>
  );
}
