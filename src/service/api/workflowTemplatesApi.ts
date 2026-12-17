import { baseApi } from "../baseApi";
import { normalizeApiUrl } from "../tenant";

export interface WorkflowTemplateRecord {
  id: number;
  Organization_Id: number;
  Template_Name: string;
  Template_Code: string;
  Business_Process: string;
  Workflow_Type: string;
  Applies_To: string[];
  Description: string;
  Is_Reusable: boolean;
  Version: number;
  Effective_From?: string;
  Effective_To?: string;
  Tags: string[];
  Status: "Draft" | "Active" | "Inactive" | "Archived" | string;
  created_at?: string;
  updated_at?: string;
}

export type CreateWorkflowTemplatePayload = Omit<
  WorkflowTemplateRecord,
  "id" | "created_at" | "updated_at"
>;

export type UpdateWorkflowTemplatePayload =
  Partial<CreateWorkflowTemplatePayload> & {
    id: number;
  };

export interface WorkflowStageInput {
  Stage_Name: string;
  Stage_Code: string;
  Sequence_No: number;
  Stage_Type: "Start" | "Approval" | "Final Approval" | "End" | string;
  Assigned_User?: number | null;
  Assigned_Role?: string;
  Is_Approval_Required: boolean;
  Can_Reject?: boolean;
  SLA_Duration?: number;
  SLA_Unit?: string;
  Stage_Settings?: Record<string, any>;
}

export interface WorkflowStageRecord extends WorkflowStageInput {
  id: number;
  WorkflowTemplate_Id?: number;
}

export interface WorkflowStageBulkSavePayload {
  WorkflowTemplate_Id: number;
  stages: WorkflowStageInput[];
}

export interface WorkflowTemplateFilterPayload {
  Business_Process?: string;
  Status?: string;
  page?: number;
}

export interface WorkflowStageFilterPayload {
  WorkflowTemplate_Id?: number;
  page?: number;
}

export interface PaginatedWorkflowResponse<T> {
  results: T[];
  count: number;
  page?: number;
  total_pages?: number;
}

const workflowEndpoint = (path: string) => `${normalizeApiUrl()}/api/${path}`;

function extractList<T>(raw: any): T[] {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.results)) return raw.results;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.data?.results)) return raw.data.results;
  return [];
}

function normalizePaginated<T>(raw: any): PaginatedWorkflowResponse<T> {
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

export const workflowTemplatesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // 6.1 Create Draft Template (POST)
    createWorkflowTemplate: builder.mutation<
      WorkflowTemplateRecord,
      CreateWorkflowTemplatePayload
    >({
      query: (body) => ({
        url: workflowEndpoint("WorkflowTemplateCRUD/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as WorkflowTemplateRecord,
      invalidatesTags: ["WorkflowTemplates"],
    }),

    // Retrieve Template (GET)
    getWorkflowTemplateById: builder.query<WorkflowTemplateRecord, number>({
      query: (id) => ({
        url: workflowEndpoint("WorkflowTemplateCRUD/"),
        method: "GET",
        params: { id },
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as WorkflowTemplateRecord,
      providesTags: ["WorkflowTemplates"],
    }),

    // Update Template (PATCH)
    updateWorkflowTemplate: builder.mutation<
      WorkflowTemplateRecord,
      UpdateWorkflowTemplatePayload
    >({
      query: (body) => ({
        url: workflowEndpoint("WorkflowTemplateCRUD/"),
        method: "PATCH",
        body,
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as WorkflowTemplateRecord,
      invalidatesTags: ["WorkflowTemplates"],
    }),

    // Delete Template (DELETE)
    deleteWorkflowTemplate: builder.mutation<any, number>({
      query: (id) => ({
        url: workflowEndpoint("WorkflowTemplateCRUD/"),
        method: "DELETE",
        params: { id },
      }),
      invalidatesTags: ["WorkflowTemplates"],
    }),

    // 6.2 Bulk Save Stages (POST)
    bulkSaveWorkflowStages: builder.mutation<
      WorkflowStageRecord[],
      WorkflowStageBulkSavePayload
    >({
      query: (body) => ({
        url: workflowEndpoint("WorkflowStageBulkSave/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => extractList<WorkflowStageRecord>(res),
      invalidatesTags: ["WorkflowStages", "WorkflowTemplates"],
    }),

    // 6.3 Activate Template (POST)
    activateWorkflowTemplate: builder.mutation<
      WorkflowTemplateRecord,
      { id: number }
    >({
      query: (body) => ({
        url: workflowEndpoint("WorkflowTemplateActivate/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as WorkflowTemplateRecord,
      invalidatesTags: ["WorkflowTemplates"],
    }),

    // Duplicate Template (POST)
    duplicateWorkflowTemplate: builder.mutation<
      WorkflowTemplateRecord,
      { id: number; Template_Name: string }
    >({
      query: (body) => ({
        url: workflowEndpoint("WorkflowTemplateDuplicate/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as WorkflowTemplateRecord,
      invalidatesTags: ["WorkflowTemplates"],
    }),

    // Deactivate Template (POST)
    deactivateWorkflowTemplate: builder.mutation<
      WorkflowTemplateRecord,
      { id: number }
    >({
      query: (body) => ({
        url: workflowEndpoint("WorkflowTemplateDeactivate/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as WorkflowTemplateRecord,
      invalidatesTags: ["WorkflowTemplates"],
    }),

    // Archive Template (POST)
    archiveWorkflowTemplate: builder.mutation<
      WorkflowTemplateRecord,
      { id: number }
    >({
      query: (body) => ({
        url: workflowEndpoint("WorkflowTemplateArchive/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        (res?.data ?? res) as WorkflowTemplateRecord,
      invalidatesTags: ["WorkflowTemplates"],
    }),

    // List Templates with Pagination (GET)
    getWorkflowTemplatesPaginated: builder.query<
      PaginatedWorkflowResponse<WorkflowTemplateRecord>,
      number | void
    >({
      query: (page = 1) => ({
        url: workflowEndpoint("WorkflowTemplateListwithPagination/"),
        method: "GET",
        params: { page: page ?? 1 },
      }),
      transformResponse: (res: any) =>
        normalizePaginated<WorkflowTemplateRecord>(res),
      providesTags: ["WorkflowTemplates"],
    }),

    // Search Templates (GET)
    searchWorkflowTemplates: builder.query<WorkflowTemplateRecord[], string>({
      query: (search) => ({
        url: workflowEndpoint("WorkflowTemplateSearch/"),
        method: "GET",
        params: { search },
      }),
      transformResponse: (res: any) => extractList<WorkflowTemplateRecord>(res),
      providesTags: ["WorkflowTemplates"],
    }),

    // List Templates Without Pagination — Dropdown (GET)
    getWorkflowTemplatesWithoutPagination: builder.query<
      WorkflowTemplateRecord[],
      void
    >({
      query: () => ({
        url: workflowEndpoint("WorkflowTemplatelistwithoutpaginaton/"),
        method: "GET",
      }),
      transformResponse: (res: any) => extractList<WorkflowTemplateRecord>(res),
      providesTags: ["WorkflowTemplates"],
    }),

    // Filter Templates (POST)
    filterWorkflowTemplates: builder.mutation<
      PaginatedWorkflowResponse<WorkflowTemplateRecord>,
      WorkflowTemplateFilterPayload
    >({
      query: (body) => ({
        url: workflowEndpoint("WorkflowTemplateFilter/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        normalizePaginated<WorkflowTemplateRecord>(res),
    }),

    // Export Templates (GET)
    exportWorkflowTemplates: builder.query<any, void>({
      query: () => ({
        url: workflowEndpoint("WorkflowTemplateExport/"),
        method: "GET",
      }),
    }),

    // List Stages with Pagination (GET)
    getWorkflowStagesPaginated: builder.query<
      PaginatedWorkflowResponse<WorkflowStageRecord>,
      number | void
    >({
      query: (page = 1) => ({
        url: workflowEndpoint("WorkflowStageListwithPagination/"),
        method: "GET",
        params: { page: page ?? 1 },
      }),
      transformResponse: (res: any) =>
        normalizePaginated<WorkflowStageRecord>(res),
      providesTags: ["WorkflowStages"],
    }),

    // Search Stages (GET)
    searchWorkflowStages: builder.query<WorkflowStageRecord[], string>({
      query: (search) => ({
        url: workflowEndpoint("WorkflowStageSearch/"),
        method: "GET",
        params: { search },
      }),
      transformResponse: (res: any) => extractList<WorkflowStageRecord>(res),
      providesTags: ["WorkflowStages"],
    }),

    // List Stages Without Pagination (GET)
    getWorkflowStagesWithoutPagination: builder.query<
      WorkflowStageRecord[],
      void
    >({
      query: () => ({
        url: workflowEndpoint("WorkflowStagelistwithoutpaginaton/"),
        method: "GET",
      }),
      transformResponse: (res: any) => extractList<WorkflowStageRecord>(res),
      providesTags: ["WorkflowStages"],
    }),

    // Filter Stages (POST)
    filterWorkflowStages: builder.mutation<
      PaginatedWorkflowResponse<WorkflowStageRecord>,
      WorkflowStageFilterPayload
    >({
      query: (body) => ({
        url: workflowEndpoint("WorkflowStageFilter/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        normalizePaginated<WorkflowStageRecord>(res),
    }),

    // Export Stages (GET)
    exportWorkflowStages: builder.query<any, void>({
      query: () => ({
        url: workflowEndpoint("WorkflowStageExport/"),
        method: "GET",
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useCreateWorkflowTemplateMutation,
  useLazyGetWorkflowTemplateByIdQuery,
  useUpdateWorkflowTemplateMutation,
  useDeleteWorkflowTemplateMutation,
  useBulkSaveWorkflowStagesMutation,
  useActivateWorkflowTemplateMutation,
  useDuplicateWorkflowTemplateMutation,
  useDeactivateWorkflowTemplateMutation,
  useArchiveWorkflowTemplateMutation,
  useGetWorkflowTemplatesPaginatedQuery,
  useLazySearchWorkflowTemplatesQuery,
  useGetWorkflowTemplatesWithoutPaginationQuery,
  useFilterWorkflowTemplatesMutation,
  useLazyExportWorkflowTemplatesQuery,
  useGetWorkflowStagesPaginatedQuery,
  useLazySearchWorkflowStagesQuery,
  useGetWorkflowStagesWithoutPaginationQuery,
  useFilterWorkflowStagesMutation,
  useLazyExportWorkflowStagesQuery,
} = workflowTemplatesApi;
