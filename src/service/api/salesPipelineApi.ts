import { baseApi } from '../baseApi';

export const DEAL_PAGE_SIZE = 10;
export type DealTab = 'all' | 'my' | 'open' | 'won' | 'lost';

export interface DealFilters {
  tab?: DealTab;
  search?: string;
  Product_Id?: number;
  Product_Name?: string;
  Deal_Stage?: string;
  fromdate?: string;
  todate?: string;
}

export interface DealPayload {
  Deal_Name: string | null;
  Account_Name: string | null;
  Contact_Person: string | null;
  Contact_Email: string | null;
  Product_Id: number | null;
  Product_Name: string | null;
  Amount: number | null;
  Deal_Stage: string;
  Deal_Probablity: string | null;
  ExpClosing_Date: string | null;
  Deal_Owner: string | null;
  Deal_Owner_Id: number | null;
  Lead_Source: string | null;
  Deal_Note: string | null;
  Won_Deal_Date?: string | null;
}

export interface Deal extends Omit<DealPayload, 'Product_Id' | 'Deal_Stage' | 'Deal_Note' | 'Deal_Owner_Id'> {
  id: number;
  Deal_Id: string | null;
  Product_Id: number | { id: number; Product_Name: string } | null;
  Deal_Stage: string | null;
  Deal_Owner_Id?: number | { id: number } | null;
  Deal_Note?: string | null;
}

interface DealPage {
  count: number;
  results: Deal[];
}

interface DealPipeline {
  tab_counts: Record<DealTab, number>;
  stages: { stage: string; count: number; total_amount: number; deals: Deal[] }[];
}

interface DealKPI {
  total_pipeline_value: number;
  active_deals: number;
  weighted_value: number;
  expected_closure_this_qtr: number;
  deals_won_ytd: number;
  sales_pipeline_funnel: { stages: { key: string; label: string; count: number; percentage: number }[] };
  pipeline_by_product: { breakdown: { product: string; value: number; count: number; percentage: number }[] };
  key_insights: { win_rate: number; avg_sales_cycle_days: number; avg_deal_size: number; forecast_next_qtr: number };
}

const listTag = { type: 'PipelineDeals', id: 'LIST' } as const;
const dealTag = (id: number) => ({ type: 'PipelineDeals', id } as const);

const api = baseApi.enhanceEndpoints({ addTagTypes: ['PipelineDeals'] }).injectEndpoints({
  endpoints: (builder) => ({
    dealPage: builder.query<DealPage, number>({
      query: (page) => ({ url: 'superadmin/DealListWithPagination/', params: { page, page_size: DEAL_PAGE_SIZE } }),
      providesTags: [listTag],
    }),
    allDeals: builder.query<Deal[], void>({
      query: () => 'superadmin/DealListWithoutPagination/',
      providesTags: [listTag],
    }),
    searchDeals: builder.query<DealPage, { search: string; page: number }>({
      query: (params) => ({ url: 'superadmin/DealSearch/', params: { ...params, page_size: DEAL_PAGE_SIZE } }),
      providesTags: [listTag],
    }),
    filterDeals: builder.query<DealPage, DealFilters & { page: number }>({
      query: (body) => ({ url: 'superadmin/DealFilter/', method: 'POST', body }),
      providesTags: [listTag],
    }),
    dealPipeline: builder.query<DealPipeline, DealFilters>({
      query: (params) => ({ url: 'superadmin/DealPipeline/', params }),
      providesTags: [listTag],
    }),
    dealKPI: builder.query<DealKPI, DealFilters>({
      query: (params) => ({ url: 'superadmin/DealKPI/', params }),
      providesTags: [listTag],
    }),
    dealDetail: builder.query<Deal, number>({
      query: (id) => ({ url: 'superadmin/DealCRUD/', params: { id } }),
      providesTags: (_result, _error, id) => [dealTag(id)],
    }),
    createDeal: builder.mutation<Deal, DealPayload>({
      query: (body) => ({ url: 'superadmin/DealCRUD/', method: 'POST', body }),
      invalidatesTags: (_result, error) => error ? [] : [listTag],
    }),
    updateDeal: builder.mutation<Deal, Partial<DealPayload> & { id: number }>({
      query: (body) => ({ url: 'superadmin/DealCRUD/', method: 'PATCH', body }),
      invalidatesTags: (_result, error, { id }) => error ? [] : [listTag, dealTag(id)],
    }),
    deleteDeal: builder.mutation<Deal, number>({
      query: (id) => ({ url: 'superadmin/DealCRUD/', method: 'DELETE', params: { id } }),
      invalidatesTags: (_result, error, id) => error ? [] : [listTag, dealTag(id)],
    }),
    exportDeals: builder.mutation<string, DealFilters>({
      query: (params) => ({
        url: 'superadmin/DealExport/',
        params,
        responseHandler: (response) => response.ok ? response.text() : response.json(),
      }),
    }),
  }),
});

export const {
  useDealPageQuery, useAllDealsQuery, useSearchDealsQuery, useFilterDealsQuery,
  useDealPipelineQuery, useDealKPIQuery, useDealDetailQuery, useCreateDealMutation,
  useUpdateDealMutation, useDeleteDealMutation, useExportDealsMutation,
} = api;
