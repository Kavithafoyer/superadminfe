"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  ChevronDown,
  Database,
  Layers,
  Puzzle,
  Settings,
  Shield,
  ShieldCheck,
  UserCog,
  Users,
  Webhook,
} from "lucide-react";
import {
  AccessProfileItem,
  DEFAULT_ONBOARDING,
  PlatformUserItem,
  SetupRoleItem,
  UserAccessSetupTabSlug,
  UserOnboardingDefaults,
} from "./types";
import { usePlatformTenants } from "@/hooks/usePlatformTenants";
import { platformConfigApi } from "@/service/api/platformConfigApi";
import { UsersTab } from "./UsersTab";
import { RolesAccessTab } from "./RolesAccessTab";
import { AccessProfilesTab } from "./AccessProfilesTab";
import { UserSetupTab } from "./UserSetupTab";

const STORAGE_KEYS = {
  users: "pegatto_uas_users_v1",
  roles: "pegatto_uas_roles_v1",
  profiles: "pegatto_uas_profiles_v1",
  onboarding: "pegatto_uas_onboarding_v1",
};

const PLATFORM_CONFIG_LINKS = [
  { label: "Product Configuration", href: "/platform-configuration", icon: Layers, active: false },
  { label: "Module Configuration", href: "/module-configuration", icon: Building2, active: false },
  { label: "Feature Configuration", href: "/feature-configuration", icon: Puzzle, active: false },
  { label: "User Access & Setup", href: "/user-access-setup/users", icon: Users, active: true },
  { label: "Plan Configuration", href: "/subscription-plans", icon: ShieldCheck, active: false },
  { label: "Data & Retention", href: "/data-retention-policy", icon: Database, active: false },
  { label: "Integration Setup", href: "/integrations/registry", icon: Webhook, active: false },
  { label: "System Settings", href: "/general-settings", icon: Settings, active: false },
];

const SUB_TABS: Array<{
  slug: UserAccessSetupTabSlug;
  label: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    slug: "users",
    label: "Users",
    title: "User Access & Setup",
    subtitle: "Manage users, roles, permissions, and access settings across the Pegatto platform.",
    icon: Users,
  },
  {
    slug: "roles-access",
    label: "Roles & Access",
    title: "Roles & Access",
    subtitle: "Define roles, assign module/feature permissions, and control data access for users.",
    icon: Shield,
  },
  {
    slug: "access-profiles",
    label: "Access Profiles",
    title: "Access Profile",
    subtitle: "Create and manage access profiles with predefined module, feature and data permissions.",
    icon: Layers,
  },
  {
    slug: "user-setup",
    label: "User Setup",
    title: "User Setup",
    subtitle: "Onboard, configure and manage platform users, their roles, access profiles and operational settings.",
    icon: UserCog,
  },
];

function loadStored<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function UserAccessSetupScreen({
  initialTab = "users",
}: {
  initialTab?: UserAccessSetupTabSlug;
}) {
  const router = useRouter();
  const {
    tenants: tenantList,
    tenantMap,
    selectedTenant,
    setSelectedTenant,
    selectedTenantId,
  } = usePlatformTenants();
  const [users, setUsers] = useState<PlatformUserItem[]>([]);
  const [roles, setRoles] = useState<SetupRoleItem[]>([]);
  const [profiles, setProfiles] = useState<AccessProfileItem[]>([]);
  const [moduleNames, setModuleNames] = useState<string[]>([]);
  const [onboarding, setOnboarding] = useState<UserOnboardingDefaults>(DEFAULT_ONBOARDING);
  const [sysParamId, setSysParamId] = useState<number | undefined>(undefined);
  const [sysParamExtra, setSysParamExtra] = useState<Record<string, any>>({});
  const [defaultOrgId, setDefaultOrgId] = useState<number>(1);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [usersRes, rolesRes, profilesRes, sysParamRes, orgRes] = await Promise.all([
          platformConfigApi.getUsersList(selectedTenantId ?? undefined).catch(() => []),
          platformConfigApi.getRolesMaster(selectedTenantId ?? undefined).catch(() => ({ data: [] })),
          platformConfigApi.getAccessProfiles(selectedTenantId ?? undefined).catch(() => []),
          platformConfigApi.getSystemParameterSetting(selectedTenantId ?? undefined).catch(() => null),
          platformConfigApi.getOrganizationSetting(selectedTenantId ?? undefined).catch(() => null),
        ]);
        if (!active) return;
        const orgItem = Array.isArray(orgRes) ? orgRes[0] : (orgRes?.results?.[0] || orgRes?.data?.[0] || orgRes);
        if (orgItem?.id && Number.isFinite(Number(orgItem.id))) {
          setDefaultOrgId(Number(orgItem.id));
        }

        // Load modules asynchronously so large payload never blocks Users/Roles/Profiles rendering
        platformConfigApi
          .getModuleMasters()
          .then((modsRes) => {
            if (!active) return;
            const rawMods = Array.isArray(modsRes) ? modsRes : (modsRes?.results || modsRes?.data || []);
            const uniqueMods = Array.from(
              new Set(
                rawMods
                  .filter((m: any) => m && m.Is_Active !== false && m.Status !== "Inactive")
                  .map((m: any) => String(m.Module_name || m.Module_Name || m.name || "").trim())
                  .filter(Boolean)
              )
            ) as string[];
            setModuleNames(uniqueMods);
            setRoles((prev) =>
              prev.map((r, idx) => {
                if (r.modulePerms.length > 0) return r;
                const isAdmin = r.name.toLowerCase().includes("admin");
                const isManager = r.name.toLowerCase().includes("manager");
                return {
                  ...r,
                  modulePerms: uniqueMods.map((modName, mIdx) => ({
                    id: `rmp-${idx}-${mIdx}`,
                    module: modName,
                    accessLevel: isAdmin ? "Full Access" : isManager ? "Manage" : "View",
                    enabled: true,
                  })),
                };
              })
            );
          })
          .catch(() => null);

        const rawUsers = Array.isArray(usersRes) ? usersRes : (usersRes?.results || usersRes?.data || []);
        const filteredRawUsers =
          selectedTenantId != null
            ? rawUsers.filter((u: any) => {
                const uTenantId = u.Tenant_Id ?? u.tenant_id ?? null;
                const uOrgName = String(u.Organization_Name || u.tenant_name || "").trim().toLowerCase();
                return (
                  (uTenantId != null && Number(uTenantId) === Number(selectedTenantId)) ||
                  (uOrgName && uOrgName === String(selectedTenant || "").trim().toLowerCase())
                );
              })
            : rawUsers;
        const mappedUsers: PlatformUserItem[] = filteredRawUsers.map((u: any, idx: number) => {
          const fullName =
            u.Full_Name ||
            [u.First_Name, u.Last_Name].filter(Boolean).join(" ") ||
            u.username ||
            u.email ||
            `User ${idx + 1}`;
          const initials = fullName
            .split(/\s+/)
            .slice(0, 2)
            .map((p: string) => p[0]?.toUpperCase() || "")
            .join("") || "U";
          return {
            id: String(u.id ?? idx),
            initials,
            name: fullName,
            email: u.email || u.Email || "",
            mobile: u.Mobile_Number || u.mobile || "-",
            role: u.Role_Name || u.role_name || (u.is_superuser ? "Super Admin" : "User"),
            accessProfile: u.Access_Profile || "Standard Platform Access",
            tenant: u.Organization_Name || u.tenant_name || selectedTenant || "Pegatto",
            status: u.is_active === false || u.Is_Active === false ? "Inactive" : "Active",
            lastLogin: u.last_login ? new Date(u.last_login).toLocaleString("en-IN") : "Never",
            modules: Array.isArray(u.modules) ? u.modules : [],
            forcePasswordChange: Boolean(u.force_password_change),
          };
        });
        setUsers(mappedUsers);

        const uniqueMods = moduleNames;

        const rawRoles = Array.isArray(rolesRes) ? rolesRes : (rolesRes?.data || rolesRes?.results || []);
        const mappedRoles: SetupRoleItem[] = rawRoles.map((r: any, idx: number) => {
          const rName = r.Role_Name || r.name || `Role ${idx + 1}`;
          const isAdmin = String(rName).toLowerCase().includes("admin");
          const isManager = String(rName).toLowerCase().includes("manager");
          return {
            id: String(r.id ?? r.Role_Id ?? idx),
            name: rName,
            description: r.Role_Description || "",
            usersCount: mappedUsers.filter(
              (u) => u.role.toLowerCase() === String(rName).toLowerCase()
            ).length,
            status: r.Is_Active === false ? "Inactive" : "Active",
            modulePerms: uniqueMods.map((modName, mIdx) => ({
              id: `rmp-${idx}-${mIdx}`,
              module: modName,
              accessLevel: isAdmin ? "Full Access" : isManager ? "Manage" : "View",
              enabled: true,
            })),
            actionRows: [
              {
                id: `act-${idx}-1`,
                label: "Module Actions",
                actions: {
                  create: isAdmin || isManager,
                  view: true,
                  edit: isAdmin || isManager,
                  delete: isAdmin,
                  approve: isAdmin,
                  export: isAdmin || isManager,
                },
              },
            ],
          };
        });
        setRoles(mappedRoles);

        const rawProfiles = Array.isArray(profilesRes) ? profilesRes : (profilesRes?.results || profilesRes?.data || []);
        const mappedProfiles: AccessProfileItem[] = rawProfiles.map((p: any, idx: number) => {
          const pName = p.Profile_Name || p.name || `Profile ${idx + 1}`;
          const modRows =
            Array.isArray(p.Module_Rows) && p.Module_Rows.length > 0
              ? p.Module_Rows
              : uniqueMods.slice(0, 8).map((modName, mIdx) => ({
                  id: `pmr-${idx}-${mIdx}`,
                  module: modName,
                  accessLevel: "Full Access" as const,
                  featuresCount: 0,
                  selected: true,
                  actions: {
                    create: true,
                    view: true,
                    edit: true,
                    delete: false,
                    approve: false,
                  },
                }));
          return {
            id: String(p.id ?? idx),
            name: pName,
            description: p.Description || "",
            status: p.Status === "Inactive" ? "Inactive" : "Active",
            usersCount:
              Number(p.Assigned_Users_Count ?? 0) ||
              mappedUsers.filter(
                (u) => u.accessProfile.toLowerCase() === String(pName).toLowerCase()
              ).length,
            modulesCount: modRows.filter((m: any) => m.selected).length,
            featuresCount: Number(p.Features_Count ?? modRows.length),
            dataAccessCount: Number(p.Data_Access_Count ?? 1),
            moduleRows: modRows,
            dataAccessScope: p.Data_Access_Scope || p.Data_Restriction || "Organization Only",
            recordVisibility: p.Record_Visibility || "All Tenant Records",
          };
        });
        setProfiles(mappedProfiles);

        if (sysParamRes && typeof sysParamRes === "object") {
          setSysParamId(sysParamRes.id);
          const cfg = sysParamRes.Config_JSON && typeof sysParamRes.Config_JSON === "object"
            ? sysParamRes.Config_JSON
            : {};
          setSysParamExtra(cfg);
          if (cfg.user_onboarding_defaults && typeof cfg.user_onboarding_defaults === "object") {
            setOnboarding((prev) => ({ ...prev, ...cfg.user_onboarding_defaults }));
          } else {
            setOnboarding({
              ...DEFAULT_ONBOARDING,
              defaultRole: mappedRoles[0]?.name || DEFAULT_ONBOARDING.defaultRole,
              defaultAccessProfile: mappedProfiles[0]?.name || DEFAULT_ONBOARDING.defaultAccessProfile,
              defaultLandingModule: uniqueMods[0] || DEFAULT_ONBOARDING.defaultLandingModule,
            });
          }
        }
      } catch (err) {
        console.error("Failed to load User Access & Setup data:", err);
      } finally {
        if (active) setHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedTenantId, selectedTenant]);

  const handleSaveOnboarding = async (asDraft = false) => {
    try {
      const saved = await platformConfigApi.saveSystemParameterSetting({
        ...(sysParamId ? { id: sysParamId } : {}),
        ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
        Config_JSON: {
          ...sysParamExtra,
          user_onboarding_defaults: onboarding,
          user_onboarding_is_draft: asDraft,
        },
      });
      if (saved?.id) setSysParamId(saved.id);
      setSysParamExtra((prev) => ({
        ...prev,
        user_onboarding_defaults: onboarding,
        user_onboarding_is_draft: asDraft,
      }));
      return true;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
    } catch {
      // ignore storage quota errors
    }
  }, [users, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.roles, JSON.stringify(roles));
    } catch {
      // ignore storage quota errors
    }
  }, [roles, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.profiles, JSON.stringify(profiles));
    } catch {
      // ignore storage quota errors
    }
  }, [profiles, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.onboarding, JSON.stringify(onboarding));
    } catch {
      // ignore storage quota errors
    }
  }, [onboarding, hydrated]);

  const currentTabMeta = SUB_TABS.find((t) => t.slug === initialTab) ?? SUB_TABS[0];
  const CurrentIcon = currentTabMeta.icon;

  const navigateTab = (slug: UserAccessSetupTabSlug) => {
    router.push(`/user-access-setup/${slug}`);
  };

  const handleBack = () => {
    if (initialTab === "roles-access") navigateTab("users");
    else if (initialTab === "access-profiles") navigateTab("roles-access");
    else if (initialTab === "user-setup") navigateTab("access-profiles");
  };

  return (
    <div className="min-h-screen bg-background text-foreground px-4 py-5 md:px-6">
      <div className="mx-auto max-w-[1440px] space-y-4">
        {/* Top Breadcrumb + Tenant Scope */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-foreground">
              <span>System Administration</span>
              <span className="text-muted-foreground">&gt;</span>
              <span>Platform Configuration</span>
              <span className="text-muted-foreground">&gt;</span>
              <span>User Access &amp; Setup</span>
              {initialTab !== "users" && (
                <>
                  <span className="text-muted-foreground">&gt;</span>
                  <span className="text-[#6222cc] dark:text-purple-400">
                    {currentTabMeta.title}
                  </span>
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {currentTabMeta.subtitle}
            </p>
          </div>

          <div className="relative shrink-0">
            <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6222cc] dark:text-purple-400" />
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              aria-label="Select Tenant"
              className="h-9 appearance-none rounded-lg border border-border bg-card pl-9 pr-8 text-xs font-medium text-foreground shadow-sm focus:border-[#6222cc] focus:outline-none"
            >
              {tenantList.map((tenant) => (
                <option key={tenant} value={tenant}>
                  Tenant: {tenant}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          </div>
        </div>

        {/* Platform Configuration 7-Tab Strip (shown on top-level Users view) */}
        {initialTab === "users" && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card p-1.5 shadow-sm">
            {PLATFORM_CONFIG_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                    item.active
                      ? "bg-[#6222cc] text-white shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        )}

        {/* Sub-module Header + 4-Tab Bar */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2.5">
            {initialTab !== "users" && (
              <button
                type="button"
                onClick={handleBack}
                aria-label="Go back"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-muted"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-400">
              <CurrentIcon className="h-4 w-4" />
            </div>
            <h1 className="text-base font-semibold text-foreground">
              {currentTabMeta.title}
            </h1>
          </div>

          <nav
            aria-label="User Access & Setup Tabs"
            className="flex flex-wrap items-center gap-1.5"
          >
            {SUB_TABS.map((tab) => {
              const TabIcon = tab.icon;
              const isActive = initialTab === tab.slug;
              return (
                <button
                  key={tab.slug}
                  type="button"
                  onClick={() => navigateTab(tab.slug)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? "bg-[#6222cc] text-white shadow-sm"
                      : "border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <TabIcon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Active Tab Content */}
        {initialTab === "users" && (
          <UsersTab
            users={users}
            setUsers={setUsers}
            rolesCount={roles.length}
            profilesCount={profiles.length}
            roleOptions={roles.map((r) => r.name)}
            profileOptions={profiles.map((p) => p.name)}
            tenantOptions={tenantList}
            tenantMap={tenantMap}
            selectedTenant={selectedTenant}
            selectedTenantId={selectedTenantId}
            defaultOrgId={defaultOrgId}
            moduleOptions={moduleNames}
          />
        )}

        {initialTab === "roles-access" && (
          <RolesAccessTab
            roles={roles}
            setRoles={setRoles}
            selectedTenantId={selectedTenantId}
            onBack={() => navigateTab("users")}
          />
        )}

        {initialTab === "access-profiles" && (
          <AccessProfilesTab
            profiles={profiles}
            setProfiles={setProfiles}
            selectedTenantId={selectedTenantId}
            onBack={() => navigateTab("roles-access")}
          />
        )}

        {initialTab === "user-setup" && (
          <UserSetupTab
            users={users}
            setUsers={setUsers}
            onboarding={onboarding}
            setOnboarding={setOnboarding}
            roleOptions={roles.map((r) => r.name)}
            profileOptions={profiles.map((p) => p.name)}
            moduleOptions={moduleNames}
            onSaveOnboarding={handleSaveOnboarding}
            onBack={() => navigateTab("access-profiles")}
            onGoCreateUser={() => navigateTab("users")}
          />
        )}
      </div>
    </div>
  );
}
