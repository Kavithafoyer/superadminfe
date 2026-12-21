import { fetchFromApi } from '../apiClient';
import { normalizeApiUrl } from '../tenant';

async function fetchRootApi<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const host = normalizeApiUrl();
  const token = typeof window !== 'undefined' ? (localStorage.getItem('access_token') || localStorage.getItem('token') || '') : '';
  const headers = new Headers(options.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(`${host}/${path.replace(/^\/+/, '')}`, { ...options, headers });
  if (!res.ok) throw new Error(`API error (${res.status})`);
  const text = await res.text();
  try { return JSON.parse(text); } catch { return text as unknown as T; }
}

/**
 * Unified API client for all 10 Platform Configuration screens.
 * Uses fetchFromApi('superadmin/<Endpoint>/') which automatically prepends
 * `${host}/${tenant}/` and attaches Bearer token + db headers.
 */
export const platformConfigApi = {
  // 1. Custom Assets
  getCustomAssets: (params?: { Tenant_Id?: number | string; page?: number }) => {
    const qs = new URLSearchParams();
    if (params?.Tenant_Id !== undefined && params.Tenant_Id !== '') qs.set('Tenant_Id', String(params.Tenant_Id));
    if (params?.page) qs.set('page', String(params.page));
    const q = qs.toString();
    return fetchFromApi(`superadmin/CustomAssetList/${q ? `?${q}` : ''}`);
  },
  getCustomAssetsAll: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/CustomAssetwithoutpagination/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  searchCustomAssets: (search: string, tenantId?: number | string) =>
    fetchFromApi(`superadmin/CustomAssetSearch/?search=${encodeURIComponent(search)}${tenantId ? `&Tenant_Id=${tenantId}` : ''}`),
  filterCustomAssets: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/CustomAssetFilter/', { method: 'POST', body: JSON.stringify(payload) }),
  getCustomAssetCategoryCount: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/CustomAssetCategoryCount/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  createCustomAsset: (formData: FormData) =>
    fetchFromApi('superadmin/CustomAssetCRUD/', { method: 'POST', body: formData }),
  updateCustomAsset: (payload: FormData | Record<string, any>) =>
    fetchFromApi('superadmin/CustomAssetCRUD/', {
      method: 'PUT',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  deleteCustomAsset: (id: number | string) =>
    fetchFromApi(`superadmin/CustomAssetCRUD/?id=${id}`, { method: 'DELETE' }),
  bulkActionCustomAssets: (ids: (number | string)[], action: 'delete' | 'activate' | 'deactivate') =>
    fetchFromApi('superadmin/CustomAssetBulkAction/', {
      method: 'POST',
      body: JSON.stringify({ ids, action }),
    }),

  // 2. Branding & Appearance (Branding, Email, Login Portal, White Label)
  getBrandingSetting: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/BrandingSettingCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  saveBrandingSetting: (payload: FormData | Record<string, any>) =>
    fetchFromApi('superadmin/BrandingSettingCRUD/', {
      method: 'PATCH',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  resetBrandingSetting: (tab: 'branding' | 'email' | 'login_portal' | 'white_label' | 'all', tenantId?: number | string) =>
    fetchFromApi('superadmin/BrandingSettingReset/', {
      method: 'POST',
      body: JSON.stringify({ tab, Tenant_Id: tenantId ?? null }),
    }),

  // 3. Authentication
  getAuthenticationSetting: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/AuthenticationSettingCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  saveAuthenticationSetting: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/AuthenticationSettingCRUD/', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  resetAuthenticationSetting: (tenantId?: number | string) =>
    fetchFromApi('superadmin/AuthenticationSettingReset/', {
      method: 'POST',
      body: JSON.stringify({ Tenant_Id: tenantId ?? null }),
    }),

  // 4. Job Queues
  getJobQueues: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/JobQueueCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  getJobQueueMetrics: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/JobQueueMetrics/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  createJobQueue: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/JobQueueCRUD/', { method: 'POST', body: JSON.stringify(payload) }),
  updateJobQueue: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/JobQueueCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteJobQueue: (id: number | string) =>
    fetchFromApi(`superadmin/JobQueueCRUD/?id=${id}`, { method: 'DELETE' }),
  actionJobQueue: (id: number | string, action: 'pause' | 'resume' | 'idle') =>
    fetchFromApi('superadmin/JobQueueAction/', { method: 'POST', body: JSON.stringify({ id, action }) }),

  // 5. Background Workers
  getBackgroundWorkers: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/BackgroundWorkerCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  getBackgroundWorkerMetrics: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/BackgroundWorkerMetrics/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  createBackgroundWorker: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/BackgroundWorkerCRUD/', { method: 'POST', body: JSON.stringify(payload) }),
  updateBackgroundWorker: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/BackgroundWorkerCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteBackgroundWorker: (id: number | string) =>
    fetchFromApi(`superadmin/BackgroundWorkerCRUD/?id=${id}`, { method: 'DELETE' }),
  actionBackgroundWorker: (id: number | string, action: 'restart' | 'pause' | 'stop') =>
    fetchFromApi('superadmin/BackgroundWorkerAction/', { method: 'POST', body: JSON.stringify({ id, action }) }),

  // 6. Access Control
  getAccessControlOverview: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/AccessControlOverview/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  getAccessControlMatrix: (roleId: number | string, tenantId?: number | string) =>
    fetchFromApi(`superadmin/AccessControlMatrix/?Role_Id=${roleId}${tenantId ? `&Tenant_Id=${tenantId}` : ''}`),
  saveAccessControlMatrix: (payload: { Role_Id: number | string; Tenant_Id?: number | string | null; Matrix: any[] }) =>
    fetchFromApi('superadmin/AccessControlMatrix/', { method: 'POST', body: JSON.stringify(payload) }),
  createPermissionSet: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/PermissionSetCRUD/', { method: 'POST', body: JSON.stringify(payload) }),
  saveDataAccessRestriction: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/DataAccessRestrictionCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),

  // 7. Access Profiles
  getAccessProfiles: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/AccessProfileCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  getAccessProfileKPI: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/AccessProfileKPI/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  createAccessProfile: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/AccessProfileCRUD/', { method: 'POST', body: JSON.stringify(payload) }),
  updateAccessProfile: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/AccessProfileCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteAccessProfile: (id: number | string) =>
    fetchFromApi(`superadmin/AccessProfileCRUD/?id=${id}`, { method: 'DELETE' }),

  // 8. Feature Configuration
  getFeatureConfiguration: (params: { Tenant_Id?: number | string; Module_Name?: string; Feature_Name?: string }) => {
    const qs = new URLSearchParams();
    if (params.Tenant_Id !== undefined && params.Tenant_Id !== '') qs.set('Tenant_Id', String(params.Tenant_Id));
    if (params.Module_Name) qs.set('Module_Name', params.Module_Name);
    if (params.Feature_Name) qs.set('Feature_Name', params.Feature_Name);
    return fetchFromApi(`superadmin/FeatureConfigurationCRUD/?${qs.toString()}`);
  },
  createFeatureConfiguration: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/FeatureConfigurationCRUD/', { method: 'POST', body: JSON.stringify(payload) }),
  saveFeatureConfiguration: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/FeatureConfigurationCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteFeatureConfiguration: (id: number | string) =>
    fetchFromApi(`superadmin/FeatureConfigurationCRUD/?id=${id}`, { method: 'DELETE' }),
  getProductFeatures: (params?: { Product_Id?: number | string; Module_Id?: number | string }) => {
    const qs = new URLSearchParams();
    if (params?.Product_Id !== undefined && params.Product_Id !== '') qs.set('Product_Id', String(params.Product_Id));
    if (params?.Module_Id !== undefined && params.Module_Id !== '') qs.set('Module_Id', String(params.Module_Id));
    const q = qs.toString();
    return fetchFromApi(`superadmin/ProductFeaturelistwithoutpaginaton/${q ? `?${q}` : ''}`);
  },
  createProductFeature: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/ProductFeatureCRUD/', { method: 'POST', body: JSON.stringify(payload) }),
  deleteProductFeature: (id: number | string) =>
    fetchFromApi(`superadmin/ProductFeatureCRUD/?id=${id}`, { method: 'DELETE' }),
  createFeatureBusinessRule: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/FeatureBusinessRuleCRUD/', { method: 'POST', body: JSON.stringify(payload) }),
  deleteFeatureBusinessRule: (id: number | string) =>
    fetchFromApi(`superadmin/FeatureBusinessRuleCRUD/?id=${id}`, { method: 'DELETE' }),

  // 9. Platform Tenant (Add Tenant Wizard)
  getPlatformTenants: () => fetchFromApi('superadmin/PlatformTenantCRUD/'),
  createPlatformTenant: (payload: FormData | Record<string, any>) =>
    fetchFromApi('superadmin/PlatformTenantCRUD/', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  updatePlatformTenant: (payload: FormData | Record<string, any>) =>
    fetchFromApi('superadmin/PlatformTenantCRUD/', {
      method: 'PATCH',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  deletePlatformTenant: (id: number | string) =>
    fetchFromApi(`superadmin/PlatformTenantCRUD/?id=${id}`, { method: 'DELETE' }),
  checkPlatformTenantDomain: (domain: string) =>
    fetchFromApi(`superadmin/PlatformTenantDomainCheck/?domain=${encodeURIComponent(domain)}`),

  // 10. Audit & Monitoring
  getAuditMonitoringOverview: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/AuditMonitoringOverview/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  getSecurityAlerts: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/SecurityEventAlertCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  actionSecurityAlert: (id: number | string, action: 'investigate' | 'review' | 'resolve' | 'reopen') =>
    fetchFromApi('superadmin/SecurityEventAlertAction/', { method: 'POST', body: JSON.stringify({ id, action }) }),

  // 11. General Settings
  getGeneralSetting: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/GeneralSettingCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  saveGeneralSetting: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/GeneralSettingCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),

  // 11b. Organization Settings (existing CRMorganizationCRUD -> Userorganizationmaster)
  getOrganizationSetting: (tenantId?: number | string) =>
    fetchFromApi(`useradmin/CRMorganizationCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  saveOrganizationSetting: (payload: Record<string, any>) =>
    fetchFromApi('useradmin/CRMorganizationCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),

  // 12. Module Configuration
  getModuleMasters: async (params?: { Product_Id?: number | string; product?: string }) => {
    const qs = new URLSearchParams();
    if (params?.Product_Id !== undefined && params.Product_Id !== '') qs.set('Product_Id', String(params.Product_Id));
    if (params?.product) qs.set('product', params.product);
    const query = qs.toString();
    if (query) {
      return fetchFromApi(`superadmin/ModuleMasterlistwithoutpaginaton/?${query}`);
    }
    try {
      const prodsRes = await fetchFromApi('superadmin/ProductMasterCRUD/');
      const prods = Array.isArray(prodsRes) ? prodsRes : (prodsRes?.results || prodsRes?.data || []);
      const ids = prods.map((p: any) => p?.id).filter((id: any) => id != null);
      if (ids.length > 0) {
        const settled = await Promise.allSettled(
          ids.map((id: any) => fetchFromApi(`superadmin/ModuleMasterlistwithoutpaginaton/?Product_Id=${id}`))
        );
        const merged: any[] = [];
        for (const s of settled) {
          if (s.status === 'fulfilled') {
            const list = Array.isArray(s.value) ? s.value : (s.value?.results || s.value?.data || []);
            if (Array.isArray(list)) merged.push(...list);
          }
        }
        if (merged.length > 0) return merged;
      }
    } catch {
      // fall through to unfiltered call
    }
    return fetchFromApi('superadmin/ModuleMasterlistwithoutpaginaton/');
  },
  createModuleMaster: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/ModuleMasterCRUD/', { method: 'POST', body: JSON.stringify(payload) }),
  updateModuleMaster: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/ModuleMasterCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteModuleMaster: (id: number | string) =>
    fetchFromApi(`superadmin/ModuleMasterCRUD/?id=${id}`, { method: 'DELETE' }),

  // 13. Subscription & Plans
  getSubscriptionPlans: () => fetchFromApi('superadmin/planCRUD/'),
  createSubscriptionPlan: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/planCRUD/', { method: 'POST', body: JSON.stringify(payload) }),
  updateSubscriptionPlan: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/planCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteSubscriptionPlan: (id: number | string) =>
    fetchFromApi(`superadmin/planCRUD/?id=${id}`, { method: 'DELETE' }),

  // 14. User Access & Setup (Users & Roles)
  getUsersList: (tenantId?: number | string) =>
    fetchFromApi(`useradmin/UsersList/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  createUser: (payload: Record<string, any>) =>
    fetchFromApi('useradmin/UserCRUD/', { method: 'POST', body: JSON.stringify(payload) }),
  updateUser: (payload: Record<string, any>) =>
    fetchFromApi('useradmin/UserCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteUser: (id: number | string) =>
    fetchFromApi(`useradmin/UserCRUD/?id=${id}`, { method: 'DELETE' }),
  getRolesMaster: (tenantId?: number | string) =>
    fetchFromApi(`auth/RoleMasterWithoutPagination/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  createRoleMaster: (payload: Record<string, any>) =>
    fetchFromApi('auth/RoleMasterCRUD/', { method: 'POST', body: JSON.stringify(payload) }),
  updateRoleMaster: (payload: Record<string, any>) =>
    fetchFromApi('auth/RoleMasterCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteRoleMaster: (id: number | string) =>
    fetchFromApi(`auth/RoleMasterCRUD/?id=${id}`, { method: 'DELETE' }),

  // 15. Data & Retention
  getRetentionSettings: () => fetchFromApi('tenant-management/retention-settings/'),
  createRetentionSetting: (payload: Record<string, any>) =>
    fetchFromApi('tenant-management/retention-settings/', { method: 'POST', body: JSON.stringify(payload) }),

  // 16. Notification Setting (Events & Triggers)
  getNotificationEvents: () => fetchRootApi('api/sa/notifications/events/'),
  createNotificationEvent: (payload: Record<string, any>) =>
    fetchRootApi('api/sa/notifications/events/', { method: 'POST', body: JSON.stringify(payload) }),
  updateNotificationEvent: (id: number | string, payload: Record<string, any>) =>
    fetchRootApi(`api/sa/notifications/events/${id}/`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteNotificationEvent: (id: number | string) =>
    fetchRootApi(`api/sa/notifications/events/${id}/`, { method: 'DELETE' }),
  getNotificationFeed: () => fetchRootApi('api/sa/notifications/feed/'),

  // 17. General Security, Session & Access, Data Protection, Compliance
  getGeneralSecuritySetting: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/GeneralSecuritySettingCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  saveGeneralSecuritySetting: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/GeneralSecuritySettingCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),
  getSessionAccessSetting: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/SessionAccessSettingCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  saveSessionAccessSetting: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/SessionAccessSettingCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),
  getDataProtectionSetting: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/DataProtectionSettingCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  saveDataProtectionSetting: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/DataProtectionSettingCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),
  getComplianceSetting: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/ComplianceSettingCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  saveComplianceSetting: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/ComplianceSettingCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),

  // 18. System Parameters
  getSystemParameterSetting: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/SystemParameterCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  saveSystemParameterSetting: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/SystemParameterCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),

  // 19. Scheduler Jobs, Job History, Failed Jobs, Job Alerts
  getScheduledJobs: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/ScheduledJobCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  createScheduledJob: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/ScheduledJobCRUD/', { method: 'POST', body: JSON.stringify(payload) }),
  updateScheduledJob: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/ScheduledJobCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteScheduledJob: (id: number | string) =>
    fetchFromApi(`superadmin/ScheduledJobCRUD/?id=${id}`, { method: 'DELETE' }),
  actionScheduledJob: (id: number | string, action: 'enable' | 'disable' | 'run_now') =>
    fetchFromApi('superadmin/ScheduledJobAction/', { method: 'POST', body: JSON.stringify({ id, action }) }),

  getJobHistory: (statusFilter?: string, tenantId?: number | string) => {
    const qs = new URLSearchParams();
    if (statusFilter) qs.set('status', statusFilter);
    if (tenantId) qs.set('Tenant_Id', String(tenantId));
    const q = qs.toString();
    return fetchFromApi(`superadmin/JobHistoryCRUD/${q ? `?${q}` : ''}`);
  },
  actionJobHistory: (id: number | string, action: 'retry' | 'recover') =>
    fetchFromApi('superadmin/JobHistoryAction/', { method: 'POST', body: JSON.stringify({ id, action }) }),

  getJobAlerts: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/JobAlertCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  actionJobAlert: (id: number | string, action: 'acknowledge' | 'resolve' | 'reopen') =>
    fetchFromApi('superadmin/JobAlertAction/', { method: 'POST', body: JSON.stringify({ id, action }) }),
};
