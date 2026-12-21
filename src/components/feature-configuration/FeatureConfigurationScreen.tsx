"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Box,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Copy,
  Database,
  FileText,
  Flag,
  GitBranch,
  GraduationCap,
  Info,
  Link2,
  ListChecks,
  PauseCircle,
  Pencil,
  Play,
  Plus,
  Puzzle,
  RotateCcw,
  Save,
  Search,
  Settings,
  Share2,
  Shield,
  Target,
  Trash2,
  UserCheck,
  Users,
  Workflow,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { platformConfigApi } from "@/service/api/platformConfigApi";
import { usePlatformTenants } from "@/hooks/usePlatformTenants";
import { ToggleSwitch } from "@/components/branding-ui/sharedControls";

const STORAGE_KEY = "pegatto_feature_configuration_v1";

interface FeatureItem {
  id: string;
  name: string;
  code: string;
  category: string;
  status: "Enabled" | "Disabled";
  displayOrder: number;
  description: string;
  customized?: boolean;
  fieldsConfig?: Array<{
    id: string;
    label: string;
    type: "Text" | "Email" | "Phone" | "Select" | "Number" | "Date";
    required: boolean;
    visible: boolean;
  }>;
  keyConfig: {
    websiteCapture: boolean;
    autoAssignment: boolean;
    aiScoring: boolean;
    duplicateCheck: boolean;
    followUpTasks: boolean;
    whatsappEmail: boolean;
    showInMobile: boolean;
    auditLogging: boolean;
  };
}

interface BusinessRule {
  id: string;
  name: string;
  condition: string;
  action: string;
  status: "Active" | "Inactive";
}

interface RolePermissionRow {
  role: string;
  accessLevel: "Full Access" | "Manage" | "Standard" | "Limited";
  view: boolean;
  create: boolean;
  edit: boolean;
  del: boolean;
  assign: boolean;
  exp: boolean;
}

const MODULES = [
  "Education",
  "IT (Projects)",
  "People (HRMS)",
  "Retail (POS)",
  "Real Estate",
  "CRM (Generic)",
];

const TENANTS = [
  "Foyer Technology Pvt. Ltd.",
  "Galaxy International School",
  "Apex Global Systems",
];

const INITIAL_FEATURES: FeatureItem[] = [
  {
    id: "feat-1",
    name: "Lead Management",
    code: "LEAD_MGMT",
    category: "Admissions",
    status: "Enabled",
    displayOrder: 1,
    description: "Capture, track and manage leads from multiple channels (Website, Forms, Social, Walk-in, etc.).",
    customized: true,
    keyConfig: {
      websiteCapture: true,
      autoAssignment: true,
      aiScoring: true,
      duplicateCheck: true,
      followUpTasks: true,
      whatsappEmail: true,
      showInMobile: true,
      auditLogging: true,
    },
  },
  {
    id: "feat-2",
    name: "Student Management",
    code: "STUDENT_MGMT",
    category: "Student",
    status: "Enabled",
    displayOrder: 2,
    description: "Manage student profiles, enrollment records, guardians, and academic documents.",
    customized: true,
    keyConfig: {
      websiteCapture: false,
      autoAssignment: true,
      aiScoring: false,
      duplicateCheck: true,
      followUpTasks: true,
      whatsappEmail: true,
      showInMobile: true,
      auditLogging: true,
    },
  },
  {
    id: "feat-3",
    name: "Admission Management",
    code: "ADMISSION_MGMT",
    category: "Admissions",
    status: "Enabled",
    displayOrder: 3,
    description: "End-to-end admission funnel, interviews, document verification, and seat allotment.",
    keyConfig: {
      websiteCapture: true,
      autoAssignment: true,
      aiScoring: true,
      duplicateCheck: true,
      followUpTasks: true,
      whatsappEmail: true,
      showInMobile: true,
      auditLogging: true,
    },
  },
  {
    id: "feat-4",
    name: "Fees Management",
    code: "FEES_MGMT",
    category: "Finance",
    status: "Enabled",
    displayOrder: 4,
    description: "Fee structures, installments, online receipts, scholarships, and defaulters tracking.",
    keyConfig: {
      websiteCapture: false,
      autoAssignment: false,
      aiScoring: false,
      duplicateCheck: false,
      followUpTasks: true,
      whatsappEmail: true,
      showInMobile: true,
      auditLogging: true,
    },
  },
  {
    id: "feat-5",
    name: "Attendance",
    code: "ATTENDANCE",
    category: "Academic",
    status: "Enabled",
    displayOrder: 5,
    description: "Daily and period-wise student attendance with instant parent alerts.",
    keyConfig: {
      websiteCapture: false,
      autoAssignment: false,
      aiScoring: false,
      duplicateCheck: false,
      followUpTasks: false,
      whatsappEmail: true,
      showInMobile: true,
      auditLogging: true,
    },
  },
  {
    id: "feat-6",
    name: "Examination & Results",
    code: "EXAM_RESULTS",
    category: "Academic",
    status: "Disabled",
    displayOrder: 6,
    description: "Exam scheduling, mark entry, gradebooks, and report card publishing.",
    keyConfig: {
      websiteCapture: false,
      autoAssignment: false,
      aiScoring: false,
      duplicateCheck: false,
      followUpTasks: false,
      whatsappEmail: false,
      showInMobile: true,
      auditLogging: true,
    },
  },
  {
    id: "feat-7",
    name: "Homework & Assignments",
    code: "HOMEWORK",
    category: "Academic",
    status: "Enabled",
    displayOrder: 7,
    description: "Publish daily assignments, track submissions, and provide teacher feedback.",
    keyConfig: {
      websiteCapture: false,
      autoAssignment: false,
      aiScoring: false,
      duplicateCheck: false,
      followUpTasks: true,
      whatsappEmail: true,
      showInMobile: true,
      auditLogging: false,
    },
  },
];

const INITIAL_RULES: BusinessRule[] = [
  {
    id: "rule-1",
    name: "Duplicate Lead Check",
    condition: "If Email OR Mobile already exists",
    action: "Block & Show Alert",
    status: "Active",
  },
  {
    id: "rule-2",
    name: "Auto Assignment",
    condition: "If New Lead",
    action: "Assign to Round-Robin",
    status: "Active",
  },
  {
    id: "rule-3",
    name: "Lead Expiry",
    condition: "No activity for 30 days",
    action: "Mark as Inactive",
    status: "Active",
  },
  {
    id: "rule-4",
    name: "Mandatory Fields",
    condition: "Lead Source, Name, Mobile",
    action: "Prevent Save",
    status: "Active",
  },
];

const INITIAL_ROLE_PERMS: RolePermissionRow[] = [
  {
    role: "Tenant Admin",
    accessLevel: "Full Access",
    view: true,
    create: true,
    edit: true,
    del: true,
    assign: true,
    exp: true,
  },
  {
    role: "Manager",
    accessLevel: "Manage",
    view: true,
    create: true,
    edit: true,
    del: false,
    assign: true,
    exp: true,
  },
  {
    role: "Sales Executive",
    accessLevel: "Standard",
    view: true,
    create: true,
    edit: true,
    del: false,
    assign: false,
    exp: false,
  },
  {
    role: "Counsellor",
    accessLevel: "Limited",
    view: true,
    create: false,
    edit: true,
    del: false,
    assign: false,
    exp: false,
  },
];

const STEPS = [
  { id: 1, label: "Select Module" },
  { id: 2, label: "Configure Features" },
  { id: 3, label: "Rules & Access" },
  { id: 4, label: "Review & Save" },
];

export function FeatureConfigurationScreen() {
  const router = useRouter();
  const { tenants: tenantList, selectedTenant, setSelectedTenant, selectedTenantId } = usePlatformTenants();
  const [step, setStep] = useState(2);
  const [moduleOptions, setModuleOptions] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedModule, setSelectedModule] = useState("");
  const [features, setFeatures] = useState<FeatureItem[]>([]);
  const [selectedFeatureId, setSelectedFeatureId] = useState("");
  const [featureDetailTab, setFeatureDetailTab] = useState<
    "settings" | "fields" | "rules" | "access" | "dependencies"
  >("settings");
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<"ALL" | "Enabled" | "Disabled">("ALL");

  // Step 3 states
  const [rules, setRules] = useState<BusinessRule[]>(INITIAL_RULES);
  const [rolePerms, setRolePerms] = useState<RolePermissionRow[]>([]);
  const [userPerms, setUserPerms] = useState<
    Array<{
      id: string;
      name: string;
      email: string;
      view: boolean;
      create: boolean;
      edit: boolean;
      del: boolean;
      assign: boolean;
      exp: boolean;
    }>
  >([]);
  const [dataOwnership, setDataOwnership] = useState({
    scope: "Own / Team / All Data",
    allowCrossTeamView: false,
    allowReassignOwnership: true,
    restrictExportToOwner: false,
  });
  const [accessTab, setAccessTab] = useState<"role" | "user" | "data">("role");

  const syncRolesFromMaster = async () => {
    try {
      const rolesRes = await platformConfigApi.getRolesMaster();
      const rawRoles = Array.isArray(rolesRes)
        ? rolesRes
        : (rolesRes?.data || rolesRes?.results || []);
      if (Array.isArray(rawRoles) && rawRoles.length > 0) {
        setRolePerms(
          rawRoles.map((r: any, idx: number) => {
            const name = String(r.Role_Name || r.name || `Role ${idx + 1}`);
            const isAdmin = name.toLowerCase().includes("admin");
            const isManager = name.toLowerCase().includes("manager");
            return {
              role: name,
              accessLevel: (isAdmin ? "Full Access" : isManager ? "Manage" : "Standard") as RolePermissionRow["accessLevel"],
              view: true,
              create: isAdmin || isManager,
              edit: isAdmin || isManager,
              del: isAdmin,
              assign: isAdmin || isManager,
              exp: isAdmin || isManager,
            };
          })
        );
        toast.success("Synced roles from Role Master");
      }
    } catch {
      toast.error("Failed to fetch roles from Role Master");
    }
  };
  const [advancedRules, setAdvancedRules] = useState({
    dependencyEnabled: true,
    dependencyValue: "Requires Contact Management",
    conditionalVisibility: true,
    visibilityValue: "Show when: Role = Sales Executive",
    fieldLevelAccess: true,
    dataScoping: true,
    dataScopingValue: "Own / Team / All Data",
    automationWorkflow: true,
    workflowValue: "Admission Workflow",
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const modRes = await platformConfigApi.getModuleMasters();
        if (!active) return;
        const modList = Array.isArray(modRes) ? modRes : (modRes?.results || modRes?.data || []);
        const seen = new Set<string>();
        const mapped: Array<{ id: string; name: string }> = [];
        modList
          .filter((m: any) => m.Is_Active !== false && m.Status !== "Inactive")
          .forEach((m: any, idx: number) => {
            const name = String(m.Module_name || m.Module_Name || m.name || `Module ${idx + 1}`).trim();
            if (!name || seen.has(name.toLowerCase())) return;
            seen.add(name.toLowerCase());
            mapped.push({ id: String(m.id ?? m.ModuleMasterId ?? idx), name });
          });
        setModuleOptions(mapped);
        if (mapped.length > 0) {
          setSelectedModule((prev) => (prev && mapped.some((m) => m.name === prev) ? prev : mapped[0].name));
        }
      } catch {
        setModuleOptions([]);
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedModule) return;
    let active = true;
    const loadFeatureConfig = async () => {
      try {
        const listRes = await platformConfigApi.getFeatureConfiguration({
          ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
          Module_Name: selectedModule,
        });
        if (!active) return;
        const rawList = Array.isArray(listRes)
          ? listRes
          : (listRes?.results || listRes?.data || (listRes?.Feature_Name ? [listRes] : []));
        const mappedFeatures: FeatureItem[] = rawList
          .filter((item: any) => item && item.Feature_Name)
          .map((item: any, idx: number) => ({
            id: item.source === "product_feature" ? `pf-${item.id}` : String(item.id ?? `feat-${idx}`),
            productFeatureId: item.source === "product_feature" ? String(item.id) : (item.Feature ? String(item.Feature) : undefined),
            name: String(item.Feature_Name),
            code: String(item.Feature_Code || item.Feature_Name || `FEAT_${idx + 1}`)
              .toUpperCase()
              .replace(/[^A-Z0-9]+/g, "_"),
            category: item.Category || selectedModule,
            status: item.Is_Enabled === false ? "Disabled" : "Enabled",
            displayOrder: idx + 1,
            description: item.Description || `${item.Feature_Name} for ${selectedModule}`,
            customized: true,
            keyConfig: {
              websiteCapture: true,
              autoAssignment: true,
              aiScoring: false,
              duplicateCheck: true,
              followUpTasks: true,
              whatsappEmail: true,
              showInMobile: true,
              auditLogging: true,
            },
          }));
        setFeatures(mappedFeatures);
        const activeFeat =
          mappedFeatures.find((f) => f.id === selectedFeatureId) || mappedFeatures[0];
        if (activeFeat) {
          setSelectedFeatureId(activeFeat.id);
        } else {
          setSelectedFeatureId("");
        }

        const res = activeFeat
          ? rawList.find((r: any) => String(r.id) === activeFeat.id) ||
            (await platformConfigApi.getFeatureConfiguration({
              ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
              Module_Name: selectedModule,
              Feature_Name: activeFeat.name,
            }))
          : null;
        if (!active || !res) return;
        if (Array.isArray(res.Business_Rules) && res.Business_Rules.length > 0) {
          setRules(
            res.Business_Rules.map((r: any) => ({
              id: String(r.id),
              name: r.Rule_Name,
              condition: r.Condition_Logic || "",
              action: r.Action || "",
              status: (r.Status || "Active") as "Active" | "Inactive",
            }))
          );
        }
        if (Array.isArray(res.Role_Access) && res.Role_Access.length > 0) {
          setRolePerms(res.Role_Access);
        } else {
          try {
            const rolesRes = await platformConfigApi.getRolesMaster();
            const rawRoles = Array.isArray(rolesRes)
              ? rolesRes
              : (rolesRes?.data || rolesRes?.results || []);
            if (active && Array.isArray(rawRoles) && rawRoles.length > 0) {
              setRolePerms(
                rawRoles.map((r: any, idx: number) => {
                  const name = String(r.Role_Name || r.name || `Role ${idx + 1}`);
                  const isAdmin = name.toLowerCase().includes("admin");
                  const isManager = name.toLowerCase().includes("manager");
                  return {
                    role: name,
                    accessLevel: (isAdmin ? "Full Access" : isManager ? "Manage" : "Standard") as RolePermissionRow["accessLevel"],
                    view: true,
                    create: isAdmin || isManager,
                    edit: isAdmin || isManager,
                    del: isAdmin,
                    assign: isAdmin || isManager,
                    exp: isAdmin || isManager,
                  };
                })
              );
            } else if (active) {
              setRolePerms(INITIAL_ROLE_PERMS);
            }
          } catch {
            if (active) setRolePerms(INITIAL_ROLE_PERMS);
          }
        }
        if (Array.isArray(res.User_Access) && res.User_Access.length > 0) {
          setUserPerms(res.User_Access);
        } else {
          try {
            const usersRes = await platformConfigApi.getUsersList();
            const rawUsers = Array.isArray(usersRes)
              ? usersRes
              : (usersRes?.results || usersRes?.data || []);
            if (active && Array.isArray(rawUsers)) {
              setUserPerms(
                rawUsers.slice(0, 20).map((u: any, idx: number) => ({
                  id: String(u.id ?? idx),
                  name:
                    u.Full_Name ||
                    [u.First_Name, u.Last_Name].filter(Boolean).join(" ") ||
                    u.username ||
                    u.email ||
                    `User ${idx + 1}`,
                  email: u.email || u.Email || "",
                  view: true,
                  create: idx === 0,
                  edit: idx === 0,
                  del: false,
                  assign: idx === 0,
                  exp: false,
                }))
              );
            }
          } catch {
            // keep empty userPerms if UsersList unavailable
          }
        }
        if (res.Data_Access_Ownership && typeof res.Data_Access_Ownership === "object" && Object.keys(res.Data_Access_Ownership).length > 0) {
          setDataOwnership((prev) => ({ ...prev, ...res.Data_Access_Ownership }));
        }
        setAdvancedRules((prev) => ({
          ...prev,
          dependencyEnabled: res.Feature_Dependency_Enabled ?? prev.dependencyEnabled,
          dependencyValue: res.Feature_Dependency_Value ?? prev.dependencyValue,
          conditionalVisibility: res.Conditional_Visibility_Enabled ?? prev.conditionalVisibility,
          visibilityValue: res.Conditional_Visibility_Value ?? prev.visibilityValue,
          fieldLevelAccess: res.Field_Level_Access_Enabled ?? prev.fieldLevelAccess,
          dataScoping: res.Data_Scoping_Enabled ?? prev.dataScoping,
          dataScopingValue: res.Data_Scoping_Value ?? prev.dataScopingValue,
          automationWorkflow: res.Automation_Workflow_Enabled ?? prev.automationWorkflow,
          workflowValue: res.Automation_Workflow_Value ?? prev.workflowValue,
        }));
      } catch {
        if (active) {
          setFeatures([]);
          setSelectedFeatureId("");
        }
      }
    };
    loadFeatureConfig();
    return () => { active = false; };
  }, [selectedModule, selectedTenantId]);

  const hasFeatures = features.length > 0;
  const currentFeature = useMemo<FeatureItem>(
    () =>
      features.find((f) => f.id === selectedFeatureId) ??
      features[0] ?? {
        id: "",
        name: "No Feature Selected",
        code: "",
        category: selectedModule || "",
        status: "Disabled",
        displayOrder: 1,
        description: "Click + Add Feature to create a feature for this module.",
        keyConfig: {
          websiteCapture: false,
          autoAssignment: false,
          aiScoring: false,
          duplicateCheck: false,
          followUpTasks: false,
          whatsappEmail: false,
          showInMobile: false,
          auditLogging: false,
        },
      },
    [features, selectedFeatureId, selectedModule]
  );

  const filteredFeatures = useMemo(() => {
    const q = search.trim().toLowerCase();
    return features.filter((f) => {
      const matchesQ =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.code.toLowerCase().includes(q);
      const matchesStatus = filterMode === "ALL" || f.status === filterMode;
      return matchesQ && matchesStatus;
    });
  }, [features, search, filterMode]);

  const updateCurrentFeature = (patch: Partial<FeatureItem>) => {
    if (!currentFeature) return;
    setFeatures((prev) =>
      prev.map((f) => (f.id === currentFeature.id ? { ...f, ...patch } : f))
    );
  };

  const handleAddFeature = async () => {
    const idx = features.length + 1;
    const featureName = `New Feature ${idx}`;
    try {
      const modObj = moduleOptions.find((m) => m.name === selectedModule);
      const createdRes = await platformConfigApi.createFeatureConfiguration({
        ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
        ...(modObj && /^\d+$/.test(modObj.id) ? { Module: Number(modObj.id) } : {}),
        Module_Name: selectedModule,
        Feature_Name: featureName,
        Is_Enabled: true,
        Role_Access: rolePerms,
        User_Access: userPerms,
        Data_Access_Ownership: dataOwnership,
      });
      const created: FeatureItem = {
        id: String(createdRes?.id ?? `feat-${Date.now()}`),
        name: createdRes?.Feature_Name || featureName,
        code: featureName.toUpperCase().replace(/[^A-Z0-9]+/g, "_"),
        category: selectedModule || "General",
        status: createdRes?.Is_Enabled === false ? "Disabled" : "Enabled",
        displayOrder: idx,
        description: "Custom module feature configuration.",
        keyConfig: currentFeature?.keyConfig ?? {
          websiteCapture: true,
          autoAssignment: true,
          aiScoring: false,
          duplicateCheck: true,
          followUpTasks: true,
          whatsappEmail: true,
          showInMobile: true,
          auditLogging: true,
        },
      };
      setFeatures((prev) => [...prev, created]);
      setSelectedFeatureId(created.id);
      toast.success(`Created "${created.name}" in database`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create feature");
    }
  };

  const handleDeleteFeature = async (feat: FeatureItem & { productFeatureId?: string }) => {
    try {
      if (String(feat.id).startsWith("pf-") && feat.productFeatureId) {
        await platformConfigApi.deleteProductFeature(feat.productFeatureId);
      } else if (/^\d+$/.test(String(feat.id))) {
        await platformConfigApi.deleteFeatureConfiguration(feat.id);
      }
      setFeatures((prev) => {
        const remaining = prev.filter((f) => f.id !== feat.id);
        if (selectedFeatureId === feat.id) {
          setSelectedFeatureId(remaining[0]?.id || "");
        }
        return remaining;
      });
      toast.success(`Deleted "${feat.name}" from database`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete feature");
    }
  };

  const handleAddRule = () => {
    const idx = rules.length + 1;
    setRules((prev) => [
      ...prev,
      {
        id: `rule-${Date.now()}`,
        name: `Custom Rule ${idx}`,
        condition: "If Status = Active",
        action: "Send Notification",
        status: "Active",
      },
    ]);
    toast.success("Added new business rule");
  };

  const handleSaveAll = async (asDraft = false) => {
    if (!hasFeatures || !currentFeature.id) {
      toast.error("Please add a feature before saving");
      return;
    }
    try {
      const existing = await platformConfigApi.getFeatureConfiguration({
        ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
        Module_Name: selectedModule,
        Feature_Name: currentFeature.name,
      });
      await platformConfigApi.saveFeatureConfiguration({
        ...(existing?.id ? { id: existing.id } : {}),
        Tenant_Id: selectedTenantId,
        Module_Name: selectedModule,
        Feature_Name: currentFeature.name,
        Is_Enabled: currentFeature.status === "Enabled",
        Is_Draft: asDraft,
        Feature_Dependency_Enabled: advancedRules.dependencyEnabled,
        Feature_Dependency_Value: advancedRules.dependencyValue,
        Conditional_Visibility_Enabled: advancedRules.conditionalVisibility,
        Conditional_Visibility_Value: advancedRules.visibilityValue,
        Field_Level_Access_Enabled: advancedRules.fieldLevelAccess,
        Data_Scoping_Enabled: advancedRules.dataScoping,
        Data_Scoping_Value: advancedRules.dataScopingValue,
        Automation_Workflow_Enabled: advancedRules.automationWorkflow,
        Automation_Workflow_Value: advancedRules.workflowValue,
        Role_Access: rolePerms,
        User_Access: userPerms,
        Data_Access_Ownership: dataOwnership,
        Business_Rules: rules.map((r) => ({
          Rule_Name: r.name,
          Condition_Logic: r.condition,
          Action: r.action,
          Status: r.status,
        })),
      });
    } catch {
      // Fallback to localStorage if offline
    }
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ features, rules, rolePerms, selectedModule })
      );
    } catch {
      // ignore
    }
    toast.success(
      asDraft
        ? `Saved "${currentFeature.name}" configuration as draft`
        : `Feature configuration for "${currentFeature.name}" created`
    );
  };

  const enabledCount = features.filter((f) => f.status === "Enabled").length;
  const disabledCount = features.length - enabledCount;
  const customizedCount = features.filter((f) => f.customized).length;

  return (
    <div className="min-h-screen bg-background px-4 py-5 text-foreground md:px-6">
      <div className="mx-auto max-w-[1440px] space-y-4">
        {/* Breadcrumb + Tenant */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
              <span>System Administration</span>
              <span className="text-muted-foreground">&gt;</span>
              <span>Platform Configuration</span>
              <span className="text-muted-foreground">&gt;</span>
              <span className="text-[#6222cc] dark:text-purple-400">Feature Configuration</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Configure module features, settings, rules, dependencies and access for each module.
            </p>
          </div>

          <div className="relative shrink-0">
            <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6222cc]" />
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              className="h-9 appearance-none rounded-lg border border-border bg-card pl-9 pr-8 text-xs font-medium shadow-sm focus:border-[#6222cc] focus:outline-none"
            >
              {tenantList.map((t) => (
                <option key={t} value={t}>
                  Tenant: {t}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          </div>
        </div>

        {/* 4-Step Wizard Header */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => (step > 1 ? setStep(step - 1) : router.push("/module-configuration"))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background hover:bg-muted"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc]">
              <Puzzle className="h-4 w-4" />
            </div>
            <h1 className="text-base font-semibold">Feature Configuration</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            {STEPS.map((s, idx) => {
              const done = step > s.id;
              const current = step === s.id;
              return (
                <React.Fragment key={s.id}>
                  <button
                    type="button"
                    onClick={() => setStep(s.id)}
                    className="flex items-center gap-2 text-xs font-medium"
                  >
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                        done || current
                          ? "bg-[#6222cc] text-white"
                          : "border border-border bg-muted text-muted-foreground"
                      }`}
                    >
                      {done ? <Check className="h-3.5 w-3.5" /> : s.id}
                    </span>
                    <span
                      className={
                        current
                          ? "font-semibold text-[#6222cc] dark:text-purple-400"
                          : "text-muted-foreground"
                      }
                    >
                      {s.id === 4 ? "Review & Create" : s.label}
                    </span>
                  </button>
                  {idx < STEPS.length - 1 && (
                    <div className="hidden h-px w-8 bg-border sm:block" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Step 1: Select Module */}
        {step === 1 && (
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4">
            <div>
              <h2 className="text-sm font-semibold">Select Module</h2>
              <p className="text-xs text-muted-foreground">
                Choose the product module whose features, business rules, and permissions you want to configure.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {moduleOptions.map((mod) => {
                const active = selectedModule === mod.name;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setSelectedModule(mod.name)}
                    className={`flex items-center justify-between rounded-xl border p-4 text-left transition-all ${
                      active
                        ? "border-[#6222cc] bg-[#6222cc]/8 shadow-sm"
                        : "border-border bg-background hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc]">
                        <GraduationCap className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{mod.name}</p>
                        <p className="text-xs text-muted-foreground">Click to configure features</p>
                      </div>
                    </div>
                    {active && <CheckCircle2 className="h-5 w-5 text-[#6222cc]" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2: Configure Features */}
        {step === 2 && (
          <>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-semibold">
                  Module <span className="text-rose-500">*</span>
                </span>
                <select
                  value={selectedModule}
                  onChange={(e) => setSelectedModule(e.target.value)}
                  className="h-9 min-w-[210px] rounded-lg border border-border bg-card px-3 text-xs font-medium shadow-sm"
                >
                  {moduleOptions.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2 shadow-sm">
                  <Puzzle className="h-5 w-5 text-[#6222cc]" />
                  <div>
                    <p className="text-[11px] text-muted-foreground">Total Features</p>
                    <p className="text-base font-bold">{features.length}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <div>
                    <p className="text-[11px] text-muted-foreground">Enabled</p>
                    <p className="text-base font-bold text-emerald-700 dark:text-emerald-300">
                      {enabledCount}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2 dark:border-rose-900/50 dark:bg-rose-950/30">
                  <PauseCircle className="h-5 w-5 text-rose-600" />
                  <div>
                    <p className="text-[11px] text-muted-foreground">Disabled</p>
                    <p className="text-base font-bold text-rose-700 dark:text-rose-300">
                      {disabledCount}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2 dark:border-amber-900/50 dark:bg-amber-950/30">
                  <Wrench className="h-5 w-5 text-amber-600" />
                  <div>
                    <p className="text-[11px] text-muted-foreground">Customized</p>
                    <p className="text-base font-bold text-amber-700 dark:text-amber-300">
                      {customizedCount}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              {/* Left Features Table */}
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <ListChecks className="h-4 w-4 text-[#6222cc]" />
                    <span>Features ({features.length})</span>
                  </h2>
                  <button
                    type="button"
                    onClick={handleAddFeature}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#6222cc] px-3 text-xs font-medium text-white hover:bg-[#521bb0]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Feature
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search feature..."
                      className="h-9 w-full rounded-lg border border-border bg-background pl-8 pr-3 text-xs focus:border-[#6222cc] focus:outline-none"
                    />
                  </div>
                  <select
                    value={filterMode}
                    onChange={(e) =>
                      setFilterMode(e.target.value as "ALL" | "Enabled" | "Disabled")
                    }
                    className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
                  >
                    <option value="ALL">All Features</option>
                    <option value="Enabled">Enabled</option>
                    <option value="Disabled">Disabled</option>
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                        <th className="p-2">#</th>
                        <th className="p-2">Feature Name</th>
                        <th className="p-2">Category</th>
                        <th className="p-2">Status</th>
                        <th className="p-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredFeatures.map((feat, i) => (
                        <tr
                          key={feat.id}
                          onClick={() => setSelectedFeatureId(feat.id)}
                          className={`cursor-pointer ${
                            feat.id === currentFeature.id
                              ? "bg-[#6222cc]/8 dark:bg-purple-950/30"
                              : "hover:bg-muted/40"
                          }`}
                        >
                          <td className="p-2 text-muted-foreground">{i + 1}</td>
                          <td className="p-2 font-semibold">{feat.name}</td>
                          <td className="p-2">
                            <span className="rounded-md bg-[#6222cc]/10 px-2 py-0.5 text-[11px] font-medium text-[#6222cc] dark:text-purple-300">
                              {feat.category}
                            </span>
                          </td>
                          <td className="p-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                feat.status === "Enabled"
                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                  : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                              }`}
                            >
                              {feat.status}
                            </span>
                          </td>
                          <td className="p-2 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedFeatureId(feat.id)}
                                className="rounded p-1 hover:bg-muted hover:text-[#6222cc]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const copyName = `${feat.name} Copy`;
                                  try {
                                    const modObj = moduleOptions.find((m) => m.name === selectedModule);
                                    const dupRes = await platformConfigApi.createFeatureConfiguration({
                                      ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
                                      ...(modObj && /^\d+$/.test(modObj.id) ? { Module: Number(modObj.id) } : {}),
                                      Module_Name: selectedModule,
                                      Feature_Name: copyName,
                                      Is_Enabled: feat.status === "Enabled",
                                    });
                                    const dup: FeatureItem = {
                                      ...feat,
                                      id: String(dupRes?.id ?? `feat-${Date.now()}`),
                                      name: copyName,
                                      code: `${feat.code}_COPY`,
                                    };
                                    setFeatures((prev) => [...prev, dup]);
                                    toast.success(`Duplicated "${feat.name}" in database`);
                                  } catch (err: any) {
                                    toast.error(err?.message || "Failed to duplicate feature");
                                  }
                                }}
                                className="rounded p-1 hover:bg-muted hover:text-[#6222cc]"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteFeature(feat)}
                                className="rounded p-1 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs text-muted-foreground">
                  <span>
                    Showing 1–{filteredFeatures.length} of {features.length} features
                  </span>
                  <div className="flex items-center gap-1">
                    <ChevronLeft className="h-4 w-4 opacity-50" />
                    <span className="flex h-6 w-6 items-center justify-center rounded bg-[#6222cc] text-white">
                      1
                    </span>
                    <ChevronRight className="h-4 w-4 opacity-50" />
                  </div>
                </div>
              </div>

              {/* Right Feature Detail Card */}
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-6 space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc]">
                      <Users className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold">{currentFeature.name}</h2>
                      <p className="text-[11px] text-muted-foreground">
                        {currentFeature.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        currentFeature.status === "Enabled"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {currentFeature.status}
                    </span>
                    <ToggleSwitch
                      checked={currentFeature.status === "Enabled"}
                      onCheckedChange={(v) =>
                        updateCurrentFeature({ status: v ? "Enabled" : "Disabled" })
                      }
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 border-b border-border pb-2.5">
                  {[
                    { id: "settings", label: "Feature Settings", icon: Settings },
                    { id: "fields", label: "Fields & Forms", icon: FileText },
                    { id: "rules", label: "Business Rules", icon: GitBranch },
                    { id: "access", label: "Access & Roles", icon: Users },
                    { id: "dependencies", label: "Dependencies", icon: Link2 },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() =>
                          setFeatureDetailTab(tab.id as typeof featureDetailTab)
                        }
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium ${
                          featureDetailTab === tab.id
                            ? "bg-[#6222cc] text-white"
                            : "text-muted-foreground hover:bg-muted"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {featureDetailTab === "settings" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium">
                          Feature Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={currentFeature.name}
                          onChange={(e) => updateCurrentFeature({ name: e.target.value })}
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">Status</label>
                        <select
                          value={currentFeature.status}
                          onChange={(e) =>
                            updateCurrentFeature({
                              status: e.target.value as "Enabled" | "Disabled",
                            })
                          }
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                        >
                          <option value="Enabled">Enabled</option>
                          <option value="Disabled">Disabled</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">
                          Category <span className="text-rose-500">*</span>
                        </label>
                        <select
                          value={currentFeature.category}
                          onChange={(e) => updateCurrentFeature({ category: e.target.value })}
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                        >
                          <option value="Admissions">Admissions</option>
                          <option value="Student">Student</option>
                          <option value="Finance">Finance</option>
                          <option value="Academic">Academic</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">Display Order</label>
                        <input
                          type="number"
                          value={currentFeature.displayOrder}
                          onChange={(e) =>
                            updateCurrentFeature({
                              displayOrder: Number(e.target.value) || 1,
                            })
                          }
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">Description</label>
                        <textarea
                          rows={2}
                          value={currentFeature.description}
                          onChange={(e) => updateCurrentFeature({ description: e.target.value })}
                          className="w-full rounded-lg border border-border bg-background p-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">Feature Code</label>
                        <input
                          type="text"
                          value={currentFeature.code}
                          onChange={(e) =>
                            updateCurrentFeature({ code: e.target.value.toUpperCase() })
                          }
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                        />
                      </div>
                    </div>

                    <div className="rounded-lg border border-border bg-muted/20 p-3">
                      <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold">
                        <Settings className="h-3.5 w-3.5 text-[#6222cc]" />
                        Key Configuration
                      </h3>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
                        {[
                          { key: "websiteCapture", label: "Allow Lead Capture from Website" },
                          { key: "followUpTasks", label: "Enable Follow-up & Tasks" },
                          { key: "autoAssignment", label: "Enable Auto Assignment" },
                          { key: "whatsappEmail", label: "Allow WhatsApp / Email Integration" },
                          { key: "aiScoring", label: "Enable AI Lead Scoring" },
                          { key: "showInMobile", label: "Show in Mobile App" },
                          { key: "duplicateCheck", label: "Duplicate Lead Check" },
                          { key: "auditLogging", label: "Audit Logging" },
                        ].map((row) => {
                          const k = row.key as keyof FeatureItem["keyConfig"];
                          return (
                            <div key={row.key} className="flex items-center justify-between gap-2">
                              <span>{row.label}</span>
                              <ToggleSwitch
                                checked={currentFeature.keyConfig[k]}
                                onCheckedChange={(v) =>
                                  updateCurrentFeature({
                                    keyConfig: { ...currentFeature.keyConfig, [k]: v },
                                  })
                                }
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {featureDetailTab === "fields" && (() => {
                  const fieldsList = currentFeature.fieldsConfig ?? [
                    { id: "fld-1", label: "Lead Name", type: "Text" as const, required: true, visible: true },
                    { id: "fld-2", label: "Mobile Number", type: "Phone" as const, required: true, visible: true },
                    { id: "fld-3", label: "Email Address", type: "Email" as const, required: false, visible: true },
                    { id: "fld-4", label: "Lead Source", type: "Select" as const, required: true, visible: true },
                  ];
                  const updateFields = (next: typeof fieldsList) =>
                    updateCurrentFeature({ fieldsConfig: next });
                  return (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-xs font-semibold">Fields &amp; Forms</h3>
                          <p className="text-[11px] text-muted-foreground">
                            Configure form fields, types, and visibility for {currentFeature.name}.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateFields([
                              ...fieldsList,
                              {
                                id: `fld-${Date.now()}`,
                                label: `Custom Field ${fieldsList.length + 1}`,
                                type: "Text",
                                required: false,
                                visible: true,
                              },
                            ])
                          }
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#6222cc] px-3 text-xs font-medium text-white hover:bg-[#521bb0]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Field
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                              <th className="p-2">Field Label</th>
                              <th className="p-2">Type</th>
                              <th className="p-2 text-center">Required</th>
                              <th className="p-2 text-center">Visible</th>
                              <th className="p-2 text-right"></th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {fieldsList.map((fld) => (
                              <tr key={fld.id}>
                                <td className="p-2">
                                  <input
                                    type="text"
                                    value={fld.label}
                                    onChange={(e) =>
                                      updateFields(
                                        fieldsList.map((f) =>
                                          f.id === fld.id ? { ...f, label: e.target.value } : f
                                        )
                                      )
                                    }
                                    className="h-7 w-full rounded border border-border bg-background px-2 text-xs"
                                  />
                                </td>
                                <td className="p-2">
                                  <select
                                    value={fld.type}
                                    onChange={(e) =>
                                      updateFields(
                                        fieldsList.map((f) =>
                                          f.id === fld.id
                                            ? { ...f, type: e.target.value as typeof fld.type }
                                            : f
                                        )
                                      )
                                    }
                                    className="h-7 rounded border border-border bg-background px-2 text-xs"
                                  >
                                    <option value="Text">Text</option>
                                    <option value="Email">Email</option>
                                    <option value="Phone">Phone</option>
                                    <option value="Select">Select</option>
                                    <option value="Number">Number</option>
                                    <option value="Date">Date</option>
                                  </select>
                                </td>
                                <td className="p-2 text-center">
                                  <input
                                    type="checkbox"
                                    checked={fld.required}
                                    onChange={() =>
                                      updateFields(
                                        fieldsList.map((f) =>
                                          f.id === fld.id ? { ...f, required: !f.required } : f
                                        )
                                      )
                                    }
                                    className="h-3.5 w-3.5 accent-[#6222cc]"
                                  />
                                </td>
                                <td className="p-2 text-center">
                                  <input
                                    type="checkbox"
                                    checked={fld.visible}
                                    onChange={() =>
                                      updateFields(
                                        fieldsList.map((f) =>
                                          f.id === fld.id ? { ...f, visible: !f.visible } : f
                                        )
                                      )
                                    }
                                    className="h-3.5 w-3.5 accent-[#6222cc]"
                                  />
                                </td>
                                <td className="p-2 text-right">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateFields(fieldsList.filter((f) => f.id !== fld.id))
                                    }
                                    className="rounded p-1 text-muted-foreground hover:text-rose-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()}

                {featureDetailTab === "rules" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-xs font-semibold">Business Rules</h3>
                        <p className="text-[11px] text-muted-foreground">
                          Validations, conditions, and automation rules for {currentFeature.name}.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddRule}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#6222cc] px-3 text-xs font-medium text-white hover:bg-[#521bb0]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Rule
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                            <th className="p-2">#</th>
                            <th className="p-2">Rule Name</th>
                            <th className="p-2">Condition</th>
                            <th className="p-2">Action</th>
                            <th className="p-2 text-right"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {rules.map((r, i) => (
                            <tr key={r.id}>
                              <td className="p-2 text-muted-foreground">{i + 1}</td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={r.name}
                                  placeholder="Rule name"
                                  onChange={(e) =>
                                    setRules((prev) =>
                                      prev.map((item) =>
                                        item.id === r.id ? { ...item, name: e.target.value } : item
                                      )
                                    )
                                  }
                                  className="h-7 w-full rounded border border-border bg-background px-2 text-xs font-medium"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={r.condition}
                                  placeholder="If condition..."
                                  onChange={(e) =>
                                    setRules((prev) =>
                                      prev.map((item) =>
                                        item.id === r.id ? { ...item, condition: e.target.value } : item
                                      )
                                    )
                                  }
                                  className="h-7 w-full rounded border border-border bg-background px-2 text-xs"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={r.action}
                                  placeholder="Action (e.g. Send Notification)"
                                  onChange={(e) =>
                                    setRules((prev) =>
                                      prev.map((item) =>
                                        item.id === r.id ? { ...item, action: e.target.value } : item
                                      )
                                    )
                                  }
                                  className="h-7 w-full rounded border border-border bg-background px-2 text-xs text-[#6222cc]"
                                />
                              </td>
                              <td className="p-2 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRules((prev) => prev.filter((item) => item.id !== r.id))
                                  }
                                  className="rounded p-1 text-muted-foreground hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {featureDetailTab === "access" && (
                  <div className="space-y-3">
                    <div>
                      <h3 className="text-xs font-semibold">Access &amp; Roles</h3>
                      <p className="text-[11px] text-muted-foreground">
                        Configure role permissions for {currentFeature.name}.
                      </p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                            <th className="p-2">Role</th>
                            <th className="p-2">Access Level</th>
                            <th className="p-2 text-center">View</th>
                            <th className="p-2 text-center">Create</th>
                            <th className="p-2 text-center">Edit</th>
                            <th className="p-2 text-center">Delete</th>
                            <th className="p-2 text-center">Assign</th>
                            <th className="p-2 text-center">Export</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {rolePerms.map((rp) => (
                            <tr key={rp.role}>
                              <td className="p-2 font-semibold">{rp.role}</td>
                              <td className="p-2">
                                <select
                                  value={rp.accessLevel}
                                  onChange={(e) =>
                                    setRolePerms((prev) =>
                                      prev.map((row) =>
                                        row.role === rp.role
                                          ? {
                                              ...row,
                                              accessLevel: e.target
                                                .value as RolePermissionRow["accessLevel"],
                                            }
                                          : row
                                      )
                                    )
                                  }
                                  className="h-7 rounded border border-border bg-background px-2 text-[11px]"
                                >
                                  <option value="Full Access">Full Access</option>
                                  <option value="Manage">Manage</option>
                                  <option value="Standard">Standard</option>
                                  <option value="Limited">Limited</option>
                                </select>
                              </td>
                              {(["view", "create", "edit", "del", "assign", "exp"] as const).map(
                                (field) => (
                                  <td key={field} className="p-2 text-center">
                                    <input
                                      type="checkbox"
                                      checked={rp[field]}
                                      onChange={() =>
                                        setRolePerms((prev) =>
                                          prev.map((row) =>
                                            row.role === rp.role
                                              ? { ...row, [field]: !row[field] }
                                              : row
                                          )
                                        )
                                      }
                                      className="h-3.5 w-3.5 accent-[#6222cc]"
                                    />
                                  </td>
                                )
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {featureDetailTab === "dependencies" && (
                  <div className="space-y-3 text-xs">
                    <div>
                      <h3 className="text-xs font-semibold">Dependencies &amp; Contextual Rules</h3>
                      <p className="text-[11px] text-muted-foreground">
                        Configure feature dependencies, data scoping, and workflow automation.
                      </p>
                    </div>
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-12 items-center gap-2">
                        <span className="col-span-4 font-medium">Feature Dependency</span>
                        <div className="col-span-2">
                          <ToggleSwitch
                            checked={advancedRules.dependencyEnabled}
                            onCheckedChange={(v) =>
                              setAdvancedRules({ ...advancedRules, dependencyEnabled: v })
                            }
                          />
                        </div>
                        <input
                          type="text"
                          list="feature-dep-options-step2"
                          value={advancedRules.dependencyValue}
                          placeholder="Type or select required feature"
                          onChange={(e) =>
                            setAdvancedRules({ ...advancedRules, dependencyValue: e.target.value })
                          }
                          className="col-span-6 h-8 rounded-lg border border-border bg-background px-2.5"
                        />
                        <datalist id="feature-dep-options-step2">
                          <option value="None" />
                          {features
                            .filter((f) => f.id !== currentFeature.id)
                            .map((f) => (
                              <option key={f.id} value={`Requires ${f.name}`} />
                            ))}
                        </datalist>
                      </div>
                      <div className="grid grid-cols-12 items-center gap-2">
                        <span className="col-span-4 font-medium">Conditional Visibility</span>
                        <div className="col-span-2">
                          <ToggleSwitch
                            checked={advancedRules.conditionalVisibility}
                            onCheckedChange={(v) =>
                              setAdvancedRules({ ...advancedRules, conditionalVisibility: v })
                            }
                          />
                        </div>
                        <input
                          type="text"
                          value={advancedRules.visibilityValue}
                          onChange={(e) =>
                            setAdvancedRules({ ...advancedRules, visibilityValue: e.target.value })
                          }
                          className="col-span-6 h-8 rounded-lg border border-border bg-background px-2.5"
                        />
                      </div>
                      <div className="grid grid-cols-12 items-center gap-2">
                        <span className="col-span-4 font-medium">Data Scoping</span>
                        <div className="col-span-2">
                          <ToggleSwitch
                            checked={advancedRules.dataScoping}
                            onCheckedChange={(v) =>
                              setAdvancedRules({ ...advancedRules, dataScoping: v })
                            }
                          />
                        </div>
                        <select
                          value={advancedRules.dataScopingValue}
                          onChange={(e) =>
                            setAdvancedRules({ ...advancedRules, dataScopingValue: e.target.value })
                          }
                          className="col-span-6 h-8 rounded-lg border border-border bg-background px-2.5"
                        >
                          <option value="Own / Team / All Data">Own / Team / All Data</option>
                          <option value="Own Data Only">Own Data Only</option>
                          <option value="All Organization Data">All Organization Data</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-12 items-center gap-2">
                        <span className="col-span-4 font-medium">Automation (Workflow)</span>
                        <div className="col-span-2">
                          <ToggleSwitch
                            checked={advancedRules.automationWorkflow}
                            onCheckedChange={(v) =>
                              setAdvancedRules({ ...advancedRules, automationWorkflow: v })
                            }
                          />
                        </div>
                        <input
                          type="text"
                          value={advancedRules.workflowValue}
                          onChange={(e) =>
                            setAdvancedRules({ ...advancedRules, workflowValue: e.target.value })
                          }
                          className="col-span-6 h-8 rounded-lg border border-border bg-background px-2.5"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Step 3: Rules & Access */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-sm">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold">
                    Module <span className="text-rose-500">*</span>
                  </span>
                  <select
                    value={selectedModule}
                    onChange={(e) => setSelectedModule(e.target.value)}
                    className="h-9 rounded-lg border border-border bg-background px-3"
                  >
                    {moduleOptions.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold">
                    Feature <span className="text-rose-500">*</span>
                  </span>
                  <select
                    value={selectedFeatureId}
                    onChange={(e) => setSelectedFeatureId(e.target.value)}
                    className="h-9 rounded-lg border border-border bg-background px-3"
                  >
                    {features.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  {currentFeature.status}
                </span>
                <ToggleSwitch
                  checked={currentFeature.status === "Enabled"}
                  onCheckedChange={(v) =>
                    updateCurrentFeature({ status: v ? "Enabled" : "Disabled" })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              {/* Business Rules */}
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-6 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">Business Rules</h2>
                    <p className="text-[11px] text-muted-foreground">
                      Define validations, conditions and automation rules for this feature.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddRule}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#6222cc] px-3 text-xs font-medium text-white hover:bg-[#521bb0]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Rule
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                        <th className="p-2">#</th>
                        <th className="p-2">Rule Name</th>
                        <th className="p-2">Condition / Logic</th>
                        <th className="p-2">Action</th>
                        <th className="p-2">Status</th>
                        <th className="p-2 text-right"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {rules.map((r, i) => (
                        <tr key={r.id}>
                          <td className="p-2 text-muted-foreground">{i + 1}</td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={r.name}
                              onChange={(e) =>
                                setRules((prev) =>
                                  prev.map((item) =>
                                    item.id === r.id ? { ...item, name: e.target.value } : item
                                  )
                                )
                              }
                              className="h-7 w-full rounded border border-border bg-background px-2 text-xs font-medium"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={r.condition}
                              onChange={(e) =>
                                setRules((prev) =>
                                  prev.map((item) =>
                                    item.id === r.id ? { ...item, condition: e.target.value } : item
                                  )
                                )
                              }
                              className="h-7 w-full rounded border border-border bg-background px-2 text-xs"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={r.action}
                              onChange={(e) =>
                                setRules((prev) =>
                                  prev.map((item) =>
                                    item.id === r.id ? { ...item, action: e.target.value } : item
                                  )
                                )
                              }
                              className="h-7 w-full rounded border border-border bg-background px-2 text-xs text-[#6222cc]"
                            />
                          </td>
                          <td className="p-2">
                            <select
                              value={r.status}
                              onChange={(e) =>
                                setRules((prev) =>
                                  prev.map((item) =>
                                    item.id === r.id
                                      ? { ...item, status: e.target.value as "Active" | "Inactive" }
                                      : item
                                  )
                                )
                              }
                              className="h-7 rounded border border-border bg-background px-2 text-[11px]"
                            >
                              <option value="Active">Active</option>
                              <option value="Inactive">Inactive</option>
                            </select>
                          </td>
                          <td className="p-2 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setRules((prev) => prev.filter((item) => item.id !== r.id))
                              }
                              className="rounded p-1 text-muted-foreground hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Access & Permissions */}
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold flex items-center gap-1.5">
                      <Shield className="h-4 w-4 text-[#6222cc]" />
                      Access &amp; Permissions
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      Define which roles and users can access this feature and what they can do.
                    </p>
                  </div>
                  {accessTab === "role" && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={syncRolesFromMaster}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-[11px] font-medium hover:bg-muted"
                      >
                        <RotateCcw className="h-3 w-3 text-[#6222cc]" />
                        Sync Roles
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setRolePerms((prev) => [
                            ...prev,
                            {
                              role: `Custom Role ${prev.length + 1}`,
                              accessLevel: "Standard",
                              view: true,
                              create: false,
                              edit: false,
                              del: false,
                              assign: false,
                              exp: false,
                            },
                          ])
                        }
                        className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#6222cc] px-2.5 text-[11px] font-medium text-white hover:bg-[#531ab0]"
                      >
                        <Plus className="h-3 w-3" />
                        Add Role
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "role", label: "Role Access", icon: Users },
                    { id: "user", label: "User Access", icon: UserCheck },
                    { id: "data", label: "Data Access (Ownership)", icon: Database },
                  ].map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setAccessTab(t.id as typeof accessTab)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                          accessTab === t.id
                            ? "bg-[#6222cc] text-white"
                            : "border border-border bg-background text-muted-foreground"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                {accessTab === "role" && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                          <th className="p-2">#</th>
                          <th className="p-2">Role</th>
                          <th className="p-2">Access Level</th>
                          <th className="p-2 text-center">View</th>
                          <th className="p-2 text-center">Create</th>
                          <th className="p-2 text-center">Edit</th>
                          <th className="p-2 text-center">Delete</th>
                          <th className="p-2 text-center">Assign</th>
                          <th className="p-2 text-center">Export</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {rolePerms.map((rp, idx) => (
                          <tr key={`${rp.role}-${idx}`}>
                            <td className="p-2 text-muted-foreground">{idx + 1}</td>
                            <td className="p-2 font-semibold">
                              <input
                                type="text"
                                value={rp.role}
                                onChange={(e) =>
                                  setRolePerms((prev) =>
                                    prev.map((row, rIdx) =>
                                      rIdx === idx ? { ...row, role: e.target.value } : row
                                    )
                                  )
                                }
                                className="h-7 w-full min-w-[100px] rounded border border-transparent bg-transparent px-1.5 font-semibold focus:border-border focus:bg-background focus:outline-none"
                              />
                            </td>
                            <td className="p-2">
                              <select
                                value={rp.accessLevel}
                                onChange={(e) =>
                                  setRolePerms((prev) =>
                                    prev.map((row, rIdx) =>
                                      rIdx === idx
                                        ? {
                                            ...row,
                                            accessLevel: e.target
                                              .value as RolePermissionRow["accessLevel"],
                                          }
                                        : row
                                    )
                                  )
                                }
                                className="h-7 rounded border border-border bg-background px-2 text-[11px]"
                              >
                                <option value="Full Access">Full Access</option>
                                <option value="Manage">Manage</option>
                                <option value="Standard">Standard</option>
                                <option value="Limited">Limited</option>
                              </select>
                            </td>
                            {(["view", "create", "edit", "del", "assign", "exp"] as const).map(
                              (field) => (
                                <td key={field} className="p-2 text-center">
                                  <input
                                    type="checkbox"
                                    checked={rp[field]}
                                    onChange={() =>
                                      setRolePerms((prev) =>
                                        prev.map((row, rIdx) =>
                                          rIdx === idx ? { ...row, [field]: !row[field] } : row
                                        )
                                      )
                                    }
                                    className="h-3.5 w-3.5 accent-[#6222cc]"
                                  />
                                </td>
                              )
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {accessTab === "user" && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                          <th className="p-2">#</th>
                          <th className="p-2">User</th>
                          <th className="p-2 text-center">View</th>
                          <th className="p-2 text-center">Create</th>
                          <th className="p-2 text-center">Edit</th>
                          <th className="p-2 text-center">Delete</th>
                          <th className="p-2 text-center">Assign</th>
                          <th className="p-2 text-center">Export</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {userPerms.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="p-4 text-center text-muted-foreground">
                              No users loaded from UsersList API.
                            </td>
                          </tr>
                        ) : (
                          userPerms.map((up, idx) => (
                            <tr key={up.id}>
                              <td className="p-2 text-muted-foreground">{idx + 1}</td>
                              <td className="p-2">
                                <p className="font-semibold">{up.name}</p>
                                {up.email && (
                                  <p className="text-[10px] text-muted-foreground">{up.email}</p>
                                )}
                              </td>
                              {(["view", "create", "edit", "del", "assign", "exp"] as const).map(
                                (field) => (
                                  <td key={field} className="p-2 text-center">
                                    <input
                                      type="checkbox"
                                      checked={up[field]}
                                      onChange={() =>
                                        setUserPerms((prev) =>
                                          prev.map((row) =>
                                            row.id === up.id
                                              ? { ...row, [field]: !row[field] }
                                              : row
                                          )
                                        )
                                      }
                                      className="h-3.5 w-3.5 accent-[#6222cc]"
                                    />
                                  </td>
                                )
                              )}
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {accessTab === "data" && (
                  <div className="space-y-3 rounded-lg border border-border bg-background/60 p-3 text-xs">
                    <div>
                      <label className="mb-1 block font-medium">Record Ownership Scope</label>
                      <select
                        value={dataOwnership.scope}
                        onChange={(e) =>
                          setDataOwnership((prev) => ({ ...prev, scope: e.target.value }))
                        }
                        className="h-8 w-full rounded-lg border border-border bg-background px-2.5"
                      >
                        <option value="Own Records Only">Own Records Only</option>
                        <option value="Team / Department">Team / Department</option>
                        <option value="Own / Team / All Data">Own / Team / All Data</option>
                        <option value="All Tenant Data">All Tenant Data</option>
                      </select>
                    </div>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span>Allow Cross-Team Record Viewing</span>
                      <ToggleSwitch
                        checked={dataOwnership.allowCrossTeamView}
                        onCheckedChange={(v) =>
                          setDataOwnership((prev) => ({ ...prev, allowCrossTeamView: v }))
                        }
                      />
                    </label>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span>Allow Reassigning Ownership</span>
                      <ToggleSwitch
                        checked={dataOwnership.allowReassignOwnership}
                        onCheckedChange={(v) =>
                          setDataOwnership((prev) => ({ ...prev, allowReassignOwnership: v }))
                        }
                      />
                    </label>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span>Restrict Export to Record Owner</span>
                      <ToggleSwitch
                        checked={dataOwnership.restrictExportToOwner}
                        onCheckedChange={(v) =>
                          setDataOwnership((prev) => ({ ...prev, restrictExportToOwner: v }))
                        }
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Advanced Rules */}
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-6 space-y-3">
                <div>
                  <h2 className="text-sm font-semibold">Advanced Rules</h2>
                  <p className="text-[11px] text-muted-foreground">
                    Configure dependencies, visibility and contextual access.
                  </p>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-4 font-medium">Feature Dependency</span>
                    <div className="col-span-2">
                      <ToggleSwitch
                        checked={advancedRules.dependencyEnabled}
                        onCheckedChange={(v) =>
                          setAdvancedRules({ ...advancedRules, dependencyEnabled: v })
                        }
                      />
                    </div>
                    <input
                      type="text"
                      value={advancedRules.dependencyValue}
                      onChange={(e) =>
                        setAdvancedRules({ ...advancedRules, dependencyValue: e.target.value })
                      }
                      className="col-span-6 h-8 rounded-lg border border-border bg-background px-2.5"
                    />
                  </div>
                  <div className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-4 font-medium">Conditional Visibility</span>
                    <div className="col-span-2">
                      <ToggleSwitch
                        checked={advancedRules.conditionalVisibility}
                        onCheckedChange={(v) =>
                          setAdvancedRules({ ...advancedRules, conditionalVisibility: v })
                        }
                      />
                    </div>
                    <input
                      type="text"
                      value={advancedRules.visibilityValue}
                      onChange={(e) =>
                        setAdvancedRules({ ...advancedRules, visibilityValue: e.target.value })
                      }
                      className="col-span-6 h-8 rounded-lg border border-border bg-background px-2.5"
                    />
                  </div>
                  <div className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-4 font-medium">Data Scoping</span>
                    <div className="col-span-2">
                      <ToggleSwitch
                        checked={advancedRules.dataScoping}
                        onCheckedChange={(v) =>
                          setAdvancedRules({ ...advancedRules, dataScoping: v })
                        }
                      />
                    </div>
                    <select
                      value={advancedRules.dataScopingValue}
                      onChange={(e) =>
                        setAdvancedRules({ ...advancedRules, dataScopingValue: e.target.value })
                      }
                      className="col-span-6 h-8 rounded-lg border border-border bg-background px-2.5"
                    >
                      <option value="Own / Team / All Data">Own / Team / All Data</option>
                      <option value="Own Data Only">Own Data Only</option>
                      <option value="All Organization Data">All Organization Data</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-4 font-medium">Automation (Workflow)</span>
                    <div className="col-span-2">
                      <ToggleSwitch
                        checked={advancedRules.automationWorkflow}
                        onCheckedChange={(v) =>
                          setAdvancedRules({ ...advancedRules, automationWorkflow: v })
                        }
                      />
                    </div>
                    <input
                      type="text"
                      value={advancedRules.workflowValue}
                      onChange={(e) =>
                        setAdvancedRules({ ...advancedRules, workflowValue: e.target.value })
                      }
                      className="col-span-6 h-8 rounded-lg border border-border bg-background px-2.5"
                    />
                  </div>
                </div>
              </div>

              {/* Access Summary */}
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-6 space-y-3">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                  <BarChart3 className="h-4 w-4 text-[#6222cc]" />
                  Access Summary
                </h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-purple-200 bg-purple-50/70 p-3 text-center dark:border-purple-900/50 dark:bg-purple-950/30">
                    <Users className="mx-auto mb-1 h-5 w-5 text-[#6222cc]" />
                    <p className="text-lg font-bold">{rolePerms.length}</p>
                    <p className="text-[11px] text-muted-foreground">Roles Configured</p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-center dark:border-emerald-900/50 dark:bg-emerald-950/30">
                    <CheckCircle2 className="mx-auto mb-1 h-5 w-5 text-emerald-600" />
                    <p className="text-lg font-bold">6</p>
                    <p className="text-[11px] text-muted-foreground">Permissions</p>
                  </div>
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-center dark:border-blue-900/50 dark:bg-blue-950/30">
                    <ListChecks className="mx-auto mb-1 h-5 w-5 text-blue-600" />
                    <p className="text-lg font-bold">{rules.length}</p>
                    <p className="text-[11px] text-muted-foreground">Business Rules</p>
                  </div>
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-center dark:border-amber-900/50 dark:bg-amber-950/30">
                    <Workflow className="mx-auto mb-1 h-5 w-5 text-amber-600" />
                    <p className="text-lg font-bold">1</p>
                    <p className="text-[11px] text-muted-foreground">Workflow</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-purple-200 bg-purple-50/60 p-3 text-xs text-foreground dark:border-purple-900/40 dark:bg-purple-950/20">
                  <Info className="h-4 w-4 shrink-0 text-[#6222cc]" />
                  <span>
                    This feature will be available to {rolePerms.length} roles with the configured permissions and rules.
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Review & Create */}
        {step === 4 && (
          <div className="space-y-4">
            {/* Top Review Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-[#6222cc] dark:bg-purple-950/40">
                  <ClipboardCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold">Review &amp; Create</h2>
                  <p className="text-xs text-muted-foreground">
                    Review the complete configuration for this feature before creating it.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="inline-flex items-center gap-2 rounded-lg border border-purple-200/80 bg-purple-50/70 px-3 py-1.5 font-medium dark:border-purple-900/50 dark:bg-purple-950/30">
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5 text-[#6222cc]" />
                    <span className="text-muted-foreground">Module:</span>
                    <strong>{selectedModule}</strong>
                  </span>
                  <span className="text-muted-foreground">|</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#6222cc]" />
                    <span className="text-muted-foreground">Feature:</span>
                    <strong>{currentFeature.name}</strong>
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Ready to Create
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
              {/* 1. Basic Details */}
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50 text-[#6222cc] dark:bg-purple-950/40">
                      <FileText className="h-3.5 w-3.5" />
                    </span>
                    Basic Details
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-[11px] font-medium text-[#6222cc] hover:bg-muted"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <dl className="space-y-2">
                  <div className="grid grid-cols-[100px_1fr] gap-2">
                    <dt className="text-muted-foreground">Module</dt>
                    <dd className="font-medium">{selectedModule}</dd>
                  </div>
                  <div className="grid grid-cols-[100px_1fr] gap-2">
                    <dt className="text-muted-foreground">Feature Name</dt>
                    <dd className="font-medium">{currentFeature.name}</dd>
                  </div>
                  <div className="grid grid-cols-[100px_1fr] gap-2">
                    <dt className="text-muted-foreground">Feature Code</dt>
                    <dd className="font-mono font-medium">{currentFeature.code}</dd>
                  </div>
                  <div className="grid grid-cols-[100px_1fr] gap-2">
                    <dt className="text-muted-foreground">Category</dt>
                    <dd className="font-medium">{currentFeature.category}</dd>
                  </div>
                  <div className="grid grid-cols-[100px_1fr] gap-2">
                    <dt className="text-muted-foreground">Description</dt>
                    <dd className="text-muted-foreground leading-relaxed">
                      {currentFeature.description || "—"}
                    </dd>
                  </div>
                  <div className="grid grid-cols-[100px_1fr] gap-2">
                    <dt className="text-muted-foreground">Display Order</dt>
                    <dd className="font-medium">{currentFeature.displayOrder}</dd>
                  </div>
                  <div className="grid grid-cols-[100px_1fr] items-center gap-2">
                    <dt className="text-muted-foreground">Status</dt>
                    <dd>
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        currentFeature.status === "Enabled"
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}>
                        <CheckCircle2 className="h-3 w-3" />
                        {currentFeature.status}
                      </span>
                    </dd>
                  </div>
                </dl>
              </div>

              {/* 2. Features & Settings */}
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50 text-[#6222cc] dark:bg-purple-950/40">
                      <Settings className="h-3.5 w-3.5" />
                    </span>
                    Features &amp; Settings
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-[11px] font-medium text-[#6222cc] hover:bg-muted"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <dl className="space-y-2.5">
                  <div className="grid grid-cols-[105px_1fr] gap-2">
                    <dt className="text-muted-foreground">Selected Features</dt>
                    <dd className="font-semibold text-[#6222cc]">{features.length} features</dd>
                  </div>
                  <div className="grid grid-cols-[105px_1fr] gap-2">
                    <dt className="text-muted-foreground">Key Settings</dt>
                    <dd className="space-y-1.5">
                      {[
                        { enabled: currentFeature.keyConfig?.websiteCapture, label: "Allow Lead Capture from Website" },
                        { enabled: currentFeature.keyConfig?.autoAssignment, label: "Enable Auto Assignment" },
                        { enabled: currentFeature.keyConfig?.aiScoring, label: "Enable AI Lead Scoring" },
                        { enabled: currentFeature.keyConfig?.followUpTasks, label: "Enable Follow-up & Tasks" },
                      ]
                        .filter((item) => item.enabled)
                        .map((item) => (
                          <div key={item.label} className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span className="font-medium">{item.label}</span>
                          </div>
                        ))}
                      {![
                        currentFeature.keyConfig?.websiteCapture,
                        currentFeature.keyConfig?.autoAssignment,
                        currentFeature.keyConfig?.aiScoring,
                        currentFeature.keyConfig?.followUpTasks,
                      ].some(Boolean) && (
                        <span className="text-muted-foreground">No key settings enabled</span>
                      )}
                    </dd>
                  </div>
                  <div className="grid grid-cols-[105px_1fr] gap-2">
                    <dt className="text-muted-foreground">Other Settings</dt>
                    <dd className="space-y-1 text-muted-foreground">
                      <p>Customization: <strong className="text-foreground">{currentFeature.customized ? "Allowed" : "Standard"}</strong></p>
                      <p>Mobile App: <strong className="text-foreground">{currentFeature.keyConfig?.showInMobile ? "Enabled" : "Hidden"}</strong></p>
                      <p>Audit Logging: <strong className="text-foreground">{currentFeature.keyConfig?.auditLogging ? "Enabled" : "Disabled"}</strong></p>
                    </dd>
                  </div>
                </dl>
              </div>

              {/* 3. Workflow & Access */}
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50 text-[#6222cc] dark:bg-purple-950/40">
                      <GitBranch className="h-3.5 w-3.5" />
                    </span>
                    Workflow &amp; Access
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-[11px] font-medium text-[#6222cc] hover:bg-muted"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <dl className="space-y-2.5">
                  <div className="grid grid-cols-[100px_1fr] gap-2">
                    <dt className="text-muted-foreground">Default Workflow</dt>
                    <dd className="font-medium">{advancedRules.workflowValue}</dd>
                  </div>
                  <div className="grid grid-cols-[92px_1fr] items-start gap-2">
                    <dt className="pt-1 text-muted-foreground">Workflow Steps</dt>
                    <dd className="flex flex-nowrap items-center gap-0.5 overflow-x-auto text-[10px] font-medium">
                      <span className="inline-flex shrink-0 flex-col items-center gap-0.5 rounded-md border border-emerald-200 bg-emerald-50/80 px-1.5 py-1 text-emerald-700">
                        <Play className="h-3 w-3" />Create
                      </span>
                      <span className="shrink-0 text-muted-foreground">→</span>
                      <span className="inline-flex shrink-0 flex-col items-center gap-0.5 rounded-md border border-purple-200 bg-purple-50/80 px-1.5 py-1 text-[#6222cc]">
                        <Settings className="h-3 w-3" />Process
                      </span>
                      <span className="shrink-0 text-muted-foreground">→</span>
                      <span className="inline-flex shrink-0 flex-col items-center gap-0.5 rounded-md border border-amber-200 bg-amber-50/80 px-1.5 py-1 text-amber-700">
                        <CheckCircle2 className="h-3 w-3" />Approve
                      </span>
                      <span className="shrink-0 text-muted-foreground">→</span>
                      <span className="inline-flex shrink-0 flex-col items-center gap-0.5 rounded-md border border-blue-200 bg-blue-50/80 px-1.5 py-1 text-blue-700">
                        <Flag className="h-3 w-3" />Complete
                      </span>
                    </dd>
                  </div>
                  <div className="grid grid-cols-[100px_1fr] gap-2">
                    <dt className="text-muted-foreground">Role Access</dt>
                    <dd className="font-medium">
                      {rolePerms.length} roles ({rolePerms.map((r) => r.role).join(", ")})
                    </dd>
                  </div>
                  <div className="grid grid-cols-[100px_1fr] gap-2">
                    <dt className="text-muted-foreground">Access Level</dt>
                    <dd className="text-muted-foreground">
                      Configured with view, create, edit, delete, assign and export permissions
                    </dd>
                  </div>
                </dl>
              </div>

              {/* 4. Business Rules */}
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50 text-[#6222cc] dark:bg-purple-950/40">
                      <Target className="h-3.5 w-3.5" />
                    </span>
                    Business Rules
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-[11px] font-medium text-[#6222cc] hover:bg-muted"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <div className="space-y-2">
                  {rules.map((r) => (
                    <div key={r.id} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="font-medium">{r.name}</span>
                    </div>
                  ))}
                  {rules.length === 0 && (
                    <p className="text-muted-foreground">No business rules configured.</p>
                  )}
                </div>
              </div>

              {/* 5. Dependencies & Integration */}
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50 text-[#6222cc] dark:bg-purple-950/40">
                      <Link2 className="h-3.5 w-3.5" />
                    </span>
                    Dependencies &amp; Integration
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-[11px] font-medium text-[#6222cc] hover:bg-muted"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <dl className="space-y-2.5">
                  <div className="grid grid-cols-[115px_1fr] gap-2">
                    <dt className="text-muted-foreground">Feature Dependencies</dt>
                    <dd className="font-medium">{advancedRules.dependencyValue}</dd>
                  </div>
                  <div className="grid grid-cols-[115px_1fr] gap-2">
                    <dt className="text-muted-foreground">Data Scoping</dt>
                    <dd className="font-medium">{advancedRules.dataScopingValue}</dd>
                  </div>
                  <div className="grid grid-cols-[115px_1fr] gap-2">
                    <dt className="text-muted-foreground">Integrations</dt>
                    <dd className="space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span className="font-medium">WhatsApp / Email Integration</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span className="font-medium">{advancedRules.workflowValue}</span>
                      </div>
                    </dd>
                  </div>
                </dl>
              </div>

              {/* 6. Configuration Summary */}
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <h3 className="flex items-center gap-2 border-b border-border pb-2.5 text-sm font-semibold">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50 text-[#6222cc] dark:bg-purple-950/40">
                    <BarChart3 className="h-3.5 w-3.5" />
                  </span>
                  Configuration Summary
                </h3>
                <div className="grid grid-cols-2 gap-2.5 text-center sm:grid-cols-4 md:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-xl border border-purple-100 bg-purple-50/70 p-2.5 dark:border-purple-900/40 dark:bg-purple-950/30">
                    <Box className="mx-auto mb-1 h-4 w-4 text-[#6222cc]" />
                    <p className="text-base font-bold">{features.length}</p>
                    <p className="text-[11px] text-muted-foreground">Features</p>
                  </div>
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-2.5 dark:border-emerald-900/40 dark:bg-emerald-950/30">
                    <Users className="mx-auto mb-1 h-4 w-4 text-emerald-600" />
                    <p className="text-base font-bold">{rolePerms.length}</p>
                    <p className="text-[11px] text-muted-foreground">Roles</p>
                  </div>
                  <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-2.5 dark:border-blue-900/40 dark:bg-blue-950/30">
                    <Target className="mx-auto mb-1 h-4 w-4 text-blue-600" />
                    <p className="text-base font-bold">{rules.length}</p>
                    <p className="text-[11px] text-muted-foreground">Business Rules</p>
                  </div>
                  <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-2.5 dark:border-amber-900/40 dark:bg-amber-950/30">
                    <Share2 className="mx-auto mb-1 h-4 w-4 text-amber-600" />
                    <p className="text-base font-bold">1</p>
                    <p className="text-[11px] text-muted-foreground">Workflow</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-sm">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep(step - 1) : router.push("/module-configuration"))}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>
              {step === 1
                ? "Back: Module Configuration"
                : `Back: ${STEPS[step - 2].label}`}
            </span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleSaveAll(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted"
            >
              <Save className="h-3.5 w-3.5 text-[#6222cc]" />
              <span>Save as Draft</span>
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
              >
                <span>Next: {STEPS[step].label}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSaveAll(false)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Create Feature Configuration</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
