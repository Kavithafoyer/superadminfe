'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  Copy,
  Download,
  Layers,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { ToggleSwitch } from '@/components/branding-ui/sharedControls';
import { WritableSelect } from '@/components/ui/WritableSelect';
import {
  useDeleteProductModuleMutation,
  useGetEditionProductCategoriesQuery,
  useGetEditionProductsQuery,
  useSaveProductFeatureMutation,
  useSaveProductModuleMutation,
} from '@/service/api/productEditionApi';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import { useGetRolesListQuery } from '@/service/api/superAdminService';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';

const TOP_TABS = [
  { label: 'Product Details', href: '/products/master', active: false },
  { label: 'Editions', href: '/products/editions', active: false },
  { label: 'Modules & Features', href: '/products/modules', active: true },
  { label: 'Plans & Pricing', href: '/products/plans-pricing', active: false },
];

const ACCENT_SWATCHES = ['#6222cc', '#3b82f6', '#22c55e', '#f59e0b', '#f472b6'];
const ROLE_PERMS = ['View', 'Create', 'Edit', 'Delete', 'Assign', 'Export'] as const;
type RolePermKey = (typeof ROLE_PERMS)[number];

const KEY_CONFIG_ITEMS = [
  ['allowWebsiteCapture', 'Lead Capture from Website'],
  ['enableAutoAssignment', 'Auto Assignment'],
  ['enableAiLeadScoring', 'AI Lead Scoring'],
  ['duplicateLeadCheck', 'Duplicate Lead Check'],
  ['enableFollowUpTasks', 'Follow-up & Tasks'],
  ['allowWhatsappEmail', 'WhatsApp / Email'],
  ['showInMobileApp', 'Show in Mobile App'],
  ['auditLogging', 'Audit Logging'],
] as const;

interface FieldFormItem {
  name: string;
  type: string;
  required: boolean;
  show: boolean;
}

interface BusinessRuleItem {
  rule: string;
  condition: string;
  action: string;
  status: 'Active' | 'Inactive';
}

interface FeatureDraftItem {
  id?: number;
  name: string;
  code: string;
  category: string;
  description: string;
  displayOrder: number;
  status: 'Enabled' | 'Disabled';
  customized: boolean;
  editionIds: number[];
  keyConfig: Record<string, boolean>;
  fieldsAndForms: FieldFormItem[];
  businessRules: BusinessRuleItem[];
  featureDependencyEnabled: boolean;
  dependsOnFeature: string;
  conditionalVisibilityEnabled: boolean;
  showWhenRoleIs: string;
  dataScopingEnabled: boolean;
  dataScope: string;
  automationWorkflowEnabled: boolean;
  workflow: string;
  integrationWhatsapp: boolean;
  integrationEmail: boolean;
  turnOffWhenMainOff: boolean;
}

interface RoleAccessRow {
  role: string;
  accessLevel: 'Full Access' | 'Limited';
  perms: Record<RolePermKey, boolean>;
}

interface ModuleFormState {
  id?: number;
  categoryId: string;
  categoryName: string;
  productId: string;
  productName: string;
  editionIds: number[];
  version: string;
  name: string;
  code: string;
  description: string;
  parentModuleId: string;
  displayOrder: number;
  iconColor: string;
  active: boolean;
  features: FeatureDraftItem[];
  enableForNewTenants: boolean;
  allowCustomization: boolean;
  includeInTrialPlan: boolean;
  allowDataImportExport: boolean;
  defaultWorkflow: string;
  approvalNeeded: boolean;
  approverRole: string;
  approvalLevels: string;
  remindAfterDays: number;
  integrationRequired: string;
  dataRetentionDays: number;
  apiAccess: boolean;
  auditLogging: boolean;
  accessScopeTarget: string;
  roleAccess: RoleAccessRow[];
  userAccess: string[];
  dataOwnership: string;
}

function generateAutoModuleCode(product: any, existingModules: any[]): string {
  const rawCode = String(product?.Product_Code || product?.product_code || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const rawName = String(product?.Product_Name || product?.product_name || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const prefix = rawCode || rawName.slice(0, 4) || 'MOD';
  const pid = String(product?.id ?? '');
  const matching = existingModules.filter((m: any) => {
    const mPid = typeof m?.Product_Id === 'object' && m.Product_Id !== null ? m.Product_Id.id : m?.Product_Id;
    return String(mPid ?? '') === pid;
  });
  let maxNum = 0;
  for (const m of matching) {
    const code = String(m?.Module_Code || m?.ModuleMasterId || '').toUpperCase();
    const match = code.match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  const nextNum = Math.max(maxNum + 1, matching.length + 1);
  return `${prefix}${String(nextNum).padStart(5, '0')}`;
}

function generateAutoFeatureCode(moduleCode: string, features: FeatureDraftItem[]): string {
  const prefix = (moduleCode || 'MOD').toUpperCase();
  let maxNum = 0;
  for (const f of features) {
    const m = String(f.code || '').toUpperCase().match(/F(\d+)$/);
    if (m) {
      const n = Number(m[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  const next = Math.max(maxNum + 1, features.length + 1);
  return `${prefix}-F${String(next).padStart(2, '0')}`;
}

const DEFAULT_KEY_CONFIG: Record<string, boolean> = {
  allowWebsiteCapture: true,
  enableAutoAssignment: true,
  enableAiLeadScoring: false,
  duplicateLeadCheck: true,
  enableFollowUpTasks: true,
  allowWhatsappEmail: true,
  showInMobileApp: true,
  auditLogging: true,
};

export function ModuleMasterScreen() {
  const router = useRouter();
  const { data: categories = [] } = useGetEditionProductCategoriesQuery();
  const { data: products = [] } = useGetEditionProductsQuery();
  const { data: userAdminRoles = [] } = useGetRolesListQuery();
  const {
    realTenants: platformTenants,
    selectedTenant: selectedAccessTenant,
    setSelectedTenant: setSelectedAccessTenant,
    selectedTenantId: selectedAccessTenantId,
    selectedTenantDb: selectedAccessTenantDb,
  } = usePlatformTenants();
  const [saveProductModule] = useSaveProductModuleMutation();
  const [saveProductFeature] = useSaveProductFeatureMutation();
  const [deleteProductModule] = useDeleteProductModuleMutation();

  const [modules, setModules] = useState<any[]>([]);
  const [editionsByProduct, setEditionsByProduct] = useState<Record<string, any[]>>({});
  const [roleNames, setRoleNames] = useState<string[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [sysMetaMap, setSysMetaMap] = useState<Record<string, any>>({});
  const [sysFeatMetaMap, setSysFeatMetaMap] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // List filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [productFilter, setProductFilter] = useState('ALL');
  const [editionFilter, setEditionFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Active' | 'Inactive'>('ALL');
  const [selectedRows, setSelectedRows] = useState<number[]>([]);

  // Wizard mode
  const [mode, setMode] = useState<'list' | 'create' | 'edit'>('list');
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [isCodeManual, setIsCodeManual] = useState(false);

  // Step 2: Feature Table & 4-Step Add/Edit Feature Sub-Wizard
  const [selectedFeatIdx, setSelectedFeatIdx] = useState<number>(0);
  const [step2Search, setStep2Search] = useState('');
  const [step2EditionFilter, setStep2EditionFilter] = useState('ALL');
  const [step2Filter, setStep2Filter] = useState<'ALL' | 'Enabled' | 'Disabled'>('ALL');
  const [addingFeatureFull, setAddingFeatureFull] = useState(false);
  const [featureWizardStep, setFeatureWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [editingFeatIdx, setEditingFeatIdx] = useState<number | null>(null);
  const [newFeatDraft, setNewFeatDraft] = useState<FeatureDraftItem | null>(null);
  const [inlineField, setInlineField] = useState({ name: '', type: 'Text', required: true, show: true });
  const [editingFieldIdx, setEditingFieldIdx] = useState<number | null>(null);
  const [showAddFieldRow, setShowAddFieldRow] = useState(false);
  const [inlineRule, setInlineRule] = useState<{ rule: string; condition: string; action: string; status: 'Active' | 'Inactive' }>({
    rule: '',
    condition: 'Record is created',
    action: 'Send WhatsApp',
    status: 'Active',
  });
  const [editingRuleIdx, setEditingRuleIdx] = useState<number | null>(null);

  // Step 3: Access tabs & Add Role
  const [step3AccessTab, setStep3AccessTab] = useState<'role' | 'user' | 'ownership'>('role');
  const [showAddRole, setShowAddRole] = useState(false);
  const [newRoleInput, setNewRoleInput] = useState('');

  const [form, setForm] = useState<ModuleFormState>({
    categoryId: '',
    categoryName: '',
    productId: '',
    productName: '',
    editionIds: [],
    version: 'v1.0',
    name: '',
    code: '',
    description: '',
    parentModuleId: '',
    displayOrder: 1,
    iconColor: '#6222cc',
    active: true,
    features: [],
    enableForNewTenants: true,
    allowCustomization: true,
    includeInTrialPlan: true,
    allowDataImportExport: false,
    defaultWorkflow: 'Standard Approval Workflow',
    approvalNeeded: true,
    approverRole: '',
    approvalLevels: '1 level',
    remindAfterDays: 2,
    integrationRequired: 'None',
    dataRetentionDays: 365,
    apiAccess: true,
    auditLogging: true,
    accessScopeTarget: 'Module and all its features',
    roleAccess: [],
    userAccess: [],
    dataOwnership: 'Owner & Team Hierarchy',
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [modsRes, rolesRes, usersRes, sysRes] = await Promise.allSettled([
        platformConfigApi.getModuleMasters(),
        platformConfigApi.getRolesMaster(),
        platformConfigApi.getUsersList(),
        platformConfigApi.getSystemParameterSetting(),
      ]);
      const rawMods = modsRes.status === 'fulfilled'
        ? (Array.isArray(modsRes.value) ? modsRes.value : modsRes.value?.results || modsRes.value?.data || [])
        : [];
      setModules(rawMods);

      const rawRoles = rolesRes.status === 'fulfilled'
        ? (Array.isArray(rolesRes.value) ? rolesRes.value : rolesRes.value?.results || rolesRes.value?.data || [])
        : [];
      const mergedRoles = Array.from(
        new Set(
          [...rawRoles, ...(Array.isArray(userAdminRoles) ? userAdminRoles : [])]
            .filter((r: any) => r && r.Is_Active !== false)
            .map((r: any) => String(r.Role_Name || r.RoleName || r.Rolename || r.role || r.name || '').trim())
            .filter(Boolean)
        )
      );
      setRoleNames(mergedRoles);

      const rawUsers = usersRes.status === 'fulfilled'
        ? (Array.isArray(usersRes.value) ? usersRes.value : usersRes.value?.results || usersRes.value?.data || [])
        : [];
      setUsersList(rawUsers);

      const sysCfg = sysRes.status === 'fulfilled'
        ? (sysRes.value?.Config_JSON || sysRes.value?.data?.Config_JSON || {})
        : {};
      setSysMetaMap(sysCfg?.product_module_meta || {});
      setSysFeatMetaMap(sysCfg?.product_feature_meta || {});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (!Array.isArray(products) || products.length === 0) return;
    let active = true;
    (async () => {
      const map: Record<string, any[]> = {};
      await Promise.allSettled(
        products.map(async (p: any) => {
          try {
            const res = await fetch(
              `${process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || ''}/${process.env.NEXT_PUBLIC_TENANT_NAME || 'pegatto_superadmin'}/superadmin/ProductEditionListwithPagination/?Product_Id=${p.id}&page=1&page_size=50`,
              {
                headers: {
                  Authorization: `Bearer ${localStorage.getItem('token') || localStorage.getItem('accesstoken') || localStorage.getItem('access_token') || ''}`,
                  db: localStorage.getItem('DBName') || 'crmuseradmin1',
                },
              }
            );
            if (res.ok) {
              const json = await res.json();
              map[String(p.id)] = Array.isArray(json) ? json : json?.results || json?.data || [];
            }
          } catch {
            // ignore
          }
        })
      );
      if (active) setEditionsByProduct(map);
    })();
    return () => { active = false; };
  }, [products]);

  const allEditionsList = useMemo(() => Object.values(editionsByProduct).flat(), [editionsByProduct]);
  const selectedProductEditions = useMemo(
    () => (form.productId ? editionsByProduct[String(form.productId)] || [] : []),
    [form.productId, editionsByProduct]
  );
  const filteredProductsForForm = useMemo(
    () => (!form.categoryId ? products : products.filter((p: any) => String(p.Category_id ?? '') === String(form.categoryId))),
    [products, form.categoryId]
  );

  const mappedRows = useMemo(() => {
    return modules.map((m: any, idx: number) => {
      const prodObj = typeof m.Product_Id === 'object' && m.Product_Id !== null ? m.Product_Id : null;
      const pid = String(prodObj ? prodObj.id : m.Product_Id ?? '');
      const prod = products.find((p: any) => String(p.id) === pid) || prodObj;
      const productName = m.product_name || prod?.Product_Name || '—';
      const catName = m.ProductCategory || m.ProductCategory_id?.Category_Name || prod?.Category || '—';
      const catId = String(m.ProductCategory_id?.id ?? m.ProductCategory_id ?? prod?.Category_id ?? '');
      const edIds: number[] = Array.isArray(m.Product_Edition_id)
        ? m.Product_Edition_id.map((e: any) => (typeof e === 'object' && e !== null ? Number(e.id) : Number(e))).filter((n: number) => n > 0)
        : [];
      const edNames = edIds.map((eid) => {
        const found = (editionsByProduct[pid] || allEditionsList).find((e: any) => Number(e.id) === eid);
        return found?.Edition_Name || found?.Edition_Code || `Ed ${eid}`;
      });
      const featList = Array.isArray(m.features) ? m.features : [];
      const meta = sysMetaMap[String(m.id)] || m.Config_JSON || {};
      const status = m.Is_active === false || m.Status === 'Inactive' ? 'Inactive' : 'Active';
      return {
        raw: m,
        id: Number(m.id),
        name: m.Module_name || m.Module_Name || `Module ${m.id}`,
        description: m.Description || '',
        code: m.Module_Code || m.ModuleMasterId || `MOD-${m.id}`,
        productId: pid,
        productName,
        categoryId: catId,
        categoryName: catName,
        editionIds: edIds,
        editionNames: edNames,
        featuresCount: Number(m.feature_count ?? featList.length ?? 0),
        features: featList,
        displayOrder: Number(m.Display_Order ?? meta.displayOrder ?? idx + 1),
        status,
      };
    });
  }, [modules, products, editionsByProduct, allEditionsList, sysMetaMap]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mappedRows.filter((r) => {
      if (q && !r.name.toLowerCase().includes(q) && !r.code.toLowerCase().includes(q) && !r.description.toLowerCase().includes(q)) return false;
      if (categoryFilter !== 'ALL' && r.categoryName !== categoryFilter) return false;
      if (productFilter !== 'ALL' && r.productId !== productFilter) return false;
      if (editionFilter !== 'ALL' && !r.editionNames.includes(editionFilter)) return false;
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      return true;
    });
  }, [mappedRows, search, categoryFilter, productFilter, editionFilter, statusFilter]);

  const stats = useMemo(() => {
    const total = mappedRows.length;
    const active = mappedRows.filter((r) => r.status === 'Active').length;
    const inactive = total - active;
    const totalFeatures = mappedRows.reduce((acc, r) => acc + r.featuresCount, 0);
    return { total, active, inactive, totalFeatures };
  }, [mappedRows]);

  const buildDefaultRoles = (): RoleAccessRow[] =>
    roleNames.map((role, i) => ({
      role,
      accessLevel: i === 0 ? 'Full Access' : 'Limited',
      perms: { View: true, Create: i === 0, Edit: i === 0, Delete: i === 0, Assign: i === 0, Export: i === 0 },
    }));

  const createEmptyFeature = (modCode: string, existingFeats: FeatureDraftItem[], edIds: number[], catName: string): FeatureDraftItem => ({
    name: '',
    code: generateAutoFeatureCode(modCode, existingFeats),
    category: catName || 'General',
    description: '',
    displayOrder: existingFeats.length + 1,
    status: 'Enabled',
    customized: false,
    editionIds: [...edIds],
    keyConfig: { ...DEFAULT_KEY_CONFIG },
    fieldsAndForms: [],
    businessRules: [],
    featureDependencyEnabled: false,
    dependsOnFeature: 'None',
    conditionalVisibilityEnabled: true,
    showWhenRoleIs: 'Any allowed role',
    dataScopingEnabled: true,
    dataScope: 'Own / Team / All Data',
    automationWorkflowEnabled: true,
    workflow: form.defaultWorkflow || 'Standard Workflow',
    integrationWhatsapp: true,
    integrationEmail: true,
    turnOffWhenMainOff: true,
  });

  const allExistingDbFeatures = useMemo(() => {
    const out: { key: string; label: string; raw: any; moduleCode: string; moduleName: string }[] = [];
    for (const m of modules) {
      const mFeats = Array.isArray(m?.features) ? m.features : [];
      const mCode = String(m?.Module_Code || m?.ModuleMasterId || '');
      const mName = String(m?.Module_name || m?.Module_Name || '');
      for (const f of mFeats) {
        const fname = String(f?.Feature_Name || f?.name || '').trim();
        if (!fname) continue;
        const fcode = String(f?.Feature_Code || f?.Feature_Id || '');
        out.push({
          key: `${m?.id}-${f?.id ?? fname}`,
          label: `${fname} (${mName || mCode})`,
          raw: f,
          moduleCode: mCode,
          moduleName: mName,
        });
      }
    }
    return out;
  }, [modules]);

  const startCreate = () => {
    const firstProd: any = products[0];
    const pid = firstProd ? String(firstProd.id) : '';
    const eds = pid ? (editionsByProduct[pid] || []).map((e: any) => Number(e.id)) : [];
    setIsCodeManual(false);
    setAddingFeatureFull(false);
    setForm({
      categoryId: firstProd?.Category_id ? String(firstProd.Category_id) : '',
      categoryName: firstProd?.Category || '',
      productId: pid,
      productName: firstProd?.Product_Name || '',
      editionIds: eds,
      version: 'v1.0',
      name: '',
      code: firstProd ? generateAutoModuleCode(firstProd, modules) : '',
      description: '',
      parentModuleId: '',
      displayOrder: modules.length + 1,
      iconColor: '#6222cc',
      active: true,
      features: [],
      enableForNewTenants: true,
      allowCustomization: true,
      includeInTrialPlan: true,
      allowDataImportExport: false,
      defaultWorkflow: 'Standard Approval Workflow',
      approvalNeeded: true,
      approverRole: roleNames[0] || '',
      approvalLevels: '1 level',
      remindAfterDays: 2,
      integrationRequired: 'None',
      dataRetentionDays: 365,
      apiAccess: true,
      auditLogging: true,
      accessScopeTarget: 'Module and all its features',
      roleAccess: buildDefaultRoles(),
      userAccess: [],
      dataOwnership: 'Owner & Team Hierarchy',
    });
    setSelectedFeatIdx(0);
    setStep(1);
    setMode('create');
  };

  const startEdit = (row: (typeof mappedRows)[number], initialStep: 1 | 2 | 3 | 4 = 1) => {
    const m = row.raw;
    const meta = sysMetaMap[String(row.id)] || m.Config_JSON || {};
    const permsFromDb = Array.isArray(m.Permissions?.roles)
      ? m.Permissions.roles
      : Array.isArray(meta.roleAccess)
        ? meta.roleAccess
        : buildDefaultRoles();
    const featDrafts: FeatureDraftItem[] = row.features.map((f: any, idx: number) => {
      const fMeta = sysFeatMetaMap[String(f.id)] || f.Config_JSON || {};
      return {
        id: Number(f.id),
        name: String(f.Feature_Name || f.name || ''),
        code: String(f.Feature_Code || f.Feature_Id || `${row.code}-F${String(idx + 1).padStart(2, '0')}`),
        category: String(fMeta.featureCategory || row.categoryName || 'General'),
        description: String(f.Description || ''),
        displayOrder: Number(f.Display_Order ?? fMeta.displayOrder ?? idx + 1),
        status: f.Is_Active === false || f.Status === 'Inactive' || f.Status === 'Disabled' ? 'Disabled' : 'Enabled',
        customized: Boolean(fMeta.customized),
        editionIds: Array.isArray(f.Edition_Ids) && f.Edition_Ids.length > 0 ? f.Edition_Ids.map(Number) : row.editionIds,
        keyConfig: { ...DEFAULT_KEY_CONFIG, ...(fMeta.keyConfig || f.Key_Configuration || {}) },
        fieldsAndForms: Array.isArray(fMeta.fieldsAndForms) ? fMeta.fieldsAndForms : [],
        businessRules: Array.isArray(fMeta.businessRules) ? fMeta.businessRules : [],
        featureDependencyEnabled: Boolean(fMeta.featureDependencyEnabled),
        dependsOnFeature: String(fMeta.dependsOnFeature || 'None'),
        conditionalVisibilityEnabled: fMeta.conditionalVisibilityEnabled ?? true,
        showWhenRoleIs: String(fMeta.showWhenRoleIs || 'Any allowed role'),
        dataScopingEnabled: fMeta.dataScopingEnabled ?? true,
        dataScope: String(fMeta.dataScope || 'Own / Team / All Data'),
        automationWorkflowEnabled: fMeta.automationWorkflowEnabled ?? true,
        workflow: String(fMeta.workflow || meta.defaultWorkflow || 'Standard Workflow'),
        integrationWhatsapp: fMeta.integrationWhatsapp ?? true,
        integrationEmail: fMeta.integrationEmail ?? true,
        turnOffWhenMainOff: fMeta.turnOffWhenMainOff ?? true,
      };
    });
    setIsCodeManual(true);
    setAddingFeatureFull(false);
    setForm({
      id: row.id,
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      productId: row.productId,
      productName: row.productName,
      editionIds: row.editionIds,
      version: meta.version || 'v1.0',
      name: row.name,
      code: row.code,
      description: row.description,
      parentModuleId: m.Parent_Module ? String(m.Parent_Module?.id ?? m.Parent_Module) : '',
      displayOrder: row.displayOrder,
      iconColor: String(m.Icon_Color || meta.iconColor || '#6222cc'),
      active: row.status === 'Active',
      features: featDrafts,
      enableForNewTenants: meta.enableForNewTenants ?? true,
      allowCustomization: meta.allowCustomization ?? true,
      includeInTrialPlan: meta.includeInTrialPlan ?? true,
      allowDataImportExport: meta.allowDataImportExport ?? false,
      defaultWorkflow: meta.defaultWorkflow || 'Standard Approval Workflow',
      approvalNeeded: meta.approvalNeeded ?? true,
      approverRole: meta.approverRole || roleNames[0] || '',
      approvalLevels: meta.approvalLevels || '1 level',
      remindAfterDays: Number(meta.remindAfterDays ?? 2),
      integrationRequired: meta.integrationRequired || 'None',
      dataRetentionDays: Number(meta.dataRetentionDays ?? 365),
      apiAccess: meta.apiAccess ?? true,
      auditLogging: meta.auditLogging ?? true,
      accessScopeTarget: meta.accessScopeTarget || 'Module and all its features',
      roleAccess: permsFromDb,
      userAccess: Array.isArray(meta.userAccess) ? meta.userAccess : [],
      dataOwnership: meta.dataOwnership || 'Owner & Team Hierarchy',
    });
    setSelectedFeatIdx(0);
    setStep(initialStep);
    setMode('edit');
  };

  const handleDuplicate = async (row: (typeof mappedRows)[number]) => {
    try {
      const prod = products.find((p: any) => String(p.id) === row.productId);
      const nextCode = prod ? generateAutoModuleCode(prod, modules) : `${row.code}_COPY`;
      await saveProductModule({
        Product_Id: Number(row.productId) || 1,
        ProductCategory_id: row.categoryId ? Number(row.categoryId) : null,
        Product_Edition_id: row.editionIds,
        Module_name: `${row.name} (Copy)`,
        Module_Code: nextCode,
        Description: row.description,
        Is_active: row.status === 'Active',
        Status: row.status,
      }).unwrap();
      toast.success(`Duplicated "${row.name}"`);
      await loadAll();
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || 'Failed to duplicate module');
    }
  };

  const handleProductChange = (pid: string) => {
    const prod = products.find((p: any) => String(p.id) === pid);
    const eds = (editionsByProduct[pid] || []).map((e: any) => Number(e.id));
    setForm((prev) => ({
      ...prev,
      productId: pid,
      productName: prod?.Product_Name || '',
      categoryId: prod?.Category_id ? String(prod.Category_id) : prev.categoryId,
      categoryName: prod?.Category || prev.categoryName,
      editionIds: eds,
      code: !isCodeManual && prod ? generateAutoModuleCode(prod, modules) : prev.code,
    }));
  };

  const handleSave = async (asDraft = false) => {
    if (!form.productId || !form.name.trim() || !form.code.trim()) {
      toast.error('Product, Module Name, and Module Code are required');
      return;
    }
    setSaving(true);
    try {
      const configPayload = {
        version: form.version,
        displayOrder: form.displayOrder,
        iconColor: form.iconColor,
        enableForNewTenants: form.enableForNewTenants,
        allowCustomization: form.allowCustomization,
        includeInTrialPlan: form.includeInTrialPlan,
        allowDataImportExport: form.allowDataImportExport,
        defaultWorkflow: form.defaultWorkflow,
        approvalNeeded: form.approvalNeeded,
        approverRole: form.approverRole,
        approvalLevels: form.approvalLevels,
        remindAfterDays: form.remindAfterDays,
        integrationRequired: form.integrationRequired,
        dataRetentionDays: form.dataRetentionDays,
        apiAccess: form.apiAccess,
        auditLogging: form.auditLogging,
        accessScopeTarget: form.accessScopeTarget,
        roleAccess: form.roleAccess,
        userAccess: form.userAccess,
        dataOwnership: form.dataOwnership,
      };
      const savedMod: any = await saveProductModule({
        ...(form.id ? { id: form.id } : {}),
        Product_Id: Number(form.productId),
        ProductCategory_id: form.categoryId ? Number(form.categoryId) : null,
        Product_Edition_id: form.editionIds,
        Module_name: form.name.trim(),
        Module_Code: form.code.trim(),
        Description: form.description.trim(),
        Parent_Module: form.parentModuleId ? Number(form.parentModuleId) : null,
        Display_Order: form.displayOrder,
        Icon_Color: form.iconColor,
        Is_active: !asDraft && form.active,
        Is_Draft: asDraft,
        Status: asDraft ? 'Draft' : form.active ? 'Active' : 'Inactive',
        Permissions: { roles: form.roleAccess },
        Config_JSON: configPayload,
      }).unwrap();

      const savedId = Number(savedMod?.id ?? savedMod?.data?.id ?? form.id);
      const updatedFeatMeta: Record<string, any> = { ...sysFeatMetaMap };

      for (const feat of form.features) {
        if (!savedId) continue;
        const featMeta = {
          displayOrder: feat.displayOrder,
          featureCategory: feat.category,
          customized: feat.customized,
          keyConfig: feat.keyConfig,
          fieldsAndForms: feat.fieldsAndForms,
          businessRules: feat.businessRules,
          featureDependencyEnabled: feat.featureDependencyEnabled,
          dependsOnFeature: feat.dependsOnFeature,
          conditionalVisibilityEnabled: feat.conditionalVisibilityEnabled,
          showWhenRoleIs: feat.showWhenRoleIs,
          dataScopingEnabled: feat.dataScopingEnabled,
          dataScope: feat.dataScope,
          automationWorkflowEnabled: feat.automationWorkflowEnabled,
          workflow: feat.workflow,
          integrationWhatsapp: feat.integrationWhatsapp,
          integrationEmail: feat.integrationEmail,
          turnOffWhenMainOff: feat.turnOffWhenMainOff,
        };
        const savedFeat: any = await saveProductFeature({
          ...(feat.id ? { id: feat.id } : {}),
          Product_Id: Number(form.productId),
          Module_Id: savedId,
          Feature_Name: feat.name,
          Feature_Code: feat.code,
          Description: feat.description || feat.name,
          Display_Order: feat.displayOrder,
          Edition_Ids: feat.editionIds,
          Is_Active: feat.status === 'Enabled',
          Key_Configuration: feat.keyConfig,
          Config_JSON: featMeta,
        }).unwrap().catch(() => null);

        const fid = Number(savedFeat?.id ?? savedFeat?.data?.id ?? feat.id);
        if (fid) updatedFeatMeta[String(fid)] = featMeta;

        await platformConfigApi.saveFeatureConfiguration({
          Tenant_Id: null,
          Module_Name: form.name.trim(),
          Feature_Name: feat.name,
          Is_Enabled: feat.status === 'Enabled',
          Is_Draft: asDraft,
          Feature_Dependency_Enabled: feat.featureDependencyEnabled,
          Feature_Dependency_Value: feat.dependsOnFeature === 'None' ? null : feat.dependsOnFeature,
          Conditional_Visibility_Enabled: feat.conditionalVisibilityEnabled,
          Conditional_Visibility_Value: feat.showWhenRoleIs,
          Data_Scoping_Enabled: feat.dataScopingEnabled,
          Data_Scoping_Value: feat.dataScope,
          Automation_Workflow_Enabled: feat.automationWorkflowEnabled,
          Automation_Workflow_Value: feat.workflow,
          Role_Access: form.roleAccess.map((r) => r.role),
          User_Access: form.userAccess,
          Field_Level_Access_Config: { fields: feat.fieldsAndForms },
          Data_Access_Ownership: { ownership: form.dataOwnership },
          Business_Rules: feat.businessRules.map((br) => ({
            Rule_Name: br.rule,
            Condition_Logic: br.condition,
            Action: br.action,
            Status: br.status,
          })),
        }).catch(() => null);
      }

      if (savedId) {
        const sysRes = await platformConfigApi.getSystemParameterSetting().catch(() => null);
        const existingCfg = sysRes?.Config_JSON || sysRes?.data?.Config_JSON || {};
        await platformConfigApi.saveSystemParameterSetting({
          Tenant_Id: null,
          Config_JSON: {
            ...existingCfg,
            product_module_meta: {
              ...(existingCfg.product_module_meta || {}),
              [String(savedId)]: configPayload,
            },
            product_feature_meta: updatedFeatMeta,
          },
        }).catch(() => null);
      }

      toast.success(asDraft ? `Saved "${form.name}" as draft` : `Saved module "${form.name}" and ${form.features.length} feature(s) in database`);
      await loadAll();
      setMode('list');
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || 'Failed to save module');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: (typeof mappedRows)[number]) => {
    try {
      await deleteProductModule({ id: row.id, Product_Id: Number(row.productId) || 1 }).unwrap();
      toast.success(`Deleted "${row.name}"`);
      await loadAll();
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || 'Failed to delete module');
    }
  };

  const handleExport = () => {
    const header = 'Module,Code,Product,Category,Editions,Features,Order,Status';
    const csvRows = filteredRows.map(
      (r) => `"${r.name}","${r.code}","${r.productName}","${r.categoryName}","${r.editionNames.join(', ')}",${r.featuresCount},${r.displayOrder},"${r.status}"`
    );
    const blob = new Blob([[header, ...csvRows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modules-and-features.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (mode !== 'list') {
    const edNamesText = selectedProductEditions
      .filter((e: any) => form.editionIds.includes(Number(e.id)))
      .map((e: any) => e.Edition_Name || e.Edition_Code)
      .join(', ') || 'None';
    const activeFeat = form.features[selectedFeatIdx] || null;
    const enabledCount = form.features.filter((f) => f.status === 'Enabled').length;
    const customizedCount = form.features.filter((f) => f.customized).length;
    const totalBusinessRules = form.features.reduce((acc, f) => acc + f.businessRules.length, 0);
    const totalRolePermissions = form.roleAccess.reduce((acc, r) => acc + Object.values(r.perms).filter(Boolean).length, 0);

    const visibleModuleFeatures = form.features.filter((f) => {
      if (step2Filter !== 'ALL' && f.status !== step2Filter) return false;
      if (step2EditionFilter !== 'ALL' && !f.editionIds.includes(Number(step2EditionFilter))) return false;
      if (step2Search.trim() && !f.name.toLowerCase().includes(step2Search.toLowerCase()) && !f.code.toLowerCase().includes(step2Search.toLowerCase())) return false;
      return true;
    });

    const openFeatureWizard = async (idx: number | null) => {
      let targetModuleId = form.id;
      if (!targetModuleId) {
        if (!form.productId || !form.name.trim() || !form.code.trim()) {
          toast.error('Please fill Product, Module Name, and Module Code first');
          setStep(1);
          return;
        }
        try {
          const savedMod: any = await saveProductModule({
            Product_Id: Number(form.productId),
            ProductCategory_id: form.categoryId ? Number(form.categoryId) : null,
            Product_Edition_id: form.editionIds,
            Module_name: form.name.trim(),
            Module_Code: form.code.trim(),
            Description: form.description.trim(),
            Parent_Module: form.parentModuleId ? Number(form.parentModuleId) : null,
            Display_Order: form.displayOrder,
            Icon_Color: form.iconColor,
            Is_active: false,
            Is_Draft: true,
            Status: 'Draft',
          }).unwrap();
          targetModuleId = Number(savedMod?.id ?? savedMod?.data?.id);
        } catch (err: any) {
          toast.error(err?.data?.message || err?.message || 'Unable to save draft module before opening Feature Configuration');
          return;
        }
      }
      const featId = idx !== null ? form.features[idx]?.id : undefined;
      const params = new URLSearchParams();
      if (targetModuleId) params.set('moduleId', String(targetModuleId));
      if (form.productId) params.set('productId', String(form.productId));
      params.set('action', idx === null ? 'create' : 'edit');
      if (featId) params.set('featureId', String(featId));
      router.push(`/products/features?${params.toString()}`);
    };

    const commitFeatureDraft = (addAnother = false) => {
      if (!newFeatDraft) return;
      if (!newFeatDraft.name.trim()) {
        toast.error('Feature Name is required');
        return;
      }
      const cleaned: FeatureDraftItem = { ...newFeatDraft, name: newFeatDraft.name.trim(), customized: true };
      const updated =
        editingFeatIdx !== null
          ? form.features.map((f, i) => (i === editingFeatIdx ? cleaned : f))
          : [...form.features, cleaned];
      setForm((prev) => ({ ...prev, features: updated }));
      toast.success(editingFeatIdx !== null ? `Updated "${cleaned.name}"` : `Added "${cleaned.name}"`);
      if (addAnother) {
        setEditingFeatIdx(null);
        setNewFeatDraft(createEmptyFeature(form.code, updated, form.editionIds, form.categoryName));
        setFeatureWizardStep(1);
        setShowAddFieldRow(false);
        setEditingFieldIdx(null);
        setEditingRuleIdx(null);
      } else {
        setAddingFeatureFull(false);
        setEditingFeatIdx(null);
      }
    };

    return (
      <div className="min-h-screen bg-background px-4 py-5 text-foreground md:px-6">
        <div className="mx-auto max-w-[1360px] space-y-4">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
              <span>Product Management</span>
              <span className="text-muted-foreground">&gt;</span>
              <button type="button" onClick={() => setMode('list')} className="hover:text-[#6222cc]">Modules &amp; Features</button>
              <span className="text-muted-foreground">&gt;</span>
              <button type="button" onClick={() => { setAddingFeatureFull(false); setStep(addingFeatureFull ? 2 : 1); }} className="hover:text-[#6222cc]">
                {addingFeatureFull ? `${mode === 'edit' ? 'Edit Module' : 'Create Module'}: Features` : mode === 'edit' ? 'Edit Module' : 'Create Module'}
              </button>
              {addingFeatureFull && (
                <>
                  <span className="text-muted-foreground">&gt;</span>
                  <span className="text-[#6222cc]">{editingFeatIdx !== null ? 'Edit Feature' : 'Add Feature'}</span>
                </>
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {addingFeatureFull
                ? 'This feature is saved inside the module. Access and review are done once, in the module.'
                : 'Create a module, add its features, then set access once for both.'}
            </p>
          </div>

          {addingFeatureFull ? (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-3.5 shadow-sm">
              <h1 className="text-base font-bold">{editingFeatIdx !== null ? `Edit Feature: ${newFeatDraft?.name || ''}` : 'Add Feature'}</h1>
              <div className="flex flex-wrap items-center gap-3">
                {[
                  { num: 1, label: 'Feature Settings' },
                  { num: 2, label: 'Fields & Forms' },
                  { num: 3, label: 'Business Rules' },
                  { num: 4, label: 'Dependencies' },
                ].map((s, idx) => (
                  <React.Fragment key={s.num}>
                    <button
                      type="button"
                      onClick={() => setFeatureWizardStep(s.num as 1 | 2 | 3 | 4)}
                      className="flex items-center gap-2 text-xs font-medium"
                    >
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${featureWizardStep > s.num ? 'bg-emerald-600 text-white' : featureWizardStep === s.num ? 'bg-[#6222cc] text-white' : 'bg-muted text-muted-foreground'}`}>
                        {featureWizardStep > s.num ? <Check className="h-3.5 w-3.5" /> : s.num}
                      </span>
                      <span className={featureWizardStep === s.num ? 'font-semibold text-foreground' : 'text-muted-foreground'}>{s.label}</span>
                    </button>
                    {idx < 3 && <span className="h-px w-6 bg-border" />}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-3.5 shadow-sm">
              <h1 className="text-base font-bold">{mode === 'edit' ? `Edit Module: ${form.name}` : 'Create Module'}</h1>
              <div className="flex flex-wrap items-center gap-3">
                {[
                  { num: 1, label: 'Module Details' },
                  { num: 2, label: 'Features' },
                  { num: 3, label: 'Workflow & Access' },
                  { num: 4, label: 'Review & Save' },
                ].map((s, idx) => (
                  <React.Fragment key={s.num}>
                    <button
                      type="button"
                      onClick={() => { setAddingFeatureFull(false); setStep(s.num as 1 | 2 | 3 | 4); }}
                      className="flex items-center gap-2 text-xs font-medium"
                    >
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${step > s.num ? 'bg-emerald-600 text-white' : step === s.num ? 'bg-[#6222cc] text-white' : 'bg-muted text-muted-foreground'}`}>
                        {step > s.num ? <Check className="h-3.5 w-3.5" /> : s.num}
                      </span>
                      <span className={step === s.num ? 'font-semibold text-foreground' : 'text-muted-foreground'}>{s.label}</span>
                    </button>
                    {idx < 3 && <span className="h-px w-6 bg-border" />}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}

          {step > 1 && (
            <div className="flex flex-wrap items-center gap-6 rounded-xl border border-border bg-card px-5 py-2.5 text-xs shadow-sm">
              <span>Product: <strong>{form.productName || '—'}</strong></span>
              {(!addingFeatureFull || featureWizardStep === 1) && (
                <span>Editions: <strong>{edNamesText}</strong></span>
              )}
              <span>Module: <strong>{form.name || '—'}</strong></span>
              {addingFeatureFull && featureWizardStep > 1 && (
                <span>Feature: <strong>{newFeatDraft?.name || 'New Feature'}</strong></span>
              )}
            </div>
          )}

          {/* STEP 1: Module Details */}
          {step === 1 && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-sm lg:col-span-5">
                <div>
                  <h2 className="text-sm font-bold">Product and Edition</h2>
                  <p className="text-xs text-muted-foreground">Choose where this module belongs.</p>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Product Category <span className="text-rose-500">*</span></label>
                  <WritableSelect
                    value={form.categoryId}
                    allowCustom={false}
                    placeholder="Select or type category..."
                    options={[{ value: '', label: 'All Categories' }, ...categories.map((c: any) => ({ value: String(c.id), label: c.Category_Name }))]}
                    onChange={(cid) => {
                      const cat = categories.find((c: any) => String(c.id) === cid);
                      setForm((prev) => ({ ...prev, categoryId: cid, categoryName: cat?.Category_Name || '' }));
                    }}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Product <span className="text-rose-500">*</span></label>
                  <WritableSelect
                    value={form.productId}
                    allowCustom={false}
                    placeholder="Select or type product..."
                    options={filteredProductsForForm.map((p: any) => ({ value: String(p.id), label: p.Product_Name }))}
                    onChange={handleProductChange}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Available in Editions <span className="text-rose-500">*</span></label>
                  <div className="space-y-2">
                    {selectedProductEditions.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">No editions found for this product in DB.</p>
                    ) : (
                      selectedProductEditions.map((ed: any) => {
                        const eid = Number(ed.id);
                        const checked = form.editionIds.includes(eid);
                        return (
                          <label key={eid} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border px-3 py-2 text-xs hover:bg-muted/40">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => setForm((prev) => ({ ...prev, editionIds: checked ? prev.editionIds.filter((x) => x !== eid) : [...prev.editionIds, eid] }))}
                              className="h-4 w-4 accent-[#6222cc]"
                            />
                            <span className="font-medium">{ed.Edition_Name || ed.Edition_Code}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Module Version</label>
                  <input type="text" value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs" />
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-sm lg:col-span-7">
                <div>
                  <h2 className="text-sm font-bold">Basic Details</h2>
                  <p className="text-xs text-muted-foreground">Define the core information for the module.</p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">Module Name <span className="text-rose-500">*</span></label>
                    <input type="text" placeholder="e.g. Admission & Enquiry" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Module Code (auto-generated) <span className="text-rose-500">*</span></label>
                    <input type="text" value={form.code} onChange={(e) => { setIsCodeManual(true); setForm({ ...form, code: e.target.value.toUpperCase() }); }} className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Description <span className="text-rose-500">*</span></label>
                  <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-border bg-background p-2.5 text-xs" />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">Parent Module (optional)</label>
                    <WritableSelect
                      value={form.parentModuleId}
                      allowCustom={false}
                      placeholder="None (select or type)..."
                      options={[{ value: '', label: 'None' }, ...mappedRows.filter((r) => r.id !== form.id).map((r) => ({ value: String(r.id), label: r.name }))]}
                      onChange={(val) => setForm({ ...form, parentModuleId: val })}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Display Order</label>
                    <input type="number" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) || 1 })} className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs" />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border" style={{ backgroundColor: `${form.iconColor}18` }}>
                      <Layers className="h-5 w-5" style={{ color: form.iconColor }} />
                    </div>
                    <div className="flex items-center gap-2">
                      {ACCENT_SWATCHES.map((c) => (
                        <button key={c} type="button" onClick={() => setForm({ ...form, iconColor: c })} className={`h-6 w-6 rounded-full border-2 ${form.iconColor === c ? 'border-foreground scale-110' : 'border-transparent'}`} style={{ backgroundColor: c }} />
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-medium">Status: {form.active ? 'Active' : 'Inactive'}</span>
                    <ToggleSwitch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Add / Edit Feature 4-Step Wizard (Pages 6-9) */}
          {step === 2 && addingFeatureFull && newFeatDraft && (
            <div className="space-y-4">
              {/* Feature Step 1: Feature Settings (Page 6) */}
              {featureWizardStep === 1 && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-sm lg:col-span-7">
                    <h2 className="text-sm font-bold">Feature Details</h2>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium">Feature Name <span className="text-rose-500">*</span></label>
                        <input
                          type="text"
                          placeholder="e.g. Campus Visit"
                          value={newFeatDraft.name}
                          onChange={(e) => setNewFeatDraft({ ...newFeatDraft, name: e.target.value })}
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">Feature Code (auto-generated) <span className="text-rose-500">*</span></label>
                        <input
                          type="text"
                          value={newFeatDraft.code}
                          onChange={(e) => setNewFeatDraft({ ...newFeatDraft, code: e.target.value.toUpperCase() })}
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">Category <span className="text-rose-500">*</span></label>
                        <input
                          type="text"
                          placeholder="e.g. Admissions"
                          value={newFeatDraft.category}
                          onChange={(e) => setNewFeatDraft({ ...newFeatDraft, category: e.target.value })}
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">Status</label>
                        <select
                          value={newFeatDraft.status}
                          onChange={(e) => setNewFeatDraft({ ...newFeatDraft, status: e.target.value as 'Enabled' | 'Disabled' })}
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                        >
                          <option value="Enabled">Enabled</option>
                          <option value="Disabled">Disabled</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">Display Order</label>
                        <input
                          type="number"
                          value={newFeatDraft.displayOrder}
                          onChange={(e) => setNewFeatDraft({ ...newFeatDraft, displayOrder: Number(e.target.value) || 1 })}
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">Description</label>
                      <textarea
                        rows={3}
                        placeholder="Describe what this feature does..."
                        value={newFeatDraft.description}
                        onChange={(e) => setNewFeatDraft({ ...newFeatDraft, description: e.target.value })}
                        className="w-full rounded-lg border border-border bg-background p-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium">Available in Editions <span className="text-rose-500">*</span></label>
                      <div className="grid grid-cols-2 gap-2">
                        {selectedProductEditions.length === 0 ? (
                          <p className="col-span-2 text-xs text-muted-foreground">No editions found for this product.</p>
                        ) : selectedProductEditions.map((ed: any) => {
                          const eid = Number(ed.id);
                          const checked = newFeatDraft.editionIds.includes(eid);
                          return (
                            <label key={eid} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => setNewFeatDraft({
                                  ...newFeatDraft,
                                  editionIds: checked ? newFeatDraft.editionIds.filter((x) => x !== eid) : [...newFeatDraft.editionIds, eid],
                                })}
                                className="h-4 w-4 accent-[#6222cc]"
                              />
                              <span>{ed.Edition_Name || ed.Edition_Code}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 rounded-xl border border-border bg-card p-5 shadow-sm lg:col-span-5">
                    <div>
                      <h2 className="text-sm font-bold">Key Configuration</h2>
                      <p className="text-xs text-muted-foreground">Turn on only what this feature needs.</p>
                    </div>
                    <div className="divide-y divide-border/50">
                      {KEY_CONFIG_ITEMS.map(([k, label]) => (
                        <div key={k} className="flex items-center justify-between py-2.5 text-xs">
                          <span>{label}</span>
                          <ToggleSwitch
                            checked={Boolean(newFeatDraft.keyConfig[k])}
                            onCheckedChange={(v) => setNewFeatDraft({ ...newFeatDraft, keyConfig: { ...newFeatDraft.keyConfig, [k]: v } })}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Feature Step 2: Fields & Forms (Page 7) */}
              {featureWizardStep === 2 && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-sm lg:col-span-7">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-sm font-bold">Fields</h2>
                        <p className="text-xs text-muted-foreground">Choose the fields of this feature.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingFieldIdx(null);
                          setInlineField({ name: '', type: 'Text', required: true, show: true });
                          setShowAddFieldRow((prev) => !prev);
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#6222cc] px-3 text-xs font-medium text-white hover:bg-[#521bb0]"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Field
                      </button>
                    </div>

                    {(showAddFieldRow || editingFieldIdx !== null) && (
                      <div className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-muted/20 p-3 sm:grid-cols-12">
                        <input
                          type="text"
                          placeholder="Field Name (e.g. Student Name)"
                          value={inlineField.name}
                          onChange={(e) => setInlineField({ ...inlineField, name: e.target.value })}
                          className="h-8 rounded border border-border bg-background px-2.5 text-xs sm:col-span-5"
                        />
                        <select
                          value={inlineField.type}
                          onChange={(e) => setInlineField({ ...inlineField, type: e.target.value })}
                          className="h-8 rounded border border-border bg-background px-2 text-xs sm:col-span-3"
                        >
                          <option value="Text">Text</option>
                          <option value="Date">Date</option>
                          <option value="Time">Time</option>
                          <option value="Number">Number</option>
                          <option value="Email">Email</option>
                          <option value="Dropdown">Dropdown</option>
                          <option value="Textarea">Textarea</option>
                        </select>
                        <div className="flex items-center justify-end gap-1.5 sm:col-span-4">
                          <button
                            type="button"
                            onClick={() => {
                              if (!inlineField.name.trim()) { toast.error('Field Name is required'); return; }
                              if (editingFieldIdx !== null) {
                                setNewFeatDraft({
                                  ...newFeatDraft,
                                  fieldsAndForms: newFeatDraft.fieldsAndForms.map((f, i) => (i === editingFieldIdx ? { ...inlineField, name: inlineField.name.trim() } : f)),
                                });
                              } else {
                                setNewFeatDraft({
                                  ...newFeatDraft,
                                  fieldsAndForms: [...newFeatDraft.fieldsAndForms, { ...inlineField, name: inlineField.name.trim() }],
                                });
                              }
                              setInlineField({ name: '', type: 'Text', required: true, show: true });
                              setEditingFieldIdx(null);
                              setShowAddFieldRow(false);
                            }}
                            className="h-8 rounded bg-[#6222cc] px-3 text-xs font-medium text-white"
                          >
                            {editingFieldIdx !== null ? 'Update' : 'Add'}
                          </button>
                          <button
                            type="button"
                            onClick={() => { setShowAddFieldRow(false); setEditingFieldIdx(null); }}
                            className="h-8 rounded border border-border px-2.5 text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-border text-muted-foreground">
                          <th className="py-2 pr-2">#</th>
                          <th className="py-2 pr-2">Field Name</th>
                          <th className="py-2 pr-2">Type</th>
                          <th className="py-2 pr-2 text-center">Required</th>
                          <th className="py-2 pr-2 text-center">Show</th>
                          <th className="py-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {newFeatDraft.fieldsAndForms.length === 0 ? (
                          <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">No fields added yet. Click &ldquo;+ Add Field&rdquo; to define form fields.</td></tr>
                        ) : newFeatDraft.fieldsAndForms.map((fld, idx) => (
                          <tr key={idx} className="border-b border-border/60">
                            <td className="py-2.5 pr-2">{idx + 1}</td>
                            <td className="py-2.5 pr-2 font-medium">{fld.name}</td>
                            <td className="py-2.5 pr-2 text-muted-foreground">{fld.type}</td>
                            <td className="py-2.5 pr-2 text-center">
                              <div className="inline-flex">
                                <ToggleSwitch
                                  checked={fld.required}
                                  onCheckedChange={(v) => setNewFeatDraft({ ...newFeatDraft, fieldsAndForms: newFeatDraft.fieldsAndForms.map((x, i) => i === idx ? { ...x, required: v } : x) })}
                                />
                              </div>
                            </td>
                            <td className="py-2.5 pr-2 text-center">
                              <div className="inline-flex">
                                <ToggleSwitch
                                  checked={fld.show}
                                  onCheckedChange={(v) => setNewFeatDraft({ ...newFeatDraft, fieldsAndForms: newFeatDraft.fieldsAndForms.map((x, i) => i === idx ? { ...x, show: v } : x) })}
                                />
                              </div>
                            </td>
                            <td className="py-2.5 text-right">
                              <div className="inline-flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => { setEditingFieldIdx(idx); setInlineField({ ...fld }); setShowAddFieldRow(true); }}
                                  className="rounded p-1 hover:bg-muted"
                                  title="Edit Field"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setNewFeatDraft({ ...newFeatDraft, fieldsAndForms: newFeatDraft.fieldsAndForms.filter((_, i) => i !== idx) })}
                                  className="rounded p-1 text-rose-600 hover:bg-rose-50"
                                  title="Delete Field"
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

                  <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-sm lg:col-span-5">
                    <div>
                      <h2 className="text-sm font-bold">Form Preview</h2>
                      <p className="text-xs text-muted-foreground">What the user will see.</p>
                    </div>
                    <div className="space-y-3 pt-1">
                      {newFeatDraft.fieldsAndForms.filter((f) => f.show).length === 0 ? (
                        <p className="rounded-lg border border-dashed border-border py-8 text-center text-xs text-muted-foreground">Add visible fields on the left to preview the form.</p>
                      ) : newFeatDraft.fieldsAndForms.filter((f) => f.show).map((fld, idx) => (
                        <div key={idx}>
                          <label className="mb-1 block text-xs font-medium">
                            {fld.name} {fld.required && <span className="text-rose-500">*</span>}
                          </label>
                          {fld.type === 'Textarea' ? (
                            <textarea readOnly rows={2} placeholder={`Enter ${fld.name.toLowerCase()}`} className="w-full rounded-lg border border-border bg-muted/20 p-2 text-xs" />
                          ) : (
                            <input
                              readOnly
                              type="text"
                              placeholder={
                                fld.type === 'Date'
                                  ? 'DD/MM/YYYY'
                                  : fld.type === 'Time'
                                    ? 'HH:MM'
                                    : fld.type === 'Number'
                                      ? '0'
                                      : `Enter ${fld.name.toLowerCase()}`
                              }
                              className="h-9 w-full rounded-lg border border-border bg-muted/20 px-3 text-xs"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Feature Step 3: Business Rules (Page 8) */}
              {featureWizardStep === 3 && (
                <div className="space-y-4">
                  <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-sm">
                    <div>
                      <h2 className="text-sm font-bold">Business Rules</h2>
                      <p className="text-xs text-muted-foreground">Checks and automation for this feature.</p>
                    </div>
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-border text-muted-foreground">
                          <th className="py-2 pr-2">#</th>
                          <th className="py-2 pr-2">Rule Name</th>
                          <th className="py-2 pr-2">Condition / Logic</th>
                          <th className="py-2 pr-2">Action</th>
                          <th className="py-2 pr-2">Status</th>
                          <th className="py-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {newFeatDraft.businessRules.length === 0 ? (
                          <tr><td colSpan={6} className="py-6 text-center text-muted-foreground">No business rules added yet. Use the form below to add a rule.</td></tr>
                        ) : newFeatDraft.businessRules.map((br, idx) => (
                          <tr key={idx} className="border-b border-border/60">
                            <td className="py-2.5 pr-2">{idx + 1}</td>
                            <td className="py-2.5 pr-2 font-semibold">{br.rule}</td>
                            <td className="py-2.5 pr-2 text-muted-foreground">{br.condition}</td>
                            <td className="py-2.5 pr-2">{br.action}</td>
                            <td className="py-2.5 pr-2">
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${br.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                {br.status}
                              </span>
                            </td>
                            <td className="py-2.5 text-right">
                              <div className="inline-flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => { setEditingRuleIdx(idx); setInlineRule({ ...br }); }}
                                  className="rounded p-1 hover:bg-muted"
                                  title="Edit Rule"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setNewFeatDraft({ ...newFeatDraft, businessRules: newFeatDraft.businessRules.filter((_, i) => i !== idx) })}
                                  className="rounded p-1 text-rose-600 hover:bg-rose-50"
                                  title="Delete Rule"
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

                  <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-sm">
                    <h3 className="text-sm font-bold">{editingRuleIdx !== null ? 'Edit Rule' : 'Add a Rule'}</h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-xs font-medium">Rule Name <span className="text-rose-500">*</span></label>
                        <input
                          type="text"
                          placeholder="e.g. Visit Reminder"
                          value={inlineRule.rule}
                          onChange={(e) => setInlineRule({ ...inlineRule, rule: e.target.value })}
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">When <span className="text-rose-500">*</span></label>
                        <select
                          value={inlineRule.condition}
                          onChange={(e) => setInlineRule({ ...inlineRule, condition: e.target.value })}
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                        >
                          <option value="Record is created">Record is created</option>
                          <option value="1 day before the visit">1 day before the visit</option>
                          <option value="Required field is empty">Required field is empty</option>
                          <option value="Duplicate record detected">Duplicate record detected</option>
                          <option value="Status is changed">Status is changed</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">Action <span className="text-rose-500">*</span></label>
                        <select
                          value={inlineRule.action}
                          onChange={(e) => setInlineRule({ ...inlineRule, action: e.target.value })}
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                        >
                          <option value="Send WhatsApp">Send WhatsApp</option>
                          <option value="Send Email">Send Email</option>
                          <option value="Prevent save">Prevent save</option>
                          <option value="Show alert">Show alert</option>
                          <option value="Auto assign">Auto assign</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">Status</label>
                        <select
                          value={inlineRule.status}
                          onChange={(e) => setInlineRule({ ...inlineRule, status: e.target.value as 'Active' | 'Inactive' })}
                          className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!inlineRule.rule.trim()) { toast.error('Rule Name is required'); return; }
                          if (editingRuleIdx !== null) {
                            setNewFeatDraft({
                              ...newFeatDraft,
                              businessRules: newFeatDraft.businessRules.map((r, i) => (i === editingRuleIdx ? { ...inlineRule, rule: inlineRule.rule.trim() } : r)),
                            });
                            setEditingRuleIdx(null);
                          } else {
                            setNewFeatDraft({
                              ...newFeatDraft,
                              businessRules: [...newFeatDraft.businessRules, { ...inlineRule, rule: inlineRule.rule.trim() }],
                            });
                          }
                          setInlineRule({ rule: '', condition: 'Record is created', action: 'Send WhatsApp', status: 'Active' });
                        }}
                        className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#6222cc] px-4 text-xs font-semibold text-white hover:bg-[#521bb0]"
                      >
                        <Plus className="h-3.5 w-3.5" /> {editingRuleIdx !== null ? 'Update Rule' : 'Add Rule'}
                      </button>
                      {editingRuleIdx !== null && (
                        <button
                          type="button"
                          onClick={() => { setEditingRuleIdx(null); setInlineRule({ rule: '', condition: 'Record is created', action: 'Send WhatsApp', status: 'Active' }); }}
                          className="h-9 rounded-lg border border-border px-3 text-xs"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Feature Step 4: Dependencies (Page 9) */}
              {featureWizardStep === 4 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="space-y-4 rounded-xl border border-border bg-card p-5 text-xs shadow-sm lg:col-span-7">
                      <div>
                        <h2 className="text-sm font-bold">Dependencies &amp; Visibility</h2>
                        <p className="text-xs text-muted-foreground">What this feature needs, and when it is shown.</p>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <span className="w-40 font-medium">Feature Dependency</span>
                          <ToggleSwitch checked={newFeatDraft.featureDependencyEnabled} onCheckedChange={(v) => setNewFeatDraft({ ...newFeatDraft, featureDependencyEnabled: v })} />
                          <select value={newFeatDraft.dependsOnFeature} onChange={(e) => setNewFeatDraft({ ...newFeatDraft, dependsOnFeature: e.target.value })} className="h-9 flex-1 rounded-lg border border-border bg-background px-3">
                            <option value="None">None</option>
                            {form.features.filter((_, i) => i !== editingFeatIdx).map((f, i) => <option key={i} value={f.name}>Requires {f.name}</option>)}
                          </select>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="w-40 font-medium">Conditional Visibility</span>
                          <ToggleSwitch checked={newFeatDraft.conditionalVisibilityEnabled} onCheckedChange={(v) => setNewFeatDraft({ ...newFeatDraft, conditionalVisibilityEnabled: v })} />
                          <select value={newFeatDraft.showWhenRoleIs} onChange={(e) => setNewFeatDraft({ ...newFeatDraft, showWhenRoleIs: e.target.value })} className="h-9 flex-1 rounded-lg border border-border bg-background px-3">
                            <option value="Any allowed role">Show when role is allowed</option>
                            {roleNames.map((r) => <option key={r} value={r}>{r}</option>)}
                          </select>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="w-40 font-medium">Data Scoping</span>
                          <ToggleSwitch checked={newFeatDraft.dataScopingEnabled} onCheckedChange={(v) => setNewFeatDraft({ ...newFeatDraft, dataScopingEnabled: v })} />
                          <select value={newFeatDraft.dataScope} onChange={(e) => setNewFeatDraft({ ...newFeatDraft, dataScope: e.target.value })} className="h-9 flex-1 rounded-lg border border-border bg-background px-3">
                            <option value="Own / Team / All Data">Own / Team / All Data</option>
                            <option value="Own Records Only">Own Records Only</option>
                            <option value="Team Records">Team Records</option>
                          </select>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="w-40 font-medium">Automation (Workflow)</span>
                          <ToggleSwitch checked={newFeatDraft.automationWorkflowEnabled} onCheckedChange={(v) => setNewFeatDraft({ ...newFeatDraft, automationWorkflowEnabled: v })} />
                          <select value={newFeatDraft.workflow} onChange={(e) => setNewFeatDraft({ ...newFeatDraft, workflow: e.target.value })} className="h-9 flex-1 rounded-lg border border-border bg-background px-3">
                            <option value={form.defaultWorkflow || 'Standard Approval Workflow'}>{form.defaultWorkflow || 'Standard Approval Workflow'}</option>
                            <option value="Admission Workflow">Admission Workflow</option>
                            <option value="Direct Completion">Direct Completion</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4 rounded-xl border border-border bg-card p-5 text-xs shadow-sm lg:col-span-5">
                      <h2 className="text-sm font-bold">Integration</h2>
                      <div className="space-y-3 pt-1">
                        <div className="flex items-center justify-between">
                          <span>WhatsApp</span>
                          <ToggleSwitch checked={newFeatDraft.integrationWhatsapp} onCheckedChange={(v) => setNewFeatDraft({ ...newFeatDraft, integrationWhatsapp: v })} />
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Email</span>
                          <ToggleSwitch checked={newFeatDraft.integrationEmail} onCheckedChange={(v) => setNewFeatDraft({ ...newFeatDraft, integrationEmail: v })} />
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Turn off when the main feature is off</span>
                          <ToggleSwitch checked={newFeatDraft.turnOffWhenMainOff} onCheckedChange={(v) => setNewFeatDraft({ ...newFeatDraft, turnOffWhenMainOff: v })} />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-purple-200 bg-purple-50/70 px-4 py-3 text-xs text-[#6222cc]">
                    After you save, the feature appears in the module. Set its roles in Step 3: Workflow &amp; Access.
                  </div>
                </div>
              )}

              {/* Feature Wizard Footer */}
              <div className="flex items-center justify-between rounded-xl border border-border bg-card px-5 py-3 shadow-sm">
                <button
                  type="button"
                  onClick={() => {
                    if (featureWizardStep === 1) { setAddingFeatureFull(false); setEditingFeatIdx(null); }
                    else setFeatureWizardStep((s) => (s - 1) as 1 | 2 | 3 | 4);
                  }}
                  className="h-9 rounded-lg border border-border px-4 text-xs font-medium hover:bg-muted"
                >
                  {featureWizardStep === 1
                    ? 'Cancel'
                    : featureWizardStep === 2
                      ? 'Back: Feature Settings'
                      : featureWizardStep === 3
                        ? 'Back: Fields & Forms'
                        : 'Back: Business Rules'}
                </button>
                <div className="flex items-center gap-2">
                  {featureWizardStep < 4 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => commitFeatureDraft(false)}
                        className="h-9 rounded-lg border border-border px-4 text-xs font-medium hover:bg-muted"
                      >
                        Save as Draft
                      </button>
                      <button
                        type="button"
                        onClick={() => setFeatureWizardStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
                        className="h-9 rounded-lg bg-[#6222cc] px-4 text-xs font-semibold text-white hover:bg-[#521bb0]"
                      >
                        {featureWizardStep === 1
                          ? 'Next: Fields & Forms'
                          : featureWizardStep === 2
                            ? 'Next: Business Rules'
                            : 'Next: Dependencies'}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => commitFeatureDraft(true)}
                        className="h-9 rounded-lg border border-border px-4 text-xs font-medium hover:bg-muted"
                      >
                        Save and Add Another
                      </button>
                      <button
                        type="button"
                        onClick={() => commitFeatureDraft(false)}
                        className="h-9 rounded-lg bg-[#6222cc] px-5 text-xs font-semibold text-white hover:bg-[#521bb0]"
                      >
                        Save Feature
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Feature Configuration Table + Module Settings (Page 3) */}
          {step === 2 && !addingFeatureFull && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-card px-4 py-2.5 shadow-sm"><p className="text-[11px] text-muted-foreground">Total Features</p><p className="text-lg font-bold">{form.features.length}</p></div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5"><p className="text-[11px] text-emerald-700">Enabled</p><p className="text-lg font-bold text-emerald-700">{enabledCount}</p></div>
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2.5"><p className="text-[11px] text-rose-700">Disabled</p><p className="text-lg font-bold text-rose-700">{form.features.length - enabledCount}</p></div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5"><p className="text-[11px] text-amber-700">Customized</p><p className="text-lg font-bold text-amber-700">{customizedCount}</p></div>
              </div>

              <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold">Feature Configuration</h2>
                    <p className="text-xs text-muted-foreground">All features of this module. Click Edit to open the feature pages.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openFeatureWizard(null)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-semibold text-white hover:bg-[#521bb0]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Feature
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[11px] text-muted-foreground">Search</label>
                    <input
                      type="text"
                      placeholder="Feature name or code"
                      value={step2Search}
                      onChange={(e) => setStep2Search(e.target.value)}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-muted-foreground">Edition</label>
                    <select
                      value={step2EditionFilter}
                      onChange={(e) => setStep2EditionFilter(e.target.value)}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                    >
                      <option value="ALL">All Editions</option>
                      {selectedProductEditions.map((ed: any) => (
                        <option key={ed.id} value={String(ed.id)}>{ed.Edition_Name || ed.Edition_Code}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-muted-foreground">Status</label>
                    <select
                      value={step2Filter}
                      onChange={(e) => setStep2Filter(e.target.value as any)}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                    >
                      <option value="ALL">All Features</option>
                      <option value="Enabled">Enabled</option>
                      <option value="Disabled">Disabled</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-muted-foreground">Use an Existing Feature</label>
                    <select
                      value=""
                      onChange={(e) => {
                        const found = allExistingDbFeatures.find((item) => item.key === e.target.value);
                        if (!found) return;
                        const f = found.raw;
                        const fMeta = sysFeatMetaMap[String(f.id)] || f.Config_JSON || {};
                        const cloned: FeatureDraftItem = {
                          name: String(f.Feature_Name || f.name || ''),
                          code: generateAutoFeatureCode(form.code, form.features),
                          category: String(fMeta.featureCategory || form.categoryName || 'General'),
                          description: String(f.Description || ''),
                          displayOrder: form.features.length + 1,
                          status: 'Enabled',
                          customized: false,
                          editionIds: [...form.editionIds],
                          keyConfig: { ...DEFAULT_KEY_CONFIG, ...(fMeta.keyConfig || f.Key_Configuration || {}) },
                          fieldsAndForms: Array.isArray(fMeta.fieldsAndForms) ? fMeta.fieldsAndForms : [],
                          businessRules: Array.isArray(fMeta.businessRules) ? fMeta.businessRules : [],
                          featureDependencyEnabled: Boolean(fMeta.featureDependencyEnabled),
                          dependsOnFeature: String(fMeta.dependsOnFeature || 'None'),
                          conditionalVisibilityEnabled: fMeta.conditionalVisibilityEnabled ?? true,
                          showWhenRoleIs: String(fMeta.showWhenRoleIs || 'Any allowed role'),
                          dataScopingEnabled: fMeta.dataScopingEnabled ?? true,
                          dataScope: String(fMeta.dataScope || 'Own / Team / All Data'),
                          automationWorkflowEnabled: fMeta.automationWorkflowEnabled ?? true,
                          workflow: String(fMeta.workflow || form.defaultWorkflow || 'Standard Workflow'),
                          integrationWhatsapp: fMeta.integrationWhatsapp ?? true,
                          integrationEmail: fMeta.integrationEmail ?? true,
                          turnOffWhenMainOff: fMeta.turnOffWhenMainOff ?? true,
                        };
                        setForm((prev) => ({ ...prev, features: [...prev.features, cloned] }));
                        toast.success(`Added "${cloned.name}" from existing features`);
                      }}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                    >
                      <option value="">Select a feature</option>
                      {allExistingDbFeatures.map((item) => (
                        <option key={item.key} value={item.key}>{item.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="py-2.5 pr-3">#</th>
                        <th className="py-2.5 pr-3">Feature</th>
                        <th className="py-2.5 pr-3">Category</th>
                        <th className="py-2.5 pr-3">Editions</th>
                        <th className="py-2.5 pr-3">Business Rules</th>
                        <th className="py-2.5 pr-3">Customized</th>
                        <th className="py-2.5 pr-3">Enabled</th>
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleModuleFeatures.length === 0 ? (
                        <tr><td colSpan={8} className="py-8 text-center text-muted-foreground">No features yet. Click &ldquo;+ Add Feature&rdquo; or choose from &ldquo;Use an Existing Feature&rdquo;.</td></tr>
                      ) : visibleModuleFeatures.map((f) => {
                        const realIdx = form.features.indexOf(f);
                        return (
                          <tr key={`${f.code}-${realIdx}`} className="border-b border-border/60 hover:bg-muted/20">
                            <td className="py-3 pr-3">{realIdx + 1}</td>
                            <td className="py-3 pr-3">
                              <p className="font-semibold text-foreground">{f.name}</p>
                              <p className="text-[11px] text-muted-foreground">{f.code}</p>
                            </td>
                            <td className="py-3 pr-3">{f.category}</td>
                            <td className="py-3 pr-3">
                              <div className="flex flex-wrap gap-1">
                                {f.editionIds.map((eid) => {
                                  const ed = selectedProductEditions.find((e: any) => Number(e.id) === eid);
                                  return (
                                    <span key={eid} className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-medium text-[#6222cc]">
                                      {ed?.Edition_Name || ed?.Edition_Code || eid}
                                    </span>
                                  );
                                })}
                              </div>
                            </td>
                            <td className="py-3 pr-3">{f.businessRules.length}</td>
                            <td className="py-3 pr-3">{f.customized ? 'Yes' : 'No'}</td>
                            <td className="py-3 pr-3">
                              <ToggleSwitch
                                checked={f.status === 'Enabled'}
                                onCheckedChange={(v) => {
                                  setForm((prev) => ({
                                    ...prev,
                                    features: prev.features.map((item, i) => (i === realIdx ? { ...item, status: v ? 'Enabled' : 'Disabled', customized: true } : item)),
                                  }));
                                }}
                              />
                            </td>
                            <td className="py-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button type="button" onClick={() => openFeatureWizard(realIdx)} className="rounded p-1 hover:bg-muted" title="Edit Feature">
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const copy: FeatureDraftItem = {
                                      ...f,
                                      id: undefined,
                                      name: `${f.name} (Copy)`,
                                      code: generateAutoFeatureCode(form.code, form.features),
                                      displayOrder: form.features.length + 1,
                                    };
                                    setForm((prev) => ({ ...prev, features: [...prev.features, copy] }));
                                    toast.success(`Duplicated "${f.name}"`);
                                  }}
                                  className="rounded p-1 hover:bg-muted"
                                  title="Duplicate Feature"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setForm((prev) => ({ ...prev, features: prev.features.filter((_, i) => i !== realIdx) }));
                                  }}
                                  className="rounded p-1 text-rose-600 hover:bg-rose-50"
                                  title="Delete Feature"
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
              </div>

              {/* Module Settings bottom bar */}
              <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                <div className="mb-3">
                  <h3 className="text-sm font-bold">Module Settings</h3>
                  <p className="text-xs text-muted-foreground">These apply to the module and all its features.</p>
                </div>
                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ['enableForNewTenants', 'Enable for New Tenants'],
                    ['allowCustomization', 'Allow Customization (Tenant Wise)'],
                    ['includeInTrialPlan', 'Include in Trial Plan'],
                    ['allowDataImportExport', 'Allow Data Import / Export'],
                  ].map(([key, label]) => (
                    <div key={key} className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2">
                      <span>{label}</span>
                      <ToggleSwitch checked={Boolean((form as any)[key])} onCheckedChange={(v) => setForm((prev) => ({ ...prev, [key]: v }))} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Workflow & Access (Page 5) */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-sm lg:col-span-4">
                  <div><h2 className="text-sm font-bold">Workflow</h2><p className="text-xs text-muted-foreground">Steps a record follows in this module.</p></div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Default Workflow <span className="text-rose-500">*</span></label>
                    <input type="text" value={form.defaultWorkflow} onChange={(e) => setForm({ ...form, defaultWorkflow: e.target.value })} className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs" />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] font-medium">
                    <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-700">1. Create</span>
                    <span className="rounded-lg bg-purple-50 px-2.5 py-1 text-purple-700">2. Process</span>
                    <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-amber-700">3. Approve</span>
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-blue-700">4. Complete</span>
                  </div>
                </div>

                <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-sm lg:col-span-4">
                  <div><h2 className="text-sm font-bold">Approvals</h2><p className="text-xs text-muted-foreground">Who approves a record in this module.</p></div>
                  <div className="flex items-center justify-between text-xs"><span>Approval Needed</span><ToggleSwitch checked={form.approvalNeeded} onCheckedChange={(v) => setForm({ ...form, approvalNeeded: v })} /></div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-xs font-medium">Approver Role</label>
                      <WritableSelect
                        value={form.approverRole}
                        onChange={(val) => setForm({ ...form, approverRole: val })}
                        options={roleNames}
                        placeholder="Select or type role..."
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">Approval Levels</label>
                      <WritableSelect
                        value={form.approvalLevels}
                        onChange={(val) => setForm({ ...form, approvalLevels: val })}
                        options={['1 level', '2 levels', '3 levels']}
                        placeholder="Select or type level..."
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Remind After (Days)</label>
                    <input type="number" value={form.remindAfterDays} onChange={(e) => setForm({ ...form, remindAfterDays: Number(e.target.value) || 2 })} className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs" />
                  </div>
                </div>

                <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-sm lg:col-span-4">
                  <h2 className="text-sm font-bold">Advanced Settings</h2>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-xs font-medium">Integration Required</label>
                      <WritableSelect
                        value={form.integrationRequired}
                        onChange={(val) => setForm({ ...form, integrationRequired: val })}
                        options={['None', 'Email / WhatsApp', 'Payment Gateway']}
                        placeholder="Select or type integration..."
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">Data Retention (Days)</label>
                      <input type="number" value={form.dataRetentionDays} onChange={(e) => setForm({ ...form, dataRetentionDays: Number(e.target.value) || 365 })} className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs"><span>API Access</span><ToggleSwitch checked={form.apiAccess} onCheckedChange={(v) => setForm({ ...form, apiAccess: v })} /></div>
                  <div className="flex items-center justify-between text-xs"><span>Audit Logging</span><ToggleSwitch checked={form.auditLogging} onCheckedChange={(v) => setForm({ ...form, auditLogging: v })} /></div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                  <div>
                    <h2 className="text-sm font-bold">Roles &amp; Access</h2>
                    <p className="text-xs text-muted-foreground">Set once for the module and its features (roles &amp; users load per chosen tenant DB).</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedAccessTenant}
                      onChange={(e) => setSelectedAccessTenant(e.target.value)}
                      className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs"
                      aria-label="Select Tenant for Roles"
                    >
                      {platformTenants.length === 0 ? (
                        <option value="">No tenants</option>
                      ) : (
                        platformTenants.map((t) => (
                          <option key={t} value={t}>Tenant: {t}</option>
                        ))
                      )}
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const [tRolesRes, tUsersRes] = await Promise.allSettled([
                            platformConfigApi.getRolesMaster(selectedAccessTenantId ?? undefined, selectedAccessTenantDb),
                            platformConfigApi.getUsersList(selectedAccessTenantId ?? undefined, selectedAccessTenantDb),
                          ]);
                          const rawR = tRolesRes.status === 'fulfilled'
                            ? (Array.isArray(tRolesRes.value) ? tRolesRes.value : tRolesRes.value?.results || tRolesRes.value?.data || [])
                            : [];
                          const names = Array.from(
                            new Set(
                              rawR
                                .filter((r: any) => r && r.Is_Active !== false)
                                .map((r: any) => String(r.Role_Name || r.RoleName || r.Rolename || r.role || r.name || '').trim())
                                .filter(Boolean)
                            )
                          ) as string[];
                          if (names.length > 0) setRoleNames(names);
                          if (tUsersRes.status === 'fulfilled') {
                            const rawU = Array.isArray(tUsersRes.value) ? tUsersRes.value : tUsersRes.value?.results || tUsersRes.value?.data || [];
                            setUsersList(rawU);
                          }
                          const effectiveNames = names.length > 0 ? names : roleNames;
                          setForm((prev) => ({
                            ...prev,
                            roleAccess: effectiveNames.map((role, i) => prev.roleAccess.find((r) => r.role === role) || {
                              role,
                              accessLevel: i === 0 ? 'Full Access' : 'Limited',
                              perms: { View: true, Create: i === 0, Edit: i === 0, Delete: i === 0, Assign: i === 0, Export: i === 0 },
                            }),
                          }));
                          toast.success(`Synced roles from ${selectedAccessTenant || 'tenant'} database`);
                        } catch {
                          toast.error('Failed to sync tenant roles');
                        }
                      }}
                      className="h-8 rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted"
                    >
                      Sync Roles
                    </button>
                    <Link
                      href="/user-access-setup/users"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#6222cc] px-3 text-xs font-medium text-white hover:bg-[#521bb0]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Role
                    </Link>
                  </div>
                </div>

                <div className="mb-3 flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-medium">Set Access For</span>
                  <WritableSelect
                    value={form.accessScopeTarget}
                    onChange={(val) => setForm({ ...form, accessScopeTarget: val })}
                    options={['Module and all its features', ...form.features.map((f) => f.name)]}
                    className="w-64"
                    inputClassName="h-8"
                  />
                  <span className="text-muted-foreground">Features use the module access. Choose one feature only if it needs different access.</span>
                </div>

                <div className="mb-3 flex gap-2 border-b border-border pb-2.5 text-xs">
                  {[
                    { id: 'role', label: 'Role Access' },
                    { id: 'user', label: 'User Access' },
                    { id: 'ownership', label: 'Data Access (Ownership)' },
                  ].map((tab) => (
                    <button key={tab.id} type="button" onClick={() => setStep3AccessTab(tab.id as any)} className={`rounded-lg px-3 py-1.5 font-medium ${step3AccessTab === tab.id ? 'bg-[#6222cc] text-white' : 'text-muted-foreground hover:bg-muted'}`}>
                      {tab.label}
                    </button>
                  ))}
                </div>

                {showAddRole && step3AccessTab === 'role' && (
                  <div className="mb-3 flex items-center gap-2">
                    <input type="text" placeholder="Role name" value={newRoleInput} onChange={(e) => setNewRoleInput(e.target.value)} className="h-8 w-64 rounded-md border border-border bg-background px-2.5 text-xs" />
                    <button
                      type="button"
                      onClick={() => {
                        const r = newRoleInput.trim();
                        if (!r) return;
                        setForm((prev) => ({ ...prev, roleAccess: [...prev.roleAccess, { role: r, accessLevel: 'Limited', perms: { View: true, Create: false, Edit: false, Delete: false, Assign: false, Export: false } }] }));
                        setNewRoleInput('');
                        setShowAddRole(false);
                      }}
                      className="h-8 rounded-md bg-[#6222cc] px-3 text-xs font-medium text-white"
                    >
                      Add
                    </button>
                  </div>
                )}

                {step3AccessTab === 'role' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-border text-muted-foreground">
                          <th className="py-2 pr-3">Role</th>
                          <th className="py-2 pr-3">Access Level</th>
                          {ROLE_PERMS.map((p) => <th key={p} className="py-2 px-3 text-center">{p}</th>)}
                          <th className="py-2 pl-2 text-right">Remove</th>
                        </tr>
                      </thead>
                      <tbody>
                        {form.roleAccess.map((ra, rIdx) => (
                          <tr key={ra.role} className="border-b border-border/60">
                            <td className="py-2.5 pr-3 font-semibold">{ra.role}</td>
                            <td className="py-2.5 pr-3 text-muted-foreground">{Object.values(ra.perms).every(Boolean) ? 'Full Access' : 'Limited'}</td>
                            {ROLE_PERMS.map((p) => (
                              <td key={p} className="py-2.5 px-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={Boolean(ra.perms[p])}
                                  onChange={() =>
                                    setForm((prev) => ({
                                      ...prev,
                                      roleAccess: prev.roleAccess.map((item, i) => i === rIdx ? { ...item, perms: { ...item.perms, [p]: !item.perms[p] } } : item),
                                    }))
                                  }
                                  className="h-4 w-4 accent-[#6222cc]"
                                />
                              </td>
                            ))}
                            <td className="py-2.5 pl-2 text-right">
                              <button type="button" onClick={() => setForm((prev) => ({ ...prev, roleAccess: prev.roleAccess.filter((_, i) => i !== rIdx) }))} className="rounded p-1 text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {step3AccessTab === 'user' && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {usersList.map((u: any) => {
                      const uname = u.username || u.email || `User ${u.id}`;
                      const checked = form.userAccess.includes(uname);
                      return (
                        <label key={u.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs">
                          <input type="checkbox" checked={checked} onChange={() => setForm((prev) => ({ ...prev, userAccess: checked ? prev.userAccess.filter((x) => x !== uname) : [...prev.userAccess, uname] }))} className="h-4 w-4 accent-[#6222cc]" />
                          <span>{uname}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {step3AccessTab === 'ownership' && (
                  <div className="max-w-md space-y-2 text-xs">
                    <label className="block font-medium">Data Access Ownership</label>
                    <WritableSelect
                      value={form.dataOwnership}
                      onChange={(val) => setForm({ ...form, dataOwnership: val })}
                      options={['Owner & Team Hierarchy', 'Creator Only', 'Branch / Organization Wide']}
                      placeholder="Select or type ownership..."
                    />
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                <h3 className="mb-3 text-xs font-bold">Access Summary</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg bg-purple-50 px-4 py-2.5 text-center"><p className="text-lg font-bold text-[#6222cc]">{form.roleAccess.length}</p><p className="text-[11px] text-muted-foreground">Roles</p></div>
                  <div className="rounded-lg bg-emerald-50 px-4 py-2.5 text-center"><p className="text-lg font-bold text-emerald-700">{totalRolePermissions}</p><p className="text-[11px] text-muted-foreground">Permissions</p></div>
                  <div className="rounded-lg bg-sky-50 px-4 py-2.5 text-center"><p className="text-lg font-bold text-sky-700">{form.features.length}</p><p className="text-[11px] text-muted-foreground">Features Covered</p></div>
                  <div className="rounded-lg bg-amber-50 px-4 py-2.5 text-center"><p className="text-lg font-bold text-amber-700">1</p><p className="text-[11px] text-muted-foreground">Workflow</p></div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Review & Save (Page 6) */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-border bg-card px-5 py-3.5 shadow-sm">
                <div><h2 className="text-sm font-bold">Review and save</h2><p className="text-xs text-muted-foreground">Check the module and its features before saving.</p></div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">Ready to save</span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="space-y-2 rounded-xl border border-border bg-card p-4 text-xs shadow-sm">
                  <div className="flex items-center justify-between pb-1"><h3 className="font-bold">Module Details</h3><button type="button" onClick={() => setStep(1)} className="rounded border border-border px-2 py-0.5 text-[11px]">Edit</button></div>
                  <p>Category: <strong>{form.categoryName || '—'}</strong></p>
                  <p>Product: <strong>{form.productName || '—'}</strong></p>
                  <p>Editions: <strong>{edNamesText}</strong></p>
                  <p>Module Name: <strong>{form.name || '—'}</strong></p>
                  <p>Module Code: <strong>{form.code || '—'}</strong></p>
                  <p>Version: <strong>{form.version}</strong></p>
                  <p>Display Order: <strong>{form.displayOrder}</strong></p>
                  <p>Status: <strong>{form.active ? 'Active' : 'Inactive'}</strong></p>
                </div>
                <div className="space-y-2 rounded-xl border border-border bg-card p-4 text-xs shadow-sm">
                  <div className="flex items-center justify-between pb-1"><h3 className="font-bold">Workflow &amp; Access</h3><button type="button" onClick={() => setStep(3)} className="rounded border border-border px-2 py-0.5 text-[11px]">Edit</button></div>
                  <p>Workflow: <strong>{form.defaultWorkflow}</strong></p>
                  <p>Approval: <strong>{form.approvalNeeded ? `${form.approvalLevels}, ${form.approverRole || 'Any'}` : 'None'}</strong></p>
                  <p>Roles: <strong>{form.roleAccess.map((r) => r.role).join(', ') || '—'}</strong></p>
                  <p>Access For: <strong>{form.accessScopeTarget}</strong></p>
                  <p>Integration: <strong>{form.integrationRequired}</strong></p>
                  <p>Retention: <strong>{form.dataRetentionDays} days</strong></p>
                </div>
                <div className="space-y-2 rounded-xl border border-border bg-card p-4 text-xs shadow-sm">
                  <div className="flex items-center justify-between pb-1"><h3 className="font-bold">Module Settings</h3><button type="button" onClick={() => setStep(2)} className="rounded border border-border px-2 py-0.5 text-[11px]">Edit</button></div>
                  <p>New Tenants: <strong>{form.enableForNewTenants ? 'Yes' : 'No'}</strong></p>
                  <p>Customization: <strong>{form.allowCustomization ? 'Allowed' : 'Off'}</strong></p>
                  <p>Trial Plan: <strong>{form.includeInTrialPlan ? 'Included' : 'Off'}</strong></p>
                  <p>Import / Export: <strong>{form.allowDataImportExport ? 'On' : 'Off'}</strong></p>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                <div className="flex items-center justify-between pb-3">
                  <div>
                    <h3 className="text-sm font-bold">Features ({form.features.length})</h3>
                    <p className="text-xs text-muted-foreground">All features saved with this module.</p>
                  </div>
                  <button type="button" onClick={() => setStep(2)} className="rounded border border-border px-2.5 py-1 text-xs">Edit</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="py-2 pr-2">#</th>
                        <th className="py-2 pr-2">Feature</th>
                        <th className="py-2 pr-2">Category</th>
                        <th className="py-2 pr-2">Editions</th>
                        <th className="py-2 pr-2">Business Rules</th>
                        <th className="py-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {form.features.length === 0 ? (
                        <tr><td colSpan={6} className="py-4 text-center text-muted-foreground">No features added.</td></tr>
                      ) : form.features.map((f, i) => (
                        <tr key={i} className="border-b border-border/60">
                          <td className="py-2 pr-2">{i + 1}</td>
                          <td className="py-2 pr-2"><p className="font-semibold">{f.name}</p><p className="text-[10px] text-muted-foreground">{f.code}</p></td>
                          <td className="py-2 pr-2">{f.category}</td>
                          <td className="py-2 pr-2">
                            <div className="flex flex-wrap gap-1">
                              {f.editionIds.map((eid) => {
                                const ed = selectedProductEditions.find((e: any) => Number(e.id) === eid);
                                return <span key={eid} className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] text-[#6222cc]">{ed?.Edition_Name || ed?.Edition_Code || eid}</span>;
                              })}
                            </div>
                          </td>
                          <td className="py-2 pr-2">{f.businessRules.length}</td>
                          <td className="py-2 text-right"><span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${f.status === 'Enabled' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{f.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                <h3 className="mb-3 text-xs font-bold">Configuration Summary</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="rounded-lg bg-purple-50 px-3 py-2.5 text-center"><p className="text-lg font-bold text-[#6222cc]">{form.features.length}</p><p className="text-[11px] text-muted-foreground">Features</p></div>
                  <div className="rounded-lg bg-sky-50 px-3 py-2.5 text-center"><p className="text-lg font-bold text-sky-700">{form.editionIds.length}</p><p className="text-[11px] text-muted-foreground">Editions</p></div>
                  <div className="rounded-lg bg-amber-50 px-3 py-2.5 text-center"><p className="text-lg font-bold text-amber-700">{totalBusinessRules}</p><p className="text-[11px] text-muted-foreground">Business Rules</p></div>
                  <div className="rounded-lg bg-emerald-50 px-3 py-2.5 text-center"><p className="text-lg font-bold text-emerald-700">{form.roleAccess.length}</p><p className="text-[11px] text-muted-foreground">Roles</p></div>
                  <div className="rounded-lg bg-orange-50 px-3 py-2.5 text-center"><p className="text-lg font-bold text-orange-700">1</p><p className="text-[11px] text-muted-foreground">Workflow</p></div>
                </div>
              </div>
            </div>
          )}

          {!addingFeatureFull && (
            <div className="flex items-center justify-between rounded-xl border border-border bg-card px-5 py-3 shadow-sm">
              <button type="button" onClick={() => (step === 1 ? setMode('list') : setStep((s) => (s - 1) as 1 | 2 | 3 | 4))} className="h-9 rounded-lg border border-border px-4 text-xs font-medium hover:bg-muted">
                {step === 1 ? 'Cancel' : step === 2 ? 'Back: Module Details' : step === 3 ? 'Back: Features' : 'Back: Workflow & Access'}
              </button>
              <div className="flex items-center gap-2">
                <button type="button" disabled={saving} onClick={() => handleSave(true)} className="h-9 rounded-lg border border-border px-4 text-xs font-medium hover:bg-muted">Save as Draft</button>
                {step < 4 ? (
                  <button type="button" onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)} className="h-9 rounded-lg bg-[#6222cc] px-4 text-xs font-semibold text-white hover:bg-[#521bb0]">
                    {step === 1 ? 'Next: Features' : step === 2 ? 'Next: Workflow & Access' : 'Next: Review & Save'}
                  </button>
                ) : (
                  <button type="button" disabled={saving} onClick={() => handleSave(false)} className="h-9 rounded-lg bg-[#6222cc] px-5 text-xs font-semibold text-white hover:bg-[#521bb0]">
                    {saving ? 'Saving...' : 'Save Module'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-5 text-foreground md:px-6">
      <div className="mx-auto max-w-[1440px] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-sm font-semibold">
              <span>Product Management</span>
              <span className="text-muted-foreground">&gt;</span>
              <span className="text-[#6222cc]">Modules &amp; Features</span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">Manage the modules of each product and edition.</p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/products/master" className="text-xs font-medium text-[#6222cc] hover:underline">&lt; Back to Product List</Link>
            <Link href="/products/master/create" className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-3 text-xs font-medium hover:bg-muted">
              <Plus className="h-3.5 w-3.5" /> Add Product
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card p-1.5 shadow-sm">
          {TOP_TABS.map((t) => (
            <Link key={t.label} href={t.href} className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${t.active ? 'bg-[#6222cc] text-white' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
              {t.label}
            </Link>
          ))}
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-xl font-bold">Module List</h1>
            <p className="text-xs text-muted-foreground">Each module holds its own features. Click the feature count to open them.</p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-card px-4 py-2.5 shadow-sm"><p className="text-[11px] text-muted-foreground">Total Modules</p><p className="text-lg font-bold">{stats.total}</p></div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5"><p className="text-[11px] text-emerald-700">Active</p><p className="text-lg font-bold text-emerald-700">{stats.active}</p></div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2.5"><p className="text-[11px] text-rose-700">Inactive</p><p className="text-lg font-bold text-rose-700">{stats.inactive}</p></div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5"><p className="text-[11px] text-blue-700">Total Features</p><p className="text-lg font-bold text-blue-700">{stats.totalFeatures}</p></div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <div className="mb-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input type="text" placeholder="Name, code or description" value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 w-full rounded-lg border border-border bg-background pl-8 pr-3 text-xs" />
            </div>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="h-9 rounded-lg border border-border bg-background px-3 text-xs">
              <option value="ALL">All Categories</option>
              {Array.from(new Set(mappedRows.map((r) => r.categoryName).filter((x) => x !== '—'))).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={productFilter} onChange={(e) => setProductFilter(e.target.value)} className="h-9 rounded-lg border border-border bg-background px-3 text-xs">
              <option value="ALL">All Products</option>
              {products.map((p: any) => <option key={p.id} value={String(p.id)}>{p.Product_Name}</option>)}
            </select>
            <select value={editionFilter} onChange={(e) => setEditionFilter(e.target.value)} className="h-9 rounded-lg border border-border bg-background px-3 text-xs">
              <option value="ALL">All Editions</option>
              {Array.from(new Set(mappedRows.flatMap((r) => r.editionNames))).map((ed) => <option key={ed} value={ed}>{ed}</option>)}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="h-9 rounded-lg border border-border bg-background px-3 text-xs">
              <option value="ALL">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={handleExport} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted">
              <Download className="h-3.5 w-3.5" /> Export
            </button>
            <button type="button" onClick={startCreate} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-semibold text-white hover:bg-[#521bb0]">
              <Plus className="h-3.5 w-3.5" /> Create Module
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2.5 pr-3">Select</th>
                  <th className="py-2.5 pr-3">Module</th>
                  <th className="py-2.5 pr-3">Code</th>
                  <th className="py-2.5 pr-3">Product</th>
                  <th className="py-2.5 pr-3">Editions</th>
                  <th className="py-2.5 pr-3">Features</th>
                  <th className="py-2.5 pr-3">Order</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={9} className="py-8 text-center text-muted-foreground">Loading modules from database...</td></tr>
                ) : filteredRows.length === 0 ? (
                  <tr><td colSpan={9} className="py-8 text-center text-muted-foreground">No modules found in database.</td></tr>
                ) : (
                  filteredRows.map((r) => (
                    <tr key={r.id} className="border-b border-border/60 hover:bg-muted/30">
                      <td className="py-3 pr-3">
                        <input type="checkbox" checked={selectedRows.includes(r.id)} onChange={() => setSelectedRows((prev) => prev.includes(r.id) ? prev.filter((x) => x !== r.id) : [...prev, r.id])} className="h-3.5 w-3.5 accent-[#6222cc]" />
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-foreground">{r.name}</p>
                        <p className="text-[11px] text-muted-foreground">{r.description || '—'}</p>
                      </td>
                      <td className="py-3 pr-3 font-medium">{r.code}</td>
                      <td className="py-3 pr-3">
                        <p className="font-medium">{r.productName}</p>
                        <p className="text-[11px] text-muted-foreground">{r.categoryName}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex flex-wrap gap-1">
                          {r.editionNames.length > 0 ? r.editionNames.map((ed) => (
                            <span key={ed} className="rounded-md bg-purple-100 px-2 py-0.5 text-[11px] font-medium text-[#6222cc]">{ed}</span>
                          )) : <span className="text-muted-foreground">—</span>}
                        </div>
                      </td>
                      <td className="py-3 pr-3 font-semibold text-[#6222cc]">
                        <Link
                          href={`/products/features?moduleId=${r.id}&productId=${r.productId}`}
                          className="hover:underline"
                          title="Open in Feature Configuration"
                        >
                          {r.featuresCount}
                        </Link>
                      </td>
                      <td className="py-3 pr-3">{r.displayOrder}</td>
                      <td className="py-3 pr-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${r.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{r.status}</span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button type="button" onClick={() => startEdit(r, 1)} title="Edit module" className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-[#6222cc]"><Pencil className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => handleDuplicate(r)} title="Duplicate module" className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-[#6222cc]"><Copy className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => handleDelete(r)} title="Delete module" className="rounded p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
            <span>Showing 1–{filteredRows.length} of {mappedRows.length} modules</span>
            <span>Rows per page: 10</span>
          </div>
        </div>
      </div>
    </div>
  );
}
