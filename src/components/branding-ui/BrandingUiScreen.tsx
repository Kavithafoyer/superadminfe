'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Palette,
  Mail,
  LogIn,
  Tag,
  Images,
  Building2,
  RotateCcw,
  X,
  Save,
} from 'lucide-react';
import { toast } from 'sonner';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import { normalizeApiUrl } from '@/service/apiClient';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CustomAssetsScreen } from '@/components/custom-assets/CustomAssetsScreen';
import { BrandingAppearanceTab } from './BrandingAppearanceTab';
import { EmailBrandingTab } from './EmailBrandingTab';
import { LoginPortalBrandingTab } from './LoginPortalBrandingTab';
import { WhiteLabelingTab } from './WhiteLabelingTab';
import {
  DEFAULT_BRANDING_BUNDLE,
  TENANT_OPTIONS,
  type BrandingTabSlug,
  type BrandingUiBundle,
} from './types';

const BRANDING_TABS: {
  slug: BrandingTabSlug;
  label: string;
  subtitle: string;
  icon: React.ElementType;
}[] = [
  {
    slug: 'branding-appearance',
    label: 'Branding & Appearance',
    subtitle: 'Customize the platform look and feel with your brand, colors, logo, and UI settings.',
    icon: Palette,
  },
  {
    slug: 'email-branding',
    label: 'Email Branding',
    subtitle: 'Customize the platform look and feel with your brand, colors, logo, and email templates.',
    icon: Mail,
  },
  {
    slug: 'login-portal',
    label: 'Login & Portal Branding',
    subtitle: 'Customize the platform look and feel with your brand, colors, logo, and portal (login) branding.',
    icon: LogIn,
  },
  {
    slug: 'white-labeling',
    label: 'White Labeling',
    subtitle: 'Configure white labeling to deliver a fully branded, vendor-neutral experience to your customers.',
    icon: Tag,
  },
  {
    slug: 'custom-assets',
    label: 'Custom Assets',
    subtitle: 'Manage custom branding assets like images, icons, banners, and other media used across the platform.',
    icon: Images,
  },
];

const STORAGE_KEY_PREFIX = 'pegatto_branding_ui_';

export function BrandingUiScreen({
  initialTab = 'branding-appearance',
}: {
  initialTab?: BrandingTabSlug;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<BrandingTabSlug>(initialTab);
  const { tenants: tenantList, selectedTenant, setSelectedTenant, selectedTenantId } = usePlatformTenants();
  const [savedBundle, setSavedBundle] = useState<BrandingUiBundle>(DEFAULT_BRANDING_BUNDLE);
  const [bundle, setBundle] = useState<BrandingUiBundle>(DEFAULT_BRANDING_BUNDLE);
  const [previewStats, setPreviewStats] = useState<Array<{ label: string; val: string }>>([
    { label: 'Tenants', val: '0' },
    { label: 'Profiles', val: '0' },
    { label: 'Assets', val: '0' },
  ]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setPreviewStats((prev) => [
      { label: 'Tenants', val: String(tenantList.length) },
      prev[1],
      prev[2],
    ]);
  }, [tenantList.length]);

  useEffect(() => {
    let active = true;
    const loadFromBackend = async () => {
      try {
        const [res, assetsRes, profilesRes] = await Promise.all([
          platformConfigApi.getBrandingSetting(selectedTenantId ?? undefined),
          platformConfigApi.getCustomAssetsAll(selectedTenantId ?? undefined).catch(() => []),
          platformConfigApi.getAccessProfiles(selectedTenantId ?? undefined).catch(() => []),
        ]);
        if (!active) return;

        const apiHost = normalizeApiUrl();
        const resolveMedia = (u?: string | null) =>
          u && !u.startsWith('http') && !u.startsWith('data:')
            ? `${apiHost}${u.startsWith('/') ? '' : '/'}${u}`
            : u || undefined;

        const assetsArr = Array.isArray(assetsRes) ? assetsRes : [];
        const profilesArr = Array.isArray(profilesRes) ? profilesRes : [];
        setPreviewStats([
          { label: 'Tenants', val: String(tenantList.length) },
          { label: 'Profiles', val: String(profilesArr.length) },
          { label: 'Assets', val: String(assetsArr.length) },
        ]);

        const logoFromAsset = assetsArr.find((a: any) =>
          String(a?.Asset_Category || '').toLowerCase().includes('logo')
        );
        const favFromAsset = assetsArr.find((a: any) =>
          String(a?.Asset_Category || '').toLowerCase().includes('favicon')
        );

        if (!res) return;
        const mapped: BrandingUiBundle = {
          ...DEFAULT_BRANDING_BUNDLE,
          appearance: {
            ...DEFAULT_BRANDING_BUNDLE.appearance,
            platformName: res.Branding_Platform_Name ?? DEFAULT_BRANDING_BUNDLE.appearance.platformName,
            tagline: res.Branding_Tagline ?? DEFAULT_BRANDING_BUNDLE.appearance.tagline,
            companyName: res.Branding_Company_Name ?? DEFAULT_BRANDING_BUNDLE.appearance.companyName,
            supportEmail: res.Branding_Support_Email ?? DEFAULT_BRANDING_BUNDLE.appearance.supportEmail,
            logoUrl: resolveMedia(res.Branding_Platform_Logo) ?? resolveMedia(logoFromAsset?.Asset_File) ?? DEFAULT_BRANDING_BUNDLE.appearance.logoUrl,
            faviconUrl: resolveMedia(res.Branding_Favicon) ?? resolveMedia(favFromAsset?.Asset_File) ?? DEFAULT_BRANDING_BUNDLE.appearance.faviconUrl,
            primaryColor: res.Branding_Primary_Color ?? DEFAULT_BRANDING_BUNDLE.appearance.primaryColor,
            secondaryColor: res.Branding_Secondary_Color ?? DEFAULT_BRANDING_BUNDLE.appearance.secondaryColor,
            accentColor: res.Branding_Accent_Color ?? DEFAULT_BRANDING_BUNDLE.appearance.accentColor,
            backgroundColor: res.Branding_Background_Color ?? DEFAULT_BRANDING_BUNDLE.appearance.backgroundColor,
            appTheme: ((res.Branding_Application_Theme || 'Light').toLowerCase() as 'light' | 'dark' | 'system'),
            fontFamily: res.Branding_Font_Family ?? DEFAULT_BRANDING_BUNDLE.appearance.fontFamily,
            showTaglineOnLogin: res.Branding_Show_Platform_Tagline_On_Login ?? DEFAULT_BRANDING_BUNDLE.appearance.showTaglineOnLogin,
            compactSidebar: res.Branding_Compact_Sidebar ?? DEFAULT_BRANDING_BUNDLE.appearance.compactSidebar,
            roundedCorners: res.Branding_Rounded_Corners ?? DEFAULT_BRANDING_BUNDLE.appearance.roundedCorners,
            enableAnimations: res.Branding_Enable_Animations_And_Transitions ?? DEFAULT_BRANDING_BUNDLE.appearance.enableAnimations,
            customCss: res.Branding_Custom_CSS ?? DEFAULT_BRANDING_BUNDLE.appearance.customCss,
          },
          email: {
            ...DEFAULT_BRANDING_BUNDLE.email,
            enableBrandedEmails: res.Email_Enable_Branded_Emails ?? DEFAULT_BRANDING_BUNDLE.email.enableBrandedEmails,
            fromName: res.Email_From_Name ?? DEFAULT_BRANDING_BUNDLE.email.fromName,
            fromEmail: res.Email_From_Email ?? DEFAULT_BRANDING_BUNDLE.email.fromEmail,
            replyToEmail: res.Email_Reply_To_Email ?? DEFAULT_BRANDING_BUNDLE.email.replyToEmail,
            enableTracking: res.Email_Enable_Delivery_And_Open_Tracking ?? DEFAULT_BRANDING_BUNDLE.email.enableTracking,
            headerColor: res.Email_Header_Color ?? DEFAULT_BRANDING_BUNDLE.email.headerColor,
            emailBackground: res.Email_Background_Color ?? DEFAULT_BRANDING_BUNDLE.email.emailBackground,
            footerContent: res.Email_Footer_Content ?? DEFAULT_BRANDING_BUNDLE.email.footerContent,
            showCompanyAddress: res.Email_Show_Company_Address ?? DEFAULT_BRANDING_BUNDLE.email.showCompanyAddress,
            showSocialLinks: res.Email_Show_Social_Media_Links ?? DEFAULT_BRANDING_BUNDLE.email.showSocialLinks,
            fontFamily: res.Email_Font_Family ?? DEFAULT_BRANDING_BUNDLE.email.fontFamily,
            fontSize: res.Email_Font_Size ?? DEFAULT_BRANDING_BUNDLE.email.fontSize,
            primaryButtonColor: res.Email_Primary_Button_Color ?? DEFAULT_BRANDING_BUNDLE.email.primaryButtonColor,
            buttonTextColor: res.Email_Button_Text_Color ?? DEFAULT_BRANDING_BUNDLE.email.buttonTextColor,
            buttonStyle: (res.Email_Button_Style ?? DEFAULT_BRANDING_BUNDLE.email.buttonStyle) as any,
          },
          loginPortal: {
            ...DEFAULT_BRANDING_BUNDLE.loginPortal,
            enableCustomBranding: res.Login_Portal_Enable_Custom_Branding ?? DEFAULT_BRANDING_BUNDLE.loginPortal.enableCustomBranding,
            portalTitle: res.Login_Portal_Title ?? DEFAULT_BRANDING_BUNDLE.loginPortal.portalTitle,
            portalTagline: res.Login_Portal_Tagline ?? DEFAULT_BRANDING_BUNDLE.loginPortal.portalTagline,
            portalUrl: res.Login_Portal_URL_Subdomain ?? DEFAULT_BRANDING_BUNDLE.loginPortal.portalUrl,
            overlayOpacity: res.Login_Portal_Overlay_Opacity_Percent ?? DEFAULT_BRANDING_BUNDLE.loginPortal.overlayOpacity,
            showTaglineOnLogin: res.Login_Portal_Show_Tagline_On_Login ?? DEFAULT_BRANDING_BUNDLE.loginPortal.showTaglineOnLogin,
            showProductIcons: res.Login_Portal_Show_Product_Icons ?? DEFAULT_BRANDING_BUNDLE.loginPortal.showProductIcons,
            showForgotPassword: res.Login_Portal_Show_Forgot_Password ?? DEFAULT_BRANDING_BUNDLE.loginPortal.showForgotPassword,
            showSignUpTrial: res.Login_Portal_Show_Sign_Up_Trial ?? DEFAULT_BRANDING_BUNDLE.loginPortal.showSignUpTrial,
            showHelpSupport: res.Login_Portal_Show_Help_Support ?? DEFAULT_BRANDING_BUNDLE.loginPortal.showHelpSupport,
            displaySocialLogin: res.Login_Portal_Display_Social_Login_SSO ?? DEFAULT_BRANDING_BUNDLE.loginPortal.displaySocialLogin,
            socialProviders: {
              microsoft: res.Login_Portal_SSO_Microsoft ?? DEFAULT_BRANDING_BUNDLE.loginPortal.socialProviders.microsoft,
              google: res.Login_Portal_SSO_Google ?? DEFAULT_BRANDING_BUNDLE.loginPortal.socialProviders.google,
              linkedin: res.Login_Portal_SSO_LinkedIn ?? DEFAULT_BRANDING_BUNDLE.loginPortal.socialProviders.linkedin,
            },
            primaryColor: res.Login_Portal_Primary_Color ?? DEFAULT_BRANDING_BUNDLE.loginPortal.primaryColor,
            secondaryColor: res.Login_Portal_Secondary_Color ?? DEFAULT_BRANDING_BUNDLE.loginPortal.secondaryColor,
            accentColor: res.Login_Portal_Accent_Color ?? DEFAULT_BRANDING_BUNDLE.loginPortal.accentColor,
          },
          whiteLabel: {
            ...DEFAULT_BRANDING_BUNDLE.whiteLabel,
            enableWhiteLabeling: res.White_Label_Enable ?? DEFAULT_BRANDING_BUNDLE.whiteLabel.enableWhiteLabeling,
            brandName: res.White_Label_Brand_Name ?? DEFAULT_BRANDING_BUNDLE.whiteLabel.brandName,
            brandTagline: res.White_Label_Brand_Tagline ?? DEFAULT_BRANDING_BUNDLE.whiteLabel.brandTagline,
            supportEmail: res.White_Label_Support_Email ?? DEFAULT_BRANDING_BUNDLE.whiteLabel.supportEmail,
            supportPhone: res.White_Label_Support_Phone ?? DEFAULT_BRANDING_BUNDLE.whiteLabel.supportPhone,
            websiteUrl: res.White_Label_Website_URL ?? DEFAULT_BRANDING_BUNDLE.whiteLabel.websiteUrl,
            platformName: res.White_Label_Platform_Name ?? DEFAULT_BRANDING_BUNDLE.whiteLabel.platformName,
            productName: res.White_Label_Product_Name ?? DEFAULT_BRANDING_BUNDLE.whiteLabel.productName,
            hidePegattoReferences: res.White_Label_Hide_Pegatto_References ?? DEFAULT_BRANDING_BUNDLE.whiteLabel.hidePegattoReferences,
            helpDocsUrl: res.White_Label_Help_And_Docs_URL ?? DEFAULT_BRANDING_BUNDLE.whiteLabel.helpDocsUrl,
            customFooterText: res.White_Label_Custom_Footer_Text ?? DEFAULT_BRANDING_BUNDLE.whiteLabel.customFooterText,
          },
        };
        setSavedBundle(mapped);
        setBundle(mapped);
        return;
      } catch {
        // Fallback to localStorage if backend is offline
      }
      try {
        const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${selectedTenant}`);
        if (raw) {
          const parsed = JSON.parse(raw) as BrandingUiBundle;
          setSavedBundle(parsed);
          setBundle(parsed);
        } else {
          setSavedBundle(DEFAULT_BRANDING_BUNDLE);
          setBundle(DEFAULT_BRANDING_BUNDLE);
        }
      } catch {
        setSavedBundle(DEFAULT_BRANDING_BUNDLE);
        setBundle(DEFAULT_BRANDING_BUNDLE);
      }
    };
    loadFromBackend();
    return () => { active = false; };
  }, [selectedTenant, selectedTenantId]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(bundle) !== JSON.stringify(savedBundle),
    [bundle, savedBundle]
  );

  const activeMeta = useMemo(
    () => BRANDING_TABS.find((t) => t.slug === activeTab) || BRANDING_TABS[0],
    [activeTab]
  );

  const selectedTenantLabel = useMemo(
    () =>
      TENANT_OPTIONS.find((t) => t.id === selectedTenant)?.label ||
      'Tenant Foyer Technology Pvt. Ltd.',
    [selectedTenant]
  );

  const handleTabSwitch = (slug: BrandingTabSlug) => {
    setActiveTab(slug);
    router.push(`/branding-ui/${slug}`);
  };

  const handleSave = async () => {
    try {
      const dataUrlToFile = async (dataUrl: string, filename: string) => {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        return new File([blob], filename, { type: blob.type || 'image/png' });
      };

      if (bundle.appearance.logoUrl?.startsWith('data:')) {
        const fd = new FormData();
        fd.append('Asset_File', await dataUrlToFile(bundle.appearance.logoUrl, 'platform-logo.png'));
        fd.append('Asset_Name', `${bundle.appearance.platformName || 'Platform'} Logo`);
        fd.append('Asset_Category', 'Logos');
        fd.append('Asset_Usage', 'Header / Nav');
        fd.append('Asset_Status', 'Active');
        if (selectedTenantId != null) fd.append('Tenant_Id', String(selectedTenantId));
        await platformConfigApi.createCustomAsset(fd);
      }

      if (bundle.appearance.faviconUrl?.startsWith('data:')) {
        const fd = new FormData();
        fd.append('Asset_File', await dataUrlToFile(bundle.appearance.faviconUrl, 'platform-favicon.png'));
        fd.append('Asset_Name', `${bundle.appearance.platformName || 'Platform'} Favicon`);
        fd.append('Asset_Category', 'Favicons');
        fd.append('Asset_Usage', 'Browser Tab');
        fd.append('Asset_Status', 'Active');
        if (selectedTenantId != null) fd.append('Tenant_Id', String(selectedTenantId));
        await platformConfigApi.createCustomAsset(fd);
      }

      await platformConfigApi.saveBrandingSetting({
        Tenant_Id: selectedTenantId,
        Branding_Platform_Name: bundle.appearance.platformName,
        Branding_Tagline: bundle.appearance.tagline,
        Branding_Company_Name: bundle.appearance.companyName,
        Branding_Support_Email: bundle.appearance.supportEmail,
        Branding_Primary_Color: bundle.appearance.primaryColor,
        Branding_Secondary_Color: bundle.appearance.secondaryColor,
        Branding_Accent_Color: bundle.appearance.accentColor,
        Branding_Background_Color: bundle.appearance.backgroundColor,
        Branding_Application_Theme: bundle.appearance.appTheme.charAt(0).toUpperCase() + bundle.appearance.appTheme.slice(1),
        Branding_Font_Family: bundle.appearance.fontFamily,
        Branding_Show_Platform_Tagline_On_Login: bundle.appearance.showTaglineOnLogin,
        Branding_Compact_Sidebar: bundle.appearance.compactSidebar,
        Branding_Rounded_Corners: bundle.appearance.roundedCorners,
        Branding_Enable_Animations_And_Transitions: bundle.appearance.enableAnimations,
        Branding_Custom_CSS: bundle.appearance.customCss,
        Email_Enable_Branded_Emails: bundle.email.enableBrandedEmails,
        Email_From_Name: bundle.email.fromName,
        Email_From_Email: bundle.email.fromEmail,
        Email_Reply_To_Email: bundle.email.replyToEmail,
        Email_Enable_Delivery_And_Open_Tracking: bundle.email.enableTracking,
        Email_Header_Color: bundle.email.headerColor,
        Email_Background_Color: bundle.email.emailBackground,
        Email_Footer_Content: bundle.email.footerContent,
        Email_Show_Company_Address: bundle.email.showCompanyAddress,
        Email_Show_Social_Media_Links: bundle.email.showSocialLinks,
        Email_Font_Family: bundle.email.fontFamily,
        Email_Font_Size: bundle.email.fontSize,
        Email_Primary_Button_Color: bundle.email.primaryButtonColor,
        Email_Button_Text_Color: bundle.email.buttonTextColor,
        Email_Button_Style: bundle.email.buttonStyle,
        Login_Portal_Enable_Custom_Branding: bundle.loginPortal.enableCustomBranding,
        Login_Portal_Title: bundle.loginPortal.portalTitle,
        Login_Portal_Tagline: bundle.loginPortal.portalTagline,
        Login_Portal_URL_Subdomain: bundle.loginPortal.portalUrl,
        Login_Portal_Overlay_Opacity_Percent: bundle.loginPortal.overlayOpacity,
        Login_Portal_Show_Tagline_On_Login: bundle.loginPortal.showTaglineOnLogin,
        Login_Portal_Show_Product_Icons: bundle.loginPortal.showProductIcons,
        Login_Portal_Show_Forgot_Password: bundle.loginPortal.showForgotPassword,
        Login_Portal_Show_Sign_Up_Trial: bundle.loginPortal.showSignUpTrial,
        Login_Portal_Show_Help_Support: bundle.loginPortal.showHelpSupport,
        Login_Portal_Display_Social_Login_SSO: bundle.loginPortal.displaySocialLogin,
        Login_Portal_SSO_Microsoft: bundle.loginPortal.socialProviders.microsoft,
        Login_Portal_SSO_Google: bundle.loginPortal.socialProviders.google,
        Login_Portal_SSO_LinkedIn: bundle.loginPortal.socialProviders.linkedin,
        Login_Portal_Primary_Color: bundle.loginPortal.primaryColor,
        Login_Portal_Secondary_Color: bundle.loginPortal.secondaryColor,
        Login_Portal_Accent_Color: bundle.loginPortal.accentColor,
        White_Label_Enable: bundle.whiteLabel.enableWhiteLabeling,
        White_Label_Brand_Name: bundle.whiteLabel.brandName,
        White_Label_Brand_Tagline: bundle.whiteLabel.brandTagline,
        White_Label_Support_Email: bundle.whiteLabel.supportEmail,
        White_Label_Support_Phone: bundle.whiteLabel.supportPhone,
        White_Label_Website_URL: bundle.whiteLabel.websiteUrl,
        White_Label_Platform_Name: bundle.whiteLabel.platformName,
        White_Label_Product_Name: bundle.whiteLabel.productName,
        White_Label_Hide_Pegatto_References: bundle.whiteLabel.hidePegattoReferences,
        White_Label_Help_And_Docs_URL: bundle.whiteLabel.helpDocsUrl,
        White_Label_Custom_Footer_Text: bundle.whiteLabel.customFooterText,
      });
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save branding settings to database');
      return;
    }
    try {
      window.localStorage.setItem(
        `${STORAGE_KEY_PREFIX}${selectedTenant}`,
        JSON.stringify(bundle)
      );
    } catch {
      // Ignore storage quota errors
    }
    setSavedBundle(bundle);
    toast.success(`${activeMeta.label} settings saved for ${selectedTenantLabel}`);
  };

  const handleCancel = () => {
    setBundle(savedBundle);
    toast.info('Reverted unsaved changes');
  };

  const handleResetDefault = async () => {
    try {
      await platformConfigApi.resetBrandingSetting('all', selectedTenantId ?? undefined);
    } catch {
      // Ignore if backend is offline
    }
    setBundle(DEFAULT_BRANDING_BUNDLE);
    toast.info('Reset to default branding configuration. Click Save Changes to apply.');
  };

  const ActiveIcon = activeMeta.icon;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300 border border-[#6222cc]/15">
            <ActiveIcon className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Branding &amp; UI
              </h1>
              {hasUnsavedChanges && activeTab !== 'custom-assets' && (
                <Badge
                  variant="ghost"
                  className="bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 text-[11px]"
                >
                  Unsaved Changes
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">{activeMeta.subtitle}</p>
          </div>
        </div>

        {/* Tenant Scope Selector */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex items-center">
            <Building2 className="h-4 w-4 text-muted-foreground absolute left-3 pointer-events-none" />
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              aria-label="Select tenant"
              className="h-9 rounded-lg border border-border bg-card pl-9 pr-8 text-xs font-semibold text-foreground shadow-xs focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {tenantList.map((t) => (
                <option key={t} value={t}>
                  Tenant: {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 5-Tab Navigation Bar */}
      <div className="bg-card border border-border rounded-xl px-2 pt-1.5 shadow-xs overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {BRANDING_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.slug;
            return (
              <button
                key={tab.slug}
                type="button"
                onClick={() => handleTabSwitch(tab.slug)}
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-all cursor-pointer whitespace-nowrap',
                  isActive
                    ? 'border-[#6222cc] text-[#6222cc] dark:text-purple-300 font-semibold'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Sub-Module Content */}
      {activeTab === 'branding-appearance' && (
        <BrandingAppearanceTab
          value={bundle.appearance}
          onChange={(appearance) => setBundle((prev) => ({ ...prev, appearance }))}
          previewStats={previewStats}
        />
      )}

      {activeTab === 'email-branding' && (
        <EmailBrandingTab
          value={bundle.email}
          onChange={(email) => setBundle((prev) => ({ ...prev, email }))}
        />
      )}

      {activeTab === 'login-portal' && (
        <LoginPortalBrandingTab
          value={bundle.loginPortal}
          onChange={(loginPortal) => setBundle((prev) => ({ ...prev, loginPortal }))}
        />
      )}

      {activeTab === 'white-labeling' && (
        <WhiteLabelingTab
          value={bundle.whiteLabel}
          onChange={(whiteLabel) => setBundle((prev) => ({ ...prev, whiteLabel }))}
        />
      )}

      {activeTab === 'custom-assets' && <CustomAssetsScreen embedded />}

      {/* Bottom Action Bar for Tabs 1-4 */}
      {activeTab !== 'custom-assets' && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border rounded-xl px-5 py-3.5 shadow-sm">
          <Button
            type="button"
            variant="outline"
            onClick={handleResetDefault}
            className="h-9 text-xs font-medium gap-1.5 border-[#6222cc]/30 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to Default
          </Button>

          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={!hasUnsavedChanges}
              className="h-9 text-xs font-medium gap-1.5"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold px-4 gap-1.5 shadow-xs"
            >
              <Save className="h-3.5 w-3.5" />
              Save Changes
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
