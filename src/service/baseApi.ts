import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { refreshAccessToken } from "./tokenRefresh";
import { getTenantName, normalizeApiUrl } from "./tenant";
export { getTenantName, normalizeApiUrl } from "./tenant";

/**
 * Base RTK Query API slice for the application.
 * Follows the pattern: [main backend url] / [tenant] / [backend path] / [endpoint]
 * e.g. http://127.0.0.1:8001/pegatto_superadmin/superadmin/SubscriptionInsightsAPI/
 */
export const baseApi = createApi({
  reducerPath: "baseApi",
  baseQuery: async (args, api, extraOptions?: { skipAuth?: boolean; skipHostFallback?: boolean }) => {
    const tenantName = getTenantName() || "pegatto_superadmin";
    const primaryHost = normalizeApiUrl();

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
      })(args, api, extraOptions ?? {});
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
    "AccessGroups",
    "Roles",
    "ProductAdminAccess",
    "PartnerAdminAccess",
    "SuperAdminMenu",
    "LoginSecurity",
    "AccessReviews",
    "Items",
    "SuperAdmin",
    "Plans",
    "Subscriptions",
    "Accounts",
    "CustomerMailHistory",
    "CommTemplate",
    "Invoices",
    "Payments",
    "AdditionalLicenses",
    "AddonSubscriptions",
    "AdditionalStorages",
    "RenewalDues",
    "CancelPlans",
    "Tasks",
    "TicketGroups",
    "Tickets",
    "SupportTeams",
    "TicketWorkflows",
    "TicketWorkflowSteps",
    "TicketAssignmentRules",
    "TicketEscalationRules",
    "TicketAssignmentHistory",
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
    "NotificationEvents",
    "NotificationWorkflows",
    "NotificationConditions",
    "NotificationRecipients",
    "NotificationTemplates",
    "SLAPolicies",
    "SLAEscalationLevels",
    "TaskDefaults",
    "AutoTaskRules",
    "AssignmentRules",
    "ApprovalRules",
    "ApprovalLevels",
    "WorkflowTemplates",
    "WorkflowStages",
    "Approvals",
    "TenantApplications",
    "TenantOnboardings",
    "TenantLifecycles",
    "TenantQuotas",
    "TenantSuspensions",
    "TenantExportDeletion",
    "TenantRetention",
    "TenantPolicies",
    "TenantSummary",
    "FoyertechCmsSchemas",
    "FoyertechCmsPages",
    "FoyertechCmsServices",
    "FoyertechCmsIndustries",
    "FoyertechCmsMedia",
    "FoyertechCmsEmailConfigs",
    "Leads",
    "DemoRequests",
    "FoyertechCmsEmailSettings",
    "PegattoCmsMedia",
    "PegattoCmsAuthors",
    "PegattoCmsCategories",
    "PegattoCmsTags",
    "PegattoCmsPosts",
    "PegattoCmsLandingPages",
    "PegattoCmsProductDemos",
    "PegattoCmsComments",
    "PegattoCmsNewsletter",
    "PegattoCmsAssessmentTemplates",
    "PegattoCmsAssessmentSubmissions",
    "PegattoCmsEmailConfigs",
    "PegattoCmsEmailSettings",
    "PegattoCmsSchemas",
    "PegattoCmsPages",
    "PegattoCmsProductPages",
    "InstanceRequests",
    "InstanceCreations",
    "AdminActivityLogs",
  ],
  endpoints: () => ({}),
});

// Backward compatibility alias
export const crmBaseApi = baseApi;
