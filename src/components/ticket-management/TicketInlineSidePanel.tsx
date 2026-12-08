'use client';

import React from 'react';
import { Headphones, X, Eye, SquarePen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  CentralTicket,
  TicketPriority,
  TicketSlaStatus,
  TicketStatus,
} from './ticketTypes';
import { TICKET_PRODUCTS } from './ticketData';

export interface TicketFormState {
  subject: string;
  description: string;
  product: string;
  category: string;
  priority: TicketPriority;
  assignedTo: string;
  customerTenant: string;
  status: TicketStatus;
  slaStatus: TicketSlaStatus;
}

interface Props {
  mode: 'create' | 'edit' | 'view';
  entityLabel: string;
  categories: string[];
  agents: string[];
  formState: TicketFormState;
  setFormState: React.Dispatch<React.SetStateAction<TicketFormState>>;
  editingTicket: CentralTicket | null;
  viewingTicket: CentralTicket | null;
  onSave: (e: React.FormEvent) => void;
  onClose: () => void;
  onSwitchToEdit: (ticket: CentralTicket) => void;
  getPriorityBadgeClass: (p: TicketPriority) => string;
  getStatusBadgeClass: (s: TicketStatus) => string;
}

export function TicketInlineSidePanel({
  mode,
  entityLabel,
  categories,
  agents,
  formState,
  setFormState,
  editingTicket,
  viewingTicket,
  onSave,
  onClose,
  onSwitchToEdit,
  getPriorityBadgeClass,
  getStatusBadgeClass,
}: Props) {
  if (mode === 'view' && viewingTicket) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200/90 dark:border-slate-800 w-full overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-[#f3e8ff] dark:bg-purple-950/50 text-[#6222cc] rounded-lg">
              <Eye className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                {viewingTicket.ticketId}
              </h3>
              <p className="text-[11px] text-slate-500">
                {viewingTicket.customerTenant} • {viewingTicket.product}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-500">Status</span>
            <span
              className={cn(
                'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                getStatusBadgeClass(viewingTicket.status)
              )}
            >
              {viewingTicket.status}
            </span>
          </div>

          <div>
            <p className="font-semibold text-slate-500 mb-1">Subject</p>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {viewingTicket.subject}
            </p>
          </div>

          <div>
            <p className="font-semibold text-slate-500 mb-1">Description</p>
            <p className="text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3 leading-relaxed">
              {viewingTicket.description || 'No additional description provided.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <p className="text-slate-500">Category</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {viewingTicket.category}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Priority</p>
              <span
                className={cn(
                  'inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                  getPriorityBadgeClass(viewingTicket.priority)
                )}
              >
                {viewingTicket.priority}
              </span>
            </div>
            <div>
              <p className="text-slate-500">Assigned To</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {viewingTicket.assignedTo}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Updated On</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {viewingTicket.updatedDate}, {viewingTicket.updatedTime}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="text-xs h-9 cursor-pointer"
            >
              Close
            </Button>
            <Button
              type="button"
              onClick={() => onSwitchToEdit(viewingTicket)}
              className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs h-9 gap-1.5 cursor-pointer"
            >
              <SquarePen className="h-3.5 w-3.5" />
              Edit Ticket
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200/90 dark:border-slate-800 w-full overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-[#f3e8ff] dark:bg-purple-950/50 text-[#6222cc] rounded-lg">
            <Headphones className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">
              {editingTicket ? `Edit Ticket (${editingTicket.ticketId})` : 'Create Ticket'}
            </h3>
            <p className="text-xs text-slate-500">
              {editingTicket
                ? 'Update ticket details, assignment and status'
                : 'Add a new support ticket'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={onSave} className="p-5 space-y-3.5 text-xs">
        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Subject <span className="text-rose-500">*</span>
          </label>
          <Input
            value={formState.subject}
            onChange={(e) => setFormState((s) => ({ ...s, subject: e.target.value }))}
            placeholder="Enter ticket subject"
            className="h-9 text-xs"
            required
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {entityLabel} <span className="text-rose-500">*</span>
          </label>
          <Input
            value={formState.customerTenant}
            onChange={(e) => setFormState((s) => ({ ...s, customerTenant: e.target.value }))}
            placeholder={`Enter ${entityLabel.toLowerCase()} name`}
            className="h-9 text-xs"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Product
            </label>
            <select
              value={formState.product}
              onChange={(e) => setFormState((s) => ({ ...s, product: e.target.value }))}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200"
            >
              {TICKET_PRODUCTS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Category
            </label>
            <select
              value={formState.category}
              onChange={(e) => setFormState((s) => ({ ...s, category: e.target.value }))}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Priority
            </label>
            <select
              value={formState.priority}
              onChange={(e) =>
                setFormState((s) => ({ ...s, priority: e.target.value as TicketPriority }))
              }
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Status
            </label>
            <select
              value={formState.status}
              onChange={(e) =>
                setFormState((s) => ({ ...s, status: e.target.value as TicketStatus }))
              }
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="On Hold">On Hold</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Assigned To
            </label>
            <select
              value={formState.assignedTo}
              onChange={(e) => setFormState((s) => ({ ...s, assignedTo: e.target.value }))}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200"
            >
              {agents.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              SLA Health
            </label>
            <select
              value={formState.slaStatus}
              onChange={(e) =>
                setFormState((s) => ({ ...s, slaStatus: e.target.value as TicketSlaStatus }))
              }
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="on_track">On Track</option>
              <option value="at_risk">At Risk</option>
              <option value="breached">Breached</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Description
          </label>
          <textarea
            rows={3}
            value={formState.description}
            onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
            placeholder="Describe the issue or request..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs outline-hidden focus:ring-2 focus:ring-[#6222cc]"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="text-xs h-9 cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs h-9 cursor-pointer"
          >
            {editingTicket ? 'Save Changes' : 'Create & Save'}
          </Button>
        </div>
      </form>
    </div>
  );
}
