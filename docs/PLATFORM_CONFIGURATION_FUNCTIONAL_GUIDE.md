# Platform Configuration — Functional & Business Understanding Guide

**Purpose of This Document:**  
A complete, easy-to-understand functional guide explaining **what Platform Configuration is**, **what each of the 15 sub-modules does**, **how each sub-module's workflow runs** (with a dedicated flowchart for each), and **exact steps to verify how every setting reflects live inside a Tenant CRM (`nextjs-itcrm`, e.g. `cbs`)**.

---

## 1. What is Platform Configuration?

**Platform Configuration** is the central control panel inside **Pegatto SuperAdmin** (`superadminfe`) that controls how the entire SaaS platform and every customer tenant (`cbs`, `demo`, or any future tenant) look, behave, authenticate, store data, and enforce access rules.

### Global Default vs. Tenant-Specific Inheritance
Every configurable sub-module has a **Tenant Selector** (`usePlatformTenants()`) in the top-right corner:
1. **`All Tenants (Global Default)` (`Tenant_Id = null`)**:  
   Sets the baseline configuration for the entire platform. Any tenant that does not have its own custom override automatically inherits these Global Default values.
2. **Specific Tenant (e.g., `Tenant: cbs`, `Tenant_Id = 62`)**:  
   Overrides only the settings you customize for that specific tenant, without affecting other tenants.

```mermaid
flowchart TD
    A["SuperAdmin opens Platform Configuration"] --> B{"Select Scope in Top-Right Dropdown"}
    B -->|"All Tenants (Global Default)"| C["Loads & Saves Tenant_Id = NULL"]
    B -->|"Specific Tenant (e.g. cbs)"| D["Loads Global + Tenant Override; Saves Tenant_Id = 62"]
    C --> E["Stored in PostgreSQL (pegatto_superadmin)"]
    D --> E
    E --> F["Tenant CRM App calls TenantRuntimeConfig/?tenant_code=cbs"]
    F --> G["Backend merges Global Default + Tenant Override"]
    G --> H["Tenant UI & Behavior update live"]
```

---

## 2. Sub-Module-by-Sub-Module Guide, Flowcharts & Tenant Verification

---

### 2.1 Platform Overview
- **Definition**: Central launchpad and live status dashboard for all Platform Configuration sub-modules.
- **Business Purpose**: Gives Super Admins a single screen to jump into any configuration area and view live database counts (Configured Modules, Active Tenants, Active Users, Enabled Features, Workers & Queues).
- **Route**: `/platform-configuration`

```mermaid
flowchart LR
    A["Open /platform-configuration"] --> B["Fetch Live KPI Counts from APIs"]
    B --> C["Display 6 Live KPIs & Module Cards"]
    C --> D{"Admin Action"}
    D -->|"Click Top Tab / Card"| E["Navigate to Target Sub-Module"]
    D -->|"Click View Details"| F["Open Live Summary Modal"]
```

- **Workflow**: Open `/platform-configuration` → view live DB KPIs → click any sub-module card or top navigation tab to configure it.
- **Where It Reflects in Tenant & How to Verify**: SuperAdmin-only overview; reflects indirectly via the sub-modules it links to.

---

### 2.2 General Settings
- **Definition**: Core workspace identity, regional formatting, and global session/login behavior flags.
- **Business Purpose**: Standardizes how dates, times, currency, language, time zone, and login/session rules behave globally or for a specific tenant.
- **Route**: `/general-settings`

```mermaid
flowchart TD
    A["Open /general-settings"] --> B["Select Global Default or Tenant (e.g. cbs)"]
    B --> C["GET superadmin/GeneralSettingCRUD/?Tenant_Id=..."]
    C --> D["Edit Platform Name, URL, Language, Time Zone, Currency, Idle Timeout, Remember Me"]
    D --> E["Click Save Changes (PATCH GeneralSettingCRUD/)"]
    E --> F["Saved in GeneralSetting table + Config_JSON"]
    F --> G["Tenant App loads TenantRuntimeConfig.general"]
```

- **Workflow**: Select scope → edit `Platform_Name`, `Platform_URL`, `Default_Language`, `Default_Time_Zone`, `Date_Format`, `Time_Format`, `Currency`, `Week_Start_Day`, and `Config_JSON` (`idleTimeout`, `rememberMe`, `enableThemes`) → **Save Changes**.
- **Where It Reflects in Tenant (`nextjs-itcrm`) & How to Verify**:
  1. **Remember Me on Login**: Disable `rememberMe` for `cbs` in General Settings → open `http://cbs.localhost:3008/login` → the **Remember me** checkbox is hidden.
  2. **Inactivity Timeout**: Set `idleTimeout` (e.g. `1` minute) → stay idle in `http://cbs.localhost:3008/role-dashboard/admin` → `PlatformConfigContext.tsx` auto-logs out and redirects to `/login`.
  3. **API Check**: Inspect `TenantRuntimeConfig/?tenant_code=cbs` → `general.Platform_Name` and `general.Config_JSON`.

---

### 2.3 Organization Settings
- **Definition**: Legal entity profile, statutory tax IDs, registered/communication addresses, and organization branding.
- **Business Purpose**: Maintains each tenant's (or Global Default's) official company details (`CIN`, `GST`, `PAN`, `TAN`, logo, banner, contact info) used across invoices, portals, and records.
- **Route**: `/settings-master/organization-settings`

```mermaid
flowchart TD
    A["Open /settings-master/organization-settings"] --> B["Select Global Default or Tenant"]
    B --> C["GET useradmin/CRMorganizationCRUD/?Tenant_Id=..."]
    C --> D["Edit Org Profile, Logo/Banner, CIN/GST/PAN/TAN, Regional & Preferences"]
    D --> E{"Validate Email, URL & Image <= 1MB"}
    E -->|"Invalid"| F["Show Field Validation Error"]
    E -->|"Valid"| G["Save as Draft / Save & Publish (PATCH CRMorganizationCRUD/)"]
    G --> H["Exposed in TenantRuntimeConfig.organization"]
```

- **Workflow**: Select tenant → fill Org Profile, Business & Compliance (`CIN`, `Organization_GST`, `PAN`, `TAN`), Regional (`Time_Zone`, `Language`, `Currencies`), Operational & Branding → **Save as Draft** or **Save & Publish**.
- **Where It Reflects in Tenant & How to Verify**:
  - Delivered in `TenantRuntimeConfig/?tenant_code=cbs` under `organization` (`Organization_Name`, `Organization_Mail`, `Organization_GST`, `Time_Zone`, `Status`) and available on `usePlatformConfig().config.organization`.

---

### 2.4 Tenant Settings
- **Definition**: End-to-end customer tenant provisioning, onboarding, health/usage tracking, and tenant data export/deletion.
- **Business Purpose**: Creates and manages individual tenant accounts (`cbs`, `demo`, etc.), assigns their initial product, plan, modules, domain URL, and admin user.
- **Routes**: `/tenant-management/registration`, `/onboarding`, `/all`, `/usage`, `/export-deletion`

```mermaid
flowchart TD
    A["Open /tenant-management/all or Add Tenant"] --> B["Enter Tenant Name, Domain, Admin Email & Mobile"]
    B --> C["Check Domain Uniqueness (PlatformTenantDomainCheck/)"]
    C -->|"Taken"| D["Block & Show Domain Error"]
    C -->|"Available"| E["Assign Product, Plan & Module_Access"]
    E --> F["Submit -> POST PlatformTenantCRUD/"]
    F --> G["Backend auto-syncs BrandingSetting (_sync_branding)"]
    G --> H["Tenant appears in all Platform Config Tenant Dropdowns"]
```

- **Workflow**: Open Tenant Settings → create/onboard tenant → check domain availability → assign product/plan/modules → submit → backend provisions `TenantLifecycleProfile` and syncs `BrandingSetting`.
- **Where It Reflects in Tenant & How to Verify**:
  - Open `http://<domain>.localhost:3008` (e.g. `cbs.localhost:3008`) → `TenantRuntimeConfig/?tenant_code=cbs` returns `tenant` (`Tenant_Code`, `Plan_Name`, `Status`, `Module_Access`).
  - `Navigation.tsx` reads `tenant.Module_Access` via `isModuleEnabled()` to show/hide allowed modules.

---

### 2.5 Module Configuration
- **Definition**: Master module catalog plus per-tenant module visibility, features, roles, workflow, and retention overrides.
- **Business Purpose**: Defines what major functional modules exist (e.g., Lead Management, Student Management) and lets Super Admins enable/disable or customize each module globally or for a specific tenant.
- **Routes**: `/module-configuration`, `/module-configuration/create`

```mermaid
flowchart TD
    A["Open /module-configuration"] --> B["Select Global Default or Tenant"]
    B --> C["Load ModuleMaster + ProductFeatures + RolesMaster + SystemParameter.module_overrides"]
    C --> D["Edit Module Details, Features, Workflows, Access & Roles, or Settings"]
    D --> E["Click Save Changes"]
    E -->|"Global Default"| F["PATCH ModuleMasterCRUD/ + Save Global module_overrides"]
    E -->|"Specific Tenant"| G["Save Tenant module_overrides to SystemParameterCRUD/"]
    F --> H["TenantRuntimeConfig delivers module_overrides"]
    G --> H
    H --> I["nextjs-itcrm Navigation.tsx hides Inactive / showInMainMenu=false modules"]
```

- **Workflow**: Select Global or Tenant → open a module in split view (or Create Module 4-step wizard) → toggle Status, `showInMainMenu`, DB features, DB roles, workflow, retention → **Save Changes**.
- **Where It Reflects in Tenant & How to Verify**:
  - Select `cbs` in `/module-configuration` → set a module's `Status = Inactive` or `showInMainMenu = false` → **Save Changes**.
  - Reload `http://cbs.localhost:3008/role-dashboard/admin` → `PlatformConfigContext.isModuleEnabled()` returns `false` for that module, hiding it from the tenant sidebar (`Navigation.tsx`).

---

### 2.6 Feature Configuration
- **Definition**: Granular feature-level controls (enable/disable, dependencies, conditional visibility, field-level access, data scoping, role/user access, and business rules).
- **Business Purpose**: Fine-tunes individual features inside each module per tenant without code changes.
- **Route**: `/feature-configuration`

```mermaid
flowchart TD
    A["Open /feature-configuration"] --> B["Select Global Default or Tenant"]
    B --> C["Step 1: Choose Module & Feature (DB)"]
    C --> D["Step 2: Configure Dependency, Visibility, Field Access, Data Scoping, Workflow"]
    D --> E["Step 3: Configure Business Rules & Role/User Access"]
    E --> F["Step 4: Review & Save -> FeatureConfigurationCRUD/ + FeatureBusinessRuleCRUD/"]
    F --> G["TenantRuntimeConfig.features delivers Is_Enabled & Rules"]
```

- **Workflow**: Select Tenant → pick Module & Feature → configure 5 sub-tabs + Business Rules & Access → Review & Save.
- **Where It Reflects in Tenant & How to Verify**:
  - Delivered in `TenantRuntimeConfig.features` and checked via `isFeatureEnabled(featureName)` in `PlatformConfigContext.tsx` and `Navigation.tsx`.

---

### 2.7 Plan Configuration
- **Definition**: Subscription plan catalog (pricing, billing cycle, limits/quotas, trial days, module entitlements) with Global + Tenant overrides.
- **Business Purpose**: Defines sellable SaaS plans and allows per-tenant plan limit/pricing/trial overrides.
- **Routes**: `/subscription-plans`, `/subscription-plans/create`

```mermaid
flowchart TD
    A["Open /subscription-plans"] --> B["Select Global Default or Tenant"]
    B --> C["Load planCRUD/ + Global/Tenant SystemParameter.plan_config"]
    C --> D["Edit Plan Details, Limits, Pricing, Trial & Settings (or 6-step Create Plan)"]
    D --> E["Click Save Plan or Save as Draft"]
    E -->|"Global Default"| F["PATCH planCRUD/ + Save Global plan_config"]
    E -->|"Specific Tenant"| G["Save Tenant plan_overrides & active_plan_id to SystemParameterCRUD/"]
    F --> H["Exposed via TenantRuntimeConfig.system_parameters.Config_JSON.plan_config"]
    G --> H
```

- **Workflow**: Select Global or Tenant → open plan in split view (or Create Plan 6-step wizard) → configure Limits & Quotas, INR Pricing, Trial Days, Auto-Renewal → **Save Plan** or **Save as Draft**.
- **Where It Reflects in Tenant & How to Verify**:
  - Delivered in `TenantRuntimeConfig.system_parameters.Config_JSON.plan_config` and exposed on `usePlatformConfig().planConfig` in `nextjs-itcrm`.

---

### 2.8 User Access & Setup
- **Definition**: Tenant-scoped user management, role & permission matrix, reusable access profiles, and default user onboarding rules.
- **Business Purpose**: Controls who can log in, what roles exist, what permissions each role has, and default onboarding settings per tenant.
- **Routes**: `/user-access-setup/users`, `/roles-access`, `/access-profiles`, `/user-setup`

```mermaid
flowchart TD
    A["Open /user-access-setup/*"] --> B["Select Global Default or Tenant in Top-Right Dropdown"]
    B --> C{"Choose Tab"}
    C -->|"Users"| D["UsersList/ & UserCRUD/ (Tenant_Id)"]
    C -->|"Roles & Access"| E["RoleMasterCRUD/ & AccessControlMatrix/ (Tenant_Id)"]
    C -->|"Access Profiles"| F["AccessProfileCRUD/ & AccessProfileKPI/ (Tenant_Id)"]
    C -->|"User Setup"| G["SystemParameterCRUD/ user_onboarding_defaults"]
```

- **Workflow**: Select Tenant → manage Users, Roles & Permission Matrix, Access Profiles, and User Setup defaults; all filtered and saved for the selected `Tenant_Id`.
- **Where It Reflects in Tenant & How to Verify**: Governs tenant user accounts, role permissions, and onboarding defaults stored in PostgreSQL.

---

### 2.9 Branding & UI
- **Definition**: Visual theme, logos, favicons, email branding, login portal customization, white-labeling, and custom CSS.
- **Business Purpose**: Gives each tenant a custom-branded portal (`CBS IT Portal`, custom colors, logo, login tagline, footer) or inherits Global Default branding.
- **Routes**: `/branding-ui/branding-appearance`, `/email-branding`, `/login-portal`, `/white-labeling`, `/custom-assets`

```mermaid
flowchart TD
    A["Open /branding-ui/*"] --> B["Select Global Default or Tenant (e.g. cbs)"]
    B --> C["GET BrandingSettingCRUD/ & CustomAssetwithoutpagination/"]
    C --> D["Edit Colors, Font, Theme, Custom CSS, Login Portal, White Label, Logo/Favicon"]
    D --> E["Save -> PATCH BrandingSettingCRUD/ (or Upload CustomAsset)"]
    E --> F["TenantRuntimeConfig.branding & custom_assets"]
    F --> G["nextjs-itcrm applies Title, CSS, Logo, Header, Footer & /login Portal"]
```

- **Workflow**: Select Tenant → update Branding & Appearance, Email Branding, Login & Portal (`Login_Portal_Title`, `Login_Portal_Tagline`, `Login_Portal_Show_Forgot_Password`), White Labeling (`White_Label_Custom_Footer_Text`), or Custom Assets → Save.
- **Where It Reflects in Tenant (`nextjs-itcrm`) & How to Verify**:
  - Open `http://cbs.localhost:3008/login` → browser tab title shows `Branding_Platform_Name` (`CBS IT Portal`), left hero & right login card show `Login_Portal_Title` / `Login_Portal_Tagline`, logo shows `CustomAsset` logo, `Forgot Password?` follows `Login_Portal_Show_Forgot_Password`, and footer reflects white-label/copyright text.
  - Open `http://cbs.localhost:3008/role-dashboard/admin` → Header logo/title and Sidebar footer update immediately.

---

### 2.10 Notification Setting
- **Definition**: Global and tenant-scoped notification preferences, templates, events & triggers, channels, delivery rules, and live activity logs.
- **Business Purpose**: Controls how email, SMS, WhatsApp, and in-app notifications are triggered, formatted, routed, and audited per tenant.
- **Routes**: `/notification-setting?tab=general|templates|events|channels|delivery|logs`, `/notification-setting/create-event`

```mermaid
flowchart TD
    A["Open /notification-setting"] --> B["Select Global Default or Tenant"]
    B --> C["Load SystemParameterCRUD (Config_JSON.notifications) + api/sa/notifications/*"]
    C --> D["Configure General, Templates, Events, Channels, Delivery Rules"]
    D --> E["Save -> Persists in DB + Appends to activityLogs"]
    E --> F["Logs & History Tab displays live activityLogs"]
    E --> G["Exposed in TenantRuntimeConfig via notificationsConfig"]
```

- **Workflow**: Select Tenant → configure channels/delivery rules/events/templates → Save → check **Logs & History** tab to confirm the saved change appears in `activityLogs`.
- **Where It Reflects in Tenant & How to Verify**:
  - Delivered in `TenantRuntimeConfig.system_parameters.Config_JSON.notifications` and exposed via `usePlatformConfig().notificationsConfig`.

---

### 2.11 Integration Management *(Owned by Assigned Integration Developer)*
- **Definition**: Centralized management of external integrations (WhatsApp, Email, Payment Gateways, SMS Providers, Third-Party Connectors, API Keys & Webhooks, and Integration Logs).
- **Business Purpose**: Connects external communication, payment, and webhook services globally or per tenant.
- **Routes**: `/integrations/registry`, `/whatsapp-email`, `/whatsapp-email/messaging`, `/payment-gateways`, `/sms-providers`, `/third-party-connectors`, `/api-keys-webhooks`, `/api-keys-webhooks/create`, `/integrations/logs`

```mermaid
flowchart TD
    A["Open /integrations/* under Platform Configuration"] --> B["Select Global Default or Tenant (usePlatformTenants)"]
    B --> C["Configure Registry / WhatsApp & Email / Payment / SMS / Connectors / API Keys"]
    C --> D["Save to DB via Integration & SystemParameterCRUD APIs"]
    D --> E["View live execution & audit trail in /integrations/logs"]
```

- **Workflow**: Open integration sub-page → select Global or Tenant → enter provider/gateway/key details → Save → verify in Integration Logs.
- **Note**: Listed under Platform Configuration in the sidebar, but implementation ownership & checklist sign-off belong to the assigned integration developer.

---

### 2.12 Data & Retention
- **Definition**: Data lifecycle governance (retention periods, archive rules, backup/encryption policies, GDPR erasure, and module-level retention rules).
- **Business Purpose**: Ensures compliance with legal/business retention schedules per tenant without relying on browser storage.
- **Routes**: `/data-retention-policy`, `/data-retention-policy/create-rule`

```mermaid
flowchart TD
    A["Open /data-retention-policy"] --> B["Select Global Default or Tenant"]
    B --> C["GET SystemParameterCRUD/ (data_retention_policy & data_retention_rules)"]
    C --> D["Edit Policy Toggles/Periods or Create Retention Rule Wizard"]
    D --> E["Save -> PATCH SystemParameterCRUD/"]
    E --> F["Delivered in TenantRuntimeConfig.system_parameters.Config_JSON"]
```

- **Workflow**: Select Tenant → configure policy (business retention, audit log retention, backup, GDPR) or create a retention rule → Save → reload to confirm DB persistence.
- **Where It Reflects in Tenant & How to Verify**:
  - Delivered in `TenantRuntimeConfig.system_parameters.Config_JSON.data_retention_policy` and `data_retention_rules`.

---

### 2.13 Security & Compliance
- **Definition**: 7-module security suite covering General Security, Authentication, Access Control, Session & Access, Data Protection, Compliance, and Audit & Monitoring.
- **Business Purpose**: Enforces password complexity, MFA/2FA, SSO, IP restrictions, session timeouts, encryption/DLP, regulatory compliance, and security alert monitoring globally or per tenant.
- **Routes**: `/general-security`, `/authentication`, `/access-control`, `/session-access`, `/data-protection`, `/compliance`, `/audit-monitoring`

```mermaid
flowchart TD
    A["Open any Security & Compliance Tab"] --> B["Select Global Default or Tenant"]
    B --> C["GET Corresponding Security/Compliance CRUD API"]
    C --> D["Edit Policies, MFA/SSO, Matrix, Session Limits, DLP, Compliance, or Alerts"]
    D --> E["Click Save Changes -> PATCH DB"]
    E --> F["Delivered in TenantRuntimeConfig (security, authentication, session_access, data_protection, compliance)"]
```

- **Workflow**: Select Tenant → configure any of the 7 tabs → Save Changes → verify persistence on reload.
- **Where It Reflects in Tenant (`nextjs-itcrm`) & How to Verify**:
  - **Session Timeout & Remember Me**: Enforced live in `PlatformConfigContext.tsx` and `/login` (`session_access` + `security` + `general`).
  - All 5 security/compliance sections are delivered in `TenantRuntimeConfig` for tenant enforcement.

---

### 2.14 System Parameters
- **Definition**: Platform and tenant key-value runtime parameters and entity auto-numbering formats (`CUS-#####`, `PRJ-#####`, etc.).
- **Business Purpose**: Stores configurable operational thresholds and ID numbering prefixes/formats per tenant.
- **Route**: `/system-parameters`

```mermaid
flowchart TD
    A["Open /system-parameters"] --> B["Select Global Default or Tenant"]
    B --> C["GET superadmin/SystemParameterCRUD/?Tenant_Id=..."]
    C --> D["Edit Numbering Rules & Key-Value Parameters in Config_JSON"]
    D --> E["Save -> PATCH SystemParameterCRUD/"]
    E --> F["Delivered in TenantRuntimeConfig.system_parameters.Config_JSON"]
```

- **Workflow**: Select Tenant → add/edit numbering rules or parameters → Save → reload to verify persistence.
- **Where It Reflects in Tenant & How to Verify**: Delivered in `TenantRuntimeConfig.system_parameters.Config_JSON`.

---

### 2.15 Scheduler & Jobs
- **Definition**: 6-tab background processing control center (Scheduler & Jobs, Background Workers, Job Queues, Job History, Failed Jobs, Job Alerts).
- **Business Purpose**: Schedules recurring jobs, monitors Celery/Redis worker health and queues, retries failed jobs, and manages job failure alerts globally or per tenant.
- **Routes**: `/scheduler-jobs`, `/background-workers`, `/job-queues`, `/job-history`, `/failed-jobs`, `/job-alerts`

```mermaid
flowchart TD
    A["Open any Scheduler & Jobs Tab"] --> B["Select Global Default or Tenant in SchedulerShell"]
    B --> C["Fetch Live Jobs, Workers, Queues, History, Failed Jobs & Alerts"]
    C --> D{"Admin Action"}
    D -->|"Create/Edit/Run Job"| E["ScheduledJobCRUD/ & ScheduledJobAction/"]
    D -->|"Worker/Queue Control"| F["BackgroundWorkerAction/ & JobQueueAction/"]
    D -->|"Retry/Acknowledge"| G["JobHistoryAction/ & JobAlertAction/"]
```

- **Workflow**: Select Tenant → create/run jobs, pause/resume queues, restart workers, retry failed jobs, or acknowledge/resolve alerts — all backed by live DB & Celery/Redis metrics.
- **Where It Reflects**: Executes background jobs and alerts scoped by `Tenant_Id` or Global Default.
