'use client';

import React, { useRef } from 'react';
import {
  Tag,
  Building2,
  Images,
  Layers,
  Monitor,
  Settings,
  Eye,
  Upload,
  Trash2,
  User,
  Lock,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { InfoHint, ToggleSwitch, readImageFile } from './sharedControls';
import type { WhiteLabelingConfig } from './types';

export function WhiteLabelingTab({
  value,
  onChange,
}: {
  value: WhiteLabelingConfig;
  onChange: (next: WhiteLabelingConfig) => void;
}) {
  const lightRef = useRef<HTMLInputElement>(null);
  const darkRef = useRef<HTMLInputElement>(null);
  const favRef = useRef<HTMLInputElement>(null);

  const update = <K extends keyof WhiteLabelingConfig>(
    key: K,
    val: WhiteLabelingConfig[K]
  ) => {
    onChange({ ...value, [key]: val });
  };

  return (
    <div className="space-y-5">
      {/* Top Enable Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card border border-border rounded-xl px-5 py-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
            <Tag className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">White Labeling</h2>
            <p className="text-xs text-muted-foreground">
              Remove Pegatto branding and run the platform under your own brand.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold text-foreground">Enable White Labeling</span>
          <ToggleSwitch
            checked={value.enableWhiteLabeling}
            onCheckedChange={(v) => update('enableWhiteLabeling', v)}
            label="Enable White Labeling"
          />
        </div>
      </div>

      {/* Main 3-Column Grid */}
      <div
        className={cn(
          'grid grid-cols-1 xl:grid-cols-12 gap-5 items-start transition-opacity',
          !value.enableWhiteLabeling && 'opacity-55 pointer-events-none'
        )}
      >
        {/* Left Column: Brand Information + Brand Assets */}
        <div className="xl:col-span-4 space-y-5">
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
            <div className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Building2 className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Brand Information</h3>
                <p className="text-[11px] text-muted-foreground">
                  Set your brand name, logo and identity.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  Brand Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={value.brandName}
                  onChange={(e) => update('brandName', e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">Brand Tagline</Label>
                <Input
                  value={value.brandTagline}
                  onChange={(e) => update('brandTagline', e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">Support Email</Label>
                <Input
                  type="email"
                  value={value.supportEmail}
                  onChange={(e) => update('supportEmail', e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">Support Phone</Label>
                <Input
                  value={value.supportPhone}
                  onChange={(e) => update('supportPhone', e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">Website URL</Label>
                <Input
                  value={value.websiteUrl}
                  onChange={(e) => update('websiteUrl', e.target.value)}
                  className="h-9 text-xs font-mono"
                />
              </div>
            </div>
          </section>

          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
            <div className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Images className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Brand Assets</h3>
                <p className="text-[11px] text-muted-foreground">
                  Upload and manage your brand assets for UI and emails.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  label: 'Logo (Light)',
                  url: value.logoLightUrl,
                  refObj: lightRef,
                  key: 'logoLightUrl' as const,
                  darkBg: false,
                },
                {
                  label: 'Logo (Dark)',
                  url: value.logoDarkUrl,
                  refObj: darkRef,
                  key: 'logoDarkUrl' as const,
                  darkBg: true,
                },
                {
                  label: 'Favicon',
                  url: value.faviconUrl,
                  refObj: favRef,
                  key: 'faviconUrl' as const,
                  darkBg: false,
                },
              ].map((asset) => (
                <div key={asset.key} className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium w-24 shrink-0">{asset.label}</span>
                  <div
                    className={cn(
                      'flex-1 h-9 rounded-lg border border-border flex items-center justify-center px-2 text-xs font-semibold',
                      asset.darkBg ? 'bg-slate-900 text-white' : 'bg-muted/30 text-foreground'
                    )}
                  >
                    {asset.url ? (
                      <img src={asset.url} alt={asset.label} className="max-h-7 object-contain" />
                    ) : (
                      <span className="truncate">{value.brandName || 'Your Company'}</span>
                    )}
                  </div>
                  <input
                    ref={asset.refObj}
                    type="file"
                    accept="image/*,.ico"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        readImageFile(f, (u) => {
                          update(asset.key, u);
                          toast.success(`${asset.label} updated`);
                        });
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => asset.refObj.current?.click()}
                    className="h-8 text-xs"
                  >
                    <Upload className="h-3 w-3 mr-1" />
                    Upload
                  </Button>
                  {asset.url && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      onClick={() => update(asset.key, '')}
                      aria-label={`Remove ${asset.label}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Middle Column: Product & Platform Branding + Scope */}
        <div className="xl:col-span-4 space-y-5">
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
            <div className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Product &amp; Platform Branding
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Control product names and visible references.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="space-y-1">
                <Label className="text-xs font-medium">Platform Name (instead of Pegatto)</Label>
                <Input
                  value={value.platformName}
                  onChange={(e) => update('platformName', e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">Product Name (e.g., Education)</Label>
                <Input
                  value={value.productName}
                  onChange={(e) => update('productName', e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1.5 text-xs">
                  <span>Hide &quot;Pegatto&quot; References</span>
                  <InfoHint text="Replaces all default Pegatto mentions across UI, emails, and PDFs." />
                </div>
                <ToggleSwitch
                  checked={value.hidePegattoReferences}
                  onCheckedChange={(v) => update('hidePegattoReferences', v)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">Replace Help &amp; Docs URL</Label>
                <Input
                  value={value.helpDocsUrl}
                  onChange={(e) => update('helpDocsUrl', e.target.value)}
                  className="h-9 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">Custom Footer Text</Label>
                <Input
                  value={value.customFooterText}
                  onChange={(e) => update('customFooterText', e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>
          </section>

          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
            <div className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Monitor className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Portal Branding Scope</h3>
                <p className="text-[11px] text-muted-foreground">
                  Choose where white labeling applies.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {(
                [
                  ['loginPage', 'Login Page'],
                  ['userPortals', 'User Portals'],
                  ['adminPortal', 'Admin Portal'],
                  ['partnerPortal', 'Partner Portal'],
                  ['emailsNotifications', 'Emails & Notifications'],
                  ['helpCenter', 'Help Center'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={value.scope[key]}
                    onCheckedChange={(c) =>
                      update('scope', { ...value.scope, [key]: Boolean(c) })
                    }
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: White Label Preview + Advanced Settings */}
        <div className="xl:col-span-4 space-y-5">
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
            <div className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Eye className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">White Label Preview</h3>
                <p className="text-[11px] text-muted-foreground">
                  See how the platform will look for your customers.
                </p>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden bg-gradient-to-br from-indigo-950 via-[#6222cc] to-purple-500 p-4 flex items-center justify-between gap-3 min-h-[210px]">
              <div className="text-white space-y-1.5 flex-1">
                <p className="text-xs font-bold">{value.brandName || 'Your Company'}</p>
                <p className="text-sm font-bold leading-tight">
                  {value.platformName || 'Business Suite'}
                </p>
                <p className="text-[10px] text-white/85">
                  {value.brandTagline || 'Your Business, On One Platform.'}
                </p>
              </div>

              <div className="bg-white text-slate-900 rounded-xl p-3 w-44 shadow-md space-y-2 shrink-0">
                <p className="text-[11px] font-bold text-center">Welcome Back</p>
                <div className="flex items-center gap-1 h-6 rounded border border-slate-200 px-1.5 text-[9px] text-slate-400">
                  <User className="h-2.5 w-2.5" />
                  <span>Email or Username</span>
                </div>
                <div className="flex items-center gap-1 h-6 rounded border border-slate-200 px-1.5 text-[9px] text-slate-400">
                  <Lock className="h-2.5 w-2.5" />
                  <span>Password</span>
                </div>
                <div className="h-6 rounded bg-[#6222cc] text-white text-[10px] font-semibold flex items-center justify-center">
                  Sign In
                </div>
              </div>
            </div>
          </section>

          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
            <div className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Settings className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Advanced Settings</h3>
                <p className="text-[11px] text-muted-foreground">
                  Additional white labeling options.
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span>Use Custom Domain (CNAME)</span>
                  <InfoHint text="Point your custom domain via CNAME record to host portals on your own URL." />
                </div>
                <ToggleSwitch
                  checked={value.useCustomDomain}
                  onCheckedChange={(v) => update('useCustomDomain', v)}
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span>Hide &quot;Powered by&quot; Text</span>
                  <InfoHint text="Removes platform attribution from login footers and emails." />
                </div>
                <ToggleSwitch
                  checked={value.hidePoweredBy}
                  onCheckedChange={(v) => update('hidePoweredBy', v)}
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span>Use Custom Terms &amp; Privacy Links</span>
                  <InfoHint text="Display your own Terms of Service and Privacy Policy URLs." />
                </div>
                <ToggleSwitch
                  checked={value.useCustomTermsPrivacy}
                  onCheckedChange={(v) => update('useCustomTermsPrivacy', v)}
                />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
