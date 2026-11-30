import { baseApi } from '../baseApi';

// ============================================================================
// EXACT BACKEND SCHEMAS & INTERFACES (NO DUPLICATE KEYS)
// ============================================================================

export type TrialStatus = 'Active' | 'Draft' | 'Inactive';
export type FeatureScope = 'Selected Features' | 'All Features' | 'Core Features' | string;

export interface TrialRulesConfig {
  require_credit_card?: boolean;
  max_exports_per_day?: number;
  api_access?: boolean;
  rate_limit_per_minute?: number;
  [key: string]: any;
}

export interface TrialConversionConfig {
  discount_percentage?: number;
  discount_valid_days?: number;
  auto_convert?: boolean;
  conversion_cta?: string;
  [key: string]: any;
}

export interface TrialNotificationConfig {
  welcome_email?: boolean;
  reminder_days_before_expiry?: number[];
  expiry_email?: boolean;
  conversion_offer_email?: boolean;
  [key: string]: any;
}

export interface TrialConfigurationRecord {
  id?: number | string;
  Trial_Id?: string;
  Trial_Code?: string;
  Trial_Plan_Name: string;
  Product_Id?: number | string;
  product_name?: string;
  Product_Name?: string;
  Edition_Id?: number | string;
  edition_name?: string;
  Edition_Name?: string;
  Plan_Id?: number | string;
  plan_name?: string;
  Plan_Name?: string;
  Category_Id?: number | string;
  category_name?: string;
  Category_Name?: string;
  Trial_Duration_Days?: number;
  Feature_Scope?: FeatureScope;
  Enabled_Features?: Array<number | string>;
  Features_Summary?: string;
  Allow_Conversion_To_Paid?: boolean;
  Default_Converted_Plan_Id?: number | string;
  Retain_Trial_Data?: boolean;
  Auto_Expire_Trial?: boolean;
  User_Limit?: number;
  Storage_Limit_GB?: number | string;
  Trial_Rules?: TrialRulesConfig;
  Conversion_Settings?: TrialConversionConfig;
  Email_Notifications?: TrialNotificationConfig;
  Description?: string;
  Status?: TrialStatus;
  Is_Active?: boolean;
  Organization_Id?: number;
  Created_By?: number;
  Updated_By?: number;
  Created_Date?: string;
  Updated_Date?: string;
}

export type TrialPlanItem = TrialConfigurationRecord;

export interface CreateTrialConfigurationPayload {
  Trial_Plan_Name: string;
  Product_Id?: number | string;
  Edition_Id?: number | string;
  Plan_Id?: number | string;
  Category_Id?: number | string;
  Trial_Duration_Days?: number;
  Feature_Scope?: FeatureScope;
  Enabled_Features?: Array<number | string>;
  Features_Summary?: string;
  Allow_Conversion_To_Paid?: boolean;
  Default_Converted_Plan_Id?: number | string;
  Retain_Trial_Data?: boolean;
  Auto_Expire_Trial?: boolean;
  User_Limit?: number;
  Storage_Limit_GB?: number | string;
  Trial_Rules?: TrialRulesConfig;
  Conversion_Settings?: TrialConversionConfig;
  Email_Notifications?: TrialNotificationConfig;
  Description?: string;
  Status?: TrialStatus;
  Is_Active?: boolean;
  Organization_Id?: number;
  Created_By?: number;
}

export interface UpdateTrialConfigurationPayload extends Partial<CreateTrialConfigurationPayload> {
  Trial_Id?: string;
  id?: number | string;
  Updated_By?: number;
}

export interface TrialConfigurationFilterPayload {
  page?: number;
  page_size?: number;
  search?: string;
  Product_Id?: number | string;
  Edition_Id?: number | string;
  Plan_Id?: number | string;
  Category_Id?: number | string;
  Status?: string;
  Feature_Scope?: string;
  Trial_Duration_Days?: number;
  Is_Active?: boolean;
  fromdate?: string;
  todate?: string;
}

export interface TrialConfigurationKPI {
  active_trial_plans?: number | string;
  trials_in_progress?: number | string;
  trial_conversions?: number | string;
  average_trial_duration?: number | string;
  average_trial_duration_days?: number | string;
  [key: string]: any;
}

export interface PaginatedTrialConfigurationResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: TrialConfigurationRecord[];
}

// ============================================================================
// RTK QUERY ENDPOINTS (DIRECT PASS-THROUGH, NO RE-MAPPING IN SERVICE)
// ============================================================================

export const trialConfigurationApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    // 1. KPI Statistics (GET superadmin/TrialConfigurationKPI/?Product_Id=...)
    getTrialConfigurationKPI: builder.query<TrialConfigurationKPI, { Product_Id?: number | string } | void>({
      query: (params) => ({
        url: 'superadmin/TrialConfigurationKPI/',
        params: params?.Product_Id ? { Product_Id: params.Product_Id } : undefined,
      }),
      transformResponse: (res: any): TrialConfigurationKPI => {
        const raw = res?.data || res;
        const result: Record<string, any> = {};
        if (Array.isArray(raw)) {
          raw.forEach((item: any) => {
            if (item && item.key) {
              result[item.key] = item.value;
            }
          });
        } else if (raw && typeof raw === 'object') {
          Object.assign(result, raw);
        }
        if (result.average_trial_duration_days !== undefined && result.average_trial_duration === undefined) {
          result.average_trial_duration = result.average_trial_duration_days;
        }
        if (result.average_trial_duration !== undefined && result.average_trial_duration_days === undefined) {
          result.average_trial_duration_days = result.average_trial_duration;
        }
        return result;
      },
      providesTags: ['TrialConfiguration'],
    }),

    // 2. List without Pagination (GET superadmin/TrialConfigurationlistwithoutpaginaton/?Product_Id=...)
    getTrialConfigurationsList: builder.query<TrialConfigurationRecord[], { Product_Id?: number | string } | void>({
      query: (params) => ({
        url: 'superadmin/TrialConfigurationlistwithoutpaginaton/',
        params: params?.Product_Id ? { Product_Id: params.Product_Id } : undefined,
      }),
      transformResponse: (res: any): TrialConfigurationRecord[] => {
        if (Array.isArray(res)) return res;
        if (Array.isArray(res?.results)) return res.results;
        if (Array.isArray(res?.data)) return res.data;
        return [];
      },
      providesTags: ['TrialConfiguration'],
    }),

    // 3. List with Pagination (GET superadmin/TrialConfigurationListwithPagination/?page=...&page_size=...&Status=...)
    getTrialConfigurationsPaginated: builder.query<
      PaginatedTrialConfigurationResponse,
      { page?: number; page_size?: number; Status?: string; Product_Id?: number | string; search?: string } | void
    >({
      query: (params) => ({
        url: 'superadmin/TrialConfigurationListwithPagination/',
        params: params || undefined,
      }),
      transformResponse: (res: any): PaginatedTrialConfigurationResponse => {
        if (Array.isArray(res)) {
          return { count: res.length, next: null, previous: null, results: res };
        }
        const results = Array.isArray(res?.results)
          ? res.results
          : Array.isArray(res?.data)
            ? res.data
            : [];
        return {
          count: typeof res?.count === 'number' ? res.count : results.length,
          next: res?.next ?? null,
          previous: res?.previous ?? null,
          results,
        };
      },
      providesTags: ['TrialConfiguration'],
    }),

    // 4. Filter (POST superadmin/TrialConfigurationFilter/)
    filterTrialConfigurations: builder.query<PaginatedTrialConfigurationResponse, TrialConfigurationFilterPayload>({
      query: (body) => ({
        url: 'superadmin/TrialConfigurationFilter/',
        method: 'POST',
        body,
      }),
      transformResponse: (res: any): PaginatedTrialConfigurationResponse => {
        if (Array.isArray(res)) {
          return { count: res.length, next: null, previous: null, results: res };
        }
        const results = Array.isArray(res?.results)
          ? res.results
          : Array.isArray(res?.data)
            ? res.data
            : [];
        return {
          count: typeof res?.count === 'number' ? res.count : results.length,
          next: res?.next ?? null,
          previous: res?.previous ?? null,
          results,
        };
      },
      providesTags: ['TrialConfiguration'],
    }),

    // 5. Search (GET superadmin/TrialConfigurationSearch/?search=...)
    searchTrialConfigurations: builder.query<
      PaginatedTrialConfigurationResponse,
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
          url: 'superadmin/TrialConfigurationSearch/',
          params,
        };
      },
      transformResponse: (res: any): PaginatedTrialConfigurationResponse => {
        if (Array.isArray(res)) {
          return { count: res.length, next: null, previous: null, results: res };
        }
        const results = Array.isArray(res?.results)
          ? res.results
          : Array.isArray(res?.data)
            ? res.data
            : [];
        return {
          count: typeof res?.count === 'number' ? res.count : results.length,
          next: res?.next ?? null,
          previous: res?.previous ?? null,
          results,
        };
      },
      providesTags: ['TrialConfiguration'],
    }),

    // 6. Get Single Record (GET superadmin/TrialConfigurationCRUD/?Trial_Id=... or ?id=...)
    getTrialConfigurationById: builder.query<TrialConfigurationRecord, { Trial_Id?: string; id?: number | string } | string | number>({
      query: (arg) => ({
        url: 'superadmin/TrialConfigurationCRUD/',
        params:
          typeof arg === 'object' && arg !== null
            ? arg
            : typeof arg === 'string' && arg.startsWith('TRL')
              ? { Trial_Id: arg }
              : { id: arg },
      }),
      transformResponse: (res: any): TrialConfigurationRecord => res?.data || res,
      providesTags: ['TrialConfiguration'],
    }),

    // 7. Create (POST superadmin/TrialConfigurationCRUD/)
    createTrialConfiguration: builder.mutation<TrialConfigurationRecord, CreateTrialConfigurationPayload>({
      query: (body) => ({
        url: 'superadmin/TrialConfigurationCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['TrialConfiguration'],
    }),

    // 8. Update (POST superadmin/TrialConfigurationCRUD/ - passes Trial_Id / id in payload)
    updateTrialConfiguration: builder.mutation<TrialConfigurationRecord, UpdateTrialConfigurationPayload>({
      query: (body) => ({
        url: 'superadmin/TrialConfigurationCRUD/',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['TrialConfiguration'],
    }),

    // 9. Delete (DELETE superadmin/TrialConfigurationCRUD/?id=...)
    deleteTrialConfiguration: builder.mutation<any, { id: number | string } | number | string>({
      query: (arg) => {
        const idValue = typeof arg === 'object' && arg !== null && 'id' in arg ? arg.id : arg;
        return {
          url: 'superadmin/TrialConfigurationCRUD/',
          method: 'DELETE',
          params: { id: idValue },
        };
      },
      invalidatesTags: ['TrialConfiguration'],
    }),
  }),
});

// ============================================================================
// EXPORT AUTO-GENERATED HOOKS
// ============================================================================

export const {
  useGetTrialConfigurationKPIQuery,
  useGetTrialConfigurationsListQuery,
  useGetTrialConfigurationsPaginatedQuery,
  useFilterTrialConfigurationsQuery,
  useSearchTrialConfigurationsQuery,
  useGetTrialConfigurationByIdQuery,
  useCreateTrialConfigurationMutation,
  useUpdateTrialConfigurationMutation,
  useDeleteTrialConfigurationMutation,
} = trialConfigurationApi;
