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
  PEGATTO_EMAIL_PURPOSES,
  type PegattoEmailConfig,
  type PegattoEmailConfigPayload,
  type PegattoEmailPurpose,
  useCreatePegattoEmailConfigMutation,
  useUpdatePegattoEmailConfigMutation,
} from '@/service/api/pegattoCmsApi';
import { extractPegattoFieldErrors } from '../blog/blogHelpers';
import { getPegattoApiErrorMessage } from '../media/PegattoMediaPickerModal';

export interface PegattoEmailConfigDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingConfig: PegattoEmailConfig | null;
}

const PURPOSE_ITEMS = PEGATTO_EMAIL_PURPOSES.map((item) => ({
  value: item.value,
  label: item.label,
}));

const DEDICATED_FIELD_KEYS = new Set([
  'name',
  'purpose',
  'host',
  'port',
  'user',
  'password',
  'from_name',
  'from_email',
  'reply_to',
]);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function extract400FieldErrors(error: unknown): Record<string, string> {
  if (!error || typeof error !== 'object') return {};
  if ((error as { status?: unknown }).status !== 400) return {};
  return extractPegattoFieldErrors(error);
}

/** Slide-over Sheet drawer for creating or editing an encrypted Pegatto SMTP configuration profile. */
export function PegattoEmailConfigDrawer({
  open,
  onOpenChange,
  editingConfig,
}: PegattoEmailConfigDrawerProps) {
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
  const [purpose, setPurpose] = useState<PegattoEmailPurpose>('default');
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const [createEmailConfig, { isLoading: isCreating }] =
    useCreatePegattoEmailConfigMutation();
  const [updateEmailConfig, { isLoading: isUpdating }] =
    useUpdatePegattoEmailConfigMutation();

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
    setFieldErrors({});
    setFormError(null);
  }, [open, editingConfig]);

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedHost = host.trim();
    const trimmedFromEmail = fromEmail.trim();
    const trimmedReplyTo = replyTo.trim();
    const parsedPort = Number(port);

    const validationErrors: Record<string, string> = {};
    if (!trimmedName) {
      validationErrors.name = 'Profile name is required.';
    }
    if (!trimmedHost) {
      validationErrors.host = 'SMTP host is required.';
    }
    if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
      validationErrors.port = 'Port must be a valid integer between 1 and 65535.';
    }
    if (!trimmedFromEmail || !EMAIL_PATTERN.test(trimmedFromEmail)) {
      validationErrors.from_email = 'Valid From email is required.';
    }
    if (trimmedReplyTo && !EMAIL_PATTERN.test(trimmedReplyTo)) {
      validationErrors.reply_to = 'Enter a valid Reply-To email address.';
    }

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setFormError(null);
      return;
    }

    setFieldErrors({});
    setFormError(null);

    const payload: PegattoEmailConfigPayload = {
      name: trimmedName,
      purpose,
      host: trimmedHost,
      port: parsedPort,
      secure,
      user: user.trim(),
      from_name: fromName.trim(),
      from_email: trimmedFromEmail,
      reply_to: trimmedReplyTo,
      is_active: isActive,
      is_default: isDefault,
    };

    // Never include `password` key when blank on edit so backend preserves password_encrypted.
    if (password !== '') {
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
      const extracted = extract400FieldErrors(err);
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted);
        const unmappedMessage =
          extracted.non_field_errors ??
          extracted.detail ??
          extracted.error ??
          Object.entries(extracted).find(
            ([key]) => !DEDICATED_FIELD_KEYS.has(key),
          )?.[1] ??
          null;
        setFormError(unmappedMessage);
      }
      toast.error(
        getPegattoApiErrorMessage(
          err,
          editingConfig
            ? 'Failed to update SMTP profile.'
            : 'Failed to create SMTP profile.',
        ),
      );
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
              : 'Configure a new encrypted outbound SMTP profile for the Pegatto website.'}
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col gap-4 p-4">
          <div className="space-y-1.5">
            <Label htmlFor={nameId} className="text-foreground">
              Profile Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id={nameId}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearFieldError('name');
              }}
              placeholder="Pegatto Primary SMTP"
              className="mb-0 border-border bg-background text-foreground"
            />
            {fieldErrors.name ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {fieldErrors.name}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={purposeId} className="text-foreground">
              Purpose
            </Label>
            <Select
              value={purpose}
              items={PURPOSE_ITEMS}
              onValueChange={(value) => {
                if (value) {
                  setPurpose(value as PegattoEmailPurpose);
                  clearFieldError('purpose');
                }
              }}
            >
              <SelectTrigger
                id={purposeId}
                className="border-border bg-background text-foreground"
              >
                <SelectValue placeholder="Select purpose" />
              </SelectTrigger>
              <SelectContent>
                {PURPOSE_ITEMS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.purpose ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {fieldErrors.purpose}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor={hostId} className="text-foreground">
                SMTP Host <span className="text-destructive">*</span>
              </Label>
              <Input
                id={hostId}
                value={host}
                onChange={(event) => {
                  setHost(event.target.value);
                  clearFieldError('host');
                }}
                placeholder="smtp.example.com"
                className="mb-0 border-border bg-background text-foreground"
              />
              {fieldErrors.host ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {fieldErrors.host}
                </p>
              ) : null}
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
                onChange={(event) => {
                  setPort(event.target.value);
                  clearFieldError('port');
                }}
                className="mb-0 border-border bg-background text-foreground"
              />
              {fieldErrors.port ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {fieldErrors.port}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Checkbox
              id={secureId}
              checked={secure}
              onCheckedChange={(checked) => setSecure(Boolean(checked))}
            />
            <Label htmlFor={secureId} className="cursor-pointer text-foreground">
              Use TLS/SSL (secure)
            </Label>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={userId} className="text-foreground">
              SMTP Username
            </Label>
            <Input
              id={userId}
              value={user}
              onChange={(event) => {
                setUser(event.target.value);
                clearFieldError('user');
              }}
              placeholder="alerts@pegatto.com"
              className="mb-0 border-border bg-background text-foreground"
            />
            {fieldErrors.user ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {fieldErrors.user}
              </p>
            ) : null}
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
              onChange={(event) => {
                setPassword(event.target.value);
                clearFieldError('password');
              }}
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
            {fieldErrors.password ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {fieldErrors.password}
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
                onChange={(event) => {
                  setFromName(event.target.value);
                  clearFieldError('from_name');
                }}
                placeholder="Pegatto Alerts"
                className="mb-0 border-border bg-background text-foreground"
              />
              {fieldErrors.from_name ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {fieldErrors.from_name}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={fromEmailId} className="text-foreground">
                From Email <span className="text-destructive">*</span>
              </Label>
              <Input
                id={fromEmailId}
                type="email"
                value={fromEmail}
                onChange={(event) => {
                  setFromEmail(event.target.value);
                  clearFieldError('from_email');
                }}
                placeholder="alerts@pegatto.com"
                className="mb-0 border-border bg-background text-foreground"
              />
              {fieldErrors.from_email ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {fieldErrors.from_email}
                </p>
              ) : null}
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
              onChange={(event) => {
                setReplyTo(event.target.value);
                clearFieldError('reply_to');
              }}
              placeholder="support@pegatto.com"
              className="mb-0 border-border bg-background text-foreground"
            />
            {fieldErrors.reply_to ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {fieldErrors.reply_to}
              </p>
            ) : null}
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
