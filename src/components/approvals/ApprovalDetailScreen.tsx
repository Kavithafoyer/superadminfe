'use client';

import React, { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowLeft,
  Send,
  Copy,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  useGetApprovalInboxQuery,
  useGetNotificationWorkflowByIdQuery,
  useSubmitApprovalActionMutation,
  useSubmitApprovalSecureActionMutation,
  type ApprovalHistoryItem,
  type ApprovalRequestItem,
  type WorkflowRecipientItem,
} from '@/service/api/notificationsApi';
import {
  formatApprovalDateTime,
  getApprovalReferenceCode,
  getApprovalRequesterLabel,
} from './approvalUtils';

interface LevelCardData {
  stepNumber: number;
  recipient: WorkflowRecipientItem | null;
  history: ApprovalHistoryItem | null;
  state: 'APPROVED' | 'REJECTED' | 'CURRENT' | 'UPCOMING';
}

export function ApprovalDetailScreen({ approvalId }: { approvalId: number }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get('token') || '';

  const [decision, setDecision] = useState<'APPROVE' | 'REJECT' | null>(null);
  const [comments, setComments] = useState('');

  const {
    data: approvals = [],
    isLoading,
    refetch,
  } = useGetApprovalInboxQuery(
    { status: 'ALL', scope: 'all' },
    { refetchOnMountOrArgChange: true },
  );

  const approval: ApprovalRequestItem | null = useMemo(
    () => approvals.find((item) => item.id === approvalId) ?? null,
    [approvals, approvalId],
  );

  const { data: workflowDetail } = useGetNotificationWorkflowByIdQuery(
    approval?.workflow ?? 0,
    { skip: !approval?.workflow },
  );

  const [submitApprovalAction, { isLoading: isSubmittingAction }] =
    useSubmitApprovalActionMutation();
  const [submitSecureAction, { isLoading: isSubmittingSecure }] =
    useSubmitApprovalSecureActionMutation();

  const isSubmitting = isSubmittingAction || isSubmittingSecure;

  const levels: LevelCardData[] = useMemo(() => {
    if (!approval) return [];

    // Pick a single primary recipient per step (TO first, then first active recipient)
    const singleRecipientByStep = new Map<number, WorkflowRecipientItem>();
    const activeRecipients = (workflowDetail?.recipients ?? []).filter(
      (r) => r.is_active !== false,
    );
    for (const r of activeRecipients) {
      const existing = singleRecipientByStep.get(r.step_number);
      if (
        !existing ||
        (existing.recipient_type !== 'TO' && r.recipient_type === 'TO')
      ) {
        singleRecipientByStep.set(r.step_number, r);
      }
    }

    const historyByStep = new Map<number, ApprovalHistoryItem>();
    for (const h of approval.history ?? []) {
      historyByStep.set(h.step_number, h);
    }

    const stepSet = new Set<number>();
    singleRecipientByStep.forEach((_, step) => stepSet.add(step));
    historyByStep.forEach((_, step) => stepSet.add(step));
    stepSet.add(approval.current_step || 1);

    const sortedSteps = Array.from(stepSet).sort((a, b) => a - b);

    return sortedSteps.map((stepNumber) => {
      const history = historyByStep.get(stepNumber) ?? null;
      const recipient = singleRecipientByStep.get(stepNumber) ?? null;

      let state: LevelCardData['state'] = 'UPCOMING';
      if (history?.action === 'APPROVED') {
        state = 'APPROVED';
      } else if (history?.action === 'REJECTED') {
        state = 'REJECTED';
      } else if (
        approval.status === 'PENDING' &&
        stepNumber === approval.current_step
      ) {
        state = 'CURRENT';
      }

      return { stepNumber, recipient, history, state };
    });
  }, [approval, workflowDetail]);

  const totalLevels = Math.max(1, levels.length);
  const doneLevels = levels.filter((l) => l.state === 'APPROVED').length;
  const progressPct =
    approval?.status === 'APPROVED'
      ? 100
      : Math.round((doneLevels / totalLevels) * 100);

  const handleSubmitDecision = async () => {
    if (!approval) return;
    if (!decision) {
      toast.error('Please select Yes (Approve) or No (Reject).');
      return;
    }
    if (decision === 'REJECT' && !comments.trim()) {
      toast.error('Please enter rejection comments.');
      return;
    }

    try {
      if (tokenParam) {
        await submitSecureAction({
          token: tokenParam,
          action: decision,
          comments: comments.trim(),
        }).unwrap();
      } else {
        await submitApprovalAction({
          request_id: approval.id,
          action: decision,
          comments: comments.trim(),
        }).unwrap();
      }
      toast.success(
        decision === 'APPROVE'
          ? `${getApprovalReferenceCode(approval)} approved successfully`
          : `${getApprovalReferenceCode(approval)} rejected`,
      );
      setDecision(null);
      setComments('');
      refetch();
    } catch (err: any) {
      const msg =
        err?.data?.error ||
        err?.data?.detail ||
        err?.data?.errors?.action?.[0] ||
        err?.data?.errors?.token?.[0] ||
        'Unable to submit decision.';
      toast.error(msg);
    }
  };

  const handleCopySecureLink = async () => {
    if (!approval?.secure_token) return;
    const url = `${window.location.origin}/approvals/secure-action?token=${encodeURIComponent(approval.secure_token)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Secure approval link copied');
    } catch {
      toast.info(url);
    }
  };

  if (isLoading) {
    return (
      <div className="py-24 flex items-center justify-center text-xs text-slate-500 gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
        <span>Loading document approval...</span>
      </div>
    );
  }

  if (!approval) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center space-y-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Approval request #{approvalId} was not found or is not assigned to you.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push('/approvals')}
          className="text-xs font-semibold gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Document Approvals</span>
        </Button>
      </div>
    );
  }

  const refCode = getApprovalReferenceCode(approval);
  const requester = getApprovalRequesterLabel(approval);
  const customer = approval.extra_data?.customer_name;
  const product = approval.extra_data?.product_name;
  const plan = approval.extra_data?.plan_edition_name;

  return (
    <div className="flex flex-col gap-5 max-w-[1400px] mx-auto w-full pb-10">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
          <button
            type="button"
            onClick={() => router.push('/approvals')}
            className="hover:text-[#6222cc] cursor-pointer"
          >
            Document Approvals
          </button>
          <span className="text-slate-400">&rsaquo;</span>
          <span className="text-slate-800 dark:text-slate-200 font-semibold">
            {refCode}
          </span>
        </div>

        {approval.secure_token && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopySecureLink}
            className="h-8 text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5 text-[#6222cc]" />
            <span>Copy Secure Link</span>
          </Button>
        )}
      </div>

      {/* 1. Document Summary Card (matching Screenshot 2) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Document No
          </span>
          <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-1 block font-mono">
            {refCode}
          </span>
          {customer && (
            <span className="text-[11px] text-slate-500 block mt-0.5">
              {customer}
            </span>
          )}
        </div>

        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Workflow Name
          </span>
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1 block">
            {approval.workflow_name || 'Approval Workflow'}
          </span>
          {(product || plan) && (
            <span className="text-[11px] text-slate-500 block mt-0.5">
              {[product, plan].filter(Boolean).join(' • ')}
            </span>
          )}
        </div>

        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Initiated By User
          </span>
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1 block">
            {requester}
          </span>
        </div>

        <div className="lg:text-right">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Verification Status
          </span>
          <div className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
            {approval.status === 'APPROVED' ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-700 dark:text-emerald-300">APPROVED</span>
              </>
            ) : approval.status === 'REJECTED' ? (
              <>
                <XCircle className="h-3.5 w-3.5 text-rose-600" />
                <span className="text-rose-700 dark:text-rose-300">REJECTED</span>
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5" />
                <span>PENDING REVIEW</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 2. Workflow Levels & Stage Progress Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              Workflow Levels &amp; Stage Progress
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {approval.status === 'APPROVED'
                ? `Completed all ${totalLevels} levels.`
                : `Currently at Level ${approval.current_step} of ${totalLevels} total levels.`}
            </p>
          </div>
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-2">
            <span>
              Done: {doneLevels} / {totalLevels} Levels
            </span>
            <span className="text-[#6222cc] font-bold">{progressPct}% Completed</span>
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#6222cc] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* 3. Approval Sequence Workflow — Single Recipient Per Level */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100">
            Approval Sequence Workflow ({totalLevels}{' '}
            {totalLevels === 1 ? 'Level' : 'Levels'})
          </h2>
          <span className="text-xs text-slate-500">
            Applied on {formatApprovalDateTime(approval.created_at)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {levels.map((lvl) => {
            const recipientName =
              lvl.history?.approver_username ||
              lvl.recipient?.username ||
              'Assigned Approver';
            const recipientEmail = lvl.recipient?.email || '—';

            return (
              <div
                key={lvl.stepNumber}
                className={cn(
                  'rounded-xl border p-4 flex flex-col justify-between gap-3 transition-all',
                  lvl.state === 'APPROVED' &&
                    'border-emerald-300 bg-emerald-50/20 dark:border-emerald-800 dark:bg-emerald-950/15',
                  lvl.state === 'REJECTED' &&
                    'border-rose-300 bg-rose-50/20 dark:border-rose-800 dark:bg-rose-950/15',
                  lvl.state === 'CURRENT' &&
                    'border-[#6222cc] ring-2 ring-[#6222cc]/15 bg-[#f3e8ff]/15 dark:bg-purple-950/15',
                  lvl.state === 'UPCOMING' &&
                    'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30',
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      LEVEL {lvl.stepNumber}
                    </span>

                    {lvl.state === 'APPROVED' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>APPROVED</span>
                      </span>
                    )}
                    {lvl.state === 'REJECTED' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        <XCircle className="h-3 w-3" />
                        <span>REJECTED</span>
                      </span>
                    )}
                    {lvl.state === 'CURRENT' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        <Clock className="h-3 w-3" />
                        <span>CURRENT STAGE</span>
                      </span>
                    )}
                    {lvl.state === 'UPCOMING' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                        <span>PENDING</span>
                      </span>
                    )}
                  </div>

                  {/* Single Recipient */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      {lvl.recipient?.recipient_type || 'TO'}
                    </span>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {recipientName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{recipientEmail}</p>
                  </div>

                  {lvl.history && (
                    <div className="text-[11px] text-slate-500 space-y-0.5 pt-1 border-t border-slate-200/60 dark:border-slate-800">
                      <p>
                        Actioned by:{' '}
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {lvl.history.approver_username || recipientName}
                        </span>
                      </p>
                      <p>Actioned: {formatApprovalDateTime(lvl.history.actioned_at)}</p>
                    </div>
                  )}
                </div>

                {/* Approver Comments Box */}
                <div className="space-y-1 pt-2 border-t border-slate-200/60 dark:border-slate-800">
                  <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    <span>Approver Comments:</span>
                  </span>
                  <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 min-h-9">
                    {lvl.history?.comments
                      ? lvl.history.comments
                      : 'No comments submitted yet.'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Submit Verification Decision Card */}
      {approval.status === 'PENDING' ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[#6222cc] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                  Submit Verification Decision (Level {approval.current_step})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  You are the designated Level {approval.current_step} approver for this request. Please review and submit your decision.
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0 w-fit">
              Authorized Approver
            </span>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Approve Verification <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={cn(
                  'flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold cursor-pointer transition-all',
                  decision === 'APPROVE'
                    ? 'border-[#6222cc] bg-[#f3e8ff]/40 text-[#6222cc] dark:bg-purple-950/30 dark:text-purple-300'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50',
                )}
              >
                <input
                  type="radio"
                  name="approvalDecision"
                  checked={decision === 'APPROVE'}
                  onChange={() => setDecision('APPROVE')}
                  className="accent-[#6222cc]"
                />
                <span>Yes (Approve)</span>
              </label>

              <label
                className={cn(
                  'flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold cursor-pointer transition-all',
                  decision === 'REJECT'
                    ? 'border-rose-500 bg-rose-50/50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50',
                )}
              >
                <input
                  type="radio"
                  name="approvalDecision"
                  checked={decision === 'REJECT'}
                  onChange={() => setDecision('REJECT')}
                  className="accent-rose-600"
                />
                <span>No (Reject)</span>
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
              Enter Your Comments
            </label>
            <textarea
              rows={3}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Enter your approval comments or notes here (optional for approval, required for rejection)..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs outline-none focus:ring-1 focus:ring-[#6222cc] resize-none"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              className="h-9 px-4 text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Close</span>
            </Button>

            <Button
              type="button"
              disabled={!decision || isSubmitting}
              onClick={handleSubmitDecision}
              className="h-9 px-5 bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs font-semibold gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>Submit Decision</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-start">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push('/approvals')}
            className="h-9 px-4 text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Document Approvals</span>
          </Button>
        </div>
      )}
    </div>
  );
}

export default ApprovalDetailScreen;
