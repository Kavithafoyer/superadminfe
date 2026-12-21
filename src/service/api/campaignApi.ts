import { baseApi } from '../baseApi';

export const CAMPAIGN_PAGE_SIZE = 10;

export type TemplateModule = 'campaign' | 'partner_recruitment';
export type TemplateChannel = 'Email' | 'WhatsApp' | 'Instagram' | 'Facebook' | 'LinkedIn' | 'YouTube';
export type TemplateStatus = 'Active' | 'Inactive';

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
export interface Contact { id: number; name: string; email: string }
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
  id: number; subject: string; body: string; register_base_url: string; recipients: string[];
  lead_ids: number[]; account_ids: number[]; partner_ids: number[]; preview_emails: string[];
}
interface EmailResult { sent_count: number; failed_count: number; failed: { email: string; error: string }[] }

const registrationsUrl = 'superadmin/CampaignRegistrations/';

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Campaigns', 'CampaignTemplates'] }).injectEndpoints({
  endpoints: (builder) => ({
    campaignContacts: builder.query<Contact[], { source: Audience; campaign: string }>({
      query: params => ({ url: 'superadmin/CampaignDirectory/', params }),
      keepUnusedDataFor: 0,
    }),
    campaignEmployees: builder.query<Pick<Contact, 'id' | 'name'>[], void>({
      query: () => 'superadmin/CampaignDirectory/?source=employees',
    }),
    sendCampaignEmail: builder.mutation<EmailResult, EmailRequest>({
      query: body => ({ url: 'superadmin/CampaignSendMail/', method: 'POST', body }),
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
  useCampaignContactsQuery, useCampaignEmployeesQuery, useSendCampaignEmailMutation,
  useSalesRegistrationsQuery, useEditSalesRegistrationMutation, useExportSalesRegistrationsMutation,
  useCampaignPageQuery, useAllCampaignsQuery, useSearchCampaignsQuery, useFilterCampaignsQuery,
  useCampaignKPIQuery, useLazyCampaignDetailQuery, useCreateCampaignMutation,
  useUpdateCampaignMutation, useDeleteCampaignMutation, useExportCampaignsMutation,
  useCampaignTemplatesQuery, useCampaignTemplatesAllQuery, useLazyCampaignTemplateDetailQuery,
  useCreateCampaignTemplateMutation, useUpdateCampaignTemplateMutation,
  usePatchCampaignTemplateStatusMutation, useDuplicateCampaignTemplateMutation,
  useDeleteCampaignTemplateMutation,
} = api;
