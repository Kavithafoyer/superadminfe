import { baseApi } from '../baseApi';

export interface PartnerAdminDashboardResponse {
  Total_Partners: number;
  Active_Partners: number;
  Partner_Admins: number;
  Products_Assigned: number;
  Active_Logins: number;
  Pending_Approvals: number;
}

export interface PartnerAssignedProductSummary {
  id: number;
  Product_Name: string;
  Product_Code?: string | null;
  Status?: string | null;
}

export interface PartnerTenantMappingItem {
  Product_Id: number;
  Tenant_Id: number;
  Tenant_Name?: string;
  Tenant_Code?: string;
  Product_Name?: string;
  Status?: string;
  Assigned_Date?: string;
}

export interface PartnerOrganizationRecord {
  Partner_Id: number;
  Partner_Code: string;
  Partner_Name: string;
  Legal_Name?: string | null;
  Trade_Name?: string | null;
  Partner_Type?: string | null;
  Primary_Contact_Name?: string | null;
  Primary_Email?: string | null;
  Primary_Phone?: string | null;
  Website?: string | null;
  Address?: string | null;
  Country?: string | null;
  State?: string | null;
  City?: string | null;
  Pincode?: string | null;
  Agreement_Start_Date?: string | null;
  Agreement_End_Date?: string | null;
  Remarks?: string | null;
  Status: string;
  is_active: boolean;
  Created_Date?: string | null;
  Products: number[];
  Products_Details?: PartnerAssignedProductSummary[];
  Assigned_Tenants: PartnerTenantMappingItem[];
  Admin_Count: number;
}

export interface PaginatedPartnerListResponse {
  count: number;
  next?: string | null;
  previous?: string | null;
  results: PartnerOrganizationRecord[];
}

export interface CreateOrUpdatePartnerPayload {
  id?: number;
  Partner_Code?: string;
  Legal_Name: string;
  Trade_Name?: string;
  Partner_Type: string;
  Primary_Email: string;
  Primary_Phone: string;
  Website?: string;
  Primary_Contact_Name: string;
  Address?: string;
  Country?: string;
  State?: string;
  City?: string;
  Pincode?: string;
  Agreement_Start_Date?: string | null;
  Agreement_End_Date?: string | null;
  Remarks?: string;
  Status?: string;
  Products?: number[];
  Assigned_Tenants?: PartnerTenantMappingItem[];
}

export interface PartnerAdminAccessRecord {
  id: number;
  Organization_Id: number;
  Partner_Id: number;
  User_Id: number;
  Role_Id: number;
  Products: number[];
  Product_Access_Scope?: string | null;
  Customer_Access_Scope?: string | null;
  Assigned_Tenants: number[];
  Permissions: number[];
  Portal_Privileges: string[];
  Effective_From?: string | null;
  Effective_To?: string | null;
  Remarks?: string | null;
  Status?: string | null;
  is_active: boolean;
  Is_Deleted?: boolean;
  Created_Date?: string | null;
  Updated_Date?: string | null;
  User_Details?: {
    id: number;
    Name: string;
    Email: string;
    Phone?: string | null;
    Designation?: string | null;
    is_active?: boolean;
    last_login?: string | null;
  } | null;
  Role_Details?: {
    id: number;
    Role_Name: string;
    Permission_Ids?: number[];
  } | null;
  Partner_Details?: {
    id: number;
    Partner_Code?: string | null;
    Partner_Name: string;
    Partner_Type?: string | null;
    Status?: string | null;
  } | null;
  Products_Details?: PartnerAssignedProductSummary[];
  Assigned_Tenants_Details?: Array<{
    id: number;
    tenant_name: string;
    tenant_code?: string | null;
    product_id?: number | null;
  }>;
  Effective_Permissions?: number[];
  Is_Currently_Effective?: boolean;
  Created_By_Name?: string | null;
  Updated_By_Name?: string | null;
}

export interface PaginatedPartnerAdminAccessResponse {
  count: number;
  next?: string | null;
  previous?: string | null;
  results: PartnerAdminAccessRecord[];
}

export interface CreatePartnerAdminAccessPayload {
  Organization_Id?: number;
  Partner_Id: number;
  User_Id?: number;
  // Optional inline user creation fields if User_Id is not selected from existing users
  User_Name?: string;
  Email?: string;
  Mobile_Number?: string;
  Designation?: string;
  Role_Id?: number;
  SuperAdmin_Role_Id?: number;
  Role_Name?: string;
  Product_Access_Scope: 'All Assigned Products' | 'Selected Products';
  Products?: number[];
  Customer_Access_Scope: 'All Assigned Customers' | 'Selected Customers';
  Assigned_Tenants?: number[];
  Permissions?: number[];
  Portal_Privileges?: string[];
  Effective_From?: string | null;
  Effective_To?: string | null;
  Status?: 'Active' | 'Inactive' | 'Revoked';
  is_active: boolean;
  Remarks?: string;
}

export interface UpdatePartnerAdminAccessPayload
  extends Partial<CreatePartnerAdminAccessPayload> {
  id: number;
}

function normalizeList<T>(res: any): T[] {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.results)) return res.results;
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

export const partnerAdminAccessApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getPartnerAdminDashboard: builder.query<PartnerAdminDashboardResponse, void>({
      query: () => ({
        url: 'superadmin/PartnerAdminDashboard/',
        method: 'GET',
      }),
      providesTags: ['PartnerAdminAccess'],
    }),

    getPartnerWithAdminCount: builder.query<
      PaginatedPartnerListResponse,
      { search?: string; page?: number; page_size?: number } | void
    >({
      query: (params) => ({
        url: 'superadmin/PartnerWithAdminCount/',
        method: 'GET',
        params: params || undefined,
      }),
      transformResponse: (res: any): PaginatedPartnerListResponse => {
        if (res && Array.isArray(res.results)) {
          return {
            count: Number(res.count ?? res.results.length),
            next: res.next ?? null,
            previous: res.previous ?? null,
            results: res.results,
          };
        }
        const list = normalizeList<PartnerOrganizationRecord>(res);
        return { count: list.length, next: null, previous: null, results: list };
      },
      providesTags: ['PartnerAdminAccess'],
    }),

    createPartnerOrganization: builder.mutation<
      PartnerOrganizationRecord,
      CreateOrUpdatePartnerPayload
    >({
      query: (body) => ({
        url: 'superadmin/PartnerOrganizationCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['PartnerAdminAccess']),
    }),

    updatePartnerOrganization: builder.mutation<
      PartnerOrganizationRecord,
      CreateOrUpdatePartnerPayload & { id: number }
    >({
      query: (body) => ({
        url: 'superadmin/PartnerOrganizationCRUD/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['PartnerAdminAccess']),
    }),

    patchPartnerOrganization: builder.mutation<
      PartnerOrganizationRecord,
      Partial<CreateOrUpdatePartnerPayload> & { id: number }
    >({
      query: (body) => ({
        url: 'superadmin/PartnerOrganizationCRUD/',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['PartnerAdminAccess']),
    }),

    getPartnerAdminAccessPaginatedList: builder.query<
      PaginatedPartnerAdminAccessResponse,
      {
        Partner_Id?: number;
        search?: string;
        status?: string;
        role_id?: number;
        product_id?: number;
        page?: number;
        page_size?: number;
      }
    >({
      query: (params) => ({
        url: 'superadmin/PartnerAdminAccessListwithPagination/',
        method: 'GET',
        params,
      }),
      transformResponse: (res: any): PaginatedPartnerAdminAccessResponse => {
        if (res && Array.isArray(res.results)) {
          return {
            count: Number(res.count ?? res.results.length),
            next: res.next ?? null,
            previous: res.previous ?? null,
            results: res.results,
          };
        }
        const list = normalizeList<PartnerAdminAccessRecord>(res);
        return { count: list.length, next: null, previous: null, results: list };
      },
      providesTags: ['PartnerAdminAccess'],
    }),

    getPartnerAdminAccessListWithoutPagination: builder.query<
      PartnerAdminAccessRecord[],
      { Partner_Id?: number } | void
    >({
      query: (params) => ({
        url: 'superadmin/PartnerAdminAccesslistwithoutpaginaton/',
        method: 'GET',
        params: params || undefined,
      }),
      transformResponse: (res: any) => normalizeList<PartnerAdminAccessRecord>(res),
      providesTags: ['PartnerAdminAccess'],
    }),

    createPartnerAdminAccess: builder.mutation<
      PartnerAdminAccessRecord,
      CreatePartnerAdminAccessPayload
    >({
      query: (body) => ({
        url: 'superadmin/PartnerAdminAccessCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['PartnerAdminAccess']),
    }),

    updatePartnerAdminAccess: builder.mutation<
      PartnerAdminAccessRecord,
      UpdatePartnerAdminAccessPayload
    >({
      query: (body) => ({
        url: 'superadmin/PartnerAdminAccessCRUD/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['PartnerAdminAccess']),
    }),

    patchPartnerAdminAccess: builder.mutation<
      PartnerAdminAccessRecord,
      UpdatePartnerAdminAccessPayload
    >({
      query: (body) => ({
        url: 'superadmin/PartnerAdminAccessCRUD/',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['PartnerAdminAccess']),
    }),

    revokePartnerAdminAccess: builder.mutation<any, number>({
      query: (id) => ({
        url: 'superadmin/PartnerAdminAccessCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: (_res, err) => (err ? [] : ['PartnerAdminAccess']),
    }),

    getPartnerEffectiveAccess: builder.query<any, { Partner_Id?: number } | void>({
      query: (params) => ({
        url: 'superadmin/PartnerEffectiveAccess/',
        method: 'GET',
        params: params || undefined,
      }),
      providesTags: ['PartnerAdminAccess'],
    }),
  }),
});

export const {
  useGetPartnerAdminDashboardQuery,
  useGetPartnerWithAdminCountQuery,
  useCreatePartnerOrganizationMutation,
  useUpdatePartnerOrganizationMutation,
  usePatchPartnerOrganizationMutation,
  useGetPartnerAdminAccessPaginatedListQuery,
  useGetPartnerAdminAccessListWithoutPaginationQuery,
  useCreatePartnerAdminAccessMutation,
  useUpdatePartnerAdminAccessMutation,
  usePatchPartnerAdminAccessMutation,
  useRevokePartnerAdminAccessMutation,
  useGetPartnerEffectiveAccessQuery,
} = partnerAdminAccessApi;
