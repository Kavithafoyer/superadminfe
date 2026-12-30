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

export type CommChannel = 'WhatsApp' | 'Email';

export interface CommunicationTemplateRecord {
  id: number;
  Template_Id: string;
  Organization_Id: number | null;
  Template_Name: string;
  Channel: CommChannel | string;
  Category: string | null;
  Subject: string | null;
  Body_Template: string;
  Html_Enabled: boolean;
  Approval_Status: 'Pending' | 'Approved' | 'Rejected' | string;
  Provider_Template_Id: string | null;
  Status: 'Active' | 'Inactive' | string;
  Is_Active: boolean;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
  Updated_By: number | null;
  Updated_Date: string | null;
}

export interface CommunicationMessageRecord {
  id: number;
  Message_Id: string;
  Organization_Id: number | null;
  Provider_Id: number | null;
  Template_Id: number | null;
  Channel: CommChannel | string;
  Message_Type: string | null;
  Recipient_Type: 'Contact' | 'Lead' | 'Customer' | 'Multiple' | string;
  Recipients: string[];
  Subject: string | null;
  Message_Body: string;
  Attachments: unknown[];
  Scheduled_At: string | null;
  Sent_At: string | null;
  Provider_Message_Id: string | null;
  Delivery_Status: 'Scheduled' | 'Accepted' | 'Delivered' | 'Read' | 'Bounced' | 'Failed' | string;
  Error_Message: string | null;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
  Updated_By: number | null;
  Updated_Date: string | null;
}

export interface CommunicationSendPayload {
  Channel: CommChannel;
  Provider_Id?: number | null;
  Template_Id?: number | null;
  Message_Type?: string;
  Recipient_Type?: string;
  Recipients: string[];
  Subject?: string;
  Message_Body: string;
  Attachments?: unknown[];
  Scheduled_At?: string | null;
}

export interface CommunicationCampaignRecord {
  id: number;
  Campaign_Id: string;
  Organization_Id: number | null;
  Linked_Campaign_Id: number | null;
  Template_Id: number | null;
  Campaign_Name: string;
  Channel: CommChannel | string;
  Audience_Type: string | null;
  Audience_Count: number | null;
  Audience_Filters: Record<string, unknown>;
  Scheduled_At: string | null;
  Sent_At: string | null;
  Status: 'Draft' | 'Scheduled' | 'In Progress' | 'Completed' | 'Failed' | 'Cancelled' | string;
  Sent_Count: number | null;
  Delivered_Count: number | null;
  Opened_Count: number | null;
  Failed_Count: number | null;
  Is_Active: boolean;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
  Updated_By: number | null;
  Updated_Date: string | null;
}

export interface CommunicationOverviewKpi {
  status?: boolean;
  whatsapp?: Record<string, number>;
  email?: Record<string, number>;
  total_messages?: number;
  delivered?: number;
  failed?: number;
  read?: number;
  total_campaigns?: number;
  total_templates?: number;
  [key: string]: unknown;
}

export interface PaymentGatewayConfigRecord {
  id: number;
  Gateway_Id: string;
  Organization_Id: number | null;
  Provider_Id: number | null;
  Display_Name: string;
  Gateway_Type: 'Razorpay' | 'Cashfree' | 'PayU' | 'Stripe' | 'PayPal' | string;
  Mode: 'Test' | 'Live' | string;
  Test_Key_Id: string | null;
  Test_Key_Secret: string | null;
  Live_Key_Id: string | null;
  Live_Key_Secret: string | null;
  Webhook_Secret: string | null;
  Supported_Currency: string;
  Supported_Methods: string[];
  Description: string | null;
  Is_Enabled?: boolean;
  Enable_Subscriptions: boolean;
  Enable_Addons: boolean;
  Enable_Invoices: boolean;
  Timeout_Seconds: number | null;
  Retry_Count: number | null;
  Status?: string;
  Is_Active?: boolean;
  Is_Deleted?: boolean;
  Created_By?: number | null;
  Created_Date?: string | null;
  Updated_By?: number | null;
  Updated_Date?: string | null;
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
// RTK QUERY API — ALL 30 INTEGRATION PHASE 2 ENDPOINTS
// --------------------------------------------------

export const integrationPhase2Api = baseApi
  .enhanceEndpoints({
    addTagTypes: [
      'CommTemplate',
      'CommMessage',
      'CommCampaign',
      'PaymentGatewayConfig',
    ],
  })
  .injectEndpoints({
    endpoints: (builder) => ({
      // ============================================================
      // 1. CommunicationTemplate (6 endpoints)
      // ============================================================
      commTemplateList: builder.query<PageResult<CommunicationTemplateRecord>, { page?: number; page_size?: number } | void>({
        query: (params) => ({
          url: 'superadmin/CommunicationTemplateListwithPagination/',
          params: cleanParams(params || { page: 1 }),
        }),
        transformResponse: (r: unknown) => toPage<CommunicationTemplateRecord>(r),
        providesTags: ['CommTemplate'],
      }),
      commTemplateSearch: builder.query<PageResult<CommunicationTemplateRecord>, { search: string; page?: number }>({
        query: (params) => ({
          url: 'superadmin/CommunicationTemplateSearch/',
          params: cleanParams(params),
        }),
        transformResponse: (r: unknown) => toPage<CommunicationTemplateRecord>(r),
        providesTags: ['CommTemplate'],
      }),
      commTemplateWithoutPagination: builder.query<CommunicationTemplateRecord[], void>({
        query: () => 'superadmin/CommunicationTemplatelistwithoutpaginaton/',
        transformResponse: (r: unknown) => toArray<CommunicationTemplateRecord>(r),
        providesTags: ['CommTemplate'],
      }),
      commTemplateFilter: builder.query<PageResult<CommunicationTemplateRecord>, Record<string, unknown>>({
        query: (body) => ({
          url: 'superadmin/CommunicationTemplateFilter/',
          method: 'POST',
          body,
        }),
        transformResponse: (r: unknown) => toPage<CommunicationTemplateRecord>(r),
        providesTags: ['CommTemplate'],
      }),
      commTemplateGet: builder.query<CommunicationTemplateRecord, number>({
        query: (id) => ({ url: 'superadmin/CommunicationTemplateCRUD/', params: { id } }),
        providesTags: ['CommTemplate'],
      }),
      commTemplateCreate: builder.mutation<CommunicationTemplateRecord, Partial<CommunicationTemplateRecord>>({
        query: (body) => ({ url: 'superadmin/CommunicationTemplateCRUD/', method: 'POST', body }),
        invalidatesTags: ['CommTemplate'],
      }),
      commTemplateUpdate: builder.mutation<CommunicationTemplateRecord, Partial<CommunicationTemplateRecord> & { id: number }>({
        query: (body) => ({ url: 'superadmin/CommunicationTemplateCRUD/', method: 'PATCH', body }),
        invalidatesTags: ['CommTemplate'],
      }),
      commTemplateDelete: builder.mutation<unknown, number>({
        query: (id) => ({ url: 'superadmin/CommunicationTemplateCRUD/', method: 'DELETE', params: { id } }),
        invalidatesTags: ['CommTemplate'],
      }),

      // ============================================================
      // 2. CommunicationMessage + Send + WebhookCallback (8 endpoints)
      // ============================================================
      commMessageList: builder.query<PageResult<CommunicationMessageRecord>, { page?: number; page_size?: number } | void>({
        query: (params) => ({
          url: 'superadmin/CommunicationMessageListwithPagination/',
          params: cleanParams(params || { page: 1 }),
        }),
        transformResponse: (r: unknown) => toPage<CommunicationMessageRecord>(r),
        providesTags: ['CommMessage'],
      }),
      commMessageSearch: builder.query<PageResult<CommunicationMessageRecord>, { search: string; page?: number }>({
        query: (params) => ({
          url: 'superadmin/CommunicationMessageSearch/',
          params: cleanParams(params),
        }),
        transformResponse: (r: unknown) => toPage<CommunicationMessageRecord>(r),
        providesTags: ['CommMessage'],
      }),
      commMessageWithoutPagination: builder.query<CommunicationMessageRecord[], void>({
        query: () => 'superadmin/CommunicationMessagelistwithoutpaginaton/',
        transformResponse: (r: unknown) => toArray<CommunicationMessageRecord>(r),
        providesTags: ['CommMessage'],
      }),
      commMessageFilter: builder.query<PageResult<CommunicationMessageRecord>, Record<string, unknown>>({
        query: (body) => ({
          url: 'superadmin/CommunicationMessageFilter/',
          method: 'POST',
          body,
        }),
        transformResponse: (r: unknown) => toPage<CommunicationMessageRecord>(r),
        providesTags: ['CommMessage'],
      }),
      commMessageGet: builder.query<CommunicationMessageRecord, number>({
        query: (id) => ({ url: 'superadmin/CommunicationMessageCRUD/', params: { id } }),
        providesTags: ['CommMessage'],
      }),
      commMessageCreate: builder.mutation<CommunicationMessageRecord, Partial<CommunicationMessageRecord>>({
        query: (body) => ({ url: 'superadmin/CommunicationMessageCRUD/', method: 'POST', body }),
        invalidatesTags: ['CommMessage'],
      }),
      commMessageUpdate: builder.mutation<CommunicationMessageRecord, Partial<CommunicationMessageRecord> & { id: number }>({
        query: (body) => ({ url: 'superadmin/CommunicationMessageCRUD/', method: 'PATCH', body }),
        invalidatesTags: ['CommMessage'],
      }),
      commMessageDelete: builder.mutation<unknown, number>({
        query: (id) => ({ url: 'superadmin/CommunicationMessageCRUD/', method: 'DELETE', params: { id } }),
        invalidatesTags: ['CommMessage'],
      }),
      commSend: builder.mutation<CommunicationMessageRecord, CommunicationSendPayload>({
        query: (body) => ({ url: 'superadmin/CommunicationSend/', method: 'POST', body }),
        invalidatesTags: ['CommMessage'],
      }),
      commWebhookCallback: builder.mutation<unknown, Record<string, unknown>>({
        query: (body) => ({ url: 'superadmin/CommunicationWebhookCallback/', method: 'POST', body }),
        invalidatesTags: ['CommMessage'],
      }),

      // ============================================================
      // 3. CommunicationCampaign + OverviewKPI (7 endpoints)
      // ============================================================
      commCampaignList: builder.query<PageResult<CommunicationCampaignRecord>, { page?: number; page_size?: number } | void>({
        query: (params) => ({
          url: 'superadmin/CommunicationCampaignListwithPagination/',
          params: cleanParams(params || { page: 1 }),
        }),
        transformResponse: (r: unknown) => toPage<CommunicationCampaignRecord>(r),
        providesTags: ['CommCampaign'],
      }),
      commCampaignSearch: builder.query<PageResult<CommunicationCampaignRecord>, { search: string; page?: number }>({
        query: (params) => ({
          url: 'superadmin/CommunicationCampaignSearch/',
          params: cleanParams(params),
        }),
        transformResponse: (r: unknown) => toPage<CommunicationCampaignRecord>(r),
        providesTags: ['CommCampaign'],
      }),
      commCampaignWithoutPagination: builder.query<CommunicationCampaignRecord[], void>({
        query: () => 'superadmin/CommunicationCampaignlistwithoutpaginaton/',
        transformResponse: (r: unknown) => toArray<CommunicationCampaignRecord>(r),
        providesTags: ['CommCampaign'],
      }),
      commCampaignFilter: builder.query<PageResult<CommunicationCampaignRecord>, Record<string, unknown>>({
        query: (body) => ({
          url: 'superadmin/CommunicationCampaignFilter/',
          method: 'POST',
          body,
        }),
        transformResponse: (r: unknown) => toPage<CommunicationCampaignRecord>(r),
        providesTags: ['CommCampaign'],
      }),
      commCampaignGet: builder.query<CommunicationCampaignRecord, number>({
        query: (id) => ({ url: 'superadmin/CommunicationCampaignCRUD/', params: { id } }),
        providesTags: ['CommCampaign'],
      }),
      commCampaignCreate: builder.mutation<CommunicationCampaignRecord, Partial<CommunicationCampaignRecord>>({
        query: (body) => ({ url: 'superadmin/CommunicationCampaignCRUD/', method: 'POST', body }),
        invalidatesTags: ['CommCampaign'],
      }),
      commCampaignUpdate: builder.mutation<CommunicationCampaignRecord, Partial<CommunicationCampaignRecord> & { id: number }>({
        query: (body) => ({ url: 'superadmin/CommunicationCampaignCRUD/', method: 'PATCH', body }),
        invalidatesTags: ['CommCampaign'],
      }),
      commCampaignDelete: builder.mutation<unknown, number>({
        query: (id) => ({ url: 'superadmin/CommunicationCampaignCRUD/', method: 'DELETE', params: { id } }),
        invalidatesTags: ['CommCampaign'],
      }),
      commOverviewKpi: builder.query<CommunicationOverviewKpi, { fromdate?: string; todate?: string } | void>({
        query: (params) => ({
          url: 'superadmin/CommunicationOverviewKPI/',
          params: cleanParams(params || undefined),
        }),
        providesTags: ['CommMessage', 'CommCampaign', 'CommTemplate'],
      }),

      // ============================================================
      // 4. PaymentGatewayConfiguration + Test / Transactions / Webhook (9 endpoints)
      // ============================================================
      pgConfigList: builder.query<PageResult<PaymentGatewayConfigRecord>, { page?: number; page_size?: number } | void>({
        query: (params) => ({
          url: 'superadmin/PaymentGatewayConfigurationListwithPagination/',
          params: cleanParams(params || { page: 1 }),
        }),
        transformResponse: (r: unknown) => toPage<PaymentGatewayConfigRecord>(r),
        providesTags: ['PaymentGatewayConfig'],
      }),
      pgConfigSearch: builder.query<PageResult<PaymentGatewayConfigRecord>, { search: string; page?: number }>({
        query: (params) => ({
          url: 'superadmin/PaymentGatewayConfigurationSearch/',
          params: cleanParams(params),
        }),
        transformResponse: (r: unknown) => toPage<PaymentGatewayConfigRecord>(r),
        providesTags: ['PaymentGatewayConfig'],
      }),
      pgConfigWithoutPagination: builder.query<PaymentGatewayConfigRecord[], void>({
        query: () => 'superadmin/PaymentGatewayConfigurationlistwithoutpaginaton/',
        transformResponse: (r: unknown) => toArray<PaymentGatewayConfigRecord>(r),
        providesTags: ['PaymentGatewayConfig'],
      }),
      pgConfigFilter: builder.query<PageResult<PaymentGatewayConfigRecord>, Record<string, unknown>>({
        query: (body) => ({
          url: 'superadmin/PaymentGatewayConfigurationFilter/',
          method: 'POST',
          body,
        }),
        transformResponse: (r: unknown) => toPage<PaymentGatewayConfigRecord>(r),
        providesTags: ['PaymentGatewayConfig'],
      }),
      pgConfigGet: builder.query<PaymentGatewayConfigRecord, number>({
        query: (id) => ({ url: 'superadmin/PaymentGatewayConfigurationCRUD/', params: { id } }),
        providesTags: ['PaymentGatewayConfig'],
      }),
      pgConfigCreate: builder.mutation<PaymentGatewayConfigRecord, Partial<PaymentGatewayConfigRecord>>({
        query: (body) => ({ url: 'superadmin/PaymentGatewayConfigurationCRUD/', method: 'POST', body }),
        invalidatesTags: ['PaymentGatewayConfig'],
      }),
      pgConfigUpdate: builder.mutation<PaymentGatewayConfigRecord, Partial<PaymentGatewayConfigRecord> & { id: number }>({
        query: (body) => ({ url: 'superadmin/PaymentGatewayConfigurationCRUD/', method: 'PATCH', body }),
        invalidatesTags: ['PaymentGatewayConfig'],
      }),
      pgConfigDelete: builder.mutation<unknown, number>({
        query: (id) => ({ url: 'superadmin/PaymentGatewayConfigurationCRUD/', method: 'DELETE', params: { id } }),
        invalidatesTags: ['PaymentGatewayConfig'],
      }),
      pgTestConnection: builder.mutation<unknown, { id: number }>({
        query: (body) => ({ url: 'superadmin/PaymentGatewayTestConnection/', method: 'POST', body }),
        invalidatesTags: ['PaymentGatewayConfig'],
      }),
      pgTransactions: builder.query<PageResult<Record<string, unknown>>, { page?: number; page_size?: number; Gateway_Id?: number } | void>({
        query: (params) => ({
          url: 'superadmin/PaymentGatewayTransactions/',
          params: cleanParams(params || { page: 1 }),
        }),
        transformResponse: (r: unknown) => toPage<Record<string, unknown>>(r),
        providesTags: ['PaymentGatewayConfig'],
      }),
      pgWebhookVerify: builder.mutation<unknown, Record<string, unknown>>({
        query: (body) => ({ url: 'superadmin/PaymentGatewayWebhookVerify/', method: 'POST', body }),
        invalidatesTags: ['PaymentGatewayConfig'],
      }),
    }),
    overrideExisting: false,
  });

// --------------------------------------------------
// CSV EXPORT HELPERS (4 export endpoints)
// --------------------------------------------------

export const exportCommTemplatesCsv = () =>
  downloadSuperAdminExportCsv({
    endpoint: 'superadmin/CommunicationTemplateExport/',
    defaultFilename: 'communication-templates.csv',
  });

export const exportCommMessagesCsv = () =>
  downloadSuperAdminExportCsv({
    endpoint: 'superadmin/CommunicationMessageExport/',
    defaultFilename: 'communication-messages.csv',
  });

export const exportCommCampaignsCsv = () =>
  downloadSuperAdminExportCsv({
    endpoint: 'superadmin/CommunicationCampaignExport/',
    defaultFilename: 'communication-campaigns.csv',
  });

export const exportPaymentGatewaysCsv = () =>
  downloadSuperAdminExportCsv({
    endpoint: 'superadmin/PaymentGatewayConfigurationExport/',
    defaultFilename: 'payment-gateway-configurations.csv',
  });

export const {
  // CommunicationTemplate
  useCommTemplateListQuery,
  useCommTemplateSearchQuery,
  useCommTemplateWithoutPaginationQuery,
  useCommTemplateFilterQuery,
  useCommTemplateGetQuery,
  useCommTemplateCreateMutation,
  useCommTemplateUpdateMutation,
  useCommTemplateDeleteMutation,
  // CommunicationMessage
  useCommMessageListQuery,
  useCommMessageSearchQuery,
  useCommMessageWithoutPaginationQuery,
  useCommMessageFilterQuery,
  useCommMessageGetQuery,
  useCommMessageCreateMutation,
  useCommMessageUpdateMutation,
  useCommMessageDeleteMutation,
  useCommSendMutation,
  useCommWebhookCallbackMutation,
  // CommunicationCampaign
  useCommCampaignListQuery,
  useCommCampaignSearchQuery,
  useCommCampaignWithoutPaginationQuery,
  useCommCampaignFilterQuery,
  useCommCampaignGetQuery,
  useCommCampaignCreateMutation,
  useCommCampaignUpdateMutation,
  useCommCampaignDeleteMutation,
  useCommOverviewKpiQuery,
  // PaymentGatewayConfiguration
  usePgConfigListQuery,
  usePgConfigSearchQuery,
  usePgConfigWithoutPaginationQuery,
  usePgConfigFilterQuery,
  usePgConfigGetQuery,
  usePgConfigCreateMutation,
  usePgConfigUpdateMutation,
  usePgConfigDeleteMutation,
  usePgTestConnectionMutation,
  usePgTransactionsQuery,
  usePgWebhookVerifyMutation,
} = integrationPhase2Api;
