import { baseApi, normalizeApiUrl } from '../baseApi';
import { downloadSuperAdminExportCsv } from './exportCsvHelper';

// ============================================================================
// TICKET MANAGEMENT API — EXACT BACKEND CONTRACT
// Base endpoints under /<tenant>/superadmin/TicketManagement*
// ============================================================================

export type TicketManagementPriority =
  | 'P0-Critical'
  | 'P1-High'
  | 'P2-Medium'
  | 'P3-Low'
  | string;

export type TicketManagementStatus =
  | 'New'
  | 'Open'
  | 'In Progress'
  | 'Pending'
  | 'Testing'
  | 'Fixed'
  | 'Closed'
  | 'Escalated'
  | 'Reopen'
  | string;

export interface ExpandedUserRef {
  id: number;
  username?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  [key: string]: any;
}

export interface ExpandedOrgRef {
  id: number;
  Organization_Name?: string | null;
  Organization_Id?: string | null;
  Name?: string | null;
  [key: string]: any;
}

export interface TicketManagementRecord {
  id: number;
  TicketManagement_Id?: string | null;
  Organization_Id?: number | ExpandedOrgRef | null;
  Product_Id?: number | Record<string, any> | null;
  Product_Name?: string | null;
  Customer_Name?: string | null;
  Partner_Name?: string | null;
  Subject?: string | null;
  Related_Module?: string | null;
  Ticket_Description: string;
  Priority: TicketManagementPriority;
  Ticket_Status?: TicketManagementStatus | null;
  Type_Name?: string | null;
  Category?: string | null;
  Sub_Category?: string | null;
  Ticket_Level?: string | null;
  Impact?: string | null;
  Urgency?: string | null;
  Source?: string | null;
  Name?: string | null;
  Mail_Id?: string | null;
  Requester_Phone?: string | null;
  Requester_Department?: string | null;
  Requester_Location?: string | null;
  Order_Number?: string | null;
  Instance?: string | null;
  Team?: string | null;
  SLA?: string | null;
  Assigned_Person?: string | null;
  Assigned_To?: number | ExpandedUserRef | null;
  Backup_Assigned_To?: number | ExpandedUserRef | null;
  Current_WorkflowStep?: number | Record<string, any> | null;
  Workflow_Id?: number | null;
  Workflow_Name?: string | null;
  Team_Id?: number | null;
  Team_Lead?: number | ExpandedUserRef | null;
  Allocated_Date?: string | null;
  WorkflowStep_Entered_Date?: string | null;
  Last_Activity_Date?: string | null;
  SLA_Due_Date?: string | null;
  Assigned_History?: Record<string, any> | null;
  Created_By?: number | ExpandedUserRef | null;
  Updated_By?: number | ExpandedUserRef | null;
  Partner_Id?: number | Record<string, any> | null;
  PartnerTeamMember_Id?: number | Record<string, any> | null;
  Due_Date?: string | null;
  Start_Date?: string | null;
  Completion_Date?: string | null;
  Estimation_Hours?: string | number | null;
  Completion_Hours?: string | number | null;
  Closed_Hours?: string | number | null;
  Remarks?: string | null;
  Attachment?: Array<number | Record<string, any>> | null;
  File?: string | null;
  File_Name?: string | null;
  Is_Deleted?: boolean;
  Created_Date?: string | null;
  Updated_Date?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: any;
}

export interface CreateTicketManagementPayload {
  Organization_Id: number;
  Product_Id?: number | null;
  Product_Name?: string | null;
  Customer_Name?: string | null;
  Partner_Name?: string | null;
  Subject?: string | null;
  Related_Module?: string | null;
  Ticket_Description: string;
  Priority: TicketManagementPriority;
  Ticket_Status?: TicketManagementStatus | null;
  Type_Name?: string | null;
  Category?: string | null;
  Sub_Category?: string | null;
  Ticket_Level?: string | null;
  Impact?: string | null;
  Urgency?: string | null;
  Source?: string | null;
  Name?: string | null;
  Mail_Id?: string | null;
  Requester_Phone?: string | null;
  Requester_Department?: string | null;
  Requester_Location?: string | null;
  Order_Number?: string | null;
  Instance?: string | null;
  Team?: string | null;
  SLA?: string | null;
  Assigned_Person?: string | null;
  Assigned_To?: number | null;
  Backup_Assigned_To?: number | null;
  Created_By?: number | null;
  Partner_Id?: number | null;
  PartnerTeamMember_Id?: number | null;
  Due_Date?: string | null;
  Start_Date?: string | null;
  Completion_Date?: string | null;
  Estimation_Hours?: string | null;
  Completion_Hours?: string | null;
  Closed_Hours?: string | null;
  Remarks?: string | null;
  Attachment?: number[];
  File?: string;
  File_Name?: string;
}

export interface UpdateTicketManagementPayload
  extends Partial<CreateTicketManagementPayload> {
  id: number;
  Updated_By?: number | null;
}

export interface PaginatedTicketManagementResponse {
  count: number;
  page?: number;
  page_size?: number;
  next?: string | null;
  previous?: string | null;
  results: TicketManagementRecord[];
}

export interface TicketAssignedToListParams {
  Assigned_To?: number | string;
  Type_Name?: string;
  tab?: string;
  page?: number;
  page_size?: number;
}

export interface TicketCreatedByListParams {
  Created_By?: number | string;
  Assigned_To?: number | string;
  Type_Name?: string;
  tab?: string;
  page?: number;
  page_size?: number;
}

export interface TicketAssignedToSearchParams {
  search: string;
  Assigned_To?: number | string;
  Type_Name?: string;
  tab?: string;
  page?: number;
  page_size?: number;
}

export interface TicketCreatedBySearchParams {
  search: string;
  Created_By?: number | string;
  Type_Name?: string;
  tab?: string;
  page?: number;
  page_size?: number;
}

export interface TicketAssignedToFilterPayload {
  page: number;
  tab?: string;
  Assigned_To?: number | string;
  Type_Name?: string;
  TicketManagement_Id?: string;
  Related_Module?: string;
  Product_Id?: number | string;
  Category?: string;
  Name?: string;
  Ticket_Status?: string;
  Priority?: string;
}

export interface TicketCreatedByFilterPayload {
  page: number;
  tab?: string;
  Created_By?: number | string;
  Type_Name?: string;
  Assigned_To?: number | string;
  TicketManagement_Id?: string;
  Related_Module?: string;
  Product_Id?: number | string;
  Category?: string;
  Name?: string;
  Ticket_Status?: string;
  Priority?: string;
}

export interface TicketUserOption {
  id: number;
  name: string;
  username?: string;
  email?: string;
  is_active?: boolean;
  organizationId?: number | null;
}

export interface TicketAccountOption {
  id: number;
  Organization_Name: string;
  Contact_Name?: string;
  Mail?: string;
  Phone_Number?: string;
  Location?: string;
  City?: string;
}

export interface TicketProductCustomerOption {
  id: number;
  Account_Id?: string;
  Customer_Name: string;
  Organization_Name?: string;
  Contact_Name?: string;
  Mail?: string;
  Phone_Number?: string;
  Tenant_Id?: number | null;
}

export interface TicketModuleOption {
  id: number | string;
  name: string;
}

export interface TicketOrganizationOption {
  id: number;
  name: string;
}

export interface TicketPartnerOption {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  location?: string;
}

// ============================================================================
// NORMALIZERS & HELPERS
// ============================================================================

function normalizePaginatedTickets(res: any): PaginatedTicketManagementResponse {
  const payload = res?.data && !Array.isArray(res?.data) && res?.data?.results ? res.data : res;
  if (Array.isArray(payload)) {
    return {
      count: payload.length,
      page: 1,
      next: null,
      previous: null,
      results: payload,
    };
  }
  const results: TicketManagementRecord[] = Array.isArray(payload?.results)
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
    page: typeof payload?.page === 'number' ? payload.page : undefined,
    page_size: typeof payload?.page_size === 'number' ? payload.page_size : undefined,
    next: payload?.next ?? null,
    previous: payload?.previous ?? null,
    results,
  };
}

function sanitizeTicketFileFields<T extends { File?: string; File_Name?: string }>(payload: T): T {
  const cloned: Record<string, any> = { ...payload };
  // Never allow Backup_Assigned_To_id; always normalize to Django field Backup_Assigned_To (integer User ID)
  if ('Backup_Assigned_To_id' in cloned) {
    if (cloned.Backup_Assigned_To === undefined) {
      cloned.Backup_Assigned_To = cloned.Backup_Assigned_To_id;
    }
    delete cloned.Backup_Assigned_To_id;
  }
  if (cloned.Backup_Assigned_To !== undefined && cloned.Backup_Assigned_To !== null && cloned.Backup_Assigned_To !== '') {
    const parsedBackup = resolveFkId(cloned.Backup_Assigned_To);
    cloned.Backup_Assigned_To = parsedBackup;
  }
  const hasFile = Boolean(cloned.File && String(cloned.File).trim().length > 0);
  const hasFileName = Boolean(cloned.File_Name && String(cloned.File_Name).trim().length > 0);
  if (!hasFile || !hasFileName) {
    delete cloned.File;
    delete cloned.File_Name;
  } else if (cloned.File) {
    // Strip data URI prefix if present so backend receives clean base64
    const fileStr = String(cloned.File);
    const commaIdx = fileStr.indexOf('base64,');
    if (commaIdx !== -1) {
      cloned.File = fileStr.slice(commaIdx + 7);
    }
  }
  return cloned as T;
}

function sanitizeCreateTicketPayload(
  payload: CreateTicketManagementPayload
): CreateTicketManagementPayload {
  const sanitized = sanitizeTicketFileFields(payload) as Record<string, any>;
  // Never send TicketManagement_Id or id on POST — backend auto-generates TKM...
  delete sanitized.TicketManagement_Id;
  delete sanitized.id;
  return sanitized as CreateTicketManagementPayload;
}

function cleanQueryParams(params?: Record<string, any>): Record<string, any> | undefined {
  if (!params) return undefined;
  const cleaned: Record<string, any> = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      cleaned[k] = typeof v === 'string' ? v.trim() : v;
    }
  });
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

function cleanFilterBody<T extends Record<string, any>>(body: T): T {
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

export function resolveFkId(value: any): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'object' && value.id !== undefined) {
    const n = Number(value.id);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function resolveUserDisplayName(
  userRef: number | ExpandedUserRef | null | undefined,
  fallbackName?: string | null
): string {
  if (userRef && typeof userRef === 'object') {
    const full = [userRef.first_name, userRef.last_name].filter(Boolean).join(' ').trim();
    if (full) return full;
    if (userRef.username) return String(userRef.username);
    if (userRef.email) return String(userRef.email);
  }
  if (fallbackName && fallbackName.trim()) return fallbackName.trim();
  if (typeof userRef === 'number') return `User #${userRef}`;
  return 'Unassigned';
}

export function resolveOrganizationDisplayName(
  orgRef: number | ExpandedOrgRef | null | undefined,
  fallbackName?: string | null
): string {
  if (fallbackName && fallbackName.trim()) return fallbackName.trim();
  if (orgRef && typeof orgRef === 'object') {
    return (
      orgRef.Organization_Name ||
      orgRef.Name ||
      orgRef.Organization_Id ||
      `Org #${orgRef.id}`
    );
  }
  if (typeof orgRef === 'number') return `Org #${orgRef}`;
  return '—';
}

function isRawServerErrorText(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.includes('<!doctype') ||
    lower.includes('<html') ||
    lower.includes('traceback (most recent call last)') ||
    lower.includes('exception type:') ||
    lower.includes('programmingerror at') ||
    lower.includes('operationalerror at') ||
    lower.includes('django version:') ||
    lower.includes('request method:')
  );
}

function sanitizeErrorText(text: string, fallback: string, statusCode: number | null): string {
  const trimmed = text.trim();
  if (!trimmed || isRawServerErrorText(trimmed)) {
    return `${fallback}${statusCode ? ` (HTTP ${statusCode})` : ''}. Please try again.`;
  }
  return trimmed.length > 220 ? `${trimmed.slice(0, 217)}...` : trimmed;
}

export function extractTicketApiError(err: any, fallback = 'Request failed'): string {
  if (!err) return fallback;
  if (typeof err === 'string') return sanitizeErrorText(err, fallback, null);

  const statusCode =
    typeof err?.originalStatus === 'number'
      ? err.originalStatus
      : typeof err?.status === 'number'
        ? err.status
        : null;
  const serverFailureMessage = `${fallback}${statusCode ? ` (HTTP ${statusCode})` : ''}. Please try again.`;

  const data = err?.data;
  if (typeof data === 'string' && data.trim()) {
    return sanitizeErrorText(data, fallback, statusCode);
  }
  if (data && typeof data === 'object') {
    const direct =
      data.message ||
      data.Message ||
      data.error ||
      data.Error ||
      data.detail ||
      data.Detail;
    if (typeof direct === 'string' && direct.trim()) {
      return sanitizeErrorText(direct, fallback, statusCode);
    }
    // Collect serializer field validation errors
    const fieldMessages: string[] = [];
    Object.entries(data).forEach(([key, val]) => {
      if (key === 'status' || key === 'code') return;
      if (Array.isArray(val) && val.length > 0) {
        fieldMessages.push(`${key}: ${val.map(String).join(', ')}`);
      } else if (typeof val === 'string' && val.trim()) {
        fieldMessages.push(`${key}: ${val}`);
      }
    });
    if (fieldMessages.length > 0) {
      return sanitizeErrorText(fieldMessages.join(' | '), fallback, statusCode);
    }
  }
  if (err?.status === 'PARSING_ERROR' || (statusCode !== null && statusCode >= 500)) {
    return serverFailureMessage;
  }
  if (typeof err?.error === 'string' && err.error.trim()) {
    return sanitizeErrorText(err.error, fallback, statusCode);
  }
  if (typeof err?.message === 'string' && err.message.trim()) {
    return sanitizeErrorText(err.message, fallback, statusCode);
  }
  return serverFailureMessage;
}

export function resolveTicketFileUrl(filePath?: string | null): string | null {
  if (!filePath || typeof filePath !== 'string') return null;
  const trimmed = filePath.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
    return trimmed;
  }
  const baseHost = normalizeApiUrl().replace(/\/$/, '');
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${baseHost}${cleanPath}`;
}

export function extractTicketFileName(
  filePath?: string | null,
  explicitName?: string | null
): string {
  if (explicitName && explicitName.trim()) return explicitName.trim();
  if (!filePath || typeof filePath !== 'string') return 'Attached File';
  const withoutQuery = filePath.split('?')[0];
  const segment = withoutQuery.split('/').pop() || '';
  try {
    return decodeURIComponent(segment) || 'Attached File';
  } catch {
    return segment || 'Attached File';
  }
}

export function fileToBase64Payload(file: File): Promise<{ File: string; File_Name: string }> {
  return new Promise((resolve, reject) => {
    if (file.size === 0) {
      reject(new Error('Selected file is empty (0 bytes)'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64Idx = result.indexOf('base64,');
      const rawBase64 = base64Idx !== -1 ? result.slice(base64Idx + 7) : result;
      if (!rawBase64) {
        reject(new Error('Unable to read file contents'));
        return;
      }
      resolve({
        File: rawBase64,
        File_Name: file.name,
      });
    };
    reader.onerror = () => reject(new Error('Failed to read selected file'));
    reader.readAsDataURL(file);
  });
}

// ============================================================================
// RTK QUERY API SLICE
// ============================================================================

export interface UserFileUploadPayload {
  Organization_Id: number;
  FileName: string;
  File: string;
  Description?: string;
  Created_By?: number;
  Updated_By?: number;
}

export interface UserFileUploadResponse {
  id: number;
  FileID?: string;
  FileName: string;
  File?: string;
  Urls?: string;
}

export const ticketManagementApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    // 1A. Create Ticket (POST /superadmin/TicketManagementCRUD/)
    createTicketManagement: builder.mutation<
      TicketManagementRecord,
      CreateTicketManagementPayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketManagementCRUD/',
        method: 'POST',
        body: sanitizeCreateTicketPayload(body),
      }),
      transformResponse: (res: any): TicketManagementRecord => res?.data || res,
      invalidatesTags: (_res, error) => (error ? [] : ['Tickets']),
    }),

    // 1B. Get Single Ticket (GET /superadmin/TicketManagementCRUD/?id=<ticket_pk>)
    getTicketManagementById: builder.query<TicketManagementRecord, number>({
      query: (id) => ({
        url: 'superadmin/TicketManagementCRUD/',
        method: 'GET',
        params: { id },
      }),
      transformResponse: (res: any): TicketManagementRecord => res?.data || res,
      providesTags: (_res, _err, id) => [{ type: 'Tickets', id }, 'Tickets'],
    }),

    // 1C-1. Full Update (PUT /superadmin/TicketManagementCRUD/)
    updateTicketManagement: builder.mutation<
      TicketManagementRecord,
      UpdateTicketManagementPayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketManagementCRUD/',
        method: 'PUT',
        body: sanitizeTicketFileFields(body),
      }),
      transformResponse: (res: any): TicketManagementRecord => res?.data || res,
      invalidatesTags: (_res, error, arg) =>
        error ? [] : [{ type: 'Tickets', id: arg.id }, 'Tickets'],
    }),

    // 1C-2. Partial Update (PATCH /superadmin/TicketManagementCRUD/)
    patchTicketManagement: builder.mutation<
      TicketManagementRecord,
      UpdateTicketManagementPayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketManagementCRUD/',
        method: 'PATCH',
        body: sanitizeTicketFileFields(body),
      }),
      transformResponse: (res: any): TicketManagementRecord => res?.data || res,
      invalidatesTags: (_res, error, arg) =>
        error ? [] : [{ type: 'Tickets', id: arg.id }, 'Tickets'],
    }),

    // 1D. Soft Delete Ticket (DELETE /superadmin/TicketManagementCRUD/?id=<ticket_pk>)
    deleteTicketManagement: builder.mutation<any, number>({
      query: (id) => ({
        url: 'superadmin/TicketManagementCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: (_res, error, id) =>
        error ? [] : [{ type: 'Tickets', id }, 'Tickets'],
    }),

    // 2A. List Assigned To (GET /superadmin/TicketManagementAssignedToList/)
    getTicketManagementAssignedToList: builder.query<
      PaginatedTicketManagementResponse,
      TicketAssignedToListParams | void
    >({
      query: (params) => ({
        url: 'superadmin/TicketManagementAssignedToList/',
        method: 'GET',
        params: cleanQueryParams(params || undefined),
      }),
      transformResponse: normalizePaginatedTickets,
      providesTags: ['Tickets'],
    }),

    // 2B. List Created By (GET /superadmin/TicketManagementCreatedByList/)
    getTicketManagementCreatedByList: builder.query<
      PaginatedTicketManagementResponse,
      TicketCreatedByListParams | void
    >({
      query: (params) => ({
        url: 'superadmin/TicketManagementCreatedByList/',
        method: 'GET',
        params: cleanQueryParams(params || undefined),
      }),
      transformResponse: normalizePaginatedTickets,
      providesTags: ['Tickets'],
    }),

    // 3A. Search Assigned To (GET /superadmin/TicketManagementAssignedToSearch/)
    searchTicketManagementAssignedTo: builder.query<
      PaginatedTicketManagementResponse,
      TicketAssignedToSearchParams
    >({
      query: (params) => ({
        url: 'superadmin/TicketManagementAssignedToSearch/',
        method: 'GET',
        params: cleanQueryParams(params),
      }),
      transformResponse: normalizePaginatedTickets,
      providesTags: ['Tickets'],
    }),

    // 3B. Search Created By (GET /superadmin/TicketManagementCreatedBySearch/)
    searchTicketManagementCreatedBy: builder.query<
      PaginatedTicketManagementResponse,
      TicketCreatedBySearchParams
    >({
      query: (params) => ({
        url: 'superadmin/TicketManagementCreatedBySearch/',
        method: 'GET',
        params: cleanQueryParams(params),
      }),
      transformResponse: normalizePaginatedTickets,
      providesTags: ['Tickets'],
    }),

    // 4A. Filter Assigned To (POST /superadmin/TicketManagementAssignedToFilter/)
    filterTicketManagementAssignedTo: builder.query<
      PaginatedTicketManagementResponse,
      TicketAssignedToFilterPayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketManagementAssignedToFilter/',
        method: 'POST',
        body: cleanFilterBody(body),
      }),
      transformResponse: normalizePaginatedTickets,
      providesTags: ['Tickets'],
    }),

    // 4B. Filter Created By (POST /superadmin/TicketManagementCreatedByFilter/)
    filterTicketManagementCreatedBy: builder.query<
      PaginatedTicketManagementResponse,
      TicketCreatedByFilterPayload
    >({
      query: (body) => ({
        url: 'superadmin/TicketManagementCreatedByFilter/',
        method: 'POST',
        body: cleanFilterBody(body),
      }),
      transformResponse: normalizePaginatedTickets,
      providesTags: ['Tickets'],
    }),

    // Supporting Live Lookups (Zero Mock Fallbacks)
    getTicketSupportUsers: builder.query<TicketUserOption[], void>({
      query: () => ({
        url: 'useradmin/UsersList/',
        method: 'GET',
      }),
      transformResponse: (res: any): TicketUserOption[] => {
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.results)
            ? res.results
            : Array.isArray(res?.data)
              ? res.data
              : [];
        return list
          .map((u: any) => {
            const fullName =
              [u.first_name, u.last_name].filter(Boolean).join(' ').trim() ||
              u.Contact_Name ||
              u.username ||
              u.email ||
              '';
            const id = Number(u.id);
            if (!Number.isFinite(id) || id <= 0 || !fullName) return null;
            return {
              id,
              name: fullName,
              username: u.username,
              email: u.email,
              ...(typeof u.is_active === 'boolean' ? { is_active: u.is_active } : {}),
              ...(u.Organization_Id !== undefined && u.Organization_Id !== null
                ? { organizationId: resolveFkId(u.Organization_Id) }
                : {}),
            };
          })
          .filter(Boolean) as TicketUserOption[];
      },
    }),

    getTicketCustomerAccounts: builder.query<TicketAccountOption[], void>({
      query: () => ({
        url: 'superadmin/AccountFullList/',
        method: 'GET',
        params: { Is_Deleted: 'False' },
      }),
      transformResponse: (res: any): TicketAccountOption[] => {
        const raw = res?.data || res?.results || res;
        const list = Array.isArray(raw) ? raw : [];
        return list
          .map((acc: any) => ({
            id: Number(acc.id),
            Organization_Name: acc.Organization_Name || acc.company_name || acc.name || '',
            Contact_Name: acc.Contact_Name || '',
            Mail: acc.Mail || '',
            Phone_Number: acc.Phone_Number || '',
            Location: acc.Location || acc.City || '',
            City: acc.City || '',
          }))
          .filter((a: TicketAccountOption) => Boolean(a.Organization_Name));
      },
      providesTags: ['Accounts'],
    }),

    getTicketModulesDropdown: builder.query<TicketModuleOption[], void>({
      query: () => ({
        url: 'superadmin/ProductMasterdropdownlist/',
        method: 'GET',
      }),
      transformResponse: (res: any): TicketModuleOption[] => {
        const raw = res?.data || res?.results || res;
        const list = Array.isArray(raw) ? raw : [];
        return list
          .map((p: any) => ({
            id: p.id,
            name: String(p.Product_Name || p.name || '').trim(),
          }))
          .filter((p: TicketModuleOption) => Boolean(p.name));
      },
      providesTags: ['ProductMasters'],
    }),

    getTicketOrganizations: builder.query<TicketOrganizationOption[], void>({
      query: () => ({
        url: 'useradmin/CRMorganizationCRUD/',
        method: 'GET',
      }),
      transformResponse: (res: any): TicketOrganizationOption[] => {
        const raw = res?.data || res?.results || res;
        const list = Array.isArray(raw)
          ? raw
          : raw && typeof raw === 'object' && raw.id
            ? [raw]
            : [];
        return list
          .map((o: any) => ({
            id: Number(o.id),
            name: String(o.Organization_Name || o.Name || `Organization #${o.id}`).trim(),
          }))
          .filter((o: TicketOrganizationOption) => Number.isFinite(o.id) && o.id > 0);
      },
    }),

    getTicketPartners: builder.query<
      TicketPartnerOption[],
      { Product_Id?: number | string; product?: string } | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params && typeof params === 'object') {
          if (params.Product_Id !== undefined && params.Product_Id !== '') {
            qs.set('Product_Id', String(params.Product_Id));
          }
          if (params.product) {
            qs.set('product', params.product);
          }
        }
        const s = qs.toString();
        return {
          url: s
            ? `partner/PartnerWithoutPagination/?${s}`
            : 'partner/PartnerWithoutPagination/',
          method: 'GET',
        };
      },
      transformResponse: (res: any): TicketPartnerOption[] => {
        const raw = res?.data || res?.results || res;
        const list = Array.isArray(raw) ? raw : [];
        return list
          .map((p: any) => {
            const id = Number(p.id);
            const name = String(
              p.Trade_Name || p.Legal_Name || p.Primary_Contact_Name || ''
            ).trim();
            if (!Number.isFinite(id) || id <= 0 || !name) return null;
            return {
              id,
              name,
              email: p.Primary_Email || '',
              phone: p.Primary_Phone || '',
              location: p.City || p.Country || '',
            };
          })
          .filter(Boolean) as TicketPartnerOption[];
      },
    }),

    getTicketManagementDashboard: builder.query<
      {
        Total_Tickets: number;
        My_Tickets: number;
        Assigned_To_Me: number;
        Open: number;
        In_Progress: number;
        On_Hold: number;
        Resolved: number;
        Closed: number;
        Testing: number;
        Escalated: number;
        Unassigned?: number;
        Awaiting_Allocation?: number;
        Allocated?: number;
      },
      Record<string, any> | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params && typeof params === 'object') {
          Object.entries(params).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') {
              qs.set(k, String(v));
            }
          });
        }
        const s = qs.toString();
        return s
          ? `superadmin/TicketManagementDashboard/?${s}`
          : 'superadmin/TicketManagementDashboard/';
      },
      providesTags: ['Tickets'],
    }),

    // Customers who purchased/subscribed to a selected Product_Id
    getTicketProductCustomers: builder.query<
      TicketProductCustomerOption[],
      { Product_Id: number | string }
    >({
      query: ({ Product_Id }) => ({
        url: 'superadmin/TicketProductCustomers/',
        method: 'GET',
        params: { Product_Id },
      }),
      transformResponse: (res: any): TicketProductCustomerOption[] => {
        const raw = res?.data || res?.results || res;
        return Array.isArray(raw) ? raw : [];
      },
      providesTags: ['Accounts', 'Subscriptions'],
    }),

    // Upload Attachment via UserFilesandUrlsCRUD (returns ID for TicketManagement.Attachment[])
    uploadUserFileAndUrl: builder.mutation<
      UserFileUploadResponse,
      UserFileUploadPayload
    >({
      query: (body) => ({
        url: 'superadmin/UserFilesandUrlsCRUD/',
        method: 'POST',
        body,
      }),
      transformResponse: (res: any): UserFileUploadResponse => res?.data || res,
    }),
  }),
});

export const downloadTicketManagementExportCsv = (
  params?: Record<string, any>,
  filenamePrefix = 'ticket_management_export',
): Promise<boolean> =>
  downloadSuperAdminExportCsv({
    endpoint: 'TicketManagementExport/',
    query: params,
    defaultFilename: `${filenamePrefix}-${new Date().toISOString().split('T')[0]}.csv`,
  });

export const {
  useCreateTicketManagementMutation,
  useGetTicketManagementByIdQuery,
  useLazyGetTicketManagementByIdQuery,
  useUpdateTicketManagementMutation,
  usePatchTicketManagementMutation,
  useDeleteTicketManagementMutation,
  useGetTicketManagementAssignedToListQuery,
  useGetTicketManagementCreatedByListQuery,
  useSearchTicketManagementAssignedToQuery,
  useSearchTicketManagementCreatedByQuery,
  useFilterTicketManagementAssignedToQuery,
  useFilterTicketManagementCreatedByQuery,
  useGetTicketSupportUsersQuery,
  useGetTicketCustomerAccountsQuery,
  useGetTicketProductCustomersQuery,
  useGetTicketModulesDropdownQuery,
  useGetTicketOrganizationsQuery,
  useGetTicketPartnersQuery,
  useGetTicketManagementDashboardQuery,
  useUploadUserFileAndUrlMutation,
} = ticketManagementApi;
