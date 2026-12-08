'use client';

import React, { useRef, useState } from 'react';
import {
  Mail,
  User,
  Paintbrush,
  Layers,
  Eye,
  LayoutTemplate,
  Upload,
  Trash2,
  Pencil,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ColorField, InfoHint, ToggleSwitch, readImageFile } from './sharedControls';
import type { EmailBrandingConfig, EmailTemplateItem } from './types';

export function EmailBrandingTab({
  value,
  onChange,
}: {
  value: EmailBrandingConfig;
  onChange: (next: EmailBrandingConfig) => void;
}) {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [previewTemplateId, setPreviewTemplateId] = useState<string>('subscription-confirmation');
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplateItem | null>(null);

  const update = <K extends keyof EmailBrandingConfig>(
    key: K,
    val: EmailBrandingConfig[K]
  ) => {
    onChange({ ...value, [key]: val });
  };

  const activeTemplate =
    value.templates.find((t) => t.id === previewTemplateId) || value.templates[0];

  const handleSaveTemplate = () => {
    if (!editingTemplate) return;
    update(
      'templates',
      value.templates.map((t) => (t.id === editingTemplate.id ? editingTemplate : t))
    );
    setEditingTemplate(null);
    toast.success(`Updated "${editingTemplate.name}" template`);
  };

  return (
    <div className="space-y-5">
      {/* Top Enable Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card border border-border rounded-xl px-5 py-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
            <Mail className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">Email Branding</h2>
            <p className="text-xs text-muted-foreground">
              Configure the branding and layout for all system emails.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold text-foreground">Enable Branded Emails</span>
          <ToggleSwitch
            checked={value.enableBrandedEmails}
            onCheckedChange={(v) => update('enableBrandedEmails', v)}
            label="Enable Branded Emails"
          />
        </div>
      </div>

      {/* Main 3-Column Grid */}
      <div
        className={cn(
          'grid grid-cols-1 xl:grid-cols-12 gap-5 items-start transition-opacity',
          !value.enableBrandedEmails && 'opacity-55 pointer-events-none'
        )}
      >
        {/* Left Column: Sender Details + Email Header & Footer */}
        <div className="xl:col-span-4 space-y-5">
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <User className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Sender Details</h3>
                <p className="text-xs text-muted-foreground">
                  Configure the email sender information.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  From Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={value.fromName}
                  onChange={(e) => update('fromName', e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  From Email <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="email"
                  value={value.fromEmail}
                  onChange={(e) => update('fromEmail', e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <Label className="text-xs font-medium">Reply-To Email</Label>
                  <InfoHint text="Replies from recipients will be routed to this address." />
                </div>
                <Input
                  type="email"
                  value={value.replyToEmail}
                  onChange={(e) => update('replyToEmail', e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer pt-1">
                <Checkbox
                  checked={value.enableTracking}
                  onCheckedChange={(c) => update('enableTracking', Boolean(c))}
                />
                <span>Enable delivery &amp; open tracking</span>
              </label>
            </div>
          </section>

          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <LayoutTemplate className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Email Header &amp; Footer</h3>
                <p className="text-xs text-muted-foreground">
                  Add your brand logo, colors and footer content.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="flex-1 h-12 rounded-lg border border-border bg-muted/30 flex items-center justify-center px-2">
                  {value.headerLogoUrl ? (
                    <img
                      src={value.headerLogoUrl}
                      alt="Email header logo"
                      className="max-h-9 object-contain"
                    />
                  ) : (
                    <span className="text-xs font-bold text-foreground">
                      {value.fromName || 'Pegatto'}
                    </span>
                  )}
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
                        update('headerLogoUrl', url);
                        toast.success('Email header logo updated');
                      });
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => logoInputRef.current?.click()}
                  className="h-9 text-xs"
                >
                  <Upload className="h-3.5 w-3.5 mr-1" />
                  Upload
                </Button>
                {value.headerLogoUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    onClick={() => update('headerLogoUrl', '')}
                    aria-label="Remove header logo"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                )}
              </div>

              <ColorField
                label="Header Color"
                value={value.headerColor}
                onChange={(v) => update('headerColor', v)}
              />
              <ColorField
                label="Email Background"
                value={value.emailBackground}
                onChange={(v) => update('emailBackground', v)}
              />

              <div className="space-y-1">
                <Label className="text-xs font-medium">Footer Content</Label>
                <Textarea
                  value={value.footerContent}
                  onChange={(e) => update('footerContent', e.target.value)}
                  rows={3}
                  className="text-xs resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                  <Checkbox
                    checked={value.showCompanyAddress}
                    onCheckedChange={(c) => update('showCompanyAddress', Boolean(c))}
                  />
                  <span>Show company address</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                  <Checkbox
                    checked={value.showSocialLinks}
                    onCheckedChange={(c) => update('showSocialLinks', Boolean(c))}
                  />
                  <span>Show social media links</span>
                </label>
              </div>
            </div>
          </section>
        </div>

        {/* Middle Column: Styling + Templates */}
        <div className="xl:col-span-4 space-y-5">
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Paintbrush className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Email Template Styling</h3>
                <p className="text-xs text-muted-foreground">
                  Define the visual style for email templates.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="grid grid-cols-[120px_1fr] items-center gap-2">
                <span className="text-xs font-medium">Font Family</span>
                <select
                  value={value.fontFamily}
                  onChange={(e) => update('fontFamily', e.target.value)}
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground"
                >
                  <option value="Inter (Recommended)">Inter (Recommended)</option>
                  <option value="Arial / Helvetica">Arial / Helvetica</option>
                  <option value="Georgia">Georgia</option>
                </select>
              </div>

              <div className="grid grid-cols-[120px_1fr] items-center gap-2">
                <span className="text-xs font-medium">Font Size</span>
                <select
                  value={value.fontSize}
                  onChange={(e) => update('fontSize', e.target.value)}
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground"
                >
                  <option value="13 px">13 px</option>
                  <option value="14 px">14 px</option>
                  <option value="15 px">15 px</option>
                  <option value="16 px">16 px</option>
                </select>
              </div>

              <ColorField
                label="Primary Button"
                value={value.primaryButtonColor}
                onChange={(v) => update('primaryButtonColor', v)}
              />
              <ColorField
                label="Button Text"
                value={value.buttonTextColor}
                onChange={(v) => update('buttonTextColor', v)}
              />

              <div className="grid grid-cols-[120px_1fr] items-center gap-2">
                <span className="text-xs font-medium">Button Style</span>
                <select
                  value={value.buttonStyle}
                  onChange={(e) =>
                    update('buttonStyle', e.target.value as EmailBrandingConfig['buttonStyle'])
                  }
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground"
                >
                  <option value="Rounded">Rounded</option>
                  <option value="Pill">Pill</option>
                  <option value="Square">Square</option>
                </select>
              </div>
            </div>
          </section>

          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Email Templates</h3>
                <p className="text-xs text-muted-foreground">
                  Customize standard system email templates.
                </p>
              </div>
            </div>

            <div className="divide-y divide-border border border-border rounded-lg overflow-hidden">
              {value.templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="flex items-center justify-between px-3 py-2 text-xs hover:bg-muted/30"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewTemplateId(tpl.id)}
                    className={cn(
                      'text-left font-medium truncate cursor-pointer hover:text-[#6222cc]',
                      previewTemplateId === tpl.id && 'text-[#6222cc] font-semibold'
                    )}
                  >
                    {tpl.name}
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge
                      variant="ghost"
                      className={cn(
                        'text-[10px] px-2 py-0 rounded-full',
                        tpl.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      )}
                    >
                      {tpl.status}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => setEditingTemplate(tpl)}
                      aria-label={`Edit ${tpl.name}`}
                      className="text-muted-foreground hover:text-[#6222cc] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => activeTemplate && setEditingTemplate(activeTemplate)}
                className="flex-1 h-8 text-xs border-[#6222cc]/30 text-[#6222cc] dark:text-purple-300"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Customize Template
              </Button>
            </div>
          </section>
        </div>

        {/* Right Column: Live Email Preview */}
        <section className="xl:col-span-4 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Eye className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Live Preview</h3>
              <p className="text-xs text-muted-foreground">
                Preview how the email will look.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Template</span>
            <select
              value={previewTemplateId}
              onChange={(e) => setPreviewTemplateId(e.target.value)}
              className="flex-1 h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground"
            >
              {value.templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div
            className="rounded-xl border border-border overflow-hidden shadow-xs"
            style={{ backgroundColor: value.emailBackground }}
          >
            {/* Email Header */}
            <div
              className="py-4 px-5 flex items-center justify-center text-white font-bold text-base"
              style={{ backgroundColor: value.headerColor }}
            >
              {value.headerLogoUrl ? (
                <img src={value.headerLogoUrl} alt="Logo" className="h-7 object-contain" />
              ) : (
                value.fromName || 'Pegatto'
              )}
            </div>

            {/* Email Body */}
            <div className="p-5 bg-white text-slate-800 space-y-3" style={{ fontSize: value.fontSize.replace(' ', '') }}>
              <p className="font-bold text-sm text-slate-900">Hello John,</p>
              <p className="text-xs text-slate-600 leading-relaxed">
                {activeTemplate?.body}
              </p>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-700 justify-center">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{activeTemplate?.name}</span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-600 pt-1">
                  <span>Plan</span>
                  <span className="font-semibold text-slate-900">Education Pro</span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>Billing Cycle</span>
                  <span className="font-semibold text-slate-900">Monthly</span>
                </div>
              </div>

              <div className="text-center pt-1">
                <span
                  className={cn(
                    'inline-block px-5 py-2 text-xs font-semibold shadow-xs',
                    value.buttonStyle === 'Pill'
                      ? 'rounded-full'
                      : value.buttonStyle === 'Rounded'
                        ? 'rounded-lg'
                        : 'rounded-none'
                  )}
                  style={{
                    backgroundColor: value.primaryButtonColor,
                    color: value.buttonTextColor,
                  }}
                >
                  Go to Your Account
                </span>
              </div>
            </div>

            {/* Email Footer */}
            <div className="px-4 py-3 text-center text-[10px] text-slate-500 border-t border-slate-200 bg-slate-50 whitespace-pre-line">
              {value.footerContent}
              {value.showCompanyAddress && (
                <p className="mt-1 text-slate-400">Bengaluru, Karnataka, India</p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Edit Template Dialog */}
      <Dialog
        open={Boolean(editingTemplate)}
        onOpenChange={(o) => !o && setEditingTemplate(null)}
      >
        <DialogContent className="sm:max-w-md">
          {editingTemplate && (
            <>
              <DialogHeader>
                <DialogTitle>Edit Template: {editingTemplate.name}</DialogTitle>
                <DialogDescription>
                  Customize the email subject, message body, and active status.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Subject Line</Label>
                  <Input
                    value={editingTemplate.subject}
                    onChange={(e) =>
                      setEditingTemplate({ ...editingTemplate, subject: e.target.value })
                    }
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Message Body</Label>
                  <Textarea
                    value={editingTemplate.body}
                    onChange={(e) =>
                      setEditingTemplate({ ...editingTemplate, body: e.target.value })
                    }
                    rows={4}
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Status</Label>
                  <select
                    value={editingTemplate.status}
                    onChange={(e) =>
                      setEditingTemplate({
                        ...editingTemplate,
                        status: e.target.value as 'Active' | 'Inactive',
                      })
                    }
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setEditingTemplate(null)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleSaveTemplate}
                  className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                >
                  Apply Template
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
