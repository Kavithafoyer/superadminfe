import { baseApi } from '../baseApi';
import { downloadSuperAdminExportCsv } from './exportCsvHelper';

export interface AdminActivityLogRecord {
  id: number;
  Organization_Id?: number | null;
  User_Id?: number | null;
  User_Name?: string | null;
  Activity: string;
  Module: string;
  Details?: string | null;
  Record_Id?: string | null;
  Old_Data?: unknown;
  New_Data?: unknown;
  IP_Address?: string | null;
  Status: 'Success' | 'Failed' | 'Blocked' | string;
  Is_Critical: boolean;
  Created_Date: string;
}

export interface PaginatedAdminActivityLogsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: AdminActivityLogRecord[];
}

export interface AdminActivityLogQueryParams {
  From_Date?: string;
  To_Date?: string;
  Activity?: string;
  User_Id?: number | string;
  Module?: string;
  Status?: string;
  Is_Critical?: boolean | string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface AdminActivityLogDashboardResponse {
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

export interface AdminActivityModuleItem {
  Module: string;
  Total_Activities: number;
  Percentage: number;
}

export interface AdminActivityByModuleResponse {
  Status: string;
  Total_Activities: number;
  Activity_By_Module: AdminActivityModuleItem[];
}

export interface RecentCriticalActionsResponse {
  Status: string;
  Total_Critical_Actions: number;
  Recent_Critical_Actions: AdminActivityLogRecord[];
}

export interface AdminActivityLogFilterOptionsResponse {
  Status: string;
  Activities: string[];
  Modules: string[];
  Users: Array<{ id: number; name: string }>;
}

function buildFilterQueryString(params?: AdminActivityLogQueryParams | void): string {
  if (!params) return '';
  const search = new URLSearchParams();
  const entries: Array<[string, string | number | boolean | undefined]> = [
    ['From_Date', params.From_Date],
    ['To_Date', params.To_Date],
    ['Activity', params.Activity],
    ['User_Id', params.User_Id],
    ['Module', params.Module],
    ['Status', params.Status],
    ['Is_Critical', params.Is_Critical],
    ['search', params.search],
    ['page', params.page],
    ['page_size', params.page_size],
  ];
  for (const [key, val] of entries) {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      search.set(key, String(val).trim());
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export const adminActivityLogsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminActivityLogs: builder.query<
      PaginatedAdminActivityLogsResponse,
      AdminActivityLogQueryParams | void
    >({
      query: (params) => `superadmin/AdminActivityLogList/${buildFilterQueryString(params)}`,
      providesTags: ['AdminActivityLogs'],
    }),

    getAdminActivityLogById: builder.query<AdminActivityLogRecord, number>({
      query: (id) => `superadmin/AdminActivityLogRetrieve/${id}/`,
      providesTags: ['AdminActivityLogs'],
    }),

    getAdminActivityLogDashboard: builder.query<
      AdminActivityLogDashboardResponse,
      AdminActivityLogQueryParams | void
    >({
      query: (params) =>
        `superadmin/AdminActivityLogDashboard/${buildFilterQueryString(params)}`,
      providesTags: ['AdminActivityLogs'],
    }),

    getAdminActivityTrend: builder.query<
      AdminActivityTrendResponse,
      { days?: number } | void
    >({
      query: (params) => {
        const days = params?.days ?? 30;
        return `superadmin/AdminActivityTrend/?days=${days}`;
      },
      providesTags: ['AdminActivityLogs'],
    }),

    getAdminActivityByModule: builder.query<
      AdminActivityByModuleResponse,
      AdminActivityLogQueryParams | void
    >({
      query: (params) =>
        `superadmin/AdminActivityByModule/${buildFilterQueryString(params)}`,
      providesTags: ['AdminActivityLogs'],
    }),

    getRecentCriticalActions: builder.query<
      RecentCriticalActionsResponse,
      { limit?: number } | void
    >({
      query: (params) => {
        const limit = params?.limit ?? 5;
        return `superadmin/RecentCriticalActions/?limit=${limit}`;
      },
      providesTags: ['AdminActivityLogs'],
    }),

    getAdminActivityLogFilterOptions: builder.query<
      AdminActivityLogFilterOptionsResponse,
      void
    >({
      query: () => 'superadmin/AdminActivityLogFilterOptions/',
      providesTags: ['AdminActivityLogs'],
    }),
  }),
});

export const {
  useGetAdminActivityLogsQuery,
  useLazyGetAdminActivityLogByIdQuery,
  useGetAdminActivityLogDashboardQuery,
  useGetAdminActivityTrendQuery,
  useGetAdminActivityByModuleQuery,
  useGetRecentCriticalActionsQuery,
  useGetAdminActivityLogFilterOptionsQuery,
} = adminActivityLogsApi;

export async function exportAdminActivityLogsCsv(
  params?: AdminActivityLogQueryParams & { ids?: number[] }
): Promise<boolean> {
  return downloadSuperAdminExportCsv({
    endpoint: 'AdminActivityLogExport/',
    query: {
      From_Date: params?.From_Date,
      To_Date: params?.To_Date,
      Activity: params?.Activity,
      User_Id: params?.User_Id,
      Module: params?.Module,
      Status: params?.Status,
      Is_Critical: params?.Is_Critical !== undefined ? String(params.Is_Critical) : undefined,
      search: params?.search,
      ids: params?.ids && params.ids.length > 0 ? params.ids.join(',') : undefined,
    },
    defaultFilename: 'AdminActivityLogs.csv',
  });
}
