export interface NumberingRule {
  id: string;
  entity: string;
  prefix: string;
  format: string;
  nextNo: string;
}

export interface MasterDataGroup {
  id: string;
  label: string;
  items: string[];
}

export interface SystemParametersConfig {
  masterData: MasterDataGroup[];
  numberingRules: NumberingRule[];
  preferences: {
    multiTenantMode: boolean;
    auditLogging: boolean;
    notificationsEmailWhatsapp: boolean;
    dataMaskingPii: boolean;
    selfTenantRegistration: boolean;
    showPartnerOption: boolean;
  };
  localization: {
    timeZone: string;
    dateFormat: string;
    timeFormat: string;
    defaultLanguage: string;
  };
  emailParams: {
    smtpProvider: string;
    fromEmail: string;
    fromName: string;
    templateCount: number;
  };
  fileStorage: {
    storageType: string;
    maxFileSize: string;
    allowedFileTypes: string;
    fileRetention: string;
  };
  apiLimits: {
    apiRateLimit: string;
    maxApiKeysPerTenant: number;
    defaultSessionTimeout: string;
    maxConcurrentLogins: string;
  };
  otherParams: {
    enableProductTrialDefault: boolean;
    allowAddonPurchaseOnline: boolean;
    autoProvisionModulesOnPlanChange: boolean;
    enableSystemAnnouncements: boolean;
    enableUsageQuotaMonitoring: boolean;
  };
}

export const TENANT_SCOPE_OPTIONS = [
  { id: 'foyer-tech', label: 'Tenant Foyer Technology Pvt. Ltd.' },
  { id: 'global', label: 'All Tenants (Global Default)' },
  { id: 'pegatto-it', label: 'Pegatto IT Solutions' },
  { id: 'acme-corp', label: 'Acme Enterprise Corp.' },
];

export const DEFAULT_SYSTEM_PARAMETERS: SystemParametersConfig = {
  masterData: [
    {
      id: 'industry-types',
      label: 'Industry Types',
      items: ['Education & EdTech', 'Information Technology', 'Healthcare', 'Retail & E-Commerce', 'Real Estate', 'Manufacturing'],
    },
    {
      id: 'countries-states',
      label: 'Countries & States',
      items: ['India (28 States, 8 UTs)', 'United States (50 States)', 'United Kingdom', 'United Arab Emirates', 'Singapore'],
    },
    {
      id: 'currencies',
      label: 'Currencies & Exchange Rates',
      items: ['INR (₹)', 'USD ($)', 'EUR (€)', 'GBP (£)', 'AED (د.إ)', 'SGD (S$)'],
    },
    {
      id: 'languages',
      label: 'Languages',
      items: ['English (India)', 'English (US)', 'Hindi', 'Spanish', 'French'],
    },
    {
      id: 'time-zones',
      label: 'Time Zones',
      items: ['(GMT+05:30) India (IST)', 'UTC', '(GMT-05:00) Eastern Time', '(GMT+04:00) Dubai (GST)'],
    },
    {
      id: 'holiday-calendar',
      label: 'Holiday Calendar',
      items: ['Republic Day (26 Jan)', 'Independence Day (15 Aug)', 'Gandhi Jayanti (02 Oct)', 'Christmas (25 Dec)'],
    },
  ],
  numberingRules: [
    { id: 'rule-ten', entity: 'Tenant', prefix: 'TEN', format: 'TEN-#####', nextNo: 'TEN-01024' },
    { id: 'rule-cus', entity: 'Customer', prefix: 'CUS', format: 'CUS-#####', nextNo: 'CUS-00567' },
    { id: 'rule-par', entity: 'Partner', prefix: 'PAR', format: 'PAR-#####', nextNo: 'PAR-00189' },
    { id: 'rule-prj', entity: 'Project', prefix: 'PRJ', format: 'PRJ-#####', nextNo: 'PRJ-00276' },
  ],
  preferences: {
    multiTenantMode: true,
    auditLogging: true,
    notificationsEmailWhatsapp: true,
    dataMaskingPii: true,
    selfTenantRegistration: false,
    showPartnerOption: true,
  },
  localization: {
    timeZone: '(GMT+05:30) India (IST)',
    dateFormat: 'DD MMM YYYY (03 Dec 2026)',
    timeFormat: '12 Hour (hh:mm AM/PM)',
    defaultLanguage: 'English (India)',
  },
  emailParams: {
    smtpProvider: 'GoDaddy (SMTP)',
    fromEmail: 'noreply@pegatto.in',
    fromName: 'Pegatto Platform',
    templateCount: 12,
  },
  fileStorage: {
    storageType: 'Cloud (S3 / Object Storage)',
    maxFileSize: '100 MB',
    allowedFileTypes: 'pdf, doc, docx, xls, xlsx, ppt, jpg, png',
    fileRetention: '3 Years',
  },
  apiLimits: {
    apiRateLimit: '1,000',
    maxApiKeysPerTenant: 10,
    defaultSessionTimeout: '30 Minutes',
    maxConcurrentLogins: '3',
  },
  otherParams: {
    enableProductTrialDefault: true,
    allowAddonPurchaseOnline: true,
    autoProvisionModulesOnPlanChange: false,
    enableSystemAnnouncements: true,
    enableUsageQuotaMonitoring: true,
  },
};
