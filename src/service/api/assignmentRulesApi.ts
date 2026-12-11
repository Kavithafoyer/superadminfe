import { baseApi } from "../baseApi";
import { normalizeApiUrl } from "../tenant";

export interface AssignmentCriterion {
  field: string;
  operator: string;
  value: string;
}

export interface AssignmentRuleRecord {
  id: number;
  Organization_Id: number;
  Rule_Name: string;
  Rule_Code: string;
  Applies_To: string;
  Assignment_Type: "Round Robin" | "Load Balance" | "Criteria-based" | string;
  Criteria: AssignmentCriterion[];
  Criteria_Summary: string;
  Assign_To_Team: string;
  Assignee_Users: number[];
  Fallback_Assignee_Role: string;
  Fallback_User?: number | null;
  Priority: number;
  Enable_Reassignment: boolean;
  Consider_User_Workload: boolean;
  Skip_Inactive_Users: boolean;
  Notify_Assignee: boolean;
  Status: "Active" | "Inactive" | string;
  Description?: string;
  created_at?: string;
  updated_at?: string;
}

export type CreateAssignmentRulePayload = Omit<
  AssignmentRuleRecord,
  "id" | "created_at" | "updated_at"
>;

export type UpdateAssignmentRulePayload = Partial<CreateAssignmentRulePayload> & {
  id: number;
};

export interface AssignmentRuleResolvePayload {
  Organization_Id: number;
  Applies_To: string;
  Context_Data: Record<string, any>;
}

export interface AssignmentRuleFilterPayload {
  Applies_To?: string;
  Status?: string;
  page?: number;
}

export interface PaginatedAssignmentResponse<T> {
  results: T[];
  count: number;
  page?: number;
  total_pages?: number;
}

const assignmentEndpoint = (path: string) => `${normalizeApiUrl()}/api/${path}`;

function extractList<T>(raw: any): T[] {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.results)) return raw.results;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.data?.results)) return raw.data.results;
  return [];
}

function normalizePaginated<T>(raw: any): PaginatedAssignmentResponse<T> {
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

export const assignmentRulesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // 4.1 AssignmentRuleCRUD — Create (POST)
    createAssignmentRule: builder.mutation<
      AssignmentRuleRecord,
      CreateAssignmentRulePayload
    >({
      query: (body) => ({
        url: assignmentEndpoint("AssignmentRuleCRUD/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as AssignmentRuleRecord,
      invalidatesTags: ["AssignmentRules"],
    }),

    // 4.2 AssignmentRuleResolve — Preview Next Resolved Assignee (POST)
    resolveAssignmentRule: builder.mutation<
      Record<string, any>,
      AssignmentRuleResolvePayload
    >({
      query: (body) => ({
        url: assignmentEndpoint("AssignmentRuleResolve/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => (res?.data ?? res) as Record<string, any>,
    }),

    // AssignmentRuleCRUD — Retrieve (GET)
    getAssignmentRuleById: builder.query<AssignmentRuleRecord, number>({
      query: (id) => ({
        url: assignmentEndpoint("AssignmentRuleCRUD/"),
        method: "GET",
        params: { id },
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as AssignmentRuleRecord,
      providesTags: ["AssignmentRules"],
    }),

    // AssignmentRuleCRUD — Partial Update (PATCH)
    updateAssignmentRule: builder.mutation<
      AssignmentRuleRecord,
      UpdateAssignmentRulePayload
    >({
      query: (body) => ({
        url: assignmentEndpoint("AssignmentRuleCRUD/"),
        method: "PATCH",
        body,
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as AssignmentRuleRecord,
      invalidatesTags: ["AssignmentRules"],
    }),

    // AssignmentRuleCRUD — Soft Delete (DELETE)
    deleteAssignmentRule: builder.mutation<any, number>({
      query: (id) => ({
        url: assignmentEndpoint("AssignmentRuleCRUD/"),
        method: "DELETE",
        params: { id },
      }),
      invalidatesTags: ["AssignmentRules"],
    }),

    // AssignmentRuleListwithPagination (GET)
    getAssignmentRulesPaginated: builder.query<
      PaginatedAssignmentResponse<AssignmentRuleRecord>,
      number | void
    >({
      query: (page = 1) => ({
        url: assignmentEndpoint("AssignmentRuleListwithPagination/"),
        method: "GET",
        params: { page: page ?? 1 },
      }),
      transformResponse: (res: any) =>
        normalizePaginated<AssignmentRuleRecord>(res),
      providesTags: ["AssignmentRules"],
    }),

    // AssignmentRuleSearch (GET)
    searchAssignmentRules: builder.query<AssignmentRuleRecord[], string>({
      query: (search) => ({
        url: assignmentEndpoint("AssignmentRuleSearch/"),
        method: "GET",
        params: { search },
      }),
      transformResponse: (res: any) => extractList<AssignmentRuleRecord>(res),
      providesTags: ["AssignmentRules"],
    }),

    // AssignmentRulelistwithoutpaginaton — Dropdown (GET)
    getAssignmentRulesWithoutPagination: builder.query<
      AssignmentRuleRecord[],
      void
    >({
      query: () => ({
        url: assignmentEndpoint("AssignmentRulelistwithoutpaginaton/"),
        method: "GET",
      }),
      transformResponse: (res: any) => extractList<AssignmentRuleRecord>(res),
      providesTags: ["AssignmentRules"],
    }),

    // AssignmentRuleFilter (POST)
    filterAssignmentRules: builder.mutation<
      PaginatedAssignmentResponse<AssignmentRuleRecord>,
      AssignmentRuleFilterPayload
    >({
      query: (body) => ({
        url: assignmentEndpoint("AssignmentRuleFilter/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        normalizePaginated<AssignmentRuleRecord>(res),
    }),

    // AssignmentRuleExport (GET)
    exportAssignmentRules: builder.query<any, void>({
      query: () => ({
        url: assignmentEndpoint("AssignmentRuleExport/"),
        method: "GET",
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useCreateAssignmentRuleMutation,
  useResolveAssignmentRuleMutation,
  useGetAssignmentRuleByIdQuery,
  useUpdateAssignmentRuleMutation,
  useDeleteAssignmentRuleMutation,
  useGetAssignmentRulesPaginatedQuery,
  useLazySearchAssignmentRulesQuery,
  useGetAssignmentRulesWithoutPaginationQuery,
  useFilterAssignmentRulesMutation,
  useLazyExportAssignmentRulesQuery,
} = assignmentRulesApi;
