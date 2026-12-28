'use client';

import React, { useMemo, useState } from 'react';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import {
  Layers,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Search,
  Plus,
  Pencil,
  Trash2,
  UserCog,
  ShieldCheck,
  Database,
  Settings,
  Info,
  ArrowLeft,
  Save,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { ToggleSwitch } from '@/components/branding-ui/sharedControls';
import { WritableSelect } from '@/components/ui/WritableSelect';
import type {
  AccessProfileItem,
  DataAccessLevels,
  OtherAccessSettings,
  SetupRoleItem,
} from './types';

const DEFAULT_DATA_ACCESS_LEVELS: DataAccessLevels = {
  ownRecords: true,
  assignedRecords: true,
  branchRecords: false,
  orgWideRecords: false,
};

const DEFAULT_OTHER_SETTINGS: OtherAccessSettings = {
  exportAllowed: true,
  importAllowed: false,
  printAllowed: true,
  downloadAllowed: true,
};

const EMPTY_PROFILE: AccessProfileItem = {
  id: 'new',
  name: '',
  description: '',
  status: 'Active',
  usersCount: 0,
  modulesCount: 0,
  featuresCount: 0,
  dataAccessCount: 2,
  roleName: '',
  moduleRows: [],
  dataAccessScope: 'Branch Level',
  recordVisibility: 'Branch Records',
  dataAccessLevels: DEFAULT_DATA_ACCESS_LEVELS,
  otherSettings: DEFAULT_OTHER_SETTINGS,
};

export function AccessProfilesTab({
  profiles,
  setProfiles,
  roles = [],
  selectedTenantId = null,
  moduleOptions = [],
  featureOptions = [],
  onBack,
}: {
  profiles: AccessProfileItem[];
  setProfiles: React.Dispatch<React.SetStateAction<AccessProfileItem[]>>;
  roles?: SetupRoleItem[];
  selectedTenantId?: number | null;
  moduleOptions?: string[];
  featureOptions?: string[];
  onBack: () => void;
}) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(profiles[0]?.id || 'ap-1');
  const [rightTab, setRightTab] = useState<'modules' | 'data' | 'other'>('modules');
  const [newDataRuleText, setNewDataRuleText] = useState('');
  const [extraField, setExtraField] = useState('Status');
  const [extraCond, setExtraCond] = useState('is not');
  const [extraVal, setExtraVal] = useState('Closed');
  const [newOtherSettingText, setNewOtherSettingText] = useState('');

  const defaultModuleRows = useMemo(
    () =>
      moduleOptions.map((modName, idx) => ({
        id: `pmr-def-${idx}`,
        module: modName,
        accessLevel: 'Full Access' as const,
        featuresCount: 0,
        selected: true,
        actions: { create: true, view: true, edit: true, delete: false, approve: false },
      })),
    [moduleOptions]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? profiles.filter((p) => p.name.toLowerCase().includes(q)) : profiles;
  }, [profiles, search]);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === selectedId) || profiles[0] || EMPTY_PROFILE,
    [profiles, selectedId]
  );

  const linkedRoleName = activeProfile.roleName || roles[0]?.name || '';
  const linkedRole = useMemo(
    () => roles.find((r) => r.name.toLowerCase() === linkedRoleName.toLowerCase()) || roles[0],
    [roles, linkedRoleName]
  );

  const previewModuleRows = useMemo(() => {
    const actions = linkedRole?.actionRows[0]?.actions || {
      create: false,
      view: true,
      edit: false,
      delete: false,
      approve: false,
      export: false,
    };
    const enabledFeaturesCount = linkedRole?.featurePerms
      ? Object.values(linkedRole.featurePerms).filter((f) => f.enabled).length
      : featureOptions.length;
    if (linkedRole && linkedRole.modulePerms.length > 0) {
      return linkedRole.modulePerms
        .filter((m) => m.enabled)
        .map((m) => ({
          id: m.id,
          module: m.module,
          accessLevel: m.accessLevel,
          featuresCount: enabledFeaturesCount,
          selected: true,
          actions: {
            create: actions.create,
            view: actions.view,
            edit: actions.edit,
            delete: actions.delete,
            approve: actions.approve,
          },
        }));
    }
    if (linkedRole?.savedModulePerms && linkedRole.savedModulePerms.length > 0) {
      return linkedRole.savedModulePerms.map((m, idx) => ({
        id: `smp-${idx}`,
        module: m.name,
        accessLevel: (m.accessLevel as any) || 'Full Access',
        featuresCount: enabledFeaturesCount,
        selected: true,
        actions: {
          create: actions.create,
          view: actions.view,
          edit: actions.edit,
          delete: actions.delete,
          approve: actions.approve,
        },
      }));
    }
    return Array.isArray(activeProfile.moduleRows) ? activeProfile.moduleRows : [];
  }, [linkedRole, featureOptions.length, activeProfile.moduleRows]);

  const previewFeatures = useMemo(() => {
    if (!linkedRole) return [];
    if (linkedRole.featurePerms && Object.keys(linkedRole.featurePerms).length > 0) {
      return Object.entries(linkedRole.featurePerms)
        .filter(([, cfg]) => cfg.enabled)
        .map(([name, cfg]) => ({ name, level: cfg.level || 'View' }));
    }
    return featureOptions.map((name) => ({ name, level: 'View' }));
  }, [linkedRole, featureOptions]);

  const dataLevels = activeProfile.dataAccessLevels || DEFAULT_DATA_ACCESS_LEVELS;
  const otherSettings = activeProfile.otherSettings || DEFAULT_OTHER_SETTINGS;

  const updateProfile = (updater: (p: AccessProfileItem) => AccessProfileItem) => {
    setProfiles((prev) => {
      const base = { ...EMPTY_PROFILE, moduleRows: defaultModuleRows };
      if (prev.length === 0) return [updater(base)];
      return prev.map((p) =>
        p.id === activeProfile.id
          ? updater({
              ...base,
              ...p,
              moduleRows:
                Array.isArray(p.moduleRows) && p.moduleRows.length > 0
                  ? p.moduleRows
                  : defaultModuleRows,
            })
          : p
      );
    });
  };

  const handleCreateProfile = () => {
    const created: AccessProfileItem = {
      ...EMPTY_PROFILE,
      id: `ap-${Date.now()}`,
      name: '',
      description: '',
      usersCount: 0,
      status: 'Active',
      roleName: roles[0]?.name || '',
      moduleRows: defaultModuleRows,
      dataAccessScope: 'Branch Level',
      recordVisibility: 'Branch Records',
      dataAccessLevels: { ...DEFAULT_DATA_ACCESS_LEVELS },
      otherSettings: { ...DEFAULT_OTHER_SETTINGS },
    };
    setProfiles((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setRightTab('data');
  };

  const persistProfile = async (isDraft: boolean) => {
    if (!activeProfile.name.trim()) {
      toast.error('Profile Name is required');
      return;
    }
    try {
      const payload = {
        ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
        Profile_Name: activeProfile.name.trim(),
        Description: activeProfile.description,
        Status: isDraft ? 'Draft' : activeProfile.status,
        Is_Draft: isDraft,
        Module_Feature_Access: previewModuleRows,
        Data_Access: {
          roleName: linkedRoleName,
          dataAccessScope: activeProfile.dataAccessScope,
          recordVisibility: activeProfile.recordVisibility,
          customDataRules: activeProfile.customDataRules || [],
        },
        Other_Settings: {
          ...otherSettings,
          customOtherSettings: activeProfile.customOtherSettings || [],
        },
      };
      if (/^\d+$/.test(activeProfile.id)) {
        await platformConfigApi.updateAccessProfile({ id: Number(activeProfile.id), ...payload });
        toast.success(
          isDraft
            ? `Saved "${activeProfile.name}" as draft`
            : `Updated access profile "${activeProfile.name}" in database`
        );
      } else {
        const created = await platformConfigApi.createAccessProfile(payload);
        const createdObj = created?.data || created;
        if (createdObj?.id) {
          const newId = String(createdObj.id);
          setProfiles((prev) =>
            prev.map((p) => (p.id === activeProfile.id ? { ...p, id: newId } : p))
          );
          setSelectedId(newId);
        }
        toast.success(
          isDraft
            ? `Saved "${activeProfile.name}" as draft`
            : `Created access profile "${activeProfile.name}" in database`
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save access profile');
    }
  };

  const activeCount = profiles.filter((p) => p.status === 'Active').length;
  const inactiveCount = profiles.length - activeCount;

  return (
    <div className="space-y-5">
      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex items-center gap-3">
          <Layers className="h-5 w-5 text-[#6222cc]" />
          <div>
            <p className="text-xs text-muted-foreground">Total Profiles</p>
            <p className="text-lg font-bold text-foreground">{profiles.length}</p>
          </div>
        </div>
        <div className="bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 rounded-xl p-4 shadow-sm flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <div>
            <p className="text-xs text-muted-foreground">Active Profiles</p>
            <p className="text-lg font-bold text-foreground">{activeCount}</p>
          </div>
        </div>
        <div className="bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 rounded-xl p-4 shadow-sm flex items-center gap-3">
          <PauseCircle className="h-5 w-5 text-rose-600" />
          <div>
            <p className="text-xs text-muted-foreground">Inactive Profiles</p>
            <p className="text-lg font-bold text-foreground">{inactiveCount}</p>
          </div>
        </div>
      </div>

      {/* 3-Column Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: Access Profiles List (4 cols) */}
        <section className="xl:col-span-4 bg-card border border-border rounded-xl p-5 shadow-sm flex flex-col space-y-3.5 h-full">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#6222cc]" />
              Access Profiles
            </h2>
            <Button
              type="button"
              size="sm"
              onClick={handleCreateProfile}
              className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Profile
            </Button>
          </div>

          <div className="relative">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search profile..."
              className="pl-8 h-9 text-xs"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-2 text-left font-semibold">#</th>
                  <th className="py-2 text-left font-semibold">Profile Name</th>
                  <th className="py-2 text-center font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((p, idx) => (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedId(p.id)}
                    className={cn(
                      'cursor-pointer',
                      p.id === activeProfile.id ? 'bg-[#6222cc]/10' : 'hover:bg-muted/30'
                    )}
                  >
                    <td className="py-2 text-muted-foreground">{idx + 1}</td>
                    <td className="py-2 font-semibold text-foreground">{p.name || 'Untitled Profile'}</td>
                    <td className="py-2 text-center">
                      <Badge
                        variant="ghost"
                        className={cn(
                          'text-[10px] px-2 py-0 rounded-full',
                          p.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        )}
                      >
                        {p.status}
                      </Badge>
                    </td>
                    <td
                      className="py-2 text-right space-x-1.5 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        title={p.status === 'Active' ? 'Pause (Make Inactive)' : 'Activate'}
                        onClick={async () => {
                          const nextStatus = p.status === 'Active' ? 'Inactive' : 'Active';
                          if (/^\d+$/.test(String(p.id))) {
                            try {
                              await platformConfigApi.updateAccessProfile({
                                id: Number(p.id),
                                Status: nextStatus,
                              });
                            } catch (err: any) {
                              toast.error(err?.message || 'Failed to update status');
                              return;
                            }
                          }
                          setProfiles((prev) =>
                            prev.map((x) => (x.id === p.id ? { ...x, status: nextStatus } : x))
                          );
                          toast.success(
                            nextStatus === 'Inactive'
                              ? `Paused "${p.name || 'profile'}" (Inactive)`
                              : `Activated "${p.name || 'profile'}"`
                          );
                        }}
                        className="inline-flex items-center cursor-pointer align-middle"
                      >
                        {p.status === 'Active' ? (
                          <PauseCircle className="h-3.5 w-3.5 text-amber-600 hover:text-amber-700" />
                        ) : (
                          <PlayCircle className="h-3.5 w-3.5 text-emerald-600 hover:text-emerald-700" />
                        )}
                      </button>
                      <Pencil
                        onClick={() => setSelectedId(p.id)}
                        className="h-3.5 w-3.5 inline text-[#6222cc] cursor-pointer"
                      />
                      <Trash2
                        onClick={async () => {
                          if (/^\d+$/.test(String(p.id))) {
                            try {
                              await platformConfigApi.deleteAccessProfile(p.id);
                            } catch (err: any) {
                              toast.error(err?.message || 'Failed to delete access profile');
                              return;
                            }
                          }
                          setProfiles((prev) => prev.filter((x) => x.id !== p.id));
                          toast.success(`Deleted "${p.name || 'profile'}"`);
                        }}
                        className="h-3.5 w-3.5 inline text-muted-foreground hover:text-destructive cursor-pointer"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Middle: Profile Details + Permission Summary (3 cols) */}
        <div className="xl:col-span-3 flex flex-col gap-4 h-full">
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3 mt-auto">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <UserCog className="h-4 w-4 text-[#6222cc]" />
              Profile Details
            </h2>
            <div className="space-y-2.5 text-xs">
              <div className="space-y-1">
                <Label className="text-xs">
                  Profile Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={activeProfile.name}
                  onChange={(e) =>
                    updateProfile((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="e.g., Admission Branch Access"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Description</Label>
                <Textarea
                  value={activeProfile.description}
                  onChange={(e) =>
                    updateProfile((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Describe data access scope..."
                  rows={3}
                  className="text-xs resize-none"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Linked Role (Read-Only Preview)</Label>
                <WritableSelect
                  value={linkedRoleName}
                  onChange={(val) =>
                    updateProfile((p) => ({ ...p, roleName: val }))
                  }
                  options={roles.map((r) => r.name)}
                  placeholder="Select role..."
                  className="w-full"
                  inputClassName="h-9 text-xs"
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-medium">Status</span>
                <div className="flex items-center gap-2">
                  <ToggleSwitch
                    checked={activeProfile.status === 'Active'}
                    onCheckedChange={(v) =>
                      updateProfile((p) => ({
                        ...p,
                        status: v ? 'Active' : 'Inactive',
                      }))
                    }
                  />
                  <span className="font-semibold">{activeProfile.status}</span>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3 mt-auto">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#6222cc]" />
              Permission Summary
            </h3>
            <div className="grid grid-cols-2 gap-2 text-center text-xs">
              {[
                ['Modules (Role)', previewModuleRows.length],
                ['Features (Role)', previewFeatures.length],
                ['Custom Rules', (activeProfile.customDataRules || []).filter((r) => r.enabled).length],
                ['Other Settings', Object.values(otherSettings).filter(Boolean).length],
              ].map(([k, v]) => (
                <div
                  key={String(k)}
                  className="rounded-lg border border-border bg-muted/25 p-2.5"
                >
                  <p className="text-[11px] text-muted-foreground">{k}</p>
                  <p className="text-base font-bold text-foreground">{v}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Role Read-Only Preview + Data Access + Other Settings (5 cols) */}
        <section className="xl:col-span-5 bg-card border border-border rounded-xl p-5 shadow-sm flex flex-col space-y-4 h-full">
          <div className="flex flex-wrap gap-1.5 border-b border-border pb-2">
            {(
              [
                { id: 'modules', label: 'Module & Feature Access', icon: Layers },
                { id: 'data', label: 'Data Access', icon: Database },
                { id: 'other', label: 'Other Settings', icon: Settings },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setRightTab(t.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer',
                    rightTab === t.id
                      ? 'bg-[#6222cc] text-white font-semibold'
                      : 'text-muted-foreground hover:bg-muted'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {rightTab === 'modules' ? (
            <div className="space-y-3.5">
              <div className="rounded-lg bg-[#6222cc]/5 border border-[#6222cc]/20 p-2.5 flex items-center gap-2 text-[11px]">
                <Info className="h-3.5 w-3.5 text-[#6222cc] shrink-0" />
                <span>
                  Read-only preview from Role{' '}
                  <strong>&quot;{linkedRole?.name || 'None'}&quot;</strong>. Configure module &amp;
                  feature permissions in <strong>Roles &amp; Access</strong>.
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="py-2 text-left font-semibold">Module</th>
                      <th className="py-2 text-left font-semibold">Access Level</th>
                      <th className="py-2 text-center font-semibold">C</th>
                      <th className="py-2 text-center font-semibold">V</th>
                      <th className="py-2 text-center font-semibold">E</th>
                      <th className="py-2 text-center font-semibold">D</th>
                      <th className="py-2 text-center font-semibold">A</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {previewModuleRows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-4 text-center text-muted-foreground">
                          No modules enabled for this role.
                        </td>
                      </tr>
                    ) : (
                      previewModuleRows.map((row) => (
                        <tr key={row.id}>
                          <td className="py-2 font-semibold text-foreground">{row.module}</td>
                          <td className="py-2">
                            <Badge variant="secondary" className="text-[10px]">
                              {row.accessLevel}
                            </Badge>
                          </td>
                          {(['create', 'view', 'edit', 'delete', 'approve'] as const).map((k) => (
                            <td key={k} className="py-2 text-center">
                              <div className="flex justify-center">
                                <Checkbox checked={row.actions[k]} disabled />
                              </div>
                            </td>
                          ))}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {previewFeatures.length > 0 && (
                <div className="border-t border-border pt-3 space-y-2">
                  <p className="text-[11px] font-semibold text-muted-foreground">
                    Role Features ({previewFeatures.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {previewFeatures.map((f) => (
                      <Badge key={f.name} variant="outline" className="text-[10px]">
                        {f.name} • {f.level}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : rightTab === 'data' ? (
            <div className="space-y-4 text-xs">
              <div className="space-y-2">
                <Label className="text-xs font-semibold">Which records can this user see?</Label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    { value: 'Own Records', desc: 'Only records created by this user' },
                    { value: 'Assigned Records', desc: 'Records assigned to this user' },
                    { value: 'Branch Records', desc: 'All records in the user’s branch' },
                    { value: 'All Records', desc: 'All organization-wide records' },
                  ].map((opt) => {
                    const currentScope =
                      activeProfile.dataAccessScope === 'All Access' ||
                      activeProfile.dataAccessScope === 'Organization-wide'
                        ? 'All Records'
                        : activeProfile.dataAccessScope === 'Branch Level'
                          ? 'Branch Records'
                          : activeProfile.dataAccessScope || 'Own Records';
                    const checked = currentScope === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-colors ${
                          checked
                            ? 'border-[#6222cc] bg-[#6222cc]/5'
                            : 'border-border hover:bg-muted/40'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`record-scope-${activeProfile.id}`}
                          checked={checked}
                          onChange={() =>
                            updateProfile((p) => ({
                              ...p,
                              dataAccessScope: opt.value,
                              recordVisibility: opt.value,
                              dataAccessLevels: {
                                ownRecords: opt.value === 'Own Records',
                                assignedRecords: opt.value === 'Assigned Records',
                                branchRecords: opt.value === 'Branch Records',
                                orgWideRecords: opt.value === 'All Records',
                              },
                            }))
                          }
                          className="mt-0.5 accent-[#6222cc]"
                        />
                        <div>
                          <p className="font-semibold text-foreground">{opt.value}</p>
                          <p className="text-[11px] text-muted-foreground">{opt.desc}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <Label className="text-xs font-semibold">Extra conditions (optional)</Label>
                {(activeProfile.customDataRules || []).length > 0 && (
                  <div className="border border-border rounded-xl divide-y divide-border/70">
                    {(activeProfile.customDataRules || []).map((rule) => (
                      <div key={rule.id} className="p-3 flex items-center justify-between gap-3">
                        <span className="font-semibold text-foreground">{rule.label}</span>
                        <div className="flex items-center gap-2">
                          <ToggleSwitch
                            checked={rule.enabled}
                            onCheckedChange={(v) =>
                              updateProfile((p) => ({
                                ...p,
                                customDataRules: (p.customDataRules || []).map((r) =>
                                  r.id === rule.id ? { ...r, enabled: v } : r
                                ),
                              }))
                            }
                          />
                          <Trash2
                            onClick={() =>
                              updateProfile((p) => ({
                                ...p,
                                customDataRules: (p.customDataRules || []).filter(
                                  (r) => r.id !== rule.id
                                ),
                              }))
                            }
                            className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive cursor-pointer"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                  <select
                    value={extraField}
                    onChange={(e) => setExtraField(e.target.value)}
                    aria-label="Condition Field"
                    className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs focus:border-[#6222cc] focus:outline-none"
                  >
                    <option value="Status">Status</option>
                    <option value="Priority">Priority</option>
                    <option value="Stage">Stage</option>
                    <option value="Department">Department</option>
                  </select>
                  <select
                    value={extraCond}
                    onChange={(e) => setExtraCond(e.target.value)}
                    aria-label="Condition Operator"
                    className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs focus:border-[#6222cc] focus:outline-none"
                  >
                    <option value="is">is</option>
                    <option value="is not">is not</option>
                    <option value="contains">contains</option>
                  </select>
                  <select
                    value={extraVal}
                    onChange={(e) => setExtraVal(e.target.value)}
                    aria-label="Condition Value"
                    className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs focus:border-[#6222cc] focus:outline-none"
                  >
                    <option value="Closed">Closed</option>
                    <option value="Open">Open</option>
                    <option value="Active">Active</option>
                    <option value="Archived">Archived</option>
                    <option value="High">High</option>
                  </select>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const label = `${extraField} ${extraCond} ${extraVal}`;
                      updateProfile((p) => ({
                        ...p,
                        customDataRules: [
                          ...(p.customDataRules || []),
                          { id: `cdr-${Date.now()}`, label, enabled: true },
                        ],
                        extraConditions: [
                          ...(p.extraConditions || []),
                          { id: `ec-${Date.now()}`, field: extraField, condition: extraCond, value: extraVal },
                        ],
                      }));
                    }}
                    className="h-8 text-xs shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Add Condition
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="border border-border rounded-xl divide-y divide-border/70">
                {(
                  [
                    ['importAllowed', 'Import Allowed', 'Allow bulk importing records'],
                    ['printAllowed', 'Print Allowed', 'Allow printing records and reports'],
                    ['downloadAllowed', 'Download Allowed', 'Allow downloading attachments and documents'],
                  ] as const
                ).map(([key, title, desc]) => (
                  <div key={key} className="p-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-foreground">{title}</p>
                      <p className="text-[11px] text-muted-foreground">{desc}</p>
                    </div>
                    <ToggleSwitch
                      checked={otherSettings[key]}
                      onCheckedChange={(v) =>
                        updateProfile((p) => ({
                          ...p,
                          otherSettings: {
                            ...(p.otherSettings || DEFAULT_OTHER_SETTINGS),
                            [key]: v,
                          },
                        }))
                      }
                    />
                  </div>
                ))}
                {(activeProfile.customOtherSettings || []).map((item) => (
                  <div key={item.id} className="p-3 flex items-center justify-between gap-3">
                    <span className="font-semibold text-foreground">{item.label}</span>
                    <div className="flex items-center gap-2">
                      <ToggleSwitch
                        checked={item.enabled}
                        onCheckedChange={(v) =>
                          updateProfile((p) => ({
                            ...p,
                            customOtherSettings: (p.customOtherSettings || []).map((s) =>
                              s.id === item.id ? { ...s, enabled: v } : s
                            ),
                          }))
                        }
                      />
                      <Trash2
                        onClick={() =>
                          updateProfile((p) => ({
                            ...p,
                            customOtherSettings: (p.customOtherSettings || []).filter(
                              (s) => s.id !== item.id
                            ),
                          }))
                        }
                        className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive cursor-pointer"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <Input
                  value={newOtherSettingText}
                  onChange={(e) => setNewOtherSettingText(e.target.value)}
                  placeholder="Write custom setting (e.g., Mask Phone Numbers)..."
                  className="h-8 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const label = newOtherSettingText.trim();
                    if (!label) return;
                    updateProfile((p) => ({
                      ...p,
                      customOtherSettings: [
                        ...(p.customOtherSettings || []),
                        { id: `cos-${Date.now()}`, label, enabled: true },
                      ],
                    }));
                    setNewOtherSettingText('');
                  }}
                  className="h-8 text-xs shrink-0"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Add
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border rounded-xl px-5 py-3.5 shadow-sm">
        <Button type="button" variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
          Back to Roles &amp; Access
        </Button>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => persistProfile(true)}
          >
            <Save className="h-3.5 w-3.5 mr-1.5" />
            Save as Draft
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => persistProfile(false)}
            className="bg-[#6222cc] hover:bg-[#521bb0] text-white font-semibold"
          >
            <Check className="h-3.5 w-3.5 mr-1.5" />
            Save Access Profile
          </Button>
        </div>
      </div>
    </div>
  );
}
