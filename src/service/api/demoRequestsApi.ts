import { baseApi, getTenantName, normalizeApiUrl } from '../baseApi';

export interface DemoRequestRecord {
  id: number;
  Demo_Request_ID?: string | null;
  Company_Name: string;
  City?: string | null;
  Contact_Name: string;
  Contact_Email: string;
  Phone_Number: string;
  Product_Id?: number | { id?: number; Product_Name?: string } | null;
  Product?: string | null;
  Request_Source: string;
  Demo_Mode: string;
  Preferred_Demo_Date: string;
  Preferred_Time_Slot: string;
  Assigned_Specialist?: number | { id?: number; first_name?: string; last_name?: string; username?: string } | null;
  Status: string;
  Demo_Notes?: string | null;
  Requested_On?: string | null;
  Updated_At?: string | null;
  [key: string]: any;
}

export interface DemoRequestKPIResponse {
  status?: boolean;
  total_requests: number;
  new_requests: number;
  scheduled_requests: number;
  completed_requests: number;
  converted_requests: number;
  cancelled_requests: number;
  cards?: Array<{ key: string; label: string; value: number }>;
}

export interface PaginatedDemoRequestsResponse {
  count: number;
  page?: number;
  next: string | null;
  previous: string | null;
  results: DemoRequestRecord[];
}

export interface DemoRequestFilterPayload {
  Status?: string;
  Demo_Mode?: string;
  Request_Source?: string;
  Product_Id?: number | string;
  Product?: string;
  Assigned_Specialist?: number | string;
  Organization_Id?: number | string;
  fromdate?: string;
  todate?: string;
  page?: number;
  search?: string;
}

export interface DemoRequestMutationPayload {
  id?: number;
  Company_Name: string;
  City?: string | null;
  Contact_Name: string;
  Contact_Email: string;
  Phone_Number: string;
  Product_Id?: number | null;
  Product?: string | null;
  Request_Source: string;
  Demo_Mode: string;
  Preferred_Demo_Date: string;
  Preferred_Time_Slot: string;
  Assigned_Specialist?: number | null;
  Status: string;
  Demo_Notes?: string | null;
}

function normalizePaginatedDemos(res: any): PaginatedDemoRequestsResponse {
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

export const demoRequestsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDemoRequestsKPI: builder.query<DemoRequestKPIResponse, DemoRequestFilterPayload | void>({
      query: (params) => ({
        url: 'superadmin/DemoRequestKPI/',
        method: 'GET',
        params: params || undefined,
      }),
      providesTags: [{ type: 'DemoRequests', id: 'KPI' }],
    }),

    getDemoRequestsPaginated: builder.query<PaginatedDemoRequestsResponse, { page?: number; page_size?: number } | void>({
      query: (params) => ({
        url: 'superadmin/DemoRequestListwithPagination/',
        method: 'GET',
        params: params || undefined,
      }),
      transformResponse: normalizePaginatedDemos,
      providesTags: [{ type: 'DemoRequests', id: 'LIST' }],
    }),

    getDemoRequestsListWithoutPagination: builder.query<DemoRequestRecord[], void>({
      query: () => ({
        url: 'superadmin/DemoRequestListWithoutPagination/',
        method: 'GET',
      }),
      transformResponse: (res: any): DemoRequestRecord[] => {
        if (Array.isArray(res)) return res;
        if (Array.isArray(res?.results)) return res.results;
        if (Array.isArray(res?.data)) return res.data;
        return [];
      },
      providesTags: [{ type: 'DemoRequests', id: 'LIST' }],
    }),

    searchDemoRequests: builder.query<PaginatedDemoRequestsResponse, { search: string; page?: number }>({
      query: ({ search, page }) => ({
        url: 'superadmin/DemoRequestSearch/',
        method: 'GET',
        params: { search, ...(page ? { page } : {}) },
      }),
      transformResponse: normalizePaginatedDemos,
      providesTags: [{ type: 'DemoRequests', id: 'LIST' }],
    }),

    filterDemoRequests: builder.query<PaginatedDemoRequestsResponse, DemoRequestFilterPayload>({
      query: (body) => ({
        url: 'superadmin/DemoRequestFilter/',
        method: 'POST',
        body,
      }),
      transformResponse: normalizePaginatedDemos,
      providesTags: [{ type: 'DemoRequests', id: 'LIST' }],
    }),

    getDemoRequestById: builder.query<DemoRequestRecord, number | string>({
      query: (id) => ({
        url: 'superadmin/DemoRequestCRUD/',
        method: 'GET',
        params: { id },
      }),
      providesTags: (_res, _err, id) => [{ type: 'DemoRequests', id }],
    }),

    createDemoRequest: builder.mutation<DemoRequestRecord, DemoRequestMutationPayload>({
      query: (body) => ({
        url: 'superadmin/DemoRequestCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        { type: 'DemoRequests', id: 'LIST' },
        { type: 'DemoRequests', id: 'KPI' },
      ],
    }),

    updateDemoRequest: builder.mutation<DemoRequestRecord, Partial<DemoRequestMutationPayload> & { id: number }>({
      query: (body) => ({
        url: 'superadmin/DemoRequestCRUD/',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, _err, arg) => [
        { type: 'DemoRequests', id: arg.id },
        { type: 'DemoRequests', id: 'LIST' },
        { type: 'DemoRequests', id: 'KPI' },
      ],
    }),

    deleteDemoRequest: builder.mutation<any, number | string>({
      query: (id) => ({
        url: 'superadmin/DemoRequestCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: [
        { type: 'DemoRequests', id: 'LIST' },
        { type: 'DemoRequests', id: 'KPI' },
      ],
    }),
  }),
  overrideExisting: false,
});

export async function downloadDemoRequestsExportCsv(params?: DemoRequestFilterPayload): Promise<void> {
  const host = normalizeApiUrl();
  const tenant = getTenantName() || 'pegatto_superadmin';
  const qs = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
  }
  const url = `${host}/${tenant}/superadmin/DemoRequestExport/${qs.toString() ? `?${qs.toString()}` : ''}`;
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
  a.download = 'demo_requests_export.csv';
  a.click();
  URL.revokeObjectURL(blobUrl);
}

export const {
  useGetDemoRequestsKPIQuery,
  useGetDemoRequestsPaginatedQuery,
  useGetDemoRequestsListWithoutPaginationQuery,
  useSearchDemoRequestsQuery,
  useFilterDemoRequestsQuery,
  useGetDemoRequestByIdQuery,
  useCreateDemoRequestMutation,
  useUpdateDemoRequestMutation,
  useDeleteDemoRequestMutation,
} = demoRequestsApi;
