import { baseApi, getTenantName, normalizeApiUrl } from '../baseApi';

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
  Partner_Or_Customer_Leads?: string;
  LeadType?: string;
  LeadSource?: string;
  Product_Id?: number | string;
  Partner_Id?: number | string;
  Lead_Owner_Id?: number | string;
  LeadQualifyStatus?: boolean;
  Organization_Id?: number | string;
  fromdate?: string;
  todate?: string;
  page?: number;
  search?: string;
}

export interface LeadLookupGroup {
  id?: number;
  Lookupname?: string;
  Values?: Array<string | { id?: string | number; value?: string; label?: string; name?: string }>;
}

export interface LeadDropdownOption {
  id?: number | string;
  label: string;
  value: string;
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
  Product_Name?: string;
  Product_Id?: number;
  LeadSource?: string;
  Lead_Owner?: string;
  Lead_Owner_Id?: number;
  Lead_Status?: string;
  Lead_Stage?: string;
  LeadScore?: number;
  LeadQualifyStatus?: boolean;
  Deal_Created?: boolean;
  Next_Followup_Date?: string | null;
  LeadDescription?: string;
  Notes?: string;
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

export const leadsApi = baseApi.injectEndpoints({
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

    createDemoFromLead: builder.mutation<any, Record<string, any>>({
      query: (body) => ({
        url: 'superadmin/DemoRequestCRUD/',
        method: 'POST',
        body,
      }),
    }),

    createDealFromLead: builder.mutation<any, Record<string, any>>({
      query: (body) => ({
        url: 'superadmin/DealCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        { type: 'Leads', id: 'LIST' },
        { type: 'Leads', id: 'KPI' },
        { type: 'Leads', id: 'CHARTS' },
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

    getLeadUserLookups: builder.query<LeadLookupGroup[], void>({
      query: () => ({
        url: 'useradmin/Userlookuplist/',
        method: 'GET',
      }),
      transformResponse: (res: any): LeadLookupGroup[] => {
        if (Array.isArray(res)) return res;
        if (Array.isArray(res?.results)) return res.results;
        if (Array.isArray(res?.data)) return res.data;
        return [];
      },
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
  useGetLeadUserLookupsQuery,
} = leadsApi;
