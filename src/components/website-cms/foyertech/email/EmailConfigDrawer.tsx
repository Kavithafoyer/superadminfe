'use client';

import React, { useEffect, useId, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  type CmsEmailConfig,
  type CmsEmailConfigPayload,
  type CmsEmailPurpose,
  useCreateFoyertechEmailConfigMutation,
  useUpdateFoyertechEmailConfigMutation,
} from '@/service/api/foyertechCmsApi';

export interface EmailConfigDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingConfig: CmsEmailConfig | null;
}

const PURPOSE_OPTIONS: { label: string; value: CmsEmailPurpose }[] = [
  { label: 'Default', value: 'default' },
  { label: 'Notifications', value: 'notifications' },
  { label: 'Newsletters', value: 'newsletters' },
  { label: 'Careers', value: 'careers' },
  { label: 'Other', value: 'other' },
];

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') return fallback;
  if ('data' in error && error.data && typeof error.data === 'object') {
    const data = error.data as Record<string, unknown>;
    for (const key of ['detail', 'message', 'error']) {
      if (typeof data[key] === 'string' && data[key].trim()) {
        return data[key].trim();
      }
    }
    for (const value of Object.values(data)) {
      if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim()) {
        return value[0].trim();
      }
      if (typeof value === 'string' && value.trim()) {
        return value.trim();
      }
    }
  }
  if ('message' in error && typeof (error as { message?: unknown }).message === 'string') {
    const msg = (error as { message: string }).message.trim();
    if (msg) return msg;
  }
  return fallback;
}

/** Slide-over Sheet drawer for creating or editing a Foyertech CMS SMTP configuration profile. */
export function EmailConfigDrawer({
  open,
  onOpenChange,
  editingConfig,
}: EmailConfigDrawerProps) {
  const nameId = useId();
  const purposeId = useId();
  const hostId = useId();
  const portId = useId();
  const secureId = useId();
  const userId = useId();
  const passwordId = useId();
  const fromNameId = useId();
  const fromEmailId = useId();
  const replyToId = useId();
  const isActiveId = useId();
  const isDefaultId = useId();

  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState<CmsEmailPurpose>('default');
  const [host, setHost] = useState('');
  const [port, setPort] = useState('587');
  const [secure, setSecure] = useState(false);
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [fromName, setFromName] = useState('');
  const [fromEmail, setFromEmail] = useState('');
  const [replyTo, setReplyTo] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isDefault, setIsDefault] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [createEmailConfig, { isLoading: isCreating }] =
    useCreateFoyertechEmailConfigMutation();
  const [updateEmailConfig, { isLoading: isUpdating }] =
    useUpdateFoyertechEmailConfigMutation();

  const isSaving = isCreating || isUpdating;
  const isEditMode = editingConfig !== null;

  useEffect(() => {
    if (!open) return;

    if (editingConfig) {
      setName(editingConfig.name);
      setPurpose(editingConfig.purpose);
      setHost(editingConfig.host);
      setPort(String(editingConfig.port));
      setSecure(editingConfig.secure);
      setUser(editingConfig.user);
      setPassword('');
      setFromName(editingConfig.from_name ?? '');
      setFromEmail(editingConfig.from_email);
      setReplyTo(editingConfig.reply_to ?? '');
      setIsActive(editingConfig.is_active);
      setIsDefault(editingConfig.is_default);
    } else {
      setName('');
      setPurpose('default');
      setHost('');
      setPort('587');
      setSecure(false);
      setUser('');
      setPassword('');
      setFromName('');
      setFromEmail('');
      setReplyTo('');
      setIsActive(true);
      setIsDefault(false);
    }
    setFormError(null);
  }, [open, editingConfig]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedHost = host.trim();
    const trimmedFromEmail = fromEmail.trim();
    const parsedPort = Number(port);

    if (!trimmedName) {
      setFormError('Profile name is required.');
      return;
    }
    if (!trimmedHost) {
      setFormError('SMTP host is required.');
      return;
    }
    if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
      setFormError('Port must be a valid integer between 1 and 65535.');
      return;
    }
    if (!trimmedFromEmail) {
      setFormError('From email is required.');
      return;
    }

    setFormError(null);

    const payload: CmsEmailConfigPayload = {
      name: trimmedName,
      purpose,
      host: trimmedHost,
      port: parsedPort,
      secure,
      user: user.trim(),
      from_name: fromName.trim(),
      from_email: trimmedFromEmail,
      reply_to: replyTo.trim(),
      is_active: isActive,
      is_default: isDefault,
    };

    // Never include `password` key when left blank so existing encrypted passwords are preserved.
    if (password.trim().length > 0) {
      payload.password = password;
    }

    try {
      if (editingConfig) {
        await updateEmailConfig({
          id: editingConfig.id,
          body: payload,
        }).unwrap();
        toast.success(`Updated SMTP profile "${trimmedName}".`);
      } else {
        await createEmailConfig(payload).unwrap();
        toast.success(`Created SMTP profile "${trimmedName}".`);
      }
      onOpenChange(false);
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        editingConfig
          ? 'Failed to update SMTP profile.'
          : 'Failed to create SMTP profile.',
      );
      setFormError(message);
      toast.error(message);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto border-border bg-card text-foreground sm:max-w-lg"
      >
        <SheetHeader className="border-b border-border">
          <SheetTitle className="text-foreground">
            {isEditMode ? 'Edit SMTP Profile' : 'Add SMTP Profile'}
          </SheetTitle>
          <SheetDescription className="text-muted-foreground">
            {isEditMode
              ? 'Update SMTP connection settings. Leave the password blank to keep the existing encrypted credential.'
              : 'Configure a new outbound SMTP profile for the Foyertech website.'}
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4 p-4">
          <div className="space-y-1.5">
            <Label htmlFor={nameId} className="text-foreground">
              Profile Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id={nameId}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Foyer Default"
              required
              className="mb-0 border-border bg-background text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={purposeId} className="text-foreground">
              Purpose
            </Label>
            <Select
              value={purpose}
              items={PURPOSE_OPTIONS}
              onValueChange={(value) => {
                if (value) setPurpose(value as CmsEmailPurpose);
              }}
            >
              <SelectTrigger
                id={purposeId}
                className="border-border bg-background text-foreground"
              >
                <SelectValue placeholder="Select purpose" />
              </SelectTrigger>
              <SelectContent>
                {PURPOSE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor={hostId} className="text-foreground">
                SMTP Host <span className="text-destructive">*</span>
              </Label>
              <Input
                id={hostId}
                value={host}
                onChange={(event) => setHost(event.target.value)}
                placeholder="smtp.example.com"
                required
                className="mb-0 border-border bg-background text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={portId} className="text-foreground">
                Port <span className="text-destructive">*</span>
              </Label>
              <Input
                id={portId}
                type="number"
                min={1}
                max={65535}
                value={port}
                onChange={(event) => setPort(event.target.value)}
                required
                className="mb-0 border-border bg-background text-foreground"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Checkbox
              id={secureId}
              checked={secure}
              onCheckedChange={(checked) => setSecure(Boolean(checked))}
            />
            <Label htmlFor={secureId} className="cursor-pointer text-foreground">
              Use SSL/TLS (secure)
            </Label>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={userId} className="text-foreground">
              SMTP Username
            </Label>
            <Input
              id={userId}
              value={user}
              onChange={(event) => setUser(event.target.value)}
              placeholder="noreply@foyertech.com"
              className="mb-0 border-border bg-background text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={passwordId} className="text-foreground">
              Password
            </Label>
            <Input
              id={passwordId}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={
                isEditMode ? 'Leave blank to keep existing password' : 'Enter SMTP password'
              }
              className="mb-0 border-border bg-background text-foreground"
            />
            {isEditMode && editingConfig?.has_password ? (
              <p className="text-xs text-muted-foreground">
                An encrypted password is already stored. Leave blank to keep it unchanged.
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={fromNameId} className="text-foreground">
                From Name
              </Label>
              <Input
                id={fromNameId}
                value={fromName}
                onChange={(event) => setFromName(event.target.value)}
                placeholder="Foyertech"
                className="mb-0 border-border bg-background text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={fromEmailId} className="text-foreground">
                From Email <span className="text-destructive">*</span>
              </Label>
              <Input
                id={fromEmailId}
                type="email"
                value={fromEmail}
                onChange={(event) => setFromEmail(event.target.value)}
                placeholder="noreply@foyertech.com"
                required
                className="mb-0 border-border bg-background text-foreground"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={replyToId} className="text-foreground">
              Reply-To Email
            </Label>
            <Input
              id={replyToId}
              type="email"
              value={replyTo}
              onChange={(event) => setReplyTo(event.target.value)}
              placeholder="support@foyertech.com"
              className="mb-0 border-border bg-background text-foreground"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6 rounded-lg border border-border bg-muted/40 p-3">
            <div className="flex items-center gap-2.5">
              <Checkbox
                id={isActiveId}
                checked={isActive}
                onCheckedChange={(checked) => setIsActive(Boolean(checked))}
              />
              <Label htmlFor={isActiveId} className="cursor-pointer text-foreground">
                Active
              </Label>
            </div>

            <div className="flex items-center gap-2.5">
              <Checkbox
                id={isDefaultId}
                checked={isDefault}
                onCheckedChange={(checked) => setIsDefault(Boolean(checked))}
              />
              <Label htmlFor={isDefaultId} className="cursor-pointer text-foreground">
                Default Profile
              </Label>
            </div>
          </div>

          {formError ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {formError}
            </p>
          ) : null}

          <SheetFooter className="mt-auto flex-row justify-end gap-2 border-t border-border px-0 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
              className="border-border text-foreground"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving...
                </>
              ) : isEditMode ? (
                'Save Changes'
              ) : (
                'Create Profile'
              )}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
