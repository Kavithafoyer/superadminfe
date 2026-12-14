import { baseApi } from "../baseApi";
import { normalizeApiUrl } from "../tenant";

export interface SLAPolicyRecord {
  id: number;
  Organization_Id: number;
  Policy_Name: string;
  Policy_Code: string;
  Module: string;
  Applies_To: string;
  Priority: "Critical" | "High" | "Medium" | "Low" | string;
  Response_Time: number;
  Response_Unit: "Minutes" | "Hours" | "Business Days" | string;
  Resolution_Time: number;
  Resolution_Unit: "Minutes" | "Hours" | "Business Days" | string;
  Business_Hours_Label: string;
  Notify_On_SLA_Breach: boolean;
  Notify_Before_Breach: boolean;
  Warning_Minutes: number;
  Auto_Escalate_On_Breach: boolean;
  SLA_Compliance_Dashboard: boolean;
  Include_SLA_In_Reports: boolean;
  Status: "Active" | "Inactive" | string;
  created_at?: string;
  updated_at?: string;
}

export type CreateSLAPolicyPayload = Omit<
  SLAPolicyRecord,
  "id" | "created_at" | "updated_at"
>;

export type UpdateSLAPolicyPayload = Partial<CreateSLAPolicyPayload> & {
  id: number;
};

export interface SLAEscalationLevelInput {
  Level_No: number;
  Level_Code: string;
  Escalate_To_Role: string;
  After_Breach_Value: number;
  After_Breach_Unit: "Minutes" | "Hours" | "Business Days" | string;
  Notify_Channels: string[];
}

export interface SLAEscalationLevelRecord extends SLAEscalationLevelInput {
  id: number;
  SLAPolicy_Id?: number;
}

export interface SLAEscalationBulkSavePayload {
  SLAPolicy_Id: number;
  levels: SLAEscalationLevelInput[];
}

export interface SLAEscalationEvaluatePayload {
  SLAPolicy_Id: number;
}

export interface SLAPolicyFilterPayload {
  Module?: string;
  Status?: string;
  Priority?: string;
  page?: number;
}

export interface PaginatedResponse<T> {
  results: T[];
  count: number;
  page?: number;
  total_pages?: number;
}

const slaEndpoint = (path: string) => `${normalizeApiUrl()}/api/${path}`;

function extractList<T>(raw: any): T[] {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.results)) return raw.results;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.data?.results)) return raw.data.results;
  return [];
}

function normalizePaginated<T>(raw: any): PaginatedResponse<T> {
  const results = extractList<T>(raw);
  const count =
    typeof raw?.count === "number"
      ? raw.count
      : typeof raw?.data?.count === "number"
        ? raw.data.count
        : results.length;
  return {
    results,
    count,
    page: raw?.page ?? raw?.data?.page,
    total_pages: raw?.total_pages ?? raw?.data?.total_pages,
  };
}

export const slaEscalationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // 2.1 SLAPolicyCRUD — Create Policy (POST)
    createSLAPolicy: builder.mutation<SLAPolicyRecord, CreateSLAPolicyPayload>({
      query: (body) => ({
        url: slaEndpoint("SLAPolicyCRUD/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => (res?.data ?? res) as SLAPolicyRecord,
      invalidatesTags: ["SLAPolicies"],
    }),

    // SLAPolicyCRUD — Retrieve (GET)
    getSLAPolicyById: builder.query<SLAPolicyRecord, number>({
      query: (id) => ({
        url: slaEndpoint("SLAPolicyCRUD/"),
        method: "GET",
        params: { id },
      }),
      transformResponse: (res: any) => (res?.data ?? res) as SLAPolicyRecord,
      providesTags: ["SLAPolicies"],
    }),

    // SLAPolicyCRUD — Partial Update (PATCH)
    updateSLAPolicy: builder.mutation<SLAPolicyRecord, UpdateSLAPolicyPayload>({
      query: (body) => ({
        url: slaEndpoint("SLAPolicyCRUD/"),
        method: "PATCH",
        body,
      }),
      transformResponse: (res: any) => (res?.data ?? res) as SLAPolicyRecord,
      invalidatesTags: ["SLAPolicies"],
    }),

    // SLAPolicyCRUD — Soft Delete (DELETE)
    deleteSLAPolicy: builder.mutation<any, number>({
      query: (id) => ({
        url: slaEndpoint("SLAPolicyCRUD/"),
        method: "DELETE",
        params: { id },
      }),
      invalidatesTags: ["SLAPolicies"],
    }),

    // SLAPolicyListwithPagination (GET)
    getSLAPoliciesPaginated: builder.query<
      PaginatedResponse<SLAPolicyRecord>,
      number | void
    >({
      query: (page = 1) => ({
        url: slaEndpoint("SLAPolicyListwithPagination/"),
        method: "GET",
        params: { page: page ?? 1 },
      }),
      transformResponse: (res: any) => normalizePaginated<SLAPolicyRecord>(res),
      providesTags: ["SLAPolicies"],
    }),

    // SLAPolicySearch (GET)
    searchSLAPolicies: builder.query<SLAPolicyRecord[], string>({
      query: (search) => ({
        url: slaEndpoint("SLAPolicySearch/"),
        method: "GET",
        params: { search },
      }),
      transformResponse: (res: any) => extractList<SLAPolicyRecord>(res),
      providesTags: ["SLAPolicies"],
    }),

    // SLAPolicylistwithoutpaginaton — Dropdown (GET)
    getSLAPoliciesWithoutPagination: builder.query<SLAPolicyRecord[], void>({
      query: () => ({
        url: slaEndpoint("SLAPolicylistwithoutpaginaton/"),
        method: "GET",
      }),
      transformResponse: (res: any) => extractList<SLAPolicyRecord>(res),
      providesTags: ["SLAPolicies"],
    }),

    // SLAPolicyFilter (POST)
    filterSLAPolicies: builder.mutation<
      PaginatedResponse<SLAPolicyRecord>,
      SLAPolicyFilterPayload
    >({
      query: (body) => ({
        url: slaEndpoint("SLAPolicyFilter/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => normalizePaginated<SLAPolicyRecord>(res),
    }),

    // SLAPolicyExport (GET)
    exportSLAPolicies: builder.query<any, void>({
      query: () => ({
        url: slaEndpoint("SLAPolicyExport/"),
        method: "GET",
      }),
    }),

    // 2.2 SLAEscalationBulkSave — Save L1/L2/L3 Matrix (POST)
    bulkSaveSLAEscalationLevels: builder.mutation<
      SLAEscalationLevelRecord[],
      SLAEscalationBulkSavePayload
    >({
      query: (body) => ({
        url: slaEndpoint("SLAEscalationBulkSave/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        extractList<SLAEscalationLevelRecord>(res),
      invalidatesTags: ["SLAEscalationLevels", "SLAPolicies"],
    }),

    // 2.3 SLAEscalationEvaluate — Calculate Deadlines Preview (POST)
    evaluateSLAEscalation: builder.mutation<
      Record<string, any>,
      SLAEscalationEvaluatePayload
    >({
      query: (body) => ({
        url: slaEndpoint("SLAEscalationEvaluate/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => (res?.data ?? res) as Record<string, any>,
    }),

    // SLAEscalationLevelCRUD — Retrieve (GET)
    getSLAEscalationLevelById: builder.query<SLAEscalationLevelRecord, number>({
      query: (id) => ({
        url: slaEndpoint("SLAEscalationLevelCRUD/"),
        method: "GET",
        params: { id },
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as SLAEscalationLevelRecord,
      providesTags: ["SLAEscalationLevels"],
    }),

    // SLAEscalationLevelListwithPagination (GET)
    getSLAEscalationLevelsPaginated: builder.query<
      PaginatedResponse<SLAEscalationLevelRecord>,
      number | void
    >({
      query: (page = 1) => ({
        url: slaEndpoint("SLAEscalationLevelListwithPagination/"),
        method: "GET",
        params: { page: page ?? 1 },
      }),
      transformResponse: (res: any) =>
        normalizePaginated<SLAEscalationLevelRecord>(res),
      providesTags: ["SLAEscalationLevels"],
    }),

    // SLAEscalationLevellistwithoutpaginaton (GET)
    getSLAEscalationLevelsWithoutPagination: builder.query<
      SLAEscalationLevelRecord[],
      void
    >({
      query: () => ({
        url: slaEndpoint("SLAEscalationLevellistwithoutpaginaton/"),
        method: "GET",
      }),
      transformResponse: (res: any) => extractList<SLAEscalationLevelRecord>(res),
      providesTags: ["SLAEscalationLevels"],
    }),

    // SLAEscalationLevelExport (GET)
    exportSLAEscalationLevels: builder.query<any, void>({
      query: () => ({
        url: slaEndpoint("SLAEscalationLevelExport/"),
        method: "GET",
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useCreateSLAPolicyMutation,
  useGetSLAPolicyByIdQuery,
  useLazyGetSLAPolicyByIdQuery,
  useUpdateSLAPolicyMutation,
  useDeleteSLAPolicyMutation,
  useGetSLAPoliciesPaginatedQuery,
  useLazySearchSLAPoliciesQuery,
  useGetSLAPoliciesWithoutPaginationQuery,
  useFilterSLAPoliciesMutation,
  useLazyExportSLAPoliciesQuery,
  useBulkSaveSLAEscalationLevelsMutation,
  useEvaluateSLAEscalationMutation,
  useGetSLAEscalationLevelByIdQuery,
  useGetSLAEscalationLevelsPaginatedQuery,
  useGetSLAEscalationLevelsWithoutPaginationQuery,
  useLazyExportSLAEscalationLevelsQuery,
} = slaEscalationsApi;
