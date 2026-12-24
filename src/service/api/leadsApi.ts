import { baseApi, getTenantName, normalizeApiUrl } from '../baseApi';
import type { DemoRequestMutationPayload, DemoRequestRecord } from './demoRequestsApi';
import type { Deal, DealPayload } from './salesPipelineApi';

export interface LeadRecord {
  id: number;
  LeadId?: string | null;
  Salutation?: string | null;
  LeadFirstName?: string | null;
  LeadLastName?: string | null;
  LeadType?: string | null;
  CompanyName?: string | null;
  PhoneNo?: string | null;
  Mobile_No?: string | null;
  EmailId?: string | null;
  City?: string | null;
  State?: string | null;
  Country?: string | null;
  LeadSource?: string | null;
  LeadScore?: number | null;
  Lead_Stage?: string | null;
  Lead_Status?: string | null;
  Callconnected?: boolean | null;
  LeadDescription?: string | null;
  LeadQualifyStatus?: boolean | null;
  Lead_Owner?: string | null;
  Lead_Owner_Id?: number | { id?: number; username?: string; first_name?: string; last_name?: string } | null;
  Lead_Industry?: string | null;
  Deal_Created?: boolean | null;
  Notes?: string | null;
  Partner_Or_Customer_Leads?: string | null;
  Product_Name?: string | null;
  Product_Id?: number | { id?: number; Product_Name?: string } | null;
  Next_Followup_Date?: string | null;
  Created_Date?: string | null;
  Updated_Date?: string | null;
  [key: string]: any;
}

export interface LeadFunnelItem {
  key: string;
  label: string;
  count: number;
  percentage: number;
}

export interface LeadSourceBreakdown {
  source: string;
  count: number;
  percentage: number;
}

export interface LeadStageBreakdown {
  stage: string;
  count: number;
  percentage: number;
}

export interface LeadsKPIResponse {
  status?: boolean;
  total_leads: number;
  open_leads: number;
  qualified_leads: number;
  partner_leads: number;
  superadmin_leads: number;
  deal_created: number;
  cards?: Array<{ key: string; label: string; value: number }>;
  lead_funnel?: LeadFunnelItem[];
  stage_counts?: LeadStageBreakdown[];
  leads_by_source?: LeadSourceBreakdown[];
}

export interface LeadsChartsResponse {
  status?: boolean;
  total_leads: number;
  lead_funnel: LeadFunnelItem[];
  stage_counts: LeadStageBreakdown[];
  leads_by_source: LeadSourceBreakdown[];
}

export interface PaginatedLeadsResponse {
  count: number;
  page?: number;
  next: string | null;
  previous: string | null;
  results: LeadRecord[];
}

export interface LeadsFilterPayload {
  Lead_Status?: string;
  Lead_Stage?: string;
  Lead_Industry?: string;
  Product_Name?: string;
  Partner_Or_Customer_Leads?: string;
  LeadType?: string;
  LeadSource?: string;
  Product_Id?: number | string;
  Partner_Id?: number | string;
  Lead_Owner_Id?: number | string;
  LeadQualifyStatus?: boolean;
  Unassigned?: boolean;
  Organization_Id?: number | string;
  fromdate?: string;
  todate?: string;
  page?: number;
  search?: string;
}

interface UserLookupRow {
  Lookupname?: string;
  Values?: unknown;
  Defaultvalue?: string | null;
  Is_Deleted?: boolean;
}

export interface LeadDropdownOption {
  id?: number | string;
  label: string;
  value: string;
}

export interface GrowthLookupValues {
  lead_sources: string[];
  lead_stages: string[];
  lead_statuses: string[];
  lead_industries: string[];
  request_sources: string[];
  demo_modes: string[];
  demo_statuses: string[];
  demo_slots: string[];
  campaign_audiences: string[];
  campaign_channels: string[];
  campaign_objectives: string[];
  campaign_statuses: string[];
  recruitment_statuses: string[];
  recruitment_channels: string[];
  template_channels: string[];
  template_categories: string[];
  template_statuses: string[];
  referrer_types: string[];
  referral_statuses: string[];
  pipeline_stages: string[];
  deal_owners: string[];
  conversion_dimensions: string[];
  conversion_periods: string[];
}

type GrowthLookupKey = keyof GrowthLookupValues;

export interface LeadsLookupsResponse {
  growth: Partial<GrowthLookupValues>;
  defaults: Partial<Record<GrowthLookupKey, string>>;
  statuses: string[];
  stages: string[];
  sources: string[];
  industries: string[];
}

const lookupNames: Record<GrowthLookupKey, string[]> = {
  lead_sources: ['Lead Source', 'Lead Sources'],
  lead_stages: ['Lead Stage', 'Lead Stages'],
  lead_statuses: ['Lead Status', 'Lead Statuses'],
  lead_industries: ['Lead Industry', 'Lead Industries', 'Industry'],
  request_sources: ['Request Source', 'Demo Request Source', 'Demo Source'],
  demo_modes: ['Demo Mode', 'Demo Modes'],
  demo_statuses: ['Demo Request Status', 'Demo Status'],
  demo_slots: ['Demo Time Slot', 'Preferred Time Slot', 'Demo Time Slots'],
  campaign_audiences: ['Campaign Target Audience', 'Campaign Target Audiences', 'Target Audience', 'Target Audiences', 'Campaign Audience', 'Campaign Audiences'],
  campaign_channels: ['Campaign Channel', 'Campaign Channels', 'Marketing Channel'],
  campaign_objectives: ['Campaign Objective', 'Campaign Objectives'],
  campaign_statuses: ['Campaign Status', 'Campaign Statuses'],
  recruitment_statuses: ['Partner Recruitment Status', 'Recruitment Status'],
  recruitment_channels: ['Partner Recruitment Channel', 'Recruitment Channel'],
  template_channels: ['Template Channel', 'Template Channels'],
  template_categories: ['Template Category', 'Template Categories'],
  template_statuses: ['Template Status', 'Template Statuses'],
  referrer_types: ['Referrer Type', 'Referral Source', 'Referrer Types'],
  referral_statuses: ['Referral Status', 'Referral Tracking Status'],
  pipeline_stages: ['Pipeline Stage', 'Deal Stage', 'Pipeline Stages', 'Sales Pipeline Stage'],
  deal_owners: ['Deal Owner', 'Deal Owners', 'Sales Deal Owner'],
  conversion_dimensions: ['Conversion Breakdown Dimension', 'Conversion Dimensions'],
  conversion_periods: ['Conversion Reporting Period', 'Conversion Reporting Periods'],
};

const fixedChoices: Partial<GrowthLookupValues> = {
  demo_statuses: ['New', 'Scheduled', 'Completed', 'Converted', 'Cancelled / No-show'],
  template_statuses: ['Active', 'Inactive', 'Draft'],
  referrer_types: ['Partner', 'Customer', 'Employee', 'Other'],
  referral_statuses: ['Submitted', 'Contacted', 'Qualified', 'Demo Scheduled', 'Proposal Sent', 'Converted', 'Rejected', 'Expired'],
  conversion_dimensions: ['product', 'channel', 'campaign', 'region', 'partner'],
  conversion_periods: ['30', '90', '180'],
};

function normalizeLookupName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function lookupOption(raw: unknown) {
  if (typeof raw === 'string' || typeof raw === 'number') return String(raw).trim();
  if (!raw || typeof raw !== 'object') return '';
  const candidate = raw as { value?: unknown; label?: unknown; name?: unknown };
  const value = [candidate.value, candidate.label, candidate.name]
    .find((entry) => typeof entry === 'number' || (typeof entry === 'string' && entry.trim()));
  return value === undefined ? '' : String(value).trim();
}

function normalizeUserLookups(response: UserLookupRow[]): LeadsLookupsResponse {
  const rows = new Map<string, UserLookupRow>();
  for (const row of Array.isArray(response) ? response : []) {
    if (!row?.Is_Deleted && typeof row?.Lookupname === 'string') {
      const name = normalizeLookupName(row.Lookupname);
      if (!rows.has(name)) rows.set(name, row);
    }
  }
  const growth: Partial<GrowthLookupValues> = {};
  const defaults: LeadsLookupsResponse['defaults'] = {};
  for (const key of Object.keys(lookupNames) as GrowthLookupKey[]) {
    const row = lookupNames[key].map((name) => rows.get(normalizeLookupName(name))).find(Boolean);
    if (!row || !Array.isArray(row.Values)) continue;
    const allowed = fixedChoices[key];
    let values = row.Values.map(lookupOption).filter(Boolean);
    if (key === 'campaign_statuses' || key === 'recruitment_statuses') {
      // Preserve operational spelling without adding unconfigured options.
      const recruitment = key === 'recruitment_statuses';
      const names = recruitment ? ['Planned', 'Running', 'Completed'] : ['Draft', 'Scheduled', 'Running', 'Completed'];
      const unique = new Map<string, string>();
      for (const value of values) {
        const id = value.toLowerCase();
        if ([...value].length <= (recruitment ? 30 : 50) && !unique.has(id)) {
          unique.set(id, names.find(name => name.toLowerCase() === id) ?? value);
        }
      }
      values = [...unique.values()];
    }
    const canonical = allowed ? values.flatMap((value) =>
      allowed.filter((candidate) => candidate.toLowerCase() === value.toLowerCase())) : values;
    if (canonical.length) {
      growth[key] = [...new Set(canonical)];
      const configured = typeof row.Defaultvalue === 'string' ? row.Defaultvalue.trim().toLowerCase() : '';
      const selected = growth[key]?.find((value) => value.toLowerCase() === configured);
      if (selected) defaults[key] = selected;
    }
  }
  return {
    growth,
    defaults,
    statuses: growth.lead_statuses ?? [],
    stages: growth.lead_stages ?? [],
    sources: growth.lead_sources ?? [],
    industries: growth.lead_industries ?? [],
  };
}

export interface LeadMutationPayload {
  id?: number;
  LeadFirstName?: string;
  LeadLastName?: string;
  CompanyName?: string;
  EmailId?: string;
  PhoneNo?: string;
  Mobile_No?: string;
  Lead_Industry?: string;
  Product_Name?: string | null;
  Product_Id?: number | null;
  LeadSource?: string;
  Lead_Owner?: string | null;
  Lead_Owner_Id?: number | null;
  Lead_Status?: string;
  Lead_Stage?: string;
  LeadScore?: number;
  LeadQualifyStatus?: boolean;
  Callconnected?: boolean;
  Deal_Created?: boolean;
  Next_Followup_Date?: string | null;
  LeadDescription?: string | null;
  Notes?: string | null;
  Partner_Or_Customer_Leads?: string;
  LeadType?: string;
}

function normalizePaginatedLeads(res: any): PaginatedLeadsResponse {
  if (Array.isArray(res)) {
    return { count: res.length, page: 1, next: null, previous: null, results: res };
  }
  const results = Array.isArray(res?.results)
    ? res.results
    : Array.isArray(res?.data)
      ? res.data
      : [];
  return {
    count: typeof res?.count === 'number' ? res.count : results.length,
    page: typeof res?.page === 'number' ? res.page : undefined,
    next: res?.next ?? null,
    previous: res?.previous ?? null,
    results,
  };
}

export const leadsApi = baseApi.enhanceEndpoints({ addTagTypes: ['PipelineDeals'] }).injectEndpoints({
  endpoints: (builder) => ({
    getLeadsKPI: builder.query<LeadsKPIResponse, LeadsFilterPayload | void>({
      query: (params) => ({
        url: 'superadmin/LeadsKPI/',
        method: 'GET',
        params: params || undefined,
      }),
      providesTags: [{ type: 'Leads', id: 'KPI' }],
    }),

    getLeadsCharts: builder.query<LeadsChartsResponse, LeadsFilterPayload | void>({
      query: (params) => ({
        url: 'superadmin/LeadsCharts/',
        method: 'GET',
        params: params || undefined,
      }),
      providesTags: [{ type: 'Leads', id: 'CHARTS' }],
    }),

    getLeadsPaginated: builder.query<PaginatedLeadsResponse, { page?: number; page_size?: number } | void>({
      query: (params) => ({
        url: 'superadmin/LeadsListwithPagination/',
        method: 'GET',
        params: params || undefined,
      }),
      transformResponse: normalizePaginatedLeads,
      providesTags: [{ type: 'Leads', id: 'LIST' }],
    }),

    getPartnerLeadsPaginated: builder.query<PaginatedLeadsResponse, { page?: number; page_size?: number } | void>({
      query: (params) => ({
        url: 'superadmin/PartnerLeadsListwithPagination/',
        method: 'GET',
        params: params || undefined,
      }),
      transformResponse: normalizePaginatedLeads,
      providesTags: [{ type: 'Leads', id: 'LIST' }],
    }),

    getSuperAdminLeadsPaginated: builder.query<PaginatedLeadsResponse, { page?: number; page_size?: number } | void>({
      query: (params) => ({
        url: 'superadmin/SuperAdminLeadsListwithPagination/',
        method: 'GET',
        params: params || undefined,
      }),
      transformResponse: normalizePaginatedLeads,
      providesTags: [{ type: 'Leads', id: 'LIST' }],
    }),

    getLeadsListWithoutPagination: builder.query<LeadRecord[], void>({
      query: () => ({
        url: 'superadmin/LeadsListWithoutPagination/',
        method: 'GET',
      }),
      transformResponse: (res: any): LeadRecord[] => {
        if (Array.isArray(res)) return res;
        if (Array.isArray(res?.results)) return res.results;
        if (Array.isArray(res?.data)) return res.data;
        return [];
      },
      providesTags: [{ type: 'Leads', id: 'LIST' }],
    }),

    searchLeads: builder.query<PaginatedLeadsResponse, { search: string; page?: number }>({
      query: ({ search, page }) => ({
        url: 'superadmin/LeadsSearch/',
        method: 'GET',
        params: { search, ...(page ? { page } : {}) },
      }),
      transformResponse: normalizePaginatedLeads,
      providesTags: [{ type: 'Leads', id: 'LIST' }],
    }),

    filterLeads: builder.query<PaginatedLeadsResponse, LeadsFilterPayload>({
      query: (body) => ({
        url: 'superadmin/LeadsFilter/',
        method: 'POST',
        body,
      }),
      transformResponse: normalizePaginatedLeads,
      providesTags: [{ type: 'Leads', id: 'LIST' }],
    }),

    getLeadById: builder.query<LeadRecord, number | string>({
      query: (id) => ({
        url: 'superadmin/LeadsCRUD/',
        method: 'GET',
        params: { id },
      }),
      providesTags: (_res, _err, id) => [{ type: 'Leads', id }],
    }),

    createLead: builder.mutation<LeadRecord, LeadMutationPayload>({
      query: (body) => ({
        url: 'superadmin/LeadsCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        { type: 'Leads', id: 'LIST' },
        { type: 'Leads', id: 'KPI' },
        { type: 'Leads', id: 'CHARTS' },
      ],
    }),

    updateLead: builder.mutation<LeadRecord, LeadMutationPayload & { id: number }>({
      query: (body) => ({
        url: 'superadmin/LeadsCRUD/',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, _err, arg) => [
        { type: 'Leads', id: arg.id },
        { type: 'Leads', id: 'LIST' },
        { type: 'Leads', id: 'KPI' },
        { type: 'Leads', id: 'CHARTS' },
      ],
    }),

    deleteLead: builder.mutation<any, number | string>({
      query: (id) => ({
        url: 'superadmin/LeadsCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: [
        { type: 'Leads', id: 'LIST' },
        { type: 'Leads', id: 'KPI' },
        { type: 'Leads', id: 'CHARTS' },
      ],
    }),

    createDemoFromLead: builder.mutation<DemoRequestRecord, Pick<DemoRequestMutationPayload,
      'Contact_Email' | 'Phone_Number' | 'Demo_Mode' | 'Preferred_Demo_Date' | 'Preferred_Time_Slot' | 'Demo_Notes'> & { leadId: number }>({
      query: ({ leadId, ...body }) => ({
        url: `superadmin/Leads/${leadId}/ScheduleDemo/`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, error, { leadId }) => error ? [] : [
        { type: 'Leads', id: leadId }, { type: 'Leads', id: 'LIST' },
        { type: 'Leads', id: 'KPI' }, { type: 'Leads', id: 'CHARTS' },
        { type: 'DemoRequests', id: 'LIST' }, { type: 'DemoRequests', id: 'KPI' },
      ],
    }),

    createDealFromLead: builder.mutation<Deal, Pick<DealPayload, 'Deal_Name' | 'Deal_Stage' | 'Amount'> & { leadId: number }>({
      query: ({ leadId, ...body }) => ({
        url: `superadmin/Leads/${leadId}/ConvertDeal/`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, error, { leadId }) => error ? [] : [
        { type: 'Leads', id: leadId }, { type: 'Leads', id: 'LIST' },
        { type: 'Leads', id: 'KPI' }, { type: 'Leads', id: 'CHARTS' },
        { type: 'PipelineDeals', id: 'LIST' },
      ],
    }),

    getLeadProductDropdown: builder.query<LeadDropdownOption[], void>({
      query: () => ({
        url: 'superadmin/ProductMasterdropdownlist/',
        method: 'GET',
      }),
      transformResponse: (res: any): LeadDropdownOption[] => {
        const list = Array.isArray(res) ? res : Array.isArray(res?.results) ? res.results : Array.isArray(res?.data) ? res.data : [];
        return list
          .map((p: any) => ({
            id: p.id,
            label: String(p.Product_Name || p.name || '').trim(),
            value: String(p.Product_Name || p.name || '').trim(),
          }))
          .filter((p: LeadDropdownOption) => Boolean(p.label));
      },
    }),

    getLeadOwnersDropdown: builder.query<LeadDropdownOption[], void>({
      query: () => ({
        url: 'useradmin/UsersList/',
        method: 'GET',
      }),
      transformResponse: (res: any): LeadDropdownOption[] => {
        const list = Array.isArray(res) ? res : Array.isArray(res?.results) ? res.results : Array.isArray(res?.data) ? res.data : [];
        return list
          .map((u: any) => {
            const fullName = [u.first_name, u.last_name].filter(Boolean).join(' ').trim() || u.username || u.email || '';
            return {
              id: u.id,
              label: fullName,
              value: fullName,
            };
          })
          .filter((u: LeadDropdownOption) => Boolean(u.label));
      },
    }),

    getGrowthUserLookups: builder.query<LeadsLookupsResponse, void>({
      query: () => ({ url: 'useradmin/Userlookuplist/', method: 'GET' }),
      transformResponse: normalizeUserLookups,
      providesTags: [{ type: 'Leads', id: 'LOOKUPS' }],
    }),
  }),
  overrideExisting: false,
});

export async function downloadLeadsExportCsv(params?: LeadsFilterPayload): Promise<void> {
  const host = normalizeApiUrl();
  const tenant = getTenantName() || 'pegatto_superadmin';
  const qs = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
  }
  const url = `${host}/${tenant}/superadmin/LeadsExport/${qs.toString() ? `?${qs.toString()}` : ''}`;
  const dbName = (typeof window !== 'undefined' && localStorage.getItem('DBName')) || 'crmuseradmin1';
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('token') || localStorage.getItem('accesstoken') || localStorage.getItem('access_token') || ''
      : '';

  const headers: Record<string, string> = { db: dbName, Db: dbName };
  if (token && token !== 'null' && token !== 'undefined') {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`Export failed (${res.status})`);
  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = 'leads_export.csv';
  a.click();
  URL.revokeObjectURL(blobUrl);
}

export const {
  useGetLeadsKPIQuery,
  useGetLeadsChartsQuery,
  useGetLeadsPaginatedQuery,
  useGetPartnerLeadsPaginatedQuery,
  useGetSuperAdminLeadsPaginatedQuery,
  useGetLeadsListWithoutPaginationQuery,
  useSearchLeadsQuery,
  useFilterLeadsQuery,
  useGetLeadByIdQuery,
  useCreateLeadMutation,
  useUpdateLeadMutation,
  useDeleteLeadMutation,
  useCreateDemoFromLeadMutation,
  useCreateDealFromLeadMutation,
  useGetLeadProductDropdownQuery,
  useGetLeadOwnersDropdownQuery,
  useGetGrowthUserLookupsQuery: useGetLeadsLookupsQuery,
} = leadsApi;
