export interface DataProtectionConfig {
  encryption: {
    encryptionAtRest: string;
    encryptionInTransit: string;
    encryptBackups: boolean;
    tenantSpecificKeys: boolean;
  };
  backupRecovery: {
    enableAutomatedBackup: boolean;
    backupFrequency: string;
    retentionPeriod: string;
    backupStorage: string;
  };
  dataRetention: {
    defaultRetentionPeriod: string;
    logRetentionPeriod: string;
    inactiveTenantData: string;
    autoPurgeExpiredData: boolean;
  };
  dataMasking: {
    maskPii: boolean;
    anonymizeTestUat: boolean;
    showUnmaskedAdminOnly: boolean;
  };
  dlp: {
    monitorBlockSensitiveExport: boolean;
    restrictBulkDownload: boolean;
    scanAttachments: boolean;
    alertOnViolation: boolean;
  };
  privacyConsent: {
    enableConsentManagement: boolean;
    captureStoreConsent: boolean;
    allowAnalyticsAnonymized: boolean;
    providePrivacyNotice: boolean;
  };
  exportDeletion: {
    allowDataExport: boolean;
    allowDataDeletion: boolean;
    rightToErase: boolean;
  };
  complianceResidency: {
    standards: {
      iso27001: boolean;
      gdpr: boolean;
      dpdpIndia: boolean;
      hipaa: boolean;
      others: boolean;
    };
    dataResidency: string;
  };
}

export const TENANT_SCOPE_OPTIONS = [
  { id: 'foyer-tech', label: 'Tenant Foyer Technology Pvt. Ltd.' },
  { id: 'global', label: 'All Tenants (Global Default)' },
  { id: 'pegatto-it', label: 'Pegatto IT Solutions' },
  { id: 'acme-corp', label: 'Acme Enterprise Corp.' },
];

export const DEFAULT_DATA_PROTECTION_CONFIG: DataProtectionConfig = {
  encryption: {
    encryptionAtRest: 'AES-256',
    encryptionInTransit: 'TLS 1.2 or higher',
    encryptBackups: true,
    tenantSpecificKeys: true,
  },
  backupRecovery: {
    enableAutomatedBackup: true,
    backupFrequency: 'Daily',
    retentionPeriod: '30 Days',
    backupStorage: 'Cloud (Encrypted)',
  },
  dataRetention: {
    defaultRetentionPeriod: '3 Years',
    logRetentionPeriod: '1 Year',
    inactiveTenantData: 'Archive after 180 Days',
    autoPurgeExpiredData: true,
  },
  dataMasking: {
    maskPii: true,
    anonymizeTestUat: true,
    showUnmaskedAdminOnly: false,
  },
  dlp: {
    monitorBlockSensitiveExport: true,
    restrictBulkDownload: true,
    scanAttachments: false,
    alertOnViolation: true,
  },
  privacyConsent: {
    enableConsentManagement: true,
    captureStoreConsent: true,
    allowAnalyticsAnonymized: false,
    providePrivacyNotice: true,
  },
  exportDeletion: {
    allowDataExport: true,
    allowDataDeletion: true,
    rightToErase: true,
  },
  complianceResidency: {
    standards: {
      iso27001: true,
      gdpr: true,
      dpdpIndia: true,
      hipaa: false,
      others: false,
    },
    dataResidency: 'India (Primary)',
  },
};
