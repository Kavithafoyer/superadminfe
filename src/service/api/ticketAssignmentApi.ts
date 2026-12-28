import { baseApi } from '../baseApi';
import { resolveFkId } from './ticketManagementApi';

// ============================================================================
// TICKET ASSIGNMENT & ESCALATION API — EXACT BACKEND CONTRACT (30 ENDPOINTS)
// Base prefix: /<tenant>/superadmin/
// ============================================================================

export type SupportTeamLevel = 'L1' | 'L2' | 'L3' | 'L4';
export type AssignmentRuleTicketType = 'Customer' | 'Partner' | 'Internal';
export type TicketPriorityChoice = 'P0-Critical' | 'P1-High' | 'P2-Medium' | 'P3-Low';
export type EscalationTypeChoice =
  | 'No_Allocation'
  | 'No_Update'
  | 'No_Resolution'
  | 'SLA_Breach'
  | 'Manual_Request'
  | 'Customer_Request';
export type EscalationModeChoice = 'Manual' | 'Automatic';

export interface PaginatedResponse<T> {
  count: number;
  page?: number;
  page_size?: number;
  next?: string | null;
  previous?: string | null;
  results: T[];
}

// ----------------------------------------------------------------------------
// 1. SUPPORT TEAM
// ----------------------------------------------------------------------------

export interface AccessGroupRecord {
  id: number;
  Organization_Id: number | Record<string, any>;
  Group_Name: string;
  Description?: string | null;
  Users?: Array<number | Record<string, any>>;
  Roles?: Array<number | Record<string, any>>;
  Products?: Array<number | Record<string, any>>;
  Permissions?: Array<number | Record<string, any>>;
  Status?: string;
  is_active: boolean;
  Is_Deleted?: boolean;
  Created_Date?: string | null;
}

export interface SupportTeamMemberSummary {
  id: number;
  Name: string;
  Email?: string | null;
  is_active: boolean;
}

export interface SupportTeamRecord {
  id: number;
  Organization_Id: number | Record<string, any>;
  AccessGroup_Id?: number | Record<string, any> | null;
  AccessGroup_Details?: {
    id: number;
    Group_Name: string;
    Description?: string | null;
    Status?: string;
    is_active: boolean;
  } | null;
  Team_Name: string;
  Product_Id: number | Record<string, any>;
  Product_Details?: {
    id: number;
    Product_Name: string;
    Product_Code?: string | null;
  } | null;
  Ticket_Level: SupportTeamLevel | string;
  Description?: string | null;
  Team_Lead: number | Record<string, any>;
  Team_Lead_Details?: SupportTeamMemberSummary | null;
  Team_Members?: Array<number | Record<string, any>>;
  Eligible_Members?: SupportTeamMemberSummary[];
  Eligible_Members_Count?: number;
  is_active: boolean;
  Is_Deleted?: boolean;
  Created_By?: number | Record<string, any> | null;
  Created_Date?: string | null;
  Updated_By?: number | Record<string, any> | null;
  Updated_Date?: string | null;
}

export interface CreateSupportTeamPayload {
  Organization_Id: number;
  AccessGroup_Id: number;
  Team_Name?: string;
  Product_Id: number;
  Ticket_Level: SupportTeamLevel | string;
  Description?: string | null;
  Team_Lead: number;
  Team_Members?: number[];
  is_active: boolean;
  Created_By?: number | null;
  Updated_By?: number | null;
}

export interface UpdateSupportTeamPayload extends Partial<CreateSupportTeamPayload> {
  id: number;
}

export interface SupportTeamFilterPayload {
  page?: number;
  Team_Name?: string;
  AccessGroup_Id?: number | string;
  Product_Id?: number | string;
  Ticket_Level?: string;
  Team_Lead?: number | string;
  is_active?: boolean;
  Created_By?: number;
  fromdate?: string;
  todate?: string;
}

// ----------------------------------------------------------------------------
// 2. ASSIGNMENT WORKFLOW
// ----------------------------------------------------------------------------

export interface TicketAssignmentWorkflowRecord {
  id: number;
  Organization_Id: number | Record<string, any>;
  Workflow_Name: string;
  Product_Id: number | Record<string, any>;
  Description?: string | null;
  is_active: boolean;
  Is_Deleted?: boolean;
  Created_By?: number | Record<string, any> | null;
  Created_Date?: string | null;
  Updated_By?: number | Record<string, any> | null;
  Updated_Date?: string | null;
}

export interface CreateTicketAssignmentWorkflowPayload {
  Organization_Id: number;
  Workflow_Name: string;
  Product_Id: number;
  Description?: string | null;
  is_active: boolean;
  Created_By?: number | null;
  Updated_By?: number | null;
}

export interface UpdateTicketAssignmentWorkflowPayload
  extends Partial<CreateTicketAssignmentWorkflowPayload> {
  id: number;
}

export interface TicketAssignmentWorkflowFilterPayload {
  page?: number;
  Workflow_Name?: string;
  Description?: string;
  Product_Id?: number | string;
  is_active?: boolean;
  Created_By?: number;
  fromdate?: string;
  todate?: string;
}

// ----------------------------------------------------------------------------
// 3. ASSIGNMENT WORKFLOW STEP
// ----------------------------------------------------------------------------

export interface TicketAssignmentWorkflowStepRecord {
  id: number;
  Workflow_Id: number | Record<string, any>;
  Team_Id: number | Record<string, any>;
  Step_Order: number;
}

export interface CreateTicketAssignmentWorkflowStepPayload {
  Workflow_Id: number;
  Team_Id: number;
  Step_Order: number;
}

export interface UpdateTicketAssignmentWorkflowStepPayload
  extends Partial<CreateTicketAssignmentWorkflowStepPayload> {
  id: number;
}

// ----------------------------------------------------------------------------
// 4. ASSIGNMENT RULE
// ----------------------------------------------------------------------------

export interface TicketAssignmentRuleRecord {
  id: number;
  Organization_Id: number | Record<string, any>;
  Rule_Name: string;
  Product_Id: number | Record<string, any>;
  Type_Name?: AssignmentRuleTicketType | string | null;
  Category?: string | null;
  Priority?: TicketPriorityChoice | string | null;
  WorkflowStep_Id: number | Record<string, any>;
  is_active: boolean;
  Is_Deleted?: boolean;
  Created_By?: number | Record<string, any> | null;
  Created_Date?: string | null;
  Updated_By?: number | Record<string, any> | null;
  Updated_Date?: string | null;
}

export interface CreateTicketAssignmentRulePayload {
  Organization_Id: number;
  Rule_Name: string;
  Product_Id: number;
  Type_Name?: string | null;
  Category?: string | null;
  Priority?: string | null;
  WorkflowStep_Id: number;
  is_active: boolean;
  Created_By?: number | null;
  Updated_By?: number | null;
}

export interface UpdateTicketAssignmentRulePayload
  extends Partial<CreateTicketAssignmentRulePayload> {
  id: number;
}

export interface TicketAssignmentRuleFilterPayload {
  page?: number;
  Rule_Name?: string;
  Product_Id?: number | string;
  Type_Name?: string;
  Priority?: string;
  is_active?: boolean;
  Created_By?: number;
  fromdate?: string;
  todate?: string;
}

// ----------------------------------------------------------------------------
// 5. ESCALATION RULE
// ----------------------------------------------------------------------------

export interface TicketEscalationRuleRecord {
  id: number;
  Organization_Id: number | Record<string, any>;
  Rule_Name: string;
  WorkflowStep_Id: number | Record<string, any>;
  Escalation_Type: EscalationTypeChoice | string;
  Escalation_Mode: EscalationModeChoice | string;
  Priority?: TicketPriorityChoice | string | null;
  Escalation_Hours?: number | null;
  is_active: boolean;
  Is_Deleted?: boolean;
  Created_By?: number | Record<string, any> | null;
  Created_Date?: string | null;
  Updated_By?: number | Record<string, any> | null;
  Updated_Date?: string | null;
}

export interface CreateTicketEscalationRulePayload {
  Organization_Id: number;
  Rule_Name: string;
  WorkflowStep_Id: number;
  Escalation_Type: EscalationTypeChoice | string;
  Escalation_Mode: EscalationModeChoice | string;
  Priority?: string | null;
  Escalation_Hours?: number | null;
  is_active: boolean;
  Created_By?: number | null;
  Updated_By?: number | null;
}

export interface UpdateTicketEscalationRulePayload
  extends Partial<CreateTicketEscalationRulePayload> {
  id: number;
}

export interface TicketEscalationRuleFilterPayload {
  page?: number;
  Rule_Name?: string;
  WorkflowStep_Id?: number | string;
  Escalation_Mode?: string;
  Escalation_Type?: string;
  Priority?: string;
  is_active?: boolean;
  Created_By?: number;
  fromdate?: string;
  todate?: string;
}

// ----------------------------------------------------------------------------
// 6 & 7. TICKET ASSIGNMENT, ALLOCATION, ESCALATION & HISTORY
// ----------------------------------------------------------------------------

export interface WorkflowStepTeamLeadInfo {
  id: number;
  Name: string | null;
}

export interface EligibleWorkflowStepItem {
  WorkflowStep_Id: number;
  Workflow_Id: number;
  Workflow_Name: string;
  Step_Order: number;
  Team_Id: number;
  AccessGroup_Id?: number | null;
  Team_Name: string;
  Ticket_Level: string;
  Team_Lead: WorkflowStepTeamLeadInfo;
}

export interface AssignmentRulePreviewItem extends EligibleWorkflowStepItem {
  Rule_Id: number;
  Rule_Name: string;
  Product_Id?: number | null;
  Type_Name?: string | null;
  Category?: string | null;
  Priority?: string | null;
  Match_Score: number;
}

export interface TicketAssignmentRulePreviewResponse {
  Status: string;
  Ticket_Id: number;
  TicketManagement_Id: string;
  Product_Id: number | null;
  Type_Name?: string | null;
  Category?: string | null;
  Priority?: string | null;
  Matching_Rules_Count: number;
  results: AssignmentRulePreviewItem[];
}

export interface TicketEligibleTeamsResponse {
  Status: string;
  Ticket_Id: number;
  TicketManagement_Id?: string;
  Product_Id: number | null;
  count: number;
  results: EligibleWorkflowStepItem[];
}

export interface EligibleTeamMemberItem {
  id: number;
  Name: string;
  Email?: string | null;
  is_active: boolean;
  Is_Current_Assignee: boolean;
}

export interface TicketEligibleTeamMembersResponse {
  Status: string;
  Ticket_Id: number;
  TicketManagement_Id?: string;
  Team_Id: number;
  Team_Name: string;
  Ticket_Level: string;
  Team_Lead: WorkflowStepTeamLeadInfo;
  Current_Assignee: number | null;
  count: number;
  results: EligibleTeamMemberItem[];
}

export interface TicketAssignmentStateData {
  id: number;
  TicketManagement_Id: string;
  Ticket_Status: string;
  Product_Id: number | null;
  Current_WorkflowStep: number | null;
  Workflow_Id: number | null;
  Workflow_Name: string | null;
  Team_Id: number | null;
  Team: string | null;
  Ticket_Level: string | null;
  Team_Lead: number | null;
  Assigned_To: number | null;
  Assigned_Person: string | null;
  Allocated_Date?: string | null;
  WorkflowStep_Entered_Date?: string | null;
  Last_Activity_Date?: string | null;
  SLA_Due_Date?: string | null;
}

export interface TicketAssignPayload {
  Ticket_Id: number;
  WorkflowStep_Id: number;
  Remarks?: string;
}

export interface TicketAssignResponse {
  Status: string;
  Message: string;
  Data: TicketAssignmentStateData;
}

export interface TicketAllocatePayload {
  Ticket_Id: number;
  Assigned_To: number;
  Remarks?: string;
}

export interface TicketAllocateResponse {
  Status: string;
  Message: string;
  Action: 'Allocated' | 'Reassigned' | string;
  Data: TicketAssignmentStateData;
}

export interface TicketEscalatePayload {
  Ticket_Id: number;
  EscalationRule_Id: number;
  Remarks: string;
}

export interface TicketEscalateResponse {
  Status: string;
  Message: string;
  Escalation_Details: {
    EscalationRule_Id: number;
    EscalationRule_Name: string;
    Escalation_Mode: string;
    From_Team: string;
    To_Team: string;
    From_Level: string;
    To_Level: string;
    Previous_Assignee: number | null;
    New_Assignee: number | null;
    Escalated_By: number | null;
    Escalated_Date?: string | null;
    Remarks: string;
  };
  Data: TicketAssignmentStateData;
}

export interface TicketAssignmentHistoryStepInfo {
  WorkflowStep_Id: number;
  Workflow_Name: string;
  Team_Id: number;
  Team_Name: string;
  Ticket_Level: string;
}

export interface TicketAssignmentHistoryEvent {
  Action: 'Assigned' | 'Allocated' | 'Reassigned' | 'Escalated' | string;
  Escalation_Mode?: string | null;
  EscalationRule_Id?: number | null;
  EscalationRule_Name?: string | null;
  From_User?: number | null;
  From_User_Name?: string | null;
  To_User?: number | null;
  To_User_Name?: string | null;
  From_WorkflowStep?: number | null;
  To_WorkflowStep?: number | null;
  From_WorkflowStep_Details?: TicketAssignmentHistoryStepInfo | null;
  To_WorkflowStep_Details?: TicketAssignmentHistoryStepInfo | null;
  From_Team_Id?: number | null;
  From_Team_Name?: string | null;
  To_Team_Id?: number | null;
  To_Team_Name?: string | null;
  Team_Id?: number | null;
  Team_Name?: string | null;
  Ticket_Level?: string | null;
  From_Ticket_Level?: string | null;
  To_Ticket_Level?: string | null;
  Previous_Status?: string | null;
  Current_Status?: string | null;
  Action_By?: number | null;
  Action_By_Name?: string | null;
  Action_Source?: string | null;
  Action_Date?: string | null;
  Remarks?: string | null;
}

export interface TicketAssignmentHistoryResponse {
  Status: string;
  Ticket_Id: number;
  TicketManagement_Id: string;
  Ticket_Status: string;
  Current_Assignment?: TicketAssignmentStateData | null;
  Summary: {
    Total_Actions: number;
    Assigned_Count: number;
    Allocated_Count: number;
    Reassigned_Count: number;
    Escalated_Count: number;
  };
  count: number;
  results: TicketAssignmentHistoryEvent[];
}

// ----------------------------------------------------------------------------
// HELPERS
// ----------------------------------------------------------------------------

function normalizePaginated<T>(res: any): PaginatedResponse<T> {
  const payload =
    res?.data && !Array.isArray(res?.data) && res?.data?.results ? res.data : res;
  if (Array.isArray(payload)) {
    return {
      count: payload.length,
      page: 1,
      next: null,
      previous: null,
      results: payload,
    };
  }
  const results: T[] = Array.isArray(payload?.results)
    ? payload.results
    : Array.isArray(payload?.data)
      ? payload.data
      : [];
  const count =
    typeof payload?.count === 'number'
      ? payload.count
      : typeof res?.count === 'number'
        ? res.count
        : results.length;
  return {
    count,
    page: typeof payload?.page === 'number' ? Number(payload.page) : undefined,
    page_size:
      typeof payload?.page_size === 'number' ? Number(payload.page_size) : undefined,
    next: payload?.next ?? null,
    previous: payload?.previous ?? null,
    results,
  };
}

function normalizeArray<T>(res: any): T[] {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.results)) return res.results;
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

function cleanParams(params?: Record<string, any>): Record<string, any> | undefined {
  if (!params) return undefined;
  const cleaned: Record<string, any> = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      cleaned[k] = typeof v === 'string' ? v.trim() : v;
    }
  });
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

function cleanFilterPayload<T extends Record<string, any>>(body: T): T {
  const cleaned: Record<string, any> = {
    page: typeof body.page === 'number' && body.page > 0 ? body.page : 1,
  };
  Object.entries(body).forEach(([k, v]) => {
    if (k === 'page') return;
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      cleaned[k] = typeof v === 'string' ? v.trim() : v;
    }
  });
  return cleaned as T;
}

export function extractWorkflowStepFilterId(
  step: TicketAssignmentWorkflowStepRecord
): number | null {
  return resolveFkId(step.Workflow_Id);
}

// ============================================================================
// RTK QUERY API SLICE
// ============================================================================

export const ticketAssignmentApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    // ------------------------------------------------------------------------
    // 0. ACCESS GROUPS (SINGLE SOURCE OF TRUTH FOR SUPPORT GROUP MEMBERSHIP)
    // ------------------------------------------------------------------------
    getAccessGroupsWithoutPagination: builder.query<AccessGroupRecord[], void>({
      query: () => ({
        url: 'superadmin/AccessGrouplistwithoutpaginaton/',
        method: 'GET',
      }),
      transformResponse: (res: any) => normalizeArray<AccessGroupRecord>(res),
    }),

    // ------------------------------------------------------------------------
    // 1. SUPPORT TEAM (5 ENDPOINTS)
    // ------------------------------------------------------------------------
    createSupportTeam: builder.mutation<SupportTeamRecord, CreateSupportTeamPayload>({
      query: (body) => ({
        url: 'superadmin/SupportTeamCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['SupportTeams']),
    }),

    getSupportTeamById: builder.query<SupportTeamRecord, number>({
      query: (id) => ({
        url: 'superadmin/SupportTeamCRUD/',
        method: 'GET',
        params: { id },
      }),
      providesTags: (_res, _err, id) => [{ type: 'SupportTeams', id }, 'SupportTeams'],
    }),

    updateSupportTeam: builder.mutation<SupportTeamRecord, UpdateSupportTeamPayload>({
      query: (body) => ({
        url: 'superadmin/SupportTeamCRUD/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, err, arg) =>
        err ? [] : [{ type: 'SupportTeams', id: arg.id }, 'SupportTeams'],
    }),

    patchSupportTeam: builder.mutation<SupportTeamRecord, UpdateSupportTeamPayload>({
      query: (body) => ({
        url: 'superadmin/SupportTeamCRUD/',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, err, arg) =>
        err ? [] : [{ type: 'SupportTeams', id: arg.id }, 'SupportTeams'],
    }),

    deleteSupportTeam: builder.mutation<any, number>({
      query: (id) => ({
        url: 'superadmin/SupportTeamCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: (_res, err, id) =>
        err ? [] : [{ type: 'SupportTeams', id }, 'SupportTeams'],
    }),

    getSupportTeamListWithPagination: builder.query<
      PaginatedResponse<SupportTeamRecord>,
      { page?: number; page_size?: number } | void
    >({
      query: (params) => ({
        url: 'superadmin/SupportTeamListwithPagination/',
        method: 'GET',
        params: cleanParams(params || undefined),
      }),
      transformResponse: (res: any) => normalizePaginated<SupportTeamRecord>(res),
      providesTags: ['SupportTeams'],
    }),

    searchSupportTeams: builder.query<
      PaginatedResponse<SupportTeamRecord>,
      { search: string; page?: number; page_size?: number }
    >({
      query: (params) => ({
        url: 'superadmin/SupportTeamSearch/',
        method: 'GET',
        params: cleanParams(params),
      }),
      transformResponse: (res: any) => normalizePaginated<SupportTeamRecord>(res),
      providesTags: ['SupportTeams'],
    }),

    getSupportTeamsWithoutPagination: builder.query<SupportTeamRecord[], void>({
      query: () => ({
        url: 'superadmin/SupportTeamlistwithoutpaginaton/',
        method: 'GET',
      }),
      transformResponse: (res: any) => normalizeArray<SupportTeamRecord>(res),
      providesTags: ['SupportTeams'],
    }),

    filterSupportTeams: builder.query<
      PaginatedResponse<SupportTeamRecord>,
      SupportTeamFilterPayload
    >({
      query: (body) => ({
        url: 'superadmin/SupportTeamFilter/',
        method: 'POST',
        body: cleanFilterPayload(body),
      }),
      transformResponse: (res: any) => normalizePaginated<SupportTeamRecord>(res),
      providesTags: ['SupportTeams'],
    }),

    // ------------------------------------------------------------------------
    // 2. ASSIGNMENT WORKFLOW (5 ENDPOINTS)
    // ------------------------------------------------------------------------
    createTicketWorkflow: builder.mutation<
      TicketAssignmentWorkflowRecord,
      CreateTicketAssignmentWorkflowPayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketAssignmentWorkflowCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['TicketWorkflows']),
    }),

    getTicketWorkflowById: builder.query<TicketAssignmentWorkflowRecord, number>({
      query: (id) => ({
        url: 'superadmin/TicketAssignmentWorkflowCRUD/',
        method: 'GET',
        params: { id },
      }),
      providesTags: (_res, _err, id) => [
        { type: 'TicketWorkflows', id },
        'TicketWorkflows',
      ],
    }),

    updateTicketWorkflow: builder.mutation<
      TicketAssignmentWorkflowRecord,
      UpdateTicketAssignmentWorkflowPayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketAssignmentWorkflowCRUD/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, err, arg) =>
        err ? [] : [{ type: 'TicketWorkflows', id: arg.id }, 'TicketWorkflows'],
    }),

    patchTicketWorkflow: builder.mutation<
      TicketAssignmentWorkflowRecord,
      UpdateTicketAssignmentWorkflowPayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketAssignmentWorkflowCRUD/',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, err, arg) =>
        err ? [] : [{ type: 'TicketWorkflows', id: arg.id }, 'TicketWorkflows'],
    }),

    deleteTicketWorkflow: builder.mutation<any, number>({
      query: (id) => ({
        url: 'superadmin/TicketAssignmentWorkflowCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: (_res, err, id) =>
        err ? [] : [{ type: 'TicketWorkflows', id }, 'TicketWorkflows'],
    }),

    getTicketWorkflowListWithPagination: builder.query<
      PaginatedResponse<TicketAssignmentWorkflowRecord>,
      { page?: number; page_size?: number } | void
    >({
      query: (params) => ({
        url: 'superadmin/TicketAssignmentWorkflowListwithPagination/',
        method: 'GET',
        params: cleanParams(params || undefined),
      }),
      transformResponse: (res: any) =>
        normalizePaginated<TicketAssignmentWorkflowRecord>(res),
      providesTags: ['TicketWorkflows'],
    }),

    searchTicketWorkflows: builder.query<
      PaginatedResponse<TicketAssignmentWorkflowRecord>,
      { search: string; page?: number; page_size?: number }
    >({
      query: (params) => ({
        url: 'superadmin/TicketAssignmentWorkflowSearch/',
        method: 'GET',
        params: cleanParams(params),
      }),
      transformResponse: (res: any) =>
        normalizePaginated<TicketAssignmentWorkflowRecord>(res),
      providesTags: ['TicketWorkflows'],
    }),

    getTicketWorkflowsWithoutPagination: builder.query<
      TicketAssignmentWorkflowRecord[],
      void
    >({
      query: () => ({
        url: 'superadmin/TicketAssignmentWorkflowlistwithoutpaginaton/',
        method: 'GET',
      }),
      transformResponse: (res: any) =>
        normalizeArray<TicketAssignmentWorkflowRecord>(res),
      providesTags: ['TicketWorkflows'],
    }),

    filterTicketWorkflows: builder.query<
      PaginatedResponse<TicketAssignmentWorkflowRecord>,
      TicketAssignmentWorkflowFilterPayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketAssignmentWorkflowFilter/',
        method: 'POST',
        body: cleanFilterPayload(body),
      }),
      transformResponse: (res: any) =>
        normalizePaginated<TicketAssignmentWorkflowRecord>(res),
      providesTags: ['TicketWorkflows'],
    }),

    // ------------------------------------------------------------------------
    // 3. ASSIGNMENT WORKFLOW STEP (3 ENDPOINTS)
    // ------------------------------------------------------------------------
    createTicketWorkflowStep: builder.mutation<
      TicketAssignmentWorkflowStepRecord,
      CreateTicketAssignmentWorkflowStepPayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketAssignmentWorkflowStepCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err) =>
        err ? [] : ['TicketWorkflowSteps', 'TicketWorkflows'],
    }),

    getTicketWorkflowStepById: builder.query<TicketAssignmentWorkflowStepRecord, number>({
      query: (id) => ({
        url: 'superadmin/TicketAssignmentWorkflowStepCRUD/',
        method: 'GET',
        params: { id },
      }),
      providesTags: (_res, _err, id) => [
        { type: 'TicketWorkflowSteps', id },
        'TicketWorkflowSteps',
      ],
    }),

    updateTicketWorkflowStep: builder.mutation<
      TicketAssignmentWorkflowStepRecord,
      UpdateTicketAssignmentWorkflowStepPayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketAssignmentWorkflowStepCRUD/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, err, arg) =>
        err
          ? []
          : [
              { type: 'TicketWorkflowSteps', id: arg.id },
              'TicketWorkflowSteps',
              'TicketWorkflows',
            ],
    }),

    patchTicketWorkflowStep: builder.mutation<
      TicketAssignmentWorkflowStepRecord,
      UpdateTicketAssignmentWorkflowStepPayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketAssignmentWorkflowStepCRUD/',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, err, arg) =>
        err
          ? []
          : [
              { type: 'TicketWorkflowSteps', id: arg.id },
              'TicketWorkflowSteps',
              'TicketWorkflows',
            ],
    }),

    deleteTicketWorkflowStep: builder.mutation<any, number>({
      query: (id) => ({
        url: 'superadmin/TicketAssignmentWorkflowStepCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: (_res, err, id) =>
        err
          ? []
          : [
              { type: 'TicketWorkflowSteps', id },
              'TicketWorkflowSteps',
              'TicketWorkflows',
            ],
    }),

    getTicketWorkflowStepListWithPagination: builder.query<
      PaginatedResponse<TicketAssignmentWorkflowStepRecord>,
      { page?: number; page_size?: number } | void
    >({
      query: (params) => ({
        url: 'superadmin/TicketAssignmentWorkflowStepListwithPagination/',
        method: 'GET',
        params: cleanParams(params || undefined),
      }),
      transformResponse: (res: any) =>
        normalizePaginated<TicketAssignmentWorkflowStepRecord>(res),
      providesTags: ['TicketWorkflowSteps'],
    }),

    getTicketWorkflowStepsWithoutPagination: builder.query<
      TicketAssignmentWorkflowStepRecord[],
      { Workflow_Id?: number } | void
    >({
      query: (params) => ({
        url: 'superadmin/TicketAssignmentWorkflowSteplistwithoutpaginaton/',
        method: 'GET',
        params: cleanParams(params || undefined),
      }),
      transformResponse: (res: any, _meta, arg) => {
        const list = normalizeArray<TicketAssignmentWorkflowStepRecord>(res);
        const filtered =
          arg && arg.Workflow_Id
            ? list.filter((s) => extractWorkflowStepFilterId(s) === arg.Workflow_Id)
            : list;
        return [...filtered].sort((a, b) => Number(a.Step_Order) - Number(b.Step_Order));
      },
      providesTags: ['TicketWorkflowSteps'],
    }),

    // ------------------------------------------------------------------------
    // 4. ASSIGNMENT RULE (5 ENDPOINTS)
    // ------------------------------------------------------------------------
    createTicketAssignmentRule: builder.mutation<
      TicketAssignmentRuleRecord,
      CreateTicketAssignmentRulePayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketAssignmentRuleCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['TicketAssignmentRules']),
    }),

    getTicketAssignmentRuleById: builder.query<TicketAssignmentRuleRecord, number>({
      query: (id) => ({
        url: 'superadmin/TicketAssignmentRuleCRUD/',
        method: 'GET',
        params: { id },
      }),
      providesTags: (_res, _err, id) => [
        { type: 'TicketAssignmentRules', id },
        'TicketAssignmentRules',
      ],
    }),

    updateTicketAssignmentRule: builder.mutation<
      TicketAssignmentRuleRecord,
      UpdateTicketAssignmentRulePayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketAssignmentRuleCRUD/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, err, arg) =>
        err
          ? []
          : [{ type: 'TicketAssignmentRules', id: arg.id }, 'TicketAssignmentRules'],
    }),

    patchTicketAssignmentRule: builder.mutation<
      TicketAssignmentRuleRecord,
      UpdateTicketAssignmentRulePayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketAssignmentRuleCRUD/',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, err, arg) =>
        err
          ? []
          : [{ type: 'TicketAssignmentRules', id: arg.id }, 'TicketAssignmentRules'],
    }),

    deleteTicketAssignmentRule: builder.mutation<any, number>({
      query: (id) => ({
        url: 'superadmin/TicketAssignmentRuleCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: (_res, err, id) =>
        err ? [] : [{ type: 'TicketAssignmentRules', id }, 'TicketAssignmentRules'],
    }),

    getTicketAssignmentRuleListWithPagination: builder.query<
      PaginatedResponse<TicketAssignmentRuleRecord>,
      { page?: number; page_size?: number } | void
    >({
      query: (params) => ({
        url: 'superadmin/TicketAssignmentRuleListwithPagination/',
        method: 'GET',
        params: cleanParams(params || undefined),
      }),
      transformResponse: (res: any) =>
        normalizePaginated<TicketAssignmentRuleRecord>(res),
      providesTags: ['TicketAssignmentRules'],
    }),

    searchTicketAssignmentRules: builder.query<
      PaginatedResponse<TicketAssignmentRuleRecord>,
      { search: string; page?: number; page_size?: number }
    >({
      query: (params) => ({
        url: 'superadmin/TicketAssignmentRuleSearch/',
        method: 'GET',
        params: cleanParams(params),
      }),
      transformResponse: (res: any) =>
        normalizePaginated<TicketAssignmentRuleRecord>(res),
      providesTags: ['TicketAssignmentRules'],
    }),

    getTicketAssignmentRulesWithoutPagination: builder.query<
      TicketAssignmentRuleRecord[],
      void
    >({
      query: () => ({
        url: 'superadmin/TicketAssignmentRulelistwithoutpaginaton/',
        method: 'GET',
      }),
      transformResponse: (res: any) =>
        normalizeArray<TicketAssignmentRuleRecord>(res),
      providesTags: ['TicketAssignmentRules'],
    }),

    filterTicketAssignmentRules: builder.query<
      PaginatedResponse<TicketAssignmentRuleRecord>,
      TicketAssignmentRuleFilterPayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketAssignmentRuleFilter/',
        method: 'POST',
        body: cleanFilterPayload(body),
      }),
      transformResponse: (res: any) =>
        normalizePaginated<TicketAssignmentRuleRecord>(res),
      providesTags: ['TicketAssignmentRules'],
    }),

    // ------------------------------------------------------------------------
    // 5. ESCALATION RULE (5 ENDPOINTS)
    // ------------------------------------------------------------------------
    createTicketEscalationRule: builder.mutation<
      TicketEscalationRuleRecord,
      CreateTicketEscalationRulePayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketEscalationRuleCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['TicketEscalationRules']),
    }),

    getTicketEscalationRuleById: builder.query<TicketEscalationRuleRecord, number>({
      query: (id) => ({
        url: 'superadmin/TicketEscalationRuleCRUD/',
        method: 'GET',
        params: { id },
      }),
      providesTags: (_res, _err, id) => [
        { type: 'TicketEscalationRules', id },
        'TicketEscalationRules',
      ],
    }),

    updateTicketEscalationRule: builder.mutation<
      TicketEscalationRuleRecord,
      UpdateTicketEscalationRulePayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketEscalationRuleCRUD/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, err, arg) =>
        err
          ? []
          : [{ type: 'TicketEscalationRules', id: arg.id }, 'TicketEscalationRules'],
    }),

    patchTicketEscalationRule: builder.mutation<
      TicketEscalationRuleRecord,
      UpdateTicketEscalationRulePayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketEscalationRuleCRUD/',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, err, arg) =>
        err
          ? []
          : [{ type: 'TicketEscalationRules', id: arg.id }, 'TicketEscalationRules'],
    }),

    deleteTicketEscalationRule: builder.mutation<any, number>({
      query: (id) => ({
        url: 'superadmin/TicketEscalationRuleCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: (_res, err, id) =>
        err ? [] : [{ type: 'TicketEscalationRules', id }, 'TicketEscalationRules'],
    }),

    getTicketEscalationRuleListWithPagination: builder.query<
      PaginatedResponse<TicketEscalationRuleRecord>,
      { page?: number; page_size?: number } | void
    >({
      query: (params) => ({
        url: 'superadmin/TicketEscalationRuleListwithPagination/',
        method: 'GET',
        params: cleanParams(params || undefined),
      }),
      transformResponse: (res: any) =>
        normalizePaginated<TicketEscalationRuleRecord>(res),
      providesTags: ['TicketEscalationRules'],
    }),

    searchTicketEscalationRules: builder.query<
      PaginatedResponse<TicketEscalationRuleRecord>,
      { search: string; page?: number; page_size?: number }
    >({
      query: (params) => ({
        url: 'superadmin/TicketEscalationRuleSearch/',
        method: 'GET',
        params: cleanParams(params),
      }),
      transformResponse: (res: any) =>
        normalizePaginated<TicketEscalationRuleRecord>(res),
      providesTags: ['TicketEscalationRules'],
    }),

    getTicketEscalationRulesWithoutPagination: builder.query<
      TicketEscalationRuleRecord[],
      void
    >({
      query: () => ({
        url: 'superadmin/TicketEscalationRulelistwithoutpaginaton/',
        method: 'GET',
      }),
      transformResponse: (res: any) =>
        normalizeArray<TicketEscalationRuleRecord>(res),
      providesTags: ['TicketEscalationRules'],
    }),

    filterTicketEscalationRules: builder.query<
      PaginatedResponse<TicketEscalationRuleRecord>,
      TicketEscalationRuleFilterPayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketEscalationRuleFilter/',
        method: 'POST',
        body: cleanFilterPayload(body),
      }),
      transformResponse: (res: any) =>
        normalizePaginated<TicketEscalationRuleRecord>(res),
      providesTags: ['TicketEscalationRules'],
    }),

    // ------------------------------------------------------------------------
    // 6. TICKET ASSIGNMENT & ALLOCATION (5 ENDPOINTS)
    // ------------------------------------------------------------------------
    previewTicketAssignmentRules: builder.query<
      TicketAssignmentRulePreviewResponse,
      { Ticket_Id: number }
    >({
      query: (body) => ({
        url: 'superadmin/TicketAssignmentRulePreview/',
        method: 'POST',
        body,
      }),
    }),

    getTicketEligibleTeams: builder.query<
      TicketEligibleTeamsResponse,
      { Ticket_Id: number; Workflow_Id?: number }
    >({
      query: (params) => ({
        url: 'superadmin/TicketEligibleTeams/',
        method: 'GET',
        params: cleanParams(params),
      }),
    }),

    getTicketEligibleTeamMembers: builder.query<
      TicketEligibleTeamMembersResponse,
      { Ticket_Id: number }
    >({
      query: (params) => ({
        url: 'superadmin/TicketEligibleTeamMembers/',
        method: 'GET',
        params: cleanParams(params),
      }),
    }),

    assignTicket: builder.mutation<TicketAssignResponse, TicketAssignPayload>({
      query: (body) => ({
        url: 'superadmin/TicketAssign/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err, arg) =>
        err
          ? []
          : [
              'Tickets',
              { type: 'Tickets', id: arg.Ticket_Id },
              'TicketAssignmentHistory',
              { type: 'TicketAssignmentHistory', id: arg.Ticket_Id },
            ],
    }),

    allocateTicket: builder.mutation<TicketAllocateResponse, TicketAllocatePayload>({
      query: (body) => ({
        url: 'superadmin/TicketAllocate/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err, arg) =>
        err
          ? []
          : [
              'Tickets',
              { type: 'Tickets', id: arg.Ticket_Id },
              'TicketAssignmentHistory',
              { type: 'TicketAssignmentHistory', id: arg.Ticket_Id },
            ],
    }),

    // ------------------------------------------------------------------------
    // 7. MANUAL ESCALATION & ASSIGNMENT HISTORY (2 ENDPOINTS)
    // ------------------------------------------------------------------------
    escalateTicket: builder.mutation<TicketEscalateResponse, TicketEscalatePayload>({
      query: (body) => ({
        url: 'superadmin/TicketEscalate/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err, arg) =>
        err
          ? []
          : [
              'Tickets',
              { type: 'Tickets', id: arg.Ticket_Id },
              'TicketAssignmentHistory',
              { type: 'TicketAssignmentHistory', id: arg.Ticket_Id },
            ],
    }),

    getTicketAssignmentHistory: builder.query<
      TicketAssignmentHistoryResponse,
      { Ticket_Id: number }
    >({
      query: (params) => ({
        url: 'superadmin/TicketAssignmentHistory/',
        method: 'GET',
        params: cleanParams(params),
      }),
      providesTags: (_res, _err, arg) => [
        { type: 'TicketAssignmentHistory', id: arg.Ticket_Id },
        'TicketAssignmentHistory',
      ],
    }),
  }),
});

export const {
  // Access Groups
  useGetAccessGroupsWithoutPaginationQuery,
  // Support Team
  useCreateSupportTeamMutation,
  useGetSupportTeamByIdQuery,
  useLazyGetSupportTeamByIdQuery,
  useUpdateSupportTeamMutation,
  usePatchSupportTeamMutation,
  useDeleteSupportTeamMutation,
  useGetSupportTeamListWithPaginationQuery,
  useSearchSupportTeamsQuery,
  useGetSupportTeamsWithoutPaginationQuery,
  useFilterSupportTeamsQuery,
  // Workflows
  useCreateTicketWorkflowMutation,
  useGetTicketWorkflowByIdQuery,
  useLazyGetTicketWorkflowByIdQuery,
  useUpdateTicketWorkflowMutation,
  usePatchTicketWorkflowMutation,
  useDeleteTicketWorkflowMutation,
  useGetTicketWorkflowListWithPaginationQuery,
  useSearchTicketWorkflowsQuery,
  useGetTicketWorkflowsWithoutPaginationQuery,
  useFilterTicketWorkflowsQuery,
  // Workflow Steps
  useCreateTicketWorkflowStepMutation,
  useGetTicketWorkflowStepByIdQuery,
  useUpdateTicketWorkflowStepMutation,
  usePatchTicketWorkflowStepMutation,
  useDeleteTicketWorkflowStepMutation,
  useGetTicketWorkflowStepListWithPaginationQuery,
  useGetTicketWorkflowStepsWithoutPaginationQuery,
  useLazyGetTicketWorkflowStepsWithoutPaginationQuery,
  // Assignment Rules
  useCreateTicketAssignmentRuleMutation,
  useGetTicketAssignmentRuleByIdQuery,
  useUpdateTicketAssignmentRuleMutation,
  usePatchTicketAssignmentRuleMutation,
  useDeleteTicketAssignmentRuleMutation,
  useGetTicketAssignmentRuleListWithPaginationQuery,
  useSearchTicketAssignmentRulesQuery,
  useGetTicketAssignmentRulesWithoutPaginationQuery,
  useFilterTicketAssignmentRulesQuery,
  // Escalation Rules
  useCreateTicketEscalationRuleMutation,
  useGetTicketEscalationRuleByIdQuery,
  useUpdateTicketEscalationRuleMutation,
  usePatchTicketEscalationRuleMutation,
  useDeleteTicketEscalationRuleMutation,
  useGetTicketEscalationRuleListWithPaginationQuery,
  useSearchTicketEscalationRulesQuery,
  useGetTicketEscalationRulesWithoutPaginationQuery,
  useFilterTicketEscalationRulesQuery,
  // Assignment, Allocation, Escalation, History
  usePreviewTicketAssignmentRulesQuery,
  useLazyPreviewTicketAssignmentRulesQuery,
  useGetTicketEligibleTeamsQuery,
  useLazyGetTicketEligibleTeamsQuery,
  useGetTicketEligibleTeamMembersQuery,
  useLazyGetTicketEligibleTeamMembersQuery,
  useAssignTicketMutation,
  useAllocateTicketMutation,
  useEscalateTicketMutation,
  useGetTicketAssignmentHistoryQuery,
  useLazyGetTicketAssignmentHistoryQuery,
} = ticketAssignmentApi;

