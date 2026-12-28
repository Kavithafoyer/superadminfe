export type UserAccessSetupTabSlug =
  | 'users'
  | 'roles-access'
  | 'access-profiles'
  | 'user-setup';

export interface PlatformUserItem {
  id: string;
  username?: string;
  initials: string;
  name: string;
  email: string;
  mobile: string;
  role: string;
  accessProfile: string;
  branch?: string;
  tenant: string;
  status: 'Active' | 'Inactive';
  lastLogin: string;
  modules: string[];
  forcePasswordChange: boolean;
  firstName?: string;
  lastName?: string;
  designation?: string;
  organizationId?: number;
  buildingNo?: number;
  street?: string;
  area?: string;
  city?: string;
  state?: string;
  country?: string;
  userType?: string;
  url?: string;
  rollName?: string;
  reportingTo?: number;
  reporterName?: string;
  dailySummaryEmail?: boolean;
}

export interface RoleModulePermission {
  id: string;
  module: string;
  accessLevel: 'Full Access' | 'Manage' | 'View' | 'Restricted';
  enabled: boolean;
}

export type RoleActionKey = 'create' | 'view' | 'edit' | 'delete' | 'approve' | 'export';

export interface RoleActionRow {
  id: string;
  label: string;
  actions: Record<RoleActionKey, boolean>;
}

export interface SetupRoleItem {
  id: string;
  name: string;
  description: string;
  usersCount: number;
  status: 'Active' | 'Inactive';
  permissionIds?: number[];
  formPermissionIds?: number[];
  savedModulePerms?: Array<{ name: string; accessLevel?: string }>;
  featurePerms?: Record<string, { enabled: boolean; level: string }>;
  modulePerms: RoleModulePermission[];
  actionRows: RoleActionRow[];
}

export interface ProfileModuleRow {
  id: string;
  module: string;
  accessLevel: 'Full Access' | 'Manage' | 'View' | 'Limited';
  featuresCount: number;
  selected: boolean;
  actions: {
    create: boolean;
    view: boolean;
    edit: boolean;
    delete: boolean;
    approve: boolean;
  };
}

export interface DataAccessLevels {
  ownRecords: boolean;
  assignedRecords: boolean;
  branchRecords: boolean;
  orgWideRecords: boolean;
}

export interface OtherAccessSettings {
  exportAllowed: boolean;
  importAllowed: boolean;
  printAllowed: boolean;
  downloadAllowed: boolean;
}

export interface AccessProfileItem {
  id: string;
  name: string;
  description: string;
  status: 'Active' | 'Inactive';
  usersCount: number;
  modulesCount: number;
  featuresCount: number;
  dataAccessCount: number;
  roleName?: string;
  moduleRows: ProfileModuleRow[];
  dataAccessScope: string;
  recordVisibility: string;
  dataAccessLevels?: DataAccessLevels;
  otherSettings?: OtherAccessSettings;
  customDataRules?: Array<{ id: string; label: string; enabled: boolean }>;
  extraConditions?: Array<{ id: string; field: string; condition: string; value: string }>;
  customOtherSettings?: Array<{ id: string; label: string; enabled: boolean }>;
}

export interface UserOnboardingDefaults {
  defaultRole: string;
  defaultAccessProfile: string;
  defaultBranch?: string;
  defaultLandingModule: string;
  requireApproval: boolean;
  sendWelcomeEmail: boolean;
  forcePasswordChange: boolean;
  sessionTimeout: string;
  allowedLoginDevices: string;
}

export interface UserSetupRecord extends UserOnboardingDefaults {
  id: string;
  setupName: string;
  status: 'Active' | 'Inactive' | 'Draft';
  updatedAt: string;
}

export const TENANT_SCOPE_OPTIONS = [
  { id: 'foyer-tech', label: 'Tenant: Foyer Technology Pvt. Ltd.' },
  { id: 'global', label: 'All Tenants (Global Default)' },
  { id: 'pegatto-it', label: 'Pegatto IT Solutions' },
  { id: 'acme-corp', label: 'Acme Enterprise Corp.' },
];

export const MODULE_OPTIONS = [
  'Education',
  'IT (Projects)',
  'People (HRMS)',
  'Retail (POS)',
  'Real Estate',
  'CRM (Generic)',
];

export const INITIAL_PLATFORM_USERS: PlatformUserItem[] = [
  {
    id: 'u-1',
    initials: 'RM',
    name: 'Ramesh M',
    email: 'ramesh@foyertech.com',
    mobile: '+91 98400 11101',
    role: 'Tenant Admin',
    accessProfile: 'Full Access',
    tenant: 'Foyer Technology Pvt. Ltd.',
    status: 'Active',
    lastLogin: '02 Dec 2026, 10:24 AM',
    modules: ['Education', 'IT (Projects)', 'CRM (Generic)'],
    forcePasswordChange: false,
  },
  {
    id: 'u-2',
    initials: 'SP',
    name: 'S Priya',
    email: 'priya@foyertech.com',
    mobile: '+91 98400 11102',
    role: 'Manager',
    accessProfile: 'CRM Ops',
    tenant: 'Foyer Technology Pvt. Ltd.',
    status: 'Active',
    lastLogin: '01 Dec 2026, 05:17 PM',
    modules: ['CRM (Generic)', 'Education'],
    forcePasswordChange: false,
  },
  {
    id: 'u-3',
    initials: 'AK',
    name: 'Arun K',
    email: 'arun@foyertech.com',
    mobile: '+91 98400 11103',
    role: 'Sales Executive',
    accessProfile: 'Sales Only',
    tenant: 'Foyer Technology Pvt. Ltd.',
    status: 'Active',
    lastLogin: '01 Dec 2026, 11:03 AM',
    modules: ['CRM (Generic)'],
    forcePasswordChange: false,
  },
  {
    id: 'u-4',
    initials: 'DV',
    name: 'Divya V',
    email: 'divya@foyertech.com',
    mobile: '+91 98400 11104',
    role: 'Counsellor',
    accessProfile: 'Education Ops',
    tenant: 'Foyer Technology Pvt. Ltd.',
    status: 'Inactive',
    lastLogin: '28 Nov 2026, 04:20 PM',
    modules: ['Education'],
    forcePasswordChange: true,
  },
  {
    id: 'u-5',
    initials: 'SK',
    name: 'S Karthik',
    email: 'karthik@foyertech.com',
    mobile: '+91 98400 11105',
    role: 'Support',
    accessProfile: 'Support Access',
    tenant: 'Foyer Technology Pvt. Ltd.',
    status: 'Active',
    lastLogin: '02 Dec 2026, 09:46 AM',
    modules: ['IT (Projects)', 'CRM (Generic)'],
    forcePasswordChange: false,
  },
  {
    id: 'u-6',
    initials: 'NR',
    name: 'N. R. Patnaik',
    email: 'patnaik@foyertech.com',
    mobile: '+91 98400 11106',
    role: 'Tenant Admin',
    accessProfile: 'Full Access',
    tenant: 'Foyer Technology Pvt. Ltd.',
    status: 'Active',
    lastLogin: '02 Dec 2026, 09:10 AM',
    modules: ['Education', 'IT (Projects)', 'CRM (Generic)'],
    forcePasswordChange: false,
  },
];

const DEFAULT_ROLE_MODULES: RoleModulePermission[] = [
  { id: 'edu', module: 'Education', accessLevel: 'Full Access', enabled: true },
  { id: 'it', module: 'IT (Projects)', accessLevel: 'Full Access', enabled: true },
  { id: 'retail', module: 'Retail (POS)', accessLevel: 'Manage', enabled: true },
  { id: 'real-estate', module: 'Real Estate', accessLevel: 'Manage', enabled: true },
  { id: 'people', module: 'People (HRMS)', accessLevel: 'View', enabled: true },
  { id: 'crm', module: 'CRM (Generic)', accessLevel: 'Full Access', enabled: true },
];

const DEFAULT_ROLE_ACTIONS: RoleActionRow[] = [
  {
    id: 'mod-feat',
    label: 'Modules & Features',
    actions: { create: true, view: true, edit: true, delete: true, approve: true, export: true },
  },
  {
    id: 'users-roles',
    label: 'Users & Roles',
    actions: { create: true, view: true, edit: true, delete: true, approve: true, export: true },
  },
  {
    id: 'tenant-mgmt',
    label: 'Tenant Management',
    actions: { create: true, view: true, edit: true, delete: false, approve: true, export: true },
  },
  {
    id: 'subs-plans',
    label: 'Subscriptions & Plans',
    actions: { create: true, view: true, edit: true, delete: false, approve: true, export: true },
  },
  {
    id: 'reports',
    label: 'Reports & Analytics',
    actions: { create: false, view: true, edit: false, delete: false, approve: false, export: true },
  },
];

export const INITIAL_SETUP_ROLES: SetupRoleItem[] = [
  { id: 'r-1', name: 'Tenant Admin', description: 'Full access to all modules, features, users, and system configuration.', usersCount: 4, status: 'Active', modulePerms: DEFAULT_ROLE_MODULES, actionRows: DEFAULT_ROLE_ACTIONS },
  { id: 'r-2', name: 'Manager', description: 'Manage team workflows, approvals, and module operations.', usersCount: 8, status: 'Active', modulePerms: DEFAULT_ROLE_MODULES, actionRows: DEFAULT_ROLE_ACTIONS },
  { id: 'r-3', name: 'Sales Executive', description: 'Manage leads, pipeline, and customer accounts.', usersCount: 18, status: 'Active', modulePerms: DEFAULT_ROLE_MODULES, actionRows: DEFAULT_ROLE_ACTIONS },
  { id: 'r-4', name: 'Counsellor', description: 'Manage student admissions and enquiries.', usersCount: 12, status: 'Active', modulePerms: DEFAULT_ROLE_MODULES, actionRows: DEFAULT_ROLE_ACTIONS },
  { id: 'r-5', name: 'Teacher', description: 'Manage classes, attendance, and assessments.', usersCount: 45, status: 'Active', modulePerms: DEFAULT_ROLE_MODULES, actionRows: DEFAULT_ROLE_ACTIONS },
  { id: 'r-6', name: 'Finance', description: 'Manage invoices, payments, and tax configuration.', usersCount: 6, status: 'Active', modulePerms: DEFAULT_ROLE_MODULES, actionRows: DEFAULT_ROLE_ACTIONS },
  { id: 'r-7', name: 'HR Manager', description: 'Manage employee onboarding and HR records.', usersCount: 4, status: 'Active', modulePerms: DEFAULT_ROLE_MODULES, actionRows: DEFAULT_ROLE_ACTIONS },
  { id: 'r-8', name: 'IT Admin', description: 'Manage integrations, API keys, and system health.', usersCount: 3, status: 'Active', modulePerms: DEFAULT_ROLE_MODULES, actionRows: DEFAULT_ROLE_ACTIONS },
  { id: 'r-9', name: 'Support Agent', description: 'Handle customer tickets and escalations.', usersCount: 5, status: 'Active', modulePerms: DEFAULT_ROLE_MODULES, actionRows: DEFAULT_ROLE_ACTIONS },
  { id: 'r-10', name: 'Read Only', description: 'View-only access across assigned modules.', usersCount: 10, status: 'Inactive', modulePerms: DEFAULT_ROLE_MODULES, actionRows: DEFAULT_ROLE_ACTIONS },
  { id: 'r-11', name: 'Implementation Lead', description: 'Lead tenant onboarding and implementation tasks.', usersCount: 5, status: 'Active', modulePerms: DEFAULT_ROLE_MODULES, actionRows: DEFAULT_ROLE_ACTIONS },
  { id: 'r-12', name: 'Partner Admin', description: 'Manage partner customers and commissions.', usersCount: 4, status: 'Active', modulePerms: DEFAULT_ROLE_MODULES, actionRows: DEFAULT_ROLE_ACTIONS },
];

const DEFAULT_PROFILE_MODULES: ProfileModuleRow[] = [
  { id: 'pm-1', module: 'CRM', accessLevel: 'Full Access', featuresCount: 18, selected: true, actions: { create: true, view: true, edit: true, delete: true, approve: true } },
  { id: 'pm-2', module: 'Marketing', accessLevel: 'Manage', featuresCount: 8, selected: false, actions: { create: true, view: true, edit: true, delete: false, approve: true } },
  { id: 'pm-3', module: 'Sales', accessLevel: 'Manage', featuresCount: 10, selected: false, actions: { create: true, view: true, edit: true, delete: false, approve: true } },
  { id: 'pm-4', module: 'Service / Tickets', accessLevel: 'Full Access', featuresCount: 6, selected: false, actions: { create: true, view: true, edit: true, delete: true, approve: true } },
  { id: 'pm-5', module: 'Reports & Analytics', accessLevel: 'View', featuresCount: 5, selected: false, actions: { create: false, view: true, edit: false, delete: false, approve: false } },
  { id: 'pm-6', module: 'Administration', accessLevel: 'Limited', featuresCount: 3, selected: false, actions: { create: false, view: true, edit: false, delete: false, approve: false } },
];

export const INITIAL_ACCESS_PROFILES: AccessProfileItem[] = [
  { id: 'ap-1', name: 'CRM Ops', description: 'Access for CRM operations, lead management and customer handling.', status: 'Active', usersCount: 36, modulesCount: 6, featuresCount: 42, dataAccessCount: 3, moduleRows: DEFAULT_PROFILE_MODULES, dataAccessScope: 'Tenant Level', recordVisibility: 'Own & Team Records' },
  { id: 'ap-2', name: 'Sales Team', description: 'Sales pipeline, quotations, and customer follow-ups.', status: 'Active', usersCount: 28, modulesCount: 4, featuresCount: 28, dataAccessCount: 2, moduleRows: DEFAULT_PROFILE_MODULES, dataAccessScope: 'Tenant Level', recordVisibility: 'Own & Assigned' },
  { id: 'ap-3', name: 'Project Team', description: 'Implementation projects, tasks, and milestones.', status: 'Active', usersCount: 18, modulesCount: 4, featuresCount: 24, dataAccessCount: 2, moduleRows: DEFAULT_PROFILE_MODULES, dataAccessScope: 'Department Level', recordVisibility: 'Assigned Projects' },
  { id: 'ap-4', name: 'HR Team', description: 'Employee directory, attendance, and leave approvals.', status: 'Active', usersCount: 12, modulesCount: 3, featuresCount: 19, dataAccessCount: 2, moduleRows: DEFAULT_PROFILE_MODULES, dataAccessScope: 'Organization Level', recordVisibility: 'All HR Records' },
  { id: 'ap-5', name: 'Finance Team', description: 'Billing, invoices, refunds, and settlements.', status: 'Active', usersCount: 10, modulesCount: 3, featuresCount: 16, dataAccessCount: 2, moduleRows: DEFAULT_PROFILE_MODULES, dataAccessScope: 'Organization Level', recordVisibility: 'All Financial Records' },
  { id: 'ap-6', name: 'Support Team', description: 'Customer support tickets and SLA tracking.', status: 'Active', usersCount: 8, modulesCount: 3, featuresCount: 14, dataAccessCount: 1, moduleRows: DEFAULT_PROFILE_MODULES, dataAccessScope: 'Tenant Level', recordVisibility: 'Assigned Tickets' },
  { id: 'ap-7', name: 'Read Only', description: 'View-only reporting and audit inspection.', status: 'Active', usersCount: 10, modulesCount: 5, featuresCount: 12, dataAccessCount: 1, moduleRows: DEFAULT_PROFILE_MODULES, dataAccessScope: 'Tenant Level', recordVisibility: 'Read Only' },
  { id: 'ap-8', name: 'External Partner', description: 'Restricted partner portal access.', status: 'Inactive', usersCount: 2, modulesCount: 2, featuresCount: 8, dataAccessCount: 1, moduleRows: DEFAULT_PROFILE_MODULES, dataAccessScope: 'Partner Level', recordVisibility: 'Partner Accounts Only' },
];

export const DEFAULT_ONBOARDING: UserOnboardingDefaults = {
  defaultRole: 'User',
  defaultAccessProfile: 'Standard',
  defaultLandingModule: 'Dashboard',
  requireApproval: true,
  sendWelcomeEmail: true,
  forcePasswordChange: true,
  sessionTimeout: '60 Minutes',
  allowedLoginDevices: 'Multiple Devices',
};
