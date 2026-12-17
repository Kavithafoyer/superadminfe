import { baseApi } from "../baseApi";
import { normalizeApiUrl } from "../tenant";

export interface TaskDefaultRecord {
  id: number;
  Organization_Id: number;
  Task_Type: string;
  Task_Code: string;
  Module: string;
  Default_Owner_Type: string;
  Default_Owner_Role: string;
  Default_Priority: "High" | "Medium" | "Normal" | "Low" | string;
  Default_Due_In: number;
  Due_Unit: "Minutes" | "Hours" | "Days" | string;
  SLA_Enabled: boolean;
  SLA_Policy_Id?: number | null;
  Default_Status_Flow: string[];
  Auto_Assign_On_Creation: boolean;
  Allow_Task_Reassignment: boolean;
  Time_Tracking: boolean;
  Default_Reminder_Value: number;
  Default_Reminder_Unit: "Minutes" | "Hours" | "Days" | string;
  Auto_Close_Task: boolean;
  Completion_Criteria: string;
  Allow_Reopen: boolean;
  Status: "Active" | "Inactive" | string;
  created_at?: string;
  updated_at?: string;
}

export type CreateTaskDefaultPayload = Omit<
  TaskDefaultRecord,
  "id" | "created_at" | "updated_at"
>;

export type UpdateTaskDefaultPayload = Partial<CreateTaskDefaultPayload> & {
  id: number;
};

export interface AutoTaskCondition {
  field: string;
  operator: string;
  value: string | number;
}

export interface AutoTaskRuleRecord {
  id: number;
  Organization_Id: number;
  Rule_Name: string;
  Rule_Code: string;
  Module: string;
  Trigger_Event: string;
  Conditions: AutoTaskCondition[];
  TaskDefault_Id?: number | null;
  Task_To_Create: string;
  Assign_To_Type: string;
  Assign_To_Role: string;
  Priority: "High" | "Medium" | "Normal" | "Low" | string;
  Status: "Active" | "Inactive" | string;
  created_at?: string;
  updated_at?: string;
}

export type CreateAutoTaskRulePayload = Omit<
  AutoTaskRuleRecord,
  "id" | "created_at" | "updated_at"
>;

export interface TaskFilterPayload {
  Module?: string;
  Status?: string;
  page?: number;
}

export interface PaginatedTaskResponse<T> {
  results: T[];
  count: number;
  page?: number;
  total_pages?: number;
}

const taskEndpoint = (path: string) => `${normalizeApiUrl()}/api/${path}`;

function extractList<T>(raw: any): T[] {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.results)) return raw.results;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.data?.results)) return raw.data.results;
  return [];
}

function normalizePaginated<T>(raw: any): PaginatedTaskResponse<T> {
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

export const taskDefaultsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // 3.1 TaskDefaultCRUD — Create Task Type Default (POST)
    createTaskDefault: builder.mutation<
      TaskDefaultRecord,
      CreateTaskDefaultPayload
    >({
      query: (body) => ({
        url: taskEndpoint("TaskDefaultCRUD/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => (res?.data ?? res) as TaskDefaultRecord,
      invalidatesTags: ["TaskDefaults"],
    }),

    // TaskDefaultCRUD — Retrieve (GET)
    getTaskDefaultById: builder.query<TaskDefaultRecord, number>({
      query: (id) => ({
        url: taskEndpoint("TaskDefaultCRUD/"),
        method: "GET",
        params: { id },
      }),
      transformResponse: (res: any) => (res?.data ?? res) as TaskDefaultRecord,
      providesTags: ["TaskDefaults"],
    }),

    // TaskDefaultCRUD — Partial Update (PATCH)
    updateTaskDefault: builder.mutation<
      TaskDefaultRecord,
      UpdateTaskDefaultPayload
    >({
      query: (body) => ({
        url: taskEndpoint("TaskDefaultCRUD/"),
        method: "PATCH",
        body,
      }),
      transformResponse: (res: any) => (res?.data ?? res) as TaskDefaultRecord,
      invalidatesTags: ["TaskDefaults"],
    }),

    // TaskDefaultCRUD — Soft Delete (DELETE)
    deleteTaskDefault: builder.mutation<any, number>({
      query: (id) => ({
        url: taskEndpoint("TaskDefaultCRUD/"),
        method: "DELETE",
        params: { id },
      }),
      invalidatesTags: ["TaskDefaults"],
    }),

    // TaskDefaultListwithPagination (GET)
    getTaskDefaultsPaginated: builder.query<
      PaginatedTaskResponse<TaskDefaultRecord>,
      number | void
    >({
      query: (page = 1) => ({
        url: taskEndpoint("TaskDefaultListwithPagination/"),
        method: "GET",
        params: { page: page ?? 1 },
      }),
      transformResponse: (res: any) =>
        normalizePaginated<TaskDefaultRecord>(res),
      providesTags: ["TaskDefaults"],
    }),

    // TaskDefaultSearch (GET)
    searchTaskDefaults: builder.query<TaskDefaultRecord[], string>({
      query: (search) => ({
        url: taskEndpoint("TaskDefaultSearch/"),
        method: "GET",
        params: { search },
      }),
      transformResponse: (res: any) => extractList<TaskDefaultRecord>(res),
      providesTags: ["TaskDefaults"],
    }),

    // TaskDefaultlistwithoutpaginaton — Dropdown (GET)
    getTaskDefaultsWithoutPagination: builder.query<TaskDefaultRecord[], void>({
      query: () => ({
        url: taskEndpoint("TaskDefaultlistwithoutpaginaton/"),
        method: "GET",
      }),
      transformResponse: (res: any) => extractList<TaskDefaultRecord>(res),
      providesTags: ["TaskDefaults"],
    }),

    // TaskDefaultFilter (POST)
    filterTaskDefaults: builder.mutation<
      PaginatedTaskResponse<TaskDefaultRecord>,
      TaskFilterPayload
    >({
      query: (body) => ({
        url: taskEndpoint("TaskDefaultFilter/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        normalizePaginated<TaskDefaultRecord>(res),
    }),

    // TaskDefaultExport (GET)
    exportTaskDefaults: builder.query<any, void>({
      query: () => ({
        url: taskEndpoint("TaskDefaultExport/"),
        method: "GET",
      }),
    }),

    // 3.2 AutoTaskRuleCRUD — Create Auto Task Rule (POST)
    createAutoTaskRule: builder.mutation<
      AutoTaskRuleRecord,
      CreateAutoTaskRulePayload
    >({
      query: (body) => ({
        url: taskEndpoint("AutoTaskRuleCRUD/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) => (res?.data ?? res) as AutoTaskRuleRecord,
      invalidatesTags: ["AutoTaskRules"],
    }),

    // AutoTaskRuleCRUD — Retrieve (GET)
    getAutoTaskRuleById: builder.query<AutoTaskRuleRecord, number>({
      query: (id) => ({
        url: taskEndpoint("AutoTaskRuleCRUD/"),
        method: "GET",
        params: { id },
      }),
      transformResponse: (res: any) => (res?.data ?? res) as AutoTaskRuleRecord,
      providesTags: ["AutoTaskRules"],
    }),

    // AutoTaskRuleListwithPagination (GET)
    getAutoTaskRulesPaginated: builder.query<
      PaginatedTaskResponse<AutoTaskRuleRecord>,
      number | void
    >({
      query: (page = 1) => ({
        url: taskEndpoint("AutoTaskRuleListwithPagination/"),
        method: "GET",
        params: { page: page ?? 1 },
      }),
      transformResponse: (res: any) =>
        normalizePaginated<AutoTaskRuleRecord>(res),
      providesTags: ["AutoTaskRules"],
    }),

    // AutoTaskRuleSearch (GET)
    searchAutoTaskRules: builder.query<AutoTaskRuleRecord[], string>({
      query: (search) => ({
        url: taskEndpoint("AutoTaskRuleSearch/"),
        method: "GET",
        params: { search },
      }),
      transformResponse: (res: any) => extractList<AutoTaskRuleRecord>(res),
      providesTags: ["AutoTaskRules"],
    }),

    // AutoTaskRulelistwithoutpaginaton (GET)
    getAutoTaskRulesWithoutPagination: builder.query<AutoTaskRuleRecord[], void>(
      {
        query: () => ({
          url: taskEndpoint("AutoTaskRulelistwithoutpaginaton/"),
          method: "GET",
        }),
        transformResponse: (res: any) => extractList<AutoTaskRuleRecord>(res),
        providesTags: ["AutoTaskRules"],
      },
    ),

    // AutoTaskRuleFilter (POST)
    filterAutoTaskRules: builder.mutation<
      PaginatedTaskResponse<AutoTaskRuleRecord>,
      TaskFilterPayload
    >({
      query: (body) => ({
        url: taskEndpoint("AutoTaskRuleFilter/"),
        method: "POST",
        body,
      }),
      transformResponse: (res: any) =>
        normalizePaginated<AutoTaskRuleRecord>(res),
    }),

    // AutoTaskRuleExport (GET)
    exportAutoTaskRules: builder.query<any, void>({
      query: () => ({
        url: taskEndpoint("AutoTaskRuleExport/"),
        method: "GET",
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useCreateTaskDefaultMutation,
  useGetTaskDefaultByIdQuery,
  useUpdateTaskDefaultMutation,
  useDeleteTaskDefaultMutation,
  useGetTaskDefaultsPaginatedQuery,
  useLazySearchTaskDefaultsQuery,
  useGetTaskDefaultsWithoutPaginationQuery,
  useFilterTaskDefaultsMutation,
  useLazyExportTaskDefaultsQuery,
  useCreateAutoTaskRuleMutation,
  useGetAutoTaskRuleByIdQuery,
  useGetAutoTaskRulesPaginatedQuery,
  useLazySearchAutoTaskRulesQuery,
  useGetAutoTaskRulesWithoutPaginationQuery,
  useFilterAutoTaskRulesMutation,
  useLazyExportAutoTaskRulesQuery,
} = taskDefaultsApi;
