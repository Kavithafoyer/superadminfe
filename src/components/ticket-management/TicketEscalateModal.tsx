'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { ArrowUpRight, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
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
  resolveUserDisplayName,
  useGetTicketSupportUsersQuery,
} from '@/service/api/ticketManagementApi';
import {
  useEscalateTicketMutation,
  useGetSupportTeamsWithoutPaginationQuery,
  useGetTicketEscalationRulesWithoutPaginationQuery,
  useGetTicketWorkflowStepsWithoutPaginationQuery,
  useGetTicketWorkflowsWithoutPaginationQuery,
} from '@/service/api/ticketAssignmentApi';

interface TicketEscalateModalProps {
  ticket: TicketManagementRecord | null;
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function TicketEscalateModal({
  ticket,
  open,
  onClose,
  onSuccess,
}: TicketEscalateModalProps) {
  const [selectedRuleId, setSelectedRuleId] = useState('');
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    if (open && ticket) {
      setSelectedRuleId('');
      setRemarks('');
    }
  }, [open, ticket?.id]);

  const { data: allRules = [], isLoading: loadingRules } =
    useGetTicketEscalationRulesWithoutPaginationQuery(open ? undefined : skipToken);
  const { data: allSteps = [], isLoading: loadingSteps } =
    useGetTicketWorkflowStepsWithoutPaginationQuery(open ? undefined : skipToken);
  const { data: allTeams = [] } = useGetSupportTeamsWithoutPaginationQuery(
    open ? undefined : skipToken
  );
  const { data: allWorkflows = [] } = useGetTicketWorkflowsWithoutPaginationQuery(
    open ? undefined : skipToken
  );
  const { data: users = [] } = useGetTicketSupportUsersQuery(
    open ? undefined : skipToken
  );

  const [escalateTicket, { isLoading: isEscalating }] = useEscalateTicketMutation();

  const currentStepId = resolveFkId(ticket?.Current_WorkflowStep);

  const currentStep = useMemo(() => {
    if (!currentStepId) return null;
    return allSteps.find((s) => s.id === currentStepId) || null;
  }, [allSteps, currentStepId]);

  const currentWorkflowId = useMemo(() => {
    if (ticket?.Workflow_Id) return ticket.Workflow_Id;
    return currentStep ? resolveFkId(currentStep.Workflow_Id) : null;
  }, [ticket?.Workflow_Id, currentStep]);

  const currentWorkflowName = useMemo(() => {
    if (ticket?.Workflow_Name) return ticket.Workflow_Name;
    if (!currentWorkflowId) return '—';
    return (
      allWorkflows.find((w) => w.id === currentWorkflowId)?.Workflow_Name ||
      `Workflow #${currentWorkflowId}`
    );
  }, [ticket?.Workflow_Name, currentWorkflowId, allWorkflows]);

  // Identify immediate next step in ascending Step_Order within same workflow
  const nextStep = useMemo(() => {
    if (!currentStep || !currentWorkflowId) return null;
    const wfSteps = allSteps
      .filter((s) => resolveFkId(s.Workflow_Id) === currentWorkflowId)
      .sort((a, b) => a.Step_Order - b.Step_Order);
    return wfSteps.find((s) => s.Step_Order > currentStep.Step_Order) || null;
  }, [allSteps, currentStep, currentWorkflowId]);

  const nextTeam = useMemo(() => {
    if (!nextStep) return null;
    const tid = resolveFkId(nextStep.Team_Id);
    return tid ? allTeams.find((t) => t.id === tid) || null : null;
  }, [nextStep, allTeams]);

  const nextTeamLeadName = useMemo(() => {
    if (!nextTeam) return '—';
    const lid = resolveFkId(nextTeam.Team_Lead);
    if (!lid) return '—';
    return users.find((u) => u.id === lid)?.name || `User #${lid}`;
  }, [nextTeam, users]);

  // Applicable manual escalation rules for Current_WorkflowStep & Priority
  const applicableManualRules = useMemo(() => {
    if (!ticket || !currentStepId) return [];
    const ticketOrgId = resolveFkId(ticket.Organization_Id);
    return allRules.filter((r) => {
      if (!r.is_active || r.Is_Deleted) return false;
      if (resolveFkId(r.WorkflowStep_Id) !== currentStepId) return false;
      if (r.Escalation_Mode !== 'Manual' || r.Escalation_Type !== 'Manual_Request') {
        return false;
      }
      if (ticketOrgId) {
        const rOrg = resolveFkId(r.Organization_Id);
        if (rOrg && rOrg !== ticketOrgId) return false;
      }
      if (r.Priority && r.Priority !== ticket.Priority) return false;
      return true;
    });
  }, [allRules, ticket, currentStepId]);

  const isFinalStep = Boolean(currentStep && !nextStep);

  const handleEscalateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;
    const ruleIdNum = Number(selectedRuleId);
    if (!Number.isFinite(ruleIdNum) || ruleIdNum <= 0) {
      toast.error('Please select a Manual Escalation Rule');
      return;
    }
    if (!remarks.trim()) {
      toast.error('Escalation Reason / Remarks is mandatory');
      return;
    }

    try {
      const res = await escalateTicket({
        Ticket_Id: ticket.id,
        EscalationRule_Id: ruleIdNum,
        Remarks: remarks.trim(),
      }).unwrap();
      toast.success(res?.Message || 'Ticket escalated successfully.');
      onSuccess?.();
      onClose();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to escalate ticket'));
    }
  };

  return (
    <Dialog open={open && Boolean(ticket)} onOpenChange={(o) => !o && !isEscalating && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <ArrowUpRight className="h-4 w-4 text-[#6222cc]" />
            <span>
              Manual Escalation — {ticket?.TicketManagement_Id || `#${ticket?.id}`}
            </span>
          </DialogTitle>
        </DialogHeader>

        {ticket && (
          <form onSubmit={handleEscalateSubmit} className="space-y-4 text-xs">
            {/* Current State */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3 grid grid-cols-2 gap-2.5">
              <div>
                <span className="text-slate-500">Ticket ID</span>
                <p className="font-bold text-[#6222cc]">
                  {ticket.TicketManagement_Id || `#${ticket.id}`}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Current Workflow</span>
                <p className="font-semibold">{currentWorkflowName}</p>
              </div>
              <div>
                <span className="text-slate-500">Current Team</span>
                <p className="font-semibold">{ticket.Team || '—'}</p>
              </div>
              <div>
                <span className="text-slate-500">Current Level</span>
                <p className="font-bold text-[#6222cc]">{ticket.Ticket_Level || '—'}</p>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500">Current Assignee</span>
                <p className="font-semibold">
                  {resolveUserDisplayName(ticket.Assigned_To, ticket.Assigned_Person)}
                </p>
              </div>
            </div>

            {!currentStepId ? (
              <div className="flex items-start gap-2 p-3 rounded-lg border border-amber-200 bg-amber-50 text-amber-800">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  This ticket is not currently attached to a workflow step. Assign it first before escalating.
                </span>
              </div>
            ) : loadingRules || loadingSteps ? (
              <div className="flex items-center gap-2 p-3 rounded-lg border text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                <span>Checking workflow steps and manual escalation rules...</span>
              </div>
            ) : isFinalStep ? (
              <div className="flex items-start gap-2 p-3 rounded-lg border border-amber-200 bg-amber-50 text-amber-800">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  This ticket is already at the final workflow step and cannot escalate further.
                </span>
              </div>
            ) : (
              <>
                {/* Next Step Preview (Read-only Informational) */}
                {nextStep && (
                  <div className="rounded-lg border border-purple-200/80 dark:border-purple-900/50 bg-purple-50/40 dark:bg-purple-950/20 p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-[#6222cc]">
                      <span>Next Escalation Target Preview</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                      <span>Step {nextStep.Step_Order}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-slate-500">Next Support Team</span>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {nextTeam
                            ? `${nextTeam.Team_Name} (${nextTeam.Ticket_Level})`
                            : `Team #${resolveFkId(nextStep.Team_Id)}`}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-500">Next Team Lead</span>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {nextTeamLeadName}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block font-semibold mb-1">
                    Select Manual Escalation Rule *
                  </label>
                  <select
                    value={selectedRuleId}
                    onChange={(e) => setSelectedRuleId(e.target.value)}
                    disabled={applicableManualRules.length === 0}
                    className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                    required
                  >
                    <option value="">
                      {applicableManualRules.length === 0
                        ? 'No active Manual_Request escalation rules configured for this step'
                        : 'Select Manual Escalation Rule'}
                    </option>
                    {applicableManualRules.map((r) => (
                      <option key={r.id} value={String(r.id)}>
                        {r.Rule_Name} {r.Priority ? `(${r.Priority})` : '(All Priorities)'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">
                    Escalation Reason / Remarks *
                  </label>
                  <Textarea
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    rows={3}
                    placeholder="Explain why the current team cannot resolve and needs next-level escalation..."
                    className="text-xs"
                    required
                  />
                </div>
              </>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isEscalating}
                className="text-xs h-9"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  isEscalating ||
                  !currentStepId ||
                  isFinalStep ||
                  !selectedRuleId ||
                  !remarks.trim()
                }
                className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs h-9 font-semibold cursor-pointer"
              >
                {isEscalating ? 'Escalating...' : 'Escalate Ticket'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

