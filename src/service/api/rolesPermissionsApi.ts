import { baseApi } from '../baseApi';

export interface BackendRoleRecord {
  id: number;
  name: string;
  Role_Id: string;
  Role_Name: string;
  Description?: string | null;
  Role_Description?: string | null;
  Is_Deleted?: boolean;
  Created_Date?: string | null;
  Updated_Date?: string | null;
  Created_By?: number | null;
  Updated_By?: number | null;
  Company_Id?: number | null;
  permissions: number[];
  RolePermissions?: any[];
  FormPermissions?: any[];
  FormNames?: any[];
  Modelname?: any[];
}

export interface RolesPermissionsDashboardKpiResponse {
  status?: boolean;
  total_roles: number;
  active_roles: number;
  users_assigned: number;
  total_permissions: number;
  modules_covered: number;
  role_user_counts?: Record<string, number>;
}

export interface CreateRolePayload {
  name: string;
  Role_Name: string;
  Description?: string;
  permissions: number[];
  Company_Id: number;
  Created_By: number;
  Updated_By: number;
  Created_Date: string;
  Updated_Date: string;
}

export interface UpdateRolePayload {
  id: number;
  Role_Id: string;
  name: string;
  Role_Name: string;
  Role_Description?: string;
  Description?: string;
  permissions: number[];
  FormNames: any[];
  Modelname: any[];
  RolePermissions: any[];
  FormPermissions: any[];
  Company_Id: number;
  Created_By: number;
  Updated_By: number;
  Updated_Date: string;
}

function normalizeRolesArray(res: any): BackendRoleRecord[] {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.results)) return res.results;
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

export const rolesPermissionsApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getRolesList: builder.query<BackendRoleRecord[], void>({
      query: () => ({
        url: 'useradmin/Rolelist/',
        method: 'GET',
      }),
      transformResponse: normalizeRolesArray,
      providesTags: ['Roles'],
    }),

    createRole: builder.mutation<BackendRoleRecord, CreateRolePayload>({
      query: (body) => ({
        url: 'useradmin/RoleCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['Roles', 'AccessGroups']),
    }),

    updateRole: builder.mutation<BackendRoleRecord, UpdateRolePayload>({
      query: (body) => ({
        url: 'useradmin/RoleCRUD/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['Roles', 'AccessGroups']),
    }),

    deleteRole: builder.mutation<any, string>({
      query: (Role_Id) => ({
        url: 'useradmin/RoleCRUD/',
        method: 'DELETE',
        params: { Role_Id },
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['Roles', 'AccessGroups']),
    }),

    getRolesPermissionsDashboardKpi: builder.query<
      RolesPermissionsDashboardKpiResponse,
      { Organization_Id?: number | string } | void
    >({
      query: (params) => ({
        url: 'useradmin/RolesPermissionsDashboardKPI/',
        method: 'GET',
        ...(params?.Organization_Id ? { params: { Organization_Id: params.Organization_Id } } : {}),
      }),
      providesTags: ['Roles', 'User'],
    }),
  }),
});

export const {
  useGetRolesListQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
  useGetRolesPermissionsDashboardKpiQuery,
} = rolesPermissionsApi;
