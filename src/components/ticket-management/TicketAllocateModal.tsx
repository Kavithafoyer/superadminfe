'use client';

import React, { useEffect, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { UserCog, Loader2, AlertCircle } from 'lucide-react';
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
  resolveUserDisplayName,
} from '@/service/api/ticketManagementApi';
import {
  useAllocateTicketMutation,
  useGetTicketEligibleTeamMembersQuery,
} from '@/service/api/ticketAssignmentApi';

interface TicketAllocateModalProps {
  ticket: TicketManagementRecord | null;
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function TicketAllocateModal({
  ticket,
  open,
  onClose,
  onSuccess,
}: TicketAllocateModalProps) {
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    if (open && ticket) {
      setSelectedMemberId('');
      setRemarks('');
    }
  }, [open, ticket?.id]);

  const membersQuery = useGetTicketEligibleTeamMembersQuery(
    open && ticket ? { Ticket_Id: ticket.id } : skipToken
  );

  const [allocateTicket, { isLoading: isAllocating }] = useAllocateTicketMutation();

  const teamData = membersQuery.data;
  const members = teamData?.results || [];
  const isReassignment = Boolean(
    teamData &&
      teamData.Current_Assignee &&
      teamData.Team_Lead?.id &&
      teamData.Current_Assignee !== teamData.Team_Lead.id
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;
    const memberIdNum = Number(selectedMemberId);
    if (!Number.isFinite(memberIdNum) || memberIdNum <= 0) {
      toast.error('Please select an eligible Team Member');
      return;
    }

    try {
      const res = await allocateTicket({
        Ticket_Id: ticket.id,
        Assigned_To: memberIdNum,
        Remarks: remarks.trim(),
      }).unwrap();
      toast.success(
        res?.Message ||
          (res?.Action === 'Reassigned'
            ? 'Ticket reassigned successfully.'
            : 'Ticket allocated successfully.')
      );
      onSuccess?.();
      onClose();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to allocate ticket'));
    }
  };

  const currentAssigneeName = resolveUserDisplayName(
    ticket?.Assigned_To,
    ticket?.Assigned_Person
  );

  return (
    <Dialog open={open && Boolean(ticket)} onOpenChange={(o) => !o && !isAllocating && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <UserCog className="h-4 w-4 text-[#6222cc]" />
            <span>
              {isReassignment ? 'Reassign Within Team' : 'Allocate to Team Member'} —{' '}
              {ticket?.TicketManagement_Id || `#${ticket?.id}`}
            </span>
          </DialogTitle>
        </DialogHeader>

        {ticket && (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Read-only Context */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3 grid grid-cols-2 gap-2.5">
              <div>
                <span className="text-slate-500">Ticket ID</span>
                <p className="font-bold text-[#6222cc]">
                  {ticket.TicketManagement_Id || `#${ticket.id}`}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Current Workflow</span>
                <p className="font-semibold">{ticket.Workflow_Name || '—'}</p>
              </div>
              <div>
                <span className="text-slate-500">Current Support Team</span>
                <p className="font-semibold">
                  {teamData?.Team_Name || ticket.Team || '—'}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Ticket Level</span>
                <p className="font-bold text-[#6222cc]">
                  {teamData?.Ticket_Level || ticket.Ticket_Level || '—'}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Team Lead</span>
                <p className="font-semibold">
                  {teamData?.Team_Lead?.Name || '—'}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Current Assignee</span>
                <p className="font-semibold">{currentAssigneeName}</p>
              </div>
            </div>

            {membersQuery.isLoading || membersQuery.isFetching ? (
              <div className="flex items-center gap-2 p-3 rounded-lg border text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                <span>Loading eligible team members...</span>
              </div>
            ) : membersQuery.isError ? (
              <div className="flex items-start gap-2 p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  {extractTicketApiError(
                    membersQuery.error,
                    'Unable to load eligible team members'
                  )}
                </span>
              </div>
            ) : (
              <div>
                <label className="block font-semibold mb-1">
                  Select Eligible Team Member *
                </label>
                <select
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  disabled={members.length === 0}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                  required
                >
                  <option value="">
                    {members.length === 0
                      ? 'No eligible team members in this team'
                      : 'Select Team Member'}
                  </option>
                  {members.map((m) => (
                    <option
                      key={m.id}
                      value={String(m.id)}
                      disabled={m.Is_Current_Assignee}
                    >
                      {m.Name} {m.Email ? `(${m.Email})` : ''}
                      {m.Is_Current_Assignee ? ' — Current Assignee' : ''}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  Allocating or reassigning within the same team preserves the current workflow step and escalation level.
                </p>
              </div>
            )}

            <div>
              <label className="block font-semibold mb-1">Remarks</label>
              <Textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                rows={2}
                placeholder="Reason for allocation or same-team reassignment..."
                className="text-xs"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isAllocating}
                className="text-xs h-9"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  isAllocating ||
                  !selectedMemberId ||
                  membersQuery.isError ||
                  membersQuery.isLoading
                }
                className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs h-9 font-semibold cursor-pointer"
              >
                {isAllocating
                  ? 'Saving...'
                  : isReassignment
                    ? 'Reassign Member'
                    : 'Allocate Member'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

