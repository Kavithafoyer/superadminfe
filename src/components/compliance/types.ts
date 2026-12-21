export interface CompliancePolicy {
  id: string;
  name: string;
  version: string;
  status: 'Active' | 'Draft';
  owner: string;
  updatedAt: string;
}

export interface ComplianceConfig {
  standards: {
    iso27001: boolean;
    gdpr: boolean;
    dpdpIndia: boolean;
    soc2: boolean;
    hipaa: boolean;
    others: boolean;
    otherStandardText: string;
  };
  policies: CompliancePolicy[];
  assessments: {
    assessmentType: string;
    assessmentFrequency: string;
    securityControlsReview: boolean;
    accessPermissionReview: boolean;
    dataProtectionControls: boolean;
    vulnerabilityRiskReview: boolean;
    thirdPartyCompliance: boolean;
  };
  regulatory: {
    primaryDataRegion: string;
    applicableRegulations: string[];
    dataRetentionDefault: string;
    breachNotificationWindow: string;
    enableRegulatoryAlerts: boolean;
  };
}

export const TENANT_SCOPE_OPTIONS = [
  { id: 'foyer-tech', label: 'Tenant Foyer Technology Pvt. Ltd.' },
  { id: 'global', label: 'All Tenants (Global Default)' },
  { id: 'pegatto-it', label: 'Pegatto IT Solutions' },
  { id: 'acme-corp', label: 'Acme Enterprise Corp.' },
];

export const REGULATION_OPTIONS = [
  'DPDP (India)',
  'GDPR (EU)',
  'ISO 27001',
  'SOC 2 Type II',
  'HIPAA (US)',
  'CCPA (California)',
];

export const DEFAULT_COMPLIANCE_CONFIG: ComplianceConfig = {
  standards: {
    iso27001: true,
    gdpr: true,
    dpdpIndia: true,
    soc2: false,
    hipaa: false,
    others: false,
    otherStandardText: '',
  },
  policies: [
    {
      id: 'pol-1',
      name: 'Information Security Policy',
      version: 'v2.0',
      status: 'Active',
      owner: 'CISO Office',
      updatedAt: '2026-11-28',
    },
    {
      id: 'pol-2',
      name: 'Data Privacy Policy',
      version: 'v2.1',
      status: 'Active',
      owner: 'Legal & Privacy',
      updatedAt: '2026-11-24',
    },
    {
      id: 'pol-3',
      name: 'Access Control Policy',
      version: 'v1.3',
      status: 'Active',
      owner: 'Security Ops',
      updatedAt: '2026-11-18',
    },
    {
      id: 'pol-4',
      name: 'Data Retention Policy',
      version: 'v1.2',
      status: 'Active',
      owner: 'Data Governance',
      updatedAt: '2026-11-12',
    },
    {
      id: 'pol-5',
      name: 'Incident Response Policy',
      version: 'v1.4',
      status: 'Active',
      owner: 'SOC Team',
      updatedAt: '2026-11-05',
    },
    {
      id: 'pol-6',
      name: 'Acceptable Use Policy',
      version: 'v1.1',
      status: 'Active',
      owner: 'HR & Legal',
      updatedAt: '2026-10-28',
    },
    {
      id: 'pol-7',
      name: 'Business Continuity Policy',
      version: 'v1.0',
      status: 'Active',
      owner: 'Infra Ops',
      updatedAt: '2026-10-15',
    },
    {
      id: 'pol-8',
      name: 'Vendor Risk Management Policy',
      version: 'v1.0',
      status: 'Active',
      owner: 'Procurement',
      updatedAt: '2026-10-02',
    },
  ],
  assessments: {
    assessmentType: 'Internal Assessment',
    assessmentFrequency: 'Quarterly',
    securityControlsReview: true,
    accessPermissionReview: true,
    dataProtectionControls: true,
    vulnerabilityRiskReview: true,
    thirdPartyCompliance: false,
  },
  regulatory: {
    primaryDataRegion: 'India',
    applicableRegulations: ['DPDP (India)', 'GDPR (EU)'],
    dataRetentionDefault: '3 Years',
    breachNotificationWindow: 'Within 72 Hours',
    enableRegulatoryAlerts: true,
  },
};
