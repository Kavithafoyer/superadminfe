'use client';

import React, { useRef, useState } from 'react';
import {
  Monitor,
  Tablet,
  Smartphone,
  Images,
  Eye,
  Layout,
  Link2,
  Palette,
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
import { ColorField, InfoHint, ToggleSwitch, readImageFile } from './sharedControls';
import type { LoginPortalConfig } from './types';

export function LoginPortalBrandingTab({
  value,
  onChange,
}: {
  value: LoginPortalConfig;
  onChange: (next: LoginPortalConfig) => void;
}) {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  const update = <K extends keyof LoginPortalConfig>(
    key: K,
    val: LoginPortalConfig[K]
  ) => {
    onChange({ ...value, [key]: val });
  };

  return (
    <div className="space-y-5">
      <div
        className={cn(
          'grid grid-cols-1 xl:grid-cols-12 gap-5 items-start transition-opacity'
        )}
      >
        {/* Left & Middle Controls (7 cols) */}
        <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Portal Branding */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                  <Monitor className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Portal Branding</h3>
                  <p className="text-[11px] text-muted-foreground">
                    Configure the look and feel of login and portal pages.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <ToggleSwitch
                  checked={value.enableCustomBranding}
                  onCheckedChange={(v) => update('enableCustomBranding', v)}
                  label="Enable Custom Branding"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  Portal Title <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={value.portalTitle}
                  onChange={(e) => update('portalTitle', e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">Portal Tagline</Label>
                <Input
                  value={value.portalTagline}
                  onChange={(e) => update('portalTagline', e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <Label className="text-xs font-medium">Portal URL (Subdomain)</Label>
                  <InfoHint text="Custom subdomain where your tenants and users sign in." />
                </div>
                <Input
                  value={value.portalUrl}
                  onChange={(e) => update('portalUrl', e.target.value)}
                  className="h-9 text-xs font-mono"
                />
              </div>
            </div>
          </section>

          {/* Logo & Favicon */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Images className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Logo &amp; Favicon</h3>
                <p className="text-[11px] text-muted-foreground">
                  Upload logos for login and portal.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col items-center justify-between rounded-xl border border-border bg-muted/30 p-3 text-center gap-2">
                <div className="h-12 flex items-center justify-center">
                  {value.loginLogoUrl ? (
                    <img src={value.loginLogoUrl} alt="Login logo" className="max-h-10 object-contain" />
                  ) : (
                    <span className="text-xs font-bold text-foreground">Pegatto</span>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground">Login Logo (300&times;100)</p>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      readImageFile(f, (u) => {
                        update('loginLogoUrl', u);
                        toast.success('Login logo updated');
                      });
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => logoInputRef.current?.click()}
                  className="w-full h-8 text-[11px] border-[#6222cc]/30 text-[#6222cc] dark:text-purple-300"
                >
                  <Upload className="h-3 w-3 mr-1" />
                  Upload Logo
                </Button>
              </div>

              <div className="flex flex-col items-center justify-between rounded-xl border border-border bg-muted/30 p-3 text-center gap-2">
                <div className="h-12 flex items-center justify-center">
                  {value.faviconUrl ? (
                    <img src={value.faviconUrl} alt="Favicon" className="h-9 w-9 object-contain rounded" />
                  ) : (
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-white font-bold text-xs"
                      style={{ backgroundColor: '#0b0f26', border: `2px solid ${value.primaryColor}` }}
                    >
                      P
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground">Favicon (32&times;32)</p>
                <input
                  ref={faviconInputRef}
                  type="file"
                  accept="image/*,.ico"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      readImageFile(f, (u) => {
                        update('faviconUrl', u);
                        toast.success('Portal favicon updated');
                      });
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => faviconInputRef.current?.click()}
                  className="w-full h-8 text-[11px] border-[#6222cc]/30 text-[#6222cc] dark:text-purple-300"
                >
                  <Upload className="h-3 w-3 mr-1" />
                  Upload Favicon
                </Button>
              </div>
            </div>
          </section>

          {/* Login Page Design */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
            <div className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Layout className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Login Page Design</h3>
                <p className="text-[11px] text-muted-foreground">
                  Customize the login page layout and content.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="space-y-1">
                <Label className="text-xs font-medium">Layout Style</Label>
                <select
                  value={value.layoutStyle}
                  onChange={(e) =>
                    update('layoutStyle', e.target.value as LoginPortalConfig['layoutStyle'])
                  }
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="Split (Image + Login Form)">Split (Image + Login Form)</option>
                  <option value="Centered Card">Centered Card</option>
                  <option value="Full-Screen Glass">Full-Screen Glass</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">Background Type</Label>
                <select
                  value={value.backgroundType}
                  onChange={(e) =>
                    update(
                      'backgroundType',
                      e.target.value as LoginPortalConfig['backgroundType']
                    )
                  }
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="Image">Image</option>
                  <option value="Gradient">Gradient</option>
                  <option value="Solid Color">Solid Color</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <div className="h-10 w-16 rounded-lg border border-border overflow-hidden bg-gradient-to-br from-purple-700 to-indigo-900 shrink-0">
                  {value.backgroundImageUrl && (
                    <img
                      src={value.backgroundImageUrl}
                      alt="Background"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <input
                  ref={bgInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      readImageFile(f, (u) => {
                        update('backgroundImageUrl', u);
                        toast.success('Background image updated');
                      });
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => bgInputRef.current?.click()}
                  className="h-8 text-xs"
                >
                  <Upload className="h-3 w-3 mr-1" />
                  Change
                </Button>
                {value.backgroundImageUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    onClick={() => update('backgroundImageUrl', '')}
                    aria-label="Remove background"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">Overlay Opacity</span>
                  <span className="font-semibold text-muted-foreground">
                    {value.overlayOpacity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={90}
                  value={value.overlayOpacity}
                  onChange={(e) => update('overlayOpacity', Number(e.target.value))}
                  className="w-full accent-[#6222cc] cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <span>Show Tagline on Login</span>
                <ToggleSwitch
                  checked={value.showTaglineOnLogin}
                  onCheckedChange={(v) => update('showTaglineOnLogin', v)}
                />
              </div>
              <div className="flex items-center justify-between text-xs">
                <span>Show Product Icons</span>
                <ToggleSwitch
                  checked={value.showProductIcons}
                  onCheckedChange={(v) => update('showProductIcons', v)}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">Login Card Style</Label>
                <select
                  value={value.loginCardStyle}
                  onChange={(e) =>
                    update(
                      'loginCardStyle',
                      e.target.value as LoginPortalConfig['loginCardStyle']
                    )
                  }
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="Rounded with Shadow">Rounded with Shadow</option>
                  <option value="Flat Bordered">Flat Bordered</option>
                  <option value="Glassmorphic">Glassmorphic</option>
                </select>
              </div>
            </div>
          </section>

          {/* Portal Access & Links + Portal Theme Colors */}
          <div className="space-y-5">
            <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                  <Link2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Portal Access &amp; Links
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Configure portal links and text.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span>Show &quot;Forgot Password&quot;</span>
                  <ToggleSwitch
                    checked={value.showForgotPassword}
                    onCheckedChange={(v) => update('showForgotPassword', v)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span>Show &quot;Sign Up / Trial&quot;</span>
                  <ToggleSwitch
                    checked={value.showSignUpTrial}
                    onCheckedChange={(v) => update('showSignUpTrial', v)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span>Show &quot;Help / Support&quot;</span>
                  <ToggleSwitch
                    checked={value.showHelpSupport}
                    onCheckedChange={(v) => update('showHelpSupport', v)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span>Display Social Login (SSO)</span>
                  <ToggleSwitch
                    checked={value.displaySocialLogin}
                    onCheckedChange={(v) => update('displaySocialLogin', v)}
                  />
                </div>
              </div>

              {value.displaySocialLogin && (
                <div className="pt-1 space-y-1.5">
                  <p className="text-[11px] font-semibold text-muted-foreground">
                    Social / SSO Providers
                  </p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {(
                      [
                        ['microsoft', 'Microsoft'],
                        ['google', 'Google'],
                        ['linkedin', 'LinkedIn'],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="flex items-center gap-1.5 cursor-pointer">
                        <Checkbox
                          checked={value.socialProviders[key]}
                          onCheckedChange={(c) =>
                            update('socialProviders', {
                              ...value.socialProviders,
                              [key]: Boolean(c),
                            })
                          }
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                  <Palette className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Portal Theme Colors</h3>
                  <p className="text-[11px] text-muted-foreground">
                    Set theme colors for the login/portal.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <ColorField
                  label="Primary Color"
                  value={value.primaryColor}
                  onChange={(v) => update('primaryColor', v)}
                />
                <ColorField
                  label="Secondary Color"
                  value={value.secondaryColor}
                  onChange={(v) => update('secondaryColor', v)}
                />
                <ColorField
                  label="Accent Color"
                  value={value.accentColor}
                  onChange={(v) => update('accentColor', v)}
                />
              </div>
            </section>
          </div>
        </div>

        {/* Right Column: Live Login Portal Preview (5 cols) */}
        <section className="xl:col-span-5 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Eye className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Login Portal Preview</h3>
                <p className="text-[11px] text-muted-foreground">
                  See how your login page will look for users.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-border p-1 bg-muted/30">
              {(
                [
                  { id: 'desktop', icon: Monitor },
                  { id: 'tablet', icon: Tablet },
                  { id: 'mobile', icon: Smartphone },
                ] as const
              ).map((d) => {
                const Icon = d.icon;
                const active = previewDevice === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setPreviewDevice(d.id)}
                    aria-label={`${d.id} preview`}
                    className={cn(
                      'p-1.5 rounded-md cursor-pointer transition-colors',
                      active
                        ? 'bg-[#6222cc] text-white'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preview Frame */}
          <div className="flex justify-center">
            <div
              className={cn(
                'relative w-full rounded-xl overflow-hidden border border-border min-h-[360px] p-5 flex items-center justify-between gap-4 transition-all',
                previewDevice === 'mobile' && 'max-w-[300px] flex-col',
                previewDevice === 'tablet' && 'max-w-[420px]'
              )}
              style={{
                background:
                  value.backgroundType === 'Solid Color'
                    ? value.primaryColor
                    : `linear-gradient(135deg, #1e1b4b 0%, ${value.primaryColor} 55%, ${value.secondaryColor} 100%)`,
              }}
            >
              {value.backgroundImageUrl && value.backgroundType === 'Image' && (
                <img
                  src={value.backgroundImageUrl}
                  alt="Login background"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}
              <div
                className="absolute inset-0 bg-slate-950"
                style={{ opacity: value.overlayOpacity / 100 }}
              />

              {/* Left Brand Hero */}
              {value.layoutStyle === 'Split (Image + Login Form)' && previewDevice !== 'mobile' && (
                <div className="relative z-10 text-white space-y-3 flex-1 pr-2">
                  <div className="flex items-center gap-2">
                    {value.loginLogoUrl ? (
                      <img src={value.loginLogoUrl} alt="Logo" className="h-6 object-contain" />
                    ) : (
                      <span className="text-sm font-bold">Pegatto</span>
                    )}
                  </div>
                  <h4 className="text-base font-bold leading-snug">
                    {value.portalTitle || 'Pegatto Business Suite'}
                  </h4>
                  {value.showTaglineOnLogin && (
                    <p className="text-[11px] text-white/85 leading-relaxed">
                      {value.portalTagline}
                    </p>
                  )}
                  {value.showProductIcons && (
                    <div className="grid grid-cols-3 gap-1.5 pt-2">
                      {['Education', 'IT', 'People', 'Retail', 'Real Estate', 'CRM'].map((p) => (
                        <div
                          key={p}
                          className="rounded-md bg-white/10 border border-white/15 px-1.5 py-1 text-[9px] text-center text-white/90"
                        >
                          {p}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Login Card */}
              <div
                className={cn(
                  'relative z-10 bg-white text-slate-900 p-4 space-y-2.5 w-full max-w-[230px] mx-auto',
                  value.loginCardStyle === 'Rounded with Shadow' && 'rounded-xl shadow-lg',
                  value.loginCardStyle === 'Flat Bordered' && 'rounded-lg border border-slate-200',
                  value.loginCardStyle === 'Glassmorphic' &&
                    'rounded-xl bg-white/90 backdrop-blur-md shadow-lg'
                )}
              >
                <div className="text-center">
                  <p className="text-xs font-bold text-slate-900">Welcome Back</p>
                  <p className="text-[10px] text-slate-500">Sign in to your account</p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 h-7 rounded-md border border-slate-200 px-2 text-[10px] text-slate-400">
                    <User className="h-3 w-3" />
                    <span>Email or Username</span>
                  </div>
                  <div className="flex items-center gap-1.5 h-7 rounded-md border border-slate-200 px-2 text-[10px] text-slate-400">
                    <Lock className="h-3 w-3" />
                    <span>Password</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-slate-500">Remember me</span>
                  {value.showForgotPassword && (
                    <span style={{ color: value.primaryColor }} className="font-medium">
                      Forgot Password?
                    </span>
                  )}
                </div>

                <div
                  className="h-7 rounded-md flex items-center justify-center text-[11px] font-semibold text-white"
                  style={{ backgroundColor: value.primaryColor }}
                >
                  Sign In
                </div>

                {value.displaySocialLogin && (
                  <div className="pt-1 space-y-1">
                    <p className="text-[9px] text-center text-slate-400">or sign in with</p>
                    <div className="flex justify-center gap-1.5 text-[9px] font-medium text-slate-700">
                      {value.socialProviders.microsoft && (
                        <span className="border border-slate-200 rounded px-2 py-0.5">Microsoft</span>
                      )}
                      {value.socialProviders.google && (
                        <span className="border border-slate-200 rounded px-2 py-0.5">Google</span>
                      )}
                      {value.socialProviders.linkedin && (
                        <span className="border border-slate-200 rounded px-2 py-0.5">LinkedIn</span>
                      )}
                    </div>
                  </div>
                )}

                {value.showSignUpTrial && (
                  <p className="text-[9px] text-center text-slate-500">
                    New here?{' '}
                    <span style={{ color: value.primaryColor }} className="font-semibold">
                      Start Free Trial
                    </span>
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
