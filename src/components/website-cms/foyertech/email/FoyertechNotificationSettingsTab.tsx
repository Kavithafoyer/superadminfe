'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, Loader2, Mail, Plus, RefreshCw, Save, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  type FoyertechEmailSettings,
  useGetFoyertechEmailSettingsQuery,
  useUpdateFoyertechEmailSettingsMutation,
} from '@/service/api/foyertechCmsApi';

type ChannelKey = 'notify_contact' | 'send_visitor_confirmation';

interface ChannelOption {
  key: ChannelKey;
  label: string;
  description: string;
}

const CHANNEL_OPTIONS: readonly ChannelOption[] = [
  {
    key: 'notify_contact',
    label: 'Admin Alert on Contact Lead',
    description:
      'Send email alerts to the recipient list above when visitors submit the contact form.',
  },
  {
    key: 'send_visitor_confirmation',
    label: 'Visitor Confirmation Email',
    description:
      'Send an automatic confirmation email to visitors after they submit a contact inquiry.',
  },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

function normalizeErrorEntry(value: unknown): string | null {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed || null;
  }
  if (Array.isArray(value)) {
    const parts = value
      .map((item) => normalizeErrorEntry(item))
      .filter((item): item is string => Boolean(item));
    return parts.length > 0 ? parts.join(' ') : null;
  }
  return null;
}

function extract400FieldErrors(error: unknown): Record<string, string> {
  if (!error || typeof error !== 'object') return {};
  const errObj = error as { status?: unknown; data?: unknown };
  if (errObj.status !== 400) return {};
  if (!errObj.data || typeof errObj.data !== 'object' || Array.isArray(errObj.data)) {
    return {};
  }
  const result: Record<string, string> = {};
  for (const [key, rawValue] of Object.entries(errObj.data as Record<string, unknown>)) {
    const normalized = normalizeErrorEntry(rawValue);
    if (normalized) {
      result[key] = normalized;
    }
  }
  return result;
}

function buildHydrationKey(settings: FoyertechEmailSettings): string {
  return `${settings.id}:${settings.updated_at}`;
}

/** Notification routing settings tab with master toggle, recipient chips, and contact channel switches. */
export function FoyertechNotificationSettingsTab() {
  const masterToggleId = useId();
  const recipientInputId = useId();
  const baseChannelId = useId();

  const { data, isLoading, isError, error, refetch } =
    useGetFoyertechEmailSettingsQuery();
  const [updateFoyertechEmailSettings, { isLoading: isSaving }] =
    useUpdateFoyertechEmailSettingsMutation();

  const hydratedRef = useRef<string | null>(null);

  const [enabled, setEnabled] = useState(true);
  const [recipientEmails, setRecipientEmails] = useState<string[]>([]);
  const [recipientInput, setRecipientInput] = useState('');
  const [recipientError, setRecipientError] = useState<string | null>(null);
  const [channels, setChannels] = useState<Record<ChannelKey, boolean>>({
    notify_contact: true,
    send_visitor_confirmation: true,
  });
  const [formError, setFormError] = useState<string | null>(null);

  function applySettingsToForm(settings: FoyertechEmailSettings) {
    setEnabled(Boolean(settings.enabled));
    setRecipientEmails(
      Array.from(
        new Set(
          (settings.recipient_emails ?? [])
            .map((e) => e.trim().toLowerCase())
            .filter(Boolean),
        ),
      ),
    );
    setChannels({
      notify_contact: Boolean(settings.notify_contact),
      send_visitor_confirmation: Boolean(settings.send_visitor_confirmation),
    });
    setRecipientError(null);
    setFormError(null);
  }

  useEffect(() => {
    if (!data) return;
    const key = buildHydrationKey(data);
    if (hydratedRef.current === key) return;
    hydratedRef.current = key;
    applySettingsToForm(data);
  }, [data]);

  function handleAddRecipient() {
    const normalized = recipientInput.trim().toLowerCase();
    if (!normalized) {
      setRecipientError('Please enter an email address.');
      return;
    }
    if (!EMAIL_PATTERN.test(normalized)) {
      setRecipientError('Please enter a valid email address.');
      return;
    }
    if (recipientEmails.includes(normalized)) {
      setRecipientError(null);
      setRecipientInput('');
      return;
    }
    setRecipientEmails((prev) => [...prev, normalized]);
    setRecipientInput('');
    setRecipientError(null);
    setFormError(null);
  }

  function handleRecipientKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAddRecipient();
    }
  }

  function handleRemoveRecipient(targetEmail: string) {
    if (recipientEmails.length <= 1) {
      setRecipientError('At least 1 recipient email is required.');
      return;
    }
    setRecipientEmails((prev) => prev.filter((item) => item !== targetEmail));
    setRecipientError(null);
    setFormError(null);
  }

  function handleToggleChannel(key: ChannelKey, checked: boolean) {
    setChannels((prev) => ({ ...prev, [key]: checked }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (recipientEmails.length < 1) {
      setRecipientError('At least 1 recipient email is required.');
      return;
    }
    setRecipientError(null);

    try {
      const updated = await updateFoyertechEmailSettings({
        enabled,
        recipient_emails: recipientEmails,
        notify_contact: channels.notify_contact,
        send_visitor_confirmation: channels.send_visitor_confirmation,
      }).unwrap();
      hydratedRef.current = buildHydrationKey(updated);
      applySettingsToForm(updated);
      toast.success('Notification settings saved.');
    } catch (err) {
      const fieldErrors = extract400FieldErrors(err);
      if (fieldErrors.recipient_emails) {
        setRecipientError(fieldErrors.recipient_emails);
      }
      const unmappedFallback = Object.entries(fieldErrors)
        .filter(([key]) => key !== 'recipient_emails')
        .map(([, msg]) => msg)[0];
      if (unmappedFallback) {
        setFormError(unmappedFallback);
      }
      toast.error(
        getApiErrorMessage(err, 'Failed to save notification settings.'),
      );
    }
  }

  if (isLoading) {
    return (
      <Card className="border-border bg-card">
        <CardContent
          className="space-y-4 p-6"
          aria-busy="true"
          aria-label="Loading notification settings"
        >
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-24 w-full" />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="border-destructive/40 bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            Unable to load notification settings
          </CardTitle>
          <CardDescription>
            {getApiErrorMessage(error, 'Failed to load notification settings.')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            type="button"
            variant="outline"
            onClick={() => void refetch()}
            className="border-border text-foreground"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isLastRecipient = recipientEmails.length <= 1;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <Card className="border-border bg-card">
        <CardContent className="flex items-start gap-3 p-5">
          <Checkbox
            id={masterToggleId}
            checked={enabled}
            onCheckedChange={(checked) => setEnabled(Boolean(checked))}
            className="mt-0.5"
          />
          <div className="space-y-1">
            <Label
              htmlFor={masterToggleId}
              className="cursor-pointer text-sm font-semibold text-foreground"
            >
              Enable Automated Email Notifications
            </Label>
            <p className="text-xs text-muted-foreground">
              Master switch controlling all automated contact alerts and visitor confirmations sent by Foyertech CMS.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-foreground">
            <Mail className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            Recipient Emails
          </CardTitle>
          <CardDescription>
            Contact lead alerts are dispatched to every email address listed below.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {recipientEmails.map((email) => (
              <Badge
                key={email}
                variant="secondary"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
              >
                <span>{email}</span>
                <button
                  type="button"
                  aria-label={`Remove ${email}`}
                  disabled={isLastRecipient}
                  onClick={() => handleRemoveRecipient(email)}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </Badge>
            ))}
          </div>

          {isLastRecipient && !recipientError ? (
            <p className="text-xs text-muted-foreground">
              At least 1 recipient email is required.
            </p>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor={recipientInputId} className="text-foreground">
                Add Recipient Email
              </Label>
              <Input
                id={recipientInputId}
                type="email"
                value={recipientInput}
                onChange={(event) => {
                  setRecipientInput(event.target.value);
                  if (recipientError) setRecipientError(null);
                }}
                onKeyDown={handleRecipientKeyDown}
                placeholder="info@foyertech.com"
                className="mb-0 border-border bg-background text-foreground"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleAddRecipient}
              className="border-border text-foreground"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add
            </Button>
          </div>

          {recipientError ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {recipientError}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base text-foreground">Notification Channels</CardTitle>
          <CardDescription>
            Choose which automated emails are triggered when visitors submit the Foyertech contact form.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {CHANNEL_OPTIONS.map((channel) => {
            const checkboxId = `${baseChannelId}-${channel.key}`;
            return (
              <div
                key={channel.key}
                className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-3.5"
              >
                <Checkbox
                  id={checkboxId}
                  checked={channels[channel.key]}
                  onCheckedChange={(checked) =>
                    handleToggleChannel(channel.key, Boolean(checked))
                  }
                  className="mt-0.5"
                />
                <div className="space-y-0.5">
                  <Label
                    htmlFor={checkboxId}
                    className="cursor-pointer text-sm font-medium text-foreground"
                  >
                    {channel.label}
                  </Label>
                  <p className="text-xs text-muted-foreground">{channel.description}</p>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {formError ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {formError}
        </p>
      ) : null}

      <div className="flex justify-end">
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
          ) : (
            <>
              <Save className="h-4 w-4" aria-hidden="true" />
              Save Settings
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
