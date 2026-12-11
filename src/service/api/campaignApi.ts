import { baseApi } from '../baseApi';

export const CAMPAIGN_PAGE_SIZE = 10;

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

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Campaigns'] }).injectEndpoints({
  endpoints: (builder) => ({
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
  }),
});

export const {
  useCampaignPageQuery, useAllCampaignsQuery, useSearchCampaignsQuery, useFilterCampaignsQuery,
  useCampaignKPIQuery, useLazyCampaignDetailQuery, useCreateCampaignMutation,
  useUpdateCampaignMutation, useDeleteCampaignMutation, useExportCampaignsMutation,
} = api;
