export type BrandingTabSlug =
  | 'branding-appearance'
  | 'email-branding'
  | 'login-portal'
  | 'white-labeling'
  | 'custom-assets';

export interface BrandingAppearanceConfig {
  platformName: string;
  tagline: string;
  companyName: string;
  supportEmail: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  appTheme: 'light' | 'dark' | 'system';
  fontFamily: string;
  showTaglineOnLogin: boolean;
  compactSidebar: boolean;
  roundedCorners: boolean;
  enableAnimations: boolean;
  customCss: string;
}

export interface EmailTemplateItem {
  id: string;
  name: string;
  status: 'Active' | 'Inactive';
  subject: string;
  body: string;
}

export interface EmailBrandingConfig {
  enableBrandedEmails: boolean;
  fromName: string;
  fromEmail: string;
  replyToEmail: string;
  enableTracking: boolean;
  headerLogoUrl: string;
  headerColor: string;
  emailBackground: string;
  footerContent: string;
  showCompanyAddress: boolean;
  showSocialLinks: boolean;
  fontFamily: string;
  fontSize: string;
  primaryButtonColor: string;
  buttonTextColor: string;
  buttonStyle: 'Rounded' | 'Pill' | 'Square';
  templates: EmailTemplateItem[];
}

export interface LoginPortalConfig {
  enableCustomBranding: boolean;
  portalTitle: string;
  portalTagline: string;
  portalUrl: string;
  loginLogoUrl: string;
  faviconUrl: string;
  layoutStyle: 'Split (Image + Login Form)' | 'Centered Card' | 'Full-Screen Glass';
  backgroundType: 'Image' | 'Gradient' | 'Solid Color';
  backgroundImageUrl: string;
  overlayOpacity: number;
  showTaglineOnLogin: boolean;
  showProductIcons: boolean;
  loginCardStyle: 'Rounded with Shadow' | 'Flat Bordered' | 'Glassmorphic';
  showForgotPassword: boolean;
  showSignUpTrial: boolean;
  showHelpSupport: boolean;
  displaySocialLogin: boolean;
  socialProviders: {
    microsoft: boolean;
    google: boolean;
    linkedin: boolean;
  };
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}

export interface WhiteLabelingConfig {
  enableWhiteLabeling: boolean;
  brandName: string;
  brandTagline: string;
  supportEmail: string;
  supportPhone: string;
  websiteUrl: string;
  logoLightUrl: string;
  logoDarkUrl: string;
  faviconUrl: string;
  platformName: string;
  productName: string;
  hidePegattoReferences: boolean;
  helpDocsUrl: string;
  customFooterText: string;
  scope: {
    loginPage: boolean;
    userPortals: boolean;
    adminPortal: boolean;
    partnerPortal: boolean;
    emailsNotifications: boolean;
    helpCenter: boolean;
  };
  useCustomDomain: boolean;
  hidePoweredBy: boolean;
  useCustomTermsPrivacy: boolean;
}

export interface BrandingUiBundle {
  appearance: BrandingAppearanceConfig;
  email: EmailBrandingConfig;
  loginPortal: LoginPortalConfig;
  whiteLabel: WhiteLabelingConfig;
}

export const TENANT_OPTIONS = [
  { id: 'foyer-tech', label: 'Tenant Foyer Technology Pvt. Ltd.' },
  { id: 'global', label: 'All Tenants (Global Default)' },
  { id: 'pegatto-it', label: 'Pegatto IT Solutions' },
  { id: 'acme-corp', label: 'Acme Enterprise Corp.' },
];

export const DEFAULT_BRANDING_BUNDLE: BrandingUiBundle = {
  appearance: {
    platformName: 'Pegatto',
    tagline: 'Never Miss a Lead. Never Miss an Opportunity.',
    companyName: 'Foyer Technology Pvt. Ltd.',
    supportEmail: 'support@foyertech.com',
    logoUrl: '',
    faviconUrl: '',
    primaryColor: '#6222cc',
    secondaryColor: '#00B4FF',
    accentColor: '#FF4D8D',
    backgroundColor: '#F8FAFC',
    appTheme: 'light',
    fontFamily: 'Inter (Recommended)',
    showTaglineOnLogin: true,
    compactSidebar: false,
    roundedCorners: true,
    enableAnimations: true,
    customCss: `/* Custom CSS */\n:root {\n  --primary: #6222cc;\n  --sidebar-bg: #0b0f26;\n}`,
  },
  email: {
    enableBrandedEmails: true,
    fromName: 'Pegatto',
    fromEmail: 'noreply@pegatto.in',
    replyToEmail: 'support@foyertech.com',
    enableTracking: true,
    headerLogoUrl: '',
    headerColor: '#6222cc',
    emailBackground: '#F8FAFC',
    footerContent:
      '© 2026 Foyer Technology Pvt. Ltd. All rights reserved.\nPegatto® is a registered trademark of Foyer Technology Pvt. Ltd.',
    showCompanyAddress: true,
    showSocialLinks: true,
    fontFamily: 'Inter (Recommended)',
    fontSize: '14 px',
    primaryButtonColor: '#6222cc',
    buttonTextColor: '#FFFFFF',
    buttonStyle: 'Rounded',
    templates: [
      {
        id: 'user-invitation',
        name: 'User Invitation',
        status: 'Active',
        subject: 'You are invited to join Pegatto Workspace',
        body: 'You have been invited to collaborate on Pegatto. Click below to accept your invitation and set your password.',
      },
      {
        id: 'tenant-activation',
        name: 'Tenant Activation',
        status: 'Active',
        subject: 'Your Pegatto Tenant Account is Active',
        body: 'Your organization workspace has been provisioned and is ready for onboarding.',
      },
      {
        id: 'subscription-confirmation',
        name: 'Subscription Confirmation',
        status: 'Active',
        subject: 'Subscription Activated – Pegatto Education Pro',
        body: 'Your subscription to Pegatto Education Pro has been successfully activated!',
      },
      {
        id: 'payment-receipt',
        name: 'Payment Receipt / Invoice',
        status: 'Active',
        subject: 'Payment Receipt for Invoice #INV-2026-041',
        body: 'Thank you for your payment. Your invoice receipt is attached for your records.',
      },
      {
        id: 'trial-confirmation',
        name: 'Trial Confirmation',
        status: 'Active',
        subject: 'Welcome to your 14-Day Pegatto Free Trial',
        body: 'Your free trial is live! Explore all modules and invite your team members.',
      },
      {
        id: 'password-reset',
        name: 'Password Reset',
        status: 'Active',
        subject: 'Reset your Pegatto password',
        body: 'We received a request to reset your password. Use the secure button below within 30 minutes.',
      },
    ],
  },
  loginPortal: {
    enableCustomBranding: true,
    portalTitle: 'Pegatto Business Suite',
    portalTagline: 'Never Miss a Lead. Never Miss an Opportunity.',
    portalUrl: 'login.pegatto.in',
    loginLogoUrl: '',
    faviconUrl: '',
    layoutStyle: 'Split (Image + Login Form)',
    backgroundType: 'Image',
    backgroundImageUrl: '',
    overlayOpacity: 40,
    showTaglineOnLogin: true,
    showProductIcons: true,
    loginCardStyle: 'Rounded with Shadow',
    showForgotPassword: true,
    showSignUpTrial: true,
    showHelpSupport: true,
    displaySocialLogin: true,
    socialProviders: {
      microsoft: true,
      google: true,
      linkedin: false,
    },
    primaryColor: '#6222cc',
    secondaryColor: '#00B4FF',
    accentColor: '#FF4D8D',
  },
  whiteLabel: {
    enableWhiteLabeling: true,
    brandName: 'Your Company',
    brandTagline: 'Your Business, On One Platform',
    supportEmail: 'support@yourcompany.com',
    supportPhone: '+91 98765 43210',
    websiteUrl: 'https://www.yourcompany.com',
    logoLightUrl: '',
    logoDarkUrl: '',
    faviconUrl: '',
    platformName: 'Business Suite',
    productName: 'Academy',
    hidePegattoReferences: true,
    helpDocsUrl: 'https://help.yourcompany.com',
    customFooterText: '© 2026 Your Company. All rights reserved.',
    scope: {
      loginPage: true,
      userPortals: true,
      adminPortal: true,
      partnerPortal: true,
      emailsNotifications: true,
      helpCenter: true,
    },
    useCustomDomain: true,
    hidePoweredBy: true,
    useCustomTermsPrivacy: true,
  },
};
