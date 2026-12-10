'use client';

import React, { useEffect, useId, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  type PegattoEmailConfig,
  useTestPegattoEmailConfigMutation,
} from '@/service/api/pegattoCmsApi';
import { getPegattoApiErrorMessage } from '../media/PegattoMediaPickerModal';

export interface PegattoTestEmailDialogProps {
  config: PegattoEmailConfig | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface TestResultState {
  ok: boolean;
  message: string;
}

/** Modal dialog for sending a live SMTP test email for a selected Pegatto email configuration. */
export function PegattoTestEmailDialog({
  config,
  open,
  onOpenChange,
}: PegattoTestEmailDialogProps) {
  const emailInputId = useId();
  const [to, setTo] = useState('');
  const [result, setResult] = useState<TestResultState | null>(null);

  const [testEmailConfig, { isLoading: isSending }] =
    useTestPegattoEmailConfigMutation();

  useEffect(() => {
    if (!open) {
      setTo('');
      setResult(null);
    } else {
      setResult(null);
    }
  }, [open, config?.id]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!config) return;

    const trimmedTo = to.trim();
    if (!trimmedTo) {
      setResult({ ok: false, message: 'Please enter a recipient email address.' });
      return;
    }

    setResult(null);
    try {
      const response = await testEmailConfig({
        id: config.id,
        to: trimmedTo,
      }).unwrap();

      if (response.ok) {
        const message = `Test email sent successfully to ${trimmedTo}.`;
        setResult({ ok: true, message });
        toast.success(message);
      } else {
        const errorMessage = response.error || 'SMTP test email failed.';
        setResult({ ok: false, message: errorMessage });
        toast.error(errorMessage);
      }
    } catch (err) {
      const errorMessage = getPegattoApiErrorMessage(err, 'Failed to send test email.');
      setResult({ ok: false, message: errorMessage });
      toast.error(errorMessage);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border border-border bg-card text-foreground sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-foreground">Send Test Email</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {config
              ? `Verify SMTP delivery using "${config.name}" (${config.host}:${config.port}).`
              : 'Send a test message using the selected SMTP profile.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={emailInputId} className="text-foreground">
              Recipient Email <span className="text-destructive">*</span>
            </Label>
            <Input
              id={emailInputId}
              type="email"
              value={to}
              onChange={(event) => {
                setTo(event.target.value);
                if (result) setResult(null);
              }}
              placeholder="ops@pegatto.com"
              className="mb-0 border-border bg-background text-foreground"
            />
          </div>

          {result ? (
            <div
              role={result.ok ? 'status' : 'alert'}
              className={
                result.ok
                  ? 'flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-700 dark:text-emerald-300'
                  : 'flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs font-medium text-destructive'
              }
            >
              {result.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{result.message}</span>
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSending}
              className="border-border text-foreground"
            >
              Close
            </Button>
            <Button
              type="submit"
              disabled={isSending || !config}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {isSending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Send Test Email
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
