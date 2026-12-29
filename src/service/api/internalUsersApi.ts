import { baseApi } from '../baseApi';

export interface BackendInternalUserRecord {
  id: number;
  username?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  is_active?: boolean;
  is_superuser?: boolean;
  is_staff?: boolean;
  last_login?: string | null;
  date_joined?: string | null;
  Organization_Id?: number | null;
  UserId?: string | null;
  Designation?: string | null;
  Roll_Name?: string | null;
  UserType?: string | null;
  PhoneNo?: string | null;
  groups?: number[];
  Role_Names?: string[];
  Access_Group_Names?: string[];
  Access_Group_Ids?: number[];
}

export interface InviteInternalUserPayload {
  Organization_Id: number;
  email: string;
  UserType: string;
  Tenant: string;
  Url: string;
  groups: number[];
  user_permissions: number[];
  mailhtml: string;
  Created_by: number;
  mailsubject: string;
  MailPassword?: string;
  Designation?: string;
  role?: string;
  permissions?: Array<number | string>;
}
export interface CreateOrUpdateInternalUserPayload {
  id?: number;
  Organization_Id: number;
  first_name?: string;
  last_name?: string;
  email: string;
  username?: string;
  UserType?: string;
  UserId?: string;
  Designation?: string;
  Roll_Name?: string;
  groups?: number[];
  access_groups?: number[];
  is_active: boolean;
}

export interface PaginatedInternalUsersResponse {
  count: number;
  page?: number;
  results: BackendInternalUserRecord[];
}

export interface InternalUsersDashboardKpiResponse {
  status?: boolean;
  total_users: number;
  active_users: number;
  pending_approvals: number;
  suspended: number;
  roles: number;
  access_groups: number;
}

export interface InternalUsersListParams {
  Organization_Id: number | string;
  is_active?: string | boolean;
  page: number;
}

export interface InternalUsersSearchPayload {
  page: number;
  search: string;
  Organization_Id: number;
  is_active?: boolean;
}

export interface InternalUsersFilterPayload {
  page: number;
  Organization_Id: number;
  is_active?: boolean;
  status?: string;
  role?: string;
  search?: string;
}

function normalizeUsersResponse(res: any): PaginatedInternalUsersResponse {
  const payload = res?.data && !Array.isArray(res?.data) && res?.data?.results ? res.data : res;
  if (Array.isArray(payload)) {
    return { count: payload.length, page: 1, results: payload };
  }
  const results = Array.isArray(payload?.results) ? payload.results : [];
  const count = typeof payload?.count === 'number' ? payload.count : results.length;
  return {
    count,
    page: typeof payload?.page === 'number' ? Number(payload.page) : undefined,
    results,
  };
}

export const internalUsersApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    // 1. List API: GET useradmin/UserAdditional/?is_active=True&Organization_Id=1&page=1
    getInternalUsersList: builder.query<
      PaginatedInternalUsersResponse,
      InternalUsersListParams
    >({
      query: ({ Organization_Id, is_active = 'True', page }) => ({
        url: 'useradmin/UserAdditional/',
        method: 'GET',
        params: {
          Organization_Id,
          ...(is_active !== undefined && is_active !== '' ? { is_active: String(is_active) } : {}),
          page,
        },
      }),
      transformResponse: normalizeUsersResponse,
      providesTags: ['User'],
    }),

    // 2. Search API: PUT useradmin/UserAdditional/
    searchInternalUsers: builder.query<
      PaginatedInternalUsersResponse,
      InternalUsersSearchPayload
    >({
      query: (body) => ({
        url: 'useradmin/UserAdditional/',
        method: 'PUT',
        body,
      }),
      transformResponse: normalizeUsersResponse,
      providesTags: ['User'],
    }),

    // 3. Filter API: POST useradmin/UserAdditional/
    filterInternalUsers: builder.query<
      PaginatedInternalUsersResponse,
      InternalUsersFilterPayload
    >({
      query: (body) => ({
        url: 'useradmin/UserAdditional/',
        method: 'POST',
        body,
      }),
      transformResponse: normalizeUsersResponse,
      providesTags: ['User'],
    }),

    // 4. Cards KPI API: GET useradmin/InternalUsersDashboardKPI/?Organization_Id=1
    getInternalUsersDashboardKpi: builder.query<
      InternalUsersDashboardKpiResponse,
      { Organization_Id: number | string }
    >({
      query: ({ Organization_Id }) => ({
        url: 'useradmin/InternalUsersDashboardKPI/',
        method: 'GET',
        params: { Organization_Id },
      }),
      providesTags: ['User', 'AccessGroups'],
    }),

    // 5. Invite / Create Internal User: POST useradmin/UserCreate/
    inviteInternalUser: builder.mutation<any, InviteInternalUserPayload>({
      query: (body) => ({
        url: 'useradmin/UserCreate/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['User', 'AccessGroups']),
    }),

    // 6. Create Internal User (CRUD): POST useradmin/UserCRUD/
    createInternalUser: builder.mutation<
      BackendInternalUserRecord,
      CreateOrUpdateInternalUserPayload
    >({
      query: (body) => ({
        url: 'useradmin/UserCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['User', 'AccessGroups']),
    }),

    // 6. Update Internal User: PATCH useradmin/UserCRUD/
    updateInternalUser: builder.mutation<
      BackendInternalUserRecord,
      CreateOrUpdateInternalUserPayload & { id: number }
    >({
      query: (body) => ({
        url: 'useradmin/UserCRUD/',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['User', 'AccessGroups']),
    }),

    // 7. Deactivate / Delete Internal User: DELETE useradmin/UserCRUD/?id=...
    deleteInternalUser: builder.mutation<any, number>({
      query: (id) => ({
        url: 'useradmin/UserCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['User', 'AccessGroups']),
    }),
  }),
});

export const {
  useGetInternalUsersListQuery,
  useSearchInternalUsersQuery,
  useFilterInternalUsersQuery,
  useGetInternalUsersDashboardKpiQuery,
  useInviteInternalUserMutation,
  useCreateInternalUserMutation,
  useUpdateInternalUserMutation,
  useDeleteInternalUserMutation,
} = internalUsersApi;

