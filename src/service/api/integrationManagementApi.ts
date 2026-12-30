import { baseApi } from '../baseApi';
import { downloadSuperAdminExportCsv } from './exportCsvHelper';

// --------------------------------------------------
// TYPES
// --------------------------------------------------

export interface PageResult<T> {
  results: T[];
  count: number;
  next?: string | null;
  previous?: string | null;
}

export interface IntegrationCategoryRecord {
  id: number;
  Category_Id: string;
  Organization_Id: number | null;
  Category_Name: string;
  Category_Code: string | null;
  Description: string | null;
  Is_Active: boolean;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
  Updated_By: number | null;
  Updated_Date: string | null;
}

export type IntegrationProtocol = 'REST API' | 'SMTP' | 'OAuth2' | 'GraphQL' | 'Webhook';
export type IntegrationStatus = 'Connected' | 'Disconnected' | 'Disabled' | 'Error';

export interface IntegrationProviderRecord {
  id: number;
  Integration_Id: string;
  Organization_Id: number | null;
  Category_Id: number | null;
  Provider_Name: string;
  Provider_Code: string | null;
  Protocol: IntegrationProtocol | string;
  Version: string | null;
  Description: string | null;
  Status: IntegrationStatus | string;
  Last_Sync_At: string | null;
  Last_Tested_At: string | null;
  Last_Test_Message: string | null;
  Webhook_URL: string | null;
  Sync_Settings: Record<string, unknown>;
  Is_Active: boolean;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
  Updated_By: number | null;
  Updated_Date: string | null;
}

export interface IntegrationTestConnectionResponse {
  success: boolean;
  message: string;
  Request_Id?: string;
  provider?: IntegrationProviderRecord;
}

export interface IntegrationCredentialRecord {
  id: number;
  Credential_Id: string;
  Organization_Id: number | null;
  Integration_Id: number;
  App_Id: string | null;
  Phone_Instance_Id: string | null;
  Waba_Id?: string | null;
  Access_Token: string | null;
  Verify_Token: string | null;
  Api_Key: string | null;
  Api_Secret: string | null;
  Extra_Config: Record<string, unknown>;
  Is_Active: boolean;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
  Updated_By: number | null;
  Updated_Date: string | null;
}

export interface IntegrationLogRecord {
  id: number;
  Log_Id: string;
  Organization_Id: number | null;
  Integration_Id: number | null;
  Request_Id: string | null;
  Integration_Name: string | null;
  Log_Type: 'API Call' | 'Webhook' | 'Sync' | 'Connection Test' | 'Auth' | string;
  Endpoint_Or_Event: string | null;
  Method: string | null;
  Status: 'Success' | 'Failed' | 'In Progress' | string;
  Response_Time_Ms: number | null;
  Message: string | null;
  Request_Metadata: Record<string, unknown>;
  Response_Metadata: Record<string, unknown>;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
}

export interface IntegrationLogsSummaryKpi {
  status: boolean;
  total_requests: number;
  successful: number;
  success_rate: number;
  failed: number;
  failed_rate: number;
  in_progress: number;
  in_progress_rate: number;
  avg_response_time_ms?: number;
  api_key_requests_total?: number;
  api_key_requests_failed?: number;
  api_key_rate_limited?: number;
}

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function toPage<T>(raw: unknown): PageResult<T> {
  const payload =
    raw && typeof raw === 'object' && 'data' in raw && (raw as { data?: unknown }).data !== undefined
      ? (raw as { data: unknown }).data
      : raw;
  if (Array.isArray(payload)) {
    return { results: payload as T[], count: payload.length, next: null, previous: null };
  }
  const obj = payload as Partial<PageResult<T>> | undefined;
  const results = Array.isArray(obj?.results) ? obj.results : [];
  return {
    results,
    count: typeof obj?.count === 'number' ? obj.count : results.length,
    next: obj?.next ?? null,
    previous: obj?.previous ?? null,
  };
}

function toArray<T>(raw: unknown): T[] {
  const payload =
    raw && typeof raw === 'object' && 'data' in raw && (raw as { data?: unknown }).data !== undefined
      ? (raw as { data: unknown }).data
      : raw;
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === 'object' && Array.isArray((payload as { results?: unknown }).results)) {
    return (payload as { results: T[] }).results;
  }
  return [];
}

function cleanParams(params?: Record<string, unknown>): Record<string, string | number> | undefined {
  if (!params) return undefined;
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      out[k] = typeof v === 'string' || typeof v === 'number' ? v : String(v);
    }
  }
  return Object.keys(out).length ? out : undefined;
}

// --------------------------------------------------
// RTK QUERY API — ALL 26 INTEGRATION PHASE 1 ENDPOINTS
// --------------------------------------------------

export const integrationManagementApi = baseApi
  .enhanceEndpoints({
    addTagTypes: [
      'IntegrationCategory',
      'IntegrationProvider',
      'IntegrationCredential',
      'IntegrationLog',
    ],
  })
  .injectEndpoints({
    endpoints: (builder) => ({
      // ============================================================
      // 1. IntegrationCategory (6 endpoints)
      // ============================================================
      intCategoryList: builder.query<PageResult<IntegrationCategoryRecord>, { page?: number; page_size?: number } | void>({
        query: (params) => ({
          url: 'superadmin/IntegrationCategoryListwithPagination/',
          params: cleanParams(params || { page: 1 }),
        }),
        transformResponse: (r: unknown) => toPage<IntegrationCategoryRecord>(r),
        providesTags: ['IntegrationCategory'],
      }),
      intCategorySearch: builder.query<PageResult<IntegrationCategoryRecord>, { search: string; page?: number }>({
        query: (params) => ({
          url: 'superadmin/IntegrationCategorySearch/',
          params: cleanParams(params),
        }),
        transformResponse: (r: unknown) => toPage<IntegrationCategoryRecord>(r),
        providesTags: ['IntegrationCategory'],
      }),
      intCategoryWithoutPagination: builder.query<IntegrationCategoryRecord[], void>({
        query: () => 'superadmin/IntegrationCategorylistwithoutpaginaton/',
        transformResponse: (r: unknown) => toArray<IntegrationCategoryRecord>(r),
        providesTags: ['IntegrationCategory'],
      }),
      intCategoryFilter: builder.query<PageResult<IntegrationCategoryRecord>, Record<string, unknown>>({
        query: (body) => ({
          url: 'superadmin/IntegrationCategoryFilter/',
          method: 'POST',
          body,
        }),
        transformResponse: (r: unknown) => toPage<IntegrationCategoryRecord>(r),
        providesTags: ['IntegrationCategory'],
      }),
      intCategoryGet: builder.query<IntegrationCategoryRecord, number>({
        query: (id) => ({ url: 'superadmin/IntegrationCategoryCRUD/', params: { id } }),
        providesTags: ['IntegrationCategory'],
      }),
      intCategoryCreate: builder.mutation<IntegrationCategoryRecord, Partial<IntegrationCategoryRecord>>({
        query: (body) => ({ url: 'superadmin/IntegrationCategoryCRUD/', method: 'POST', body }),
        invalidatesTags: ['IntegrationCategory'],
      }),
      intCategoryUpdate: builder.mutation<IntegrationCategoryRecord, Partial<IntegrationCategoryRecord> & { id: number }>({
        query: (body) => ({ url: 'superadmin/IntegrationCategoryCRUD/', method: 'PATCH', body }),
        invalidatesTags: ['IntegrationCategory'],
      }),
      intCategoryDelete: builder.mutation<unknown, number>({
        query: (id) => ({ url: 'superadmin/IntegrationCategoryCRUD/', method: 'DELETE', params: { id } }),
        invalidatesTags: ['IntegrationCategory'],
      }),

      // ============================================================
      // 2. IntegrationProvider (8 endpoints)
      // ============================================================
      intProviderList: builder.query<PageResult<IntegrationProviderRecord>, { page?: number; page_size?: number } | void>({
        query: (params) => ({
          url: 'superadmin/IntegrationProviderListwithPagination/',
          params: cleanParams(params || { page: 1 }),
        }),
        transformResponse: (r: unknown) => toPage<IntegrationProviderRecord>(r),
        providesTags: ['IntegrationProvider'],
      }),
      intProviderSearch: builder.query<PageResult<IntegrationProviderRecord>, { search: string; page?: number }>({
        query: (params) => ({
          url: 'superadmin/IntegrationProviderSearch/',
          params: cleanParams(params),
        }),
        transformResponse: (r: unknown) => toPage<IntegrationProviderRecord>(r),
        providesTags: ['IntegrationProvider'],
      }),
      intProviderWithoutPagination: builder.query<IntegrationProviderRecord[], void>({
        query: () => 'superadmin/IntegrationProviderlistwithoutpaginaton/',
        transformResponse: (r: unknown) => toArray<IntegrationProviderRecord>(r),
        providesTags: ['IntegrationProvider'],
      }),
      intProviderFilter: builder.query<PageResult<IntegrationProviderRecord>, Record<string, unknown>>({
        query: (body) => ({
          url: 'superadmin/IntegrationProviderFilter/',
          method: 'POST',
          body,
        }),
        transformResponse: (r: unknown) => toPage<IntegrationProviderRecord>(r),
        providesTags: ['IntegrationProvider'],
      }),
      intProviderGet: builder.query<IntegrationProviderRecord, number>({
        query: (id) => ({ url: 'superadmin/IntegrationProviderCRUD/', params: { id } }),
        providesTags: ['IntegrationProvider'],
      }),
      intProviderCreate: builder.mutation<IntegrationProviderRecord, Partial<IntegrationProviderRecord>>({
        query: (body) => ({ url: 'superadmin/IntegrationProviderCRUD/', method: 'POST', body }),
        invalidatesTags: ['IntegrationProvider'],
      }),
      intProviderUpdate: builder.mutation<IntegrationProviderRecord, Partial<IntegrationProviderRecord> & { id: number }>({
        query: (body) => ({ url: 'superadmin/IntegrationProviderCRUD/', method: 'PATCH', body }),
        invalidatesTags: ['IntegrationProvider'],
      }),
      intProviderDelete: builder.mutation<unknown, number>({
        query: (id) => ({ url: 'superadmin/IntegrationProviderCRUD/', method: 'DELETE', params: { id } }),
        invalidatesTags: ['IntegrationProvider', 'IntegrationCredential'],
      }),
      intProviderTestConnection: builder.mutation<
        IntegrationTestConnectionResponse,
        { id: number }
      >({
        query: (body) => ({
          url: 'superadmin/IntegrationProviderTestConnection/',
          method: 'POST',
          body,
        }),
        invalidatesTags: ['IntegrationProvider', 'IntegrationLog'],
      }),
      intProviderToggleStatus: builder.mutation<
        IntegrationProviderRecord,
        { id: number; Is_Active: boolean; confirm?: boolean }
      >({
        query: (body) => ({
          url: 'superadmin/IntegrationProviderToggleStatus/',
          method: 'POST',
          body,
        }),
        invalidatesTags: ['IntegrationProvider', 'IntegrationLog'],
      }),

      // ============================================================
      // 3. IntegrationCredential (5 endpoints)
      // ============================================================
      intCredentialList: builder.query<PageResult<IntegrationCredentialRecord>, { page?: number; page_size?: number } | void>({
        query: (params) => ({
          url: 'superadmin/IntegrationCredentialListwithPagination/',
          params: cleanParams(params || { page: 1 }),
        }),
        transformResponse: (r: unknown) => toPage<IntegrationCredentialRecord>(r),
        providesTags: ['IntegrationCredential'],
      }),
      intCredentialSearch: builder.query<PageResult<IntegrationCredentialRecord>, { search: string; page?: number }>({
        query: (params) => ({
          url: 'superadmin/IntegrationCredentialSearch/',
          params: cleanParams(params),
        }),
        transformResponse: (r: unknown) => toPage<IntegrationCredentialRecord>(r),
        providesTags: ['IntegrationCredential'],
      }),
      intCredentialWithoutPagination: builder.query<IntegrationCredentialRecord[], void>({
        query: () => 'superadmin/IntegrationCredentiallistwithoutpaginaton/',
        transformResponse: (r: unknown) => toArray<IntegrationCredentialRecord>(r),
        providesTags: ['IntegrationCredential'],
      }),
      intCredentialFilter: builder.query<PageResult<IntegrationCredentialRecord>, Record<string, unknown>>({
        query: (body) => ({
          url: 'superadmin/IntegrationCredentialFilter/',
          method: 'POST',
          body,
        }),
        transformResponse: (r: unknown) => toPage<IntegrationCredentialRecord>(r),
        providesTags: ['IntegrationCredential'],
      }),
      intCredentialGet: builder.query<IntegrationCredentialRecord, number>({
        query: (id) => ({ url: 'superadmin/IntegrationCredentialCRUD/', params: { id } }),
        providesTags: ['IntegrationCredential'],
      }),
      intCredentialCreate: builder.mutation<IntegrationCredentialRecord, Partial<IntegrationCredentialRecord>>({
        query: (body) => ({ url: 'superadmin/IntegrationCredentialCRUD/', method: 'POST', body }),
        invalidatesTags: ['IntegrationCredential', 'IntegrationProvider'],
      }),
      intCredentialUpdate: builder.mutation<IntegrationCredentialRecord, Partial<IntegrationCredentialRecord> & { id: number }>({
        query: (body) => ({ url: 'superadmin/IntegrationCredentialCRUD/', method: 'PATCH', body }),
        invalidatesTags: ['IntegrationCredential', 'IntegrationProvider'],
      }),
      intCredentialDelete: builder.mutation<unknown, number>({
        query: (id) => ({ url: 'superadmin/IntegrationCredentialCRUD/', method: 'DELETE', params: { id } }),
        invalidatesTags: ['IntegrationCredential', 'IntegrationProvider'],
      }),

      // ============================================================
      // 4. IntegrationLog (7 endpoints)
      // ============================================================
      intLogList: builder.query<PageResult<IntegrationLogRecord>, { page?: number; page_size?: number } | void>({
        query: (params) => ({
          url: 'superadmin/IntegrationLogListwithPagination/',
          params: cleanParams(params || { page: 1 }),
        }),
        transformResponse: (r: unknown) => toPage<IntegrationLogRecord>(r),
        providesTags: ['IntegrationLog'],
      }),
      intLogSearch: builder.query<PageResult<IntegrationLogRecord>, { search: string; page?: number }>({
        query: (params) => ({
          url: 'superadmin/IntegrationLogSearch/',
          params: cleanParams(params),
        }),
        transformResponse: (r: unknown) => toPage<IntegrationLogRecord>(r),
        providesTags: ['IntegrationLog'],
      }),
      intLogWithoutPagination: builder.query<IntegrationLogRecord[], void>({
        query: () => 'superadmin/IntegrationLoglistwithoutpaginaton/',
        transformResponse: (r: unknown) => toArray<IntegrationLogRecord>(r),
        providesTags: ['IntegrationLog'],
      }),
      intLogFilter: builder.query<PageResult<IntegrationLogRecord>, Record<string, unknown>>({
        query: (body) => ({
          url: 'superadmin/IntegrationLogFilter/',
          method: 'POST',
          body,
        }),
        transformResponse: (r: unknown) => toPage<IntegrationLogRecord>(r),
        providesTags: ['IntegrationLog'],
      }),
      intLogGet: builder.query<IntegrationLogRecord, number>({
        query: (id) => ({ url: 'superadmin/IntegrationLogCRUD/', params: { id } }),
        providesTags: ['IntegrationLog'],
      }),
      intLogCreate: builder.mutation<IntegrationLogRecord, Partial<IntegrationLogRecord>>({
        query: (body) => ({ url: 'superadmin/IntegrationLogCRUD/', method: 'POST', body }),
        invalidatesTags: ['IntegrationLog'],
      }),
      intLogDelete: builder.mutation<unknown, number>({
        query: (id) => ({ url: 'superadmin/IntegrationLogCRUD/', method: 'DELETE', params: { id } }),
        invalidatesTags: ['IntegrationLog'],
      }),
      intLogsSummaryKpi: builder.query<
        IntegrationLogsSummaryKpi,
        { Log_Type?: string; Integration_Id?: number; fromdate?: string; todate?: string } | void
      >({
        query: (params) => ({
          url: 'superadmin/IntegrationLogsSummaryKPI/',
          params: cleanParams(params || undefined),
        }),
        providesTags: ['IntegrationLog'],
      }),
    }),
    overrideExisting: false,
  });

// --------------------------------------------------
// CSV EXPORT HELPERS (3 export endpoints)
// --------------------------------------------------

export const exportIntegrationCategoriesCsv = () =>
  downloadSuperAdminExportCsv({
    endpoint: 'superadmin/IntegrationCategoryExport/',
    defaultFilename: 'integration-categories.csv',
  });

export const exportIntegrationProvidersCsv = () =>
  downloadSuperAdminExportCsv({
    endpoint: 'superadmin/IntegrationProviderExport/',
    defaultFilename: 'integration-providers.csv',
  });

export const exportIntegrationLogsCsv = () =>
  downloadSuperAdminExportCsv({
    endpoint: 'superadmin/IntegrationLogExport/',
    defaultFilename: 'integration-logs.csv',
  });

export const {
  // IntegrationCategory
  useIntCategoryListQuery,
  useIntCategorySearchQuery,
  useIntCategoryWithoutPaginationQuery,
  useIntCategoryFilterQuery,
  useIntCategoryGetQuery,
  useIntCategoryCreateMutation,
  useIntCategoryUpdateMutation,
  useIntCategoryDeleteMutation,
  // IntegrationProvider
  useIntProviderListQuery,
  useIntProviderSearchQuery,
  useIntProviderWithoutPaginationQuery,
  useIntProviderFilterQuery,
  useIntProviderGetQuery,
  useIntProviderCreateMutation,
  useIntProviderUpdateMutation,
  useIntProviderDeleteMutation,
  useIntProviderTestConnectionMutation,
  useIntProviderToggleStatusMutation,
  // IntegrationCredential
  useIntCredentialListQuery,
  useIntCredentialSearchQuery,
  useIntCredentialWithoutPaginationQuery,
  useIntCredentialFilterQuery,
  useIntCredentialGetQuery,
  useIntCredentialCreateMutation,
  useIntCredentialUpdateMutation,
  useIntCredentialDeleteMutation,
  // IntegrationLog
  useIntLogListQuery,
  useIntLogSearchQuery,
  useIntLogWithoutPaginationQuery,
  useIntLogFilterQuery,
  useIntLogGetQuery,
  useIntLogCreateMutation,
  useIntLogDeleteMutation,
  useIntLogsSummaryKpiQuery,
} = integrationManagementApi;
