import { baseApi } from '../baseApi';

// --------------------------------------------------
// TYPES
// --------------------------------------------------

export type SupportDateFilter =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'this_month'
  | 'this_year'
  | 'custom';

export type SupportTicketFilter = 'recent' | 'overdue' | 'critical' | 'unassigned';

export interface SupportDashboardFilters {
  date_filter?: SupportDateFilter;
  start_date?: string;
  end_date?: string;
  assigned_to_id?: number;
  partner_id?: number;
  team_member_id?: number;
  status?: string;
  priority?: string;
  category?: string;
  search?: string;
}

export interface SupportTicketListFilters extends SupportDashboardFilters {
  page?: number;
  page_size?: number;
  ticket_filter?: SupportTicketFilter;
}

export interface SupportSummaryMetric {
  Metric: string;
  Value: number;
}

export interface SupportPeriodComparison {
  Previous_Start_Date: string;
  Previous_End_Date: string;
  Previous_Total: number;
  Previous_Resolved: number;
  Total_Change_Percentage: number | null;
  Resolved_Change_Percentage: number | null;
}

export interface SupportStatusItem {
  Status: string;
  Count: number;
}

export interface SupportPriorityItem {
  Priority: string;
  Count: number;
}

export interface SupportCategoryItem {
  Category: string;
  Count: number;
}

export interface SupportSourceItem {
  Source: string;
  Count: number;
}

export interface SupportTrendItem {
  Month: string;
  Created: number;
  Resolved: number;
}

export interface SupportAgentPerformanceItem {
  Assigned_To: number;
  Agent: string;
  Total: number;
  Resolved: number;
  Overdue: number;
  Resolution_Percentage: number;
}

export interface SupportAgingItem {
  Age: string;
  Count: number;
}

export interface PartnerWiseCountItem {
  Partner_Id: number;
  Partner_Name: string | null;
  Count: number;
  Resolved?: number;
  Resolution_Percentage?: number;
}

export interface TeamMemberCountItem {
  Type: string;
  Count: number;
}

export interface CustomerSupportDashboardResponse {
  summary: SupportSummaryMetric[];
  period_comparison: SupportPeriodComparison | null;
  tickets_by_status: SupportStatusItem[];
  tickets_by_priority: SupportPriorityItem[];
  tickets_by_category: SupportCategoryItem[];
  tickets_by_source: SupportSourceItem[];
  ticket_trend: SupportTrendItem[];
  agent_performance: SupportAgentPerformanceItem[];
  ticket_aging: SupportAgingItem[];
}

export interface PartnerSupportDashboardResponse {
  summary: SupportSummaryMetric[];
  period_comparison: SupportPeriodComparison | null;
  tickets_by_status: SupportStatusItem[];
  tickets_by_priority: SupportPriorityItem[];
  tickets_by_category: SupportCategoryItem[];
  ticket_trend: SupportTrendItem[];
  partner_wise_count: PartnerWiseCountItem[];
  team_member_count: TeamMemberCountItem[];
  agent_performance: SupportAgentPerformanceItem[];
}

export interface SupportTicketRow {
  id: number;
  TicketManagement_Id: string;
  Subject: string | null;
  Related_Module: string | null;
  Name: string | null;
  Customer_Name: string | null;
  Partner_Id?: number | null;
  Partner_Name?: string | null;
  PartnerTeamMember_Id?: number | null;
  Ticket_Status: string;
  Priority: string;
  Category: string | null;
  Source: string | null;
  SLA: string | null;
  SLA_Status: 'on_track' | 'at_risk' | 'breached' | string;
  Assigned_To: number | null;
  Assigned_To_Name: string | null;
  Created_Date: string;
  Updated_Date: string | null;
  Due_Date: string | null;
  Closed_Date: string | null;
}

export interface SupportTicketListResponse {
  count: number;
  page: number;
  page_size: number;
  data: SupportTicketRow[];
}

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function cleanParams(params?: object): Record<string, string | number> | undefined {
  if (!params) return undefined;
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      out[k] = typeof v === 'string' || typeof v === 'number' ? v : String(v);
    }
  }
  return Object.keys(out).length ? out : undefined;
}

export function getSummaryMetric(summary: SupportSummaryMetric[] | undefined, metric: string): number {
  return summary?.find((m) => m.Metric === metric)?.Value ?? 0;
}

// --------------------------------------------------
// RTK QUERY API
// --------------------------------------------------

export type PerformanceParams = {
  start_date: string;
  end_date: string;
  support_type: string;
  product_id?: string;
  agent_id?: string;
  group?: string;
};

export type SupportFormat = 'csv' | 'xlsx' | 'pdf';
type Option = { id: number; name: string };
type PerformanceOptions = { products: Option[]; agents: Option[]; groups: string[] };
type Metrics = Record<'total_tickets' | 'resolved' | 'in_progress' | 'avg_assignment_minutes'
  | 'avg_resolution_hours' | 'sla_compliance', number | null>;
type PerformanceReport = {
  kpis: Metrics;
  changes: Metrics;
  ticket_trend: { day: string; created: number; resolved: number; sla: number | null }[];
  tickets_by_status: { name: string; value: number }[];
  category_breakdown: { name: string; count: number; pct: number }[];
  team_performance: (Option & {
    assigned: number; resolved: number; avg_resolution_hours: number | null; sla: number | null;
  })[];
  key_insights: string[];
  sla_eligible: number;
};

export const supportDashboardsApi = baseApi
  .enhanceEndpoints({ addTagTypes: ['SupportDashboards'] })
  .injectEndpoints({
    endpoints: (builder) => ({
      getSupportPerformanceDashboard: builder.query<PerformanceReport, PerformanceParams>({
        query: params => ({ url: 'superadmin/SupportPerformanceDashboardAPI/', params }),
        transformResponse: (res: { data: PerformanceReport }) => res.data,
        providesTags: ['SupportDashboards'],
      }),
      getSupportPerformanceFilters: builder.query<PerformanceOptions, void>({
        query: () => 'superadmin/SupportPerformanceFiltersAPI/',
        transformResponse: (res: { data: PerformanceOptions }) => res.data,
        providesTags: ['SupportDashboards'],
      }),
      exportSupportPerformance: builder.mutation<void, PerformanceParams & { format: SupportFormat }>({
        async queryFn(params, _api, _extra, request) {
          const result = await request({
            url: 'superadmin/SupportPerformanceExportAPI/',
            params,
            responseHandler: response => response.ok ? response.blob() : response.text(),
          });
          if (result.error) return { error: result.error };
          const file = result.data as Blob;
          const mime = {
            csv: 'text/csv', pdf: 'application/pdf',
            xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          };
          if (!file.size || file.type.split(';')[0] !== mime[params.format]) {
            return { error: { status: 'CUSTOM_ERROR', error: 'Invalid support report' } };
          }
          const link = document.createElement('a');
          const url = URL.createObjectURL(file);
          try {
            link.href = url;
            link.download = `support-performance-${params.start_date}-${params.end_date}.${params.format}`;
            document.body.appendChild(link);
            link.click();
          } finally {
            link.remove();
            setTimeout(URL.revokeObjectURL.bind(URL, url), 1000);
          }
          return { data: undefined };
        },
      }),
      customerSupportDashboard: builder.query<
        CustomerSupportDashboardResponse,
        SupportDashboardFilters | void
      >({
        query: (params) => ({
          url: 'superadmin/CustomerSupportDashboard/',
          params: cleanParams(params || undefined),
        }),
        providesTags: ['SupportDashboards'],
      }),
      customerSupportTicketList: builder.query<
        SupportTicketListResponse,
        SupportTicketListFilters | void
      >({
        query: (params) => ({
          url: 'superadmin/CustomerSupportTicketList/',
          params: cleanParams(params || undefined),
        }),
        providesTags: ['SupportDashboards'],
      }),
      partnerSupportDashboard: builder.query<
        PartnerSupportDashboardResponse,
        SupportDashboardFilters | void
      >({
        query: (params) => ({
          url: 'superadmin/PartnerSupportDashboard/',
          params: cleanParams(params || undefined),
        }),
        providesTags: ['SupportDashboards'],
      }),
      partnerSupportTicketList: builder.query<
        SupportTicketListResponse,
        SupportTicketListFilters | void
      >({
        query: (params) => ({
          url: 'superadmin/PartnerSupportTicketList/',
          params: cleanParams(params || undefined),
        }),
        providesTags: ['SupportDashboards'],
      }),
    }),
    overrideExisting: false,
  });

export const {
  useGetSupportPerformanceDashboardQuery,
  useGetSupportPerformanceFiltersQuery,
  useExportSupportPerformanceMutation,
  useCustomerSupportDashboardQuery,
  useCustomerSupportTicketListQuery,
  usePartnerSupportDashboardQuery,
  usePartnerSupportTicketListQuery,
} = supportDashboardsApi;
