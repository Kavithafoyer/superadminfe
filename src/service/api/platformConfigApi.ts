import { fetchFromApi } from '../apiClient';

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
  saveFeatureConfiguration: (payload: Record<string, any>) =>
    fetchFromApi('superadmin/FeatureConfigurationCRUD/', { method: 'PATCH', body: JSON.stringify(payload) }),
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
  checkPlatformTenantDomain: (domain: string) =>
    fetchFromApi(`superadmin/PlatformTenantDomainCheck/?domain=${encodeURIComponent(domain)}`),

  // 10. Audit & Monitoring
  getAuditMonitoringOverview: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/AuditMonitoringOverview/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  getSecurityAlerts: (tenantId?: number | string) =>
    fetchFromApi(`superadmin/SecurityEventAlertCRUD/${tenantId ? `?Tenant_Id=${tenantId}` : ''}`),
  actionSecurityAlert: (id: number | string, action: 'investigate' | 'review' | 'resolve' | 'reopen') =>
    fetchFromApi('superadmin/SecurityEventAlertAction/', { method: 'POST', body: JSON.stringify({ id, action }) }),
};
