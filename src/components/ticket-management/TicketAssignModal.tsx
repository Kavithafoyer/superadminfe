'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { Sparkles, Loader2, AlertCircle, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  TicketManagementRecord,
  extractTicketApiError,
  resolveFkId,
} from '@/service/api/ticketManagementApi';
import {
  useAssignTicketMutation,
  useGetTicketEligibleTeamsQuery,
  usePreviewTicketAssignmentRulesQuery,
} from '@/service/api/ticketAssignmentApi';

interface TicketAssignModalProps {
  ticket: TicketManagementRecord | null;
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function TicketAssignModal({
  ticket,
  open,
  onClose,
  onSuccess,
}: TicketAssignModalProps) {
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>('');
  const [selectedStepId, setSelectedStepId] = useState<string>('');
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    if (open && ticket) {
      setSelectedWorkflowId('');
      setSelectedStepId('');
      setRemarks('');
    }
  }, [open, ticket?.id]);

  const previewQuery = usePreviewTicketAssignmentRulesQuery(
    open && ticket ? { Ticket_Id: ticket.id } : skipToken
  );

  const eligibleTeamsQuery = useGetTicketEligibleTeamsQuery(
    open && ticket ? { Ticket_Id: ticket.id } : skipToken
  );

  const [assignTicket, { isLoading: isAssigning }] = useAssignTicketMutation();

  const eligibleSteps = eligibleTeamsQuery.data?.results || [];
  const recommendations = previewQuery.data?.results || [];

  const uniqueWorkflows = useMemo(() => {
    const map = new Map<number, string>();
    eligibleSteps.forEach((s) => {
      if (!map.has(s.Workflow_Id)) {
        map.set(s.Workflow_Id, s.Workflow_Name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [eligibleSteps]);

  const filteredSteps = useMemo(() => {
    if (!selectedWorkflowId) return eligibleSteps;
    const wid = Number(selectedWorkflowId);
    return eligibleSteps.filter((s) => s.Workflow_Id === wid);
  }, [eligibleSteps, selectedWorkflowId]);

  const selectedStep = useMemo(() => {
    const sid = Number(selectedStepId);
    if (!Number.isFinite(sid) || sid <= 0) return null;
    return eligibleSteps.find((s) => s.WorkflowStep_Id === sid) || null;
  }, [eligibleSteps, selectedStepId]);

  const handleSelectRecommendation = (wfId: number, stepId: number) => {
    setSelectedWorkflowId(String(wfId));
    setSelectedStepId(String(stepId));
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;
    const stepIdNum = Number(selectedStepId);
    if (!Number.isFinite(stepIdNum) || stepIdNum <= 0) {
      toast.error('Please select a Workflow Step / Support Team');
      return;
    }

    try {
      const res = await assignTicket({
        Ticket_Id: ticket.id,
        WorkflowStep_Id: stepIdNum,
        Remarks: remarks.trim(),
      }).unwrap();
      toast.success(res?.Message || 'Ticket assigned to Team Lead successfully.');
      onSuccess?.();
      onClose();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to assign ticket'));
    }
  };

  const productDisplay =
    ticket?.Product_Name ||
    (ticket?.Product_Id && typeof ticket.Product_Id === 'object'
      ? (ticket.Product_Id as any).Product_Name
      : resolveFkId(ticket?.Product_Id)
        ? `#${resolveFkId(ticket?.Product_Id)}`
        : '—');

  return (
    <Dialog open={open && Boolean(ticket)} onOpenChange={(o) => !o && !isAssigning && onClose()}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-[#6222cc]" />
            <span>Assign Ticket — {ticket?.TicketManagement_Id || `#${ticket?.id}`}</span>
          </DialogTitle>
        </DialogHeader>

        {ticket && (
          <form onSubmit={handleAssignSubmit} className="space-y-4 text-xs">
            {/* Read-only Ticket Details */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3 space-y-2">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div>
                  <span className="text-slate-500">Ticket ID</span>
                  <p className="font-bold text-[#6222cc]">
                    {ticket.TicketManagement_Id || `#${ticket.id}`}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Product</span>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {productDisplay}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Ticket Type</span>
                  <p className="font-semibold">{ticket.Type_Name || '—'}</p>
                </div>
                <div>
                  <span className="text-slate-500">Category</span>
                  <p className="font-semibold">{ticket.Category || '—'}</p>
                </div>
                <div>
                  <span className="text-slate-500">Priority</span>
                  <p className="font-semibold">{ticket.Priority || '—'}</p>
                </div>
                <div>
                  <span className="text-slate-500">Status</span>
                  <p className="font-semibold">{ticket.Ticket_Status || 'New'}</p>
                </div>
              </div>
              <div className="pt-1 border-t border-slate-200/70 dark:border-slate-800">
                <span className="text-slate-500">Subject</span>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {ticket.Subject || ticket.Ticket_Description || '—'}
                </p>
              </div>
            </div>

            {/* Recommended Assignment Rules */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                <Sparkles className="h-3.5 w-3.5 text-[#6222cc]" />
                <span>Recommended Assignment Rules</span>
              </div>

              {previewQuery.isLoading || previewQuery.isFetching ? (
                <div className="flex items-center gap-2 p-3 rounded-lg border text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                  <span>Checking matching assignment rules...</span>
                </div>
              ) : previewQuery.isError ? (
                <div className="flex items-start gap-2 p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    {extractTicketApiError(previewQuery.error, 'Unable to preview rules')}
                  </span>
                </div>
              ) : recommendations.length === 0 ? (
                <div className="p-3 rounded-lg border border-dashed text-slate-500">
                  No matching assignment rules found. Select an eligible Workflow Step manually below.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {recommendations.map((rec) => {
                    const isPicked = Number(selectedStepId) === rec.WorkflowStep_Id;
                    return (
                      <div
                        key={rec.Rule_Id}
                        className={cn(
                          'flex items-center justify-between gap-2 p-2.5 rounded-lg border transition-colors',
                          isPicked
                            ? 'border-[#6222cc] bg-purple-50/70 dark:bg-purple-950/30'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                        )}
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-slate-100">
                            {rec.Rule_Name}{' '}
                            <span className="ml-1 px-1.5 py-0.5 rounded bg-purple-100 text-[#6222cc] text-[10px]">
                              Score {rec.Match_Score}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                            {rec.Workflow_Name} — Step {rec.Step_Order} • {rec.Team_Name} (
                            {rec.Ticket_Level}) • Lead: {rec.Team_Lead?.Name || '—'}
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant={isPicked ? 'default' : 'outline'}
                          onClick={() =>
                            handleSelectRecommendation(rec.Workflow_Id, rec.WorkflowStep_Id)
                          }
                          className={cn(
                            'h-7 px-2.5 text-[11px] shrink-0 cursor-pointer',
                            isPicked && 'bg-[#6222cc] text-white'
                          )}
                        >
                          {isPicked ? 'Selected' : 'Select'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Eligible Teams Selection */}
            {eligibleTeamsQuery.isError && (
              <div className="flex items-start gap-2 p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  {extractTicketApiError(
                    eligibleTeamsQuery.error,
                    'Failed to load eligible teams'
                  )}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Workflow</label>
                <select
                  value={selectedWorkflowId}
                  disabled={eligibleTeamsQuery.isLoading}
                  onChange={(e) => {
                    setSelectedWorkflowId(e.target.value);
                    setSelectedStepId('');
                  }}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                >
                  <option value="">All Eligible Workflows</option>
                  {uniqueWorkflows.map((w) => (
                    <option key={w.id} value={String(w.id)}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Workflow Step / Support Team *
                </label>
                <select
                  value={selectedStepId}
                  disabled={eligibleTeamsQuery.isLoading || filteredSteps.length === 0}
                  onChange={(e) => {
                    const stepId = e.target.value;
                    setSelectedStepId(stepId);
                    const found = eligibleSteps.find(
                      (s) => String(s.WorkflowStep_Id) === stepId
                    );
                    if (found) setSelectedWorkflowId(String(found.Workflow_Id));
                  }}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                  required
                >
                  <option value="">
                    {eligibleTeamsQuery.isLoading
                      ? 'Loading eligible steps...'
                      : filteredSteps.length === 0
                        ? 'No eligible teams configured for this product'
                        : 'Select Workflow Step'}
                  </option>
                  {filteredSteps.map((s) => (
                    <option key={s.WorkflowStep_Id} value={String(s.WorkflowStep_Id)}>
                      {s.Workflow_Name} — Step {s.Step_Order}: {s.Team_Name} ({s.Ticket_Level})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Derived Read-Only Team & Lead Details */}
            {selectedStep && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg border border-purple-200/80 dark:border-purple-900/50 bg-purple-50/40 dark:bg-purple-950/20 p-3">
                <div>
                  <span className="text-slate-500">Workflow</span>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {selectedStep.Workflow_Name}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Support Team</span>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {selectedStep.Team_Name}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Ticket Level</span>
                  <p className="font-bold text-[#6222cc]">{selectedStep.Ticket_Level}</p>
                </div>
                <div>
                  <span className="text-slate-500">Team Lead (Read-only)</span>
                  <p className="font-bold text-slate-900 dark:text-slate-100">
                    {selectedStep.Team_Lead?.Name || `User #${selectedStep.Team_Lead?.id}`}
                  </p>
                </div>
              </div>
            )}

            <div>
              <label className="block font-semibold mb-1">Remarks</label>
              <Textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                rows={2}
                placeholder="Assignment remarks for the Team Lead..."
                className="text-xs"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isAssigning}
                className="text-xs h-9"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isAssigning || !selectedStepId || eligibleTeamsQuery.isError}
                className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs h-9 font-semibold cursor-pointer"
              >
                {isAssigning ? 'Assigning...' : 'Assign to Team Lead'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

