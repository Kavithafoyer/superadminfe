import { baseApi } from '../baseApi';

// --------------------------------------------------
// TYPES
// --------------------------------------------------

export type IncidentResource =
  | 'IncidentConfiguration'
  | 'IncidentSLAPolicy'
  | 'IncidentMaster'
  | 'IncidentHistory'
  | 'IncidentReview';

export type IncidentConfigType = 'category' | 'priority' | 'source' | 'team';
export type IncidentStatus = 'Open' | 'Assigned' | 'In Progress' | 'Resolved' | 'Closed' | 'Reopened';
export type IncidentReviewType = 'root_cause' | 'post_incident';
export type IncidentActionStatus = 'Pending' | 'In Progress' | 'Completed';

export interface IncidentUserSummary {
  id: number;
  username: string;
  name: string;
}

export interface IncidentSlaBucket {
  due_date: string;
  completed_date: string | null;
  status: 'met' | 'breached' | 'pending';
  remaining_seconds: number | null;
}

export interface IncidentSlaPair {
  response: IncidentSlaBucket;
  resolution: IncidentSlaBucket;
}

export interface IncidentConfigurationRecord {
  id: number;
  Organization_Id: number | null;
  Configuration_Code: string;
  Configuration_Name: string;
  Configuration_Type: IncidentConfigType | string;
  Description: string | null;
  Team_Lead: number | null;
  Team_Members: number[];
  RCA_Required: boolean;
  Post_Incident_Required: boolean;
  Display_Order: number;
  Status: string;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
  Updated_By: number | null;
  Updated_Date: string | null;
}

export interface IncidentConfigurationDropdownItem {
  id: number;
  Organization_Id: number | null;
  Configuration_Code: string;
  Configuration_Name: string;
  Configuration_Type: IncidentConfigType | string;
  Status: string;
  RCA_Required: boolean;
  Post_Incident_Required: boolean;
  Team_Lead: IncidentUserSummary | null;
  Team_Members: IncidentUserSummary[];
}

export interface IncidentSLAPolicyRecord {
  id: number;
  Organization_Id: number | null;
  SLA_Code: string;
  SLA_Name: string;
  Priority_Id: number;
  Response_Time: number;
  Resolution_Time: number;
  Description: string | null;
  Status: string;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
  Updated_By: number | null;
  Updated_Date: string | null;
}

export interface IncidentMasterRecord {
  id: number;
  Organization_Id: number | null;
  Incident_Id: string;
  Incident_Title: string;
  Description: string;
  Product_Id: number;
  Affected_Tenants: number[];
  All_Tenants_Affected: boolean;
  Category_Id: number;
  Priority_Id: number;
  Source_Id: number;
  Assigned_Team: number | null;
  Assigned_By: number | null;
  Assigned_Date: string | null;
  Allocated_To: number | null;
  Allocated_By: number | null;
  Allocated_Date: string | null;
  SLA_Policy_Id: number;
  Response_Due_Date: string;
  Resolution_Due_Date: string;
  Acknowledged_Date: string | null;
  RCA_Required: boolean;
  Post_Incident_Required: boolean;
  Status: IncidentStatus;
  Incident_Start_Date: string | null;
  Investigation_Start_Date: string | null;
  Is_Escalated: boolean;
  Resolution_Notes: string | null;
  Resolved_By: number | null;
  Resolved_Date: string | null;
  Closure_Notes: string | null;
  Closed_By: number | null;
  Closed_Date: string | null;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
  Updated_By: number | null;
  Updated_Date: string | null;
  // Expanded fields returned by IncidentDetails, IncidentSLATracking, IncidentOverview
  Product_Name?: string;
  Category_Name?: string;
  Priority_Name?: string;
  Source_Name?: string;
  Assigned_Team_Name?: string | null;
  Allocated_Developer?: IncidentUserSummary | null;
  SLA?: IncidentSlaPair;
}

export interface IncidentHistoryRecord {
  id: number;
  Incident_Id: number;
  Action: string;
  Old_Data: Record<string, unknown>;
  New_Data: Record<string, unknown>;
  Remarks: string | null;
  Created_By: number | null;
  Created_Date: string;
}

export interface IncidentReviewRecord {
  id: number;
  Incident_Id: number;
  Review_Type: IncidentReviewType | string;
  Review_Title: string | null;
  Root_Cause: string | null;
  Impact_Analysis: string | null;
  Corrective_Action: string | null;
  Lessons_Learned: string | null;
  Preventive_Action: string | null;
  Action_Owner: number | null;
  Action_Due_Date: string | null;
  Action_Status: IncidentActionStatus | null;
  Status: string;
  Completed_By: number | null;
  Completed_Date: string | null;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
  Updated_By: number | null;
  Updated_Date: string | null;
}

export interface IncidentDetailsResponse extends IncidentMasterRecord {
  Product: { id: number; Product_Id: string; Product_Name: string };
  Tenant_Details: Array<{ id: number; Organization_Name: string }>;
  Team_Lead: IncidentUserSummary | null;
  SLA_Policy: { id: number; SLA_Name: string };
  Timeline: IncidentHistoryRecord[];
  Root_Cause_Review: IncidentReviewRecord | null;
  Post_Incident_Review: IncidentReviewRecord | null;
}

export interface IncidentComplianceBucket {
  met: number;
  breached: number;
  pending: number;
  compliance_percentage: number | null;
}

export interface IncidentSLAOverviewResponse {
  Total_Incidents: number;
  Overdue_Incidents: number;
  SLA_Breached_Incidents: number;
  SLA_Compliance: {
    response: IncidentComplianceBucket;
    resolution: IncidentComplianceBucket;
  };
}

export interface IncidentDistributionRow {
  count: number;
  percentage: number;
  Status?: string;
  Priority_Id?: number;
  Priority_Id__Configuration_Name?: string;
}

export interface IncidentOverviewResponse extends IncidentSLAOverviewResponse {
  Open_Incidents: number;
  Assigned_Incidents: number;
  In_Progress_Incidents: number;
  Resolved_Incidents: number;
  Closed_Incidents: number;
  Reopened_Incidents: number;
  Overview_Groups: {
    Open: number;
    In_Progress: number;
    Resolved: number;
  };
  MTTR_Minutes: number;
  Incidents_By_Priority: IncidentDistributionRow[];
  Incident_Status_Distribution: IncidentDistributionRow[];
  Recent_Incidents: IncidentMasterRecord[];
  Period_Comparison: {
    Previous_Total_Incidents: number;
    Total_Incidents_Change_Percentage: number | null;
  } | null;
}

export interface IncidentTrendPoint {
  Date: string;
  Open: number;
  Resolved: number;
  In_Progress: number;
}

export interface IncidentServiceHealthResponse {
  Product_Id: number | null;
  Last_Updated: string | null;
  Services: {
    Application: string;
    Database: string;
    Storage: string;
    Integration: string;
    Server: string;
  };
  Metrics: Record<string, number | null>;
}

export interface IncidentAffectedTenantOption {
  id: number;
  Organization_Name: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next?: string | null;
  previous?: string | null;
  page?: number;
  results: T[];
}

export type IncidentListParams = Record<string, string | number | boolean | undefined | null>;

function cleanParams(params?: IncidentListParams): Record<string, string | number> | undefined {
  if (!params) return undefined;
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      out[k] = typeof v === 'boolean' ? String(v) : v;
    }
  }
  return Object.keys(out).length ? out : undefined;
}

function toPage<T>(raw: PaginatedResponse<T> | T[] | { data?: PaginatedResponse<T> | T[] }): PaginatedResponse<T> {
  const payload = raw && typeof raw === 'object' && 'data' in raw && raw.data !== undefined ? raw.data : raw;
  if (Array.isArray(payload)) {
    return { count: payload.length, results: payload, next: null, previous: null };
  }
  const page = payload as PaginatedResponse<T> | undefined;
  return {
    count: page?.count ?? 0,
    next: page?.next ?? null,
    previous: page?.previous ?? null,
    page: page?.page,
    results: Array.isArray(page?.results) ? page.results : [],
  };
}

function toArray<T>(raw: T[] | PaginatedResponse<T> | { data?: T[] | PaginatedResponse<T> }): T[] {
  const payload = raw && typeof raw === 'object' && 'data' in raw && raw.data !== undefined ? raw.data : raw;
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === 'object' && Array.isArray((payload as PaginatedResponse<T>).results)) {
    return (payload as PaginatedResponse<T>).results;
  }
  return [];
}

const ep = (resource: IncidentResource, action: string) => `superadmin/${resource}${action}/`;
const tag = (id: IncidentResource | 'Overview' | 'SLA' | 'Health' | 'Dropdown' | 'Details') => ({
  type: 'IncidentManagement' as const,
  id,
});

// --------------------------------------------------
// RTK QUERY API (ALL 44 INCIDENT MANAGEMENT ENDPOINTS)
// --------------------------------------------------

export const incidentManagementApi = baseApi
  .enhanceEndpoints({ addTagTypes: ['IncidentManagement'] })
  .injectEndpoints({
    endpoints: (builder) => ({
      // ============================================================
      // 1. INCIDENT CONFIGURATION (5 endpoints)
      // ============================================================
      incidentConfigList: builder.query<PaginatedResponse<IncidentConfigurationRecord>, IncidentListParams | void>({
        query: (params) => ({
          url: ep('IncidentConfiguration', 'ListwithPagination'),
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: PaginatedResponse<IncidentConfigurationRecord> | IncidentConfigurationRecord[]) => toPage(r),
        providesTags: [tag('IncidentConfiguration')],
      }),
      incidentConfigSearch: builder.query<PaginatedResponse<IncidentConfigurationRecord>, IncidentListParams | void>({
        query: (params) => ({
          url: ep('IncidentConfiguration', 'Search'),
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: PaginatedResponse<IncidentConfigurationRecord> | IncidentConfigurationRecord[]) => toPage(r),
        providesTags: [tag('IncidentConfiguration')],
      }),
      incidentConfigWithoutPagination: builder.query<IncidentConfigurationRecord[], IncidentListParams | void>({
        query: (params) => ({
          url: ep('IncidentConfiguration', 'listwithoutpaginaton'),
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: IncidentConfigurationRecord[] | PaginatedResponse<IncidentConfigurationRecord>) => toArray(r),
        providesTags: [tag('IncidentConfiguration')],
      }),
      incidentConfigFilter: builder.query<PaginatedResponse<IncidentConfigurationRecord>, IncidentListParams>({
        query: (body) => ({
          url: ep('IncidentConfiguration', 'Filter'),
          method: 'POST',
          body,
        }),
        transformResponse: (r: PaginatedResponse<IncidentConfigurationRecord> | IncidentConfigurationRecord[]) => toPage(r),
        providesTags: [tag('IncidentConfiguration')],
      }),
      incidentConfigGet: builder.query<IncidentConfigurationRecord, number>({
        query: (id) => ({ url: ep('IncidentConfiguration', 'CRUD'), params: { id } }),
        providesTags: [tag('IncidentConfiguration')],
      }),
      incidentConfigCreate: builder.mutation<IncidentConfigurationRecord, Record<string, unknown>>({
        query: (body) => ({ url: ep('IncidentConfiguration', 'CRUD'), method: 'POST', body }),
        invalidatesTags: [tag('IncidentConfiguration'), tag('Dropdown'), tag('Overview')],
      }),
      incidentConfigUpdate: builder.mutation<IncidentConfigurationRecord, Record<string, unknown> & { id: number }>({
        query: (body) => ({ url: ep('IncidentConfiguration', 'CRUD'), method: 'PATCH', body }),
        invalidatesTags: [tag('IncidentConfiguration'), tag('Dropdown'), tag('Overview'), tag('IncidentMaster')],
      }),
      incidentConfigDelete: builder.mutation<IncidentConfigurationRecord, number>({
        query: (id) => ({ url: ep('IncidentConfiguration', 'CRUD'), method: 'DELETE', params: { id } }),
        invalidatesTags: [tag('IncidentConfiguration'), tag('Dropdown'), tag('Overview')],
      }),

      // ============================================================
      // 2. INCIDENT SLA POLICY (5 endpoints)
      // ============================================================
      incidentSlaPolicyList: builder.query<PaginatedResponse<IncidentSLAPolicyRecord>, IncidentListParams | void>({
        query: (params) => ({
          url: ep('IncidentSLAPolicy', 'ListwithPagination'),
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: PaginatedResponse<IncidentSLAPolicyRecord> | IncidentSLAPolicyRecord[]) => toPage(r),
        providesTags: [tag('IncidentSLAPolicy')],
      }),
      incidentSlaPolicySearch: builder.query<PaginatedResponse<IncidentSLAPolicyRecord>, IncidentListParams | void>({
        query: (params) => ({
          url: ep('IncidentSLAPolicy', 'Search'),
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: PaginatedResponse<IncidentSLAPolicyRecord> | IncidentSLAPolicyRecord[]) => toPage(r),
        providesTags: [tag('IncidentSLAPolicy')],
      }),
      incidentSlaPolicyWithoutPagination: builder.query<IncidentSLAPolicyRecord[], IncidentListParams | void>({
        query: (params) => ({
          url: ep('IncidentSLAPolicy', 'listwithoutpaginaton'),
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: IncidentSLAPolicyRecord[] | PaginatedResponse<IncidentSLAPolicyRecord>) => toArray(r),
        providesTags: [tag('IncidentSLAPolicy')],
      }),
      incidentSlaPolicyFilter: builder.query<PaginatedResponse<IncidentSLAPolicyRecord>, IncidentListParams>({
        query: (body) => ({
          url: ep('IncidentSLAPolicy', 'Filter'),
          method: 'POST',
          body,
        }),
        transformResponse: (r: PaginatedResponse<IncidentSLAPolicyRecord> | IncidentSLAPolicyRecord[]) => toPage(r),
        providesTags: [tag('IncidentSLAPolicy')],
      }),
      incidentSlaPolicyGet: builder.query<IncidentSLAPolicyRecord, number>({
        query: (id) => ({ url: ep('IncidentSLAPolicy', 'CRUD'), params: { id } }),
        providesTags: [tag('IncidentSLAPolicy')],
      }),
      incidentSlaPolicyCreate: builder.mutation<IncidentSLAPolicyRecord, Record<string, unknown>>({
        query: (body) => ({ url: ep('IncidentSLAPolicy', 'CRUD'), method: 'POST', body }),
        invalidatesTags: [tag('IncidentSLAPolicy'), tag('SLA')],
      }),
      incidentSlaPolicyUpdate: builder.mutation<IncidentSLAPolicyRecord, Record<string, unknown> & { id: number }>({
        query: (body) => ({ url: ep('IncidentSLAPolicy', 'CRUD'), method: 'PATCH', body }),
        invalidatesTags: [tag('IncidentSLAPolicy'), tag('SLA')],
      }),
      incidentSlaPolicyDelete: builder.mutation<IncidentSLAPolicyRecord, number>({
        query: (id) => ({ url: ep('IncidentSLAPolicy', 'CRUD'), method: 'DELETE', params: { id } }),
        invalidatesTags: [tag('IncidentSLAPolicy'), tag('SLA')],
      }),

      // ============================================================
      // 3. INCIDENT MASTER (5 endpoints)
      // ============================================================
      incidentMasterList: builder.query<PaginatedResponse<IncidentMasterRecord>, IncidentListParams | void>({
        query: (params) => ({
          url: ep('IncidentMaster', 'ListwithPagination'),
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: PaginatedResponse<IncidentMasterRecord> | IncidentMasterRecord[]) => toPage(r),
        providesTags: [tag('IncidentMaster')],
      }),
      incidentMasterSearch: builder.query<PaginatedResponse<IncidentMasterRecord>, IncidentListParams | void>({
        query: (params) => ({
          url: ep('IncidentMaster', 'Search'),
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: PaginatedResponse<IncidentMasterRecord> | IncidentMasterRecord[]) => toPage(r),
        providesTags: [tag('IncidentMaster')],
      }),
      incidentMasterWithoutPagination: builder.query<IncidentMasterRecord[], IncidentListParams | void>({
        query: (params) => ({
          url: ep('IncidentMaster', 'listwithoutpaginaton'),
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: IncidentMasterRecord[] | PaginatedResponse<IncidentMasterRecord>) => toArray(r),
        providesTags: [tag('IncidentMaster')],
      }),
      incidentMasterFilter: builder.query<PaginatedResponse<IncidentMasterRecord>, IncidentListParams>({
        query: (body) => ({
          url: ep('IncidentMaster', 'Filter'),
          method: 'POST',
          body,
        }),
        transformResponse: (r: PaginatedResponse<IncidentMasterRecord> | IncidentMasterRecord[]) => toPage(r),
        providesTags: [tag('IncidentMaster')],
      }),
      incidentMasterGet: builder.query<IncidentMasterRecord, number | string>({
        query: (id) => ({ url: ep('IncidentMaster', 'CRUD'), params: { id } }),
        providesTags: [tag('IncidentMaster')],
      }),
      incidentMasterCreate: builder.mutation<IncidentMasterRecord, Record<string, unknown>>({
        query: (body) => ({ url: ep('IncidentMaster', 'CRUD'), method: 'POST', body }),
        invalidatesTags: [tag('IncidentMaster'), tag('Overview'), tag('SLA'), tag('IncidentHistory')],
      }),
      incidentMasterUpdate: builder.mutation<IncidentMasterRecord, Record<string, unknown> & { id: number }>({
        query: (body) => ({ url: ep('IncidentMaster', 'CRUD'), method: 'PATCH', body }),
        invalidatesTags: [tag('IncidentMaster'), tag('Details'), tag('Overview'), tag('SLA'), tag('IncidentHistory')],
      }),
      incidentMasterDelete: builder.mutation<IncidentMasterRecord, number>({
        query: (id) => ({ url: ep('IncidentMaster', 'CRUD'), method: 'DELETE', params: { id } }),
        invalidatesTags: [tag('IncidentMaster'), tag('Overview'), tag('SLA'), tag('IncidentHistory')],
      }),

      // ============================================================
      // 4. INCIDENT HISTORY (5 endpoints - read-only audit log)
      // ============================================================
      incidentHistoryGet: builder.query<IncidentHistoryRecord, number>({
        query: (id) => ({ url: ep('IncidentHistory', 'CRUD'), params: { id } }),
        providesTags: [tag('IncidentHistory')],
      }),
      incidentHistoryList: builder.query<PaginatedResponse<IncidentHistoryRecord>, IncidentListParams | void>({
        query: (params) => ({
          url: ep('IncidentHistory', 'ListwithPagination'),
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: PaginatedResponse<IncidentHistoryRecord> | IncidentHistoryRecord[]) => toPage(r),
        providesTags: [tag('IncidentHistory')],
      }),
      incidentHistorySearch: builder.query<PaginatedResponse<IncidentHistoryRecord>, IncidentListParams | void>({
        query: (params) => ({
          url: ep('IncidentHistory', 'Search'),
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: PaginatedResponse<IncidentHistoryRecord> | IncidentHistoryRecord[]) => toPage(r),
        providesTags: [tag('IncidentHistory')],
      }),
      incidentHistoryWithoutPagination: builder.query<IncidentHistoryRecord[], IncidentListParams | void>({
        query: (params) => ({
          url: ep('IncidentHistory', 'listwithoutpaginaton'),
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: IncidentHistoryRecord[] | PaginatedResponse<IncidentHistoryRecord>) => toArray(r),
        providesTags: [tag('IncidentHistory')],
      }),
      incidentHistoryFilter: builder.query<PaginatedResponse<IncidentHistoryRecord>, IncidentListParams>({
        query: (body) => ({
          url: ep('IncidentHistory', 'Filter'),
          method: 'POST',
          body,
        }),
        transformResponse: (r: PaginatedResponse<IncidentHistoryRecord> | IncidentHistoryRecord[]) => toPage(r),
        providesTags: [tag('IncidentHistory')],
      }),

      // ============================================================
      // 5. INCIDENT REVIEW (5 endpoints)
      // ============================================================
      incidentReviewList: builder.query<PaginatedResponse<IncidentReviewRecord>, IncidentListParams | void>({
        query: (params) => ({
          url: ep('IncidentReview', 'ListwithPagination'),
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: PaginatedResponse<IncidentReviewRecord> | IncidentReviewRecord[]) => toPage(r),
        providesTags: [tag('IncidentReview')],
      }),
      incidentReviewSearch: builder.query<PaginatedResponse<IncidentReviewRecord>, IncidentListParams | void>({
        query: (params) => ({
          url: ep('IncidentReview', 'Search'),
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: PaginatedResponse<IncidentReviewRecord> | IncidentReviewRecord[]) => toPage(r),
        providesTags: [tag('IncidentReview')],
      }),
      incidentReviewWithoutPagination: builder.query<IncidentReviewRecord[], IncidentListParams | void>({
        query: (params) => ({
          url: ep('IncidentReview', 'listwithoutpaginaton'),
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: IncidentReviewRecord[] | PaginatedResponse<IncidentReviewRecord>) => toArray(r),
        providesTags: [tag('IncidentReview')],
      }),
      incidentReviewFilter: builder.query<PaginatedResponse<IncidentReviewRecord>, IncidentListParams>({
        query: (body) => ({
          url: ep('IncidentReview', 'Filter'),
          method: 'POST',
          body,
        }),
        transformResponse: (r: PaginatedResponse<IncidentReviewRecord> | IncidentReviewRecord[]) => toPage(r),
        providesTags: [tag('IncidentReview')],
      }),
      incidentReviewGet: builder.query<IncidentReviewRecord, number>({
        query: (id) => ({ url: ep('IncidentReview', 'CRUD'), params: { id } }),
        providesTags: [tag('IncidentReview')],
      }),
      incidentReviewCreate: builder.mutation<IncidentReviewRecord, Record<string, unknown>>({
        query: (body) => ({ url: ep('IncidentReview', 'CRUD'), method: 'POST', body }),
        invalidatesTags: [tag('IncidentReview'), tag('Details'), tag('IncidentHistory')],
      }),
      incidentReviewUpdate: builder.mutation<IncidentReviewRecord, Record<string, unknown> & { id: number }>({
        query: (body) => ({ url: ep('IncidentReview', 'CRUD'), method: 'PATCH', body }),
        invalidatesTags: [tag('IncidentReview'), tag('Details'), tag('IncidentHistory')],
      }),
      incidentReviewDelete: builder.mutation<IncidentReviewRecord, number>({
        query: (id) => ({ url: ep('IncidentReview', 'CRUD'), method: 'DELETE', params: { id } }),
        invalidatesTags: [tag('IncidentReview'), tag('Details'), tag('IncidentHistory')],
      }),

      // ============================================================
      // 6. DROPDOWNS (2 endpoints)
      // ============================================================
      incidentConfigurationDropdown: builder.query<
        IncidentConfigurationDropdownItem[],
        { Organization_Id?: number; Configuration_Type?: IncidentConfigType; Assigned_Team?: number } | void
      >({
        query: (params) => ({
          url: 'superadmin/IncidentConfigurationDropdown/',
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: IncidentConfigurationDropdownItem[] | PaginatedResponse<IncidentConfigurationDropdownItem>) =>
          toArray(r),
        providesTags: [tag('Dropdown'), tag('IncidentConfiguration')],
      }),
      incidentAffectedTenantDropdown: builder.query<
        PaginatedResponse<IncidentAffectedTenantOption>,
        { Product_Id: number; Organization_Id?: number; Search?: string; page?: number; page_size?: number }
      >({
        query: (params) => ({
          url: 'superadmin/IncidentAffectedTenantDropdown/',
          params: cleanParams(params),
        }),
        transformResponse: (r: PaginatedResponse<IncidentAffectedTenantOption> | IncidentAffectedTenantOption[]) => toPage(r),
      }),

      // ============================================================
      // 7. WORKFLOW ACTIONS (9 endpoints)
      // ============================================================
      incidentAssignTeam: builder.mutation<IncidentMasterRecord, { Incident_Id: number | string; Assigned_Team: number }>({
        query: (body) => ({ url: 'superadmin/IncidentAssignTeam/', method: 'POST', body }),
        invalidatesTags: [tag('IncidentMaster'), tag('Details'), tag('Overview'), tag('SLA'), tag('IncidentHistory')],
      }),
      incidentAllocateDeveloper: builder.mutation<IncidentMasterRecord, { Incident_Id: number | string; Allocated_To: number }>({
        query: (body) => ({ url: 'superadmin/IncidentAllocateDeveloper/', method: 'POST', body }),
        invalidatesTags: [tag('IncidentMaster'), tag('Details'), tag('Overview'), tag('SLA'), tag('IncidentHistory')],
      }),
      incidentAcknowledge: builder.mutation<IncidentMasterRecord, { Incident_Id: number | string }>({
        query: (body) => ({ url: 'superadmin/IncidentAcknowledge/', method: 'POST', body }),
        invalidatesTags: [tag('IncidentMaster'), tag('Details'), tag('Overview'), tag('SLA'), tag('IncidentHistory')],
      }),
      incidentStartInvestigation: builder.mutation<IncidentMasterRecord, { Incident_Id: number | string }>({
        query: (body) => ({ url: 'superadmin/IncidentStartInvestigation/', method: 'POST', body }),
        invalidatesTags: [tag('IncidentMaster'), tag('Details'), tag('Overview'), tag('SLA'), tag('IncidentHistory')],
      }),
      incidentAddComment: builder.mutation<IncidentMasterRecord, { Incident_Id: number | string; Remarks: string }>({
        query: (body) => ({ url: 'superadmin/IncidentAddComment/', method: 'POST', body }),
        invalidatesTags: [tag('Details'), tag('IncidentHistory')],
      }),
      incidentEscalate: builder.mutation<
        IncidentMasterRecord,
        { Incident_Id: number | string; Recipient_Id: number; Remarks: string }
      >({
        query: (body) => ({ url: 'superadmin/IncidentEscalate/', method: 'POST', body }),
        invalidatesTags: [tag('IncidentMaster'), tag('Details'), tag('Overview'), tag('SLA'), tag('IncidentHistory')],
      }),
      incidentResolve: builder.mutation<IncidentMasterRecord, { Incident_Id: number | string; Resolution_Notes: string }>({
        query: (body) => ({ url: 'superadmin/IncidentResolve/', method: 'POST', body }),
        invalidatesTags: [tag('IncidentMaster'), tag('Details'), tag('Overview'), tag('SLA'), tag('IncidentHistory')],
      }),
      incidentClose: builder.mutation<IncidentMasterRecord, { Incident_Id: number | string; Closure_Notes: string }>({
        query: (body) => ({ url: 'superadmin/IncidentClose/', method: 'POST', body }),
        invalidatesTags: [tag('IncidentMaster'), tag('Details'), tag('Overview'), tag('SLA'), tag('IncidentHistory')],
      }),
      incidentReopen: builder.mutation<IncidentMasterRecord, { Incident_Id: number | string; Remarks: string }>({
        query: (body) => ({ url: 'superadmin/IncidentReopen/', method: 'POST', body }),
        invalidatesTags: [tag('IncidentMaster'), tag('Details'), tag('Overview'), tag('SLA'), tag('IncidentHistory'), tag('IncidentReview')],
      }),

      // ============================================================
      // 8. DETAILS, SLA, REVIEW ACTIONS, HEALTH, ANALYTICS (8 endpoints)
      // ============================================================
      incidentDetails: builder.query<IncidentDetailsResponse, number | string>({
        query: (Incident_Id) => ({
          url: 'superadmin/IncidentDetails/',
          params: { Incident_Id },
        }),
        providesTags: [tag('Details')],
      }),
      incidentSlaOverview: builder.query<IncidentSLAOverviewResponse, IncidentListParams | void>({
        query: (params) => ({
          url: 'superadmin/IncidentSLAOverview/',
          params: cleanParams(params || undefined),
        }),
        providesTags: [tag('SLA'), tag('IncidentMaster')],
      }),
      incidentSlaTracking: builder.query<PaginatedResponse<IncidentMasterRecord>, IncidentListParams | void>({
        query: (params) => ({
          url: 'superadmin/IncidentSLATracking/',
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: PaginatedResponse<IncidentMasterRecord> | IncidentMasterRecord[]) => toPage(r),
        providesTags: [tag('SLA'), tag('IncidentMaster')],
      }),
      incidentReviewComplete: builder.mutation<IncidentReviewRecord, { Review_Id: number }>({
        query: (body) => ({ url: 'superadmin/IncidentReviewComplete/', method: 'POST', body }),
        invalidatesTags: [tag('IncidentReview'), tag('Details'), tag('IncidentHistory'), tag('IncidentMaster')],
      }),
      incidentReviewActionUpdate: builder.mutation<
        IncidentReviewRecord,
        { Review_Id: number; Action_Status: IncidentActionStatus }
      >({
        query: (body) => ({ url: 'superadmin/IncidentReviewActionUpdate/', method: 'POST', body }),
        invalidatesTags: [tag('IncidentReview'), tag('Details'), tag('IncidentHistory')],
      }),
      incidentServiceHealth: builder.query<IncidentServiceHealthResponse, { Product_Id?: number } | void>({
        query: (params) => ({
          url: 'superadmin/IncidentServiceHealth/',
          params: cleanParams(params || undefined),
        }),
        providesTags: [tag('Health')],
      }),
      incidentOverview: builder.query<IncidentOverviewResponse, IncidentListParams | void>({
        query: (params) => ({
          url: 'superadmin/IncidentOverview/',
          params: cleanParams(params || undefined),
        }),
        providesTags: [tag('Overview'), tag('IncidentMaster')],
      }),
      incidentTrend: builder.query<IncidentTrendPoint[], IncidentListParams | void>({
        query: (params) => ({
          url: 'superadmin/IncidentTrend/',
          params: cleanParams(params || undefined),
        }),
        transformResponse: (r: IncidentTrendPoint[] | { data?: IncidentTrendPoint[] }) =>
          Array.isArray(r) ? r : Array.isArray(r?.data) ? r.data : [],
        providesTags: [tag('Overview'), tag('IncidentMaster')],
      }),
    }),
    overrideExisting: false,
  });

export const {
  // IncidentConfiguration
  useIncidentConfigListQuery,
  useIncidentConfigSearchQuery,
  useIncidentConfigWithoutPaginationQuery,
  useIncidentConfigFilterQuery,
  useIncidentConfigGetQuery,
  useIncidentConfigCreateMutation,
  useIncidentConfigUpdateMutation,
  useIncidentConfigDeleteMutation,
  // IncidentSLAPolicy
  useIncidentSlaPolicyListQuery,
  useIncidentSlaPolicySearchQuery,
  useIncidentSlaPolicyWithoutPaginationQuery,
  useIncidentSlaPolicyFilterQuery,
  useIncidentSlaPolicyGetQuery,
  useIncidentSlaPolicyCreateMutation,
  useIncidentSlaPolicyUpdateMutation,
  useIncidentSlaPolicyDeleteMutation,
  // IncidentMaster
  useIncidentMasterListQuery,
  useIncidentMasterSearchQuery,
  useIncidentMasterWithoutPaginationQuery,
  useIncidentMasterFilterQuery,
  useIncidentMasterGetQuery,
  useIncidentMasterCreateMutation,
  useIncidentMasterUpdateMutation,
  useIncidentMasterDeleteMutation,
  // IncidentHistory
  useIncidentHistoryGetQuery,
  useIncidentHistoryListQuery,
  useIncidentHistorySearchQuery,
  useIncidentHistoryWithoutPaginationQuery,
  useIncidentHistoryFilterQuery,
  // IncidentReview
  useIncidentReviewListQuery,
  useIncidentReviewSearchQuery,
  useIncidentReviewWithoutPaginationQuery,
  useIncidentReviewFilterQuery,
  useIncidentReviewGetQuery,
  useIncidentReviewCreateMutation,
  useIncidentReviewUpdateMutation,
  useIncidentReviewDeleteMutation,
  // Dropdowns
  useIncidentConfigurationDropdownQuery,
  useIncidentAffectedTenantDropdownQuery,
  // Workflow actions
  useIncidentAssignTeamMutation,
  useIncidentAllocateDeveloperMutation,
  useIncidentAcknowledgeMutation,
  useIncidentStartInvestigationMutation,
  useIncidentAddCommentMutation,
  useIncidentEscalateMutation,
  useIncidentResolveMutation,
  useIncidentCloseMutation,
  useIncidentReopenMutation,
  // Details / SLA / Review actions / Health / Analytics
  useIncidentDetailsQuery,
  useIncidentSlaOverviewQuery,
  useIncidentSlaTrackingQuery,
  useIncidentReviewCompleteMutation,
  useIncidentReviewActionUpdateMutation,
  useIncidentServiceHealthQuery,
  useIncidentOverviewQuery,
  useIncidentTrendQuery,
} = incidentManagementApi;
