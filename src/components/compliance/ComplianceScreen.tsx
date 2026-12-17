'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Shield,
  Lock,
  Users,
  Database,
  Monitor,
  BarChart3,
  Layers,
  FileText,
  FolderOpen,
  Target,
  Scale,
  Plus,
  Pencil,
  MoreVertical,
  ArrowRight,
  ChevronRight,
  Play,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Building2,
  RotateCcw,
  X,
  Save,
  FileCheck2,
  ClipboardList,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { InfoHint } from '@/components/branding-ui/sharedControls';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import {
  DEFAULT_COMPLIANCE_CONFIG,
  REGULATION_OPTIONS,
  TENANT_SCOPE_OPTIONS,
  type ComplianceConfig,
  type CompliancePolicy,
} from './types';

const SECURITY_TABS: {
  id: string;
  label: string;
  href: string;
  icon: React.ElementType;
}[] = [
  { id: 'general', label: 'General Security', href: '/general-security', icon: Shield },
  { id: 'authentication', label: 'Authentication', href: '/authentication', icon: Lock },
  { id: 'access-control', label: 'Access Control', href: '/access-control', icon: Users },
  { id: 'data-protection', label: 'Data Protection', href: '/data-protection', icon: Database },
  { id: 'session-access', label: 'Session & Access', href: '/session-access', icon: Monitor },
  { id: 'compliance', label: 'Compliance', href: '/compliance', icon: ShieldCheck },
  { id: 'audit-monitoring', label: 'Audit & Monitoring', href: '/audit-monitoring', icon: BarChart3 },
];

const STORAGE_KEY_PREFIX = 'pegatto_compliance_';

export function ComplianceScreen() {
  const router = useRouter();
  const { tenants: tenantList, selectedTenant, setSelectedTenant, selectedTenantId } = usePlatformTenants();
  const [savedConfig, setSavedConfig] = useState<ComplianceConfig>(
    DEFAULT_COMPLIANCE_CONFIG
  );
  const [config, setConfig] = useState<ComplianceConfig>(DEFAULT_COMPLIANCE_CONFIG);

  // Interactive states & modals
  const [isRunningAssessment, setIsRunningAssessment] = useState(false);
  const [complianceScore, setComplianceScore] = useState(92);
  const [editingPolicy, setEditingPolicy] = useState<CompliancePolicy | null>(null);
  const [isNewPolicy, setIsNewPolicy] = useState(false);
  const [isAllPoliciesOpen, setIsAllPoliciesOpen] = useState(false);
  const [evidenceModalTitle, setEvidenceModalTitle] = useState<string | null>(null);
  const [settingId, setSettingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await platformConfigApi.getComplianceSetting(selectedTenantId ?? undefined);
        if (!active || !res) return;
        setSettingId(res.id ?? null);
        const parsed =
          res.Config_JSON && Object.keys(res.Config_JSON).length > 0
            ? ({ ...DEFAULT_COMPLIANCE_CONFIG, ...res.Config_JSON } as ComplianceConfig)
            : DEFAULT_COMPLIANCE_CONFIG;
        setSavedConfig(parsed);
        setConfig(parsed);
      } catch (err) {
        console.warn('Failed to load compliance settings:', err);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedTenantId]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(config) !== JSON.stringify(savedConfig),
    [config, savedConfig]
  );

  const selectedTenantLabel = selectedTenant;

  const activePoliciesCount = useMemo(
    () => config.policies.filter((p) => p.status === 'Active').length,
    [config.policies]
  );

  const handleSave = async () => {
    try {
      await platformConfigApi.saveComplianceSetting({
        ...(settingId ? { id: settingId } : {}),
        Tenant_Id: selectedTenantId,
        Config_JSON: config,
      });
      setSavedConfig(config);
      toast.success(`Compliance settings saved to database for ${selectedTenantLabel}`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save compliance settings');
    }
  };

  const handleCancel = () => {
    setConfig(savedConfig);
    toast.info('Reverted unsaved changes');
  };

  const handleResetDefault = () => {
    setConfig(DEFAULT_COMPLIANCE_CONFIG);
    setComplianceScore(92);
    toast.info('Reset to default compliance settings. Click Save Changes to apply.');
  };

  const handleRunAssessment = () => {
    setIsRunningAssessment(true);
    setTimeout(() => {
      setIsRunningAssessment(false);
      setComplianceScore((prev) => Math.min(98, prev + 2));
      toast.success(
        `${config.assessments.assessmentType} completed (${config.assessments.assessmentFrequency})`
      );
    }, 700);
  };

  const openCreatePolicy = () => {
    setIsNewPolicy(true);
    setEditingPolicy({
      id: `pol-${Date.now()}`,
      name: '',
      version: 'v1.0',
      status: 'Active',
      owner: 'Security Ops',
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const openEditPolicy = (policy: CompliancePolicy) => {
    setIsNewPolicy(false);
    setEditingPolicy({ ...policy });
  };

  const handleSavePolicy = () => {
    if (!editingPolicy || !editingPolicy.name.trim()) {
      toast.error('Policy name is required');
      return;
    }
    setConfig((prev) => ({
      ...prev,
      policies: isNewPolicy
        ? [editingPolicy, ...prev.policies]
        : prev.policies.map((p) => (p.id === editingPolicy.id ? editingPolicy : p)),
    }));
    toast.success(
      isNewPolicy
        ? `Created policy "${editingPolicy.name}"`
        : `Updated policy "${editingPolicy.name}"`
    );
    setEditingPolicy(null);
  };

  const handleTogglePolicyStatus = (policy: CompliancePolicy) => {
    const nextStatus = policy.status === 'Active' ? 'Draft' : 'Active';
    setConfig((prev) => ({
      ...prev,
      policies: prev.policies.map((p) =>
        p.id === policy.id ? { ...p, status: nextStatus } : p
      ),
    }));
    toast.success(`${policy.name} marked as ${nextStatus}`);
  };

  const toggleRegulation = (reg: string) => {
    setConfig((prev) => {
      const exists = prev.regulatory.applicableRegulations.includes(reg);
      const nextRegs = exists
        ? prev.regulatory.applicableRegulations.filter((r) => r !== reg)
        : [...prev.regulatory.applicableRegulations, reg];
      return {
        ...prev,
        regulatory: { ...prev.regulatory, applicableRegulations: nextRegs },
      };
    });
  };

  const circumference = 2 * Math.PI * 36;
  const strokeDashoffset = circumference - (complianceScore / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300 border border-[#6222cc]/15">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Compliance
              </h1>
              {hasUnsavedChanges && (
                <Badge
                  variant="ghost"
                  className="bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 text-[11px]"
                >
                  Unsaved Changes
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Manage regulatory compliance, security policies, controls, assessments, and audit readiness.
            </p>
          </div>
        </div>

        {/* Tenant Scope Selector */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex items-center">
            <Building2 className="h-4 w-4 text-muted-foreground absolute left-3 pointer-events-none" />
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              aria-label="Select tenant scope"
              className="h-9 rounded-lg border border-border bg-card pl-9 pr-8 text-xs font-semibold text-foreground shadow-xs focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {tenantList.map((t) => (
                <option key={t} value={t}>
                  Tenant: {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Security Configuration Sub-Tabs */}
      <div className="bg-card border border-border rounded-xl p-1.5 shadow-xs overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {SECURITY_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === 'compliance';
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => !isActive && router.push(tab.href)}
                className={cn(
                  'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap',
                  isActive
                    ? 'bg-[#6222cc] text-white font-semibold shadow-xs'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 6-Card Grid (3 columns) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {/* 1. Compliance Standards */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Layers className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Compliance Standards</h2>
              <p className="text-xs text-muted-foreground">
                Select and configure applicable compliance frameworks.
              </p>
            </div>
          </div>

          <div className="space-y-2.5 pt-1 text-xs">
            {(
              [
                ['iso27001', 'ISO/IEC 27001 (Information Security)', 'International standard for information security management systems.'],
                ['gdpr', 'GDPR (EU Data Protection)', 'European Union General Data Protection Regulation.'],
                ['dpdpIndia', 'DPDP Act, India (Data Protection)', 'Digital Personal Data Protection Act of India.'],
                ['soc2', 'SOC 2 (Security & Availability)', 'AICPA trust services criteria for SaaS platforms.'],
                ['hipaa', 'HIPAA (Health Information)', 'US healthcare data privacy and security compliance.'],
              ] as const
            ).map(([key, label, hint]) => (
              <div key={key} className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <Checkbox
                    checked={config.standards[key]}
                    onCheckedChange={(c) =>
                      setConfig((prev) => ({
                        ...prev,
                        standards: { ...prev.standards, [key]: Boolean(c) },
                      }))
                    }
                  />
                  <span>{label}</span>
                </label>
                <InfoHint text={hint} />
              </div>
            ))}

            <div className="flex items-center gap-2.5 pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer shrink-0">
                <Checkbox
                  checked={config.standards.others}
                  onCheckedChange={(c) =>
                    setConfig((prev) => ({
                      ...prev,
                      standards: { ...prev.standards, others: Boolean(c) },
                    }))
                  }
                />
                <span>Others</span>
              </label>
              <Input
                value={config.standards.otherStandardText}
                disabled={!config.standards.others}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    standards: { ...prev.standards, otherStandardText: e.target.value },
                  }))
                }
                placeholder="Specify standard"
                className="h-8 text-xs"
              />
            </div>
          </div>
        </section>

        {/* 2. Policy Management */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                  <FileText className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Policy Management</h2>
                  <p className="text-xs text-muted-foreground">
                    Create, maintain and publish compliance policies.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={openCreatePolicy}
                className="border-[#6222cc]/35 text-[#6222cc] dark:text-purple-300 shrink-0 gap-1"
              >
                <Plus className="h-3 w-3" />
                Create Policy
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground text-[11px]">
                    <th className="py-1.5 text-left font-semibold">Policy Name</th>
                    <th className="py-1.5 text-left font-semibold">Version</th>
                    <th className="py-1.5 text-left font-semibold">Status</th>
                    <th className="py-1.5 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {config.policies.slice(0, 4).map((pol) => (
                    <tr key={pol.id} className="hover:bg-muted/30">
                      <td className="py-2 pr-2 font-medium text-foreground truncate max-w-[145px]">
                        {pol.name}
                      </td>
                      <td className="py-2 pr-2 font-mono text-muted-foreground">
                        {pol.version}
                      </td>
                      <td className="py-2 pr-2">
                        <Badge
                          variant="ghost"
                          className={cn(
                            'text-[10px] px-2 py-0 rounded-full',
                            pol.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          )}
                        >
                          {pol.status}
                        </Badge>
                      </td>
                      <td className="py-2 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditPolicy(pol)}
                            aria-label={`Edit ${pol.name}`}
                            className="text-muted-foreground hover:text-[#6222cc] cursor-pointer p-0.5"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <button
                                  type="button"
                                  aria-label={`More actions for ${pol.name}`}
                                  className="text-muted-foreground hover:text-foreground cursor-pointer p-0.5"
                                >
                                  <MoreVertical className="h-3.5 w-3.5" />
                                </button>
                              }
                            />
                            <DropdownMenuContent align="end" className="w-36">
                              <DropdownMenuItem onClick={() => openEditPolicy(pol)}>
                                Edit Policy
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleTogglePolicyStatus(pol)}>
                                {pol.status === 'Active' ? 'Set Draft' : 'Publish Active'}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => setIsAllPoliciesOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6222cc] dark:text-purple-300 hover:underline cursor-pointer"
            >
              <span>View All Policies ({config.policies.length})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        {/* 3. Audit & Evidence */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <FolderOpen className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Audit &amp; Evidence</h2>
              <p className="text-xs text-muted-foreground">
                Maintain evidence and records for compliance audits.
              </p>
            </div>
          </div>

          <div className="divide-y divide-border/70">
            {[
              {
                label: 'Audit Logs & Activities',
                icon: ClipboardList,
                action: () => router.push('/user-access/admin-activity-logs'),
              },
              {
                label: 'Compliance Evidence Repository',
                icon: Database,
                action: () => setEvidenceModalTitle('Compliance Evidence Repository'),
              },
              {
                label: 'Data Processing Records (ROPA)',
                icon: FileCheck2,
                action: () => setEvidenceModalTitle('Data Processing Records (ROPA)'),
              },
              {
                label: 'Audit Trail Reports',
                icon: BarChart3,
                action: () => setEvidenceModalTitle('Audit Trail Reports'),
              },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <button
                  key={row.label}
                  type="button"
                  onClick={row.action}
                  className="flex items-center justify-between w-full py-3 px-1.5 text-xs font-medium text-foreground hover:bg-muted/50 rounded-md transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-[#6222cc] dark:text-purple-400 shrink-0" />
                    <span>{row.label}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Assessments & Controls */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Target className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Assessments &amp; Controls
              </h2>
              <p className="text-xs text-muted-foreground">
                Run assessments and track control implementation.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Assessment Type <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.assessments.assessmentType}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    assessments: { ...prev.assessments, assessmentType: e.target.value },
                  }))
                }
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs font-medium"
              >
                <option value="Internal Assessment">Internal Assessment</option>
                <option value="External Audit Prep">External Audit Prep</option>
                <option value="Gap Analysis">Gap Analysis</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Frequency <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.assessments.assessmentFrequency}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    assessments: {
                      ...prev.assessments,
                      assessmentFrequency: e.target.value,
                    },
                  }))
                }
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs font-medium"
              >
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Semi-Annual">Semi-Annual</option>
                <option value="Annual">Annual</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            {(
              [
                ['securityControlsReview', 'Security Controls Review'],
                ['accessPermissionReview', 'Access & Permission Review'],
                ['dataProtectionControls', 'Data Protection Controls'],
                ['vulnerabilityRiskReview', 'Vulnerability & Risk Review'],
                ['thirdPartyCompliance', 'Third-party / Vendor Compliance'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={config.assessments[key]}
                    onCheckedChange={(c) =>
                      setConfig((prev) => ({
                        ...prev,
                        assessments: { ...prev.assessments, [key]: Boolean(c) },
                      }))
                    }
                  />
                  <span>{label}</span>
                </label>
                {key === 'vulnerabilityRiskReview' && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    disabled={isRunningAssessment}
                    onClick={handleRunAssessment}
                    className="border-[#6222cc]/35 text-[#6222cc] dark:text-purple-300 gap-1 shrink-0"
                  >
                    <Play className="h-3 w-3" />
                    {isRunningAssessment ? 'Running...' : 'Run Assessment'}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 5. Regulatory Settings */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Scale className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Regulatory Settings</h2>
              <p className="text-xs text-muted-foreground">
                Configure region-specific and legal requirements.
              </p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-[135px_1fr] items-center gap-2">
              <Label className="text-xs font-medium">
                Primary Data Region <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.regulatory.primaryDataRegion}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    regulatory: { ...prev.regulatory, primaryDataRegion: e.target.value },
                  }))
                }
                className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="India">India</option>
                <option value="European Union">European Union</option>
                <option value="United States">United States</option>
                <option value="Singapore">Singapore</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">
                Applicable Regulations <span className="text-destructive">*</span>
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {REGULATION_OPTIONS.map((reg) => {
                  const selected = config.regulatory.applicableRegulations.includes(reg);
                  return (
                    <button
                      key={reg}
                      type="button"
                      onClick={() => toggleRegulation(reg)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium border transition-colors cursor-pointer',
                        selected
                          ? 'bg-[#6222cc]/10 text-[#6222cc] border-[#6222cc]/30 dark:text-purple-300'
                          : 'bg-muted/40 text-muted-foreground border-border hover:text-foreground'
                      )}
                    >
                      <span>{reg}</span>
                      {selected && <X className="h-2.5 w-2.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-[135px_1fr] items-center gap-2">
              <Label className="text-xs font-medium">
                Data Retention <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.regulatory.dataRetentionDefault}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    regulatory: {
                      ...prev.regulatory,
                      dataRetentionDefault: e.target.value,
                    },
                  }))
                }
                className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="1 Year">1 Year</option>
                <option value="3 Years">3 Years</option>
                <option value="5 Years">5 Years</option>
                <option value="7 Years">7 Years</option>
              </select>
            </div>

            <div className="grid grid-cols-[135px_1fr] items-center gap-2">
              <Label className="text-xs font-medium">
                Breach Window <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.regulatory.breachNotificationWindow}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    regulatory: {
                      ...prev.regulatory,
                      breachNotificationWindow: e.target.value,
                    },
                  }))
                }
                className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="Within 24 Hours">Within 24 Hours</option>
                <option value="Within 48 Hours">Within 48 Hours</option>
                <option value="Within 72 Hours">Within 72 Hours</option>
              </select>
            </div>

            <label className="flex items-center gap-2 pt-1 cursor-pointer">
              <Checkbox
                checked={config.regulatory.enableRegulatoryAlerts}
                onCheckedChange={(c) =>
                  setConfig((prev) => ({
                    ...prev,
                    regulatory: {
                      ...prev.regulatory,
                      enableRegulatoryAlerts: Boolean(c),
                    },
                  }))
                }
              />
              <span>Enable regulatory change alerts</span>
              <InfoHint text="Notifies compliance admins when regional privacy laws are updated." />
            </label>
          </div>
        </section>

        {/* 6. Compliance Status */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm flex flex-col justify-between space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Compliance Status</h2>
              <p className="text-xs text-muted-foreground">
                Overall compliance health and readiness.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Circular Progress Ring */}
            <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 88 88">
                <circle
                  cx="44"
                  cy="44"
                  r="36"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-muted"
                />
                <circle
                  cx="44"
                  cy="44"
                  r="36"
                  fill="none"
                  stroke="#16a34a"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className="absolute text-center">
                <p className="text-lg font-bold text-foreground leading-none">
                  {complianceScore}%
                </p>
                <p className="text-[10px] text-muted-foreground mt-0.5">Compliant</p>
              </div>
            </div>

            <div className="flex-1 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Policies Published
                </span>
                <span className="font-semibold text-foreground">
                  {activePoliciesCount}/{config.policies.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Controls Implemented
                </span>
                <span className="font-semibold text-foreground">24/26</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Assessments Completed
                </span>
                <span className="font-semibold text-foreground">4/4</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                  Open Findings
                </span>
                <span className="font-semibold text-foreground">2</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <AlertOctagon className="h-3.5 w-3.5 text-rose-500" />
                  High-Risk Items
                </span>
                <span className="font-semibold text-foreground">0</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 dark:bg-emerald-500/10 dark:border-emerald-500/30 p-3 flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                Audit Readiness: High
              </p>
              <p className="text-[11px] text-emerald-700/90 dark:text-emerald-200/80">
                Your platform is {complianceScore}% compliant with selected standards.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border rounded-xl px-5 py-3.5 shadow-sm">
        <Button
          type="button"
          variant="outline"
          onClick={handleResetDefault}
          className="h-9 text-xs font-medium gap-1.5 border-[#6222cc]/30 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to Default
        </Button>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={!hasUnsavedChanges}
            className="h-9 text-xs font-medium gap-1.5"
          >
            <X className="h-3.5 w-3.5" />
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold px-4 gap-1.5 shadow-xs"
          >
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </Button>
        </div>
      </div>

      {/* Create / Edit Policy Modal */}
      <Dialog
        open={Boolean(editingPolicy)}
        onOpenChange={(o) => !o && setEditingPolicy(null)}
      >
        <DialogContent className="sm:max-w-md">
          {editingPolicy && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {isNewPolicy ? 'Create Compliance Policy' : 'Edit Compliance Policy'}
                </DialogTitle>
                <DialogDescription>
                  Maintain policy title, version, owner, and publication status.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Policy Name</Label>
                  <Input
                    value={editingPolicy.name}
                    onChange={(e) =>
                      setEditingPolicy({ ...editingPolicy, name: e.target.value })
                    }
                    placeholder="e.g. Encryption Key Rotation Policy"
                    className="h-9 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-medium">Version</Label>
                    <Input
                      value={editingPolicy.version}
                      onChange={(e) =>
                        setEditingPolicy({ ...editingPolicy, version: e.target.value })
                      }
                      className="h-9 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-medium">Status</Label>
                    <select
                      value={editingPolicy.status}
                      onChange={(e) =>
                        setEditingPolicy({
                          ...editingPolicy,
                          status: e.target.value as 'Active' | 'Draft',
                        })
                      }
                      className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
                    >
                      <option value="Active">Active</option>
                      <option value="Draft">Draft</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Policy Owner</Label>
                  <Input
                    value={editingPolicy.owner}
                    onChange={(e) =>
                      setEditingPolicy({ ...editingPolicy, owner: e.target.value })
                    }
                    className="h-9 text-xs"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setEditingPolicy(null)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleSavePolicy}
                  className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                >
                  Save Policy
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* View All Policies Modal */}
      <Dialog open={isAllPoliciesOpen} onOpenChange={setIsAllPoliciesOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>All Compliance Policies ({config.policies.length})</DialogTitle>
            <DialogDescription>
              Published and draft governance policies for {selectedTenantLabel}.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-72 overflow-y-auto border border-border rounded-lg divide-y divide-border text-xs">
            {config.policies.map((pol) => (
              <div key={pol.id} className="flex items-center justify-between px-3 py-2.5 gap-2">
                <div>
                  <p className="font-semibold text-foreground">{pol.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {pol.version} &bull; {pol.owner} &bull; Updated {pol.updatedAt}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge
                    variant="ghost"
                    className={cn(
                      'text-[10px]',
                      pol.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    )}
                  >
                    {pol.status}
                  </Badge>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => {
                      setIsAllPoliciesOpen(false);
                      openEditPolicy(pol);
                    }}
                  >
                    Edit
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button
              size="sm"
              onClick={() => setIsAllPoliciesOpen(false)}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Evidence / ROPA / Audit Report Modal */}
      <Dialog
        open={Boolean(evidenceModalTitle)}
        onOpenChange={(o) => !o && setEvidenceModalTitle(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{evidenceModalTitle}</DialogTitle>
            <DialogDescription>
              Verified compliance records for {selectedTenantLabel}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-xs">
            {[
              { title: 'Q4 2026 Access Control Evidence Pack', date: '02 Dec 2026' },
              { title: 'Encryption & KMS Rotation Attestation', date: '28 Nov 2026' },
              { title: 'DPDP / GDPR Processing Register Export', date: '20 Nov 2026' },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
              >
                <div>
                  <p className="font-semibold text-foreground">{item.title}</p>
                  <p className="text-[11px] text-muted-foreground">Verified {item.date}</p>
                </div>
                <Badge
                  variant="ghost"
                  className="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 text-[10px]"
                >
                  Verified
                </Badge>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button
              size="sm"
              onClick={() => setEvidenceModalTitle(null)}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
