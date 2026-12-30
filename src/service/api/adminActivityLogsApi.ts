import { baseApi } from '../baseApi';

export interface AdminActivityLogItem {
  id: number;
  Organization_Id?: number;
  User_Id: number | null;
  User_Name: string | null;
  Activity: string;
  Module: string;
  Details: string | null;
  Record_Id?: string | null;
  Old_Data?: Record<string, any>;
  New_Data?: Record<string, any>;
  IP_Address: string | null;
  Status: 'Success' | 'Failed' | 'Blocked' | string;
  Is_Critical: boolean;
  Created_Date: string;
}

export interface AdminActivityLogListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: AdminActivityLogItem[];
}

export interface AdminActivityDashboardResponse {
  Status: string;
  Total_Activities: number;
  Admin_Users: number;
  Critical_Actions: number;
  Failed_Blocked: number;
}

export interface AdminActivityTrendPoint {
  Date: string;
  Total_Activities: number;
  Successful_Activities: number;
  Failed_Blocked: number;
}

export interface AdminActivityTrendResponse {
  Status: string;
  Days: number;
  From_Date: string;
  To_Date: string;
  Activity_Trend: AdminActivityTrendPoint[];
}

export interface AdminActivityByModuleItem {
  Module: string;
  Total_Activities: number;
  Percentage: number;
}

export interface AdminActivityByModuleResponse {
  Status: string;
  Total_Activities: number;
  Activity_By_Module: AdminActivityByModuleItem[];
}

export interface RecentCriticalActionsResponse {
  Status: string;
  Total_Critical_Actions: number;
  Recent_Critical_Actions: AdminActivityLogItem[];
}

export interface AdminActivityFilterOptionsResponse {
  Status: string;
  Activities: string[];
  Modules: string[];
  Users: { id: number; name: string }[];
}

export interface AdminActivityQueryParams {
  From_Date?: string;
  To_Date?: string;
  Activity?: string;
  User_Id?: number | string;
  Module?: string;
  Status?: string;
  Is_Critical?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

function cleanParams(params?: AdminActivityQueryParams): Record<string, string | number> | undefined {
  if (!params) return undefined;
  const out: Record<string, string | number> = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      out[k] = v as string | number;
    }
  });
  return Object.keys(out).length > 0 ? out : undefined;
}

export const adminActivityLogsApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getAdminActivityLogDashboard: builder.query<
      AdminActivityDashboardResponse,
      AdminActivityQueryParams | void
    >({
      query: (params) => ({
        url: 'superadmin/AdminActivityLogDashboard/',
        method: 'GET',
        params: cleanParams(params || undefined),
      }),
    }),

    getAdminActivityTrend: builder.query<AdminActivityTrendResponse, { days?: number } | void>({
      query: (params) => ({
        url: 'superadmin/AdminActivityTrend/',
        method: 'GET',
        params: params?.days ? { days: params.days } : { days: 30 },
      }),
    }),

    getAdminActivityByModule: builder.query<
      AdminActivityByModuleResponse,
      AdminActivityQueryParams | void
    >({
      query: (params) => ({
        url: 'superadmin/AdminActivityByModule/',
        method: 'GET',
        params: cleanParams(params || undefined),
      }),
    }),

    getRecentCriticalActions: builder.query<RecentCriticalActionsResponse, { limit?: number } | void>({
      query: (params) => ({
        url: 'superadmin/RecentCriticalActions/',
        method: 'GET',
        params: params?.limit ? { limit: params.limit } : { limit: 5 },
      }),
    }),

    getAdminActivityFilterOptions: builder.query<AdminActivityFilterOptionsResponse, void>({
      query: () => ({
        url: 'superadmin/AdminActivityLogFilterOptions/',
        method: 'GET',
      }),
    }),

    getAdminActivityLogsList: builder.query<
      AdminActivityLogListResponse,
      AdminActivityQueryParams | void
    >({
      query: (params) => ({
        url: 'superadmin/AdminActivityLogList/',
        method: 'GET',
        params: cleanParams(params || undefined),
      }),
    }),

    getAdminActivityLogDetail: builder.query<AdminActivityLogItem, number>({
      query: (id) => ({
        url: `superadmin/AdminActivityLogRetrieve/${id}/`,
        method: 'GET',
      }),
    }),
  }),
});

export const {
  useGetAdminActivityLogDashboardQuery,
  useGetAdminActivityTrendQuery,
  useGetAdminActivityByModuleQuery,
  useGetRecentCriticalActionsQuery,
  useGetAdminActivityFilterOptionsQuery,
  useGetAdminActivityLogsListQuery,
  useGetAdminActivityLogDetailQuery,
} = adminActivityLogsApi;
