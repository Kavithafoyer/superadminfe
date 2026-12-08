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
  const [selectedTenant, setSelectedTenant] = useState<string>('foyer-tech');
  const [savedBundle, setSavedBundle] = useState<BrandingUiBundle>(DEFAULT_BRANDING_BUNDLE);
  const [bundle, setBundle] = useState<BrandingUiBundle>(DEFAULT_BRANDING_BUNDLE);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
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
  }, [selectedTenant]);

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

  const handleSave = () => {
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

  const handleResetDefault = () => {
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
              {TENANT_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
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
