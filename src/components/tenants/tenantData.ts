export interface PendingTenant {
  id: string;
  dbId?: number;
  name: string;
  product: string;
  productIcon: 'education' | 'it' | 'retail' | 'real-estate' | 'people';
  productId?: number | null;
  plan: string;
  planId?: number | null;
  requestedOn: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  contactPerson: string;
  email: string;
  mobile: string;
  expectedUsers: number;
  urlName?: string;
  instanceName?: string;
  reviewNotes?: string;
}

export interface TenantRecord {
  id: string;
  name: string;
  product: string;
  productIcon: 'education' | 'it' | 'retail' | 'real-estate' | 'people';
  plan: string;
  status: 'Active' | 'Onboarding' | 'Trial' | 'Suspended' | 'Terminated';
  since: string;
  nextRenewal: string;
  lifecycleStage: number; // 1 to 4 dots
}

export interface ExportHistoryRecord {
  id: string;
  dateTime: string;
  tenant: string;
  action: 'Export' | 'Deletion';
  dataScope: string;
  initiatedBy: string;
  status: 'Completed' | 'Failed';
  fileSize?: string;
}

export interface SuspensionTenantRecord {
  id: string;
  tenantId: string;
  name: string;
  product: string;
  productIcon: 'education' | 'it' | 'retail' | 'real-estate' | 'people';
  plan: string;
  status: 'Active' | 'Suspended';
  suspendedOn: string;
  registeredDate: string;
  activatedDate: string;
  suspensionReason?: string;
}

export interface LimitQuotaRecord {
  resource: string;
  iconType: 'users' | 'students' | 'storage' | 'api' | 'addons' | 'modules';
  planLimit: string;
  currentUsage: string;
  percentUsed: number;
  status: 'Normal' | 'Near Limit' | 'Exceeded';
}

export interface TenantRetentionSetting {
  id: string;
  tenantName: string;
  dataRetention: string;
  postRetentionAction: 'Permanent Deletion' | 'Archive & Delete';
  status: 'Active';
}

export interface PolicyVersionRecord {
  version: string;
  description: string;
  updatedBy: string;
  updatedOn: string;
  status: 'Current' | 'Published' | 'Archived';
}

export const INITIAL_PENDING_TENANTS: PendingTenant[] = [];

export const INITIAL_TENANTS_LIFECYCLE: TenantRecord[] = [];

export const INITIAL_EXPORT_HISTORY: ExportHistoryRecord[] = [];

export const INITIAL_SUSPENSION_TENANTS: SuspensionTenantRecord[] = [];

export const INITIAL_LIMITS_QUOTAS: LimitQuotaRecord[] = [];

export const INITIAL_TENANT_RETENTION_SETTINGS: TenantRetentionSetting[] = [];

export const INITIAL_POLICY_VERSIONS: PolicyVersionRecord[] = [];

