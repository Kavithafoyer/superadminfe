export type RetentionScopeType = 'all' | 'tenants' | 'business-units';
export type PostActionType =
  | 'move-to-archive'
  | 'delete-permanently'
  | 'notify-users'
  | 'export-data'
  | 'anonymize-data'
  | 'custom-script';

export interface RetentionRuleDraft {
  id: string;
  // Step 1: Rule Details
  ruleName: string;
  description: string;
  status: 'Active' | 'Inactive';
  priority: 'High' | 'Medium' | 'Low';

  // Step 2: Scope & Data
  scopeType: RetentionScopeType;
  selectedTenants: string[];
  selectedBusinessUnits: string[];
  selectedModules: string[];
  selectedDataTypes: string[];

  // Step 3: Retention Settings
  activePeriodValue: number;
  activePeriodUnit: 'Days' | 'Months' | 'Years';
  archivePeriodValue: number;
  archivePeriodUnit: 'Days' | 'Months' | 'Years';
  enableArchival: boolean;
  compressArchivedData: boolean;
  moveToColdStorage: boolean;
  archiveStorage: string;
  archiveFormat: string;
  enablePurge: boolean;
  runPurgeAutomatically: boolean;
  secureDelete: boolean;
  purgeBatchSize: string;
  runScheduleFreq: string;
  runScheduleTime: string;
  retainLegalHold: boolean;
  excludeSpecificDataTypes: boolean;
  excludedDataTypes: string[];
  retainForCompliance: boolean;
  allowManualOverride: boolean;

  // Step 4: Post Action
  postActionType: PostActionType;
  archiveDestination: string;
  postActionFormat: 'Original (with metadata)' | 'Compressed (ZIP)';
  postActionRetentionValue: number;
  postActionRetentionUnit: 'Days' | 'Months' | 'Years';
  afterArchiveAction: string;
  notifyAdmins: boolean;
  notifyUsers: boolean;
  notificationTemplate: string;
  sendBeforeValue: number;
  sendBeforeUnit: 'Days' | 'Hours';
  sendAfterValue: number;
  sendAfterUnit: 'Days' | 'Hours';
  notifyEmail: boolean;
  notifyInApp: boolean;
  notifySms: boolean;
  createAuditLog: boolean;
  keepReadOnlyAccess: boolean;
  notifyBeforePurge: boolean;
  notifyDaysBefore: number;
  dataTypeCategory: string;
  updatedAt: string;
}

export const TENANT_SCOPE_OPTIONS = [
  { id: 'foyer-tech', label: 'Tenant Foyer Technology Pvt. Ltd.' },
  { id: 'global', label: 'All Tenants (Global Default)' },
  { id: 'pegatto-it', label: 'Pegatto IT Solutions' },
  { id: 'acme-corp', label: 'Acme Enterprise Corp.' },
];

export const RETENTION_MODULES = [
  { id: 'education', label: 'Education' },
  { id: 'it', label: 'IT' },
  { id: 'retail', label: 'Retail' },
  { id: 'real-estate', label: 'Real Estate' },
  { id: 'people', label: 'People (HRMS)' },
  { id: 'crm', label: 'CRM (Generic)' },
  { id: 'others', label: 'Others' },
];

export const MODULE_DATA_TYPES: {
  id: string;
  label: string;
  estimatedRecords: string;
}[] = [
  {
    id: 'student-records',
    label: 'Student Records (Profile, Enrollment, Academic, Attendance)',
    estimatedRecords: '2,48,300',
  },
  {
    id: 'admission-leads',
    label: 'Admission Applications & Leads',
    estimatedRecords: '54,120',
  },
  {
    id: 'fees-payments',
    label: 'Fees & Payments (Transactions, Invoices, Receipts)',
    estimatedRecords: '1,12,670',
  },
  {
    id: 'academic-records',
    label: 'Academic Records (Exams, Assessments, Results)',
    estimatedRecords: '3,85,900',
  },
  {
    id: 'communications',
    label: 'Communications & Activities (Notices, Messages, Logs)',
    estimatedRecords: '48,200',
  },
];

export const EXCLUDE_DATA_OPTIONS = [
  'Financial Records',
  'HR Records',
  'Tax Invoices',
  'Audit Logs',
  'Legal Contracts',
];

export const DEFAULT_RETENTION_DRAFT: RetentionRuleDraft = {
  id: 'ret-1',
  ruleName: 'Student Data Retention',
  description: 'Archive student records after 3 years and purge after 7 years.',
  status: 'Active',
  priority: 'High',

  scopeType: 'all',
  selectedTenants: ['Tenant Foyer Technology Pvt. Ltd.'],
  selectedBusinessUnits: [],
  selectedModules: ['education'],
  selectedDataTypes: ['student-records', 'admission-leads'],

  activePeriodValue: 3,
  activePeriodUnit: 'Years',
  archivePeriodValue: 4,
  archivePeriodUnit: 'Years',
  enableArchival: true,
  compressArchivedData: true,
  moveToColdStorage: false,
  archiveStorage: 'Cloud (AWS S3)',
  archiveFormat: 'Original (with metadata)',
  enablePurge: true,
  runPurgeAutomatically: true,
  secureDelete: false,
  purgeBatchSize: '10,000',
  runScheduleFreq: 'Daily',
  runScheduleTime: '02:00 AM',
  retainLegalHold: true,
  excludeSpecificDataTypes: true,
  excludedDataTypes: ['Financial Records', 'HR Records'],
  retainForCompliance: false,
  allowManualOverride: false,

  postActionType: 'move-to-archive',
  archiveDestination: 'Cloud Storage (AWS S3)',
  postActionFormat: 'Original (with metadata)',
  postActionRetentionValue: 7,
  postActionRetentionUnit: 'Years',
  afterArchiveAction: 'Delete after Archive Period',
  notifyAdmins: true,
  notifyUsers: true,
  notificationTemplate: 'Retention Action Notice',
  sendBeforeValue: 7,
  sendBeforeUnit: 'Days',
  sendAfterValue: 1,
  sendAfterUnit: 'Days',
  notifyEmail: true,
  notifyInApp: true,
  notifySms: false,
  createAuditLog: true,
  keepReadOnlyAccess: false,
  notifyBeforePurge: false,
  notifyDaysBefore: 30,
  dataTypeCategory: 'All Data (Module Records, Files & Attachments)',
  updatedAt: '2026-12-03',
};

export const INITIAL_RETENTION_RULES: RetentionRuleDraft[] = [
  DEFAULT_RETENTION_DRAFT,
  {
    ...DEFAULT_RETENTION_DRAFT,
    id: 'ret-2',
    ruleName: 'CRM Leads & Enquiry Archival',
    description: 'Archive inactive CRM leads after 2 years and anonymize after 5 years.',
    selectedModules: ['crm'],
    selectedDataTypes: ['admission-leads', 'communications'],
    activePeriodValue: 2,
    archivePeriodValue: 3,
    postActionType: 'anonymize-data',
    status: 'Active',
    updatedAt: '2026-11-28',
  },
];
