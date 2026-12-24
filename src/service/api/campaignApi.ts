import { baseApi } from '../baseApi';

export const CAMPAIGN_PAGE_SIZE = 10;

export type TemplateModule = 'campaign' | 'partner_recruitment';
export type TemplateChannel = 'Email' | 'WhatsApp' | 'Instagram' | 'Facebook' | 'LinkedIn' | 'YouTube';
export type TemplateStatus = 'Active' | 'Inactive' | 'Draft';

export interface CampaignTemplate {
  id: number;
  Template_Id: string;
  Module: TemplateModule | 'communication';
  Template_Name: string;
  Channel: TemplateChannel;
  Category: string | null;
  Subject: string | null;
  Body_Template: string;
  Dynamic_Variables: string[];
  Media_Attachments: { name: string; url: string; type?: string }[];
  CTA_Label: string;
  CTA_Url: string;
  Channel_Metadata: Record<string, string>;
  Html_Enabled: boolean;
  Approval_Status: string;
  Status: TemplateStatus;
  Is_Active: boolean;
  Created_Date: string;
  Updated_Date: string;
}

export interface CampaignTemplatePayload {
  id?: number;
  Module: TemplateModule;
  Template_Name: string;
  Channel: TemplateChannel;
  Category: string;
  Subject?: string | null;
  Body_Template: string;
  Dynamic_Variables?: string[];
  Media_Attachments?: { name: string; url: string; type?: string }[];
  CTA_Label?: string;
  CTA_Url?: string;
  Channel_Metadata?: Record<string, string>;
  Status: TemplateStatus;
}

interface CampaignTemplatePage {
  count: number;
  results: CampaignTemplate[];
}

export interface CampaignPayload {
  Campaign_Name: string;
  Product: string;
  Product_Id: number | null;
  Objective: string;
  Target_Audience: string;
  Start_Date: string;
  End_Date: string;
  Budget: string | null;
  Target_Leads: number | null;
  Channels: string[];
  template_mappings?: Record<string, number>;
  Channel_Templates?: Record<string, number>;
  Status: string;
  Campaign_Notes: string | null;
}

export interface Campaign extends Omit<CampaignPayload, 'Product' | 'Product_Id' | 'Channels'> {
  id: number;
  Channels: unknown;
  Campaign_ID: string;
  Product: string | null;
  Product_Id: number | { id: number; Product_Name: string } | null;
  Mail_Sent?: boolean;
}

export interface WhatsAppConfig {
  phone_number_id: string;
  waba_id?: string;
  graph_api_version: string;
  token_masked: string;
  has_token: boolean;
  status: string;
  configured: boolean;
}

export interface LinkedInMetadata {
  access_token_expires_at: string | null;
  refresh_token_expires_at: string | null;
  linkedin_organization_id: string;
  linkedin_member_id: string;
  scopes: string[];
}

export interface LinkedInConfig extends LinkedInMetadata {
  last_refreshed_at: string | null;
  last_verified_at: string | null;
  last_error: string;
  client_id: string;
  client_secret_masked: string;
  has_client_secret: boolean;
  token_masked: string;
  has_token: boolean;
  refresh_token_masked: string;
  has_refresh_token: boolean;
  author_urn: string;
  account_email: string;
  status: string;
  configured: boolean;
}

interface CampaignPage {
  count: number;
  results: Campaign[];
}

interface CampaignFilters {
  Status?: string;
  Product?: string;
  Product_Id?: number;
  Channel?: string;
  search?: string;
  fromdate?: string;
  todate?: string;
}

interface CampaignKPI {
  total_campaigns: number;
  running_campaigns: number;
  scheduled_campaigns: number;
  completed_campaigns: number;
  total_target_leads: number;
}

export type Audience = 'leads' | 'customers' | 'partners';
export interface Contact { id: number; name: string; email: string; company_name?: string; partner_name?: string }
export interface Registration {
  id: number; name: string; company: string; email: string; phone: string; city: string;
  campaign: string; code: string; product: string; created: string; status: string;
  lead_id: number | null; owner: string | null; assigned_to: number | null; remarks: string; notes: string;
}
interface RegistrationFilters {
  page: number; search: string; stage: string; campaign: string; product: string;
  fromdate?: string; todate?: string;
}
interface Registrations {
  count: number; results: Registration[];
  stats: { total: number; qualified: number; converted: number; rejected: number };
}
interface EmailRequest {
  recipient_contexts?: Record<string, { name: string; imported_name?: string }>;
  id: number; subject: string; body: string; register_base_url: string; recipients: string[];
  lead_ids: number[]; account_ids: number[]; partner_ids: number[]; preview_emails: string[];
}
interface EmailResult { sent_count: number; failed_count: number; failed: { email: string; error: string }[] }

const registrationsUrl = 'superadmin/CampaignRegistrations/';

export type AttachmentLimits = { file_mb: number; total_mb: number };
type AttachmentSettings = AttachmentLimits & { can_edit: boolean };

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Campaigns', 'CampaignTemplates', 'AttachmentLimits'] }).injectEndpoints({
  endpoints: (builder) => ({
    attachmentLimits: builder.query<AttachmentSettings, void>({
      query: () => ({ url: 'superadmin/CampaignAttachmentLimits/' }),
      providesTags: ['AttachmentLimits'],
    }),
    saveAttachmentLimits: builder.mutation<AttachmentSettings, AttachmentLimits>({
      query: body => ({ url: 'superadmin/CampaignAttachmentLimits/', method: 'POST', body }),
      invalidatesTags: ['AttachmentLimits'],
    }),
    campaignContacts: builder.query<Contact[], { source: Audience; campaign: string }>({
      query: params => ({ url: 'superadmin/CampaignDirectory/', params }),
      keepUnusedDataFor: 0,
    }),
    campaignEmployees: builder.query<Pick<Contact, 'id' | 'name'>[], void>({
      query: () => 'superadmin/CampaignDirectory/?source=employees',
    }),
    sendCampaignEmail: builder.mutation<EmailResult, EmailRequest>({
      query: body => ({ url: 'superadmin/CampaignSendMail/', method: 'POST', body }),
      invalidatesTags: (_r, error) => error ? [] : ['Campaigns'],
    }),
    salesRegistrations: builder.query<Registrations, RegistrationFilters>({
      query: params => ({ url: registrationsUrl, params }),
      providesTags: ['Campaigns'],
    }),
    editSalesRegistration: builder.mutation<Registration, { id: number; Status: string; Remarks: string; assigned_to: number | null }>({
      query: body => ({ url: registrationsUrl, method: 'PATCH', body }),
      invalidatesTags: (_, error) => error ? [] : ['Campaigns'],
    }),
    exportSalesRegistrations: builder.mutation<string, RegistrationFilters>({
      query: params => ({ url: registrationsUrl, params: { ...params, export: 'csv' },
        responseHandler: response => response.ok ? response.text() : response.json() }),
    }),
    campaignPage: builder.query<CampaignPage, number>({
      query: (page) => ({ url: 'superadmin/CampaignListwithPagination/', params: { page, page_size: CAMPAIGN_PAGE_SIZE } }),
      providesTags: ['Campaigns'],
    }),
    allCampaigns: builder.query<Campaign[], void>({
      query: () => 'superadmin/CampaignListWithoutPagination/',
      providesTags: ['Campaigns'],
    }),
    searchCampaigns: builder.query<CampaignPage, { search: string; page: number }>({
      query: (params) => ({ url: 'superadmin/CampaignSearch/', params: { ...params, page_size: CAMPAIGN_PAGE_SIZE } }),
      providesTags: ['Campaigns'],
    }),
    filterCampaigns: builder.query<CampaignPage, CampaignFilters & { page: number }>({
      query: (body) => ({ url: 'superadmin/CampaignFilter/', method: 'POST', body }),
      providesTags: ['Campaigns'],
    }),
    campaignKPI: builder.query<CampaignKPI, CampaignFilters>({
      query: (params) => ({ url: 'superadmin/CampaignKPI/', params }),
      providesTags: ['Campaigns'],
    }),
    campaignDetail: builder.query<Campaign, number>({
      query: (id) => ({ url: 'superadmin/CampaignCRUD/', params: { id } }),
      providesTags: ['Campaigns'],
    }),
    createCampaign: builder.mutation<Campaign, CampaignPayload>({
      query: (body) => ({ url: 'superadmin/CampaignCRUD/', method: 'POST', body }),
      invalidatesTags: (_result, error) => error ? [] : ['Campaigns'],
    }),
    updateCampaign: builder.mutation<Campaign, Partial<CampaignPayload> & { id: number }>({
      query: (body) => ({ url: 'superadmin/CampaignCRUD/', method: 'PATCH', body }),
      invalidatesTags: (_result, error) => error ? [] : ['Campaigns'],
    }),
    deleteCampaign: builder.mutation<Campaign, number>({
      query: (id) => ({ url: 'superadmin/CampaignCRUD/', method: 'DELETE', params: { id } }),
      invalidatesTags: (_result, error) => error ? [] : ['Campaigns'],
    }),
    exportCampaigns: builder.mutation<string, CampaignFilters>({
      query: (params) => ({ url: 'superadmin/CampaignExport/', params, responseHandler: (response) => response.ok ? response.text() : response.json() }),
    }),
    campaignTemplates: builder.query<CampaignTemplatePage, { module: TemplateModule; page: number; search?: string; channel?: string; status?: string }>({
      query: (params) => ({ url: 'superadmin/CommunicationTemplateListwithPagination/', params: { ...params, page_size: CAMPAIGN_PAGE_SIZE } }),
      providesTags: ['CampaignTemplates'],
    }),
    campaignTemplatesAll: builder.query<CampaignTemplate[], { module: TemplateModule; channel?: string; status?: string }>({
      query: (params) => ({ url: 'superadmin/CommunicationTemplatelistwithoutpaginaton/', params }),
      providesTags: ['CampaignTemplates'],
    }),
    campaignTemplateDetail: builder.query<CampaignTemplate, number>({
      query: (id) => ({ url: 'superadmin/CommunicationTemplateCRUD/', params: { id } }),
      providesTags: ['CampaignTemplates'],
    }),
    testPartnerTemplate: builder.mutation<{ sent: boolean }, { to: string; subject: string; html: string; tenant: string }>({
      query: body => ({ url: window.location.origin + '/api/partner-template-test', method: 'POST', body }),
    }),
    getWhatsAppConfig: builder.query<WhatsAppConfig, void>({
      query: () => ({ url: 'superadmin/WhatsAppConfig/' }),
      providesTags: ['Campaigns'],
    }),
    saveWhatsAppConfig: builder.mutation<WhatsAppConfig, { phone_number_id: string; waba_id?: string; graph_api_version: string; token?: string }>({
      query: (body) => ({ url: 'superadmin/WhatsAppConfig/', method: 'POST', body }),
      invalidatesTags: ['Campaigns'],
    }),
    testWhatsApp: builder.mutation<
      {
        status?: boolean;
        message_id?: string;
        display_phone_number?: string;
        verified_name?: string;
        quality_rating?: string;
        code_verification_status?: string;
        is_sandbox?: boolean;
        Error?: string;
      },
      { action: 'verify' | 'send_test'; phone?: string; message?: string; template_name?: string; language_code?: string }
    >({
      query: (body) => ({ url: 'superadmin/WhatsAppTest/', method: 'POST', body }),
    }),
    sendCampaignWhatsApp: builder.mutation<
      { sent_count: number; failed_count: number; failed: { phone: string; error: string }[]; register_url: string },
      { id: number; message: string; template_name?: string; language_code?: string; recipients: string[]; lead_ids: number[]; account_ids: number[]; partner_ids: number[]; recipient_contexts?: Record<string, { name: string }>; register_base_url: string }
    >({
      query: (body) => ({ url: 'superadmin/CampaignSendWhatsApp/', method: 'POST', body }),
    }),
    getLinkedInConfig: builder.query<LinkedInConfig, void>({
      query: () => ({ url: 'superadmin/LinkedInConfig/' }),
      providesTags: ['Campaigns'],
    }),
    saveLinkedInConfig: builder.mutation<
      LinkedInConfig,
      Partial<LinkedInMetadata> & { client_id: string; client_secret?: string; token?: string; refresh_token?: string; author_urn?: string; account_email?: string }
    >({
      query: (body) => ({ url: 'superadmin/LinkedInConfig/', method: 'POST', body }),
      invalidatesTags: ['Campaigns'],
    }),
    testLinkedIn: builder.mutation<
      { status?: boolean; name?: string; email?: string; author_urn?: string; sub?: string; message?: string; Error?: string },
      { action: 'verify' | 'refresh' }
    >({
      query: (body) => ({ url: 'superadmin/LinkedInTest/', method: 'POST', body }),
      invalidatesTags: ['Campaigns'],
    }),
    sendCampaignLinkedIn: builder.mutation<
      { status: boolean; Campaign_ID: string; post_id: string; register_url: string },
      { id: number; message: string; title?: string; author_urn?: string; include_link?: boolean; register_base_url: string }
    >({
      query: (body) => ({ url: 'superadmin/CampaignSendLinkedIn/', method: 'POST', body }),
    }),
    createCampaignTemplate: builder.mutation<CampaignTemplate, CampaignTemplatePayload>({
      query: (body) => ({ url: 'superadmin/CommunicationTemplateCRUD/', method: 'POST', body }),
      invalidatesTags: (_r, error) => error ? [] : ['CampaignTemplates'],
    }),
    updateCampaignTemplate: builder.mutation<CampaignTemplate, CampaignTemplatePayload & { id: number }>({
      query: (body) => ({ url: 'superadmin/CommunicationTemplateCRUD/', method: 'PATCH', body }),
      invalidatesTags: (_r, error) => error ? [] : ['CampaignTemplates', 'Campaigns'],
    }),
    patchCampaignTemplateStatus: builder.mutation<CampaignTemplate, { id: number; Status: TemplateStatus }>({
      query: (body) => ({ url: 'superadmin/CommunicationTemplateCRUD/', method: 'PATCH', body }),
      invalidatesTags: (_r, error) => error ? [] : ['CampaignTemplates'],
    }),
    duplicateCampaignTemplate: builder.mutation<CampaignTemplate, number>({
      query: (id) => ({ url: 'superadmin/CommunicationTemplateCRUD/', method: 'POST', body: { action: 'duplicate', id } }),
      invalidatesTags: (_r, error) => error ? [] : ['CampaignTemplates'],
    }),
    deleteCampaignTemplate: builder.mutation<CampaignTemplate, number>({
      query: (id) => ({ url: 'superadmin/CommunicationTemplateCRUD/', method: 'DELETE', params: { id } }),
      invalidatesTags: (_r, error) => error ? [] : ['CampaignTemplates'],
    }),
  }),
});

export const {
  useAttachmentLimitsQuery, useSaveAttachmentLimitsMutation,
  useCampaignContactsQuery, useCampaignEmployeesQuery, useSendCampaignEmailMutation,
  useSalesRegistrationsQuery, useEditSalesRegistrationMutation, useExportSalesRegistrationsMutation,
  useCampaignPageQuery, useAllCampaignsQuery, useSearchCampaignsQuery, useFilterCampaignsQuery,
  useCampaignKPIQuery, useCampaignDetailQuery, useLazyCampaignDetailQuery, useCreateCampaignMutation,
  useUpdateCampaignMutation, useDeleteCampaignMutation, useExportCampaignsMutation,
  useCampaignTemplatesQuery, useCampaignTemplatesAllQuery, useLazyCampaignTemplateDetailQuery,
  useTestPartnerTemplateMutation, useGetWhatsAppConfigQuery, useSaveWhatsAppConfigMutation, useTestWhatsAppMutation, useSendCampaignWhatsAppMutation,
  useGetLinkedInConfigQuery, useSaveLinkedInConfigMutation, useTestLinkedInMutation, useSendCampaignLinkedInMutation,
  useCreateCampaignTemplateMutation, useUpdateCampaignTemplateMutation,
  usePatchCampaignTemplateStatusMutation, useDuplicateCampaignTemplateMutation,
  useDeleteCampaignTemplateMutation,
} = api;
