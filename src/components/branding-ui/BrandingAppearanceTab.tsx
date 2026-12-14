'use client';

import React, { useRef } from 'react';
import {
  FileText,
  Images,
  Eye,
  Palette,
  Monitor,
  Sun,
  Moon,
  Type,
  LayoutGrid,
  Code2,
  Upload,
  CheckCircle2,
  Bell,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ColorField, ToggleSwitch, readImageFile } from './sharedControls';
import type { BrandingAppearanceConfig } from './types';

export function BrandingAppearanceTab({
  value,
  onChange,
  previewStats,
}: {
  value: BrandingAppearanceConfig;
  onChange: (next: BrandingAppearanceConfig) => void;
  previewStats?: Array<{ label: string; val: string }>;
}) {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);

  const update = <K extends keyof BrandingAppearanceConfig>(
    key: K,
    val: BrandingAppearanceConfig[K]
  ) => {
    onChange({ ...value, [key]: val });
  };

  return (
    <div className="space-y-5">
      {/* Top 2 Rows: Left/Center Controls + Right Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Brand Identity */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
                <FileText className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">Brand Identity</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Set your organization&apos;s brand information.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  Platform Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={value.platformName}
                  onChange={(e) => update('platformName', e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">Tagline</Label>
                <Input
                  value={value.tagline}
                  onChange={(e) => update('tagline', e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">Company Name</Label>
                <Input
                  value={value.companyName}
                  onChange={(e) => update('companyName', e.target.value)}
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
            </div>
          </section>

          {/* Logo & Favicon */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
                <Images className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">Logo & Favicon</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Upload platform logo and favicon.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col items-center justify-between rounded-xl border border-border bg-muted/30 p-3 text-center gap-2">
                <div className="h-14 flex items-center justify-center w-full">
                  {value.logoUrl ? (
                    <img
                      src={value.logoUrl}
                      alt="Platform logo"
                      className="max-h-12 max-w-full object-contain"
                    />
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-white text-xs font-bold"
                        style={{ backgroundColor: value.primaryColor }}
                      >
                        {value.platformName.slice(0, 1).toUpperCase() || 'P'}
                      </span>
                      <span className="text-sm font-bold text-foreground">
                        {value.platformName || 'Pegatto'}
                      </span>
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-foreground">Platform Logo</p>
                  <p className="text-[10px] text-muted-foreground">300 &times; 80 px</p>
                </div>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      readImageFile(file, (url) => {
                        update('logoUrl', url);
                        toast.success('Platform logo updated');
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
                <div className="h-14 flex items-center justify-center w-full">
                  {value.faviconUrl ? (
                    <img
                      src={value.faviconUrl}
                      alt="Favicon"
                      className="h-10 w-10 object-contain rounded-lg"
                    />
                  ) : (
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-white font-bold text-sm shadow-xs"
                      style={{ backgroundColor: '#0b0f26', border: `2px solid ${value.primaryColor}` }}
                    >
                      {value.platformName.slice(0, 1).toUpperCase() || 'P'}
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-foreground">Favicon</p>
                  <p className="text-[10px] text-muted-foreground">ICO / PNG, 32 &times; 32 px</p>
                </div>
                <input
                  ref={faviconInputRef}
                  type="file"
                  accept="image/*,.ico"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      readImageFile(file, (url) => {
                        update('faviconUrl', url);
                        toast.success('Favicon updated');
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

          {/* Color Theme */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
                <Palette className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">Color Theme</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Define the primary and secondary brand colors.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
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
              <ColorField
                label="Background Color"
                value={value.backgroundColor}
                onChange={(v) => update('backgroundColor', v)}
              />
            </div>
          </section>

          {/* Application Theme */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
                <Monitor className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">Application Theme</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Choose the default UI theme.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-2">
              {(
                [
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'system', label: 'System', icon: Monitor },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = value.appTheme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => update('appTheme', item.id)}
                    className={cn(
                      'flex flex-col items-center justify-center gap-2 rounded-xl border p-3.5 text-xs font-semibold transition-all cursor-pointer',
                      active
                        ? 'border-[#6222cc] bg-[#6222cc]/5 text-[#6222cc] dark:text-purple-300 shadow-xs'
                        : 'border-border bg-muted/20 text-muted-foreground hover:text-foreground hover:bg-muted/40'
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{item.label}</span>
                    <span
                      className={cn(
                        'h-4 w-4 rounded-full border flex items-center justify-center',
                        active
                          ? 'border-[#6222cc] bg-[#6222cc] text-white'
                          : 'border-muted-foreground/40'
                      )}
                    >
                      {active && <CheckCircle2 className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Live Preview */}
        <section className="xl:col-span-5 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
              <Eye className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Live Preview</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                See how your branding and theme will look.
              </p>
            </div>
          </div>

          <div
            className={cn(
              'overflow-hidden border border-border shadow-xs grid grid-cols-[120px_1fr] min-h-[300px]',
              value.roundedCorners ? 'rounded-xl' : 'rounded-none'
            )}
          >
            {/* Mini Sidebar */}
            <div className="bg-[#0b0f26] text-white p-3 flex flex-col gap-3">
              <div className="flex items-center gap-2 pb-2 border-b border-white/10">
                {value.logoUrl ? (
                  <img src={value.logoUrl} alt="Logo" className="h-5 object-contain" />
                ) : (
                  <>
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold text-white"
                      style={{ backgroundColor: value.primaryColor }}
                    >
                      {value.platformName.slice(0, 1).toUpperCase() || 'P'}
                    </span>
                    <span className="text-xs font-bold truncate">
                      {value.platformName || 'Pegatto'}
                    </span>
                  </>
                )}
              </div>
              <div className="space-y-1 text-[11px]">
                <div
                  className="px-2 py-1.5 rounded-md font-semibold text-white"
                  style={{ backgroundColor: value.primaryColor }}
                >
                  Dashboard
                </div>
                <div className="px-2 py-1 text-slate-300">Leads</div>
                <div className="px-2 py-1 text-slate-300">Contacts</div>
                <div className="px-2 py-1 text-slate-300">Deals</div>
                <div className="px-2 py-1 text-slate-300">Reports</div>
                <div className="px-2 py-1 text-slate-300">Settings</div>
              </div>
            </div>

            {/* Mini Main Content */}
            <div
              className="p-3.5 flex flex-col gap-3 transition-colors"
              style={{
                backgroundColor:
                  value.appTheme === 'dark' ? '#0f172a' : value.backgroundColor,
                color: value.appTheme === 'dark' ? '#f8fafc' : '#0f172a',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">Dashboard</span>
                <div className="flex items-center gap-2">
                  <Bell className="h-3.5 w-3.5 opacity-70" />
                  <span
                    className="h-5 w-5 rounded-full text-[9px] font-bold text-white flex items-center justify-center"
                    style={{ backgroundColor: value.primaryColor }}
                  >
                    SA
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    label: previewStats?.[0]?.label ?? 'Tenants',
                    val: previewStats?.[0]?.val ?? '0',
                    color: value.primaryColor,
                  },
                  {
                    label: previewStats?.[1]?.label ?? 'Profiles',
                    val: previewStats?.[1]?.val ?? '0',
                    color: value.secondaryColor,
                  },
                  {
                    label: previewStats?.[2]?.label ?? 'Assets',
                    val: previewStats?.[2]?.val ?? '0',
                    color: value.accentColor,
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className={cn(
                      'p-2 border text-center',
                      value.roundedCorners ? 'rounded-lg' : 'rounded-none',
                      value.appTheme === 'dark'
                        ? 'bg-slate-800 border-slate-700'
                        : 'bg-white border-slate-200'
                    )}
                  >
                    <p className="text-[9px] opacity-70">{stat.label}</p>
                    <p className="text-xs font-bold mt-0.5" style={{ color: stat.color }}>
                      {stat.val}
                    </p>
                  </div>
                ))}
              </div>

              <div
                className={cn(
                  'flex-1 border p-3 flex flex-col justify-end',
                  value.roundedCorners ? 'rounded-lg' : 'rounded-none',
                  value.appTheme === 'dark'
                    ? 'bg-slate-800 border-slate-700'
                    : 'bg-white border-slate-200'
                )}
              >
                <div className="flex items-end gap-2 h-24">
                  {[35, 55, 42, 68, 60, 88].map((h, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-t"
                      style={{
                        height: `${h}%`,
                        backgroundColor: i % 2 === 0 ? value.primaryColor : value.secondaryColor,
                        opacity: 0.85,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Row: Typography, Layout & UI Options, Custom Styling */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
              <Type className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Typography</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Set the default font for the platform.
              </p>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Font Family</Label>
            <select
              value={value.fontFamily}
              onChange={(e) => update('fontFamily', e.target.value)}
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground"
            >
              <option value="Inter (Recommended)">Inter (Recommended)</option>
              <option value="Geist">Geist</option>
              <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
              <option value="Roboto">Roboto</option>
              <option value="System UI">System UI</option>
            </select>
          </div>
        </section>

        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
              <LayoutGrid className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Layout & UI Options</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Customize general appearance and layout.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {(
              [
                ['showTaglineOnLogin', 'Show Platform Tagline on Login'],
                ['compactSidebar', 'Compact Sidebar'],
                ['roundedCorners', 'Rounded Corners (Modern UI)'],
                ['enableAnimations', 'Enable Animations & Transitions'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-2">
                <span className="text-xs text-foreground">{label}</span>
                <ToggleSwitch
                  checked={value[key]}
                  onCheckedChange={(v) => update(key, v)}
                  label={label}
                />
              </div>
            ))}
          </div>
        </section>

        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
              <Code2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Custom Styling (Advanced)</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Apply custom CSS for further customization.
              </p>
            </div>
          </div>

          <Textarea
            value={value.customCss}
            onChange={(e) => update('customCss', e.target.value)}
            rows={4}
            className="font-mono text-xs resize-none"
          />
        </section>
      </div>
    </div>
  );
}
