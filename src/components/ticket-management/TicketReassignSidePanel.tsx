'use client';

import React from 'react';
import { Loader2, Save, UserCog, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  TicketManagementRecord,
  TicketUserOption,
  resolveUserDisplayName,
} from '@/service/api/ticketManagementApi';
import {
  TICKET_LEVEL_OPTIONS,
  TICKET_PRIORITY_OPTIONS,
  TICKET_STATUS_OPTIONS,
} from './CustomerSupportSidePanel';

export interface TicketReassignFormState {
  Assigned_To: string;
  Assigned_Person: string;
  Backup_Assigned_To: string;
  Team: string;
  Ticket_Level: string;
  Priority: string;
  Ticket_Status: string;
  SLA: string;
  Due_Date: string;
  Remarks: string;
}

interface TicketReassignSidePanelProps {
  ticket: TicketManagementRecord;
  formState: TicketReassignFormState;
  setFormState: React.Dispatch<React.SetStateAction<TicketReassignFormState>>;
  users: TicketUserOption[];
  isSaving: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  getPriorityBadgeClass: (priority: string) => string;
  getStatusBadgeClass: (status: string) => string;
}

export function TicketReassignSidePanel({
  ticket,
  formState,
  setFormState,
  users,
  isSaving,
  onSubmit,
  onClose,
  getPriorityBadgeClass,
  getStatusBadgeClass,
}: TicketReassignSidePanelProps) {
  const selectClass =
    'w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-100';

  const currentAssigneeDisplay = resolveUserDisplayName(
    ticket.Assigned_To,
    ticket.Assigned_Person
  );
  const currentBackupDisplay = resolveUserDisplayName(
    ticket.Backup_Assigned_To ?? ticket.Backup_Assigned_To_id,
    undefined
  );

  return (
    <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-sm overflow-hidden sticky top-4">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-950/50">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <UserCog className="h-4 w-4 text-[#6222cc] shrink-0" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              Reassign &amp; Escalate ({ticket.TicketManagement_Id || `#${ticket.id}`})
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
            Updates assignment and escalation fields via PATCH
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          title="Close Panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={onSubmit} className="p-5 space-y-3.5 text-xs max-h-[calc(100vh-12rem)] overflow-y-auto">
        <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-bold text-[#6222cc]">
              {ticket.TicketManagement_Id || `#${ticket.id}`}
            </span>
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  'px-2 py-0.5 rounded-full text-[11px] font-semibold',
                  getPriorityBadgeClass(ticket.Priority)
                )}
              >
                {ticket.Priority}
              </span>
              <span
                className={cn(
                  'px-2 py-0.5 rounded-full text-[11px] font-semibold',
                  getStatusBadgeClass(ticket.Ticket_Status || 'New')
                )}
              >
                {ticket.Ticket_Status || 'New'}
              </span>
            </div>
          </div>
          <p className="font-semibold text-slate-900 dark:text-slate-100 leading-snug">
            {ticket.Subject || 'Untitled Ticket'}
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500 pt-1">
            <span>
              Current: <strong className="text-slate-700 dark:text-slate-200">{currentAssigneeDisplay}</strong>
            </span>
            <span>
              Backup: <strong className="text-slate-700 dark:text-slate-200">{currentBackupDisplay}</strong>
            </span>
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
            Primary Assignee (Assigned_To)
          </label>
          <select
            value={formState.Assigned_To}
            onChange={(e) => {
              const idStr = e.target.value;
              const picked = users.find((u) => String(u.id) === idStr);
              setFormState((prev) => ({
                ...prev,
                Assigned_To: idStr,
                Assigned_Person: picked ? picked.name : '',
              }));
            }}
            className={selectClass}
          >
            <option value="">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={String(u.id)}>
                {u.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
            Assigned Person Display Name
          </label>
          <Input
            value={formState.Assigned_Person}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, Assigned_Person: e.target.value }))
            }
            placeholder="Assignee display name"
            className="h-9 text-xs"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
            Backup Assignee (Backup_Assigned_To)
          </label>
          <select
            value={formState.Backup_Assigned_To}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, Backup_Assigned_To: e.target.value }))
            }
            className={selectClass}
          >
            <option value="">None</option>
            {users.map((u) => (
              <option key={u.id} value={String(u.id)}>
                {u.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Team / Queue
            </label>
            <Input
              value={formState.Team}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, Team: e.target.value }))
              }
              placeholder="e.g. L2 Technical"
              className="h-9 text-xs"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Escalation Level
            </label>
            <select
              value={formState.Ticket_Level}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, Ticket_Level: e.target.value }))
              }
              className={selectClass}
            >
              {TICKET_LEVEL_OPTIONS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
              <option value="L0">L0</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Priority
            </label>
            <select
              value={formState.Priority}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, Priority: e.target.value }))
              }
              className={selectClass}
            >
              {TICKET_PRIORITY_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Status
            </label>
            <select
              value={formState.Ticket_Status}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, Ticket_Status: e.target.value }))
              }
              className={selectClass}
            >
              {TICKET_STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
              SLA Target
            </label>
            <Input
              value={formState.SLA}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, SLA: e.target.value }))
              }
              placeholder="e.g. 4 Hours"
              className="h-9 text-xs"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Due Date
            </label>
            <Input
              type="date"
              value={formState.Due_Date}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, Due_Date: e.target.value }))
              }
              className="h-9 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
            Reassignment / Escalation Remarks
          </label>
          <textarea
            rows={3}
            value={formState.Remarks}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, Remarks: e.target.value }))
            }
            placeholder="Reason for reassignment or escalation..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs text-slate-800 dark:text-slate-100 resize-y"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSaving}
            className="h-9 px-3.5 text-xs cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white h-9 px-4 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>Save Assignment</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
