import { baseApi } from "../baseApi";
import { normalizeApiUrl } from "../tenant";

export interface ApprovalConditionInput {
  field: string;
  operator: string;
  value: string | number;
  logical_operator: "AND" | "OR" | string;
}

export interface ApprovalRuleRecord {
  id: number;
  Organization_Id: number;
  Rule_Name: string;
  Rule_Code: string;
  Applicable_Module: string;
  Transaction_Type: string;
  Description: string;
  Approval_Type: "Sequential" | "Parallel (Any)" | "Parallel (All)" | string;
  Conditions: ApprovalConditionInput[];
  Priority: number;
  Effective_From?: string;
  Effective_To?: string;
  Status: "Draft" | "Active" | "Inactive" | string;
  created_at?: string;
  updated_at?: string;
}

export type CreateApprovalRulePayload = Omit<
  ApprovalRuleRecord,
  "id" | "created_at" | "updated_at"
>;

export interface ApprovalLevelInput {
  Level_Name: string;
  Level_No: number;
  Approver_Type: "Specific User" | "Role Based" | string;
  Approver_User?: number | null;
  Approver_Role?: string;
  Can_Delegate: boolean;
  Can_Reject: boolean;
  Can_Request_Changes: boolean;
  Approval_Timeout: number;
  Timeout_Unit: "Minutes" | "Hours" | "Days" | string;
}

export interface ApprovalLevelRecord extends ApprovalLevelInput {
  id: number;
  ApprovalRule_Id?: number;
}

export interface ApprovalLevelBulkSavePayload {
  ApprovalRule_Id: number;
  levels: ApprovalLevelInput[];
}

export interface ApprovalRuleFilterPayload {
  Applicable_Module?: string;
  Status?: string;
  page?: number;
}

export interface ApprovalLevelFilterPayload {
  ApprovalRule_Id?: number;
  page?: number;
}

export interface PaginatedApprovalResponse<T> {
  results: T[];
  count: number;
  page?: number;
  total_pages?: number;
}

const approvalEndpoint = (path: string) => `${normalizeApiUrl()}/api/${path}`;

function extractList<T>(raw: any): T[] {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.results)) return raw.results;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.data?.results)) return raw.data.results;
  return [];
}

function normalizePaginated<T>(raw: any): PaginatedApprovalResponse<T> {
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

export const approvalRulesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // 5.1 ApprovalRuleCRUD — Create Draft Rule (POST)
    createApprovalRule: builder.mutation<
      ApprovalRuleRecord,
      CreateApprovalRulePayload
    >({
      query: (body) => ({
        url: approvalEndpoint("ApprovalRuleCRUD/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => (res?.data ?? res) as ApprovalRuleRecord,
      invalidatesTags: ["ApprovalRules"],
    }),

    // 5.2 ApprovalLevelBulkSave — Save Levels (POST)
    bulkSaveApprovalLevels: builder.mutation<
      ApprovalLevelRecord[],
      ApprovalLevelBulkSavePayload
    >({
      query: (body) => ({
        url: approvalEndpoint("ApprovalLevelBulkSave/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => extractList<ApprovalLevelRecord>(res),
      invalidatesTags: ["ApprovalLevels", "ApprovalRules"],
    }),

    // 5.3 ApprovalRuleActivate — Publish Rule (POST)
    activateApprovalRule: builder.mutation<ApprovalRuleRecord, { id: number }>({
      query: (body) => ({
        url: approvalEndpoint("ApprovalRuleActivate/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => (res?.data ?? res) as ApprovalRuleRecord,
      invalidatesTags: ["ApprovalRules"],
    }),

    // ApprovalRuleDeactivate (POST)
    deactivateApprovalRule: builder.mutation<
      ApprovalRuleRecord,
      { id: number }
    >({
      query: (body) => ({
        url: approvalEndpoint("ApprovalRuleDeactivate/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => (res?.data ?? res) as ApprovalRuleRecord,
      invalidatesTags: ["ApprovalRules"],
    }),

    // ApprovalRuleCRUD — Retrieve (GET)
    getApprovalRuleById: builder.query<ApprovalRuleRecord, number>({
      query: (id) => ({
        url: approvalEndpoint("ApprovalRuleCRUD/"),
        method: "GET",
        params: { id },
      }),
      transformResponse: (res: any) => (res?.data ?? res) as ApprovalRuleRecord,
      providesTags: ["ApprovalRules"],
    }),

    // ApprovalRuleListwithPagination (GET)
    getApprovalRulesPaginated: builder.query<
      PaginatedApprovalResponse<ApprovalRuleRecord>,
      number | void
    >({
      query: (page = 1) => ({
        url: approvalEndpoint("ApprovalRuleListwithPagination/"),
        method: "GET",
        params: { page: page ?? 1 },
      }),
      transformResponse: (res: any) =>
        normalizePaginated<ApprovalRuleRecord>(res),
      providesTags: ["ApprovalRules"],
    }),

    // ApprovalRuleSearch (GET)
    searchApprovalRules: builder.query<ApprovalRuleRecord[], string>({
      query: (search) => ({
        url: approvalEndpoint("ApprovalRuleSearch/"),
        method: "GET",
        params: { search },
      }),
      transformResponse: (res: any) => extractList<ApprovalRuleRecord>(res),
      providesTags: ["ApprovalRules"],
    }),

    // ApprovalRulelistwithoutpaginaton — Dropdown (GET)
    getApprovalRulesWithoutPagination: builder.query<ApprovalRuleRecord[], void>(
      {
        query: () => ({
          url: approvalEndpoint("ApprovalRulelistwithoutpaginaton/"),
          method: "GET",
        }),
        transformResponse: (res: any) => extractList<ApprovalRuleRecord>(res),
        providesTags: ["ApprovalRules"],
      },
    ),

    // ApprovalRuleFilter (POST)
    filterApprovalRules: builder.mutation<
      PaginatedApprovalResponse<ApprovalRuleRecord>,
      ApprovalRuleFilterPayload
    >({
      query: (body) => ({
        url: approvalEndpoint("ApprovalRuleFilter/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        normalizePaginated<ApprovalRuleRecord>(res),
    }),

    // ApprovalRuleExport (GET)
    exportApprovalRules: builder.query<any, void>({
      query: () => ({
        url: approvalEndpoint("ApprovalRuleExport/"),
        method: "GET",
      }),
    }),

    // ApprovalLevelCRUD — Retrieve (GET)
    getApprovalLevelById: builder.query<ApprovalLevelRecord, number>({
      query: (id) => ({
        url: approvalEndpoint("ApprovalLevelCRUD/"),
        method: "GET",
        params: { id },
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as ApprovalLevelRecord,
      providesTags: ["ApprovalLevels"],
    }),

    // ApprovalLevelListwithPagination (GET)
    getApprovalLevelsPaginated: builder.query<
      PaginatedApprovalResponse<ApprovalLevelRecord>,
      number | void
    >({
      query: (page = 1) => ({
        url: approvalEndpoint("ApprovalLevelListwithPagination/"),
        method: "GET",
        params: { page: page ?? 1 },
      }),
      transformResponse: (res: any) =>
        normalizePaginated<ApprovalLevelRecord>(res),
      providesTags: ["ApprovalLevels"],
    }),

    // ApprovalLevelSearch (GET)
    searchApprovalLevels: builder.query<ApprovalLevelRecord[], string>({
      query: (search) => ({
        url: approvalEndpoint("ApprovalLevelSearch/"),
        method: "GET",
        params: { search },
      }),
      transformResponse: (res: any) => extractList<ApprovalLevelRecord>(res),
      providesTags: ["ApprovalLevels"],
    }),

    // ApprovalLevellistwithoutpaginaton (GET)
    getApprovalLevelsWithoutPagination: builder.query<
      ApprovalLevelRecord[],
      void
    >({
      query: () => ({
        url: approvalEndpoint("ApprovalLevellistwithoutpaginaton/"),
        method: "GET",
      }),
      transformResponse: (res: any) => extractList<ApprovalLevelRecord>(res),
      providesTags: ["ApprovalLevels"],
    }),

    // ApprovalLevelFilter (POST)
    filterApprovalLevels: builder.mutation<
      PaginatedApprovalResponse<ApprovalLevelRecord>,
      ApprovalLevelFilterPayload
    >({
      query: (body) => ({
        url: approvalEndpoint("ApprovalLevelFilter/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        normalizePaginated<ApprovalLevelRecord>(res),
    }),

    // ApprovalLevelExport (GET)
    exportApprovalLevels: builder.query<any, void>({
      query: () => ({
        url: approvalEndpoint("ApprovalLevelExport/"),
        method: "GET",
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useCreateApprovalRuleMutation,
  useBulkSaveApprovalLevelsMutation,
  useActivateApprovalRuleMutation,
  useDeactivateApprovalRuleMutation,
  useGetApprovalRuleByIdQuery,
  useGetApprovalRulesPaginatedQuery,
  useLazySearchApprovalRulesQuery,
  useGetApprovalRulesWithoutPaginationQuery,
  useFilterApprovalRulesMutation,
  useLazyExportApprovalRulesQuery,
  useGetApprovalLevelByIdQuery,
  useGetApprovalLevelsPaginatedQuery,
  useLazySearchApprovalLevelsQuery,
  useGetApprovalLevelsWithoutPaginationQuery,
  useFilterApprovalLevelsMutation,
  useLazyExportApprovalLevelsQuery,
} = approvalRulesApi;
