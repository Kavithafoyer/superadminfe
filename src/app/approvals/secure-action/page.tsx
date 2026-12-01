'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowLeft,
  Check,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useSubmitApprovalSecureActionMutation } from '@/service/api/notificationsApi';

function SecureApprovalContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const token = searchParams.get('token') || searchParams.get('secure_token') || '';
  const initialActionParam = (searchParams.get('action') || '').toUpperCase();
  const recipientUserIdParam = searchParams.get('recipient_user_id');

  const [comments, setComments] = useState('');
  const [result, setResult] = useState<{
    status: 'APPROVED' | 'REJECTED';
    requestId?: number;
    workflowName?: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const [submitSecureAction, { isLoading }] = useSubmitApprovalSecureActionMutation();

  const handleAction = async (action: 'APPROVE' | 'REJECT') => {
    if (!token) {
      setErrorMsg('Missing approval security token in URL.');
      return;
    }
    if (action === 'REJECT' && !comments.trim()) {
      toast.error('Please enter a reason before rejecting.');
      return;
    }

    setErrorMsg('');
    try {
      const res = await submitSecureAction({
        token,
        action,
        comments: comments.trim(),
        recipient_user_id: recipientUserIdParam ? Number(recipientUserIdParam) : undefined,
      }).unwrap();

      const finalStatus =
        res?.data?.status === 'REJECTED' ? 'REJECTED' : 'APPROVED';
      setResult({
        status: finalStatus,
        requestId: res?.data?.id,
        workflowName: res?.data?.workflow_name,
      });
      toast.success(
        finalStatus === 'APPROVED'
          ? 'Approval recorded successfully'
          : 'Request rejected successfully',
      );
    } catch (err: any) {
      const msg =
        err?.data?.error ||
        err?.data?.detail ||
        err?.data?.errors?.token?.[0] ||
        err?.data?.errors?.action?.[0] ||
        'Unable to process approval action.';
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#f3e8ff] text-[#6222cc] flex items-center justify-center shrink-0">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
              SuperAdmin Secure Approval
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Verify and record your workflow decision
            </p>
          </div>
        </div>

        {!token ? (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 p-4 text-xs text-rose-700 dark:text-rose-300">
            Invalid or missing security token. Please open the full link from your email or notification.
          </div>
        ) : result ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4 flex items-start gap-3">
              {result.status === 'APPROVED' ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="text-xs space-y-1">
                <p className="font-bold text-slate-900 dark:text-slate-100">
                  Decision Recorded: {result.status}
                </p>
                {result.workflowName && (
                  <p className="text-slate-600 dark:text-slate-400">
                    Workflow: {result.workflowName}
                    {result.requestId ? ` (#${result.requestId})` : ''}
                  </p>
                )}
              </div>
            </div>
            <Button
              type="button"
              onClick={() => router.push('/approvals')}
              className="w-full bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Go to Approval Inbox</span>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {initialActionParam && (
              <div className="text-xs rounded-lg bg-[#f3e8ff]/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 px-3 py-2 text-[#6222cc] dark:text-purple-300 font-medium">
                Requested action: <strong>{initialActionParam}</strong>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                Comments (required when rejecting)
              </label>
              <textarea
                rows={3}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Optional remarks or rejection reason..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs outline-none focus:ring-1 focus:ring-[#6222cc] resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="outline"
                disabled={isLoading}
                onClick={() => handleAction('REJECT')}
                className="border-rose-300 text-rose-600 hover:bg-rose-50 text-xs font-semibold gap-1.5 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reject</span>
              </Button>
              <Button
                type="button"
                disabled={isLoading}
                onClick={() => handleAction('APPROVE')}
                className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs font-semibold gap-1.5 cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>Approve</span>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SecureApprovalPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#6222cc]" />
        </div>
      }
    >
      <SecureApprovalContent />
    </Suspense>
  );
}
