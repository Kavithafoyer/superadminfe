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

export interface ThirdPartyConnectorRecord {
  id: number;
  Connector_Id: string;
  Organization_Id: number | null;
  Provider_Id: number | null;
  Connector_Name: string;
  Connector_Code: string | null;
  Category: string | null;
  Description: string | null;
  Client_Id: string | null;
  Client_Secret: string | null;
  Admin_Email: string | null;
  Redirect_URI: string | null;
  Sync_Modules: string[];
  Scopes: string[];
  Sync_Settings: Record<string, unknown>;
  Advanced_Settings: Record<string, unknown>;
  OAuth_Access_Token: string | null;
  OAuth_Refresh_Token: string | null;
  Token_Expires_At: string | null;
  Status: 'Connected' | 'Disconnected' | 'Disabled' | 'Pending Auth' | string;
  Last_Sync_At: string | null;
  Is_Active: boolean;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
  Updated_By: number | null;
  Updated_Date: string | null;
}

export interface ConnectorSyncJobRecord {
  id: number;
  SyncJob_Id: string;
  Organization_Id: number | null;
  Connector_Id: number;
  Sync_Module: string;
  Direction: 'Inbound' | 'Outbound' | 'Bidirectional' | string;
  Trigger_Type: string;
  Records_Processed: number;
  Status: 'In Progress' | 'Success' | 'Failed' | string;
  Message: string | null;
  Started_At: string | null;
  Completed_At: string | null;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
}

export interface APIKeyRecord {
  id: number;
  APIKey_Id: string;
  Organization_Id: number | null;
  Provider_Id: number | null;
  Key_Name: string;
  Key_Prefix: string;
  Key_Masked: string | null;
  Environment: 'Test' | 'Production' | string;
  Access_Level: 'Read' | 'Read / Write' | string;
  Permissions: string[];
  Rate_Limit_Per_Hour: number;
  Usage_Count_Current_Hour: number;
  Usage_Window_Start: string | null;
  Total_Requests: number;
  Failed_Requests: number;
  Rate_Limited_Requests: number;
  Expires_At: string | null;
  Is_Active: boolean;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
  Updated_By: number | null;
  Updated_Date: string | null;
  Full_Key_Once?: string;
}

export interface WebhookEndpointRecord {
  id: number;
  Webhook_Id: string;
  Organization_Id: number | null;
  Provider_Id: number | null;
  Webhook_Name: string;
  Endpoint_URL: string;
  Subscribed_Events: string[];
  Signing_Secret: string | null;
  Retry_Max_Attempts: number;
  Retry_Delays_Minutes: number[];
  Last_Delivery_At: string | null;
  Last_Delivery_Status: 'Pending' | 'Success' | 'Failed' | string;
  Is_Active: boolean;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
  Updated_By: number | null;
  Updated_Date: string | null;
}

export interface WebhookDeliveryRecord {
  id: number;
  Delivery_Record_Id: string;
  Organization_Id: number | null;
  Webhook_Id: number;
  Delivery_Id: string;
  Event_Name: string;
  Payload: Record<string, unknown>;
  Attempt_No: number;
  HTTP_Status: number | null;
  Response_Snippet: string | null;
  Status: 'Pending' | 'Success' | 'Failed' | 'Retrying' | string;
  Next_Retry_At: string | null;
  Created_Date: string | null;
}

export interface IntegrationProviderInterlinkResponse {
  provider: Record<string, unknown>;
  credentials: Record<string, unknown>[];
  webhooks: WebhookEndpointRecord[];
  api_keys: APIKeyRecord[];
  payment_gateways: Record<string, unknown>[];
  connectors: ThirdPartyConnectorRecord[];
  logs: Record<string, unknown>[];
}

export interface IntegrationOverviewDashboardResponse {
  status: boolean;
  providers_total: number;
  providers_connected: number;
  comm_messages_total: number;
  comm_templates_total: number;
  payment_gateways_enabled: number;
  connectors_connected: number;
  api_keys_active: number;
  webhooks_active: number;
  logs_total: number;
  logs_failed: number;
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
// RTK QUERY API — ALL 25 INTEGRATION PHASE 3 ENDPOINTS
// --------------------------------------------------

export const integrationPhase3Api = baseApi
  .enhanceEndpoints({
    addTagTypes: [
      'ThirdPartyConnector',
      'ConnectorSyncJob',
      'APIKey',
      'WebhookEndpoint',
      'WebhookDelivery',
      'IntegrationInterlink',
      'IntegrationOverview',
    ],
  })
  .injectEndpoints({
    endpoints: (builder) => ({
      // ============================================================
      // 1. ThirdPartyConnector & Sync (9 endpoints)
      // ============================================================
      connectorList: builder.query<PageResult<ThirdPartyConnectorRecord>, { page?: number; page_size?: number } | void>({
        query: (params) => ({
          url: 'superadmin/ThirdPartyConnectorListwithPagination/',
          params: cleanParams(params || { page: 1 }),
        }),
        transformResponse: (r: unknown) => toPage<ThirdPartyConnectorRecord>(r),
        providesTags: ['ThirdPartyConnector'],
      }),
      connectorSearch: builder.query<PageResult<ThirdPartyConnectorRecord>, { search: string; page?: number }>({
        query: (params) => ({
          url: 'superadmin/ThirdPartyConnectorSearch/',
          params: cleanParams(params),
        }),
        transformResponse: (r: unknown) => toPage<ThirdPartyConnectorRecord>(r),
        providesTags: ['ThirdPartyConnector'],
      }),
      connectorWithoutPagination: builder.query<ThirdPartyConnectorRecord[], void>({
        query: () => 'superadmin/ThirdPartyConnectorlistwithoutpaginaton/',
        transformResponse: (r: unknown) => toArray<ThirdPartyConnectorRecord>(r),
        providesTags: ['ThirdPartyConnector'],
      }),
      connectorFilter: builder.query<PageResult<ThirdPartyConnectorRecord>, Record<string, unknown>>({
        query: (body) => ({
          url: 'superadmin/ThirdPartyConnectorFilter/',
          method: 'POST',
          body,
        }),
        transformResponse: (r: unknown) => toPage<ThirdPartyConnectorRecord>(r),
        providesTags: ['ThirdPartyConnector'],
      }),
      connectorGet: builder.query<ThirdPartyConnectorRecord, number>({
        query: (id) => ({ url: 'superadmin/ThirdPartyConnectorCRUD/', params: { id } }),
        providesTags: ['ThirdPartyConnector'],
      }),
      connectorCreate: builder.mutation<ThirdPartyConnectorRecord, Partial<ThirdPartyConnectorRecord>>({
        query: (body) => ({ url: 'superadmin/ThirdPartyConnectorCRUD/', method: 'POST', body }),
        invalidatesTags: ['ThirdPartyConnector', 'IntegrationOverview', 'IntegrationInterlink'],
      }),
      connectorUpdate: builder.mutation<ThirdPartyConnectorRecord, Partial<ThirdPartyConnectorRecord> & { id: number }>({
        query: (body) => ({ url: 'superadmin/ThirdPartyConnectorCRUD/', method: 'PATCH', body }),
        invalidatesTags: ['ThirdPartyConnector', 'IntegrationOverview', 'IntegrationInterlink'],
      }),
      connectorDelete: builder.mutation<unknown, number>({
        query: (id) => ({ url: 'superadmin/ThirdPartyConnectorCRUD/', method: 'DELETE', params: { id } }),
        invalidatesTags: ['ThirdPartyConnector', 'IntegrationOverview', 'IntegrationInterlink'],
      }),
      connectorOAuthAuthorize: builder.mutation<
        { authorized: boolean; Request_Id?: string; connector?: ThirdPartyConnectorRecord },
        { id: number; OAuth_Access_Token?: string; auth_code?: string; OAuth_Refresh_Token?: string }
      >({
        query: (body) => ({ url: 'superadmin/ConnectorOAuthAuthorize/', method: 'POST', body }),
        invalidatesTags: ['ThirdPartyConnector', 'IntegrationOverview', 'IntegrationInterlink'],
      }),
      connectorSyncRun: builder.mutation<
        { Request_Id?: string; sync_job?: ConnectorSyncJobRecord },
        { id: number; Sync_Module?: string; Direction?: string; Trigger_Type?: string; Records_Processed?: number }
      >({
        query: (body) => ({ url: 'superadmin/ConnectorSyncRun/', method: 'POST', body }),
        invalidatesTags: ['ThirdPartyConnector', 'ConnectorSyncJob', 'IntegrationOverview'],
      }),
      connectorSyncJobList: builder.query<
        PageResult<ConnectorSyncJobRecord>,
        { page?: number; page_size?: number; Connector_Id?: number } | void
      >({
        query: (params) => ({
          url: 'superadmin/ConnectorSyncJobListwithPagination/',
          params: cleanParams(params || { page: 1 }),
        }),
        transformResponse: (r: unknown) => toPage<ConnectorSyncJobRecord>(r),
        providesTags: ['ConnectorSyncJob'],
      }),

      // ============================================================
      // 2. APIKey (7 endpoints)
      // ============================================================
      apiKeyList: builder.query<PageResult<APIKeyRecord>, { page?: number; page_size?: number } | void>({
        query: (params) => ({
          url: 'superadmin/APIKeyListwithPagination/',
          params: cleanParams(params || { page: 1 }),
        }),
        transformResponse: (r: unknown) => toPage<APIKeyRecord>(r),
        providesTags: ['APIKey'],
      }),
      apiKeySearch: builder.query<PageResult<APIKeyRecord>, { search: string; page?: number }>({
        query: (params) => ({
          url: 'superadmin/APIKeySearch/',
          params: cleanParams(params),
        }),
        transformResponse: (r: unknown) => toPage<APIKeyRecord>(r),
        providesTags: ['APIKey'],
      }),
      apiKeyWithoutPagination: builder.query<APIKeyRecord[], void>({
        query: () => 'superadmin/APIKeylistwithoutpaginaton/',
        transformResponse: (r: unknown) => toArray<APIKeyRecord>(r),
        providesTags: ['APIKey'],
      }),
      apiKeyFilter: builder.query<PageResult<APIKeyRecord>, Record<string, unknown>>({
        query: (body) => ({
          url: 'superadmin/APIKeyFilter/',
          method: 'POST',
          body,
        }),
        transformResponse: (r: unknown) => toPage<APIKeyRecord>(r),
        providesTags: ['APIKey'],
      }),
      apiKeyGet: builder.query<APIKeyRecord, number>({
        query: (id) => ({ url: 'superadmin/APIKeyCRUD/', params: { id } }),
        providesTags: ['APIKey'],
      }),
      apiKeyCreate: builder.mutation<APIKeyRecord, Partial<APIKeyRecord>>({
        query: (body) => ({ url: 'superadmin/APIKeyCRUD/', method: 'POST', body }),
        invalidatesTags: ['APIKey', 'IntegrationOverview', 'IntegrationInterlink'],
      }),
      apiKeyUpdate: builder.mutation<APIKeyRecord, Partial<APIKeyRecord> & { id: number }>({
        query: (body) => ({ url: 'superadmin/APIKeyCRUD/', method: 'PATCH', body }),
        invalidatesTags: ['APIKey', 'IntegrationOverview', 'IntegrationInterlink'],
      }),
      apiKeyDelete: builder.mutation<unknown, number>({
        query: (id) => ({ url: 'superadmin/APIKeyCRUD/', method: 'DELETE', params: { id } }),
        invalidatesTags: ['APIKey', 'IntegrationOverview', 'IntegrationInterlink'],
      }),
      apiKeyRevoke: builder.mutation<APIKeyRecord, { id: number }>({
        query: (body) => ({ url: 'superadmin/APIKeyRevoke/', method: 'POST', body }),
        invalidatesTags: ['APIKey', 'IntegrationOverview', 'IntegrationInterlink'],
      }),
      apiKeyValidate: builder.mutation<
        { valid: boolean; APIKey_Id?: string; Remaining_In_Hour?: number; Error?: string },
        { api_key: string; module?: string }
      >({
        query: (body) => ({ url: 'superadmin/APIKeyValidate/', method: 'POST', body }),
        invalidatesTags: ['APIKey'],
      }),

      // ============================================================
      // 3. WebhookEndpoint & WebhookDelivery (7 endpoints)
      // ============================================================
      webhookList: builder.query<PageResult<WebhookEndpointRecord>, { page?: number; page_size?: number } | void>({
        query: (params) => ({
          url: 'superadmin/WebhookEndpointListwithPagination/',
          params: cleanParams(params || { page: 1 }),
        }),
        transformResponse: (r: unknown) => toPage<WebhookEndpointRecord>(r),
        providesTags: ['WebhookEndpoint'],
      }),
      webhookSearch: builder.query<PageResult<WebhookEndpointRecord>, { search: string; page?: number }>({
        query: (params) => ({
          url: 'superadmin/WebhookEndpointSearch/',
          params: cleanParams(params),
        }),
        transformResponse: (r: unknown) => toPage<WebhookEndpointRecord>(r),
        providesTags: ['WebhookEndpoint'],
      }),
      webhookWithoutPagination: builder.query<WebhookEndpointRecord[], void>({
        query: () => 'superadmin/WebhookEndpointlistwithoutpaginaton/',
        transformResponse: (r: unknown) => toArray<WebhookEndpointRecord>(r),
        providesTags: ['WebhookEndpoint'],
      }),
      webhookFilter: builder.query<PageResult<WebhookEndpointRecord>, Record<string, unknown>>({
        query: (body) => ({
          url: 'superadmin/WebhookEndpointFilter/',
          method: 'POST',
          body,
        }),
        transformResponse: (r: unknown) => toPage<WebhookEndpointRecord>(r),
        providesTags: ['WebhookEndpoint'],
      }),
      webhookGet: builder.query<WebhookEndpointRecord, number>({
        query: (id) => ({ url: 'superadmin/WebhookEndpointCRUD/', params: { id } }),
        providesTags: ['WebhookEndpoint'],
      }),
      webhookCreate: builder.mutation<WebhookEndpointRecord, Partial<WebhookEndpointRecord>>({
        query: (body) => ({ url: 'superadmin/WebhookEndpointCRUD/', method: 'POST', body }),
        invalidatesTags: ['WebhookEndpoint', 'IntegrationOverview', 'IntegrationInterlink'],
      }),
      webhookUpdate: builder.mutation<WebhookEndpointRecord, Partial<WebhookEndpointRecord> & { id: number }>({
        query: (body) => ({ url: 'superadmin/WebhookEndpointCRUD/', method: 'PATCH', body }),
        invalidatesTags: ['WebhookEndpoint', 'IntegrationOverview', 'IntegrationInterlink'],
      }),
      webhookDelete: builder.mutation<unknown, number>({
        query: (id) => ({ url: 'superadmin/WebhookEndpointCRUD/', method: 'DELETE', params: { id } }),
        invalidatesTags: ['WebhookEndpoint', 'IntegrationOverview', 'IntegrationInterlink'],
      }),
      webhookDispatch: builder.mutation<
        { dispatched_count: number; deliveries: WebhookDeliveryRecord[] },
        { Event_Name: string; Payload?: Record<string, unknown>; Webhook_Id?: number }
      >({
        query: (body) => ({ url: 'superadmin/WebhookDispatch/', method: 'POST', body }),
        invalidatesTags: ['WebhookEndpoint', 'WebhookDelivery', 'IntegrationOverview'],
      }),
      webhookDeliveryList: builder.query<
        PageResult<WebhookDeliveryRecord>,
        { page?: number; page_size?: number; Webhook_Id?: number } | void
      >({
        query: (params) => ({
          url: 'superadmin/WebhookDeliveryListwithPagination/',
          params: cleanParams(params || { page: 1 }),
        }),
        transformResponse: (r: unknown) => toPage<WebhookDeliveryRecord>(r),
        providesTags: ['WebhookDelivery'],
      }),

      // ============================================================
      // 4. Interlink & Overview Dashboard (2 endpoints)
      // ============================================================
      integrationProviderInterlink: builder.query<IntegrationProviderInterlinkResponse, number>({
        query: (id) => ({ url: 'superadmin/IntegrationProviderInterlink/', params: { id } }),
        providesTags: ['IntegrationInterlink'],
      }),
      integrationOverviewDashboard: builder.query<IntegrationOverviewDashboardResponse, void>({
        query: () => 'superadmin/IntegrationOverviewDashboard/',
        providesTags: ['IntegrationOverview'],
      }),
    }),
  });

export const {
  // Connectors
  useConnectorListQuery,
  useConnectorSearchQuery,
  useConnectorWithoutPaginationQuery,
  useConnectorFilterQuery,
  useConnectorGetQuery,
  useConnectorCreateMutation,
  useConnectorUpdateMutation,
  useConnectorDeleteMutation,
  useConnectorOAuthAuthorizeMutation,
  useConnectorSyncRunMutation,
  useConnectorSyncJobListQuery,
  // API Keys
  useApiKeyListQuery,
  useApiKeySearchQuery,
  useApiKeyWithoutPaginationQuery,
  useApiKeyFilterQuery,
  useApiKeyGetQuery,
  useApiKeyCreateMutation,
  useApiKeyUpdateMutation,
  useApiKeyDeleteMutation,
  useApiKeyRevokeMutation,
  useApiKeyValidateMutation,
  // Webhooks
  useWebhookListQuery,
  useWebhookSearchQuery,
  useWebhookWithoutPaginationQuery,
  useWebhookFilterQuery,
  useWebhookGetQuery,
  useWebhookCreateMutation,
  useWebhookUpdateMutation,
  useWebhookDeleteMutation,
  useWebhookDispatchMutation,
  useWebhookDeliveryListQuery,
  // Interlinks & Overview
  useIntegrationProviderInterlinkQuery,
  useIntegrationOverviewDashboardQuery,
} = integrationPhase3Api;

export async function exportThirdPartyConnectorsCsv(): Promise<void> {
  await downloadSuperAdminExportCsv({
    endpoint: 'superadmin/ThirdPartyConnectorExport/',
    defaultFilename: 'third_party_connectors_export.csv',
  });
}
