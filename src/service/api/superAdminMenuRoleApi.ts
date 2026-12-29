import { baseApi } from '../baseApi';

export type MenuNodeType = 'module' | 'submodule' | 'form';

export interface SuperAdminMenuRecord {
  id: number;
  name: string;
  code: string;
  parent: number | null;
  parent_name?: string | null;
  menu_type: MenuNodeType;
  icon?: string | null;
  route?: string | null;
  display_order: number;
  description?: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface SuperAdminMenuTreeNode extends SuperAdminMenuRecord {
  children: SuperAdminMenuTreeNode[];
}

export interface SuperAdminRoleRecord {
  id: number;
  name: string;
  code: string;
  description?: string | null;
  is_active: boolean;
  permission_codes: string[];
  created_at?: string;
  updated_at?: string;
}

export interface CreateMenuNodePayload {
  name: string;
  code?: string;
  parent?: number | null;
  menu_type: MenuNodeType;
  icon?: string;
  route?: string;
  display_order?: number;
  description?: string;
  is_active?: boolean;
}

export interface UpdateMenuNodePayload extends Partial<CreateMenuNodePayload> {
  id: number;
}

export interface CreateSuperAdminRolePayload {
  name: string;
  code?: string;
  description?: string;
  is_active?: boolean;
  permission_codes?: string[];
}

export interface UpdateSuperAdminRolePayload extends Partial<CreateSuperAdminRolePayload> {
  id: number;
}

export const superAdminMenuRoleApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getSuperAdminMenus: builder.query<SuperAdminMenuRecord[], { menu_type?: MenuNodeType; is_active?: boolean } | void>({
      query: (params) => ({
        url: 'superadmin/SuperAdminMenuCRUD/',
        method: 'GET',
        params: params || undefined,
      }),
      providesTags: ['SuperAdminMenu'],
    }),

    getSuperAdminMenuTree: builder.query<SuperAdminMenuTreeNode[], { is_active?: boolean } | void>({
      query: (params) => ({
        url: 'superadmin/SuperAdminMenuTree/',
        method: 'GET',
        params: params || undefined,
      }),
      providesTags: ['SuperAdminMenu'],
    }),

    seedSuperAdminMenus: builder.mutation<{ seeded: boolean; tree: SuperAdminMenuTreeNode[] }, void>({
      query: () => ({
        url: 'superadmin/SuperAdminMenuSeed/',
        method: 'POST',
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['SuperAdminMenu']),
    }),

    createSuperAdminMenu: builder.mutation<SuperAdminMenuRecord, CreateMenuNodePayload>({
      query: (body) => ({
        url: 'superadmin/SuperAdminMenuCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['SuperAdminMenu']),
    }),

    updateSuperAdminMenu: builder.mutation<SuperAdminMenuRecord, UpdateMenuNodePayload>({
      query: (body) => ({
        url: 'superadmin/SuperAdminMenuCRUD/',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['SuperAdminMenu']),
    }),

    deleteSuperAdminMenu: builder.mutation<any, number>({
      query: (id) => ({
        url: 'superadmin/SuperAdminMenuCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['SuperAdminMenu']),
    }),

    getSuperAdminRoles: builder.query<SuperAdminRoleRecord[], { search?: string } | void>({
      query: (params) => ({
        url: 'superadmin/SuperAdminRoleCRUD/',
        method: 'GET',
        params: params || undefined,
      }),
      providesTags: ['Roles'],
    }),

    createSuperAdminRole: builder.mutation<SuperAdminRoleRecord, CreateSuperAdminRolePayload>({
      query: (body) => ({
        url: 'superadmin/SuperAdminRoleCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['Roles']),
    }),

    updateSuperAdminRole: builder.mutation<SuperAdminRoleRecord, UpdateSuperAdminRolePayload>({
      query: (body) => ({
        url: 'superadmin/SuperAdminRoleCRUD/',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['Roles']),
    }),

    deleteSuperAdminRole: builder.mutation<any, number>({
      query: (id) => ({
        url: 'superadmin/SuperAdminRoleCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['Roles']),
    }),

    saveSuperAdminRolePermissions: builder.mutation<
      any,
      { role_id: number; permission_codes: string[] }
    >({
      query: (body) => ({
        url: 'superadmin/SuperAdminRolePermissionCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['Roles']),
    }),
  }),
});

export const {
  useGetSuperAdminMenusQuery,
  useGetSuperAdminMenuTreeQuery,
  useSeedSuperAdminMenusMutation,
  useCreateSuperAdminMenuMutation,
  useUpdateSuperAdminMenuMutation,
  useDeleteSuperAdminMenuMutation,
  useGetSuperAdminRolesQuery,
  useCreateSuperAdminRoleMutation,
  useUpdateSuperAdminRoleMutation,
  useDeleteSuperAdminRoleMutation,
  useSaveSuperAdminRolePermissionsMutation,
} = superAdminMenuRoleApi;
