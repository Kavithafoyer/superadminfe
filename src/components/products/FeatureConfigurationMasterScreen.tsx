'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Check,
  Copy,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { ToggleSwitch } from '@/components/branding-ui/sharedControls';
import { WritableSelect } from '@/components/ui/WritableSelect';
import {
  useDeleteProductFeatureMutation,
  useGetEditionProductCategoriesQuery,
  useGetEditionProductsQuery,
  useSaveProductFeatureMutation,
} from '@/service/api/productEditionApi';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import { useGetRolesListQuery } from '@/service/api/superAdminService';

const TOP_TABS = [
  { label: 'Product Details', href: '/products/master', active: false },
  { label: 'Editions', href: '/products/editions', active: false },
  { label: 'Modules', href: '/products/modules', active: false },
  { label: 'Features', href: '/products/features', active: true },
  { label: 'Plans & Pricing', href: '/products/plans-pricing', active: false },
];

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

const ROLE_PERMS = ['View', 'Create', 'Edit', 'Delete', 'Assign', 'Export'] as const;
type RolePermKey = (typeof ROLE_PERMS)[number];

interface BusinessRuleItem {
  id?: number;
  rule: string;
  condition: string;
  action: string;
  status: 'Active' | 'Inactive';
}

interface FieldFormItem {
  name: string;
  type: string;
  required: boolean;
  show: boolean;
}

interface RoleAccessRow {
  role: string;
  accessLevel: 'Full Access' | 'Limited';
  perms: Record<RolePermKey, boolean>;
}

interface FeatureFormState {
  id?: number;
  categoryId: string;
  productId: string;
  productName: string;
  editionFilterId: string;
  moduleId: string;
  moduleName: string;
  moduleCode: string;
  name: string;
  code: string;
  featureCategory: string;
  description: string;
  displayOrder: number;
  status: 'Enabled' | 'Disabled';
  customized: boolean;
  editionIds: number[];
  keyConfig: Record<string, boolean>;
  fieldsAndForms: FieldFormItem[];
  businessRules: BusinessRuleItem[];
  roleAccess: RoleAccessRow[];
  userAccess: string[];
  dataOwnership: string;
  featureDependencyEnabled: boolean;
  dependsOnFeature: string;
  conditionalVisibilityEnabled: boolean;
  showWhenRoleIs: string;
  dataScopingEnabled: boolean;
  dataScope: string;
  automationWorkflowEnabled: boolean;
  workflow: string;
  integrationChannel: string;
  integrationWhatsapp: boolean;
  integrationEmail: boolean;
  turnOffWhenMainOff: boolean;
}

function generateFeatureCode(moduleCode: string, existingFeatures: any[], moduleId: string): string {
  const prefix = (moduleCode || 'MOD').toUpperCase();
  const matching = existingFeatures.filter((f: any) => String(f?.Module_Id ?? f?.Module?.id ?? '') === String(moduleId));
  let maxNum = 0;
  for (const f of matching) {
    const code = String(f?.Feature_Code || f?.Feature_Id || '').toUpperCase();
    const m = code.match(/F(\d+)$/);
    if (m) {
      const n = Number(m[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  const next = Math.max(maxNum + 1, matching.length + 1);
  return `${prefix}-F${String(next).padStart(2, '0')}`;
}

export function FeatureConfigurationMasterScreen() {
  const { data: categories = [] } = useGetEditionProductCategoriesQuery();
  const { data: products = [] } = useGetEditionProductsQuery();
  const { data: userAdminRoles = [] } = useGetRolesListQuery();
  const [saveProductFeature] = useSaveProductFeatureMutation();
  const [deleteProductFeature] = useDeleteProductFeatureMutation();

  const [modules, setModules] = useState<any[]>([]);
  const [features, setFeatures] = useState<any[]>([]);
  const [editionsByProduct, setEditionsByProduct] = useState<Record<string, any[]>>({});
  const [roleNames, setRoleNames] = useState<string[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [sysMetaMap, setSysMetaMap] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const searchParams = useSearchParams();
  const urlModuleId = searchParams.get('moduleId') || '';
  const urlProductId = searchParams.get('productId') || '';
  const urlAction = searchParams.get('action') || '';
  const urlFeatureId = searchParams.get('featureId') || '';
  const [handledUrlAction, setHandledUrlAction] = useState(false);

  // List filters
  const [productFilter, setProductFilter] = useState(urlProductId || 'ALL');
  const [editionFilter, setEditionFilter] = useState('ALL');
  const [moduleFilter, setModuleFilter] = useState(urlModuleId || 'ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Enabled' | 'Disabled'>('ALL');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (urlProductId) setProductFilter(urlProductId);
    if (urlModuleId) setModuleFilter(urlModuleId);
  }, [urlProductId, urlModuleId]);

  // Wizard state
  const [mode, setMode] = useState<'list' | 'create' | 'edit'>('list');
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [step2Tab, setStep2Tab] = useState<'settings' | 'fields' | 'rules' | 'access' | 'dependencies'>('settings');
  const [step3AccessTab, setStep3AccessTab] = useState<'role' | 'user' | 'ownership'>('role');
  const [step2Search, setStep2Search] = useState('');
  const [isCodeManual, setIsCodeManual] = useState(false);

  // Inline Add controls
  const [showAddRule, setShowAddRule] = useState(false);
  const [newRule, setNewRule] = useState<{ rule: string; condition: string; action: string; status: 'Active' | 'Inactive' }>({
    rule: '',
    condition: 'Record is created',
    action: 'Send WhatsApp',
    status: 'Active',
  });
  const [editingRuleIdx, setEditingRuleIdx] = useState<number | null>(null);
  const [showAddRole, setShowAddRole] = useState(false);
  const [newRoleInput, setNewRoleInput] = useState('');
  const [newField, setNewField] = useState({ name: '', type: 'Text', required: true, show: true });
  const [showAddFieldRow, setShowAddFieldRow] = useState(false);
  const [editingFieldIdx, setEditingFieldIdx] = useState<number | null>(null);

  const defaultKeyConfig: Record<string, boolean> = {
    allowWebsiteCapture: true,
    enableAutoAssignment: true,
    enableAiLeadScoring: false,
    duplicateLeadCheck: true,
    enableFollowUpTasks: true,
    allowWhatsappEmail: true,
    showInMobileApp: true,
    auditLogging: true,
  };

  const [form, setForm] = useState<FeatureFormState>({
    categoryId: '',
    productId: '',
    productName: '',
    editionFilterId: 'ALL',
    moduleId: '',
    moduleName: '',
    moduleCode: '',
    name: '',
    code: '',
    featureCategory: 'General',
    description: '',
    displayOrder: 1,
    status: 'Enabled',
    customized: false,
    editionIds: [],
    keyConfig: defaultKeyConfig,
    fieldsAndForms: [],
    businessRules: [],
    roleAccess: [],
    userAccess: [],
    dataOwnership: 'Owner & Team Hierarchy',
    featureDependencyEnabled: false,
    dependsOnFeature: 'None',
    conditionalVisibilityEnabled: true,
    showWhenRoleIs: 'Any allowed role',
    dataScopingEnabled: true,
    dataScope: 'Own / Team / All Data',
    automationWorkflowEnabled: true,
    workflow: 'Standard Workflow',
    integrationChannel: 'WhatsApp / Email',
    integrationWhatsapp: true,
    integrationEmail: true,
    turnOffWhenMainOff: true,
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [modsRes, featsRes, rolesRes, usersRes, sysRes] = await Promise.allSettled([
        platformConfigApi.getModuleMasters(),
        platformConfigApi.getProductFeatures(),
        platformConfigApi.getRolesMaster(),
        platformConfigApi.getUsersList(),
        platformConfigApi.getSystemParameterSetting(),
      ]);

      const rawMods = modsRes.status === 'fulfilled'
        ? (Array.isArray(modsRes.value) ? modsRes.value : modsRes.value?.results || modsRes.value?.data || [])
        : [];
      setModules(rawMods);

      const rawFeats = featsRes.status === 'fulfilled'
        ? (Array.isArray(featsRes.value) ? featsRes.value : featsRes.value?.results || featsRes.value?.data || [])
        : [];
      const mergedFeats: any[] = [...rawFeats];
      const seenIds = new Set(rawFeats.map((f: any) => String(f.id)));
      for (const m of rawMods) {
        if (Array.isArray(m.features)) {
          for (const nf of m.features) {
            if (nf?.id && !seenIds.has(String(nf.id))) {
              seenIds.add(String(nf.id));
              mergedFeats.push({ ...nf, Module_Id: nf.Module_Id ?? m.id, Product_Id: nf.Product_Id ?? m.Product_Id?.id ?? m.Product_Id });
            }
          }
        }
      }
      setFeatures(mergedFeats);

      const rawRoles = rolesRes.status === 'fulfilled'
        ? (Array.isArray(rolesRes.value) ? rolesRes.value : rolesRes.value?.results || rolesRes.value?.data || [])
        : [];
      const mergedRoles = Array.from(
        new Set(
          [...rawRoles, ...(Array.isArray(userAdminRoles) ? userAdminRoles : [])]
            .filter((r: any) => r && r.Is_Active !== false)
            .map((r: any) => String(r.Role_Name || r.RoleName || r.role || r.name || '').trim())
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
      setSysMetaMap(sysCfg?.product_feature_meta || {});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    if (typeof window !== 'undefined') {
      const mParam = new URLSearchParams(window.location.search).get('module');
      if (mParam) setModuleFilter(mParam);
    }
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

  const mappedFeatures = useMemo(() => {
    return features.map((f: any) => {
      const pid = String(typeof f.Product_Id === 'object' && f.Product_Id !== null ? f.Product_Id.id : f.Product_Id ?? '');
      const mid = String(typeof f.Module_Id === 'object' && f.Module_Id !== null ? f.Module_Id.id : f.Module_Id ?? '');
      const mod = modules.find((m: any) => String(m.id) === mid);
      const prod = products.find((p: any) => String(p.id) === (pid || String(mod?.Product_Id?.id ?? mod?.Product_Id ?? '')));
      const resolvedPid = pid || String(prod?.id ?? '');
      const meta = sysMetaMap[String(f.id)] || f.Config_JSON || {};
      const edIds: number[] = Array.isArray(f.Edition_Ids) && f.Edition_Ids.length > 0
        ? f.Edition_Ids.map(Number)
        : Array.isArray(mod?.Product_Edition_id)
          ? mod.Product_Edition_id.map((e: any) => (typeof e === 'object' && e !== null ? Number(e.id) : Number(e)))
          : [];
      const edNames = edIds.map((eid) => {
        const found = (editionsByProduct[resolvedPid] || allEditionsList).find((e: any) => Number(e.id) === eid);
        return found?.Edition_Name || found?.Edition_Code || `Ed ${eid}`;
      });
      const status: 'Enabled' | 'Disabled' =
        f.Is_Active === false || f.Status === 'Inactive' || f.Status === 'Disabled' ? 'Disabled' : 'Enabled';
      return {
        raw: f,
        id: Number(f.id),
        name: f.Feature_Name || f.name || `Feature ${f.id}`,
        code: f.Feature_Code || f.Feature_Id || `F-${f.id}`,
        description: f.Description || '',
        category: meta.featureCategory || mod?.ProductCategory || 'General',
        customized: Boolean(meta.customized),
        productId: resolvedPid,
        productName: prod?.Product_Name || mod?.product_name || '—',
        moduleId: mid,
        moduleName: mod?.Module_name || mod?.Module_Name || f.Module_Name || '—',
        moduleCode: mod?.Module_Code || mod?.ModuleMasterId || '',
        editionIds: edIds,
        editionNames: edNames,
        status,
      };
    });
  }, [features, modules, products, editionsByProduct, allEditionsList, sysMetaMap]);

  const filteredFeatures = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mappedFeatures.filter((r) => {
      if (productFilter !== 'ALL' && r.productId !== productFilter) return false;
      if (editionFilter !== 'ALL' && !r.editionNames.includes(editionFilter)) return false;
      if (moduleFilter !== 'ALL' && r.moduleId !== moduleFilter) return false;
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (q && !r.name.toLowerCase().includes(q) && !r.code.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [mappedFeatures, productFilter, editionFilter, moduleFilter, statusFilter, search]);

  const stats = useMemo(() => {
    const total = mappedFeatures.length;
    const enabled = mappedFeatures.filter((f) => f.status === 'Enabled').length;
    const disabled = total - enabled;
    const customized = mappedFeatures.filter((f) => f.customized).length;
    return { total, enabled, disabled, customized };
  }, [mappedFeatures]);

  const formModulesForProduct = useMemo(() => {
    return modules.filter((m: any) => {
      const pid = String(typeof m.Product_Id === 'object' && m.Product_Id !== null ? m.Product_Id.id : m.Product_Id ?? '');
      return !form.productId || pid === form.productId;
    });
  }, [modules, form.productId]);

  const selectedModuleObj = useMemo(
    () => modules.find((m: any) => String(m.id) === String(form.moduleId)),
    [modules, form.moduleId]
  );

  const selectedProductEditions = useMemo(
    () => (form.productId ? editionsByProduct[String(form.productId)] || [] : []),
    [form.productId, editionsByProduct]
  );

  const buildDefaultRoles = (): RoleAccessRow[] =>
    roleNames.map((role, i) => ({
      role,
      accessLevel: i === 0 ? 'Full Access' : 'Limited',
      perms: { View: true, Create: i === 0, Edit: i === 0, Delete: i === 0, Assign: i === 0, Export: i === 0 },
    }));

  const startCreate = () => {
    const selectedProd: any =
      (productFilter !== 'ALL' ? products.find((p: any) => String(p.id) === String(productFilter)) : null) || products[0];
    const pid = selectedProd ? String(selectedProd.id) : '';
    const selectedMod: any =
      (moduleFilter !== 'ALL' ? modules.find((m: any) => String(m.id) === String(moduleFilter)) : null) ||
      modules.find((m: any) => String(m.Product_Id?.id ?? m.Product_Id ?? '') === pid) ||
      modules[0];
    const mid = selectedMod ? String(selectedMod.id) : '';
    const mCode = selectedMod?.Module_Code || selectedMod?.ModuleMasterId || 'MOD';
    const eds = pid ? (editionsByProduct[pid] || []).map((e: any) => Number(e.id)) : [];
    setIsCodeManual(false);
    setForm({
      categoryId: selectedProd?.Category_id ? String(selectedProd.Category_id) : '',
      productId: pid,
      productName: selectedProd?.Product_Name || '',
      editionFilterId: 'ALL',
      moduleId: mid,
      moduleName: selectedMod?.Module_name || selectedMod?.Module_Name || '',
      moduleCode: mCode,
      name: '',
      code: mid ? generateFeatureCode(mCode, features, mid) : '',
      featureCategory: selectedMod?.ProductCategory || 'General',
      description: '',
      displayOrder: mappedFeatures.length + 1,
      status: 'Enabled',
      customized: false,
      editionIds: eds,
      keyConfig: { ...defaultKeyConfig },
      fieldsAndForms: [],
      businessRules: [],
      roleAccess: buildDefaultRoles(),
      userAccess: [],
      dataOwnership: 'Owner & Team Hierarchy',
      featureDependencyEnabled: false,
      dependsOnFeature: 'None',
      conditionalVisibilityEnabled: true,
      showWhenRoleIs: 'Any allowed role',
      dataScopingEnabled: true,
      dataScope: 'Own / Team / All Data',
      automationWorkflowEnabled: true,
      workflow: 'Standard Workflow',
      integrationChannel: 'WhatsApp / Email',
      integrationWhatsapp: true,
      integrationEmail: true,
      turnOffWhenMainOff: true,
    });
    setStep(1);
    setStep2Tab('settings');
    setMode('create');
  };

  const startEdit = async (row: (typeof mappedFeatures)[number]) => {
    const meta = sysMetaMap[String(row.id)] || row.raw?.Config_JSON || {};
    let fcRes: any = null;
    try {
      fcRes = await platformConfigApi.getFeatureConfiguration({
        Module_Name: row.moduleName,
        Feature_Name: row.name,
      });
    } catch {
      // ignore
    }
    const rulesFromDb: BusinessRuleItem[] = Array.isArray(fcRes?.Business_Rules)
      ? fcRes.Business_Rules.map((br: any) => ({
          id: br.id,
          rule: br.Rule_Name || '',
          condition: br.Condition_Logic || '',
          action: br.Action || '',
          status: br.Status === 'Inactive' ? 'Inactive' : 'Active',
        }))
      : Array.isArray(meta.businessRules)
        ? meta.businessRules
        : [];
    const rolesFromDb: RoleAccessRow[] = Array.isArray(meta.roleAccess) ? meta.roleAccess : buildDefaultRoles();

    setIsCodeManual(true);
    setForm({
      id: row.id,
      categoryId: '',
      productId: row.productId,
      productName: row.productName,
      editionFilterId: 'ALL',
      moduleId: row.moduleId,
      moduleName: row.moduleName,
      moduleCode: row.moduleCode,
      name: row.name,
      code: row.code,
      featureCategory: meta.featureCategory || row.category || 'General',
      description: row.description,
      displayOrder: Number(row.raw?.Display_Order ?? meta.displayOrder ?? 1),
      status: row.status,
      customized: Boolean(meta.customized),
      editionIds: row.editionIds,
      keyConfig: { ...defaultKeyConfig, ...(meta.keyConfig || row.raw?.Key_Configuration || {}) },
      fieldsAndForms: Array.isArray(meta.fieldsAndForms) ? meta.fieldsAndForms : [],
      businessRules: rulesFromDb,
      roleAccess: rolesFromDb,
      userAccess: Array.isArray(meta.userAccess) ? meta.userAccess : [],
      dataOwnership: meta.dataOwnership || 'Owner & Team Hierarchy',
      featureDependencyEnabled: Boolean(fcRes?.Feature_Dependency_Enabled ?? meta.featureDependencyEnabled),
      dependsOnFeature: fcRes?.Feature_Dependency_Value || meta.dependsOnFeature || 'None',
      conditionalVisibilityEnabled: Boolean(fcRes?.Conditional_Visibility_Enabled ?? meta.conditionalVisibilityEnabled ?? true),
      showWhenRoleIs: fcRes?.Conditional_Visibility_Value || meta.showWhenRoleIs || 'Any allowed role',
      dataScopingEnabled: Boolean(fcRes?.Data_Scoping_Enabled ?? meta.dataScopingEnabled ?? true),
      dataScope: fcRes?.Data_Scoping_Value || meta.dataScope || 'Own / Team / All Data',
      automationWorkflowEnabled: Boolean(fcRes?.Automation_Workflow_Enabled ?? meta.automationWorkflowEnabled ?? true),
      workflow: fcRes?.Automation_Workflow_Value || meta.workflow || 'Standard Workflow',
      integrationChannel: meta.integrationChannel || 'WhatsApp / Email',
      integrationWhatsapp: meta.integrationWhatsapp ?? true,
      integrationEmail: meta.integrationEmail ?? true,
      turnOffWhenMainOff: meta.turnOffWhenMainOff ?? true,
    });
    setStep(1);
    setStep2Tab('settings');
    setMode('edit');
  };

  useEffect(() => {
    if (loading || handledUrlAction || !urlAction) return;
    if (urlAction === 'create' && modules.length > 0) {
      setHandledUrlAction(true);
      startCreate();
    } else if (urlAction === 'edit' && urlFeatureId && mappedFeatures.length > 0) {
      const target = mappedFeatures.find((f) => String(f.id) === String(urlFeatureId));
      if (target) {
        setHandledUrlAction(true);
        startEdit(target);
      }
    }
  }, [loading, handledUrlAction, urlAction, urlFeatureId, modules.length, mappedFeatures]);

  const handleDuplicate = async (row: (typeof mappedFeatures)[number]) => {
    try {
      const nextCode = generateFeatureCode(row.moduleCode, features, row.moduleId);
      await saveProductFeature({
        Product_Id: Number(row.productId) || 1,
        Module_Id: Number(row.moduleId) || undefined,
        Feature_Name: `${row.name} (Copy)`,
        Feature_Code: nextCode,
        Description: row.description || row.name,
        Edition_Ids: row.editionIds,
        Is_Active: row.status === 'Enabled',
      }).unwrap();
      toast.success(`Duplicated "${row.name}"`);
      await loadAll();
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || 'Failed to duplicate feature');
    }
  };

  const handleSave = async (asDraft = false, addAnother = false) => {
    if (!form.productId || !form.moduleId || !form.name.trim() || !form.code.trim()) {
      toast.error('Product, Module, Feature Name, and Feature Code are required');
      return;
    }
    setSaving(true);
    try {
      const metaPayload = {
        displayOrder: form.displayOrder,
        featureCategory: form.featureCategory,
        customized: true,
        keyConfig: form.keyConfig,
        fieldsAndForms: form.fieldsAndForms,
        businessRules: form.businessRules,
        roleAccess: form.roleAccess,
        userAccess: form.userAccess,
        dataOwnership: form.dataOwnership,
        featureDependencyEnabled: form.featureDependencyEnabled,
        dependsOnFeature: form.dependsOnFeature,
        conditionalVisibilityEnabled: form.conditionalVisibilityEnabled,
        showWhenRoleIs: form.showWhenRoleIs,
        dataScopingEnabled: form.dataScopingEnabled,
        dataScope: form.dataScope,
        automationWorkflowEnabled: form.automationWorkflowEnabled,
        workflow: form.workflow,
        integrationChannel: form.integrationChannel,
        integrationWhatsapp: form.integrationWhatsapp,
        integrationEmail: form.integrationEmail,
        turnOffWhenMainOff: form.turnOffWhenMainOff,
      };
      const savedFeat: any = await saveProductFeature({
        ...(form.id ? { id: form.id } : {}),
        Product_Id: Number(form.productId),
        Module_Id: Number(form.moduleId),
        Feature_Name: form.name.trim(),
        Feature_Code: form.code.trim(),
        Description: form.description.trim() || form.name.trim(),
        Display_Order: form.displayOrder,
        Edition_Ids: form.editionIds,
        Is_Active: !asDraft && form.status === 'Enabled',
        Is_Draft: asDraft,
        Status: asDraft ? 'Draft' : form.status === 'Enabled' ? 'Active' : 'Inactive',
        Key_Configuration: form.keyConfig,
        Config_JSON: metaPayload,
      }).unwrap();

      const savedId = Number(savedFeat?.id ?? savedFeat?.data?.id ?? form.id);

      await platformConfigApi.saveFeatureConfiguration({
        Tenant_Id: null,
        Module_Name: form.moduleName,
        Feature_Name: form.name.trim(),
        Is_Enabled: !asDraft && form.status === 'Enabled',
        Is_Draft: asDraft,
        Feature_Dependency_Enabled: form.featureDependencyEnabled,
        Feature_Dependency_Value: form.dependsOnFeature === 'None' ? null : form.dependsOnFeature,
        Conditional_Visibility_Enabled: form.conditionalVisibilityEnabled,
        Conditional_Visibility_Value: form.showWhenRoleIs,
        Data_Scoping_Enabled: form.dataScopingEnabled,
        Data_Scoping_Value: form.dataScope,
        Automation_Workflow_Enabled: form.automationWorkflowEnabled,
        Automation_Workflow_Value: form.workflow,
        Role_Access: form.roleAccess.map((r) => r.role),
        User_Access: form.userAccess,
        Field_Level_Access_Config: { fields: form.fieldsAndForms },
        Data_Access_Ownership: { ownership: form.dataOwnership },
        Business_Rules: form.businessRules.map((br) => ({
          Rule_Name: br.rule,
          Condition_Logic: br.condition,
          Action: br.action,
          Status: br.status,
        })),
      }).catch(() => null);

      if (savedId) {
        const sysRes = await platformConfigApi.getSystemParameterSetting().catch(() => null);
        const existingCfg = sysRes?.Config_JSON || sysRes?.data?.Config_JSON || {};
        await platformConfigApi.saveSystemParameterSetting({
          Tenant_Id: null,
          Config_JSON: {
            ...existingCfg,
            product_feature_meta: {
              ...(existingCfg.product_feature_meta || {}),
              [String(savedId)]: metaPayload,
            },
          },
        }).catch(() => null);
      }

      toast.success(asDraft ? `Saved "${form.name}" as draft` : `Saved feature "${form.name}" in database`);
      if (addAnother) {
        startCreate();
      } else {
        setMode('list');
        if (urlAction && typeof window !== 'undefined') {
          const nextParams = new URLSearchParams(window.location.search);
          nextParams.delete('action');
          nextParams.delete('featureId');
          const qs = nextParams.toString();
          window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
        }
      }
      loadAll().catch(() => null);
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || 'Failed to save feature');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: (typeof mappedFeatures)[number]) => {
    try {
      await deleteProductFeature({
        id: row.id,
        Product_Id: Number(row.productId) || 1,
        ...(row.moduleId ? { Module_Id: Number(row.moduleId) } : {}),
      }).unwrap();
      toast.success(`Deleted feature "${row.name}"`);
      await loadAll();
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || 'Failed to delete feature');
    }
  };

  const handleExport = () => {
    const header = 'Feature,Code,Module,Category,Editions,Customized,Status';
    const csvRows = filteredFeatures.map(
      (r) => `"${r.name}","${r.code}","${r.moduleName}","${r.category}","${r.editionNames.join(', ')}",${r.customized ? 'Yes' : 'No'},"${r.status}"`
    );
    const blob = new Blob([[header, ...csvRows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'feature-configuration.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (mode !== 'list') {
    const edNamesText = selectedProductEditions
      .filter((e: any) => form.editionIds.includes(Number(e.id)))
      .map((e: any) => e.Edition_Name || e.Edition_Code)
      .join(', ') || 'None';

    return (
      <div className="min-h-screen bg-background px-4 py-5 text-foreground md:px-6">
        <div className="mx-auto max-w-[1360px] space-y-4">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
              <span>Product Management</span>
              <span className="text-muted-foreground">&gt;</span>
              <button type="button" onClick={() => setMode('list')} className="hover:text-[#6222cc]">Feature Configuration</button>
              <span className="text-muted-foreground">&gt;</span>
              <span className="text-[#6222cc]">{mode === 'edit' ? 'Edit Feature' : 'Add Feature'}</span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              This feature is saved inside the module. Access and review are done once, in the module.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-3.5 shadow-sm">
            <h1 className="text-base font-bold">{mode === 'edit' ? `Edit Feature: ${form.name}` : 'Add Feature'}</h1>
            <div className="flex flex-wrap items-center gap-3">
              {[
                { num: 1, label: 'Feature Settings' },
                { num: 2, label: 'Fields & Forms' },
                { num: 3, label: 'Business Rules' },
                { num: 4, label: 'Dependencies' },
              ].map((s, idx) => (
                <React.Fragment key={s.num}>
                  <button type="button" onClick={() => setStep(s.num as 1 | 2 | 3 | 4)} className="flex items-center gap-2 text-xs font-medium">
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

          <div className="flex flex-wrap items-center gap-6 rounded-xl border border-border bg-card px-5 py-2.5 text-xs shadow-sm">
            <span>Product: <strong>{form.productName || '—'}</strong></span>
            {step === 1 && <span>Editions: <strong>{edNamesText}</strong></span>}
            <span>Module: <strong>{form.moduleName || '—'}</strong></span>
            {step > 1 && <span>Feature: <strong>{form.name || 'New Feature'}</strong></span>}
          </div>

          {/* STEP 1: Feature Settings (Page 6) */}
          {step === 1 && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-sm lg:col-span-7">
                <h2 className="text-sm font-bold">Feature Details</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">Product <span className="text-rose-500">*</span></label>
                    <select
                      value={form.productId}
                      onChange={(e) => {
                        const pid = e.target.value;
                        const prod = products.find((p: any) => String(p.id) === pid);
                        const firstMod = modules.find((m: any) => String(m.Product_Id?.id ?? m.Product_Id ?? '') === pid);
                        const mid = firstMod ? String(firstMod.id) : '';
                        const mCode = firstMod?.Module_Code || firstMod?.ModuleMasterId || 'MOD';
                        setForm((prev) => ({
                          ...prev,
                          productId: pid,
                          productName: prod?.Product_Name || '',
                          moduleId: mid,
                          moduleName: firstMod?.Module_name || firstMod?.Module_Name || '',
                          moduleCode: mCode,
                          editionIds: (editionsByProduct[pid] || []).map((ed: any) => Number(ed.id)),
                          code: !isCodeManual && mid ? generateFeatureCode(mCode, features, mid) : prev.code,
                        }));
                      }}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                    >
                      <option value="">-- Select Product --</option>
                      {products.map((p: any) => (
                        <option key={p.id} value={String(p.id)}>{p.Product_Name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Module <span className="text-rose-500">*</span></label>
                    <select
                      value={form.moduleId}
                      onChange={(e) => {
                        const mid = e.target.value;
                        const mod = modules.find((m: any) => String(m.id) === mid);
                        const mCode = mod?.Module_Code || mod?.ModuleMasterId || 'MOD';
                        setForm((prev) => ({
                          ...prev,
                          moduleId: mid,
                          moduleName: mod?.Module_name || mod?.Module_Name || '',
                          moduleCode: mCode,
                          code: !isCodeManual ? generateFeatureCode(mCode, features, mid) : prev.code,
                        }));
                      }}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                    >
                      <option value="">-- Select Module --</option>
                      {formModulesForProduct.map((m: any) => <option key={m.id} value={String(m.id)}>{m.Module_name || m.Module_Name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Feature Name <span className="text-rose-500">*</span></label>
                    <input
                      type="text"
                      placeholder="e.g. Campus Visit"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Feature Code (auto-generated) <span className="text-rose-500">*</span></label>
                    <input
                      type="text"
                      value={form.code}
                      onChange={(e) => { setIsCodeManual(true); setForm({ ...form, code: e.target.value.toUpperCase() }); }}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Category <span className="text-rose-500">*</span></label>
                    <input
                      type="text"
                      placeholder="e.g. Admissions"
                      value={form.featureCategory}
                      onChange={(e) => setForm({ ...form, featureCategory: e.target.value })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Status</label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value as 'Enabled' | 'Disabled' })}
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
                      value={form.displayOrder}
                      onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) || 1 })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Description</label>
                  <textarea
                    rows={3}
                    placeholder="Describe what this feature does..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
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
                      const checked = form.editionIds.includes(eid);
                      return (
                        <label key={eid} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => setForm((prev) => ({
                              ...prev,
                              editionIds: checked ? prev.editionIds.filter((x) => x !== eid) : [...prev.editionIds, eid],
                            }))}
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
                        checked={Boolean(form.keyConfig[k])}
                        onCheckedChange={(v) => setForm((prev) => ({ ...prev, keyConfig: { ...prev.keyConfig, [k]: v } }))}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Fields & Forms (Page 7) */}
          {step === 2 && (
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
                      setNewField({ name: '', type: 'Text', required: true, show: true });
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
                      value={newField.name}
                      onChange={(e) => setNewField({ ...newField, name: e.target.value })}
                      className="h-8 rounded border border-border bg-background px-2.5 text-xs sm:col-span-5"
                    />
                    <WritableSelect
                      value={newField.type}
                      onChange={(val) => setNewField({ ...newField, type: val })}
                      options={['Text', 'Date', 'Time', 'Number', 'Email', 'Dropdown', 'Textarea']}
                      className="sm:col-span-3"
                      inputClassName="h-8"
                      placeholder="Type..."
                    />
                    <div className="flex items-center justify-end gap-1.5 sm:col-span-4">
                      <button
                        type="button"
                        onClick={() => {
                          if (!newField.name.trim()) { toast.error('Field Name is required'); return; }
                          if (editingFieldIdx !== null) {
                            setForm((prev) => ({
                              ...prev,
                              fieldsAndForms: prev.fieldsAndForms.map((f, i) => (i === editingFieldIdx ? { ...newField, name: newField.name.trim() } : f)),
                            }));
                          } else {
                            setForm((prev) => ({
                              ...prev,
                              fieldsAndForms: [...prev.fieldsAndForms, { ...newField, name: newField.name.trim() }],
                            }));
                          }
                          setNewField({ name: '', type: 'Text', required: true, show: true });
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
                    {form.fieldsAndForms.length === 0 ? (
                      <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">No fields added yet. Click &ldquo;+ Add Field&rdquo; to define form fields.</td></tr>
                    ) : form.fieldsAndForms.map((fld, idx) => (
                      <tr key={idx} className="border-b border-border/60">
                        <td className="py-2.5 pr-2">{idx + 1}</td>
                        <td className="py-2.5 pr-2 font-medium">{fld.name}</td>
                        <td className="py-2.5 pr-2 text-muted-foreground">{fld.type}</td>
                        <td className="py-2.5 pr-2 text-center">
                          <div className="inline-flex">
                            <ToggleSwitch
                              checked={fld.required}
                              onCheckedChange={(v) => setForm((prev) => ({ ...prev, fieldsAndForms: prev.fieldsAndForms.map((x, i) => i === idx ? { ...x, required: v } : x) }))}
                            />
                          </div>
                        </td>
                        <td className="py-2.5 pr-2 text-center">
                          <div className="inline-flex">
                            <ToggleSwitch
                              checked={fld.show !== false}
                              onCheckedChange={(v) => setForm((prev) => ({ ...prev, fieldsAndForms: prev.fieldsAndForms.map((x, i) => i === idx ? { ...x, show: v } : x) }))}
                            />
                          </div>
                        </td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={() => { setEditingFieldIdx(idx); setNewField({ ...fld, show: fld.show !== false }); setShowAddFieldRow(true); }}
                              className="rounded p-1 hover:bg-muted"
                              title="Edit Field"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setForm((prev) => ({ ...prev, fieldsAndForms: prev.fieldsAndForms.filter((_, i) => i !== idx) }))}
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
                  {form.fieldsAndForms.filter((f) => f.show !== false).length === 0 ? (
                    <p className="rounded-lg border border-dashed border-border py-8 text-center text-xs text-muted-foreground">Add visible fields on the left to preview the form.</p>
                  ) : form.fieldsAndForms.filter((f) => f.show !== false).map((fld, idx) => (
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

          {/* STEP 3: Business Rules (Page 8) */}
          {step === 3 && (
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
                    {form.businessRules.length === 0 ? (
                      <tr><td colSpan={6} className="py-6 text-center text-muted-foreground">No business rules added yet. Use the form below to add a rule.</td></tr>
                    ) : form.businessRules.map((br, idx) => (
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
                              onClick={() => { setEditingRuleIdx(idx); setNewRule({ ...br }); }}
                              className="rounded p-1 hover:bg-muted"
                              title="Edit Rule"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setForm((prev) => ({ ...prev, businessRules: prev.businessRules.filter((_, i) => i !== idx) }))}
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
                      value={newRule.rule}
                      onChange={(e) => setNewRule({ ...newRule, rule: e.target.value })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">When <span className="text-rose-500">*</span></label>
                    <WritableSelect
                      value={newRule.condition}
                      onChange={(val) => setNewRule({ ...newRule, condition: val })}
                      options={['Record is created', '1 day before the visit', 'Required field is empty', 'Duplicate record detected', 'Status is changed']}
                      placeholder="Select or type condition..."
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Action <span className="text-rose-500">*</span></label>
                    <WritableSelect
                      value={newRule.action}
                      onChange={(val) => setNewRule({ ...newRule, action: val })}
                      options={['Send WhatsApp', 'Send Email', 'Prevent save', 'Show alert', 'Auto assign']}
                      placeholder="Select or type action..."
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Status</label>
                    <WritableSelect
                      value={newRule.status}
                      onChange={(val) => setNewRule({ ...newRule, status: (val as 'Active' | 'Inactive') || 'Active' })}
                      options={['Active', 'Inactive']}
                      allowCustom={false}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!newRule.rule.trim()) { toast.error('Rule Name is required'); return; }
                      if (editingRuleIdx !== null) {
                        setForm((prev) => ({
                          ...prev,
                          businessRules: prev.businessRules.map((r, i) => (i === editingRuleIdx ? { ...newRule, rule: newRule.rule.trim() } : r)),
                        }));
                        setEditingRuleIdx(null);
                      } else {
                        setForm((prev) => ({
                          ...prev,
                          businessRules: [...prev.businessRules, { ...newRule, rule: newRule.rule.trim() }],
                        }));
                      }
                      setNewRule({ rule: '', condition: 'Record is created', action: 'Send WhatsApp', status: 'Active' });
                    }}
                    className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#6222cc] px-4 text-xs font-semibold text-white hover:bg-[#521bb0]"
                  >
                    <Plus className="h-3.5 w-3.5" /> {editingRuleIdx !== null ? 'Update Rule' : 'Add Rule'}
                  </button>
                  {editingRuleIdx !== null && (
                    <button
                      type="button"
                      onClick={() => { setEditingRuleIdx(null); setNewRule({ rule: '', condition: 'Record is created', action: 'Send WhatsApp', status: 'Active' }); }}
                      className="h-9 rounded-lg border border-border px-3 text-xs"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Dependencies (Page 9) */}
          {step === 4 && (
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
                      <ToggleSwitch checked={form.featureDependencyEnabled} onCheckedChange={(v) => setForm({ ...form, featureDependencyEnabled: v })} />
                      <WritableSelect
                        value={form.dependsOnFeature}
                        onChange={(val) => setForm({ ...form, dependsOnFeature: val })}
                        options={['None', ...mappedFeatures.filter((f) => f.id !== form.id).map((f) => f.name)]}
                        className="flex-1"
                        placeholder="Select or type feature..."
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="w-40 font-medium">Conditional Visibility</span>
                      <ToggleSwitch checked={form.conditionalVisibilityEnabled} onCheckedChange={(v) => setForm({ ...form, conditionalVisibilityEnabled: v })} />
                      <WritableSelect
                        value={form.showWhenRoleIs}
                        onChange={(val) => setForm({ ...form, showWhenRoleIs: val })}
                        options={['Any allowed role', ...roleNames]}
                        className="flex-1"
                        placeholder="Select or type role..."
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="w-40 font-medium">Data Scoping</span>
                      <ToggleSwitch checked={form.dataScopingEnabled} onCheckedChange={(v) => setForm({ ...form, dataScopingEnabled: v })} />
                      <WritableSelect
                        value={form.dataScope}
                        onChange={(val) => setForm({ ...form, dataScope: val })}
                        options={['Own / Team / All Data', 'Own Records Only', 'Team Records']}
                        className="flex-1"
                        placeholder="Select or type scope..."
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="w-40 font-medium">Automation (Workflow)</span>
                      <ToggleSwitch checked={form.automationWorkflowEnabled} onCheckedChange={(v) => setForm({ ...form, automationWorkflowEnabled: v })} />
                      <WritableSelect
                        value={form.workflow}
                        onChange={(val) => setForm({ ...form, workflow: val })}
                        options={['Standard Workflow', 'Admission Workflow', 'Direct Completion']}
                        className="flex-1"
                        placeholder="Select or type workflow..."
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4 rounded-xl border border-border bg-card p-5 text-xs shadow-sm lg:col-span-5">
                  <h2 className="text-sm font-bold">Integration</h2>
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between">
                      <span>WhatsApp</span>
                      <ToggleSwitch checked={form.integrationWhatsapp} onCheckedChange={(v) => setForm({ ...form, integrationWhatsapp: v })} />
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Email</span>
                      <ToggleSwitch checked={form.integrationEmail} onCheckedChange={(v) => setForm({ ...form, integrationEmail: v })} />
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Turn off when the main feature is off</span>
                      <ToggleSwitch checked={form.turnOffWhenMainOff} onCheckedChange={(v) => setForm({ ...form, turnOffWhenMainOff: v })} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-purple-200 bg-purple-50/70 px-4 py-3 text-xs text-[#6222cc]">
                After you save, the feature appears in the module. Set its roles in Module Master &rarr; Step 3: Workflow &amp; Access.
              </div>
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl border border-border bg-card px-5 py-3 shadow-sm">
            <button
              type="button"
              onClick={() => (step === 1 ? setMode('list') : setStep((s) => (s - 1) as 1 | 2 | 3 | 4))}
              className="h-9 rounded-lg border border-border px-4 text-xs font-medium hover:bg-muted"
            >
              {step === 1
                ? 'Cancel'
                : step === 2
                  ? 'Back: Feature Settings'
                  : step === 3
                    ? 'Back: Fields & Forms'
                    : 'Back: Business Rules'}
            </button>
            <div className="flex items-center gap-2">
              {step < 4 ? (
                <>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSave(true, false)}
                    className="h-9 rounded-lg border border-border px-4 text-xs font-medium hover:bg-muted"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
                    className="h-9 rounded-lg bg-[#6222cc] px-4 text-xs font-semibold text-white hover:bg-[#521bb0]"
                  >
                    {step === 1
                      ? 'Next: Fields & Forms'
                      : step === 2
                        ? 'Next: Business Rules'
                        : 'Next: Dependencies'}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSave(false, true)}
                    className="h-9 rounded-lg border border-border px-4 text-xs font-medium hover:bg-muted"
                  >
                    Save and Add Another
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSave(false, false)}
                    className="h-9 rounded-lg bg-[#6222cc] px-5 text-xs font-semibold text-white hover:bg-[#521bb0]"
                  >
                    {saving ? 'Saving...' : 'Save Feature'}
                  </button>
                </>
              )}
            </div>
          </div>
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
              <span className="text-[#6222cc]">Feature Configuration</span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">Manage the features inside each module.</p>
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
            <h1 className="text-xl font-bold">Feature List</h1>
            <p className="text-xs text-muted-foreground">Create features and set their rules, access and dependencies.</p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-card px-4 py-2.5 shadow-sm"><p className="text-[11px] text-muted-foreground">Total Features</p><p className="text-lg font-bold">{stats.total}</p></div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5"><p className="text-[11px] text-emerald-700">Enabled</p><p className="text-lg font-bold text-emerald-700">{stats.enabled}</p></div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2.5"><p className="text-[11px] text-rose-700">Disabled</p><p className="text-lg font-bold text-rose-700">{stats.disabled}</p></div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5"><p className="text-[11px] text-amber-700">Customized</p><p className="text-lg font-bold text-amber-700">{stats.customized}</p></div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <div className="mb-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input type="text" placeholder="Feature name or code" value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 w-full rounded-lg border border-border bg-background pl-8 pr-3 text-xs" />
            </div>
            <select value={productFilter} onChange={(e) => setProductFilter(e.target.value)} className="h-9 rounded-lg border border-border bg-background px-3 text-xs">
              <option value="ALL">All Products</option>
              {products.map((p: any) => <option key={p.id} value={String(p.id)}>{p.Product_Name}</option>)}
            </select>
            <select value={editionFilter} onChange={(e) => setEditionFilter(e.target.value)} className="h-9 rounded-lg border border-border bg-background px-3 text-xs">
              <option value="ALL">All Editions</option>
              {Array.from(new Set(mappedFeatures.flatMap((r) => r.editionNames))).map((ed) => <option key={ed} value={ed}>{ed}</option>)}
            </select>
            <select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} className="h-9 rounded-lg border border-border bg-background px-3 text-xs">
              <option value="ALL">All Modules</option>
              {modules.map((m: any) => <option key={m.id} value={String(m.id)}>{m.Module_name || m.Module_Name}</option>)}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="h-9 rounded-lg border border-border bg-background px-3 text-xs">
              <option value="ALL">All Features</option>
              <option value="Enabled">Enabled</option>
              <option value="Disabled">Disabled</option>
            </select>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={handleExport} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted">
              <Download className="h-3.5 w-3.5" /> Export
            </button>
            <button type="button" onClick={startCreate} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-semibold text-white hover:bg-[#521bb0]">
              <Plus className="h-3.5 w-3.5" /> Create Feature
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2.5 pr-3">#</th>
                  <th className="py-2.5 pr-3">Feature</th>
                  <th className="py-2.5 pr-3">Module</th>
                  <th className="py-2.5 pr-3">Category</th>
                  <th className="py-2.5 pr-3">Editions</th>
                  <th className="py-2.5 pr-3">Customized</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} className="py-8 text-center text-muted-foreground">Loading features from database...</td></tr>
                ) : filteredFeatures.length === 0 ? (
                  <tr><td colSpan={8} className="py-8 text-center text-muted-foreground">No features found in database. Click &ldquo;+ Create Feature&rdquo; to add one.</td></tr>
                ) : (
                  filteredFeatures.map((r, idx) => (
                    <tr key={r.id} className="border-b border-border/60 hover:bg-muted/30">
                      <td className="py-3 pr-3">{idx + 1}</td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-foreground">{r.name}</p>
                        <p className="text-[11px] text-muted-foreground">{r.code}</p>
                      </td>
                      <td className="py-3 pr-3">{r.moduleName}</td>
                      <td className="py-3 pr-3">{r.category}</td>
                      <td className="py-3 pr-3">
                        <div className="flex flex-wrap gap-1">
                          {r.editionNames.length > 0 ? r.editionNames.map((ed) => (
                            <span key={ed} className="rounded-md bg-purple-100 px-2 py-0.5 text-[11px] font-medium text-[#6222cc]">{ed}</span>
                          )) : <span className="text-muted-foreground">—</span>}
                        </div>
                      </td>
                      <td className="py-3 pr-3">{r.customized ? 'Yes' : 'No'}</td>
                      <td className="py-3 pr-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${r.status === 'Enabled' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button type="button" onClick={() => startEdit(r)} title="Edit feature" className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-[#6222cc]"><Pencil className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => handleDuplicate(r)} title="Duplicate feature" className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-[#6222cc]"><Copy className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => handleDelete(r)} title="Delete feature" className="rounded p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-3 text-xs text-muted-foreground">Showing 1–{filteredFeatures.length} of {mappedFeatures.length} features</div>
        </div>
      </div>
    </div>
  );
}
