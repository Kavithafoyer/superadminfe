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
  UserSetupRecord,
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
    realTenants: tenantList,
    tenantRecords,
    tenantMap,
    selectedTenant,
    setSelectedTenant,
    selectedTenantId,
    selectedTenantDb,
  } = usePlatformTenants();

  useEffect(() => {
    if (selectedTenantId == null && tenantList.length > 0) {
      setSelectedTenant(tenantList[0]);
    }
  }, [selectedTenantId, tenantList, setSelectedTenant]);
  const [users, setUsers] = useState<PlatformUserItem[]>([]);
  const [roles, setRoles] = useState<SetupRoleItem[]>([]);
  const [profiles, setProfiles] = useState<AccessProfileItem[]>([]);
  const [moduleNames, setModuleNames] = useState<string[]>([]);
  const [featureNames, setFeatureNames] = useState<string[]>([]);
  const [branchOptions, setBranchOptions] = useState<string[]>([]);
  const [onboarding, setOnboarding] = useState<UserOnboardingDefaults>(DEFAULT_ONBOARDING);
  const [userSetups, setUserSetups] = useState<UserSetupRecord[]>([]);
  const [sysParamId, setSysParamId] = useState<number | undefined>(undefined);
  const [sysParamExtra, setSysParamExtra] = useState<Record<string, any>>({});
  const [defaultOrgId, setDefaultOrgId] = useState<number>(1);
  const [organizationOptions, setOrganizationOptions] = useState<Array<{ id: number; name: string }>>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    setDefaultOrgId(1);
    setOrganizationOptions([]);
    (async () => {
      try {
        const [usersRes, rolesRes, profilesRes, sysParamRes, orgRes, orgListRes] = await Promise.all([
          platformConfigApi.getUsersList(selectedTenantId ?? undefined, selectedTenantDb).catch(() => []),
          platformConfigApi.getRolesMaster(selectedTenantId ?? undefined, selectedTenantDb).catch(() => ({ data: [] })),
          platformConfigApi.getAccessProfiles(selectedTenantId ?? undefined).catch(() => []),
          platformConfigApi.getSystemParameterSetting(selectedTenantId ?? undefined).catch(() => null),
          platformConfigApi.getOrganizationSetting(selectedTenantId ?? undefined, selectedTenantDb).catch(() => null),
          platformConfigApi.getOrganizationsList(selectedTenantDb).catch(() => null),
        ]);
        if (!active) return;
        const pagedOrgs = Array.isArray(orgListRes)
          ? orgListRes
          : (orgListRes?.results || orgListRes?.data || []);
        const fallbackOrgs = Array.isArray(orgRes) ? orgRes : (orgRes?.results || orgRes?.data || (orgRes ? [orgRes] : []));
        const orgList = pagedOrgs.length > 0 ? pagedOrgs : fallbackOrgs;
        const mappedOrgOptions = orgList
          .filter((o: any) => o && o.id != null)
          .map((o: any) => ({
            id: Number(o.id),
            name: String(o.Organization_Name || o.Short_Name || `Organization #${o.id}`),
          }));
        setOrganizationOptions(mappedOrgOptions);
        const orgItem = orgList[0];
        if (orgItem?.id && Number.isFinite(Number(orgItem.id))) {
          setDefaultOrgId(Number(orgItem.id));
        }
        const extractedBranches = Array.from(
          new Set(
            orgList
              .flatMap((o: any) => [o?.Branch_Name, o?.City, o?.Organization_Name])
              .map((v: any) => String(v || "").trim())
              .filter(Boolean)
          )
        ) as string[];
        setBranchOptions(extractedBranches);

        // Resolve tenant's purchased Product_Id dynamically from PlatformTenantCRUD + planCRUD + ProductMasterCRUD
        Promise.allSettled([
          platformConfigApi.getProductMasters(),
          platformConfigApi.getSubscriptionPlans(),
        ]).then(async ([prodsSettled, plansSettled]) => {
          if (!active) return;
          const prodsRaw = prodsSettled.status === "fulfilled" ? prodsSettled.value : [];
          const prods = Array.isArray(prodsRaw) ? prodsRaw : (prodsRaw?.results || prodsRaw?.data || []);
          const plansRaw = plansSettled.status === "fulfilled" ? plansSettled.value : [];
          const plans = Array.isArray(plansRaw) ? plansRaw : (plansRaw?.results || plansRaw?.data || []);

          const tenantRec = tenantRecords.find(
            (t: any) =>
              (selectedTenantId != null && Number(t?.id) === Number(selectedTenantId)) ||
              String(t?.Tenant_Name || "").trim().toLowerCase() === String(selectedTenant || "").trim().toLowerCase()
          );

          let resolvedProductId: number | string | undefined = tenantRec?.Product_Id ?? tenantRec?.product_id;
          if (!resolvedProductId && tenantRec?.Plan_Name) {
            const matchedPlan = plans.find(
              (pl: any) => String(pl?.Plan_Name || pl?.plan_name || "").trim().toLowerCase() === String(tenantRec.Plan_Name).trim().toLowerCase()
            );
            if (matchedPlan?.Product_Id) {
              resolvedProductId = typeof matchedPlan.Product_Id === "object" ? matchedPlan.Product_Id.id : matchedPlan.Product_Id;
            }
          }
          if (!resolvedProductId && tenantRec?.Industry_Edition) {
            const tokens = String(tenantRec.Industry_Edition).toLowerCase().split(/\s+/).filter(Boolean);
            let bestScore = 0;
            for (const pr of prods) {
              const hay = `${pr?.Product_Name || ""} ${pr?.Category || ""} ${pr?.Product_Code || ""}`.toLowerCase();
              const score = tokens.reduce((acc, tok) => (hay.includes(tok) ? acc + 1 : acc), 0);
              if (score > bestScore) {
                bestScore = score;
                resolvedProductId = pr?.id;
              }
            }
          }

          const [modsSettled, featsSettled] = await Promise.allSettled([
            platformConfigApi.getModuleMasters(resolvedProductId ? { Product_Id: resolvedProductId } : undefined),
            platformConfigApi.getProductFeatures(resolvedProductId ? { Product_Id: resolvedProductId } : undefined),
          ]);
          if (!active) return;

          const modsRes = modsSettled.status === "fulfilled" ? modsSettled.value : [];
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

          const featsRes = featsSettled.status === "fulfilled" ? featsSettled.value : [];
          const rawFeats = Array.isArray(featsRes) ? featsRes : (featsRes?.results || featsRes?.data || []);
          const uniqueFeats = Array.from(
            new Set(
              rawFeats
                .filter((f: any) => f && f.Is_Active !== false && f.Status !== "Inactive" && f.Status !== "Disabled")
                .map((f: any) => String(f.Feature_Name || f.name || "").trim())
                .filter(Boolean)
            )
          ) as string[];
          setFeatureNames(uniqueFeats);

          setRoles((prev) =>
            prev.map((r, idx) => {
              const isAdmin = r.name.toLowerCase().includes("admin");
              const isManager = r.name.toLowerCase().includes("manager");
              const savedList = Array.isArray(r.savedModulePerms) ? r.savedModulePerms : [];
              const hasSaved = savedList.length > 0;
              const savedMap = new Map(
                savedList.map((m) => [String(m.name).toLowerCase(), String(m.accessLevel || "Full Access")])
              );
              const existingMap = new Map(
                (r.modulePerms || []).map((m) => [m.module.toLowerCase(), m])
              );
              const hasExisting = existingMap.size > 0;
              return {
                ...r,
                modulePerms: uniqueMods.map((modName, mIdx) => {
                  const prevMod = existingMap.get(modName.toLowerCase());
                  if (prevMod) {
                    return { ...prevMod, id: `rmp-${idx}-${mIdx}`, module: modName };
                  }
                  const savedLevel = savedMap.get(modName.toLowerCase());
                  return {
                    id: `rmp-${idx}-${mIdx}`,
                    module: modName,
                    accessLevel:
                      (savedLevel as any) ||
                      (isAdmin ? "Full Access" : isManager ? "Manage" : "View"),
                    enabled: hasSaved ? Boolean(savedLevel) : hasExisting ? false : true,
                  };
                }),
              };
            })
          );
        }).catch(() => null);

        const rawUsers = Array.isArray(usersRes) ? usersRes : (usersRes?.results || usersRes?.data || []);
        const filteredRawUsers =
          selectedTenantId != null && !selectedTenantDb
            ? rawUsers.filter((u: any) => {
                const uTenantId = u.Tenant_Id ?? u.tenant_id ?? null;
                const uOrgName = String(u.Organization_Name || u.tenant_name || "").trim().toLowerCase();
                return (
                  (uTenantId != null && Number(uTenantId) === Number(selectedTenantId)) ||
                  (uOrgName && uOrgName === String(selectedTenant || "").trim().toLowerCase())
                );
              })
            : rawUsers;
        const sortedRawUsers = [...filteredRawUsers].sort(
          (a: any, b: any) => Number(b?.id ?? 0) - Number(a?.id ?? 0)
        );
        const sysCfg =
          sysParamRes && typeof sysParamRes === "object" && sysParamRes.Config_JSON && typeof sysParamRes.Config_JSON === "object"
            ? sysParamRes.Config_JSON
            : {};
        const profileAssignments: Record<string, string> =
          sysCfg.user_profile_assignments && typeof sysCfg.user_profile_assignments === "object"
            ? sysCfg.user_profile_assignments
            : {};

        const mappedUsers: PlatformUserItem[] = sortedRawUsers.map((u: any, idx: number) => {
          const fullName =
            u.Full_Name ||
            [u.First_Name || u.first_name, u.Last_Name || u.last_name].filter(Boolean).join(" ") ||
            u.username ||
            u.email ||
            `User ${idx + 1}`;
          const initials = fullName
            .split(/\s+/)
            .slice(0, 2)
            .map((p: string) => p[0]?.toUpperCase() || "")
            .join("") || "U";
          const uname = String(u.username || "");
          return {
            id: String(u.id ?? idx),
            username: uname,
            initials,
            name: fullName,
            email: u.email || u.Email || "",
            mobile: u.Mobile_Number || u.PhoneNo || u.mobile || "-",
            role: u.Designation || u.designation || u.Role_Name || u.Roll_Name || u.role_name || u.UserType || "User",
            accessProfile: u.Access_Profile || (uname ? profileAssignments[uname] : "") || "",
            branch: u.Branch || u.Branch_Name || u.City || "",
            tenant: u.Organization_Name || u.tenant_name || selectedTenant || "",
            status: u.is_active === false || u.Is_Active === false ? "Inactive" : "Active",
            lastLogin: u.last_login ? new Date(u.last_login).toLocaleString("en-IN") : "Never",
            modules: Array.isArray(u.modules) ? u.modules : [],
            forcePasswordChange: Boolean(u.Password_Status ?? u.force_password_change),
            firstName: u.first_name || u.First_Name || "",
            lastName: u.last_name || u.Last_Name || "",
            designation: u.Designation || "",
            organizationId: u.Organization_Id != null ? Number(u.Organization_Id) : undefined,
            buildingNo: u.BuildingHuseNo != null ? Number(u.BuildingHuseNo) : 0,
            street: u.Street || "",
            area: u.Area || "",
            city: u.City || "",
            state: u.State || "",
            country: u.Country || "",
            userType: u.UserType || "User",
            url: u.Url || "",
            rollName: u.Roll_Name || "",
            reportingTo: u.Edu_Reporting_to != null ? Number(u.Edu_Reporting_to) : 0,
            reporterName: u.Edu_Reporter_Name || "",
            dailySummaryEmail: u.Daily_Summary_Email !== undefined ? Boolean(u.Daily_Summary_Email) : true,
          };
        });
        setUsers(mappedUsers);

        const uniqueMods = moduleNames;

        const rawRoles = Array.isArray(rolesRes) ? rolesRes : (rolesRes?.data || rolesRes?.results || []);
        const sortedRawRoles = [...rawRoles].sort(
          (a: any, b: any) => Number(b?.id ?? b?.Role_Id ?? 0) - Number(a?.id ?? a?.Role_Id ?? 0)
        );
        const mappedRoles: SetupRoleItem[] = sortedRawRoles.map((r: any, idx: number) => {
          const rName = r.Role_Name || r.Rolename || r.name || `Role ${idx + 1}`;
          const isAdmin = String(rName).toLowerCase().includes("admin");
          const isManager = String(rName).toLowerCase().includes("manager");
          const savedMods = Array.isArray(r.ModulePermissionNames) ? r.ModulePermissionNames : [];
          const savedForms = Array.isArray(r.FormPermissionNames) ? r.FormPermissionNames : [];
          const savedPerms: string[] = Array.isArray(r.PermissionNames)
            ? r.PermissionNames.map((p: any) => String(p).toLowerCase())
            : [];
          const hasSavedMods = savedMods.length > 0;
          const hasSavedPerms = savedPerms.length > 0;
          const savedModMap = new Map<string, string>(
            savedMods.map((m: any) => [String(m?.name || m).toLowerCase(), String(m?.accessLevel || "Full Access")])
          );
          const featurePermsMap: Record<string, { enabled: boolean; level: string }> = {};
          if (savedForms.length > 0) {
            for (const sf of savedForms) {
              const fName = String(sf?.name || sf || "").trim();
              if (fName) {
                featurePermsMap[fName] = {
                  enabled: true,
                  level: String(sf?.accessLevel || "Full Access"),
                };
              }
            }
          }
          return {
            id: String(r.id ?? r.Role_Id ?? idx),
            name: rName,
            description: r.Role_Description || r.Description || "",
            usersCount: mappedUsers.filter(
              (u) => u.role.toLowerCase() === String(rName).toLowerCase()
            ).length,
            status: r.Is_Active === false ? "Inactive" : "Active",
            permissionIds: Array.isArray(r.Permission) ? r.Permission.map(Number) : [],
            formPermissionIds: Array.isArray(r.FormPermissions) ? r.FormPermissions.map(Number) : [],
            savedModulePerms: savedMods.map((m: any) => ({
              name: String(m?.name || m),
              accessLevel: String(m?.accessLevel || "Full Access"),
            })),
            ...(Object.keys(featurePermsMap).length > 0 ? { featurePerms: featurePermsMap } : {}),
            modulePerms: uniqueMods.map((modName, mIdx) => {
              const matchedLevel = savedModMap.get(modName.toLowerCase());
              return {
                id: `rmp-${idx}-${mIdx}`,
                module: modName,
                accessLevel: (matchedLevel as any) || (isAdmin ? "Full Access" : isManager ? "Manage" : "View"),
                enabled: hasSavedMods ? Boolean(matchedLevel) : true,
              };
            }),
            actionRows: [
              {
                id: `act-${idx}-1`,
                label: "Module Actions",
                actions: hasSavedPerms
                  ? {
                      create: savedPerms.includes("create"),
                      view: savedPerms.includes("view"),
                      edit: savedPerms.includes("edit"),
                      delete: savedPerms.includes("delete"),
                      approve: savedPerms.includes("approve"),
                      export: savedPerms.includes("export"),
                    }
                  : {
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
        const sortedRawProfiles = [...rawProfiles].sort(
          (a: any, b: any) => Number(b?.id ?? 0) - Number(a?.id ?? 0)
        );
        const mappedProfiles: AccessProfileItem[] = sortedRawProfiles.map((p: any, idx: number) => {
          const pName = p.Profile_Name || p.name || `Profile ${idx + 1}`;
          const dataAccessObj = p.Data_Access && typeof p.Data_Access === "object" ? p.Data_Access : {};
          const otherObj = p.Other_Settings && typeof p.Other_Settings === "object" ? p.Other_Settings : {};
          const dataAccessLevels = {
            ownRecords: dataAccessObj.ownRecords !== false,
            assignedRecords: Boolean(dataAccessObj.assignedRecords ?? true),
            branchRecords: Boolean(dataAccessObj.branchRecords ?? false),
            orgWideRecords: Boolean(dataAccessObj.orgWideRecords ?? false),
          };
          const otherSettings = {
            exportAllowed: Boolean(otherObj.exportAllowed ?? true),
            importAllowed: Boolean(otherObj.importAllowed ?? false),
            printAllowed: Boolean(otherObj.printAllowed ?? true),
            downloadAllowed: Boolean(otherObj.downloadAllowed ?? true),
          };
          const modRows =
            Array.isArray(p.Module_Feature_Access) && p.Module_Feature_Access.length > 0
              ? p.Module_Feature_Access
              : Array.isArray(p.Module_Rows) && p.Module_Rows.length > 0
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
            modulesCount: modRows.filter((m: any) => m.selected !== false).length,
            featuresCount: Number(p.Features_Count ?? 0),
            dataAccessCount: Object.values(dataAccessLevels).filter(Boolean).length,
            roleName: String(dataAccessObj.roleName || mappedRoles[0]?.name || ""),
            moduleRows: modRows,
            dataAccessScope: dataAccessObj.dataAccessScope || p.Data_Access_Scope || p.Data_Restriction || "Branch Level",
            recordVisibility: dataAccessObj.recordVisibility || p.Record_Visibility || "Branch Records",
            dataAccessLevels,
            otherSettings,
            customDataRules: Array.isArray(dataAccessObj.customDataRules)
              ? dataAccessObj.customDataRules
              : [],
            customOtherSettings: Array.isArray(otherObj.customOtherSettings)
              ? otherObj.customOtherSettings
              : [],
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
          if (Array.isArray(cfg.user_setups)) {
            setUserSetups(cfg.user_setups);
          } else if (cfg.user_onboarding_defaults && typeof cfg.user_onboarding_defaults === "object") {
            const d = cfg.user_onboarding_defaults;
            setUserSetups([
              {
                id: "setup-1",
                setupName: `${d.defaultRole || "Default"} — ${d.defaultAccessProfile || "Profile"}`,
                ...DEFAULT_ONBOARDING,
                ...d,
                status: cfg.user_onboarding_is_draft ? "Draft" : "Active",
                updatedAt: new Date().toLocaleDateString("en-IN"),
              },
            ]);
          } else {
            setUserSetups([]);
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

  const handleAssignUserProfile = async (username: string, profileName: string) => {
    const nextAssignments = {
      ...(sysParamExtra.user_profile_assignments && typeof sysParamExtra.user_profile_assignments === "object"
        ? sysParamExtra.user_profile_assignments
        : {}),
      [username]: profileName,
    };
    const saved = await platformConfigApi.saveSystemParameterSetting({
      ...(sysParamId ? { id: sysParamId } : {}),
      ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
      Config_JSON: {
        ...sysParamExtra,
        user_profile_assignments: nextAssignments,
      },
    });
    if (saved?.id) setSysParamId(saved.id);
    setSysParamExtra((prev) => ({ ...prev, user_profile_assignments: nextAssignments }));
  };

  const handleSaveOnboarding = async (
    asDraft = false,
    nextSetups?: UserSetupRecord[],
    nextDefaults?: UserOnboardingDefaults
  ) => {
    const setupsToSave = nextSetups ?? userSetups;
    const defaultsToSave = nextDefaults ?? onboarding;
    try {
      const saved = await platformConfigApi.saveSystemParameterSetting({
        ...(sysParamId ? { id: sysParamId } : {}),
        ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
        Config_JSON: {
          ...sysParamExtra,
          user_onboarding_defaults: defaultsToSave,
          user_onboarding_is_draft: asDraft,
          user_setups: setupsToSave,
        },
      });
      if (saved?.id) setSysParamId(saved.id);
      setSysParamExtra((prev) => ({
        ...prev,
        user_onboarding_defaults: defaultsToSave,
        user_onboarding_is_draft: asDraft,
        user_setups: setupsToSave,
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
            roles={roles}
            profiles={profiles}
            roleOptions={roles.map((r) => r.name)}
            profileOptions={profiles.map((p) => p.name)}
            branchOptions={branchOptions}
            onboardingDefaults={onboarding}
            onGoRoles={() => navigateTab("roles-access")}
            tenantOptions={tenantList}
            tenantMap={tenantMap}
            selectedTenant={selectedTenant}
            selectedTenantId={selectedTenantId}
            selectedTenantDb={selectedTenantDb}
            defaultOrgId={defaultOrgId}
            organizationOptions={organizationOptions}
            moduleOptions={moduleNames}
            onAssignUserProfile={handleAssignUserProfile}
          />
        )}

        {initialTab === "roles-access" && (
          <RolesAccessTab
            roles={roles}
            setRoles={setRoles}
            selectedTenantId={selectedTenantId}
            selectedTenantDb={selectedTenantDb}
            defaultCreatedById={users.find((u) => /^\d+$/.test(String(u.id)))?.id}
            moduleOptions={moduleNames}
            featureOptions={featureNames}
            onBack={() => navigateTab("users")}
          />
        )}

        {initialTab === "access-profiles" && (
          <AccessProfilesTab
            profiles={profiles}
            setProfiles={setProfiles}
            roles={roles}
            selectedTenantId={selectedTenantId}
            moduleOptions={moduleNames}
            featureOptions={featureNames}
            onBack={() => navigateTab("roles-access")}
          />
        )}

        {initialTab === "user-setup" && (
          <UserSetupTab
            users={users}
            setUsers={setUsers}
            onboarding={onboarding}
            setOnboarding={setOnboarding}
            userSetups={userSetups}
            setUserSetups={setUserSetups}
            roleOptions={roles.map((r) => r.name)}
            profileOptions={profiles.map((p) => p.name)}
            branchOptions={branchOptions}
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
