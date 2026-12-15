import { baseApi } from "../baseApi";

export type SupportDateFilter =
  | "today"
  | "yesterday"
  | "this_week"
  | "this_month"
  | "this_year";

export interface SupportFilterParams {
  date_filter?: SupportDateFilter | "";
}

export interface PartnerSupportSummaryResponse {
  metrics?: Array<{ Metric: string; Value: number }>;
  period_comparison?: {
    Total_Change_Percentage?: number;
    Resolved_Change_Percentage?: number;
  };
}

export interface PartnerSupportListParams extends SupportFilterParams {
  ticket_filter?: "recent" | "overdue" | "critical" | "unassigned";
  page?: number;
  page_size?: number;
}

export const supportDashboardsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    partnerSupportSummary: builder.query<
      PartnerSupportSummaryResponse,
      SupportFilterParams | void
    >({
      query: (params) => ({
        url: "superadmin/PartnerSupportSummary/",
        method: "GET",
        params: params ?? undefined,
      }),
    }),
    partnerSupportTicketsByStatus: builder.query<
      Array<{ Status: string; Count: number }>,
      SupportFilterParams | void
    >({
      query: (params) => ({
        url: "superadmin/PartnerSupportTicketsByStatus/",
        method: "GET",
        params: params ?? undefined,
      }),
    }),
    partnerSupportTicketsByPriority: builder.query<
      Array<{ Priority: string; Count: number }>,
      SupportFilterParams | void
    >({
      query: (params) => ({
        url: "superadmin/PartnerSupportTicketsByPriority/",
        method: "GET",
        params: params ?? undefined,
      }),
    }),
    partnerSupportTicketsByCategory: builder.query<
      Array<{ Category: string; Count: number }>,
      SupportFilterParams | void
    >({
      query: (params) => ({
        url: "superadmin/PartnerSupportTicketsByCategory/",
        method: "GET",
        params: params ?? undefined,
      }),
    }),
    partnerSupportTicketTrend: builder.query<
      Array<{ Month: string; Created: number; Resolved: number }>,
      SupportFilterParams | void
    >({
      query: (params) => ({
        url: "superadmin/PartnerSupportTicketTrend/",
        method: "GET",
        params: params ?? undefined,
      }),
    }),
    partnerSupportPartnerWiseCount: builder.query<
      Array<{ Partner_Name: string; Ticket_Count: number }>,
      SupportFilterParams | void
    >({
      query: (params) => ({
        url: "superadmin/PartnerSupportPartnerWiseCount/",
        method: "GET",
        params: params ?? undefined,
      }),
    }),
    partnerSupportTeamMemberCount: builder.query<
      Array<{ Member_Name: string; Ticket_Count: number }>,
      SupportFilterParams | void
    >({
      query: (params) => ({
        url: "superadmin/PartnerSupportTeamMemberCount/",
        method: "GET",
        params: params ?? undefined,
      }),
    }),
    partnerSupportTopPartners: builder.query<
      Array<{ Partner_Name: string; Ticket_Count: number }>,
      SupportFilterParams | void
    >({
      query: (params) => ({
        url: "superadmin/PartnerSupportTopPartners/",
        method: "GET",
        params: params ?? undefined,
      }),
    }),
    partnerSupportAgentPerformance: builder.query<
      Array<{
        Agent_Name: string;
        Resolved_Count: number;
        Avg_Resolution_Hours?: number;
      }>,
      SupportFilterParams | void
    >({
      query: (params) => ({
        url: "superadmin/PartnerSupportAgentPerformance/",
        method: "GET",
        params: params ?? undefined,
      }),
    }),
    partnerSupportResolutionRate: builder.query<
      Array<{ Partner_Name: string; Resolution_Rate: number }>,
      SupportFilterParams | void
    >({
      query: (params) => ({
        url: "superadmin/PartnerSupportResolutionRate/",
        method: "GET",
        params: params ?? undefined,
      }),
    }),
    partnerSupportTicketList: builder.query<
      { data: any[]; count: number },
      PartnerSupportListParams | void
    >({
      query: (params) => ({
        url: "superadmin/PartnerSupportTicketList/",
        method: "GET",
        params: params ?? undefined,
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  usePartnerSupportSummaryQuery,
  usePartnerSupportTicketsByStatusQuery,
  usePartnerSupportTicketsByPriorityQuery,
  usePartnerSupportTicketsByCategoryQuery,
  usePartnerSupportTicketTrendQuery,
  usePartnerSupportPartnerWiseCountQuery,
  usePartnerSupportTeamMemberCountQuery,
  usePartnerSupportTopPartnersQuery,
  usePartnerSupportAgentPerformanceQuery,
  usePartnerSupportResolutionRateQuery,
  usePartnerSupportTicketListQuery,
} = supportDashboardsApi;
