import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { refreshAccessToken } from "./tokenRefresh";

// Safe tenant extraction: defaults to 'pegatto_superadmin' as per SuperAdmin specification
export const getTenantName = (): string => {
  if (typeof window === 'undefined') return 'pegatto_superadmin';
  const hostname = window.location.hostname;
  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.startsWith('192.168.') ||
    hostname.includes('localhost')
  ) {
    return 'pegatto_superadmin';
  }
  const parts = hostname.split('.');
  if (parts.length > 2 && parts[0] !== 'www' && parts[0] !== 'superadmin') {
    return parts[0];
  }
  return 'pegatto_superadmin';
};

/**
 * Base RTK Query API slice for the application.
 * Follows the pattern: [main backend url] / [tenant] / [backend path] / [endpoint]
 * e.g. http://127.0.0.1:8001/pegatto_superadmin/superadmin/SubscriptionInsightsAPI/
 */
export const baseApi = createApi({
  reducerPath: "baseApi",
  baseQuery: async (args, api, extraOptions) => {
    const tenantName = getTenantName() || 'pegatto_superadmin';
    const primaryHost = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001').replace(/\/$/, '');

    const executeQuery = (host: string) => {
      const baseUrl = `${host}/${tenantName}/`;
      return fetchBaseQuery({
        baseUrl,
        prepareHeaders: (headers) => {
          const dbName =
            (typeof window !== "undefined" && localStorage.getItem("DBName")) ||
            "crmuseradmin1";
          headers.set("db", dbName);
          headers.set("Db", dbName);
          headers.set("Accept", "application/json");
          if (extraOptions?.skipAuth) return headers;
          if (typeof window !== "undefined") {
            const token =
              localStorage.getItem("token") ||
              localStorage.getItem("accesstoken") ||
              localStorage.getItem("access_token") ||
              "";
            if (token && token !== "null" && token !== "undefined") {
              headers.set("Authorization", `Bearer ${token}`);
            }
          }
          return headers;
        },
      })(args, api, extraOptions);
    };

    let result = await executeQuery(primaryHost);

    // Handle Token Expiration (401 Unauthorized)
    if (
      result.error &&
      result.error.status === 401 &&
      !extraOptions?.skipAuth
    ) {
      console.warn(
        "[baseApi] 401 Unauthorized detected. Attempting automatic token refresh...",
      );
      const newToken = await refreshAccessToken();
      if (newToken) {
        console.log(
          "[baseApi] Token refreshed successfully. Retrying request with new access token...",
        );
        result = await executeQuery(primaryHost);
      } else {
        console.warn(
          "[baseApi] Token refresh was not possible. Retaining local session without force-logout.",
        );
      }
    }

    return result;
  },
  tagTypes: [
    "User",
    "Profile",
    "Settings",
    "Items",
    "SuperAdmin",
    "Plans",
    "Subscriptions",
    "Accounts",
    "Invoices",
    "Payments",
    "InstanceRequests",
    "InstanceCreations",
    "AdditionalLicenses",
    "AddonSubscriptions",
    "AdditionalStorages",
    "RenewalDues",
    "CancelPlans",
    "Tasks",
    "TicketGroups",
    "Tickets",
    "ProductCategories",
    "ProductMasters",
    "ProductEditions",
    "ProductMenus",
    "CompanyDetails",
    "Roles",
    "StorageMaster",
    "UserMaster",
    "AddonMaster",
    "AddonProductCompatibility",
    "AddonCategories",
    "AddonPriceTemplates",
    "AddonPricing",
    "AddonDiscountCoupon",
    "AddonTieredPricing",
    "AddonPriceHistory",
    "SystemPreferences",
    "Dashboard",
    "TrialConfiguration",
    "LicenseEntitlements",
    "PurchaseActivations",
    "PurchaseInvoices",
    "PurchasePaymentTransactions",
    "ActivationQueueRequests",
    "ActivationRecords",
    "SubscriptionCoupons",
    "Notifications",
    "Approvals",
  ],
  endpoints: () => ({}),
});

// Backward compatibility alias
export const crmBaseApi = baseApi;
