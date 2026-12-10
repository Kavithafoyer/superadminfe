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
  type PegattoEmailSettings,
  useGetPegattoEmailSettingsQuery,
  useUpdatePegattoEmailSettingsMutation,
} from '@/service/api/pegattoCmsApi';
import { extractPegattoFieldErrors } from '../blog/blogHelpers';
import { getPegattoApiErrorMessage } from '../media/PegattoMediaPickerModal';

type ChannelKey =
  | 'notify_contact'
  | 'notify_product_enquiry'
  | 'notify_assessment_submission'
  | 'notify_assessment_demo'
  | 'notify_newsletter'
  | 'notify_comments';

interface ChannelOption {
  key: ChannelKey;
  label: string;
  description: string;
}

const CHANNEL_OPTIONS: readonly ChannelOption[] = [
  {
    key: 'notify_contact',
    label: 'Contact & Partner Registrations',
    description: 'Send alerts when visitors submit contact or partner registration forms.',
  },
  {
    key: 'notify_product_enquiry',
    label: 'Product Enquiries',
    description: 'Send alerts when prospective customers submit a product enquiry.',
  },
  {
    key: 'notify_assessment_submission',
    label: 'Assessment Submissions',
    description: 'Send alerts whenever a visitor completes a readiness assessment.',
  },
  {
    key: 'notify_assessment_demo',
    label: 'Hot Assessment Demo Requests',
    description: 'Send priority alerts when an assessment submitter requests a live demo.',
  },
  {
    key: 'notify_newsletter',
    label: 'Newsletter Signups',
    description: 'Send alerts when new subscribers join the Pegatto newsletter.',
  },
  {
    key: 'notify_comments',
    label: 'Blog Comments',
    description: 'Send moderation alerts when a reader posts a new blog comment.',
  },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function extract400FieldErrors(error: unknown): Record<string, string> {
  if (!error || typeof error !== 'object') return {};
  if ((error as { status?: unknown }).status !== 400) return {};
  return extractPegattoFieldErrors(error);
}

function buildHydrationKey(settings: PegattoEmailSettings): string {
  return `${settings.id}:${settings.updated_at}`;
}

/** Notification routing settings tab with master toggle, recipient chips, and 6 channel switches. */
export function NotificationSettingsTab() {
  const masterToggleId = useId();
  const recipientInputId = useId();
  const baseChannelId = useId();

  const { data, isLoading, isError, error, refetch } =
    useGetPegattoEmailSettingsQuery();
  const [updateEmailSettings, { isLoading: isSaving }] =
    useUpdatePegattoEmailSettingsMutation();

  const hydratedRef = useRef<string | null>(null);

  const [enabled, setEnabled] = useState(true);
  const [recipientEmails, setRecipientEmails] = useState<string[]>([]);
  const [recipientInput, setRecipientInput] = useState('');
  const [recipientError, setRecipientError] = useState<string | null>(null);
  const [channels, setChannels] = useState<Record<ChannelKey, boolean>>({
    notify_contact: true,
    notify_product_enquiry: true,
    notify_assessment_submission: true,
    notify_assessment_demo: true,
    notify_newsletter: true,
    notify_comments: true,
  });
  const [formError, setFormError] = useState<string | null>(null);

  function applySettingsToForm(settings: PegattoEmailSettings) {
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
      notify_product_enquiry: Boolean(settings.notify_product_enquiry),
      notify_assessment_submission: Boolean(settings.notify_assessment_submission),
      notify_assessment_demo: Boolean(settings.notify_assessment_demo),
      notify_newsletter: Boolean(settings.notify_newsletter),
      notify_comments: Boolean(settings.notify_comments),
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
      const updated = await updateEmailSettings({
        enabled,
        recipient_emails: recipientEmails,
        ...channels,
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
        getPegattoApiErrorMessage(err, 'Failed to save notification settings.'),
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
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-16 w-full" />
            ))}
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
            {getPegattoApiErrorMessage(error, 'Failed to load notification settings.')}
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
              Master switch controlling all automated operational alerts sent by Pegatto CMS.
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
            Alerts are dispatched to every email address listed below.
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
                placeholder="alerts@pegatto.com"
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
            Choose which Pegatto website events trigger automated emails to the recipients above.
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
