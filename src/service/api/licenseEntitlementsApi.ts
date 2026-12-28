import { baseApi, getTenantName, normalizeApiUrl } from '../baseApi';

// ============================================================================
// PART 1: LICENSE MASTER TYPES & INTERFACES (EXACT BACKEND CONTRACT)
// ============================================================================

export type LicenseStatus = 'Active' | 'Expiring' | 'Suspended' | 'Revoked' | 'Expired' | 'Inactive';
export type LicenseType = 'Subscription' | 'Perpetual' | 'Trial' | 'Usage-based';

export interface NestedEntitlementPayload {
  Entitlement_Name: string;
  Entitlement_Type: 'Feature' | 'Addon' | 'Module' | 'Storage' | 'API' | string;
  Module_Id?: number | string | null;
  Feature_Id?: number | string | null;
  Addon_Id?: number | string | null;
  Qty_Limit?: 'Included' | 'Unlimited' | 'Limited' | string;
  Limit_Value?: number;
  Used_Value?: number;
  Unit?: string;
  Status?: 'Enabled' | 'Disabled' | 'Suspended';
  Scope?: string;
  Description?: string;
  Is_Active?: boolean;
}

export interface LicenseMasterRecord {
  id?: number | string;
  License_Id?: string;
  License_Key: string;
  Customer_Id?: number | string;
  customer_name?: string;
  Customer_Name?: string;
  organization_name?: string;
  Product_Id?: number | string;
  product_name?: string;
  Product_Name?: string;
  Plan_Id?: number | string;
  plan_name?: string;
  Plan_Name?: string;
  ProductEdition_id?: number | string;
  Edition_Id?: number | string;
  edition_name?: string;
  Edition_Name?: string;
  Subscription_Id?: number | string;
  License_Type?: LicenseType;
  Entitled_Users: number;
  Assigned_Users?: number;
  Valid_From: string;
  Valid_To: string;
  Activated_On?: string;
  Status: LicenseStatus;
  Auto_Renew?: boolean;
  Notes?: string;
  Organization_Id?: number;
  Created_By?: number;
  Updated_By?: number;
  Created_Date?: string;
  Updated_Date?: string;
  Is_Active?: boolean;
  entitlements?: NestedEntitlementPayload[];

  // Compatibility aliases for UI rendering
  licenseKey?: string;
  customerTenant?: string;
  product?: string;
  planEdition?: string;
  users?: number;
  validFrom?: string;
  validTo?: string;
  status?: LicenseStatus;
  activatedOn?: string;
  lastActivity?: string;
}

export type LicenseItem = LicenseMasterRecord;

export interface CrmUserOption {
  id: number;
  name: string;
  email: string;
  role: string;
  username?: string;
}

export interface NestedAssignmentPayload {
  id?: number | string;
  Assigned_User_Id?: number | string | null;
  Customer_Id?: number | string | null;
  Assignee_Name: string;
  Assignee_Email?: string;
  Role_Name?: string;
  Seats_Allocated: number;
  Status?: string;
  Is_Active?: boolean;
}

export interface CreateLicenseMasterPayload {
  Customer_Id: number | string;
  Product_Id: number | string;
  Plan_Id?: number | string;
  ProductEdition_id?: number | string;
  Subscription_Id?: number | string;
  License_Type?: LicenseType;
  Entitled_Users: number;
  Assigned_Users?: number;
  Valid_From: string;
  Valid_To: string;
  Activated_On?: string;
  Status?: LicenseStatus;
  Auto_Renew?: boolean;
  Notes?: string;
  Organization_Id?: number;
  Created_By?: number;
  entitlements?: NestedEntitlementPayload[];
  assignments?: NestedAssignmentPayload[];
  [key: string]: any;
}

export interface UpdateLicenseMasterPayload {
  License_Key?: string;
  License_Id?: string;
  id?: number | string;
  Customer_Id?: number | string;
  Product_Id?: number | string;
  Plan_Id?: number | string;
  ProductEdition_id?: number | string;
  Entitled_Users?: number;
  Assigned_Users?: number;
  Valid_From?: string;
  Valid_To?: string;
  Status?: LicenseStatus;
  Auto_Renew?: boolean;
  Notes?: string;
  Updated_By?: number;
  entitlements?: NestedEntitlementPayload[];
  assignments?: NestedAssignmentPayload[];
  [key: string]: any;
}

export interface LicenseMasterFilterPayload {
  page?: number;
  page_size?: number;
  search?: string;
  Customer_Id?: number | string;
  Product_Id?: number | string;
  Plan_Edition?: number | string;
  Status?: string;
  License_Type?: string;
  Is_Active?: boolean;
  fromdate?: string;
  todate?: string;
}

export interface LicenseLookupResponse {
  status?: boolean;
  products?: Array<{ id: number; Product_Code?: string; Product_Name: string }>;
  plans?: Array<{ id: number; Plan_Id?: string; Plan_Name: string; Product_id?: number; ProductEdition_id_id?: number }>;
  editions?: Array<{ id: number; Edition_Id?: string; Edition_Code?: string; Edition_Name: string; Product_Id_id?: number }>;
  customers?: Array<{ id: number; Account_Id?: string; Organization_Name: string; Contact_Name?: string }>;
  features?: Array<{ id: number; Feature_Id?: string; Feature_Name: string; Product_Id_id?: number }>;
  addons?: Array<{ id: number; Addon_Code?: string; Addon_Name: string }>;
  statuses?: string[];
  license_types?: string[];
}

export interface LicenseActionPayload {
  id?: number | string;
  License_Id?: string;
  License_Key?: string;
  action: 'suspend' | 'revoke' | 'activate' | 'extend' | 'edit_entitlements';
  extend_days?: number;
  new_valid_to?: string;
  renewal_type?: string;
  renewal_amount?: number | string;
  notes?: string;
  entitlements?: NestedEntitlementPayload[];
}

export interface LicenseUsageComplianceRow {
  id: number;
  License_Id: string;
  License_Key: string;
  Customer_Name: string;
  Product_Name: string;
  Plan_Edition_Name: string;
  Entitled_Users: number;
  Assigned_Users: number;
  Seat_Utilization_Pct: number;
  Entitlements_Count: number;
  Limit_Breaches: number;
  Valid_To: string | null;
  Days_To_Expiry: number | null;
  Last_Activity: string | null;
  License_Status: string;
  Compliance_Status: 'Compliant' | 'Attention Required' | 'Over Limit' | 'Non-Compliant' | string;
}

export interface LicenseAssignmentRecord {
  id: number;
  Assignment_Id?: string;
  License_Id: number | string;
  License_Key?: string;
  Customer_Id?: number | string | null;
  Customer_Name?: string;
  Assigned_User_Id?: number | string | null;
  Assignee_Name?: string;
  Assignee_Email?: string;
  Role_Name?: string;
  Seats_Allocated?: number;
  Assigned_Date?: string;
  Last_Active?: string | null;
  Status?: string;
  Is_Active?: boolean;
}

export interface CreateLicenseAssignmentPayload {
  License_Id: number | string;
  Customer_Id?: number | string | null;
  Assignee_Name: string;
  Assignee_Email?: string;
  Role_Name?: string;
  Seats_Allocated?: number;
  Status?: string;
  Is_Active?: boolean;
}

export interface LicenseRenewalRecord {
  id: number;
  Renewal_Id?: string;
  License_Id: number | string;
  License_Key?: string;
  Previous_Valid_To?: string | null;
  New_Valid_To?: string | null;
  Extended_Days?: number;
  Renewal_Type?: string;
  Renewal_Amount?: string | number;
  Renewal_Status?: string;
  Renewal_Date?: string;
  Notes?: string | null;
}

export interface CreateLicenseRenewalPayload {
  License_Id: number | string;
  Previous_Valid_To?: string | null;
  New_Valid_To: string;
  Extended_Days?: number;
  Renewal_Type?: string;
  Renewal_Amount?: number | string;
  Renewal_Status?: string;
  Notes?: string;
}

export interface LicenseMasterKPICard {
  key: string;
  label: string;
  value: number | string;
}

export interface LicenseMasterKPI {
  status?: boolean;
  total_licenses?: number;
  active_licenses?: number;
  expiring_30_days?: number;
  suspended_revoked?: number;
  enabled_entitlements?: number;
  expired_licenses?: number;
  cards?: LicenseMasterKPICard[];
  license_type_breakdown?: Record<string, number>;
  seats_utilized?: number;
  seats_total?: number;
  expiring_soon?: number;
  compliance_alerts?: number;
  active?: number;
  expiring?: number;
  suspended?: number;
  revoked?: number;
  [key: string]: any;
}

export interface PaginatedLicenseMasterResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: LicenseMasterRecord[];
}

// ============================================================================
// PART 2: LICENSE ENTITLEMENT TYPES & INTERFACES (EXACT BACKEND CONTRACT)
// ============================================================================

export interface PlanEntitlementLookupItem {
  id: number;
  name: string;
  code?: string;
}

export interface PlanAddonsModulesFeaturesResponse {
  addons: PlanEntitlementLookupItem[];
  modules: PlanEntitlementLookupItem[];
  features: PlanEntitlementLookupItem[];
}

function normalizePlanEntitlementItems(
  raw: unknown,
  kind: 'addon' | 'module' | 'feature'
): PlanEntitlementLookupItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  const items: PlanEntitlementLookupItem[] = [];
  for (const row of raw) {
    if (!row || typeof row !== 'object') continue;
    const rec = row as Record<string, any>;
    const rawId =
      rec.id ??
      (kind === 'addon'
        ? rec.Addon_Id
        : kind === 'module'
          ? rec.Module_Id ?? rec.ModuleMasterId
          : rec.Feature_Id);
    const id = Number(rawId);
    if (!Number.isFinite(id) || id <= 0 || seen.has(id)) continue;
    seen.add(id);
    const name = String(
      kind === 'addon'
        ? rec.Addon_Name ?? rec.addon_name ?? rec.name ?? rec.Addon_Code ?? `Addon #${id}`
        : kind === 'module'
          ? rec.Module_name ?? rec.Module_Name ?? rec.module_name ?? rec.name ?? rec.Module_Code ?? `Module #${id}`
          : rec.Feature_Name ?? rec.feature_name ?? rec.name ?? rec.Feature_Code ?? `Feature #${id}`
    ).trim();
    const codeRaw =
      kind === 'addon'
        ? rec.Addon_Code ?? rec.addon_code
        : kind === 'module'
          ? rec.Module_Code ?? rec.module_code
          : rec.Feature_Code ?? rec.feature_code;
    items.push({
      id,
      name,
      ...(codeRaw ? { code: String(codeRaw) } : {}),
    });
  }
  return items;
}

export type EntitlementType = 'Feature' | 'Addon' | 'Module';
export type QtyLimitType = 'Included' | 'Unlimited' | 'Limited';
export type EntitlementStatus = 'Enabled' | 'Disabled' | 'Suspended';
export type EntitlementScope = 'Global Catalog' | 'Product Specific' | 'Plan Specific' | 'Tenant Specific';

export interface LicenseEntitlementRecord {
  id?: number | string;
  Entitlement_Id?: string;
  License_Id: number | string;
  license_key?: string;
  License_Key?: string;
  Entitlement_Name: string;
  Entitlement_Type: EntitlementType;
  Feature_Id?: number | string | null;
  feature_name?: string;
  Addon_Id?: number | string | null;
  addon_name?: string;
  Module_Id?: number | string | null;
  module_name?: string;
  Qty_Limit: QtyLimitType;
  Limit_Value?: number | string | null;
  Used_Value?: number | string | null;
  Unit?: string;
  Status: EntitlementStatus;
  Scope?: EntitlementScope | string;
  Description?: string;
  Is_Active?: boolean;
  Organization_Id?: number;
  Created_By?: number;
  Updated_By?: number;
  Created_Date?: string;
  Updated_Date?: string;

  // Compatibility aliases
  code?: string;
  name?: string;
  category?: string;
  product?: string;
  defaultQuota?: string;
  quotaType?: string;
  status?: string;
  activeTenants?: number;
  description?: string;
}

export type MasterEntitlement = LicenseEntitlementRecord;
export type EntitlementItem = LicenseEntitlementRecord;

export interface CreateLicenseEntitlementPayload {
  License_Id: number | string;
  Entitlement_Name: string;
  Entitlement_Type: EntitlementType;
  Addon_Id?: number | string | null;
  Feature_Id?: number | string | null;
  Module_Id?: number | string | null;
  Qty_Limit: QtyLimitType;
  Limit_Value?: number | string | null;
  Used_Value?: number | string | null;
  Unit?: string;
  Status?: EntitlementStatus;
  Scope?: EntitlementScope | string;
  Description?: string;
  Is_Active?: boolean;
  Organization_Id?: number;
  Created_By?: number;
  [key: string]: any;
}

export interface UpdateLicenseEntitlementPayload {
  Entitlement_Id?: string;
  id?: number | string;
  License_Id?: number | string;
  Entitlement_Name?: string;
  Entitlement_Type?: EntitlementType;
  Qty_Limit?: QtyLimitType;
  Limit_Value?: number | string | null;
  Used_Value?: number | string | null;
  Unit?: string;
  Status?: EntitlementStatus;
  Scope?: EntitlementScope | string;
  Description?: string;
  Updated_By?: number;
  [key: string]: any;
}

export interface LicenseEntitlementFilterPayload {
  page?: number;
  page_size?: number;
  search?: string;
  License_Id?: number | string;
  Entitlement_Type?: string;
  Status?: string;
  Is_Active?: boolean;
}

export interface LicenseEntitlementKPI {
  total_entitlements?: number;
  enabled_entitlements?: number;
  disabled_entitlements?: number;
  [key: string]: any;
}

export interface PaginatedLicenseEntitlementResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: LicenseEntitlementRecord[];
}

// ============================================================================
// RTK QUERY ENDPOINTS (EXACT MATCHING CONTRACT)
// ============================================================================

export const licenseEntitlementsApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    // ------------------------------------------------------------------------
    // PART 1: LICENSE MASTER ENDPOINTS
    // ------------------------------------------------------------------------

    // 1. KPI Statistics (GET /superadmin/LicenseMasterKPI/?Product_Id=1)
    getLicenseMasterKPI: builder.query<LicenseMasterKPI, { Product_Id?: number | string } | void>({
      query: (params) => ({
        url: 'superadmin/LicenseMasterKPI/',
        params: params?.Product_Id ? { Product_Id: params.Product_Id } : undefined,
      }),
      transformResponse: (res: any): LicenseMasterKPI => res?.data || res || {},
      providesTags: ['LicenseEntitlements'],
    }),

    // 2. Filter Licenses (POST /superadmin/LicenseMasterFilter/)
    filterLicenseMaster: builder.query<PaginatedLicenseMasterResponse, LicenseMasterFilterPayload>({
      query: (body) => ({
        url: 'superadmin/LicenseMasterFilter/',
        method: 'POST',
        body,
      }),
      transformResponse: (res: any): PaginatedLicenseMasterResponse => ({
        count: res?.count ?? (Array.isArray(res) ? res.length : 0),
        next: res?.next ?? null,
        previous: res?.previous ?? null,
        results: Array.isArray(res?.results) ? res.results : Array.isArray(res) ? res : [],
      }),
      providesTags: ['LicenseEntitlements'],
    }),

    // 3. List without Pagination (GET /superadmin/LicenseMasterlistwithoutpaginaton/?Product_Id=1)
    getLicenseMasterList: builder.query<LicenseMasterRecord[], { Product_Id?: number | string } | void>({
      query: (params) => ({
        url: 'superadmin/LicenseMasterlistwithoutpaginaton/',
        params: params?.Product_Id ? { Product_Id: params.Product_Id } : undefined,
      }),
      transformResponse: (res: any): LicenseMasterRecord[] => {
        if (Array.isArray(res)) return res;
        if (Array.isArray(res?.results)) return res.results;
        if (Array.isArray(res?.data)) return res.data;
        return [];
      },
      providesTags: ['LicenseEntitlements'],
    }),

    // 4. List with Pagination (GET /superadmin/LicenseMasterListwithPagination/?page=1&page_size=10&Status=Active)
    getLicenseMasterPaginated: builder.query<
      PaginatedLicenseMasterResponse,
      { page?: number; page_size?: number; Status?: string; Product_Id?: number | string;[key: string]: any } | void
    >({
      query: (params) => ({
        url: 'superadmin/LicenseMasterListwithPagination/',
        params: params || undefined,
      }),
      transformResponse: (res: any): PaginatedLicenseMasterResponse => {
        if (Array.isArray(res)) {
          return {
            count: res.length,
            next: null,
            previous: null,
            results: res,
          };
        }
        const results = Array.isArray(res?.results) ? res.results : Array.isArray(res?.data) ? res.data : [];
        return {
          count: typeof res?.count === 'number' ? res.count : results.length,
          next: res?.next ?? null,
          previous: res?.previous ?? null,
          results,
        };
      },
      providesTags: ['LicenseEntitlements'],
    }),

    // 5. Search Licenses (GET /superadmin/LicenseMasterSearch/?search=PGT-CRM)
    searchLicenseMaster: builder.query<
      PaginatedLicenseMasterResponse,
      { search: string; page?: number; page_size?: number } | string
    >({
      query: (arg) => {
        const params: Record<string, any> = {};
        if (typeof arg === 'string') {
          params.search = arg.trim();
        } else if (arg && typeof arg === 'object') {
          if (arg.search) params.search = arg.search.trim();
          if (arg.page) params.page = arg.page;
          if (arg.page_size) params.page_size = arg.page_size;
        }
        return {
          url: 'superadmin/LicenseMasterSearch/',
          params,
        };
      },
      transformResponse: (res: any): PaginatedLicenseMasterResponse => {
        if (Array.isArray(res)) {
          return {
            count: res.length,
            next: null,
            previous: null,
            results: res,
          };
        }
        const results = Array.isArray(res?.results)
          ? res.results
          : Array.isArray(res?.data)
            ? res.data
            : [];
        const count = typeof res?.count === 'number' ? res.count : results.length;
        return {
          count,
          next: res?.next ?? null,
          previous: res?.previous ?? null,
          results,
        };
      },
      providesTags: ['LicenseEntitlements'],
    }),

    // 6. Get Single License (GET /superadmin/LicenseMasterCRUD/?License_Key=... or ?License_Id=... or ?id=...)
    getLicenseMasterById: builder.query<
      LicenseMasterRecord,
      { License_Key?: string; License_Id?: string; id?: number | string } | string | number
    >({
      query: (arg) => ({
        url: 'superadmin/LicenseMasterCRUD/',
        params:
          typeof arg === 'object' && arg !== null
            ? arg
            : typeof arg === 'string' && arg.startsWith('PGT')
              ? { License_Key: arg }
              : typeof arg === 'string' && arg.startsWith('LIC')
                ? { License_Id: arg }
                : { id: arg },
      }),
      transformResponse: (res: any): LicenseMasterRecord => res?.data || res,
      providesTags: ['LicenseEntitlements'],
    }),

    // 7. Create License (POST /superadmin/LicenseMasterCRUD/)
    createLicenseMaster: builder.mutation<LicenseMasterRecord, CreateLicenseMasterPayload>({
      query: (body) => ({
        url: 'superadmin/LicenseMasterCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LicenseEntitlements'],
    }),

    // 8. Update License (POST / PUT /superadmin/LicenseMasterCRUD/)
    updateLicenseMaster: builder.mutation<LicenseMasterRecord, UpdateLicenseMasterPayload>({
      query: (body) => ({
        url: 'superadmin/LicenseMasterCRUD/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['LicenseEntitlements'],
    }),

    // 9. Delete License (DELETE /superadmin/LicenseMasterCRUD/?License_Key=... or ?id=...)
    deleteLicenseMaster: builder.mutation<
      any,
      { License_Key?: string; License_Id?: string; id?: number | string } | string | number
    >({
      query: (arg) => ({
        url: 'superadmin/LicenseMasterCRUD/',
        method: 'DELETE',
        params:
          typeof arg === 'object' && arg !== null
            ? arg
            : typeof arg === 'string' && arg.startsWith('PGT')
              ? { License_Key: arg }
              : typeof arg === 'string' && arg.startsWith('LIC')
                ? { License_Id: arg }
                : { id: arg },
      }),
      invalidatesTags: ['LicenseEntitlements'],
    }),

    // 10. Plan & Edition Lookup (POST /superadmin/ProductPlanEditionListWithoutPagination/)
    getProductPlanEditions: builder.query<
      { plans: any[]; editions: any[]; selected_plan?: any },
      { Product_Id: number | string; Plan_Id?: number | string }
    >({
      query: ({ Product_Id, Plan_Id }) => ({
        url: 'superadmin/ProductPlanEditionListWithoutPagination/',
        method: 'POST',
        body: {
          Product_Id: Number(Product_Id),
          ...(Plan_Id ? { Plan_Id: Number(Plan_Id) } : {}),
        },
      }),
      transformResponse: (res: any): { plans: any[]; editions: any[]; selected_plan?: any } => {
        const data = res?.data ?? res;
        return {
          plans: Array.isArray(data?.plans) ? data.plans : Array.isArray(data) ? data : [],
          editions: Array.isArray(data?.editions) ? data.editions : [],
          selected_plan: data?.selected_plan ?? null,
        };
      },
      providesTags: ['Plans', 'ProductEditions'],
    }),

    // 11. Customer Products Lookup (POST or GET /superadmin/CustomerProductListWithoutPagination/)
    getCustomerProducts: builder.query<
      Array<{ id: number; name: string }>,
      { Customer_Id: number | string }
    >({
      async queryFn({ Customer_Id }, _queryApi, _extraOptions, fetchWithBQ) {
        const cid = Number(Customer_Id);
        let result = await fetchWithBQ({
          url: 'superadmin/CustomerProductListWithoutPagination/',
          method: 'POST',
          body: { Customer_Id: cid },
        });
        if (result.error && (result.error as any).status === 405) {
          result = await fetchWithBQ({
            url: 'superadmin/CustomerProductListWithoutPagination/',
            method: 'GET',
            params: { Customer_Id: cid },
          });
        }
        if (result.error) return { error: result.error };
        const res: any = result.data;
        const raw = res?.results || res?.data || res?.products || res;
        const list = Array.isArray(raw) ? raw : [];
        const seen = new Set<string>();
        const normalized: Array<{ id: number; name: string }> = [];
        for (const item of list) {
          const numericId = Number(
            Number.isFinite(Number(item?.Product_Id)) && Number(item?.Product_Id) > 0
              ? item.Product_Id
              : Number.isFinite(Number(item?.product_id)) && Number(item?.product_id) > 0
                ? item.product_id
                : item?.id
          );
          if (!Number.isFinite(numericId) || numericId <= 0) continue;
          const key = String(numericId);
          if (seen.has(key)) continue;
          seen.add(key);
          normalized.push({
            id: numericId,
            name:
              item?.Product_Name ||
              item?.product_name ||
              item?.name ||
              item?.Product_Code ||
              `Product #${numericId}`,
          });
        }
        return { data: normalized };
      },
      providesTags: ['LicenseEntitlements'],
    }),

    // ------------------------------------------------------------------------
    // PART 2: LICENSE ENTITLEMENT ENDPOINTS
    // ------------------------------------------------------------------------

    // 10. KPI Statistics for Entitlements (GET /superadmin/LicenseEntitlementKPI/?License_Id=1)
    getLicenseEntitlementKPI: builder.query<LicenseEntitlementKPI, { License_Id?: number | string } | void>({
      query: (params) => ({
        url: 'superadmin/LicenseEntitlementKPI/',
        params: params?.License_Id ? { License_Id: params.License_Id } : undefined,
      }),
      transformResponse: (res: any): LicenseEntitlementKPI => res?.data || res || {},
      providesTags: ['LicenseEntitlements'],
    }),

    // 11. Filter Entitlements (POST /superadmin/LicenseEntitlementFilter/)
    filterLicenseEntitlement: builder.query<PaginatedLicenseEntitlementResponse, LicenseEntitlementFilterPayload>({
      query: (body) => ({
        url: 'superadmin/LicenseEntitlementFilter/',
        method: 'POST',
        body,
      }),
      transformResponse: (res: any): PaginatedLicenseEntitlementResponse => ({
        count: res?.count ?? (Array.isArray(res) ? res.length : 0),
        next: res?.next ?? null,
        previous: res?.previous ?? null,
        results: Array.isArray(res?.results) ? res.results : Array.isArray(res) ? res : [],
      }),
      providesTags: ['LicenseEntitlements'],
    }),

    // 12. List Entitlements without Pagination (GET /superadmin/LicenseEntitlementlistwithoutpaginaton/?License_Id=1)
    getLicenseEntitlementList: builder.query<LicenseEntitlementRecord[], { License_Id?: number | string } | void>({
      query: (params) => ({
        url: 'superadmin/LicenseEntitlementlistwithoutpaginaton/',
        params: params?.License_Id ? { License_Id: params.License_Id } : undefined,
      }),
      transformResponse: (res: any): LicenseEntitlementRecord[] => {
        if (Array.isArray(res)) return res;
        if (Array.isArray(res?.results)) return res.results;
        if (Array.isArray(res?.data)) return res.data;
        return [];
      },
      providesTags: ['LicenseEntitlements'],
    }),

    // 13. List Entitlements with Pagination (GET /superadmin/LicenseEntitlementListwithPagination/?License_Id=1&page=1&page_size=10)
    getLicenseEntitlementPaginated: builder.query<
      PaginatedLicenseEntitlementResponse,
      { License_Id?: number | string; page?: number; page_size?: number; Entitlement_Type?: string; Status?: string;[key: string]: any } | void
    >({
      query: (params) => ({
        url: 'superadmin/LicenseEntitlementListwithPagination/',
        params: params || undefined,
      }),
      transformResponse: (res: any): PaginatedLicenseEntitlementResponse => {
        if (Array.isArray(res)) {
          return {
            count: res.length,
            next: null,
            previous: null,
            results: res,
          };
        }
        const results = Array.isArray(res?.results) ? res.results : Array.isArray(res?.data) ? res.data : [];
        return {
          count: typeof res?.count === 'number' ? res.count : results.length,
          next: res?.next ?? null,
          previous: res?.previous ?? null,
          results,
        };
      },
      providesTags: ['LicenseEntitlements'],
    }),

    // 14. Search Entitlements (GET /superadmin/LicenseEntitlementSearch/?search=Analytics)
    searchLicenseEntitlement: builder.query<
      PaginatedLicenseEntitlementResponse,
      { search: string; page?: number; page_size?: number } | string
    >({
      query: (arg) => {
        const params: Record<string, any> = {};
        if (typeof arg === 'string') {
          params.search = arg.trim();
        } else if (arg && typeof arg === 'object') {
          if (arg.search) params.search = arg.search.trim();
          if (arg.page) params.page = arg.page;
          if (arg.page_size) params.page_size = arg.page_size;
        }
        return {
          url: 'superadmin/LicenseEntitlementSearch/',
          params,
        };
      },
      transformResponse: (res: any): PaginatedLicenseEntitlementResponse => {
        if (Array.isArray(res)) {
          return {
            count: res.length,
            next: null,
            previous: null,
            results: res,
          };
        }
        const results = Array.isArray(res?.results)
          ? res.results
          : Array.isArray(res?.data)
            ? res.data
            : [];
        const count = typeof res?.count === 'number' ? res.count : results.length;
        return {
          count,
          next: res?.next ?? null,
          previous: res?.previous ?? null,
          results,
        };
      },
      providesTags: ['LicenseEntitlements'],
    }),

    // 15. Get Single Entitlement (GET /superadmin/LicenseEntitlementCRUD/?Entitlement_Id=ENT000000001 or ?id=1)
    getLicenseEntitlementById: builder.query<
      LicenseEntitlementRecord,
      { Entitlement_Id?: string; id?: number | string } | string | number
    >({
      query: (arg) => ({
        url: 'superadmin/LicenseEntitlementCRUD/',
        params:
          typeof arg === 'object' && arg !== null
            ? arg
            : typeof arg === 'string' && arg.startsWith('ENT')
              ? { Entitlement_Id: arg }
              : { id: arg },
      }),
      transformResponse: (res: any): LicenseEntitlementRecord => res?.data || res,
      providesTags: ['LicenseEntitlements'],
    }),

    // 16. Create Entitlement (POST /superadmin/LicenseEntitlementCRUD/)
    createLicenseEntitlement: builder.mutation<LicenseEntitlementRecord, CreateLicenseEntitlementPayload>({
      query: (body) => ({
        url: 'superadmin/LicenseEntitlementCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LicenseEntitlements'],
    }),

    // 17. Update Entitlement (POST / PUT /superadmin/LicenseEntitlementCRUD/)
    updateLicenseEntitlement: builder.mutation<LicenseEntitlementRecord, UpdateLicenseEntitlementPayload>({
      query: (body) => ({
        url: 'superadmin/LicenseEntitlementCRUD/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['LicenseEntitlements'],
    }),

    // 18. Delete Entitlement (DELETE /superadmin/LicenseEntitlementCRUD/?Entitlement_Id=ENT000000001 or ?id=1)
    deleteLicenseEntitlement: builder.mutation<
      any,
      { Entitlement_Id?: string; id?: number | string } | string | number
    >({
      query: (arg) => ({
        url: 'superadmin/LicenseEntitlementCRUD/',
        method: 'DELETE',
        params:
          typeof arg === 'object' && arg !== null
            ? arg
            : typeof arg === 'string' && arg.startsWith('ENT')
              ? { Entitlement_Id: arg }
              : { id: arg },
      }),
      invalidatesTags: ['LicenseEntitlements'],
    }),

    // 19. Export Licenses (GET /superadmin/LicenseMasterExport/?Status=Active)
    exportLicenseMaster: builder.query<any, { Status?: string; Product_Id?: number | string; search?: string } | void>({
      query: (params) => ({
        url: 'superadmin/LicenseMasterExport/',
        params: params || undefined,
        responseHandler: async (response: Response) => {
          const contentType = response.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            try {
              return await response.json();
            } catch {
              return await response.text();
            }
          }
          return await response.text();
        },
      }),
      providesTags: ['LicenseEntitlements'],
    }),

    // 20. License Lookups (GET /superadmin/LicenseLookups/)
    getLicenseLookups: builder.query<LicenseLookupResponse, void>({
      query: () => 'superadmin/LicenseLookups/',
      providesTags: ['LicenseEntitlements'],
    }),

    // 21. License Action (POST /superadmin/LicenseAction/)
    licenseAction: builder.mutation<any, LicenseActionPayload>({
      query: (body) => ({
        url: 'superadmin/LicenseAction/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LicenseEntitlements'],
    }),

    // 22. Usage & Compliance (GET /superadmin/LicenseUsageCompliance/)
    getLicenseUsageCompliance: builder.query<
      { status?: boolean; count: number; results: LicenseUsageComplianceRow[] },
      { Status?: string; Product_Id?: number | string; search?: string } | void
    >({
      query: (params) => ({
        url: 'superadmin/LicenseUsageCompliance/',
        params: params || undefined,
      }),
      providesTags: ['LicenseEntitlements'],
    }),

    // 23. License Assignments (Tenant Seat Allocation)
    getLicenseAssignmentsPaginated: builder.query<
      { count: number; results: LicenseAssignmentRecord[] },
      { page?: number; page_size?: number; License_Id?: number | string; search?: string } | void
    >({
      query: (params) => ({
        url: 'superadmin/LicenseAssignmentListwithPagination/',
        params: params || { page: 1, page_size: 50 },
      }),
      providesTags: ['LicenseEntitlements'],
    }),

    searchLicenseAssignments: builder.query<
      { count: number; results: LicenseAssignmentRecord[] },
      { search: string; License_Id?: number | string; page?: number; page_size?: number }
    >({
      query: (params) => ({
        url: 'superadmin/LicenseAssignmentSearch/',
        params,
      }),
      providesTags: ['LicenseEntitlements'],
    }),

    createLicenseAssignment: builder.mutation<LicenseAssignmentRecord, CreateLicenseAssignmentPayload>({
      query: (body) => ({
        url: 'superadmin/LicenseAssignmentCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LicenseEntitlements'],
    }),

    updateLicenseAssignment: builder.mutation<LicenseAssignmentRecord, Partial<LicenseAssignmentRecord> & { id: number | string }>({
      query: (body) => ({
        url: 'superadmin/LicenseAssignmentCRUD/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['LicenseEntitlements'],
    }),

    deleteLicenseAssignment: builder.mutation<any, number | string>({
      query: (id) => ({
        url: 'superadmin/LicenseAssignmentCRUD/',
        method: 'DELETE',
        params: { id },
      }),
      invalidatesTags: ['LicenseEntitlements'],
    }),

    // 24. License Renewals
    getLicenseRenewalsPaginated: builder.query<
      { count: number; results: LicenseRenewalRecord[] },
      { page?: number; page_size?: number; License_Id?: number | string } | void
    >({
      query: (params) => ({
        url: 'superadmin/LicenseRenewalListwithPagination/',
        params: params || { page: 1, page_size: 50 },
      }),
      providesTags: ['LicenseEntitlements'],
    }),

    // 25. Plan Add-ons, Modules & Features Lookup (GET /superadmin/PlanAddonsModulesFeaturesWithoutPagination/?plan_id=...)
    getPlanAddonsModulesFeatures: builder.query<
      PlanAddonsModulesFeaturesResponse,
      { plan_id: number | string }
    >({
      query: ({ plan_id }) => ({
        url: 'superadmin/PlanAddonsModulesFeaturesWithoutPagination/',
        method: 'GET',
        params: { plan_id: Number(plan_id) },
      }),
      transformResponse: (res: any): PlanAddonsModulesFeaturesResponse => {
        const data = res?.data ?? res ?? {};
        return {
          addons: normalizePlanEntitlementItems(
            data?.addons ?? data?.allocated_addons ?? data?.AllocatedAddons ?? data?.addon_list,
            'addon'
          ),
          modules: normalizePlanEntitlementItems(
            data?.modules ?? data?.module_list ?? data?.Modules,
            'module'
          ),
          features: normalizePlanEntitlementItems(
            data?.features ?? data?.product_features ?? data?.Product_Feature ?? data?.feature_list,
            'feature'
          ),
        };
      },
      providesTags: ['Plans', 'LicenseEntitlements'],
    }),

    // 26. CRM Users Lookup (GET /useradmin/CRMUserlist/)
    getLicenseCrmUsers: builder.query<CrmUserOption[], void>({
      query: () => ({
        url: 'useradmin/CRMUserlist/',
        method: 'GET',
      }),
      transformResponse: (res: any): CrmUserOption[] => {
        const raw = Array.isArray(res)
          ? res
          : Array.isArray(res?.results)
            ? res.results
            : Array.isArray(res?.data)
              ? res.data
              : [];
        const seen = new Set<number>();
        const users: CrmUserOption[] = [];
        for (const u of raw) {
          const id = Number(u?.id ?? u?.user_id ?? 0);
          if (!Number.isFinite(id) || id <= 0 || seen.has(id)) continue;
          seen.add(id);
          const fullName = [u?.first_name, u?.last_name].filter(Boolean).join(' ').trim();
          const email = String(u?.email ?? u?.Email ?? '').trim();
          const name = String(
            fullName || u?.name || u?.full_name || u?.username || email || `User #${id}`
          ).trim();
          const roleRaw =
            u?.role_name ??
            u?.Role_Name ??
            (typeof u?.role === 'object' && u?.role !== null
              ? u.role.Role_Name ?? u.role.role_name ?? u.role.name
              : u?.role);
          const role = String(roleRaw || 'Standard User').trim();
          users.push({
            id,
            name,
            email,
            role,
            username: u?.username ? String(u.username) : undefined,
          });
        }
        return users;
      },
    }),

    searchLicenseRenewals: builder.query<
      { count: number; results: LicenseRenewalRecord[] },
      { search: string; page?: number; page_size?: number }
    >({
      query: (params) => ({
        url: 'superadmin/LicenseRenewalSearch/',
        params,
      }),
      providesTags: ['LicenseEntitlements'],
    }),

    createLicenseRenewal: builder.mutation<LicenseRenewalRecord, CreateLicenseRenewalPayload>({
      query: (body) => ({
        url: 'superadmin/LicenseRenewalCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LicenseEntitlements'],
    }),
  }),
});

// ============================================================================
// EXPORT AUTO-GENERATED HOOKS
// ============================================================================

export const {
  // LicenseMaster hooks
  useGetLicenseMasterKPIQuery,
  useFilterLicenseMasterQuery,
  useGetLicenseMasterListQuery,
  useGetLicenseMasterPaginatedQuery,
  useSearchLicenseMasterQuery,
  useGetLicenseMasterByIdQuery,
  useCreateLicenseMasterMutation,
  useUpdateLicenseMasterMutation,
  useDeleteLicenseMasterMutation,
  useExportLicenseMasterQuery,
  useLazyExportLicenseMasterQuery,

  // LicenseEntitlement hooks
  useGetLicenseEntitlementKPIQuery,
  useFilterLicenseEntitlementQuery,
  useGetLicenseEntitlementListQuery,
  useGetLicenseEntitlementPaginatedQuery,
  useSearchLicenseEntitlementQuery,
  useGetLicenseEntitlementByIdQuery,
  useCreateLicenseEntitlementMutation,
  useUpdateLicenseEntitlementMutation,
  useDeleteLicenseEntitlementMutation,

  // Lookups, Actions, Compliance, Assignments, Renewals
  useGetProductPlanEditionsQuery,
  useGetCustomerProductsQuery,
  useGetLicenseLookupsQuery,
  useLicenseActionMutation,
  useGetLicenseUsageComplianceQuery,
  useGetLicenseAssignmentsPaginatedQuery,
  useSearchLicenseAssignmentsQuery,
  useCreateLicenseAssignmentMutation,
  useUpdateLicenseAssignmentMutation,
  useDeleteLicenseAssignmentMutation,
  useGetLicenseRenewalsPaginatedQuery,
  useSearchLicenseRenewalsQuery,
  useCreateLicenseRenewalMutation,
  useGetPlanAddonsModulesFeaturesQuery,
  useGetLicenseCrmUsersQuery,
} = licenseEntitlementsApi;

/**
 * Downloads License Master records directly as a CSV file from the backend LicenseMasterExport API.
 * Uses binary Blob streaming to prevent URI length restrictions and JSON parsing errors.
 */
export const downloadLicenseMasterExportCsv = async (params?: {
  Status?: string;
  Product_Id?: number | string;
  Customer_Id?: number | string;
  search?: string;
}): Promise<boolean> => {
  try {
    const primaryHost = normalizeApiUrl();
    const tenantName = getTenantName();

    const query = new URLSearchParams();
    if (params?.Status && params.Status !== 'All Status') {
      query.set('Status', params.Status);
    }
    if (params?.Product_Id && params.Product_Id !== 'all') {
      query.set('Product_Id', String(params.Product_Id));
    }
    if (params?.Customer_Id) {
      query.set('Customer_Id', String(params.Customer_Id));
    }
    if (params?.search?.trim()) {
      query.set('search', params.search.trim());
    }

    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('token') ||
        localStorage.getItem('accesstoken') ||
        localStorage.getItem('access_token') ||
        ''
        : '';
    const dbName =
      typeof window !== 'undefined'
        ? localStorage.getItem('DBName') || 'crmuseradmin1'
        : 'crmuseradmin1';

    const candidates = [
      `${primaryHost}/${tenantName}`,
      `${primaryHost}/default`,
    ];

    let blob: Blob | null = null;
    let filename = `licenses_export_${new Date().toISOString().split('T')[0]}.csv`;

    for (const prefix of candidates) {
      try {
        const url = `${prefix}/superadmin/LicenseMasterExport/${query.toString() ? `?${query.toString()}` : ''}`;
        const res = await fetch(url, {
          method: 'GET',
          headers: {
            Accept: 'text/csv, application/json, */*',
            ...(token && token !== 'null' && token !== 'undefined'
              ? { Authorization: `Bearer ${token}` }
              : {}),
            db: dbName,
            Db: dbName,
          },
        });

        if (res.ok) {
          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            const json = await res.json();
            if (json?.download_url || json?.file_url || json?.url) {
              window.open(json.download_url || json.file_url || json.url, '_blank');
              return true;
            }
            const list = Array.isArray(json)
              ? json
              : Array.isArray(json?.data)
                ? json.data
                : Array.isArray(json?.results)
                  ? json.results
                  : null;

            if (list && list.length > 0) {
              const headers = [
                'License_Key',
                'Customer',
                'Product',
                'Edition',
                'Entitled_Users',
                'Valid_From',
                'Valid_To',
                'Status',
              ];
              const rows = list.map((l: any) => [
                l.License_Key || l.licenseKey || '',
                `"${(l.customer_name || l.Customer_Name || l.customerTenant || '').replace(/"/g, '""')}"`,
                `"${(l.product_name || l.Product_Name || l.product || '').replace(/"/g, '""')}"`,
                `"${(l.edition_name || l.Edition_Name || l.planEdition || '').replace(/"/g, '""')}"`,
                l.Entitled_Users ?? l.users ?? 0,
                l.Valid_From || l.validFrom || '',
                l.Valid_To || l.validTo || '',
                l.Status || l.status || '',
              ]);
              const csvString = [headers.join(','), ...rows.map((e: any) => e.join(','))].join('\n');
              blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
            }
          } else {
            blob = await res.blob();
            const cd = res.headers.get('content-disposition');
            if (cd && cd.includes('filename=')) {
              const match = cd.match(/filename="?([^";]+)"?/);
              if (match && match[1]) filename = match[1];
            }
          }

          if (blob) {
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(downloadUrl);
            return true;
          }
        }
      } catch {
        continue;
      }
    }

    return false;
  } catch (error) {
    return false;
  }
};
