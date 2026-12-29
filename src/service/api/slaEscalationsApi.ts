import { baseApi } from "../baseApi";
import { normalizeApiUrl } from "../tenant";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

export interface SLAPolicyRecord {
  id: number;
  SLAPolicy_Id?: string;
  Organization_Id: number;
  Policy_Name: string;
  Policy_Code: string;
  Module: string;
  Applies_To: string;
  Priority: "Critical" | "High" | "Medium" | "Low" | string;
  Response_Time: number;
  Response_Unit: "Minutes" | "Hours" | "Days" | "Business Days" | string;
  Resolution_Time: number;
  Resolution_Unit: "Minutes" | "Hours" | "Days" | "Business Days" | string;
  Business_Hours_Label: string;
  Business_Hours_Id?: number | null;
  Notify_On_SLA_Breach: boolean;
  Notify_Before_Breach: boolean;
  Warning_Minutes: number;
  Auto_Escalate_On_Breach: boolean;
  SLA_Compliance_Dashboard: boolean;
  Include_SLA_In_Reports: boolean;
  Description?: string | null;
  Status: "Draft" | "Active" | "Inactive" | "Archived" | string;
  Is_Active?: boolean;
  created_at?: string;
  updated_at?: string;
  Created_Date?: string;
  Updated_Date?: string;
}

export type CreateSLAPolicyPayload = Partial<
  Omit<SLAPolicyRecord, "id" | "created_at" | "updated_at">
> & {
  Policy_Name: string;
};

export type UpdateSLAPolicyPayload = Partial<CreateSLAPolicyPayload> & {
  id: number;
};

export interface SLAEscalationLevelInput {
  Level_No: number;
  Level_Code: string;
  Escalate_To_Role: string;
  Escalate_To_User?: number | null;
  After_Breach_Value: number;
  After_Breach_Unit: "Minutes" | "Hours" | "Days" | "Business Days" | string;
  Notify_Channels: string[];
}

export interface SLAEscalationLevelRecord extends SLAEscalationLevelInput {
  id: number;
  SLAEscalationLevel_Id?: string;
  SLAPolicy_Id?: number;
  Is_Active?: boolean;
}

export interface SLAEscalationBulkSavePayload {
  SLAPolicy_Id: number;
  levels: SLAEscalationLevelInput[];
}

export interface SLAEscalationEvaluatePayload {
  SLAPolicy_Id: number;
}

export interface SLAPriorityMatrixEntry {
  priority: "Critical" | "High" | "Medium" | "Low" | string;
  SLAPolicy_Id: number;
  SLAPolicy_Code: string;
  Policy_Name: string;
  Response_Time: number;
  Response_Unit: string;
  Resolution_Time: number;
  Resolution_Unit: string;
  escalation_levels: SLAEscalationLevelRecord[];
}

export interface SLABusinessHoursDay {
  day: string;
  enabled: boolean;
  start: string;
  end: string;
}

export interface SLABusinessHoursRecord {
  id: number;
  SLABusinessHours_Id?: string;
  Organization_Id?: number | null;
  Legacy_Business_Hours_Id?: number | null;
  Schedule_Name: string;
  Timezone: string;
  Weekly_Schedule: SLABusinessHoursDay[];
  Is_24x7_Critical: boolean;
  Is_Default: boolean;
  Description?: string | null;
  Status: "Draft" | "Active" | "Inactive" | string;
  Is_Active?: boolean;
  Created_Date?: string;
  Updated_Date?: string;
}

export interface SLAHolidayRecord {
  id: number;
  SLAHoliday_Id?: string;
  Organization_Id?: number | null;
  Business_Hours_Id?: number | null;
  Holiday_Name: string;
  Holiday_Date: string;
  Region?: string | null;
  Is_Recurring?: boolean;
  Description?: string | null;
  Is_Active?: boolean;
  Created_Date?: string;
  Updated_Date?: string;
}

export interface SLARuleRecord {
  id: number;
  SLARule_Id?: string;
  Organization_Id?: number | null;
  SLAPolicy_Id: number;
  Business_Hours_Id?: number | null;
  Rule_Name: string;
  Rule_Code?: string | null;
  Module?: string | null;
  Applies_To?: string | null;
  Ticket_Category?: string | null;
  Priority: "All" | "Critical" | "High" | "Medium" | "Low" | string;
  Conditions?: Array<Record<string, unknown>>;
  Execution_Order: number;
  Stop_Processing_On_Match?: boolean;
  Description?: string | null;
  Status: "Draft" | "Active" | "Inactive" | string;
  Is_Active?: boolean;
  Created_Date?: string;
  Updated_Date?: string;
}

export interface SLARuleEvaluatePayload {
  Module?: string;
  Applies_To?: string;
  Ticket_Category?: string;
  Priority?: string;
  context?: Record<string, unknown>;
}

export interface SLARuleEvaluateResponse {
  matched: boolean;
  rule: SLARuleRecord | null;
  policy: SLAPolicyRecord | null;
  business_hours?: SLABusinessHoursRecord | null;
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

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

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

function formatTime12h(hhmm?: string): string {
  if (!hhmm || typeof hhmm !== "string") return "";
  const [hStr, mStr] = hhmm.trim().split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

function formatBusinessHoursItem(item: any): string {
  const explicit = String(
    item?.Business_Hours_Label ||
      item?.business_hours_label ||
      item?.business_hours ||
      item?.working_hours ||
      item?.label ||
      item?.display_name ||
      item?.title ||
      item?.Schedule_Name ||
      item?.schedule_name ||
      item?.Shift_Name ||
      item?.shift_name ||
      item?.name ||
      item?.Name ||
      item?.value ||
      ""
  ).trim();
  if (explicit) return explicit;

  const days = [
    { short: "Mon", active: Boolean(item?.Monday_Chekbox ?? item?.Monday_Checkbox), start: item?.Monday_Starttime, end: item?.Monday_EndTime ?? item?.Monday_Endtime },
    { short: "Tue", active: Boolean(item?.Tuesday_Chekbox ?? item?.Tuesday_Checkbox), start: item?.Tuesday_Starttime, end: item?.Tuesday_EndTime ?? item?.Tuesday_Endtime },
    { short: "Wed", active: Boolean(item?.Wednessday_Chekbox ?? item?.Wednesday_Chekbox ?? item?.Wednesday_Checkbox), start: item?.Wednessday_Starttime ?? item?.Wednesday_Starttime, end: item?.Wednessday_Endtime ?? item?.Wednesday_EndTime ?? item?.Wednesday_Endtime },
    { short: "Thu", active: Boolean(item?.Thursday_Chekbox ?? item?.Thursday_Checkbox), start: item?.Thursday_Starttime, end: item?.Thursday_EndTime ?? item?.Thursday_Endtime },
    { short: "Fri", active: Boolean(item?.Friday_Chekbox ?? item?.Friday_Checkbox), start: item?.Friday_Starttime, end: item?.Friday_EndTime ?? item?.Friday_Endtime },
    { short: "Sat", active: Boolean(item?.Saturday_Chekbox ?? item?.Saturday_Checkbox), start: item?.Saturday_Starttime, end: item?.Saturday_EndTime ?? item?.Saturday_Endtime },
    { short: "Sun", active: Boolean(item?.Sunday_Chekbox ?? item?.Sunday_Checkbox), start: item?.Sunday_Starttime, end: item?.Sunday_EndTime ?? item?.Sunday_Endtime },
  ];
  const activeDays = days.filter((d) => d.active);
  const code = String(item?.Businesshours_Id || item?.BusinessHours_Id || "").trim();
  if (activeDays.length > 0) {
    const first = activeDays[0];
    const last = activeDays[activeDays.length - 1];
    const dayRange = activeDays.length === 1 ? first.short : `${first.short}-${last.short}`;
    const start = formatTime12h(first.start);
    const end = formatTime12h(first.end);
    const timeRange = start && end ? `, ${start}-${end}` : "";
    return code ? `${dayRange}${timeRange} (${code})` : `${dayRange}${timeRange}`;
  }
  return code || (item?.id != null ? `Schedule #${item.id}` : "");
}

// --------------------------------------------------
// RTK QUERY API (ALL 34 sa_notifications SLA ENDPOINTS)
// --------------------------------------------------

export const slaEscalationsApi = baseApi
  .enhanceEndpoints({
    addTagTypes: ["SLABusinessHours", "SLAHolidays", "SLARules"],
  })
  .injectEndpoints({
    endpoints: (builder) => ({
      // ============================================================
      // 1. SLAPolicy (6 endpoints)
      // ============================================================
      createSLAPolicy: builder.mutation<SLAPolicyRecord, CreateSLAPolicyPayload>({
        query: (body) => ({
          url: slaEndpoint("SLAPolicyCRUD/"),
          method: "POST",
          body,
        }),
        transformResponse: (res: any) => (res?.data ?? res) as SLAPolicyRecord,
        invalidatesTags: ["SLAPolicies"],
      }),
      getSLAPolicyById: builder.query<SLAPolicyRecord, number>({
        query: (id) => ({
          url: slaEndpoint("SLAPolicyCRUD/"),
          method: "GET",
          params: { id },
        }),
        transformResponse: (res: any) => (res?.data ?? res) as SLAPolicyRecord,
        providesTags: ["SLAPolicies"],
      }),
      updateSLAPolicy: builder.mutation<SLAPolicyRecord, UpdateSLAPolicyPayload>({
        query: (body) => ({
          url: slaEndpoint("SLAPolicyCRUD/"),
          method: "PATCH",
          body,
        }),
        transformResponse: (res: any) => (res?.data ?? res) as SLAPolicyRecord,
        invalidatesTags: ["SLAPolicies"],
      }),
      deleteSLAPolicy: builder.mutation<any, number>({
        query: (id) => ({
          url: slaEndpoint("SLAPolicyCRUD/"),
          method: "DELETE",
          params: { id },
        }),
        invalidatesTags: ["SLAPolicies"],
      }),
      getSLAPoliciesPaginated: builder.query<
        PaginatedResponse<SLAPolicyRecord>,
        number | { page?: number; page_size?: number } | void
      >({
        query: (arg) => ({
          url: slaEndpoint("SLAPolicyListwithPagination/"),
          method: "GET",
          params:
            typeof arg === "number"
              ? { page: arg }
              : { page: arg?.page ?? 1, ...(arg?.page_size ? { page_size: arg.page_size } : {}) },
        }),
        transformResponse: (res: any) => normalizePaginated<SLAPolicyRecord>(res),
        providesTags: ["SLAPolicies"],
      }),
      searchSLAPolicies: builder.query<SLAPolicyRecord[], string>({
        query: (search) => ({
          url: slaEndpoint("SLAPolicySearch/"),
          method: "GET",
          params: { search },
        }),
        transformResponse: (res: any) => extractList<SLAPolicyRecord>(res),
        providesTags: ["SLAPolicies"],
      }),
      getSLAPoliciesWithoutPagination: builder.query<SLAPolicyRecord[], void>({
        query: () => ({
          url: slaEndpoint("SLAPolicylistwithoutpaginaton/"),
          method: "GET",
        }),
        transformResponse: (res: any) => extractList<SLAPolicyRecord>(res),
        providesTags: ["SLAPolicies"],
      }),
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
      exportSLAPolicies: builder.query<any, void>({
        query: () => ({
          url: slaEndpoint("SLAPolicyExport/"),
          method: "GET",
        }),
      }),

      // ============================================================
      // 2. SLAEscalationLevel + BulkSave + Evaluate + Matrix (9 endpoints)
      // ============================================================
      createSLAEscalationLevel: builder.mutation<
        SLAEscalationLevelRecord,
        Partial<SLAEscalationLevelRecord>
      >({
        query: (body) => ({
          url: slaEndpoint("SLAEscalationLevelCRUD/"),
          method: "POST",
          body,
        }),
        transformResponse: (res: any) =>
          (res?.data ?? res) as SLAEscalationLevelRecord,
        invalidatesTags: ["SLAEscalationLevels", "SLAPolicies"],
      }),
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
      updateSLAEscalationLevel: builder.mutation<
        SLAEscalationLevelRecord,
        Partial<SLAEscalationLevelRecord> & { id: number }
      >({
        query: (body) => ({
          url: slaEndpoint("SLAEscalationLevelCRUD/"),
          method: "PATCH",
          body,
        }),
        transformResponse: (res: any) =>
          (res?.data ?? res) as SLAEscalationLevelRecord,
        invalidatesTags: ["SLAEscalationLevels", "SLAPolicies"],
      }),
      deleteSLAEscalationLevel: builder.mutation<any, number>({
        query: (id) => ({
          url: slaEndpoint("SLAEscalationLevelCRUD/"),
          method: "DELETE",
          params: { id },
        }),
        invalidatesTags: ["SLAEscalationLevels", "SLAPolicies"],
      }),
      getSLAEscalationLevelsPaginated: builder.query<
        PaginatedResponse<SLAEscalationLevelRecord>,
        number | { page?: number; page_size?: number } | void
      >({
        query: (arg) => ({
          url: slaEndpoint("SLAEscalationLevelListwithPagination/"),
          method: "GET",
          params:
            typeof arg === "number"
              ? { page: arg }
              : { page: arg?.page ?? 1, ...(arg?.page_size ? { page_size: arg.page_size } : {}) },
        }),
        transformResponse: (res: any) =>
          normalizePaginated<SLAEscalationLevelRecord>(res),
        providesTags: ["SLAEscalationLevels"],
      }),
      searchSLAEscalationLevels: builder.query<SLAEscalationLevelRecord[], string>({
        query: (search) => ({
          url: slaEndpoint("SLAEscalationLevelSearch/"),
          method: "GET",
          params: { search },
        }),
        transformResponse: (res: any) =>
          extractList<SLAEscalationLevelRecord>(res),
        providesTags: ["SLAEscalationLevels"],
      }),
      getSLAEscalationLevelsWithoutPagination: builder.query<
        SLAEscalationLevelRecord[],
        void
      >({
        query: () => ({
          url: slaEndpoint("SLAEscalationLevellistwithoutpaginaton/"),
          method: "GET",
        }),
        transformResponse: (res: any) =>
          extractList<SLAEscalationLevelRecord>(res),
        providesTags: ["SLAEscalationLevels"],
      }),
      filterSLAEscalationLevels: builder.mutation<
        PaginatedResponse<SLAEscalationLevelRecord>,
        Record<string, unknown>
      >({
        query: (body) => ({
          url: slaEndpoint("SLAEscalationLevelFilter/"),
          method: "POST",
          body,
        }),
        transformResponse: (res: any) =>
          normalizePaginated<SLAEscalationLevelRecord>(res),
      }),
      exportSLAEscalationLevels: builder.query<any, void>({
        query: () => ({
          url: slaEndpoint("SLAEscalationLevelExport/"),
          method: "GET",
        }),
      }),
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
      evaluateSLAEscalation: builder.mutation<
        Record<string, any>,
        SLAEscalationEvaluatePayload
      >({
        query: (body) => ({
          url: slaEndpoint("SLAEscalationEvaluate/"),
          method: "POST",
          body,
        }),
        transformResponse: (res: any) =>
          (res?.data ?? res) as Record<string, any>,
      }),
      getSLAPriorityMatrix: builder.query<SLAPriorityMatrixEntry[], void>({
        query: () => ({
          url: slaEndpoint("SLAPriorityMatrix/"),
          method: "GET",
        }),
        transformResponse: (res: any) => {
          const data = res?.data ?? res;
          return Array.isArray(data?.matrix)
            ? (data.matrix as SLAPriorityMatrixEntry[])
            : extractList<SLAPriorityMatrixEntry>(data);
        },
        providesTags: ["SLAPolicies", "SLAEscalationLevels"],
      }),
      updateSLAPriorityMatrix: builder.mutation<any, Record<string, unknown>>({
        query: (body) => ({
          url: slaEndpoint("SLAPriorityMatrix/"),
          method: "POST",
          body,
        }),
        invalidatesTags: ["SLAPolicies", "SLAEscalationLevels"],
      }),

      // ============================================================
      // 3. SLABusinessHours (6 endpoints)
      // ============================================================
      createSLABusinessHours: builder.mutation<
        SLABusinessHoursRecord,
        Partial<SLABusinessHoursRecord>
      >({
        query: (body) => ({
          url: slaEndpoint("SLABusinessHoursCRUD/"),
          method: "POST",
          body,
        }),
        transformResponse: (res: any) =>
          (res?.data ?? res) as SLABusinessHoursRecord,
        invalidatesTags: ["SLABusinessHours"],
      }),
      getSLABusinessHoursById: builder.query<SLABusinessHoursRecord, number>({
        query: (id) => ({
          url: slaEndpoint("SLABusinessHoursCRUD/"),
          method: "GET",
          params: { id },
        }),
        transformResponse: (res: any) =>
          (res?.data ?? res) as SLABusinessHoursRecord,
        providesTags: ["SLABusinessHours"],
      }),
      updateSLABusinessHours: builder.mutation<
        SLABusinessHoursRecord,
        Partial<SLABusinessHoursRecord> & { id: number }
      >({
        query: (body) => ({
          url: slaEndpoint("SLABusinessHoursCRUD/"),
          method: "PATCH",
          body,
        }),
        transformResponse: (res: any) =>
          (res?.data ?? res) as SLABusinessHoursRecord,
        invalidatesTags: ["SLABusinessHours"],
      }),
      deleteSLABusinessHours: builder.mutation<any, number>({
        query: (id) => ({
          url: slaEndpoint("SLABusinessHoursCRUD/"),
          method: "DELETE",
          params: { id },
        }),
        invalidatesTags: ["SLABusinessHours"],
      }),
      getSLABusinessHoursPaginated: builder.query<
        PaginatedResponse<SLABusinessHoursRecord>,
        number | { page?: number; page_size?: number } | void
      >({
        query: (arg) => ({
          url: slaEndpoint("SLABusinessHoursListwithPagination/"),
          method: "GET",
          params:
            typeof arg === "number"
              ? { page: arg }
              : { page: arg?.page ?? 1, ...(arg?.page_size ? { page_size: arg.page_size } : {}) },
        }),
        transformResponse: (res: any) =>
          normalizePaginated<SLABusinessHoursRecord>(res),
        providesTags: ["SLABusinessHours"],
      }),
      searchSLABusinessHours: builder.query<SLABusinessHoursRecord[], string>({
        query: (search) => ({
          url: slaEndpoint("SLABusinessHoursSearch/"),
          method: "GET",
          params: { search },
        }),
        transformResponse: (res: any) =>
          extractList<SLABusinessHoursRecord>(res),
        providesTags: ["SLABusinessHours"],
      }),
      getSLABusinessHoursWithoutPagination: builder.query<
        SLABusinessHoursRecord[],
        void
      >({
        query: () => ({
          url: slaEndpoint("SLABusinessHourslistwithoutpaginaton/"),
          method: "GET",
        }),
        transformResponse: (res: any) =>
          extractList<SLABusinessHoursRecord>(res),
        providesTags: ["SLABusinessHours"],
      }),
      filterSLABusinessHours: builder.mutation<
        PaginatedResponse<SLABusinessHoursRecord>,
        Record<string, unknown>
      >({
        query: (body) => ({
          url: slaEndpoint("SLABusinessHoursFilter/"),
          method: "POST",
          body,
        }),
        transformResponse: (res: any) =>
          normalizePaginated<SLABusinessHoursRecord>(res),
      }),
      exportSLABusinessHours: builder.query<any, void>({
        query: () => ({
          url: slaEndpoint("SLABusinessHoursExport/"),
          method: "GET",
        }),
      }),

      // ============================================================
      // 4. SLAHoliday (6 endpoints)
      // ============================================================
      createSLAHoliday: builder.mutation<
        SLAHolidayRecord,
        Partial<SLAHolidayRecord>
      >({
        query: (body) => ({
          url: slaEndpoint("SLAHolidayCRUD/"),
          method: "POST",
          body,
        }),
        transformResponse: (res: any) => (res?.data ?? res) as SLAHolidayRecord,
        invalidatesTags: ["SLAHolidays"],
      }),
      getSLAHolidayById: builder.query<SLAHolidayRecord, number>({
        query: (id) => ({
          url: slaEndpoint("SLAHolidayCRUD/"),
          method: "GET",
          params: { id },
        }),
        transformResponse: (res: any) => (res?.data ?? res) as SLAHolidayRecord,
        providesTags: ["SLAHolidays"],
      }),
      updateSLAHoliday: builder.mutation<
        SLAHolidayRecord,
        Partial<SLAHolidayRecord> & { id: number }
      >({
        query: (body) => ({
          url: slaEndpoint("SLAHolidayCRUD/"),
          method: "PATCH",
          body,
        }),
        transformResponse: (res: any) => (res?.data ?? res) as SLAHolidayRecord,
        invalidatesTags: ["SLAHolidays"],
      }),
      deleteSLAHoliday: builder.mutation<any, number>({
        query: (id) => ({
          url: slaEndpoint("SLAHolidayCRUD/"),
          method: "DELETE",
          params: { id },
        }),
        invalidatesTags: ["SLAHolidays"],
      }),
      getSLAHolidaysPaginated: builder.query<
        PaginatedResponse<SLAHolidayRecord>,
        number | { page?: number; page_size?: number } | void
      >({
        query: (arg) => ({
          url: slaEndpoint("SLAHolidayListwithPagination/"),
          method: "GET",
          params:
            typeof arg === "number"
              ? { page: arg }
              : { page: arg?.page ?? 1, ...(arg?.page_size ? { page_size: arg.page_size } : {}) },
        }),
        transformResponse: (res: any) =>
          normalizePaginated<SLAHolidayRecord>(res),
        providesTags: ["SLAHolidays"],
      }),
      searchSLAHolidays: builder.query<SLAHolidayRecord[], string>({
        query: (search) => ({
          url: slaEndpoint("SLAHolidaySearch/"),
          method: "GET",
          params: { search },
        }),
        transformResponse: (res: any) => extractList<SLAHolidayRecord>(res),
        providesTags: ["SLAHolidays"],
      }),
      getSLAHolidaysWithoutPagination: builder.query<SLAHolidayRecord[], void>({
        query: () => ({
          url: slaEndpoint("SLAHolidaylistwithoutpaginaton/"),
          method: "GET",
        }),
        transformResponse: (res: any) => extractList<SLAHolidayRecord>(res),
        providesTags: ["SLAHolidays"],
      }),
      filterSLAHolidays: builder.mutation<
        PaginatedResponse<SLAHolidayRecord>,
        Record<string, unknown>
      >({
        query: (body) => ({
          url: slaEndpoint("SLAHolidayFilter/"),
          method: "POST",
          body,
        }),
        transformResponse: (res: any) =>
          normalizePaginated<SLAHolidayRecord>(res),
      }),
      exportSLAHolidays: builder.query<any, void>({
        query: () => ({
          url: slaEndpoint("SLAHolidayExport/"),
          method: "GET",
        }),
      }),

      // ============================================================
      // 5. SLARule + Evaluate (7 endpoints)
      // ============================================================
      createSLARule: builder.mutation<SLARuleRecord, Partial<SLARuleRecord>>({
        query: (body) => ({
          url: slaEndpoint("SLARuleCRUD/"),
          method: "POST",
          body,
        }),
        transformResponse: (res: any) => (res?.data ?? res) as SLARuleRecord,
        invalidatesTags: ["SLARules"],
      }),
      getSLARuleById: builder.query<SLARuleRecord, number>({
        query: (id) => ({
          url: slaEndpoint("SLARuleCRUD/"),
          method: "GET",
          params: { id },
        }),
        transformResponse: (res: any) => (res?.data ?? res) as SLARuleRecord,
        providesTags: ["SLARules"],
      }),
      updateSLARule: builder.mutation<
        SLARuleRecord,
        Partial<SLARuleRecord> & { id: number }
      >({
        query: (body) => ({
          url: slaEndpoint("SLARuleCRUD/"),
          method: "PATCH",
          body,
        }),
        transformResponse: (res: any) => (res?.data ?? res) as SLARuleRecord,
        invalidatesTags: ["SLARules"],
      }),
      deleteSLARule: builder.mutation<any, number>({
        query: (id) => ({
          url: slaEndpoint("SLARuleCRUD/"),
          method: "DELETE",
          params: { id },
        }),
        invalidatesTags: ["SLARules"],
      }),
      getSLARulesPaginated: builder.query<
        PaginatedResponse<SLARuleRecord>,
        number | { page?: number; page_size?: number } | void
      >({
        query: (arg) => ({
          url: slaEndpoint("SLARuleListwithPagination/"),
          method: "GET",
          params:
            typeof arg === "number"
              ? { page: arg }
              : { page: arg?.page ?? 1, ...(arg?.page_size ? { page_size: arg.page_size } : {}) },
        }),
        transformResponse: (res: any) => normalizePaginated<SLARuleRecord>(res),
        providesTags: ["SLARules"],
      }),
      searchSLARules: builder.query<SLARuleRecord[], string>({
        query: (search) => ({
          url: slaEndpoint("SLARuleSearch/"),
          method: "GET",
          params: { search },
        }),
        transformResponse: (res: any) => extractList<SLARuleRecord>(res),
        providesTags: ["SLARules"],
      }),
      getSLARulesWithoutPagination: builder.query<SLARuleRecord[], void>({
        query: () => ({
          url: slaEndpoint("SLARulelistwithoutpaginaton/"),
          method: "GET",
        }),
        transformResponse: (res: any) => extractList<SLARuleRecord>(res),
        providesTags: ["SLARules"],
      }),
      filterSLARules: builder.mutation<
        PaginatedResponse<SLARuleRecord>,
        Record<string, unknown>
      >({
        query: (body) => ({
          url: slaEndpoint("SLARuleFilter/"),
          method: "POST",
          body,
        }),
        transformResponse: (res: any) => normalizePaginated<SLARuleRecord>(res),
      }),
      exportSLARules: builder.query<any, void>({
        query: () => ({
          url: slaEndpoint("SLARuleExport/"),
          method: "GET",
        }),
      }),
      evaluateSLARule: builder.mutation<
        SLARuleEvaluateResponse,
        SLARuleEvaluatePayload
      >({
        query: (body) => ({
          url: slaEndpoint("SLARuleEvaluate/"),
          method: "POST",
          body,
        }),
        transformResponse: (res: any) =>
          (res?.data ?? res) as SLARuleEvaluateResponse,
      }),
      // Role dropdown (unpaginated real roles, no mock fallback)
      getSLARolesWithoutPagination: builder.query<
        Array<{ id: number; name: string }>,
        void
      >({
        query: () => "useradmin/Rolelist/",
        transformResponse: (res: any) => {
          const raw = extractList<any>(res);
          return raw
            .map((r) => ({
              id: Number(r?.id),
              name: String(r?.name || r?.Role_Name || r?.role_name || "").trim(),
            }))
            .filter((r) => r.name.length > 0);
        },
      }),
      // Business Hours dropdown (GET /useradmin/BusinessHoursDropdownList/)
      getBusinessHoursDropdownList: builder.query<
        Array<{ id: number | string; label: string; value: string }>,
        void
      >({
        query: () => "useradmin/BusinessHoursDropdownList/",
        transformResponse: (res: any) => {
          let raw = extractList<any>(res);
          if (!raw.length && res && typeof res === "object") {
            const container = res?.data && typeof res.data === "object" && !Array.isArray(res.data) ? res.data : res;
            const firstArray = Object.values(container).find((v) => Array.isArray(v));
            if (Array.isArray(firstArray)) raw = firstArray;
          }
          const seen = new Set<string>();
          const items: Array<{ id: number | string; label: string; value: string }> = [];
          raw.forEach((item, index) => {
            if (item && typeof item === "object" && item.Is_Deleted) return;
            const label =
              typeof item === "string" ? item.trim() : formatBusinessHoursItem(item);
            if (!label || seen.has(label)) return;
            seen.add(label);
            items.push({
              id: typeof item === "object" && item?.id != null ? item.id : index + 1,
              label,
              value: label,
            });
          });
          return items;
        },
      }),
    }),
    overrideExisting: false,
  });

export const {
  // SLAPolicy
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
  // SLAEscalationLevel + BulkSave + Evaluate + Priority Matrix
  useCreateSLAEscalationLevelMutation,
  useGetSLAEscalationLevelByIdQuery,
  useUpdateSLAEscalationLevelMutation,
  useDeleteSLAEscalationLevelMutation,
  useGetSLAEscalationLevelsPaginatedQuery,
  useLazySearchSLAEscalationLevelsQuery,
  useGetSLAEscalationLevelsWithoutPaginationQuery,
  useFilterSLAEscalationLevelsMutation,
  useLazyExportSLAEscalationLevelsQuery,
  useBulkSaveSLAEscalationLevelsMutation,
  useEvaluateSLAEscalationMutation,
  useGetSLAPriorityMatrixQuery,
  useUpdateSLAPriorityMatrixMutation,
  // SLABusinessHours
  useCreateSLABusinessHoursMutation,
  useGetSLABusinessHoursByIdQuery,
  useUpdateSLABusinessHoursMutation,
  useDeleteSLABusinessHoursMutation,
  useGetSLABusinessHoursPaginatedQuery,
  useLazySearchSLABusinessHoursQuery,
  useGetSLABusinessHoursWithoutPaginationQuery,
  useFilterSLABusinessHoursMutation,
  useLazyExportSLABusinessHoursQuery,
  // SLAHoliday
  useCreateSLAHolidayMutation,
  useGetSLAHolidayByIdQuery,
  useUpdateSLAHolidayMutation,
  useDeleteSLAHolidayMutation,
  useGetSLAHolidaysPaginatedQuery,
  useLazySearchSLAHolidaysQuery,
  useGetSLAHolidaysWithoutPaginationQuery,
  useFilterSLAHolidaysMutation,
  useLazyExportSLAHolidaysQuery,
  // SLARule + Evaluate
  useCreateSLARuleMutation,
  useGetSLARuleByIdQuery,
  useUpdateSLARuleMutation,
  useDeleteSLARuleMutation,
  useGetSLARulesPaginatedQuery,
  useLazySearchSLARulesQuery,
  useGetSLARulesWithoutPaginationQuery,
  useFilterSLARulesMutation,
  useLazyExportSLARulesQuery,
  useEvaluateSLARuleMutation,
  useGetSLARolesWithoutPaginationQuery,
  useGetBusinessHoursDropdownListQuery,
} = slaEscalationsApi;
