export interface GeneralSecurityConfig {
  securityPolicies: {
    passwordPolicy: string;
    minimumLength: number;
    requireUppercase: boolean;
    requireLowercase: boolean;
    requireNumber: boolean;
    requireSpecialChar: boolean;
    disallowCommonPasswords: boolean;
    passwordExpiry: string;
    passwordHistory: string;
    accountLockout: string;
  };
  mfa: {
    enableMfa: boolean;
    methods: {
      otpEmailSms: boolean;
      totp: boolean;
      fido2: boolean;
    };
    enforcement: 'All Users' | 'Admin & Internal Users Only' | 'Optional (User Choice)';
  };
  sso: {
    enableSso: boolean;
    provider: string;
    protocol: string;
    entityId: string;
    acsUrl: string;
    metadataUrl: string;
  };
  accessSession: {
    sessionTimeout: string;
    maxConcurrentSessions: string;
    idleWarning: string;
    terminateOnPasswordChange: boolean;
    restrictUntrustedIps: boolean;
    allowRememberMe: boolean;
  };
  ipRestrictions: {
    enableIpRestriction: boolean;
    mode: 'Allow All IPs (Default)' | 'Allow Only Specific IPs / IP Range' | 'Block Specific IPs / IP Range';
    ipListText: string;
  };
  securityHeaders: {
    enableHttps: boolean;
    enforceSecureHeaders: boolean;
    preventClickjacking: boolean;
    enableCsrfProtection: boolean;
  };
}

export const TENANT_SCOPE_OPTIONS = [
  { id: 'foyer-tech', label: 'Tenant Foyer Technology Pvt. Ltd.' },
  { id: 'global', label: 'All Tenants (Global Default)' },
  { id: 'pegatto-it', label: 'Pegatto IT Solutions' },
  { id: 'acme-corp', label: 'Acme Enterprise Corp.' },
];

export const DEFAULT_GENERAL_SECURITY_CONFIG: GeneralSecurityConfig = {
  securityPolicies: {
    passwordPolicy: 'Strong (Recommended)',
    minimumLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumber: true,
    requireSpecialChar: true,
    disallowCommonPasswords: false,
    passwordExpiry: '90 Days',
    passwordHistory: 'Last 5 passwords',
    accountLockout: 'After 5 failed attempts',
  },
  mfa: {
    enableMfa: true,
    methods: {
      otpEmailSms: true,
      totp: true,
      fido2: false,
    },
    enforcement: 'All Users',
  },
  sso: {
    enableSso: true,
    provider: 'Microsoft Entra (Azure AD)',
    protocol: 'SAML 2.0',
    entityId: 'https://sts.windows.net/pegatto-tenant-id/',
    acsUrl: 'https://auth.pegatto.com/sso/saml/callback',
    metadataUrl: 'https://login.microsoftonline.com/pegatto/federationmetadata/2007-06/federationmetadata.xml',
  },
  accessSession: {
    sessionTimeout: '30 Minutes',
    maxConcurrentSessions: '1 (Single Session)',
    idleWarning: '5 Minutes Before Timeout',
    terminateOnPasswordChange: true,
    restrictUntrustedIps: true,
    allowRememberMe: false,
  },
  ipRestrictions: {
    enableIpRestriction: true,
    mode: 'Allow All IPs (Default)',
    ipListText: '',
  },
  securityHeaders: {
    enableHttps: true,
    enforceSecureHeaders: true,
    preventClickjacking: true,
    enableCsrfProtection: true,
  },
};
