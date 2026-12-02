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
  FileText,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  resolveApprovalRecordCrudPath,
  useGetApprovalInboxQuery,
  useGetApprovalTargetRecordQuery,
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

const SKIPPED_RECORD_KEYS = new Set([
  'id',
  'Is_Deleted',
  'is_deleted',
  'Created_By',
  'Updated_By',
  'Organization_Id',
  'Activation_Process',
  'Activation_Timeline',
  'Purchase_Id',
  'Activation_Id',
  'Customer_Id',
  'Product_Id',
  'Plan_Id',
  'Edition_Id',
  'License_Id',
  'Assigned_Reviewer',
]);

function formatFieldLabel(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatRecordValue(key: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (
    typeof value === 'string' &&
    (/^\d{4}-\d{2}-\d{2}T/.test(value) || key.toLowerCase().includes('date') || key.endsWith('_On') || key.endsWith('_At'))
  ) {
    return formatApprovalDateTime(value);
  }
  return String(value);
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

  const crudPath = resolveApprovalRecordCrudPath(approval?.content_type_label);
  const {
    data: targetRecord,
    isLoading: isRecordLoading,
    refetch: refetchRecord,
  } = useGetApprovalTargetRecordQuery(
    {
      contentTypeLabel: approval?.content_type_label,
      objectId: approval?.object_id,
    },
    {
      skip: !crudPath || !approval?.object_id,
      refetchOnMountOrArgChange: true,
    },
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

  const recordFields = useMemo(() => {
    const source = targetRecord || approval?.extra_data;
    if (!source || typeof source !== 'object') return [];
    return Object.entries(source)
      .filter(([key, val]) => {
        if (SKIPPED_RECORD_KEYS.has(key)) return false;
        if (val === null || val === undefined || val === '') return false;
        if (typeof val === 'object') return false;
        return true;
      })
      .map(([key, val]) => ({
        key,
        label: formatFieldLabel(key),
        value: formatRecordValue(key, val),
      }));
  }, [targetRecord, approval]);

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
      await refetch();
      if (crudPath && approval.object_id) {
        refetchRecord();
      }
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
          <span>Back to List</span>
        </Button>
      </div>
    );
  }

  const refCode =
    targetRecord?.Request_Id ||
    targetRecord?.Purchase_Id ||
    targetRecord?.Activation_Id ||
    targetRecord?.Transaction_Id ||
    getApprovalReferenceCode(approval);
  const requester =
    targetRecord?.Requested_By ||
    targetRecord?.created_by_name ||
    getApprovalRequesterLabel(approval);
  const customer =
    targetRecord?.customer_name ||
    targetRecord?.Customer_Name ||
    approval.extra_data?.customer_name;
  const product =
    targetRecord?.product_name ||
    targetRecord?.Product_Name ||
    approval.extra_data?.product_name;
  const plan =
    targetRecord?.plan_edition_display ||
    targetRecord?.Plan_Edition_Name ||
    approval.extra_data?.plan_edition_name;

  return (
    <div className="flex flex-col gap-5 max-w-[1400px] mx-auto w-full pb-10">
      {/* Top Bar: Back to List + Secure Link */}
      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => router.push('/approvals')}
          className="h-8 text-xs font-semibold gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to List</span>
        </Button>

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

      {/* 1. Document Summary Card */}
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
          <div
            className={cn(
              'mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border',
              approval.status === 'APPROVED'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                : approval.status === 'REJECTED'
                  ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                  : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
            )}
          >
            {approval.status === 'APPROVED' ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>APPROVED</span>
              </>
            ) : approval.status === 'REJECTED' ? (
              <>
                <XCircle className="h-3.5 w-3.5" />
                <span>REJECTED</span>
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

      {/* 2. Target Record Details (Fetched from respective CRUD GET API) */}
      {(isRecordLoading || recordFields.length > 0) && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#6222cc]" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                Record Details
              </h2>
            </div>
            {approval.content_type_label && (
              <span className="text-[11px] font-mono text-slate-500">
                {approval.content_type_label.split('.').pop()} #{approval.object_id}
              </span>
            )}
          </div>

          {isRecordLoading ? (
            <div className="py-4 flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
              <span>Loading record details...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {recordFields.map((field) => (
                <div
                  key={field.key}
                  className="rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 px-3 py-2"
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                    {field.label}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5 block wrap-break-word">
                    {field.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. Workflow Levels & Stage Progress Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              Workflow Levels &amp; Stage Progress
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {approval.status === 'APPROVED'
                ? `Completed all ${totalLevels} levels.`
                : approval.status === 'REJECTED'
                  ? `Rejected at Level ${approval.current_step} of ${totalLevels}.`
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
            className={cn(
              'h-full rounded-full transition-all duration-300',
              approval.status === 'REJECTED' ? 'bg-rose-500' : 'bg-[#6222cc]',
            )}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* 4. Approval Sequence Workflow — Single Recipient Per Level */}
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
              `Level ${lvl.stepNumber} Approver`;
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

      {/* 5. Submit Verification Decision Card (or Completed Status + Back to List) */}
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
              onClick={() => router.push('/approvals')}
              className="h-9 px-4 text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to List</span>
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
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            {approval.status === 'APPROVED' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="h-5 w-5 text-rose-600 shrink-0" />
            )}
            <div>
              <p className="font-bold text-slate-900 dark:text-slate-100">
                Verification Completed — {approval.status}
              </p>
              <p className="text-slate-500">
                Last updated on {formatApprovalDateTime(approval.updated_at)}
              </p>
            </div>
          </div>

          <Button
            type="button"
            onClick={() => router.push('/approvals')}
            className="h-9 px-4 bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs font-semibold gap-1.5 cursor-pointer w-fit"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to List</span>
          </Button>
        </div>
      )}
    </div>
  );
}

export default ApprovalDetailScreen;
