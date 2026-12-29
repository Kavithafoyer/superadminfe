import { baseApi } from '../baseApi';

export interface LoginPolicyRecord {
  id: number;
  Organization_Id: number;
  Min_Password_Length: number;
  Require_Uppercase: boolean;
  Require_Lowercase: boolean;
  Require_Number: boolean;
  Require_Special_Character: boolean;
  Password_Expiry_Days: number;
  Max_Login_Attempts: number;
  Account_Lockout_Minutes: number;
  Idle_Timeout_Minutes: number;
  Max_Concurrent_Sessions: number;
  Created_Date?: string;
  Updated_Date?: string;
}

export interface SecuritySettingsRecord {
  id: number;
  Organization_Id: number;
  Enforce_HTTPS: boolean;
  Remember_Me: boolean;
  Device_Tracking: boolean;
  Login_Notifications: boolean;
  Created_Date?: string;
  Updated_Date?: string;
}

export interface LoginSecurityDashboardResponse {
  Status: string;
  Total_Users: number;
  Active_Users: number;
  Inactive_Users: number;
  Login_Attempts: number;
  Successful_Logins: number;
  Failed_Logins: number;
  Successful_Login_Percentage: number;
  Failed_Login_Percentage: number;
  Login_Activity_Period_Days: number;
}

export interface LoginSecuritySummaryResponse {
  Status: string;
  Total_Login_Attempts: number;
  Successful_Logins: number;
  Failed_Logins: number;
  Login_Success_Rate: number;
  Login_Failure_Rate: number;
  Unique_Logged_In_Users: number;
  Unique_IP_Addresses: number;
  Active_Devices: number;
  Accounts_Locked: number;
  Security_Score: number;
  Policy_Compliance: number;
}

export interface LoginActivityRecord {
  id: number;
  Organization_Id?: number | null;
  User_Id?: number | null;
  User_Name?: string;
  User_Email?: string;
  User_Initials?: string;
  Login_Identifier?: string | null;
  IP_Address?: string | null;
  Location?: string | null;
  Device?: string | null;
  Browser?: string | null;
  Login_Status?: string | null;
  Failure_Reason?: string | null;
  Login_Date: string;
}

export interface PaginatedLoginActivityResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: LoginActivityRecord[];
}

export interface LoginActivityFilterPayload {
  User_Id?: number | string;
  Login_Status?: string;
  IP_Address?: string;
  Location?: string;
  Device?: string;
  Browser?: string;
  From_Date?: string;
  To_Date?: string;
  page?: number;
  page_size?: number;
}

export const loginSecurityApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getLoginSecurityDashboard: builder.query<LoginSecurityDashboardResponse, void>({
      query: () => 'superadmin/LoginSecurityDashboard/',
      providesTags: ['LoginSecurity'],
    }),

    getLoginSecuritySummary: builder.query<LoginSecuritySummaryResponse, void>({
      query: () => 'superadmin/LoginSecuritySummary/',
      providesTags: ['LoginSecurity'],
    }),

    getLoginPolicy: builder.query<LoginPolicyRecord, { id?: number; Organization_Id?: number } | void>({
      query: (params) => {
        const search = new URLSearchParams();
        if (params && params.id) search.set('id', String(params.id));
        if (params && params.Organization_Id) search.set('Organization_Id', String(params.Organization_Id));
        const qs = search.toString();
        return qs ? `superadmin/LoginPolicyCRUD/?${qs}` : 'superadmin/LoginPolicyCRUD/';
      },
      providesTags: ['LoginSecurity'],
    }),

    updateLoginPolicy: builder.mutation<LoginPolicyRecord, Partial<LoginPolicyRecord> & { id?: number }>({
      query: (body) => ({
        url: 'superadmin/LoginPolicyCRUD/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['LoginSecurity'],
    }),

    getSecuritySettings: builder.query<SecuritySettingsRecord, { id?: number; Organization_Id?: number } | void>({
      query: (params) => {
        const search = new URLSearchParams();
        if (params && params.id) search.set('id', String(params.id));
        if (params && params.Organization_Id) search.set('Organization_Id', String(params.Organization_Id));
        const qs = search.toString();
        return qs ? `superadmin/SecuritySettingsCRUD/?${qs}` : 'superadmin/SecuritySettingsCRUD/';
      },
      providesTags: ['LoginSecurity'],
    }),

    updateSecuritySettings: builder.mutation<SecuritySettingsRecord, Partial<SecuritySettingsRecord> & { id?: number }>({
      query: (body) => ({
        url: 'superadmin/SecuritySettingsCRUD/',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['LoginSecurity'],
    }),

    getRecentLoginActivity: builder.query<LoginActivityRecord[], void>({
      query: () => 'superadmin/RecentLoginActivity/',
      providesTags: ['LoginSecurity'],
    }),

    getLoginActivityList: builder.query<PaginatedLoginActivityResponse, { page?: number; page_size?: number }>({
      query: ({ page = 1, page_size = 10 } = {}) =>
        `superadmin/LoginActivityList/?page=${page}&page_size=${page_size}`,
      providesTags: ['LoginSecurity'],
    }),

    searchLoginActivity: builder.query<
      PaginatedLoginActivityResponse,
      { search: string; page?: number; page_size?: number }
    >({
      query: ({ search, page = 1, page_size = 10 }) =>
        `superadmin/LoginActivitySearch/?search=${encodeURIComponent(search)}&page=${page}&page_size=${page_size}`,
      providesTags: ['LoginSecurity'],
    }),

    filterLoginActivity: builder.mutation<PaginatedLoginActivityResponse, LoginActivityFilterPayload>({
      query: ({ page = 1, page_size = 10, ...body }) => ({
        url: `superadmin/LoginActivityFilter/?page=${page}&page_size=${page_size}`,
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const {
  useGetLoginSecurityDashboardQuery,
  useGetLoginSecuritySummaryQuery,
  useGetLoginPolicyQuery,
  useUpdateLoginPolicyMutation,
  useGetSecuritySettingsQuery,
  useUpdateSecuritySettingsMutation,
  useGetRecentLoginActivityQuery,
  useGetLoginActivityListQuery,
  useSearchLoginActivityQuery,
  useFilterLoginActivityMutation,
} = loginSecurityApi;
