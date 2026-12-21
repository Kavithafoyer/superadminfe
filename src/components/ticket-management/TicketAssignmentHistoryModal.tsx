'use client';

import React from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  History,
  Loader2,
  AlertCircle,
  ArrowRight,
  User,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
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
import { useGetTicketAssignmentHistoryQuery } from '@/service/api/ticketAssignmentApi';
import { formatTicketDateCell, getTicketStatusBadgeClass } from './ticketUiHelpers';

interface TicketAssignmentHistoryModalProps {
  ticket: TicketManagementRecord | null;
  open: boolean;
  onClose: () => void;
}

function getActionBadgeStyle(action: string): string {
  switch (action) {
    case 'Assigned':
      return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300';
    case 'Allocated':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300';
    case 'Reassigned':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300';
    case 'Escalated':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
    default:
      return 'bg-slate-100 text-slate-700';
  }
}

export function TicketAssignmentHistoryModal({
  ticket,
  open,
  onClose,
}: TicketAssignmentHistoryModalProps) {
  const historyQuery = useGetTicketAssignmentHistoryQuery(
    open && ticket ? { Ticket_Id: ticket.id } : skipToken
  );

  const data = historyQuery.data;
  const current = data?.Current_Assignment;
  const summary = data?.Summary;
  const events = data?.results || [];

  const currentTeam = current?.Team ?? ticket?.Team ?? '—';
  const currentAssignee =
    current?.Assigned_Person ??
    resolveUserDisplayName(ticket?.Assigned_To, ticket?.Assigned_Person);
  const currentStatus =
    data?.Ticket_Status ?? current?.Ticket_Status ?? ticket?.Ticket_Status ?? 'New';

  return (
    <Dialog open={open && Boolean(ticket)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center justify-between gap-2 pr-6">
            <span className="flex items-center gap-2">
              <History className="h-4 w-4 text-[#6222cc]" />
              <span>
                Assignment &amp; Escalation History —{' '}
                {data?.TicketManagement_Id || ticket?.TicketManagement_Id || `#${ticket?.id}`}
              </span>
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => historyQuery.refetch()}
              disabled={historyQuery.isFetching}
              className="h-7 px-2 text-[11px] cursor-pointer"
            >
              <RefreshCw
                className={cn('h-3 w-3 mr-1', historyQuery.isFetching && 'animate-spin')}
              />
              Refresh
            </Button>
          </DialogTitle>
        </DialogHeader>

        {ticket && (
          <div className="space-y-4 text-xs">
            {/* Current Summary */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <span className="text-slate-500">Ticket Status</span>
                <div className="mt-0.5">
                  <span
                    className={cn(
                      'px-2 py-0.5 rounded-full text-[11px] font-semibold',
                      getTicketStatusBadgeClass(currentStatus)
                    )}
                  >
                    {currentStatus}
                  </span>
                </div>
              </div>
              <div>
                <span className="text-slate-500">Current Team</span>
                <p className="font-semibold mt-0.5">
                  {currentTeam}
                  {current?.Ticket_Level || ticket.Ticket_Level
                    ? ` (${current?.Ticket_Level || ticket.Ticket_Level})`
                    : ''}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Current Team Lead</span>
                <p className="font-semibold mt-0.5">
                  {current?.Team_Lead ? `User #${current.Team_Lead}` : '—'}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Current Assignee</span>
                <p className="font-semibold mt-0.5">{currentAssignee || 'Unassigned'}</p>
              </div>
            </div>

            {/* Action Counts */}
            {summary && (
              <div className="grid grid-cols-5 gap-2 text-center">
                {[
                  { label: 'Total', val: summary.Total_Actions },
                  { label: 'Assigned', val: summary.Assigned_Count },
                  { label: 'Allocated', val: summary.Allocated_Count },
                  { label: 'Reassigned', val: summary.Reassigned_Count },
                  { label: 'Escalated', val: summary.Escalated_Count },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 py-2 px-1.5"
                  >
                    <div className="text-base font-bold text-[#6222cc]">{c.val}</div>
                    <div className="text-[11px] text-slate-500">{c.label}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Timeline */}
            {historyQuery.isLoading ? (
              <div className="flex items-center justify-center gap-2 p-8 text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                <span>Loading assignment history...</span>
              </div>
            ) : historyQuery.isError ? (
              <div className="flex items-start gap-2 p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  {extractTicketApiError(
                    historyQuery.error,
                    'Unable to load assignment history'
                  )}
                </span>
              </div>
            ) : events.length === 0 ? (
              <div className="p-8 text-center rounded-lg border border-dashed text-slate-400">
                No assignment or escalation history recorded yet.
              </div>
            ) : (
              <div className="space-y-3 relative pl-4 border-l-2 border-purple-200 dark:border-purple-900 ml-2">
                {events.map((ev, idx) => {
                  const dt = formatTicketDateCell(ev.Action_Date);
                  const prevTeam =
                    ev.From_Team_Name ||
                    ev.From_WorkflowStep_Details?.Team_Name ||
                    null;
                  const prevLevel =
                    ev.From_Ticket_Level ||
                    ev.From_WorkflowStep_Details?.Ticket_Level ||
                    null;
                  const nextTeam =
                    ev.To_Team_Name ||
                    ev.Team_Name ||
                    ev.To_WorkflowStep_Details?.Team_Name ||
                    null;
                  const nextLevel =
                    ev.To_Ticket_Level ||
                    ev.Ticket_Level ||
                    ev.To_WorkflowStep_Details?.Ticket_Level ||
                    null;

                  return (
                    <div
                      key={`${ev.Action}-${ev.Action_Date || idx}`}
                      className="relative rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-2xs"
                    >
                      <span className="absolute -left-[21px] top-4 w-2.5 h-2.5 rounded-full bg-[#6222cc] ring-4 ring-white dark:ring-slate-950" />
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-full text-[11px] font-bold',
                              getActionBadgeStyle(ev.Action)
                            )}
                          >
                            {ev.Action}
                          </span>
                          {ev.Escalation_Mode && (
                            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-medium">
                              {ev.Escalation_Mode}
                            </span>
                          )}
                          {ev.EscalationRule_Name && (
                            <span className="text-[11px] text-slate-500">
                              • {ev.EscalationRule_Name}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-slate-500">
                          <Clock className="h-3 w-3" />
                          <span>
                            {dt.date} {dt.time}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <User className="h-3 w-3 text-slate-400 shrink-0" />
                          <span className="text-slate-500">Assignee:</span>
                          <span className="font-medium">
                            {ev.From_User_Name || 'Unassigned'}
                          </span>
                          <ArrowRight className="h-3 w-3 text-slate-400" />
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {ev.To_User_Name || (ev.To_User ? `User #${ev.To_User}` : '—')}
                          </span>
                        </div>

                        {(prevTeam || nextTeam) && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-slate-500">Team:</span>
                            {prevTeam && (
                              <>
                                <span className="font-medium">
                                  {prevTeam}
                                  {prevLevel ? ` (${prevLevel})` : ''}
                                </span>
                                <ArrowRight className="h-3 w-3 text-slate-400" />
                              </>
                            )}
                            <span className="font-bold text-[#6222cc]">
                              {nextTeam || '—'}
                              {nextLevel ? ` (${nextLevel})` : ''}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span>
                          Performed by:{' '}
                          <strong className="text-slate-700 dark:text-slate-200">
                            {ev.Action_By_Name ||
                              (ev.Action_By ? `User #${ev.Action_By}` : 'System')}
                          </strong>
                        </span>
                      </div>

                      {ev.Remarks && (
                        <div className="mt-2 p-2 rounded bg-slate-50 dark:bg-slate-950/50 text-slate-700 dark:text-slate-300 border border-slate-100 dark:border-slate-800">
                          {ev.Remarks}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} className="text-xs h-8">
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

