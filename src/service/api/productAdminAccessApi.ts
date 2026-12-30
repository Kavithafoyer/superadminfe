import { baseApi } from '../baseApi';

export interface ProductMasterDropdownItem {
  id: number;
  label: string;
  organization_id?: number | null;
  can_create?: boolean;
}

export interface ProductAdminDashboardResponse {
  Total_Products: number;
  Product_Admins: number;
  Users_With_Product_Access: number;
  Admin_Roles: number;
  Active_Assignments: number;
}

export interface ProductWithAdminCountItem {
  Product_Id: number;
  Product_Name: string;
  Product_Code?: string | null;
  Admin_Count: number;
}

export interface NestedUserDetails {
  id: number;
  Name?: string;
  Email?: string;
  username?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  is_active?: boolean;
  Designation?: string | null;
}

export interface NestedRoleDetails {
  id: number;
  Role_Name: string;
  Role_Id?: string | null;
  Description?: string | null;
  Permission_Ids?: number[];
  permissions?: number[];
}

export interface NestedProductDetails {
  id: number;
  Product_Name: string;
  Product_Code?: string | null;
  Status?: string | null;
}

export interface NestedTenantDetails {
  id: number;
  tenant_name: string;
  tenant_code?: string | null;
  status?: string | null;
}

export interface NestedModuleDetails {
  id: number;
  Module_Name: string;
  Module_Code?: string | null;
  Product_Id?: number | null;
}

export interface ProductAdminAccessRecord {
  id: number;
  Organization_Id: number;
  User_Id: number;
  Product_Id: number;
  Role_Id: number;
  Access_Scope?: string | null;
  Status?: string | null;
  Assigned_Tenants?: number[];
  Modules?: number[];
  Permissions?: number[];
  Effective_From?: string | null;
  Effective_To?: string | null;
  Remarks?: string | null;
  is_active: boolean;
  Is_Deleted?: boolean;
  Created_Date?: string | null;
  Updated_Date?: string | null;
  Created_By?: number | null;
  Updated_By?: number | null;
  User_Details?: NestedUserDetails | null;
  Role_Details?: NestedRoleDetails | null;
  Product_Details?: NestedProductDetails | null;
  Assigned_Tenants_Details?: NestedTenantDetails[];
  Modules_Details?: NestedModuleDetails[];
  Effective_Permissions?: number[];
  Is_Currently_Effective?: boolean;
  Tenant_Count?: number | string | null;
  Created_By_Name?: string | null;
  Updated_By_Name?: string | null;
}

export interface PaginatedProductAdminAccessResponse {
  count: number;
  next?: string | null;
  previous?: string | null;
  results: ProductAdminAccessRecord[];
}

export interface ProductAdminAccessListParams {
  Product_Id?: number;
  Organization_Id?: number;
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface CreateProductAdminAccessPayload {
  Organization_Id: number;
  User_Id: number;
  Product_Id: number;
  Role_Id?: number;
  SuperAdmin_Role_Id?: number;
  Role_Name?: string;
  Access_Scope: 'All Tenants' | 'Selected Tenants';
  Status?: 'Active' | 'Inactive' | 'Revoked';
  Assigned_Tenants?: number[];
  Modules?: number[];
  Permissions?: number[];
  Effective_From?: string | null;
  Effective_To?: string | null;
  Remarks?: string;
  is_active: boolean;
  Created_By?: number;
}

export interface UpdateProductAdminAccessPayload extends Partial<CreateProductAdminAccessPayload> {
  id: number;
  Updated_By?: number;
}

export interface UserEffectiveAccessProductItem {
  Assignment_Id: number;
  Product_Id: number;
  Product_Name: string;
  Product_Code?: string | null;
  Admin_Role?: { Role_Id: number; Role_Name: string } | null;
  Access_Scope: string;
  Tenants: Array<{ Tenant_Id: number; Tenant_Name: string; Tenant_Code?: string | null }>;
  Modules: Array<{ id: number; Module_Name: string; Module_Code?: string | null }>;
  Effective_Permission_Ids: number[];
  Effective_From?: string | null;
  Effective_To?: string | null;
  Is_Active: boolean;
}

export interface UserEffectiveAccessResponse {
  User_Id: number;
  User_Name: string;
  Email: string;
  User_Type?: string | null;
  Role_Name?: string | null;
  Role_Code?: string | null;
  Role_Permission_Codes?: string[];
  Allowed_Menu_Codes?: string[];
  Allowed_Menu_Names?: string[];
  Allowed_Routes?: string[];
  Is_Super_Admin: boolean;
  Is_Product_Admin: boolean;
  Individual_Roles: string[];
  Individual_Permission_Ids: number[];
  Group_Permission_Ids: number[];
  Effective_Permission_Ids: number[];
  Accessible_Product_Ids: number[];
  Product_Access: UserEffectiveAccessProductItem[];
}

function normalizeList<T>(res: any): T[] {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.results)) return res.results;
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

export const productAdminAccessApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getProductMasterListWithoutPagination: builder.query<ProductMasterDropdownItem[], void>({
      query: () => ({
        url: 'superadmin/ProductMasterListWithoutPagination/',
        method: 'GET',
      }),
      transformResponse: (res: any) => normalizeList<ProductMasterDropdownItem>(res),
      providesTags: ['ProductMasters'],
    }),

    getProductAdminDashboard: builder.query<ProductAdminDashboardResponse, { Organization_Id?: number } | void>({
      query: (params) => ({
        url: 'superadmin/ProductAdminDashboard/',
        method: 'GET',
        params: params || undefined,
      }),
      providesTags: ['ProductAdminAccess'],
    }),

    getProductWithAdminCount: builder.query<
      ProductWithAdminCountItem[],
      { Organization_Id?: number; search?: string } | void
    >({
      query: (params) => ({
        url: 'superadmin/ProductWithAdminCount/',
        method: 'GET',
        params: params || undefined,
      }),
      transformResponse: (res: any) => normalizeList<ProductWithAdminCountItem>(res),
      providesTags: ['ProductAdminAccess', 'ProductMasters'],
    }),

    getProductAdminAccessPaginatedList: builder.query<
      PaginatedProductAdminAccessResponse,
      ProductAdminAccessListParams
    >({
      query: (params) => ({
        url: 'superadmin/ProductAdminAccessListwithPagination/',
        method: 'GET',
        params,
      }),
      transformResponse: (res: any): PaginatedProductAdminAccessResponse => {
        if (res && Array.isArray(res.results)) {
          return {
            count: Number(res.count ?? res.results.length),
            next: res.next ?? null,
            previous: res.previous ?? null,
            results: res.results,
          };
        }
        const list = normalizeList<ProductAdminAccessRecord>(res);
        return { count: list.length, next: null, previous: null, results: list };
      },
      providesTags: ['ProductAdminAccess'],
    }),

    getProductAdminAccessList: builder.query<ProductAdminAccessRecord[], void>({
      query: () => ({
        url: 'superadmin/ProductAdminAccesslistwithoutpaginaton/',
        method: 'GET',
      }),
      transformResponse: (res: any) => normalizeList<ProductAdminAccessRecord>(res),
      providesTags: ['ProductAdminAccess'],
    }),

    createProductAdminAccess: builder.mutation<
      ProductAdminAccessRecord,
      CreateProductAdminAccessPayload
    >({
      query: (body) => ({
        url: 'superadmin/ProductAdminAccessCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['ProductAdminAccess']),
    }),

    updateProductAdminAccess: builder.mutation<
      ProductAdminAccessRecord,
      UpdateProductAdminAccessPayload
    >({
      query: (body) => ({
        url: 'superadmin/ProductAdminAccessCRUD/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['ProductAdminAccess']),
    }),

    patchProductAdminAccess: builder.mutation<
      ProductAdminAccessRecord,
      UpdateProductAdminAccessPayload
    >({
      query: (body) => ({
        url: 'superadmin/ProductAdminAccessCRUD/',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['ProductAdminAccess']),
    }),

    revokeProductAdminAccess: builder.mutation<any, number>({
      query: (id) => ({
        url: 'superadmin/ProductAdminAccessCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['ProductAdminAccess']),
    }),

    deleteProductAdminAccess: builder.mutation<any, number>({
      query: (id) => ({
        url: 'superadmin/ProductAdminAccessCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['ProductAdminAccess']),
    }),

    getUserEffectiveAccess: builder.query<UserEffectiveAccessResponse, void>({
      query: () => ({
        url: 'superadmin/UserEffectiveAccess/',
        method: 'GET',
      }),
      providesTags: ['ProductAdminAccess', 'AccessGroups', 'Roles'],
    }),
  }),
});

export const {
  useGetProductMasterListWithoutPaginationQuery,
  useGetProductAdminDashboardQuery,
  useGetProductWithAdminCountQuery,
  useGetProductAdminAccessPaginatedListQuery,
  useGetProductAdminAccessListQuery,
  useCreateProductAdminAccessMutation,
  useUpdateProductAdminAccessMutation,
  usePatchProductAdminAccessMutation,
  useRevokeProductAdminAccessMutation,
  useDeleteProductAdminAccessMutation,
  useGetUserEffectiveAccessQuery,
} = productAdminAccessApi;
