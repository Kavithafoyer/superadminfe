export type ActionPermKey = 'view' | 'create' | 'edit' | 'delete' | 'manage';

export interface FeaturePermRow {
  id: string;
  label: string;
  perms: Record<ActionPermKey, boolean>;
}

export interface ModulePermGroup {
  id: string;
  label: string;
  expanded: boolean;
  features: FeaturePermRow[];
}

export interface SystemRoleItem {
  id: string;
  name: string;
  description: string;
  usersCount: number;
  status: 'Active' | 'Inactive';
  modules: ModulePermGroup[];
}

export interface PermissionSetItem {
  id: string;
  name: string;
  description: string;
  modulesBadge: string;
  status: 'Active' | 'Inactive';
}

export interface AccessControlConfig {
  roles: SystemRoleItem[];
  permissionSets: PermissionSetItem[];
  dataAccess: {
    scope: string;
    recordRestriction: string;
    dataMasking: boolean;
  };
}

export const TENANT_SCOPE_OPTIONS = [
  { id: 'foyer-tech', label: 'Tenant Foyer Technology Pvt. Ltd.' },
  { id: 'global', label: 'All Tenants (Global Default)' },
  { id: 'pegatto-it', label: 'Pegatto IT Solutions' },
  { id: 'acme-corp', label: 'Acme Enterprise Corp.' },
];

function makeFeature(
  id: string,
  label: string,
  view = false,
  create = false,
  edit = false,
  del = false,
  manage = false
): FeaturePermRow {
  return {
    id,
    label,
    perms: { view, create, edit, delete: del, manage },
  };
}

function buildTenantAdminModules(): ModulePermGroup[] {
  return [
    {
      id: 'tenant-mgmt',
      label: 'Tenant Management',
      expanded: true,
      features: [
        makeFeature('tenant-list', 'Tenant List', true, true, true, false, false),
        makeFeature('create-tenant', 'Create Tenant', true, true, false, false, false),
        makeFeature('tenant-settings', 'Tenant Settings', true, false, true, false, false),
      ],
    },
    {
      id: 'user-access-mgmt',
      label: 'User & Access Management',
      expanded: true,
      features: [
        makeFeature('users', 'Users', true, true, true, false, true),
        makeFeature('roles-perms', 'Roles & Permissions', true, true, true, true, true),
        makeFeature('access-profiles', 'Access Profiles', true, true, true, false, true),
      ],
    },
    {
      id: 'products-addons',
      label: 'Products & Add-ons',
      expanded: false,
      features: [
        makeFeature('product-catalog', 'Product Catalog', true, false, false, false, false),
        makeFeature('addon-catalog', 'Add-on Catalog', true, false, false, false, false),
      ],
    },
    {
      id: 'subscription-plans',
      label: 'Subscription & Plans',
      expanded: false,
      features: [
        makeFeature('plans', 'Subscription Plans', true, false, true, false, false),
        makeFeature('billing', 'Billing & Renewals', true, false, false, false, false),
      ],
    },
    {
      id: 'implementation',
      label: 'Implementation',
      expanded: false,
      features: [
        makeFeature('onboarding', 'Onboarding Tasks', true, true, false, false, false),
      ],
    },
    {
      id: 'reports-analytics',
      label: 'Reports & Analytics',
      expanded: false,
      features: [
        makeFeature('usage-reports', 'Usage Reports', true, false, false, false, false),
      ],
    },
  ];
}

function buildAllTrueModules(): ModulePermGroup[] {
  return buildTenantAdminModules().map((g) => ({
    ...g,
    features: g.features.map((f) => ({
      ...f,
      perms: { view: true, create: true, edit: true, delete: true, manage: true },
    })),
  }));
}

function buildViewOnlyModules(): ModulePermGroup[] {
  return buildTenantAdminModules().map((g) => ({
    ...g,
    features: g.features.map((f) => ({
      ...f,
      perms: { view: true, create: false, edit: false, delete: false, manage: false },
    })),
  }));
}

export const DEFAULT_ACCESS_CONTROL_CONFIG: AccessControlConfig = {
  roles: [
    {
      id: 'super-admin',
      name: 'Super Admin',
      description: 'Full platform access and control',
      usersCount: 1,
      status: 'Active',
      modules: buildAllTrueModules(),
    },
    {
      id: 'tenant-admin',
      name: 'Tenant Admin',
      description: 'Admin within a tenant (product & users)',
      usersCount: 12,
      status: 'Active',
      modules: buildTenantAdminModules(),
    },
    {
      id: 'partner-admin',
      name: 'Partner Admin',
      description: 'Partner organization admin (customers & implementations)',
      usersCount: 6,
      status: 'Active',
      modules: buildTenantAdminModules(),
    },
    {
      id: 'product-admin',
      name: 'Product Admin',
      description: 'Product/Module configuration & access',
      usersCount: 8,
      status: 'Active',
      modules: buildTenantAdminModules(),
    },
    {
      id: 'standard-user',
      name: 'Standard User',
      description: 'End user with assigned permissions',
      usersCount: 56,
      status: 'Active',
      modules: buildViewOnlyModules(),
    },
  ],
  permissionSets: [
    {
      id: 'ps-1',
      name: 'Full Access',
      description: 'All modules and operations',
      modulesBadge: 'All',
      status: 'Active',
    },
    {
      id: 'ps-2',
      name: 'Admin Operations',
      description: 'Create, update, delete and manage',
      modulesBadge: '12',
      status: 'Active',
    },
    {
      id: 'ps-3',
      name: 'Read Only',
      description: 'View access only (no changes)',
      modulesBadge: '12',
      status: 'Active',
    },
    {
      id: 'ps-4',
      name: 'Implementation',
      description: 'Implementation & project management',
      modulesBadge: '6',
      status: 'Active',
    },
  ],
  dataAccess: {
    scope: 'Tenant Level',
    recordRestriction: 'Own & Assigned',
    dataMasking: true,
  },
};
