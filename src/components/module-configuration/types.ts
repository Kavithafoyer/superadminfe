export interface ModuleFeatureItem {
  id: string;
  name: string;
  category: string;
  enabled: boolean;
}

export interface ModuleItem {
  id: string;
  name: string;
  code: string;
  productId?: string | number;
  productName?: string;
  description: string;
  status: "Active" | "Inactive";
  featuresCount: number;
  displayOrder: number;
  iconKey: "education" | "it" | "hr" | "retail" | "realestate" | "crm";
  accentColor: string;
  enableForNewTenants: boolean;
  showInMainMenu: boolean;
  allowCustomization: boolean;
  includeInTrialPlan: boolean;
  allowDataImportExport: boolean;
  defaultWorkflow: string;
  parentModule: string;
  integrationRequired: string;
  apiAccess: boolean;
  auditLogging: boolean;
  dataRetentionDays: number;
  version: string;
  selectedFeatures: string[];
  rolesAccess: string[];
}

export const MODULE_STORAGE_KEY = "pegatto_module_configuration_v1";

export const AVAILABLE_FEATURES_LIST: string[] = [
  "Lead Management",
  "Student Management",
  "Admission Management",
  "Fees Management",
  "Attendance",
  "Examination & Results",
  "Homework & Assignments",
  "Timetable & Class Schedule",
  "Library Management",
  "Transport & Fleet",
  "Hostel & Dormitory",
  "Parent Portal",
];

export const WORKFLOW_OPTIONS = [
  "Admission Workflow",
  "Standard Approval Workflow",
  "Project Delivery Workflow",
  "HR Onboarding Workflow",
  "Retail Order Workflow",
];

export const TENANT_OPTIONS = [
  "Foyer Technology Pvt. Ltd.",
  "Galaxy International School",
  "Apex Global Systems",
  "Horizon Retail Group",
];

export const INITIAL_MODULES: ModuleItem[] = [
  {
    id: "mod-edu",
    name: "Education",
    code: "EDU",
    description: "Student, Admission, Fees, Exams, and Academic Management",
    status: "Active",
    featuresCount: 28,
    displayOrder: 1,
    iconKey: "education",
    accentColor: "#6222cc",
    enableForNewTenants: true,
    showInMainMenu: true,
    allowCustomization: true,
    includeInTrialPlan: true,
    allowDataImportExport: false,
    defaultWorkflow: "Admission Workflow",
    parentModule: "",
    integrationRequired: "None",
    apiAccess: true,
    auditLogging: true,
    dataRetentionDays: 365,
    version: "v1.0",
    selectedFeatures: [
      "Lead Management",
      "Student Management",
      "Admission Management",
      "Fees Management",
      "Attendance",
      "Examination & Results",
    ],
    rolesAccess: ["Tenant Admin", "Manager", "Sales Executive", "Counsellor"],
  },
  {
    id: "mod-it",
    name: "IT (Projects)",
    code: "IT",
    description: "Leads, Projects, Delivery, Resources, Scrum",
    status: "Active",
    featuresCount: 24,
    displayOrder: 2,
    iconKey: "it",
    accentColor: "#2563eb",
    enableForNewTenants: true,
    showInMainMenu: true,
    allowCustomization: true,
    includeInTrialPlan: true,
    allowDataImportExport: true,
    defaultWorkflow: "Project Delivery Workflow",
    parentModule: "",
    integrationRequired: "Jira / GitHub",
    apiAccess: true,
    auditLogging: true,
    dataRetentionDays: 365,
    version: "v1.2",
    selectedFeatures: ["Lead Management", "Attendance"],
    rolesAccess: ["Tenant Admin", "Manager"],
  },
  {
    id: "mod-hr",
    name: "People (HRMS)",
    code: "HR",
    description: "Employee, Payroll, Leave, Performance, Recruitment",
    status: "Active",
    featuresCount: 26,
    displayOrder: 3,
    iconKey: "hr",
    accentColor: "#7c3aed",
    enableForNewTenants: true,
    showInMainMenu: true,
    allowCustomization: true,
    includeInTrialPlan: false,
    allowDataImportExport: true,
    defaultWorkflow: "HR Onboarding Workflow",
    parentModule: "",
    integrationRequired: "Biometric Sync",
    apiAccess: true,
    auditLogging: true,
    dataRetentionDays: 730,
    version: "v2.0",
    selectedFeatures: ["Attendance"],
    rolesAccess: ["Tenant Admin", "HR Manager"],
  },
  {
    id: "mod-ret",
    name: "Retail (POS)",
    code: "RET",
    description: "POS, Inventory, Pricing, Loyalty, Multi-store",
    status: "Active",
    featuresCount: 20,
    displayOrder: 4,
    iconKey: "retail",
    accentColor: "#d97706",
    enableForNewTenants: false,
    showInMainMenu: true,
    allowCustomization: false,
    includeInTrialPlan: true,
    allowDataImportExport: true,
    defaultWorkflow: "Retail Order Workflow",
    parentModule: "",
    integrationRequired: "Payment Gateway",
    apiAccess: true,
    auditLogging: false,
    dataRetentionDays: 365,
    version: "v1.0",
    selectedFeatures: ["Fees Management"],
    rolesAccess: ["Tenant Admin", "Manager"],
  },
  {
    id: "mod-re",
    name: "Real Estate",
    code: "RE",
    description: "Leads, Site Visit, Booking, Payments, Handover",
    status: "Active",
    featuresCount: 22,
    displayOrder: 5,
    iconKey: "realestate",
    accentColor: "#0891b2",
    enableForNewTenants: true,
    showInMainMenu: true,
    allowCustomization: true,
    includeInTrialPlan: false,
    allowDataImportExport: false,
    defaultWorkflow: "Standard Approval Workflow",
    parentModule: "",
    integrationRequired: "None",
    apiAccess: false,
    auditLogging: true,
    dataRetentionDays: 365,
    version: "v1.1",
    selectedFeatures: ["Lead Management"],
    rolesAccess: ["Tenant Admin", "Sales Executive"],
  },
  {
    id: "mod-crm",
    name: "CRM (Generic)",
    code: "CRM",
    description: "Leads, Sales, Marketing, Campaigns, Service",
    status: "Inactive",
    featuresCount: 28,
    displayOrder: 6,
    iconKey: "crm",
    accentColor: "#4f46e5",
    enableForNewTenants: false,
    showInMainMenu: false,
    allowCustomization: true,
    includeInTrialPlan: false,
    allowDataImportExport: true,
    defaultWorkflow: "Standard Approval Workflow",
    parentModule: "",
    integrationRequired: "WhatsApp / Email",
    apiAccess: true,
    auditLogging: true,
    dataRetentionDays: 365,
    version: "v1.4",
    selectedFeatures: ["Lead Management"],
    rolesAccess: ["Tenant Admin", "Sales Executive"],
  },
];
