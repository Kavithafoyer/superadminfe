# Software Requirements Specification (SRS)
## Platform Configuration — Backend (`superadminbackend`)

**Document Version:** 1.0  
**Date:** 2026-12-16  
**Application:** Pegatto SuperAdmin Backend (`Django 4.0.5` + `Django REST Framework` + `PostgreSQL`)  
**Scope:** Platform Configuration Models, Serializers, Views, URLs, and Tenant Runtime Sync

---

## 1. Backend Architecture & Request Flow

### 1.1 High-Level Backend Architecture

```mermaid
flowchart TB
    FE["SuperAdmin Frontend<br/>(http://localhost:3003)"]
    TENANT_APP["Tenant Product Apps<br/>(e.g. PEGATTO_IT cbs.localhost:3008)"]
    ROUTER["Django URL Router<br/>CRM/urls.py -> CRMSuperAdmin/urls.py & CRMUserAdmin/urls.py"]
    VIEWS["DRF APIViews<br/>(_BaseTenantConfigCRUD, _BaseListCRUD, TenantRuntimeConfig, CRMorganizationCRUD)"]
    SER["ModelSerializers<br/>(CRMSuperAdmin/serializer.py)"]
    ORM["Django ORM"]
    PG["PostgreSQL (pegatto_superadmin)<br/>22 Platform Config Tables"]
    CELERY["Celery + Redis + psutil<br/>(Worker/Queue Metrics)"]

    FE -->|JWT Bearer| ROUTER
    TENANT_APP -->|Public GET TenantRuntimeConfig| ROUTER
    ROUTER --> VIEWS
    VIEWS --> SER --> ORM --> PG
    VIEWS --> CELERY
```

### 1.2 Multi-Tenant Config Inheritance & Runtime Merge Flow

```mermaid
sequenceDiagram
    participant TenantApp as Tenant App (cbs.localhost:3008)
    participant API as TenantRuntimeConfig (GET)
    participant DB as PostgreSQL (pegatto_superadmin)

    TenantApp->>API: GET /pegatto_superadmin/superadmin/TenantRuntimeConfig/?tenant=cbs
    API->>DB: Resolve TenantLifecycleProfile (tenant_code/subdomain/tenant_name)
    API->>DB: Fetch Global Default (Tenant_Id IS NULL)
    API->>DB: Fetch Tenant Override (Tenant_Id = cbs.id)
    API->>API: Overlay non-null/non-empty tenant fields onto Global base
    API->>API: Deep-merge Config_JSON ({...global_json, ...tenant_json})
    API-->>TenantApp: 200 OK {tenant, branding, general, authentication, security, features, custom_assets}
```

### 1.3 Core Database Entity-Relationship Diagram

```mermaid
erDiagram
    TenantLifecycleProfile ||--o{ BrandingSetting : "Tenant_Id"
    TenantLifecycleProfile ||--o{ GeneralSetting : "Tenant_Id"
    TenantLifecycleProfile ||--o{ AuthenticationSetting : "Tenant_Id"
    TenantLifecycleProfile ||--o{ FeatureConfiguration : "Tenant_Id"
    TenantLifecycleProfile ||--o{ SystemParameterSetting : "Tenant_Id"
    TenantLifecycleProfile ||--o{ AccessProfile : "Tenant_Id"
    TenantLifecycleProfile ||--o{ JobQueueConfig : "Tenant_Id"
    TenantLifecycleProfile ||--o{ BackgroundWorkerConfig : "Tenant_Id"
    TenantLifecycleProfile ||--o{ ScheduledJob : "Tenant_Id"

    CustomAsset ||--o{ BrandingSetting : "Logo / Favicon / Banner FK"
    FeatureConfiguration ||--o{ FeatureBusinessRule : "Feature_Config FK (CASCADE)"
    ModuleMaster ||--o{ FeatureConfiguration : "Module FK"
    ProductFeature ||--o{ FeatureConfiguration : "Feature FK"
```

---

## 2. Reusable Backend Patterns & Business Logic

### 2.1 `_BaseTenantConfigCRUD` (`CRMSuperAdmin/views.py`, lines 40598–40677)
Used by: `GeneralSettingCRUD`, `GeneralSecuritySettingCRUD`, `SessionAccessSettingCRUD`, `DataProtectionSettingCRUD`, `ComplianceSettingCRUD`, `SystemParameterCRUD`.
- **`_get_or_create_target(tenant_id)`**:
  - Treats `None`, `""`, `"global"`, `"null"` as `Tenant_Id=None` (Global Default).
  - Otherwise filters `Tenant_Id=tenant_id` (int) on `Is_Deleted=False` and auto-creates a row if absent.
- **`GET`**: Calls `_get_or_create_target(query_params['Tenant_Id'])` and returns serialized JSON (`200 OK`).
- **`POST` / `PATCH` / `PUT` (`_save`)**:
  - Normalizes `Tenant_Id` (`""`/`"global"`/`"null"` → `None`).
  - Finds target by `data['id']` or `_get_or_create_target(tenant_id)`.
  - Injects `Updated_By = request.user.id` when authenticated.
  - Validates with `serializer_class(obj, data=data, partial=True)` → returns `200 OK` or `400 Bad Request` (`ser.errors`).

### 2.2 `_BaseListCRUD` (`CRMSuperAdmin/views.py`, lines 40680–40740)
Used by: `ScheduledJobCRUD`, `JobHistoryCRUD`, `JobAlertCRUD`.
- Supports `GET` (filtered by `Is_Deleted=False`, optional `Tenant_Id` & `status`), `POST`, `PATCH`/`PUT`, and `DELETE` (soft delete `Is_Deleted=True`).

---

## 3. Module-by-Module Backend Specification

---

### Module 1: General Settings (`GeneralSetting`)
- **Model**: `CRMSuperAdmin.models.GeneralSetting` (`db_table = 'GeneralSetting'`)
- **Endpoints**: `GET / POST / PATCH / PUT` `superadmin/GeneralSettingCRUD/`
- **Columns**:
  - `id` (BigAutoField PK), `Tenant_Id` (IntegerField, nullable, indexed)
  - `Platform_Name` (CharField(150), default `'Pegatto'`), `Platform_URL` (CharField(255), default `'https://app.pegatto.in'`)
  - `Default_Language` (CharField(100), default `'English (India)'`), `Default_Time_Zone` (CharField(100), default `'Asia/Kolkata (IST)'`)
  - `Date_Format` (CharField(100), default `'DD MMM YYYY (02 Dec 2026)'`), `Time_Format` (CharField(50), default `'12 Hour (AM/PM)'`)
  - `Currency` (CharField(50), default `'INR (₹)'`), `Week_Start_Day` (CharField(30), default `'Monday'`)
  - `Config_JSON` (JSONField, default `{}`), `Is_Deleted` (BooleanField, `False`), `Created_By`, `Created_Date`, `Updated_By`, `Updated_Date`
- **Sample Response (`200 OK`)**:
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
    "Config_JSON": { "enableMultiTenant": true, "sessionTimeout": 30 },
    "Is_Deleted": false,
    "Updated_Date": "2026-12-12T11:55:11.329328+05:30"
  }
  ```

---

### Module 2: Organization Settings (`Userorganizationmaster`)
- **Model**: `CRMUserAdmin.models.Userorganizationmaster` (`db_table = 'Userorganizationmaster'`)
- **Endpoints**: `GET / POST / PATCH / PUT / DELETE` `useradmin/CRMorganizationCRUD/`
- **Columns**:
  - Legacy: `id`, `Organization_Id` (unique, `'ORG...'`), `Organization_Name`, `Organization_Logo` (FileField), `Organization_Mail`, `Organization_Contact_Number` (JSONField), `Organization_Address` (FK `Communication_Address`), `Organization_BankDetails` (FK), `Organization_GST`, `DateFormat`, `Fiscal_Year` (FK), `Business_Hour` (FK, nullable), `Currencies`, `Is_Deleted`, `Created_By`, `Created_Date`, `Updated_By`, `Updated_Date`.
  - Extended Organization Settings columns: `Short_Name`, `Organization_Type`, `Industry`, `Website`, `Logo_Data` (TextField), `Banner_Data` (TextField), `Phone`, `Registered_Address`, `Communication_Address_Text`, `Same_As_Registered` (BooleanField), `CIN`, `PAN`, `TAN`, `Time_Zone`, `Language`, `Preferences_JSON` (JSONField list), `Config_JSON` (JSONField dict), `Status` (CharField(30), default `'published'`).
- **Business Logic (`CRMUserAdmin/views.py`, lines 2148–2315)**:
  - `GET ?id=<id>` preserves legacy `UserorganizationmasterSerializers` response.
  - `GET` without `id` returns `_serialize_org(obj)` for the first non-deleted row (auto-creates default if empty).
  - `PATCH` (and `PUT` without legacy nested keys `Organization_Address`, `Business_Hour`, `Fiscal_Year`) updates any of the 22 `scalar_fields` and returns `_serialize_org(obj)`.
  - `POST` preserves legacy base64 logo + nested `Address_Id`, `Businesshours_Id`, `Calendar_Id` creation.
- **Sample `PATCH` Response (`200 OK`)**:
  ```json
  {
    "id": 1,
    "Organization_Id": "ORG000000001",
    "Organization_Name": "Foyer tech",
    "Short_Name": "FoyerTech",
    "Organization_Type": "Private Limited Company",
    "Industry": "IT / Software Services",
    "Organization_Mail": "contact@foyertech.com",
    "Time_Zone": "Asia/Kolkata",
    "Language": "English",
    "Currencies": "INR",
    "Same_As_Registered": true,
    "Status": "published"
  }
  ```

---

### Module 3: Tenant Settings (`PlatformTenantCRUD` / `TenantLifecycleProfile`)
- **Model**: `tenant_management.models.TenantLifecycleProfile`
- **Endpoints**:
  - `GET / POST / PATCH / DELETE` `superadmin/PlatformTenantCRUD/`
  - `GET` `superadmin/PlatformTenantList/`
  - `GET` `superadmin/PlatformTenantDomainCheck/?domain=...`
- **Business Logic**:
  - Manages tenant provisioning, subdomain/code uniqueness check, and `_sync_branding()` to automatically create/sync `BrandingSetting` colors & logo for the tenant.

---

### Module 4: Module Configuration (`ModuleMaster`)
- **Model**: `CRMSuperAdmin.models.ModuleMaster`
- **Endpoints**:
  - `GET` `superadmin/ModuleMasterlistwithoutpaginaton/`
  - `POST / PATCH / DELETE` `superadmin/ModuleMasterCRUD/`

---

### Module 5: Feature Configuration (`FeatureConfiguration` & `FeatureBusinessRule`)
- **Models**:
  - `FeatureConfiguration` (`db_table = 'FeatureConfiguration'`): `Tenant_Id`, `Module` (FK), `Feature` (FK), `Module_Name`, `Feature_Name`, `Is_Enabled`, `Is_Draft`, `Feature_Dependency_Enabled`/`Value`, `Conditional_Visibility_Enabled`/`Value`, `Field_Level_Access_Enabled`/`Config`, `Data_Scoping_Enabled`/`Value`, `Automation_Workflow_Enabled`/`Value`, `Role_Access` (JSON list), `User_Access` (JSON list), `Data_Access_Ownership` (JSON dict), `Is_Deleted`.
  - `FeatureBusinessRule` (`db_table = 'FeatureBusinessRule'`): `Feature_Config` (FK CASCADE), `Rule_Name`, `Condition_Logic`, `Action`, `Status`, `Is_Deleted`.
- **Endpoints**:
  - `GET / POST / PATCH` `superadmin/FeatureConfigurationCRUD/`
  - `POST / DELETE` `superadmin/FeatureBusinessRuleCRUD/`
  - `GET` `superadmin/FeatureConfigurationSummary/`
- **Business Logic**:
  - `GET` with `Module`/`Feature`/`Module_Name`/`Feature_Name` auto-creates the `FeatureConfiguration` row if absent.
  - `POST`/`PATCH` with nested `Business_Rules` soft-deletes old rules (`Is_Deleted=True`) and creates the updated `FeatureBusinessRule` rows.

---

### Module 6: User Access & Setup (`AccessProfile`, `PermissionSet`, `DataAccessRestriction`)
- **Models & Tables**:
  - `AccessProfile` (`db_table = 'AccessProfile'`): `Tenant_Id`, `Profile_Name`, `Description`, `Status` (`'Active'`/`'Draft'`), `Is_Draft`, `Module_Feature_Access` (JSON), `Data_Access` (JSON), `Other_Settings` (JSON), `Assigned_Users` (M2M `AUTH_USER_MODEL`).
  - `PermissionSet` (`db_table = 'PermissionSet'`): `Tenant_Id`, `Name`, `Description`, `Modules_Count`, `Modules` (JSON), `Permissions` (JSON), `Status`.
  - `DataAccessRestriction` (`db_table = 'DataAccessRestriction'`): `Tenant_Id`, `Role_Id`, `Data_Access_Scope`, `Record_Restriction`, `Data_Masking`.
- **Endpoints**:
  - `AccessProfileCRUD/`, `AccessProfileList/`, `AccessProfileKPI/`
  - `PermissionSetCRUD/`, `DataAccessRestrictionCRUD/`, `AccessControlOverview/`, `AccessControlMatrix/`
  - `useradmin/UsersList/`, `useradmin/UserCRUD/`, `auth/RoleMasterWithoutPagination/`, `auth/RoleMasterCRUD/`

---

### Module 7: Subscription & Plans
- **Endpoints**: `GET / POST / PATCH / DELETE` `superadmin/planCRUD/`

---

### Module 8: Branding & UI (`BrandingSetting` & `CustomAsset`)
- **Models & Tables**:
  - `CustomAsset` (`db_table = 'CustomAsset'`): `Tenant_Id`, `Asset_Category`, `Asset_Name`, `Asset_File`, `Asset_File_Type`, `Asset_Mime_Type`, `Asset_File_Size_In_Bytes`, `Asset_Width_In_Px`, `Asset_Height_In_Px`, `Asset_Usage`, `Asset_Tags`, `Asset_Alt_Text`, `Asset_Description`, `Asset_Status`, `Is_Default_Asset`, `Asset_Version`.
  - `BrandingSetting` (`db_table = 'BrandingSetting'`): `Tenant_Id` (`unique=True`), 15 `Branding_*` fields, 17 `Email_*` fields, 21 `Login_Portal_*` fields, 23 `White_Label_*` fields, plus 9 `CustomAsset` FKs (`Branding_Platform_Logo`, `Branding_Favicon`, `Email_Header_Logo`, `Login_Portal_Logo`, `Login_Portal_Favicon`, `Login_Portal_Background_Image`, `White_Label_Logo_Light`, `White_Label_Logo_Dark`, `White_Label_Favicon`).
- **Endpoints**:
  - `BrandingSettingCRUD/`, `BrandingSettingReset/` (resets `branding`, `email`, `login_portal`, `white_label`, or `all` prefix fields to model defaults)
  - `CustomAssetCRUD/`, `CustomAssetList/`, `CustomAssetwithoutpagination/`, `CustomAssetSearch/`, `CustomAssetFilter/`, `CustomAssetCategoryCount/`, `CustomAssetBulkAction/`
- **Business Logic**:
  - `CustomAssetCRUD` uses `PIL` (`get_file_details`) to auto-extract image dimensions, MIME type, and size, and increments `Asset_Version` on file replacement.
  - `_attach_branding_uploaded_assets` intercepts multipart uploads on `BrandingSettingCRUD`, creates `CustomAsset` records, and links their IDs.

---

### Module 9: Security & Compliance (6 Models + Audit Overview)
- **Models & Tables**:
  - `AuthenticationSetting` (`db_table = 'AuthenticationSetting'`): `Tenant_Id` (`unique=True`), `Authentication_Mode`, `Password_Policy_Profile`, `Max_Failed_Attempts`, `MFA_*`, `SSO_*`, `Two_FA_*`, `Account_Verification_*`, `Login_Security_*`.
  - `GeneralSecuritySetting` (`db_table = 'GeneralSecuritySetting'`): `Tenant_Id`, `Security_Level`, `Config_JSON`.
  - `SessionAccessSetting` (`db_table = 'SessionAccessSetting'`): `Tenant_Id`, `Config_JSON`, `Active_Sessions`.
  - `DataProtectionSetting` (`db_table = 'DataProtectionSetting'`): `Tenant_Id`, `Config_JSON`.
  - `ComplianceSetting` (`db_table = 'ComplianceSetting'`): `Tenant_Id`, `Config_JSON`.
  - `SecurityEventAlert` (`db_table = 'SecurityEventAlert'`): `Tenant_Id`, `Title`, `Event_Type`, `Severity`, `Status`, `Details`, `User_Email`, `IP_Address`.
- **Endpoints**:
  - `AuthenticationSettingCRUD/`, `AuthenticationSettingReset/`
  - `GeneralSecuritySettingCRUD/`, `SessionAccessSettingCRUD/`, `DataProtectionSettingCRUD/`, `ComplianceSettingCRUD/`
  - `AuditMonitoringOverview/`, `AuditLogExport/`, `SecurityEventAlertCRUD/`, `SecurityEventAlertAction/` (`investigate` → `Investigating`, `review` → `Reviewed`, `resolve` → `Resolved`, `reopen` → `Open`).

---

### Module 10: System Parameters (`SystemParameterSetting`)
- **Model**: `CRMSuperAdmin.models.SystemParameterSetting` (`db_table = 'SystemParameterSetting'`)
- **Endpoints**: `GET / POST / PATCH / PUT` `superadmin/SystemParameterCRUD/`
- **Columns**: `id`, `Tenant_Id` (indexed), `Config_JSON` (JSONField), `Is_Deleted`, `Created_By`, `Created_Date`, `Updated_By`, `Updated_Date`.
- *(Note: `SystemParameter` table also exists in `models.py` with typed columns, while `SystemParameterCRUD` operates on `SystemParameterSetting`.)*

---

### Module 11: Scheduler & Jobs Suite (5 Models)
- **Models & Tables**:
  - `JobQueueConfig` (`db_table = 'JobQueueConfig'`): `Queue_Name`, `Priority`, `Concurrency`, `Retry_Attempts`, `Retry_Delay_Minutes`, `Job_Timeout_Minutes`, `Dead_Letter_On_Max_Retry`, `Status`.
  - `BackgroundWorkerConfig` (`db_table = 'BackgroundWorkerConfig'`): `Worker_Name`, `Host_Node`, `Worker_Type`, `Concurrency`, `Queues`, `Auto_Restart`, `Instances`, `Max_Memory_MB`, `Enable_Autoscaling`, `Status`.
  - `ScheduledJob` (`db_table = 'ScheduledJob'`): `Job_Name`, `Job_Type`, `Schedule`, `Time_Zone`, `Job_Action`, `Next_Run`, `Status`, `Enable_Job`, `Run_As_Background`, `Retain_History`, `Max_Retries`.
  - `JobExecutionHistory` (`db_table = 'JobExecutionHistory'`): `Executed_On`, `Job_Name`, `Job_Type`, `Queue`, `Duration`, `Status`, `Records`, `Retry_Count`, `Error_Message`.
  - `JobAlert` (`db_table = 'JobAlert'`): `Alert_Time`, `Job_Name`, `Alert_Type`, `Severity`, `Message`, `Status`.
- **Endpoints & Actions**:
  - `JobQueueCRUD/`, `JobQueueAction/` (`pause`/`resume`/`idle`), `JobQueueMetrics/` (Celery + `TaskResult` + `psutil`)
  - `BackgroundWorkerCRUD/`, `BackgroundWorkerAction/` (`restart`/`pause`/`stop`), `BackgroundWorkerMetrics/`
  - `ScheduledJobCRUD/`, `ScheduledJobAction/` (`enable`/`disable`/`run_now`)
  - `JobHistoryCRUD/`, `JobHistoryAction/` (`retry`/`recover`)
  - `JobAlertCRUD/`, `JobAlertAction/` (`acknowledge`/`resolve`/`reopen`)

---

### Module 12: Tenant Runtime Sync (`TenantRuntimeConfig`)
- **Endpoint**: `GET superadmin/TenantRuntimeConfig/?tenant=<code|subdomain|name>` (or `?Tenant_Id=<id>`)
- **Auth**: Public (`authentication_classes = []`, `permission_classes = []`)
- **Business Logic (`CRMSuperAdmin/views.py`, lines 40816–40910)**:
  - Resolves `TenantLifecycleProfile` from query params.
  - Deep-merges global (`Tenant_Id=NULL`) + tenant override (`Tenant_Id=tenant.id`) for `branding`, `general`, `authentication`, `security`, `session_access`, `data_protection`, `compliance`, `system_parameters`.
  - Returns `features` and active `custom_assets` (falling back to global if tenant-specific rows don't exist).
