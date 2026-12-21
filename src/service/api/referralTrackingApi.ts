import { baseApi } from '../baseApi';

export const REFERRAL_PAGE_SIZE = 10;

export interface ReferralPayload {
  Referrer_Id: number | null;
  Referrer_Type: string;
  Referrer_Name: string | null;
  Referred_Company: string | null;
  Referred_Name: string | null;
  Referred_Email: string | null;
  Referred_Phone: string | null;
  Product_Id: number | null;
  Product: string | null;
  Status: string;
  Referred_Date: string | null;
  Deal_Value: string | null;
  Reward_Amount: string | null;
  Payout_Date: string | null;
  Notes: string | null;
}

export interface Referral extends Omit<ReferralPayload, 'Product_Id'> {
  id: number;
  Referral_ID: string;
  Product_Id: number | { id: number; Product_Name: string } | null;
}

interface ReferralPage {
  count: number;
  results: Referral[];
}

interface ReferralScope {
  search?: string;
  payout_status?: 'paid' | 'unpaid';
  Product_Id?: number;
  Product?: string;
  Referrer_Type?: string;
  fromdate?: string;
  todate?: string;
}

interface ReferralFilters extends ReferralScope {
  Status?: string;
}

interface ReferralSummary {
  cards: { key: string; label: string; value: number }[];
  total_referrals: number;
  submitted_referrals: number;
  qualified_referrals: number;
  demo_scheduled_referrals: number;
  proposal_sent_referrals: number;
  converted_referrals: number;
  referral_funnel: { key: string; label: string; count: number }[];
  referrals_by_source: {
    total: number;
    breakdown: { source: string; count: number; percentage: number }[];
  };
  top_referrers: {
    rank: number;
    referrer_name: string;
    referrer_type: string;
    referrals: number;
    conversions: number;
    rewards: number;
  }[];
}

const listTag = { type: 'Referrals', id: 'LIST' } as const;
const summaryTag = { type: 'Referrals', id: 'SUMMARY' } as const;
const detailTag = (id: number) => ({ type: 'Referrals', id } as const);
const refreshTags = [listTag, summaryTag];

const optionLists = {
  Partner: 'partner/PartnerWithoutPagination/',
  Customer: 'superadmin/CustomerAccountListWithoutPagination/',
  Employee: 'useradmin/UsersList/',
  Product: 'superadmin/ProductMasterListWithoutPagination/',
} as const;

export type ReferralListSource = keyof typeof optionLists;

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Referrals'] }).injectEndpoints({
  endpoints: (builder) => ({
    referralOptions: builder.query<{ id: number; label: string }[], ReferralListSource>({
      query: (source) => ({ url: optionLists[source], params: { purpose: 'referral' } }),
    }),
    referralPage: builder.query<ReferralPage, number>({
      query: (page) => ({ url: 'superadmin/ReferralTrackingListwithPagination/', params: { page, page_size: REFERRAL_PAGE_SIZE } }),
      providesTags: [listTag],
    }),
    allReferrals: builder.query<Referral[], void>({
      query: () => 'superadmin/ReferralTrackingListWithoutPagination/',
      providesTags: [listTag],
    }),
    searchReferrals: builder.query<ReferralPage, { search: string; page: number }>({
      query: (params) => ({ url: 'superadmin/ReferralTrackingSearch/', params: { ...params, page_size: REFERRAL_PAGE_SIZE } }),
      providesTags: [listTag],
    }),
    filterReferrals: builder.query<ReferralPage, ReferralFilters & { page: number }>({
      query: (body) => ({ url: 'superadmin/ReferralTrackingFilter/', method: 'POST', body }),
      providesTags: [listTag],
    }),
    referralKPI: builder.query<ReferralSummary, ReferralScope>({
      query: (params) => ({ url: 'superadmin/ReferralTrackingKPI/', params }),
      providesTags: [summaryTag],
    }),
    referralDashboard: builder.query<ReferralSummary, ReferralScope>({
      query: (params) => ({ url: 'superadmin/ReferralTrackingDashboard/', params }),
      providesTags: [summaryTag],
    }),
    referralDetail: builder.query<Referral, number>({
      query: (id) => ({ url: 'superadmin/ReferralTrackingCRUD/', params: { id } }),
      providesTags: (_record, _error, id) => [detailTag(id)],
    }),
    createReferral: builder.mutation<Referral, ReferralPayload>({
      query: (body) => ({ url: 'superadmin/ReferralTrackingCRUD/', method: 'POST', body }),
      invalidatesTags: (_result, error) => error ? [] : refreshTags,
    }),
    updateReferral: builder.mutation<Referral, Partial<ReferralPayload> & { id: number }>({
      query: (body) => ({ url: 'superadmin/ReferralTrackingCRUD/', method: 'PATCH', body }),
      invalidatesTags: (_result, error, { id }) => error ? [] : [...refreshTags, detailTag(id)],
    }),
    deleteReferral: builder.mutation<Referral, number>({
      query: (id) => ({ url: 'superadmin/ReferralTrackingCRUD/', method: 'DELETE', params: { id } }),
      invalidatesTags: (_result, error, id) => error ? [] : [...refreshTags, detailTag(id)],
    }),
    exportReferrals: builder.mutation<string, ReferralFilters>({
      query: (params) => ({
        url: 'superadmin/ReferralTrackingExport/',
        params,
        responseHandler: (response) => response.ok ? response.text() : response.json(),
      }),
    }),
  }),
});

export const {
  useReferralOptionsQuery,
  useReferralPageQuery, useAllReferralsQuery, useSearchReferralsQuery, useFilterReferralsQuery,
  useReferralKPIQuery, useReferralDashboardQuery, useReferralDetailQuery, useCreateReferralMutation,
  useUpdateReferralMutation, useDeleteReferralMutation, useExportReferralsMutation,
} = api;
