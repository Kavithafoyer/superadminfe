export type SecurityTabId =
  | 'general'
  | 'authentication'
  | 'access-control'
  | 'data-protection'
  | 'session-access'
  | 'compliance'
  | 'audit-monitoring';

export type AuthMode =
  | 'Username & Password'
  | 'Email & Password'
  | 'Passwordless (Magic Link / OTP)'
  | 'SSO Only';

export type PasswordProfile =
  | 'Strong (Recommended)'
  | 'Moderate'
  | 'Strict (Enterprise)'
  | 'Custom';

export type MfaEnforcement =
  | 'All Users'
  | 'Admin & Internal Users Only'
  | 'By Role / User Group'
  | 'Optional (User Choice)';

export type SsoProvider =
  | 'Microsoft Entra (Azure AD)'
  | 'Okta'
  | 'Google Workspace'
  | 'Auth0'
  | 'Ping Identity'
  | 'Custom SAML / OIDC';

export type SsoProtocol = 'SAML 2.0' | 'OpenID Connect (OIDC)' | 'OAuth 2.0';

export interface AuthenticationConfig {
  // Login Policy
  authMode: AuthMode;
  passwordProfile: PasswordProfile;
  enforceStrongPasswords: boolean;
  allowOnlyRegisteredUsers: boolean;
  allowSelfRegistration: boolean;
  blockAfterFailedAttempts: boolean;
  maxFailedAttempts: number;

  // MFA
  enableMfa: boolean;
  mfaMethods: {
    otpEmail: boolean;
    otpSms: boolean;
    totp: boolean;
    fido2: boolean;
  };
  mfaEnforcement: MfaEnforcement;

  // SSO
  enableSso: boolean;
  ssoProvider: SsoProvider;
  ssoProtocol: SsoProtocol;
  ssoEntityId: string;
  ssoAcsUrl: string;
  ssoMetadataUrl: string;

  // 2FA
  enable2fa: boolean;
  twoFaMethods: {
    totp: boolean;
    otpEmail: boolean;
    otpSms: boolean;
  };

  // Account Verification
  emailVerificationNewAccounts: boolean;
  phoneVerificationOtp: boolean;
  requireAdminApproval: boolean;
  verifyOnSensitiveActions: boolean;

  // Login Security Options
  sessionTimeout: string;
  rememberMe: boolean;
  restrictUntrustedIps: boolean;
  concurrentSessions: string;
}

export const TENANT_SCOPE_OPTIONS = [
  { id: 'global', label: 'All Tenants (Global Default)' },
  { id: 'foyer-tech', label: 'Tenant Foyer Technology Pvt. Ltd.' },
  { id: 'pegatto-it', label: 'Pegatto IT Solutions' },
  { id: 'acme-corp', label: 'Acme Enterprise Corp.' },
];

export const PASSWORD_PROFILE_DESCRIPTIONS: Record<PasswordProfile, string> = {
  'Strong (Recommended)':
    'Minimum 10 characters, uppercase, lowercase, number, and special character. Expires every 90 days.',
  Moderate:
    'Minimum 8 characters with letters and numbers. Suitable for standard internal portals.',
  'Strict (Enterprise)':
    'Minimum 14 characters, mixed case, digits, symbols, no last 10 password reuse, 60-day rotation.',
  Custom: 'Uses your organization-specific regex and complexity rules defined in System Preferences.',
};

export const DEFAULT_AUTHENTICATION_CONFIG: AuthenticationConfig = {
  authMode: 'Username & Password',
  passwordProfile: 'Strong (Recommended)',
  enforceStrongPasswords: true,
  allowOnlyRegisteredUsers: true,
  allowSelfRegistration: false,
  blockAfterFailedAttempts: false,
  maxFailedAttempts: 5,

  enableMfa: true,
  mfaMethods: {
    otpEmail: true,
    otpSms: true,
    totp: true,
    fido2: false,
  },
  mfaEnforcement: 'All Users',

  enableSso: true,
  ssoProvider: 'Microsoft Entra (Azure AD)',
  ssoProtocol: 'SAML 2.0',
  ssoEntityId: 'https://sts.windows.net/pegatto-tenant-id/',
  ssoAcsUrl: 'https://auth.pegatto.com/sso/saml/callback',
  ssoMetadataUrl: 'https://login.microsoftonline.com/pegatto/federationmetadata/2007-06/federationmetadata.xml',

  enable2fa: true,
  twoFaMethods: {
    totp: true,
    otpEmail: true,
    otpSms: true,
  },

  emailVerificationNewAccounts: true,
  phoneVerificationOtp: true,
  requireAdminApproval: false,
  verifyOnSensitiveActions: true,

  sessionTimeout: '30 Minutes',
  rememberMe: true,
  restrictUntrustedIps: true,
  concurrentSessions: '1 (Single Session)',
};
