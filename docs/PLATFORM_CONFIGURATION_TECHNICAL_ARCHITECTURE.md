# Platform Configuration — Technical Architecture, Frontend, Backend & DB Specification

**Scope:**  
- **SuperAdmin Frontend**: `d:\Shajitha\FRONTEND\SUPERADMINLATESTGITCLONE\superadminfe` (Next.js 16 + TypeScript + RTK Query / `fetchFromApi`)  
- **SuperAdmin Backend**: `https://127.0.0.1:8000/pegatto_superadmin/` (Django 4.0.5 + Django REST Framework + PostgreSQL + Celery/Redis)  
- **Tenant CRM Frontend**: `D:\Shajitha\FRONTEND\PEGATTO_IT\nextjs-itcrm` (Next.js + `PlatformConfigProvider`)

---

## 1. End-to-End System Architecture

```mermaid
flowchart TB
    subgraph SA["SuperAdmin Frontend (superadminfe)"]
        NAV["Navigation.tsx (15 Platform Config Items)"]
        HOOK["usePlatformTenants() (Global NULL vs Tenant_Id)"]
        API_CLIENT["platformConfigApi.ts / superAdminService.ts / notificationsApi.ts"]
    end

    subgraph BE["Django REST Backend (pegatto_superadmin)"]
        URLS["CRMSuperAdmin/urls.py & CRMUserAdmin/urls.py"]
        BASE["_BaseTenantConfigCRUD & _BaseListCRUD"]
        RUNTIME["TenantRuntimeConfig (Public GET, Global + Tenant Deep-Merge)"]
        CELERY["Celery + Redis + psutil"]
    end

    subgraph DB["PostgreSQL"]
        PG[("22+ Platform Config Tables<br/>TenantLifecycleProfile, GeneralSetting,<br/>BrandingSetting, SystemParameterSetting, etc.")]
    end

    subgraph TENANT["Tenant CRM (nextjs-itcrm / cbs.localhost:3008)"]
        PROV["providers.tsx -> PlatformConfigProvider"]
        CTX["PlatformConfigContext.tsx (CSS, Title, Auto-Logout, isModuleEnabled, isFeatureEnabled, planConfig)"]
        TUI["login/page.tsx, Navigation.tsx, Header.tsx, Footer.tsx"]
    end

    NAV --> HOOK --> API_CLIENT -->|JWT Bearer| URLS
    URLS --> BASE --> PG
    URLS --> CELERY
    PROV -->|GET TenantRuntimeConfig/?tenant_code=cbs| RUNTIME --> PG
    RUNTIME -->|200 OK Merged JSON| CTX --> TUI
```

---

## 2. Frontend Architecture

### 2.1 SuperAdmin Tenant Context (`src/hooks/usePlatformTenants.ts`)
- Fetches active tenants from `superadmin/PlatformTenantCRUD/` / `PlatformTenantList/`.
- Exposes `{ tenants, selectedTenant, setSelectedTenant }`:
  - `"ALL"` → maps to `Tenant_Id = null` (**All Tenants (Global Default)**).
  - `"<id>"` (e.g. `"62"` for `cbs`) → maps to `Tenant_Id = <id>`.

### 2.2 API Clients
- **`src/service/api/platformConfigApi.ts`**: Wraps `fetchFromApi` against `${host}/${tenant}/` with JWT Bearer token and DB headers for all Platform Configuration CRUD endpoints.
- **`src/service/api/superAdminService.ts`**: RTK Query service for `ProductMasterCRUD`, `planCRUD`, `PlatformTenant*`, `retention-settings`, etc.
- **`src/service/api/notificationsApi.ts`**: RTK Query service for `/api/sa/notifications/*` (`events/`, `workflows/`, `templates/`, `conditions/`, `recipients/`).

### 2.3 Tenant CRM Runtime Architecture (`nextjs-itcrm`)
- **`src/store/providers.tsx`**: Wraps the entire app in `<PlatformConfigProvider>`.
- **`src/store/PlatformConfigContext.tsx`**:
  - Resolves `tenantCode` from `NEXT_PUBLIC_TENANT` (`.env.local`: `cbs`), `localStorage`, or subdomain.
  - Calls `GET https://127.0.0.1:8000/pegatto_superadmin/superadmin/TenantRuntimeConfig/?tenant_code=<tenantCode>`.
  - Applies CSS variables (`--primary-custom`, theme, font, rounded corners, custom CSS) and `document.title` (`Branding_Platform_Name` / `White_Label_Platform_Name`).
  - Enforces inactivity auto-logout (`general.Config_JSON.idleTimeout` / `session_access.Config_JSON`).
  - Exposes:
    - `isModuleEnabled(moduleName)`: checks `system_parameters.Config_JSON.module_overrides` (`status === 'Inactive'` or `showInMainMenu === false` → `false`) and `tenant.Module_Access`.
    - `isFeatureEnabled(featureName)`: checks `features[].Is_Enabled`.
    - `notificationsConfig`: `system_parameters.Config_JSON.notifications`.
    - `planConfig`: `system_parameters.Config_JSON.plan_config`.
- **UI Consumers**:
  - `src/app/login/page.tsx`: Left hero & right card (`brandTitle`, `brandTagline`, `logoUrl`, `showForgotPassword`, `allowRememberMe`, footer).
  - `src/components/layout/Navigation.tsx`: Filters menu items using `isModuleEnabled` / `isFeatureEnabled`, renders `footerText`.
  - `src/components/layout/Header.tsx` & `Footer.tsx`: Renders `logoUrl`, `platformName`, `footerText`.

---

## 3. Backend Patterns & Inheritance Logic

### 3.1 `_BaseTenantConfigCRUD`
Used by `GeneralSettingCRUD`, `GeneralSecuritySettingCRUD`, `SessionAccessSettingCRUD`, `DataProtectionSettingCRUD`, `ComplianceSettingCRUD`, `SystemParameterCRUD`:
- **Normalization**: `None`, `""`, `"global"`, `"null"` → `Tenant_Id = None` (Global Default). Integer strings → `Tenant_Id = int(val)`.
- **`GET`**: Filters `Tenant_Id=<id>, Is_Deleted=False` and auto-creates a default row if absent.
- **`POST / PATCH / PUT`**: Partial updates validated by DRF `ModelSerializer`; sets `Updated_By = request.user.id`; returns `200 OK` or `400 Bad Request` (`ser.errors`).

### 3.2 `_BaseListCRUD`
Used by `ScheduledJobCRUD`, `JobHistoryCRUD`, `JobAlertCRUD`:
- `GET` filters `Is_Deleted=False` (+ optional `Tenant_Id`, `status`), `POST` creates, `PATCH/PUT` updates, `DELETE` soft-deletes (`Is_Deleted=True`).

### 3.3 `TenantRuntimeConfig` Merge Algorithm (`GET`, Public)
1. Resolves `TenantLifecycleProfile` by `tenant_code`, `Domain_URL`, or `Tenant_Name`.
2. Loads Global Default (`Tenant_Id IS NULL`) and Tenant Override (`Tenant_Id = tenant.id`).
3. Overlays non-null/non-empty tenant fields onto Global base, and deep-merges `Config_JSON` (`{...global_json, ...tenant_json}`).

---

## 4. Sub-Module Technical Reference (Pages, APIs, DB Tables, Fields, Validations & Payloads)

| # | Sub-Module | Frontend Screen(s) | Endpoint(s) & Methods | DB Table(s) & Key Fields | Validations / Rules |
|---|---|---|---|---|---|
| 1 | **Platform Overview** | `PlatformOverviewScreen` (`/platform-configuration`) | Calls live list/KPI GETs across modules | Aggregates counts from `ModuleMaster`, `TenantLifecycleProfile`, `Users`, `FeatureConfiguration`, `BackgroundWorkerConfig`, `JobQueueConfig` | Read-only live counts |
| 2 | **General Settings** | `GeneralSettingsScreen.tsx` (`/general-settings`) | `GET/POST/PATCH` `superadmin/GeneralSettingCRUD/` | `GeneralSetting`: `id`, `Tenant_Id` (nullable, indexed), `Platform_Name` (150), `Platform_URL` (255), `Default_Language`, `Default_Time_Zone`, `Date_Format`, `Time_Format`, `Currency`, `Week_Start_Day`, `Config_JSON` (JSONField), `Is_Deleted` | DRF partial serializer validation; `Tenant_Id` normalized |
| 3 | **Organization Settings** | `OrganizationSettingsScreen` (`/settings-master/organization-settings`) | `GET/POST/PATCH/DELETE` `useradmin/CRMorganizationCRUD/` | `Userorganizationmaster`: `id`, `Tenant_Id`, `Organization_Id` (`ORG...` unique), `Organization_Name`, `Short_Name`, `Organization_Type`, `Industry`, `Website`, `Organization_Mail`, `Phone`, `Time_Zone`, `Language`, `Currencies`, `Registered_Address`, `Communication_Address_Text`, `Same_As_Registered`, `Logo_Data`, `Banner_Data`, `CIN`, `Organization_GST`, `PAN`, `TAN`, `Preferences_JSON`, `Config_JSON`, `Status` | Email regex, URL format, image size ≤ 1 MB, non-empty `Organization_Name` |
| 4 | **Tenant Settings** | `TenantSettingsScreen.tsx`, `AddTenantWizard.tsx` (`/tenant-management/*`) | `GET/POST/PATCH/DELETE` `superadmin/PlatformTenantCRUD/`, `GET` `PlatformTenantDomainCheck/?domain=`, `tenant-management/retention-settings/` | `TenantLifecycleProfile`: `id`, `Tenant_Code`, `Tenant_Name`, `Domain_URL`, `Industry_Edition`, `Plan_Name`, `Status`, `Current_Step`, `Module_Access` (JSON), `Admin_Name`, `Admin_Email`, `Admin_Mobile` | Domain & tenant code uniqueness check; auto-syncs `BrandingSetting` (`_sync_branding`) |
| 5 | **Module Configuration** | `ModuleConfigurationScreen.tsx`, `CreateModuleWizard.tsx` (`/module-configuration*`) | `GET` `ModuleMasterlistwithoutpaginaton/`, `POST/PATCH/DELETE` `ModuleMasterCRUD/`, `GET` `ProductFeaturelistwithoutpaginaton/`, `GET` `RoleMasterWithoutPagination/`, `GET/PATCH` `SystemParameterCRUD/` | `ModuleMaster` (`id`, `Module_name`, `Module_Code`, `Description`, `Product_Id`, `Is_Active`) + `SystemParameterSetting.Config_JSON.module_overrides` | Non-empty `Module_name` / `Module_Code`; Global updates `ModuleMaster` + global `module_overrides`; Tenant updates tenant `module_overrides` |
| 6 | **Feature Configuration** | `FeatureConfigurationScreen.tsx` (`/feature-configuration`) | `GET/POST/PATCH` `FeatureConfigurationCRUD/`, `POST/DELETE` `FeatureBusinessRuleCRUD/`, `GET` `FeatureConfigurationSummary/` | `FeatureConfiguration` (`Tenant_Id`, `Module` FK, `Feature` FK, `Is_Enabled`, `Is_Draft`, `Feature_Dependency_*`, `Conditional_Visibility_*`, `Field_Level_Access_*`, `Data_Scoping_*`, `Automation_Workflow_*`, `Role_Access`, `User_Access`, `Data_Access_Ownership`) + `FeatureBusinessRule` | Nested `Business_Rules` soft-deletes old rows and inserts active rules |
| 7 | **Plan Configuration** | `SubscriptionPlansConfigScreen.tsx`, `CreatePlanWizard.tsx` (`/subscription-plans*`) | `GET/POST/PATCH/DELETE` `superadmin/planCRUD/`, `GET/PATCH` `SystemParameterCRUD/` | Plan table (`id`, `Plan_Id`, `Plan_Name`, `Description`, `Planmonth_price`, `Planyear_price`, `Plan_per_month`, `Plan_per_year`, `Trialperiod`, `Is_Active_Flg`) + `SystemParameterSetting.Config_JSON.plan_config` (`active_plan_id`, `plan_overrides`) | Non-empty plan name/code; numeric limits/price; Global updates `planCRUD` + global `plan_config`; Tenant updates tenant `plan_config` |
| 8 | **User Access & Setup** | `UserAccessSetupScreen.tsx` (`/user-access-setup/*`) | `UsersList/`, `UserCRUD/`, `RoleMasterWithoutPagination/`, `RoleMasterCRUD/`, `AccessControlMatrix/`, `AccessProfileCRUD/`, `AccessProfileKPI/`, `SystemParameterCRUD/` | `AUTH_USER_MODEL`, `RoleMaster`, `AccessProfile` (`Tenant_Id`, `Profile_Name`, `Module_Feature_Access`, `Data_Access`, `Other_Settings`, `Assigned_Users`), `PermissionSet`, `DataAccessRestriction`, `SystemParameterSetting` (`user_onboarding_defaults`) | All 4 tabs filtered & saved per top-right `Tenant_Id` |
| 9 | **Branding & UI** | `BrandingUiScreen.tsx`, `CustomAssetsScreen.tsx` (`/branding-ui/*`) | `GET/PATCH` `BrandingSettingCRUD/`, `POST` `BrandingSettingReset/`, `CustomAssetCRUD/`, `CustomAssetwithoutpagination/` | `BrandingSetting` (`Tenant_Id` unique, 15 `Branding_*`, 17 `Email_*`, 21 `Login_Portal_*`, 23 `White_Label_*`, 9 `CustomAsset` FKs) + `CustomAsset` (`Asset_Category`, `Asset_Name`, `Asset_File`, `Asset_Width_In_Px`, `Asset_Height_In_Px`, `Asset_Version`) | PIL extracts image dimensions/MIME/size; `Asset_Version` increments on replacement |
| 10 | **Notification Setting** | `NotificationSettingScreen.tsx`, `CreateEventWizard.tsx` (`/notification-setting*`) | `SystemParameterCRUD/` (`Config_JSON.notifications`), `api/sa/notifications/events/`, `workflows/`, `templates/`, `conditions/`, `recipients/` | `SystemParameterSetting.Config_JSON.notifications` (channels, delivery rules, `activityLogs`) + Notification Event/Workflow/Template tables | Appends audit entry to `activityLogs` on save; scoped by `Tenant_Id` |
| 11 | **Integration Management** | `IntegrationShared.tsx` + `/integrations/*` *(other developer)* | Integration endpoints + `SystemParameterCRUD/` | Provider configs, SMS providers, gateways, API keys/webhooks, integration logs | Uses `usePlatformTenants()` for Global + Tenant scoping |
| 12 | **Data & Retention** | `DataRetentionPolicyScreen.tsx`, `CreateRetentionRuleWizard.tsx` (`/data-retention-policy*`) | `GET/PATCH` `superadmin/SystemParameterCRUD/` | `SystemParameterSetting.Config_JSON`: `data_retention_policy` & `data_retention_rules[]` | Persisted per `Tenant_Id` or Global Default |
| 13 | **Security & Compliance** | 7 screens (`/general-security` .. `/audit-monitoring`) | `GeneralSecuritySettingCRUD/`, `AuthenticationSettingCRUD/`, `AuthenticationSettingReset/`, `AccessControlOverview/`, `AccessControlMatrix/`, `SessionAccessSettingCRUD/`, `DataProtectionSettingCRUD/`, `ComplianceSettingCRUD/`, `AuditMonitoringOverview/`, `SecurityEventAlertCRUD/`, `SecurityEventAlertAction/` | `GeneralSecuritySetting`, `AuthenticationSetting` (`Tenant_Id` unique), `SessionAccessSetting`, `DataProtectionSetting`, `ComplianceSetting`, `SecurityEventAlert` | Alert state machine (`Investigating`, `Reviewed`, `Resolved`, `Open`); `Tenant_Id` scoped |
| 14 | **System Parameters** | `SystemParametersScreen.tsx` (`/system-parameters`) | `GET/POST/PATCH` `superadmin/SystemParameterCRUD/` | `SystemParameterSetting` (`id`, `Tenant_Id`, `Config_JSON` with numbering rules & key-value params) | JSON schema & prefix/format validation |
| 15 | **Scheduler & Jobs** | `SchedulerShell.tsx` + 6 screens (`/scheduler-jobs` .. `/job-alerts`) | `ScheduledJobCRUD/`, `ScheduledJobAction/`, `BackgroundWorkerCRUD/`, `BackgroundWorkerAction/`, `BackgroundWorkerMetrics/`, `JobQueueCRUD/`, `JobQueueAction/`, `JobQueueMetrics/`, `JobHistoryCRUD/`, `JobHistoryAction/`, `JobAlertCRUD/`, `JobAlertAction/` | `ScheduledJob`, `BackgroundWorkerConfig`, `JobQueueConfig`, `JobExecutionHistory`, `JobAlert` | Live Celery/Redis/`psutil` metrics; action state transitions (`run_now`, `pause`, `resume`, `retry`, `acknowledge`, `resolve`) |

---

## 5. Sample API Payloads & Responses

### 5.1 Save System Parameter / Module / Plan Override (`PATCH superadmin/SystemParameterCRUD/`)
**Request Payload:**
```json
{
  "Tenant_Id": 62,
  "Config_JSON": {
    "module_overrides": {
      "1": {
        "name": "Lead Management",
        "status": "Active",
        "showInMainMenu": true,
        "selectedFeatures": ["Add Lead", "Edit Lead"]
      }
    },
    "plan_config": {
      "active_plan_id": "2",
      "active_plan_name": "CRM IT Enterprise Plan",
      "is_draft": false
    }
  }
}
```
**Response (`200 OK`):**
```json
{
  "id": 2,
  "Tenant_Id": 62,
  "Config_JSON": { "...": "persisted JSON" },
  "Is_Deleted": false,
  "Updated_Date": "2026-12-21T10:00:00+05:30"
}
```

### 5.2 Tenant Runtime Fetch (`GET superadmin/TenantRuntimeConfig/?tenant_code=cbs`)
**Response (`200 OK`):**
```json
{
  "tenant": { "id": 62, "Tenant_Code": "TEN000000008", "Tenant_Name": "cbs", "Plan_Name": "CRM IT Enterprise Plan", "Status": "Active" },
  "branding": { "Tenant_Id": 62, "Branding_Platform_Name": "CBS IT Portal", "Login_Portal_Title": "Pegatto Business Suite" },
  "general": { "Tenant_Id": 62, "Platform_Name": "CBS IT Workspace", "Config_JSON": { "idleTimeout": 20, "rememberMe": true } },
  "organization": { "Tenant_Id": 62, "Organization_Name": "Foyer Technology Pvt. Ltd." },
  "features": [ { "Module_Name": "Education", "Feature_Name": "Lead Management", "Is_Enabled": true } ],
  "system_parameters": { "Tenant_Id": 62, "Config_JSON": { "notifications": {}, "data_retention_rules": [], "module_overrides": {}, "plan_config": {} } },
  "custom_assets": [ { "Asset_Category": "Logos", "Asset_File": "/media/platform-logo_2ohhyNJ.png" } ]
}
```
