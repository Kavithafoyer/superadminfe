# Software Requirements Specification (SRS)
## Platform Configuration — Frontend (`superadminfe`)

**Document Version:** 1.0  
**Date:** 2026-12-16  
**Application:** Pegatto SuperAdmin Frontend (`Next.js 16` / React / TypeScript)  
**Scope:** Platform Configuration Module & Sub-Modules (14 Modules, 35+ Routes)

---

## 1. System Overview & Frontend Architecture

The **Platform Configuration** module in `superadminfe` is the central control plane for managing global platform defaults and per-tenant overrides across all Pegatto products. Every configuration screen follows a unified tenant-aware pattern:
- **Global Default (`Tenant_Id = null`)**: Applies to all tenants unless overridden.
- **Tenant Override (`Tenant_Id = <id>`)**: Applies only to the selected tenant (e.g., `cbs`, `demo`, `school`).

### 1.1 Frontend Architecture Diagram

```mermaid
flowchart TB
    UI["Next.js App Router Pages<br/>(src/app/(authenticated)/...)"]
    NAV["Sidebar Navigation<br/>(src/components/layout/Navigation.tsx)"]
    HOOK["Tenant Scope Hook<br/>(usePlatformTenants.ts)"]
    COMPS["Feature Screen Components<br/>(14 Platform Config Modules)"]
    API["Service Layer<br/>(src/service/api/platformConfigApi.ts)"]
    CLIENT["HTTP Client<br/>(src/service/apiClient.ts)"]
    FETCH_TENANT["fetchFromApi()<br/>${host}/${tenant}/..."]
    FETCH_ROOT["fetchRootApi()<br/>${host}/..."]
    BACKEND["Django REST Backend<br/>(https://127.0.0.1:8000)"]

    NAV --> UI
    UI --> COMPS
    HOOK --> COMPS
    COMPS --> API
    API --> CLIENT
    CLIENT --> FETCH_TENANT --> BACKEND
    CLIENT --> FETCH_ROOT --> BACKEND
```

### 1.2 Navigation & Sub-Module Hierarchy

```mermaid
flowchart LR
    ROOT["Platform Configuration<br/>/platform-configuration"]
    ROOT --> M1["1. Platform Overview<br/>/platform-configuration"]
    ROOT --> M2["2. General Settings<br/>/general-settings"]
    ROOT --> M3["3. Organization Settings<br/>/settings-master/organization-settings"]
    ROOT --> M4["4. Tenant Settings<br/>/tenant-settings, /add"]
    ROOT --> M5["5. Module Configuration<br/>/module-configuration, /create"]
    ROOT --> M6["6. Feature Configuration<br/>/feature-configuration"]
    ROOT --> M7["7. User Access & Setup<br/>/user-access-setup/*"]
    ROOT --> M8["8. Subscription & Plans<br/>/subscription-plans, /create"]
    ROOT --> M9["9. Branding & UI<br/>/branding-ui/*"]
    ROOT --> M10["10. Data & Retention<br/>/data-retention-policy, /create-rule"]
    ROOT --> M11["11. Notification Setting<br/>/notification-setting, /create-event"]
    ROOT --> M12["12. Security & Compliance<br/>7 Sub-Pages"]
    ROOT --> M13["13. System Parameters<br/>/system-parameters"]
    ROOT --> M14["14. Scheduler & Jobs<br/>6 Sub-Pages"]
```

### 1.3 Shared Frontend Patterns & Business Logic

1. **Tenant Scope Resolution (`src/hooks/usePlatformTenants.ts`)**:
   - Fetches live tenants from `GET superadmin/PlatformTenantCRUD/`.
   - Prepends `"All Tenants (Global Default)"` (`selectedTenantId = null`).
   - Selecting a specific tenant sets `selectedTenantId` to that tenant's numeric `id`, which is passed as `?Tenant_Id=<id>` on `GET` and `Tenant_Id: <id>` in `PATCH`/`POST` bodies.
2. **Typeable Dropdowns (`EditableSelect` / `EditableComboSelect`)**:
   - Used in **General Settings** and **Organization Settings** so admins can either click the chevron to pick from predefined options or type custom values directly.
3. **API Transport (`src/service/api/platformConfigApi.ts`)**:
   - `fetchFromApi(endpoint, options)` prefixes `${host}/${tenant}/` (used by `superadmin/`, `useradmin/`, `auth/`, `tenant-management/`).
   - `fetchRootApi(endpoint, options)` prefixes `${host}/` (used by `api/sa/notifications/events/`).

---

## 2. Module-by-Module Specification

---

### Module 1: Platform Overview
- **Route**: `/platform-configuration`
- **Component**: `src/components/platform-configuration/PlatformConfigurationHub.tsx` (`PlatformConfigurationHub`)
- **Business Flow**:
  1. On mount, calls 10 backend endpoints in parallel via `Promise.allSettled`.
  2. Computes 6 live KPI cards (`Configured Modules`, `Active Tenants`, `Active Users`, `Enabled Features`, `Workers & Queues`, `System Health`).
  3. Computes overall **Configuration Status %** across 8 readiness checks (`Module Configuration`, `Tenant Settings`, `Users`, `Access Profiles`, `Feature Configuration`, `General Settings`, `Data & Retention`, `Notification Settings`).
  4. Clicking **View Details** opens the **Configuration Status Details** modal showing live DB counts and direct **Open** links to each module.

```mermaid
flowchart LR
    LOAD["Page Mount / Refresh"] --> PARALLEL["Promise.allSettled(10 APIs)"]
    PARALLEL --> KPI["Compute 6 KPI Cards"]
    PARALLEL --> CHECKS["Evaluate 8 Readiness Checks"]
    CHECKS --> PCT["Donut % = Configured / 8 * 100"]
    PCT --> MODAL["View Details Modal<br/>(Live DB Counts + Open Links)"]
```

- **APIs Called**:
  - `getPlatformTenants()` → `GET superadmin/PlatformTenantCRUD/`
  - `getAccessProfiles()` → `GET superadmin/AccessProfileCRUD/`
  - `getBackgroundWorkers()` → `GET superadmin/BackgroundWorkerCRUD/`
  - `getJobQueues()` → `GET superadmin/JobQueueCRUD/`
  - `getModuleMasters()` → `GET superadmin/ModuleMasterlistwithoutpaginaton/`
  - `getUsersList()` → `GET useradmin/UsersList/`
  - `getFeatureConfiguration({})` → `GET superadmin/FeatureConfigurationCRUD/`
  - `getGeneralSetting()` → `GET superadmin/GeneralSettingCRUD/`
  - `getRetentionSettings()` → `GET tenant-management/retention-settings/`
  - `getNotificationEvents()` → `GET api/sa/notifications/events/`

---

### Module 2: General Settings
- **Route**: `/general-settings`
- **Component**: `src/components/general-settings/GeneralSettingsScreen.tsx` (`GeneralSettingsScreen`)
- **Business Flow**:
  - Loads global or tenant-specific `GeneralSetting` record on mount / tenant change.
  - Hydrates scalar fields + `Config_JSON` toggles/timeouts.
  - Summary pills dynamically reflect `apiStatus`, `defaultTimeZone`, `defaultLanguage`, `dateFormat` (prefix before ` (`), `currency`, and `weekStartDay`.
  - **Last Updated** displays `Updated_Date` from DB (or `"—"` while loading).
- **Fields & Controls**:
  - **General Platform Settings**: `platformName` (text), `platformUrl` (text), `defaultLanguage` (`EditableSelect`), `defaultTimeZone` (`EditableSelect`), `dateFormat` (`EditableSelect`), `timeFormat` (`EditableSelect`), `currency` (`EditableSelect`), `weekStartDay` (`EditableSelect`), `enableMultiTenant` (toggle), `enableSelfRegistration` (toggle).
  - **Platform Preferences**: `enableLocalization`, `allowUserProfileCustomization`, `enableThemes`, `showProductAnnouncements`, `enableAutoUpdates` (all boolean toggles).
  - **Session & Access**: `sessionTimeout` (number, default `30`), `idleTimeout` (number, default `15`), `rememberMe` (toggle), `allowConcurrentSessions` (toggle), `forcePasswordChange` (toggle), `forcePasswordDays` (number, default `90`).
- **Validation**:
  - Numeric fallbacks prevent `NaN` (`Number(val) || default`).
- **API & Sample Payload**:
  - `GET superadmin/GeneralSettingCRUD/?Tenant_Id=<id>`
  - `PATCH superadmin/GeneralSettingCRUD/`
  ```json
  {
    "id": 1,
    "Tenant_Id": null,
    "Platform_Name": "Pegatto",
    "Platform_URL": "https://app.pegatto.in",
    "Default_Language": "English (India)",
    "Default_Time_Zone": "Asia/Kolkata (IST)",
    "Date_Format": "DD MMM YYYY (02 Dec 2026)",
    "Time_Format": "12 Hour (AM/PM)",
    "Currency": "INR (₹)",
    "Week_Start_Day": "Monday",
    "Config_JSON": {
      "enableMultiTenant": true,
      "sessionTimeout": 30,
      "idleTimeout": 15
    }
  }
  ```

---

### Module 3: Organization Settings
- **Route**: `/settings-master/organization-settings`
- **Component**: `src/components/settings-master/OrganizationSettingsScreen.tsx` (`OrganizationSettingsScreen`)
- **Business Flow**:
  - Manages the platform's global organization profile (`Userorganizationmaster` table).
  - Supports 5 active tabs: `Organization Profile`, `Business & Compliance`, `Regional Settings`, `Operational Settings`, `Branding & Theme` (*Note: `Integrations` tab is temporarily commented out*).
  - **Save as Draft** / **Save & Publish** persists directly to `useradmin/CRMorganizationCRUD/`.
- **Fields**:
  - `name` (required), `alias` (required), `type` (`EditableComboSelect`), `industry` (`EditableComboSelect`), `website`, `email`, `phone`, `timezone` (`EditableComboSelect`), `currency` (`EditableComboSelect`), `language` (`EditableComboSelect`), `registered` (textarea), `sameAddress` (checkbox), `communication` (textarea), `logo` / `banner` (base64 DataURL or `'default'`), `CIN`, `GSTIN`, `PAN`, `TAN`, `preferences` (string array).
- **Client-Side Validation**:
  - `name.trim()` required (`"Organization Name is required."`).
  - `alias.trim()` required (`"Short Name / Alias is required."`).
  - `email` validated with `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`.
  - `website` validated with `URL.canParse(normalizedUrl)` (auto-prepends `https://` if missing).
  - Image upload: PNG/JPEG/SVG/WebP, max `1 MB`.
- **API & Sample Payload**:
  - `GET useradmin/CRMorganizationCRUD/`
  - `PATCH useradmin/CRMorganizationCRUD/`
  ```json
  {
    "id": 1,
    "Organization_Name": "Foyer Technology Pvt. Ltd.",
    "Short_Name": "FoyerTech",
    "Organization_Type": "Private Limited Company",
    "Industry": "IT / Software Services",
    "Website": "https://www.foyertech.com",
    "Organization_Mail": "sales@foyertech.com",
    "Phone": "+91 44 4357 4455",
    "Time_Zone": "Asia/Kolkata",
    "Language": "English",
    "Currencies": "INR",
    "CIN": "U72200TN2011PTC082345",
    "Organization_GST": "33AABCF1234K1Z8",
    "PAN": "AABCF1234K",
    "TAN": "CHEF12345A",
    "Status": "published"
  }
  ```

---

### Module 4: Tenant Settings
- **Routes**: `/tenant-settings`, `/tenant-settings/add`
- **Components**:
  - `src/components/tenant-settings/TenantSettingsScreen.tsx`
  - `src/components/tenant-settings/AddTenantWizard.tsx`
- **Business Flow**:
  - **List Screen**: Displays all tenants from DB with search, status filter, CSV export, delete, and a Configuration & Defaults sub-view (`localStorage` key `pegatto_tenant_defaults_v1`).
  - **Add Tenant Wizard (4 Steps)**:
    1. Basic Details (`tenantName`, `tenantId`, `domain`, `industry`, `orgType`, address fields)
    2. Plan & Limits (`plan`, `billingCycle`, `maxUsers`, `storageGb`, `maxProducts`, `maxAddons`, `modules`)
    3. Admin Setup (`adminName`, `adminEmail`, `adminMobile`)
    4. Branding & Review (`primaryColor`, `secondaryColor`, `theme`)
- **Validation**: `AddTenantWizard` requires `tenantName.trim()` and `adminEmail.trim()`.
- **APIs**:
  - `GET superadmin/PlatformTenantCRUD/`
  - `POST superadmin/PlatformTenantCRUD/`
  - `PATCH superadmin/PlatformTenantCRUD/`
  - `DELETE superadmin/PlatformTenantCRUD/?id=<id>`
  - `GET superadmin/PlatformTenantDomainCheck/?domain=<domain>`

---

### Module 5: Module Configuration
- **Routes**: `/module-configuration`, `/module-configuration/create`
- **Components**:
  - `src/components/module-configuration/ModuleConfigurationScreen.tsx`
  - `src/components/module-configuration/CreateModuleWizard.tsx`
- **Business Flow**:
  - Lists platform modules, supports search, status filter, CSV export, inline editing (`name`, `code`, `description`, `status`), and soft delete.
  - **Create Module Wizard (4 Steps)**: Module Info → Features Selection → Workflow & Roles → Review & Create.
- **Validation**: `CreateModuleWizard` requires `form.name.trim()` and `form.code.trim()`.
- **APIs**:
  - `GET superadmin/ModuleMasterlistwithoutpaginaton/`
  - `POST superadmin/ModuleMasterCRUD/`
  - `PATCH superadmin/ModuleMasterCRUD/`
  - `DELETE superadmin/ModuleMasterCRUD/?id=<id>`

---

### Module 6: Feature Configuration
- **Route**: `/feature-configuration`
- **Component**: `src/components/feature-configuration/FeatureConfigurationScreen.tsx`
- **Business Flow (4-Step Wizard)**:
  1. **Step 1 — Select Module**: Choose product module (`Education`, `IT (Projects)`, `People (HRMS)`, `Retail (POS)`, `Real Estate`, `CRM (Generic)`).
  2. **Step 2 — Configure Features**: Search/filter/add/duplicate/delete features; right panel has 5 live sub-tabs:
     - `Feature Settings`: Name, Status, Category, Display Order, Description, Code, and 8 `keyConfig` toggles.
     - `Fields & Forms`: Editable field table (`label`, `type`, `required`, `visible`) + **Add Field**.
     - `Business Rules`: Editable `Rule Name`, `Condition`, `Action` + **Add Rule**.
     - `Access & Roles`: Live role permission matrix (hydrates from `AccessProfileCRUD/` if `Role_Access` is empty).
     - `Dependencies`: Feature Dependency (typeable `<datalist>` from module features), Conditional Visibility, Data Scoping, Automation Workflow.
  3. **Step 3 — Rules & Access**: Full-page Business Rules (with `Status`), Role/User/Data Access matrix, Advanced Rules, and Access Summary.
  4. **Step 4 — Review & Create**: 6-card summary (`Basic Details`, `Features & Settings`, `Workflow & Access`, `Business Rules`, `Dependencies & Integration`, `Configuration Summary`) + **Save as Draft** / **Create Feature Configuration**.
- **APIs**:
  - `GET superadmin/FeatureConfigurationCRUD/?Module_Name=...&Feature_Name=...`
  - `GET superadmin/AccessProfileCRUD/`
  - `PATCH superadmin/FeatureConfigurationCRUD/` (creates or updates)

---

### Module 7: User Access & Setup
- **Routes**: `/user-access-setup`, `/user-access-setup/[tab]` (`users`, `roles-access`, `access-profiles`, `user-setup`)
- **Components**: `UserAccessSetupScreen.tsx`, `UsersTab.tsx`, `RolesAccessTab.tsx`, `AccessProfilesTab.tsx`, `UserSetupTab.tsx`
- **Business Flow**:
  - **Users**: List, create, edit, delete platform users (`name`, `email`, `mobile`, `role`, `accessProfile`, `status`).
  - **Roles & Access**: Manage `RoleMaster` records (`name`, `description`, `modulePerms`, `actionRows`).
  - **Access Profiles**: Create/edit/draft `AccessProfile` templates (`Profile_Name`, `Description`, `Status`, `Module_Feature_Access`, `Data_Access`).
  - **User Setup**: Default onboarding configuration.
- **Validation**: `UsersTab` requires Full Name and Email Address.
- **APIs**:
  - Users: `GET useradmin/UsersList/`, `POST`/`PATCH`/`DELETE` `useradmin/UserCRUD/`
  - Roles: `GET auth/RoleMasterWithoutPagination/`, `POST`/`PATCH`/`DELETE` `auth/RoleMasterCRUD/`
  - Profiles: `GET`/`POST`/`PATCH` `superadmin/AccessProfileCRUD/`

---

### Module 8: Subscription & Plans
- **Routes**: `/subscription-plans`, `/subscription-plans/create`
- **Components**: `SubscriptionPlansConfigScreen.tsx`, `CreatePlanWizard.tsx`
- **Business Flow**:
  - List/split view with search, product/edition/status filters, duplicate, delete, CSV export.
  - **Create Plan Wizard (6 Steps)**: Plan Info → Module Selection → Usage Limits (`maxUsers`, `storageGb`, etc.) → Pricing & Billing (`priceInr`, `billingCycle`, `proRata`, `invoiceGen`, `paymentTerms`) → Trial Rules → Review.
- **Validation**: `CreatePlanWizard` requires `planName.trim()` and `planCode.trim()`.
- **APIs**: `GET`/`POST`/`PATCH`/`DELETE` `superadmin/planCRUD/`

---

### Module 9: Branding & UI
- **Routes**: `/branding-ui`, `/branding-ui/[tab]` (`branding-appearance`, `email-branding`, `login-portal`, `white-labeling`, `custom-assets`)
- **Components**: `BrandingUiScreen.tsx`, `BrandingAppearanceTab.tsx`, `EmailBrandingTab.tsx`, `LoginPortalBrandingTab.tsx`, `WhiteLabelingTab.tsx`, `CustomAssetsScreen.tsx`
- **Business Flow**:
  - Edits global or per-tenant `BrandingSetting` across 4 branding tabs + live dashboard preview.
  - **Custom Assets** tab manages uploaded media (`CustomAsset`) with category counts, search, filter, bulk actions (`activate`/`deactivate`/`delete`), and file upload (`FormData`).
- **Validation**: `CustomAssetsScreen` requires `Asset_Name` and either a selected file or asset filename.
- **APIs**:
  - `GET`/`PATCH` `superadmin/BrandingSettingCRUD/`, `POST superadmin/BrandingSettingReset/`
  - `GET superadmin/CustomAssetwithoutpagination/`, `POST`/`PUT`/`DELETE` `superadmin/CustomAssetCRUD/`, `POST superadmin/CustomAssetBulkAction/`

---

### Module 10: Data & Retention
- **Routes**: `/data-retention-policy`, `/data-retention-policy/create-rule`
- **Components**: `DataRetentionPolicyScreen.tsx`, `CreateRetentionRuleWizard.tsx` (plus `src/components/data-retention/DataRetentionScreen.tsx`)
- **Business Flow**:
  - Configures retention periods (`businessRetention`, `systemLogsRetention`, `auditLogsRetention`, `deletedDataRecycle`), backup schedules, and per-module retention rules.
  - *Implementation Note*: `data-retention-policy/` currently persists to `localStorage` (`pegatto_data_retention_policy_v1`), whereas `DataRetentionScreen.tsx` calls `tenant-management/retention-settings/`.
- **Validation**: `CreateRetentionRuleWizard` requires `ruleName.trim()`.

---

### Module 11: Notification Setting
- **Routes**: `/notification-setting`, `/notification-setting/create-event`
- **Components**: `NotificationSettingScreen.tsx`, `CreateEventWizard.tsx`
- **Business Flow**:
  - Configures global notification toggles, channels (`Email`, `WhatsApp`, `SMS`, `In-App`, `Push`), templates, and event triggers via a 4-step wizard (`Event Details` → `Trigger & Conditions` → `Channels & Template` → `Review`).
- **Validation**: `CreateEventWizard` requires `eventName.trim()`.
- **APIs** (uses `fetchRootApi`):
  - `GET`/`POST` `api/sa/notifications/events/`
  - `PATCH`/`DELETE` `api/sa/notifications/events/${id}/`

---

### Module 12: Security & Compliance (7 Sub-Pages)
| Sub-Module | Route | Component | Key Validations | APIs |
| :--- | :--- | :--- | :--- | :--- |
| General Security | `/general-security` | `GeneralSecurityScreen.tsx` | `minimumLength` clamped `6..32`; >=1 MFA method if MFA enabled | `GET`/`PATCH superadmin/GeneralSecuritySettingCRUD/` |
| Authentication | `/authentication` | `AuthenticationScreen.tsx` | >=1 MFA method if `enableMfa`; >=1 2FA method if `enable2fa` | `GET`/`PATCH superadmin/AuthenticationSettingCRUD/`, `POST AuthenticationSettingReset/` |
| Access Control | `/access-control` | `AccessControlScreen.tsx` | Matrix & restriction inputs | `GET AccessControlOverview/`, `POST AccessControlMatrix/`, `PATCH DataAccessRestrictionCRUD/` |
| Session & Access | `/session-access` | `SessionAccessScreen.tsx` | Device requires name + owner email; IP allowlist requires label + CIDR | `GET`/`PATCH superadmin/SessionAccessSettingCRUD/` |
| Data Protection | `/data-protection` | `DataProtectionScreen.tsx` | Encryption & privacy toggles | `GET`/`PATCH superadmin/DataProtectionSettingCRUD/` |
| Compliance | `/compliance` | `ComplianceScreen.tsx` | Policy requires `name.trim()` | `GET`/`PATCH superadmin/ComplianceSettingCRUD/` |
| Audit & Monitoring | `/audit-monitoring` | `AuditMonitoringScreen.tsx` | Filter & alert actions | `GET superadmin/AuditMonitoringOverview/`, `POST superadmin/SecurityEventAlertAction/` |

---

### Module 13: System Parameters
- **Route**: `/system-parameters`
- **Component**: `src/components/system-parameters/SystemParametersScreen.tsx`
- **Business Flow**: Manages `masterData` groups, `numberingRules` (`entity`, `prefix`, `format`, `nextNo`), system `preferences`, and thresholds.
- **Validation**: Numbering rule modal requires `entity.trim()` and `prefix.trim()`.
- **APIs**: `GET`/`PATCH` `superadmin/SystemParameterCRUD/`

---

### Module 14: Scheduler & Jobs Suite (6 Sub-Pages)
| Sub-Module | Route | Component | Key Validations | APIs |
| :--- | :--- | :--- | :--- | :--- |
| Scheduler & Jobs | `/scheduler-jobs` | `SchedulerJobsScreen.tsx` | `jobName.trim()` & `schedule.trim()` required | `GET`/`POST`/`PATCH`/`DELETE ScheduledJobCRUD/`, `POST ScheduledJobAction/` |
| Background Workers | `/background-workers` | `BackgroundWorkersScreen.tsx` | Worker name required | `GET`/`POST` `BackgroundWorkerCRUD/`, `POST BackgroundWorkerAction/` |
| Job Queues | `/job-queues` | `JobQueuesScreen.tsx` | Queue name required | `GET`/`POST`/`PATCH` `JobQueueCRUD/` |
| Job History | `/job-history` | `JobHistoryScreen.tsx` | — | `GET JobHistoryCRUD/`, `POST JobHistoryAction/` |
| Failed Jobs | `/failed-jobs` | `FailedJobsScreen.tsx` | — | `GET JobHistoryCRUD/`, `POST JobHistoryAction/` |
| Job Alerts | `/job-alerts` | `JobAlertsScreen.tsx` | — | `GET JobAlertCRUD/`, `POST JobAlertAction/` |
