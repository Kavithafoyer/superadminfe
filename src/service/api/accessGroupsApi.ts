import { baseApi } from '../baseApi';
import type { PaginatedResponse } from './ticketAssignmentApi';

export interface AccessGroupUserSummary {
  id: number;
  Name: string;
  Email?: string | null;
  Role_Name?: string | null;
  is_active: boolean;
}

export interface AccessGroupRoleSummary {
  id: number;
  name: string;
  Permission_Ids?: number[];
}

export interface AccessGroupProductSummary {
  id: number;
  Product_Name: string;
  Product_Code?: string | null;
  Status?: string | null;
  is_active: boolean;
}

export interface AccessGroupPermissionSummary {
  id: number;
  codename: string;
  name: string;
  app_label?: string | null;
  model?: string | null;
}

export type AccessGroupAccessType = 'Existing' | 'Role_Based' | 'Custom';

export interface AccessGroupDetailRecord {
  id: number;
  Organization_Id: number | Record<string, any>;
  Group_Name: string;
  Description?: string | null;
  Access_Type?: AccessGroupAccessType;
  Users: number[];
  Roles: number[];
  SuperAdmin_Roles?: number[];
  Products: number[];
  Permissions: number[];
  Effective_Group_Permission_Ids?: number[];
  SuperAdmin_Roles_Details?: Array<{ id: number; name: string; code: string; permission_codes: string[] }>;
  Status?: string | null;
  is_active: boolean;
  Is_Deleted?: boolean;
  Created_By?: number | null;
  Created_Date?: string | null;
  Updated_By?: number | null;
  Updated_Date?: string | null;
  User_Count?: number;
  Role_Count?: number;
  Product_Count?: number;
  Permission_Count?: number;
  Users_Details?: AccessGroupUserSummary[];
  Roles_Details?: AccessGroupRoleSummary[];
  Products_Details?: AccessGroupProductSummary[];
  Permissions_Details?: AccessGroupPermissionSummary[];
  Inherited_Permission_Ids?: number[];
}

export interface AccessGroupDashboardMetrics {
  Total_Groups: number;
  Active_Groups: number;
  Users_In_Groups: number;
  Avg_Users_Per_Group: number;
  Groups_With_Custom_Access: number;
}

export interface CreateAccessGroupPayload {
  Organization_Id: number;
  Group_Name: string;
  Description?: string | null;
  Access_Type?: AccessGroupAccessType;
  Users: number[];
  Roles: number[];
  SuperAdmin_Roles?: number[];
  Products: number[];
  Permissions: number[];
  is_active: boolean;
}

export interface AccessGroupEffectivePreviewPayload {
  User_Id: number;
  Organization_Id?: number;
  Product_Id?: number;
  Group_Id?: number;
  Access_Type: AccessGroupAccessType;
  Roles?: number[];
  Permissions?: number[];
}

export interface AccessGroupEffectivePreviewResponse {
  User_Id: number;
  Individual_Roles: string[];
  Individual_Permission_Ids: number[];
  Other_Groups_Permission_Ids: number[];
  Proposed_Group_Permission_Ids: number[];
  Effective_Permission_Ids: number[];
}

export interface UpdateAccessGroupPayload extends Partial<CreateAccessGroupPayload> {
  id: number;
}

export interface RoleOptionRecord {
  id: number;
  name: string;
  Role_Id?: string;
  Role_Name?: string;
  Is_Deleted?: boolean;
  permissions?: number[];
}

export interface PermissionOptionRecord {
  id: number;
  name: string;
  codename: string;
  content_type?: number | Record<string, any>;
}

export interface ProductModuleRecord {
  id: number;
  Module_name?: string;
  Module_Name?: string;
  Module_Code?: string;
  product_name?: string;
  features?: ProductFeatureRecord[];
  Product_Id?: number | Record<string, any> | null;
  Product_Edition_id?: number | Record<string, any> | null;
  Is_active?: boolean;
  Is_Deleted?: boolean;
}

export interface ProductFeatureRecord {
  id: number;
  Feature_Name?: string;
  Feature_Code?: string;
  Product_Id?: number | Record<string, any> | null;
  Module_Id?: number | Record<string, any> | null;
  Is_Active?: boolean;
  Is_Deleted?: boolean;
}

function normalizePaginatedGroups(res: any): PaginatedResponse<AccessGroupDetailRecord> {
  const payload =
    res?.data && !Array.isArray(res?.data) && res?.data?.results ? res.data : res;
  if (Array.isArray(payload)) {
    return {
      count: payload.length,
      page: 1,
      next: null,
      previous: null,
      results: payload,
    };
  }
  const results: AccessGroupDetailRecord[] = Array.isArray(payload?.results)
    ? payload.results
    : Array.isArray(payload?.data)
      ? payload.data
      : [];
  const count =
    typeof payload?.count === 'number'
      ? payload.count
      : typeof res?.count === 'number'
        ? res.count
        : results.length;
  return {
    count,
    page: typeof payload?.page === 'number' ? Number(payload.page) : undefined,
    page_size:
      typeof payload?.page_size === 'number' ? Number(payload.page_size) : undefined,
    next: payload?.next ?? null,
    previous: payload?.previous ?? null,
    results,
  };
}

function normalizeArray<T>(res: any): T[] {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.results)) return res.results;
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

export const accessGroupsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAccessGroupDashboard: builder.query<
      AccessGroupDashboardMetrics,
      { Organization_Id?: number } | void
    >({
      query: (params) => ({
        url: 'superadmin/AccessGroupDashboard/',
        method: 'GET',
        ...(params?.Organization_Id ? { params: { Organization_Id: params.Organization_Id } } : {}),
      }),
      providesTags: ['AccessGroups'],
    }),

    getAccessGroupListWithPagination: builder.query<
      PaginatedResponse<AccessGroupDetailRecord>,
      { page?: number; page_size?: number; Organization_Id?: number } | void
    >({
      query: (params) => ({
        url: 'superadmin/AccessGroupListwithPagination/',
        method: 'GET',
        params: params || undefined,
      }),
      transformResponse: (res: any) => normalizePaginatedGroups(res),
      providesTags: ['AccessGroups'],
    }),

    searchAccessGroups: builder.query<
      PaginatedResponse<AccessGroupDetailRecord>,
      { search: string; page?: number; page_size?: number; Organization_Id?: number }
    >({
      query: (params) => ({
        url: 'superadmin/AccessGroupSearch/',
        method: 'GET',
        params,
      }),
      transformResponse: (res: any) => normalizePaginatedGroups(res),
      providesTags: ['AccessGroups'],
    }),

    getAccessGroupById: builder.query<AccessGroupDetailRecord, number>({
      query: (id) => ({
        url: 'superadmin/AccessGroupCRUD/',
        method: 'GET',
        params: { id },
      }),
      providesTags: (_res, _err, id) => [{ type: 'AccessGroups', id }, 'AccessGroups'],
    }),

    createAccessGroup: builder.mutation<AccessGroupDetailRecord, CreateAccessGroupPayload>({
      query: (body) => ({
        url: 'superadmin/AccessGroupCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['AccessGroups']),
    }),

    updateAccessGroup: builder.mutation<AccessGroupDetailRecord, UpdateAccessGroupPayload>({
      query: (body) => ({
        url: 'superadmin/AccessGroupCRUD/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, err, arg) =>
        err ? [] : [{ type: 'AccessGroups', id: arg.id }, 'AccessGroups'],
    }),

    patchAccessGroup: builder.mutation<AccessGroupDetailRecord, UpdateAccessGroupPayload>({
      query: (body) => ({
        url: 'superadmin/AccessGroupCRUD/',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, err, arg) =>
        err ? [] : [{ type: 'AccessGroups', id: arg.id }, 'AccessGroups'],
    }),

    deleteAccessGroup: builder.mutation<any, number>({
      query: (id) => ({
        url: 'superadmin/AccessGroupCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: (_res, err, id) =>
        err ? [] : [{ type: 'AccessGroups', id }, 'AccessGroups'],
    }),

    getAccessRolesList: builder.query<RoleOptionRecord[], void>({
      query: () => ({
        url: 'useradmin/Rolelistwithpagination/',
        method: 'GET',
      }),
      transformResponse: (res: any) => normalizeArray<RoleOptionRecord>(res),
    }),

    getAccessPermissionsList: builder.query<PermissionOptionRecord[], void>({
      query: () => ({
        url: 'useradmin/PermissionList/',
        method: 'GET',
      }),
      transformResponse: (res: any) => normalizeArray<PermissionOptionRecord>(res),
    }),

    getAccessProductModules: builder.query<ProductModuleRecord[], number[]>({
      async queryFn(productIds, _queryApi, _extraOptions, fetchWithBQ) {
        if (!productIds || productIds.length === 0) {
          return { data: [] };
        }
        const responses = await Promise.all(
          productIds.map((pid) =>
            fetchWithBQ({
              url: `superadmin/ModuleMasterlistwithoutpaginaton/?Product_Id=${pid}`,
              method: 'GET',
            })
          )
        );
        const merged = new Map<number, ProductModuleRecord>();
        for (const res of responses) {
          if (res.error) {
            return { error: res.error };
          }
          const items = normalizeArray<ProductModuleRecord>(res.data);
          for (const item of items) {
            if (item && typeof item.id === 'number' && !item.Is_Deleted) {
              merged.set(item.id, item);
            }
          }
        }
        return { data: Array.from(merged.values()) };
      },
    }),

    getAccessProductFeatures: builder.query<ProductFeatureRecord[], void>({
      query: () => ({
        url: 'superadmin/ProductFeaturelistwithoutpaginaton/',
        method: 'GET',
      }),
      transformResponse: (res: any) => normalizeArray<ProductFeatureRecord>(res),
    }),

    previewAccessGroupEffectivePermissions: builder.mutation<
      AccessGroupEffectivePreviewResponse,
      AccessGroupEffectivePreviewPayload
    >({
      query: (body) => ({
        url: 'superadmin/AccessGroupEffectivePreview/',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const {
  useGetAccessGroupDashboardQuery,
  useGetAccessGroupListWithPaginationQuery,
  useSearchAccessGroupsQuery,
  useGetAccessGroupByIdQuery,
  useCreateAccessGroupMutation,
  useUpdateAccessGroupMutation,
  usePatchAccessGroupMutation,
  useDeleteAccessGroupMutation,
  useGetAccessRolesListQuery,
  useGetAccessPermissionsListQuery,
  useGetAccessProductModulesQuery,
  useGetAccessProductFeaturesQuery,
  usePreviewAccessGroupEffectivePermissionsMutation,
} = accessGroupsApi;
