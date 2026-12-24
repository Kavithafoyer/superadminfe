import { baseApi } from '../baseApi';

export type RecruitmentStatus = string;

export interface RecruitmentPayload {
  Campaign_Name: string;
  Target_Region: string;
  Channels: string[];
  template_mappings?: Record<string, number>;
  Channel_Templates?: Record<string, number>;
  Period_Label: string;
  Start_Date: string | null;
  End_Date: string | null;
  Status: RecruitmentStatus;
  Reach: number;
}

export interface RecruitmentCampaign extends RecruitmentPayload {
  id: number;
  Recruitment_Campaign_ID: string;
  Tracking_Mode: 'Manual' | 'Live';
  Signups: number;
  Qualified: number;
  Onboarded: number;
  Certified: number;
  Conversion: number;
  Mail_Sent?: boolean;
}

export interface RecruitmentPartner { id: number; name: string; email: string; company_name?: string; partner_name?: string }

export interface CampaignLead {
  id: number;
  campaign: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  city: string;
  created: string;
  status: string;
  remarks: string;
  owner: string | null;
  application_id: number | null;
}

interface Filters {
  status: string;
  region: string;
  search: string;
  start_date?: string;
  end_date?: string;
}

interface CampaignPage {
  results: RecruitmentCampaign[];
  count: number;
  status_counts: Record<RecruitmentStatus | 'All', number>;
}

interface Dashboard {
  kpis: Record<'total_reach' | 'total_signups' | 'total_qualified' | 'total_onboarded' | 'total_certified', number>;
  regions: string[];
  funnel: { stage: string; count: number }[];
  by_region: { region: string; signups: number; pct: number }[];
  trend: { month: string; signups: number; cumulative: number }[];
}

interface Applicant {
  id: number;
  applicant_name: string | null;
  organisation_name: string | null;
  status: string;
  partners: { id: number; Legal_Name: string | null; Partner_Id: string; Status: string }[];
}

const prefix = 'superadmin/PartnerRecruitmentCampaign';
const api = baseApi.enhanceEndpoints({ addTagTypes: ['RecruitmentCampaigns'] }).injectEndpoints({
  endpoints: (builder) => ({
    campaignLeads: builder.query<{ count: number; results: CampaignLead[] }, { page: number; search: string; stage: string }>({
      query: params => ({ url: prefix + 'Leads/', params }),
      providesTags: ['RecruitmentCampaigns'],
    }),
    updateCampaignLead: builder.mutation<{ status: string; application_id: number | null }, {
      id: number; Status: string; Remarks: string; assign_to_me: boolean;
    }>({
      query: body => ({ url: prefix + 'Leads/', method: 'PATCH', body }),
      invalidatesTags: (_, error) => error ? [] : ['RecruitmentCampaigns'],
    }),
    recruitmentPartners: builder.query<RecruitmentPartner[], string>({
      query: (code) => ({ url: prefix + 'SendMail/', params: { Recruitment_Campaign_ID: code } }),
      keepUnusedDataFor: 0,
    }),
    sendRecruitmentMail: builder.mutation<
      { sent_count: number; failed_count: number; failed: { email: string; error: string }[]; register_url: string },
      { Recruitment_Campaign_ID: string; partners: Pick<RecruitmentPartner, 'id' | 'email'>[]; manual_emails: string[]; subject: string; message: string; recipient_contexts?: Record<string, { name: string; imported_name?: string }>; body?: string; register_base_url: string }
    >({
      query: (body) => ({ url: prefix + 'SendMail/', method: 'POST', body }),
      invalidatesTags: (_r, error) => error ? [] : ['RecruitmentCampaigns'],
    }),
    sendRecruitmentWhatsApp: builder.mutation<
      { sent_count: number; failed_count: number; failed: { phone: string; error: string }[]; register_url: string },
      { Recruitment_Campaign_ID: string; partners: { id: number; phone: string }[]; manual_phones: string[]; message: string; template_name?: string; language_code?: string; recipient_contexts?: Record<string, { name: string }>; register_base_url: string }
    >({
      query: (body) => ({ url: prefix + 'SendWhatsApp/', method: 'POST', body }),
    }),
    sendRecruitmentLinkedIn: builder.mutation<
      { status: boolean; Recruitment_Campaign_ID: string; post_id: string; register_url: string },
      { Recruitment_Campaign_ID: string; message: string; title?: string; author_urn?: string; include_link?: boolean; register_base_url: string }
    >({
      query: (body) => ({ url: prefix + 'SendLinkedIn/', method: 'POST', body }),
    }),
    recruitmentPage: builder.query<CampaignPage, Filters & { page: number }>({
      query: (params) => ({
        url: prefix + (params.search ? 'Search/' : params.region !== 'All' || params.status !== 'All' || params.start_date || params.end_date ? 'Filter/' : 'ListwithPagination/'),
        params: { ...params, page_size: 10 },
      }),
      providesTags: ['RecruitmentCampaigns'],
    }),
    recruitmentKPI: builder.query<Dashboard, Filters>({
      query: (params) => ({ url: prefix + 'KPI/', params }),
      providesTags: ['RecruitmentCampaigns'],
    }),
    recruitmentDetail: builder.query<RecruitmentCampaign, number>({
      query: (id) => ({ url: prefix + 'CRUD/', params: { id } }),
      providesTags: ['RecruitmentCampaigns'],
    }),
    recruitmentApplicants: builder.query<{ count: number; results: Applicant[] }, { id: number; page: number }>({
      query: (params) => ({ url: prefix + 'Applicants/', params }),
      providesTags: ['RecruitmentCampaigns'],
    }),
    saveRecruitmentCampaign: builder.mutation<RecruitmentCampaign, RecruitmentPayload & { id?: number }>({
      query: (body) => ({ url: prefix + 'CRUD/', method: body.id ? 'PATCH' : 'POST', body }),
      invalidatesTags: (_, error) => error ? [] : ['RecruitmentCampaigns'],
    }),
    deleteRecruitmentCampaign: builder.mutation<RecruitmentCampaign, number>({
      query: (id) => ({ url: prefix + 'CRUD/', method: 'DELETE', params: { id } }),
      invalidatesTags: (_, error) => error ? [] : ['RecruitmentCampaigns'],
    }),
    exportRecruitment: builder.mutation<string, Filters>({
      query: (params) => ({
        url: prefix + 'Export/', params,
        responseHandler: (response) => response.ok ? response.text() : response.json(),
      }),
    }),
  }),
});

export const {
  useCampaignLeadsQuery, useUpdateCampaignLeadMutation, useRecruitmentPartnersQuery, useSendRecruitmentMailMutation, useSendRecruitmentWhatsAppMutation, useSendRecruitmentLinkedInMutation, useRecruitmentPageQuery, useRecruitmentKPIQuery, useRecruitmentDetailQuery,
  useRecruitmentApplicantsQuery, useSaveRecruitmentCampaignMutation,
  useDeleteRecruitmentCampaignMutation, useExportRecruitmentMutation,
} = api;
