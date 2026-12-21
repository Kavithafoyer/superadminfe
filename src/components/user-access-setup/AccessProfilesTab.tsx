'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import {
  Layers,
  CheckCircle2,
  PauseCircle,
  Users,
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
import type { AccessProfileItem } from './types';

const EMPTY_PROFILE: AccessProfileItem = {
  id: 'new',
  name: '',
  description: '',
  status: 'Active',
  usersCount: 0,
  modulesCount: 0,
  featuresCount: 0,
  dataAccessCount: 0,
  moduleRows: [],
  dataAccessScope: 'Own & Team',
  recordVisibility: 'Assigned Modules Only',
};

export function AccessProfilesTab({
  profiles,
  setProfiles,
  selectedTenantId = null,
  onBack,
}: {
  profiles: AccessProfileItem[];
  setProfiles: React.Dispatch<React.SetStateAction<AccessProfileItem[]>>;
  selectedTenantId?: number | null;
  onBack: () => void;
}) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(profiles[0]?.id || 'ap-1');
  const [rightTab, setRightTab] = useState<'modules' | 'data' | 'other'>('modules');

  useEffect(() => {
    let active = true;
    const loadProfiles = async () => {
      try {
        const res = await platformConfigApi.getAccessProfiles();
        if (!active || !Array.isArray(res)) return;
        const mapped: AccessProfileItem[] = res.map((p: any) => ({
          id: String(p.id),
          name: p.Profile_Name,
          description: p.Description || '',
          status: p.Status || 'Active',
          usersCount: Number(p.Users_Count || 0),
          modulesCount: Array.isArray(p.Module_Feature_Access) ? p.Module_Feature_Access.length : 0,
          featuresCount: 0,
          dataAccessCount: p.Data_Access ? 1 : 0,
          moduleRows: Array.isArray(p.Module_Feature_Access) ? p.Module_Feature_Access : [],
          dataAccessScope: p.Data_Access?.dataAccessScope || 'Own & Team',
          recordVisibility: p.Data_Access?.recordVisibility || 'Assigned Modules Only',
        }));
        setProfiles(mapped);
        if (mapped[0]) setSelectedId(mapped[0].id);
      } catch {
        // Keep initial profiles if offline
      }
    };
    loadProfiles();
    return () => { active = false; };
  }, []);

  const persistProfile = async (isDraft: boolean) => {
    try {
      const payload = {
        ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
        Profile_Name: activeProfile.name,
        Description: activeProfile.description,
        Status: isDraft ? 'Draft' : activeProfile.status,
        Is_Draft: isDraft,
        Module_Feature_Access: activeProfile.moduleRows,
        Data_Access: {
          dataAccessScope: activeProfile.dataAccessScope,
          recordVisibility: activeProfile.recordVisibility,
        },
        Other_Settings: {},
      };
      if (/^\d+$/.test(activeProfile.id)) {
        await platformConfigApi.updateAccessProfile({ id: Number(activeProfile.id), ...payload });
      } else {
        const created = await platformConfigApi.createAccessProfile(payload);
        if (created?.id) {
          const newId = String(created.id);
          setProfiles((prev) => prev.map((p) => (p.id === activeProfile.id ? { ...p, id: newId } : p)));
          setSelectedId(newId);
        }
      }
    } catch {
      // Ignore if offline
    }
    toast.success(isDraft ? `Saved "${activeProfile.name}" as draft` : `Saved access profile "${activeProfile.name}"`);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? profiles.filter((p) => p.name.toLowerCase().includes(q)) : profiles;
  }, [profiles, search]);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === selectedId) || profiles[0] || EMPTY_PROFILE,
    [profiles, selectedId]
  );

  const updateProfile = (updater: (p: AccessProfileItem) => AccessProfileItem) => {
    setProfiles((prev) => {
      if (prev.length === 0) return [updater(EMPTY_PROFILE)];
      return prev.map((p) => (p.id === activeProfile.id ? updater(p) : p));
    });
  };

  const handleCreateProfile = () => {
    const created: AccessProfileItem = {
      ...profiles[0],
      id: `ap-${Date.now()}`,
      name: `Custom Profile ${profiles.length + 1}`,
      description: 'Custom reusable access profile.',
      usersCount: 0,
      status: 'Active',
    };
    setProfiles((prev) => [created, ...prev]);
    setSelectedId(created.id);
    toast.success(`Created "${created.name}"`);
  };

  const activeCount = profiles.filter((p) => p.status === 'Active').length;
  const inactiveCount = profiles.length - activeCount;

  return (
    <div className="space-y-5">
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex items-center gap-3">
          <Users className="h-5 w-5 text-[#6222cc]" />
          <div>
            <p className="text-xs text-muted-foreground">Users Assigned</p>
            <p className="text-lg font-bold text-foreground">
              {profiles.reduce((sum, p) => sum + (Number(p.usersCount) || 0), 0)}
            </p>
          </div>
        </div>
      </div>

      {/* 3-Column Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Access Profiles List (4 cols) */}
        <section className="xl:col-span-4 bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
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
                  <th className="py-2 text-center font-semibold">Users</th>
                  <th className="py-2 w-12" />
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
                    <td className="py-2 font-semibold text-foreground">{p.name}</td>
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
                    <td className="py-2 text-center font-medium">{p.usersCount}</td>
                    <td
                      className="py-2 text-right space-x-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Pencil
                        onClick={() => setSelectedId(p.id)}
                        className="h-3.5 w-3.5 inline text-[#6222cc] cursor-pointer"
                      />
                      <Trash2
                        onClick={() => {
                          if (profiles.length <= 1) return;
                          setProfiles((prev) => prev.filter((x) => x.id !== p.id));
                          toast.success(`Deleted "${p.name}"`);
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
        <div className="xl:col-span-3 space-y-4">
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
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
                  rows={3}
                  className="text-xs resize-none"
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

          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#6222cc]" />
              Permission Summary
            </h3>
            <div className="grid grid-cols-2 gap-2 text-center text-xs">
              {[
                ['Modules', activeProfile.modulesCount],
                ['Features', activeProfile.featuresCount],
                ['Data Access', activeProfile.dataAccessCount],
                ['Users', activeProfile.usersCount],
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

        {/* Right: Module & Feature Access Matrix (5 cols) */}
        <section className="xl:col-span-5 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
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
            <div className="space-y-3">
              <div className="overflow-x-auto">
                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="py-2 text-left font-semibold">Module</th>
                      <th className="py-2 text-left font-semibold">Access Level</th>
                      <th className="py-2 text-center font-semibold">Features</th>
                      <th className="py-2 text-center font-semibold">C</th>
                      <th className="py-2 text-center font-semibold">V</th>
                      <th className="py-2 text-center font-semibold">E</th>
                      <th className="py-2 text-center font-semibold">D</th>
                      <th className="py-2 text-center font-semibold">A</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {activeProfile.moduleRows.map((row) => (
                      <tr key={row.id}>
                        <td className="py-2 font-semibold text-foreground">{row.module}</td>
                        <td className="py-2">
                          <select
                            value={row.accessLevel}
                            onChange={(e) =>
                              updateProfile((p) => ({
                                ...p,
                                moduleRows: p.moduleRows.map((r) =>
                                  r.id === row.id
                                    ? {
                                        ...r,
                                        accessLevel: e.target
                                          .value as typeof row.accessLevel,
                                      }
                                    : r
                                ),
                              }))
                            }
                            className="h-7 rounded border border-input bg-background px-1.5 text-[11px]"
                          >
                            <option value="Full Access">Full Access</option>
                            <option value="Manage">Manage</option>
                            <option value="View">View</option>
                            <option value="Limited">Limited</option>
                          </select>
                        </td>
                        <td className="py-2 text-center">
                          <Badge variant="secondary" className="text-[10px]">
                            {row.featuresCount} Features
                          </Badge>
                        </td>
                        {(['create', 'view', 'edit', 'delete', 'approve'] as const).map(
                          (k) => (
                            <td key={k} className="py-2 text-center">
                              <div className="flex justify-center">
                                <Checkbox
                                  checked={row.actions[k]}
                                  onCheckedChange={(c) =>
                                    updateProfile((p) => ({
                                      ...p,
                                      moduleRows: p.moduleRows.map((r) =>
                                        r.id === row.id
                                          ? {
                                              ...r,
                                              actions: {
                                                ...r.actions,
                                                [k]: Boolean(c),
                                              },
                                            }
                                          : r
                                      ),
                                    }))
                                  }
                                />
                              </div>
                            </td>
                          )
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-lg bg-[#6222cc]/5 border border-[#6222cc]/20 p-2.5 flex items-center gap-2 text-[11px]">
                <Info className="h-3.5 w-3.5 text-[#6222cc] shrink-0" />
                <span>
                  Checked features will be available to users with this access profile.
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <Label className="text-xs">Data Access Scope</Label>
                <Input
                  value={activeProfile.dataAccessScope}
                  onChange={(e) =>
                    updateProfile((p) => ({ ...p, dataAccessScope: e.target.value }))
                  }
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Record Visibility</Label>
                <Input
                  value={activeProfile.recordVisibility}
                  onChange={(e) =>
                    updateProfile((p) => ({ ...p, recordVisibility: e.target.value }))
                  }
                  className="h-9 text-xs"
                />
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
