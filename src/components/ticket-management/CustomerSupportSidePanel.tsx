'use client';

import React, { useRef, useState } from 'react';
import {
  Headphones,
  X,
  Eye,
  SquarePen,
  Loader2,
  Paperclip,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Calendar,
  Clock,
  User,
  Building2,
  FileText,
  History,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  TicketAccountOption,
  TicketManagementRecord,
  TicketModuleOption,
  TicketOrganizationOption,
  TicketPartnerOption,
  TicketUserOption,
  extractTicketFileName,
  fileToBase64Payload,
  resolveOrganizationDisplayName,
  resolveTicketFileUrl,
  resolveUserDisplayName,
} from '@/service/api/ticketManagementApi';
import { toast } from 'sonner';

export interface CustomerTicketFormState {
  Organization_Id: string;
  Product_Id: string;
  Product_Name: string;
  Partner_Id: string;
  Partner_Name: string;
  Customer_Name: string;
  Subject: string;
  Related_Module: string;
  Ticket_Description: string;
  Priority: string;
  Ticket_Status: string;
  Type_Name: string;
  Category: string;
  Sub_Category: string;
  Ticket_Level: string;
  Impact: string;
  Urgency: string;
  Source: string;
  Name: string;
  Mail_Id: string;
  Requester_Phone: string;
  Requester_Department: string;
  Requester_Location: string;
  Order_Number: string;
  Instance: string;
  Team: string;
  SLA: string;
  Assigned_To: string;
  Assigned_Person: string;
  Backup_Assigned_To: string;
  Due_Date: string;
  Start_Date: string;
  Completion_Date: string;
  Estimation_Hours: string;
  Completion_Hours: string;
  Closed_Hours: string;
  Remarks: string;
  File: string;
  File_Name: string;
  existingFileUrl: string;
}

export const TICKET_PRIORITY_OPTIONS = [
  'P0-Critical',
  'P1-High',
  'P2-Medium',
  'P3-Low',
] as const;

export const TICKET_STATUS_OPTIONS = [
  'New',
  'Open',
  'In Progress',
  'Pending',
  'Testing',
  'Fixed',
  'Closed',
  'Escalated',
  'Reopen',
] as const;

export const TICKET_LEVEL_OPTIONS = ['L1', 'L2', 'L3'] as const;
export const TICKET_IMPACT_URGENCY_OPTIONS = ['Critical', 'High', 'Medium', 'Low'] as const;
export const TICKET_SOURCE_OPTIONS = ['Portal', 'Email', 'Phone', 'Chat', 'Internal'] as const;
export const TICKET_TYPE_OPTIONS = ['Customer', 'Partner'] as const;

interface Props {
  mode: 'create' | 'edit' | 'view';
  entityLabel?: string;
  showTypeSelector?: boolean;
  formState: CustomerTicketFormState;
  setFormState: React.Dispatch<React.SetStateAction<CustomerTicketFormState>>;
  editingTicket: TicketManagementRecord | null;
  viewingTicket: TicketManagementRecord | null;
  isLoadingDetail?: boolean;
  detailError?: string | null;
  isSaving?: boolean;
  users: TicketUserOption[];
  accounts: TicketAccountOption[];
  partners?: TicketPartnerOption[];
  organizations: TicketOrganizationOption[];
  modules: TicketModuleOption[];
  onSave: (e: React.FormEvent) => void;
  onClose: () => void;
  onSwitchToEdit: (ticket: TicketManagementRecord) => void;
  onOpenHistory?: (ticket: TicketManagementRecord) => void;
  hideEditButton?: boolean;
  getPriorityBadgeClass: (priority: string) => string;
  getStatusBadgeClass: (status: string) => string;
}

function formatDisplayDateTime(value?: string | null): string {
  if (!value) return '—';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return value;
  return dt.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function CustomerSupportSidePanel({
  mode,
  entityLabel = 'Customer',
  showTypeSelector = false,
  formState,
  setFormState,
  editingTicket,
  viewingTicket,
  isLoadingDetail = false,
  detailError = null,
  isSaving = false,
  users,
  accounts,
  partners = [],
  organizations,
  modules,
  onSave,
  onClose,
  onSwitchToEdit,
  onOpenHistory,
  hideEditButton = false,
  getPriorityBadgeClass,
  getStatusBadgeClass,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showRequesterSection, setShowRequesterSection] = useState(true);
  const [showAssignmentSection, setShowAssignmentSection] = useState(true);
  const [showScheduleSection, setShowScheduleSection] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Attachment size must be under 10 MB');
      e.target.value = '';
      return;
    }
    try {
      const { File, File_Name } = await fileToBase64Payload(file);
      setFormState((prev) => ({ ...prev, File, File_Name }));
      toast.success(`Attached "${File_Name}"`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to attach file');
    }
  };

  const isPartnerContext =
    formState.Type_Name === 'Partner' || entityLabel === 'Partner';

  const handleSelectEntityName = (nameVal: string) => {
    if (isPartnerContext) {
      const matchedPartner = partners.find((p) => p.name === nameVal);
      setFormState((prev) => ({
        ...prev,
        Name: nameVal,
        Partner_Name: nameVal,
        Customer_Name: '',
        Partner_Id: matchedPartner ? String(matchedPartner.id) : '',
        Mail_Id: matchedPartner?.email || prev.Mail_Id,
        Requester_Phone: matchedPartner?.phone || prev.Requester_Phone,
        Requester_Location: matchedPartner?.location || prev.Requester_Location,
      }));
      return;
    }
    const matchedAcc = accounts.find((a) => a.Organization_Name === nameVal);
    setFormState((prev) => ({
      ...prev,
      Name: nameVal,
      Customer_Name: nameVal,
      Partner_Name: '',
      Partner_Id: '',
      Mail_Id: matchedAcc?.Mail || prev.Mail_Id,
      Requester_Phone: matchedAcc?.Phone_Number || prev.Requester_Phone,
      Requester_Location: matchedAcc?.Location || matchedAcc?.City || prev.Requester_Location,
    }));
  };

  const handleSelectProduct = (productIdStr: string) => {
    const matched = modules.find((m) => String(m.id) === productIdStr);
    setFormState((prev) => ({
      ...prev,
      Product_Id: productIdStr,
      Product_Name: matched ? matched.name : '',
      Related_Module:
        matched && !prev.Related_Module.trim() ? matched.name : prev.Related_Module,
    }));
  };

  const handleSelectAssignee = (userIdStr: string) => {
    const matched = users.find((u) => String(u.id) === userIdStr);
    setFormState((prev) => ({
      ...prev,
      Assigned_To: userIdStr,
      Assigned_Person: matched ? matched.name : prev.Assigned_Person,
    }));
  };

  if (mode === 'view' && viewingTicket) {
    const ticket = viewingTicket;
    const assignedName = resolveUserDisplayName(ticket.Assigned_To, ticket.Assigned_Person);
    const backupName = ticket.Backup_Assigned_To
      ? resolveUserDisplayName(ticket.Backup_Assigned_To)
      : '—';
    const createdByName = ticket.Created_By
      ? resolveUserDisplayName(ticket.Created_By)
      : '—';
    const customerName =
      ticket.Name || resolveOrganizationDisplayName(ticket.Organization_Id);

    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200/90 dark:border-slate-800 w-full overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-[#f3e8ff] dark:bg-purple-950/50 text-[#6222cc] rounded-lg shrink-0">
              <Eye className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate">
                {ticket.TicketManagement_Id || `#${ticket.id}`}
              </h3>
              <p className="text-[11px] text-slate-500 truncate">
                {customerName} • {ticket.Related_Module || 'General'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
          {isLoadingDetail && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-purple-50/70 dark:bg-purple-950/30 text-[#6222cc] text-[11px] font-medium">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Refreshing latest ticket details...</span>
            </div>
          )}

          {detailError && (
            <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-[11px]">
              <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
              <span>{detailError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={cn(
                'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                getStatusBadgeClass(ticket.Ticket_Status || 'New')
              )}
            >
              {ticket.Ticket_Status || 'New'}
            </span>
            <span
              className={cn(
                'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                getPriorityBadgeClass(ticket.Priority || 'P2-Medium')
              )}
            >
              {ticket.Priority || 'P2-Medium'}
            </span>
          </div>

          <div>
            <p className="font-semibold text-slate-500 mb-1">Subject</p>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {ticket.Subject || 'No Subject'}
            </p>
          </div>

          <div>
            <p className="font-semibold text-slate-500 mb-1">Description</p>
            <p className="text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3 leading-relaxed whitespace-pre-wrap">
              {ticket.Ticket_Description || 'No description provided.'}
            </p>
          </div>

          {/* Classification & Routing */}
          <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-slate-500">Product</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {ticket.Product_Name ||
                  (typeof ticket.Product_Id === 'object' && ticket.Product_Id
                    ? ticket.Product_Id.Product_Name || ticket.Product_Id.name || '—'
                    : ticket.Product_Id
                      ? `#${ticket.Product_Id}`
                      : '—')}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Related Module</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {ticket.Related_Module || '—'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Category</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {ticket.Category || '—'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Type / Source / Level</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {[ticket.Type_Name, ticket.Source, ticket.Ticket_Level].filter(Boolean).join(' • ') || '—'}
              </p>
            </div>
          </div>

          {/* Requester Details */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-slate-500 flex items-center gap-1">
                <Building2 className="h-3 w-3" /> {entityLabel}
              </p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {customerName}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Requester Email</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 break-all">
                {ticket.Mail_Id || '—'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Phone</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {ticket.Requester_Phone || '—'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Dept / Location</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {[ticket.Requester_Department, ticket.Requester_Location].filter(Boolean).join(', ') || '—'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Order No.</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {ticket.Order_Number || '—'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Instance</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {ticket.Instance || '—'}
              </p>
            </div>
          </div>

          {/* Ownership & SLA */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-slate-500 flex items-center gap-1">
                <User className="h-3 w-3" /> Assigned To
              </p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {assignedName}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Backup Assignee</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {backupName}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Team</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {ticket.Team || '—'}
                {ticket.Workflow_Name ? ` (${ticket.Workflow_Name})` : ''}
              </p>
            </div>
            <div>
              <p className="text-slate-500 flex items-center gap-1">
                <Clock className="h-3 w-3" /> SLA
              </p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {ticket.SLA || '—'}
              </p>
            </div>
            <div>
              <p className="text-slate-500 flex items-center gap-1">
                <Calendar className="h-3 w-3" /> SLA / Due Date
              </p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {ticket.SLA_Due_Date
                  ? formatDisplayDateTime(ticket.SLA_Due_Date)
                  : ticket.Due_Date || '—'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Est. / Comp. / Closed Hrs</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {`${ticket.Estimation_Hours ?? '0.00'} / ${ticket.Completion_Hours ?? '0.00'} / ${ticket.Closed_Hours ?? '0.00'}`}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Created By</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {createdByName}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Updated On</p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {formatDisplayDateTime(ticket.Updated_Date || ticket.updated_at || ticket.Created_Date || ticket.created_at)}
              </p>
            </div>
          </div>

          {ticket.Remarks && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="font-semibold text-slate-500 mb-1">Remarks</p>
              <p className="text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 rounded-lg p-2.5">
                {ticket.Remarks}
              </p>
            </div>
          )}

          {(ticket.File_Name || ticket.File) && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="font-semibold text-slate-500 mb-1">Attachment</p>
              <div className="flex items-center justify-between gap-2 bg-purple-50/50 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900 rounded-lg px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 text-[#6222cc] shrink-0" />
                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                    {extractTicketFileName(ticket.File, ticket.File_Name)}
                  </span>
                </div>
                {resolveTicketFileUrl(ticket.File) && (
                  <a
                    href={resolveTicketFileUrl(ticket.File) || undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-semibold text-[#6222cc] hover:underline shrink-0"
                  >
                    Open
                  </a>
                )}
              </div>
            </div>
          )}

          {Array.isArray(ticket.Attachment) && ticket.Attachment.length > 0 && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="font-semibold text-slate-500 mb-1">Linked Attachments</p>
              <div className="space-y-1.5">
                {ticket.Attachment.map((att: any, idx: number) => {
                  const attPath = typeof att === 'object' ? att?.File || att?.Urls : null;
                  const attName =
                    typeof att === 'object'
                      ? att?.FileName || extractTicketFileName(attPath)
                      : `File #${att}`;
                  const attUrl = resolveTicketFileUrl(attPath);
                  return (
                    <div
                      key={String(att?.id ?? idx)}
                      className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5"
                    >
                      <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                        {attName}
                      </span>
                      {attUrl && (
                        <a
                          href={attUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-semibold text-[#6222cc] hover:underline shrink-0"
                        >
                          Open
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
            {onOpenHistory && (
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenHistory(ticket)}
                className="text-xs h-9 gap-1.5 border-[#6222cc]/40 text-[#6222cc] hover:bg-purple-50 cursor-pointer mr-auto"
              >
                <History className="h-3.5 w-3.5" />
                Assignment History
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="text-xs h-9 cursor-pointer"
            >
              Close
            </Button>
            {!hideEditButton && (
              <Button
                type="button"
                onClick={() => onSwitchToEdit(ticket)}
                className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs h-9 gap-1.5 cursor-pointer"
              >
                <SquarePen className="h-3.5 w-3.5" />
                Edit Ticket
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200/90 dark:border-slate-800 w-full overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 bg-[#f3e8ff] dark:bg-purple-950/50 text-[#6222cc] rounded-lg shrink-0">
            <Headphones className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base truncate">
              {editingTicket
                ? `Edit Ticket (${editingTicket.TicketManagement_Id || `#${editingTicket.id}`})`
                : 'Create Ticket'}
            </h3>
            <p className="text-xs text-slate-500">
              {editingTicket
                ? 'Update ticket details, assignment and status'
                : `Create a new ${entityLabel.toLowerCase()} support ticket`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={onSave} className="p-5 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
        {isLoadingDetail && editingTicket && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-purple-50/70 dark:bg-purple-950/30 text-[#6222cc] text-[11px] font-medium">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Loading full ticket record...</span>
          </div>
        )}

        {/* Section 1: Core Ticket Fields */}
        <div className="space-y-3">
          {showTypeSelector && (
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Ticket Type
              </label>
              <select
                value={formState.Type_Name}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    Type_Name: e.target.value,
                    Partner_Id: e.target.value === 'Partner' ? s.Partner_Id : '',
                  }))
                }
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200"
              >
                {TICKET_TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Subject
            </label>
            <Input
              value={formState.Subject}
              onChange={(e) => setFormState((s) => ({ ...s, Subject: e.target.value }))}
              placeholder="e.g. Unable to export invoice PDF"
              className="h-9 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Priority <span className="text-rose-500">*</span>
              </label>
              <select
                value={formState.Priority}
                onChange={(e) => setFormState((s) => ({ ...s, Priority: e.target.value }))}
                required
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200"
              >
                {TICKET_PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Ticket Status
              </label>
              <select
                value={formState.Ticket_Status}
                onChange={(e) => setFormState((s) => ({ ...s, Ticket_Status: e.target.value }))}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200"
              >
                {TICKET_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Ticket Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={formState.Ticket_Description}
              onChange={(e) =>
                setFormState((s) => ({ ...s, Ticket_Description: e.target.value }))
              }
              placeholder="Describe the customer issue in detail..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs outline-hidden focus:ring-2 focus:ring-[#6222cc]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Organization <span className="text-rose-500">*</span>
              </label>
              {organizations.length > 0 ? (
                <select
                  value={formState.Organization_Id}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, Organization_Id: e.target.value }))
                  }
                  required
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200"
                >
                  <option value="">Select Organization</option>
                  {organizations.map((org) => (
                    <option key={org.id} value={String(org.id)}>
                      {org.name}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  type="number"
                  min={1}
                  required
                  value={formState.Organization_Id}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, Organization_Id: e.target.value }))
                  }
                  placeholder="Organization ID"
                  className="h-9 text-xs"
                />
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Product
              </label>
              <select
                value={formState.Product_Id}
                onChange={(e) => handleSelectProduct(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="">Select Product</option>
                {modules.map((m) => (
                  <option key={String(m.id)} value={String(m.id)}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <Input
                list="ticket-categories-list"
                value={formState.Category}
                onChange={(e) => setFormState((s) => ({ ...s, Category: e.target.value }))}
                placeholder="e.g. Technical Issue, Billing"
                className="h-9 text-xs"
              />
              <datalist id="ticket-categories-list">
                <option value="Technical Issue" />
                <option value="Billing" />
                <option value="Account Access" />
                <option value="Integration" />
                <option value="Feature Request" />
              </datalist>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Related Module
              </label>
              <Input
                list="ticket-related-modules-list"
                value={formState.Related_Module}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, Related_Module: e.target.value }))
                }
                placeholder="e.g. Billing / Invoices"
                className="h-9 text-xs"
              />
              <datalist id="ticket-related-modules-list">
                {modules.map((m) => (
                  <option key={String(m.id)} value={m.name} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Attachment (Optional)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileChange}
              className="hidden"
            />
            {editingTicket && formState.existingFileUrl && !formState.File && (
              <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-purple-100 dark:border-purple-900 bg-purple-50/40 dark:bg-purple-950/20 px-3 py-1.5 text-[11px]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <FileText className="h-3.5 w-3.5 text-[#6222cc] shrink-0" />
                  <span className="truncate text-slate-700 dark:text-slate-200 font-medium">
                    Current: {extractTicketFileName(formState.existingFileUrl)}
                  </span>
                </div>
                {resolveTicketFileUrl(formState.existingFileUrl) && (
                  <a
                    href={resolveTicketFileUrl(formState.existingFileUrl) || undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[#6222cc] hover:underline shrink-0"
                  >
                    Open
                  </a>
                )}
              </div>
            )}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="h-9 text-xs gap-1.5 cursor-pointer"
              >
                <Paperclip className="h-3.5 w-3.5" />
                <span>
                  {formState.File_Name
                    ? 'Change File'
                    : formState.existingFileUrl
                      ? 'Replace File'
                      : 'Attach File'}
                </span>
              </Button>
              {formState.File_Name && (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 truncate flex-1">
                  <span className="truncate font-medium text-[#6222cc]">
                    {formState.File_Name}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFormState((s) => ({ ...s, File: '', File_Name: '' }));
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="text-rose-500 hover:text-rose-700 cursor-pointer shrink-0"
                    title="Remove selected file"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section 2: Customer & Requester Info */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
          <button
            type="button"
            onClick={() => setShowRequesterSection((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 py-1 cursor-pointer"
          >
            <span>Customer &amp; Requester Details</span>
            {showRequesterSection ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {showRequesterSection && (
            <div className="mt-2.5 space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isPartnerContext ? 'Partner Name' : `${entityLabel} Name`}
                </label>
                <Input
                  list={isPartnerContext ? 'ticket-partners-list' : 'ticket-customer-accounts-list'}
                  value={formState.Name}
                  onChange={(e) => handleSelectEntityName(e.target.value)}
                  placeholder={
                    isPartnerContext
                      ? 'Select or enter partner name'
                      : `Select or enter ${entityLabel.toLowerCase()} name`
                  }
                  className="h-9 text-xs"
                />
                <datalist id="ticket-customer-accounts-list">
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.Organization_Name} />
                  ))}
                </datalist>
                <datalist id="ticket-partners-list">
                  {partners.map((p) => (
                    <option key={p.id} value={p.name} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Mail ID
                  </label>
                  <Input
                    type="email"
                    value={formState.Mail_Id}
                    onChange={(e) => setFormState((s) => ({ ...s, Mail_Id: e.target.value }))}
                    placeholder="support@company.com"
                    className="h-9 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Requester Phone
                  </label>
                  <Input
                    value={formState.Requester_Phone}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, Requester_Phone: e.target.value }))
                    }
                    placeholder="+91-9876543210"
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Section 3: Assignment, Severity & SLA */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
          <button
            type="button"
            onClick={() => setShowAssignmentSection((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 py-1 cursor-pointer"
          >
            <span>Assignment, Severity &amp; SLA</span>
            {showAssignmentSection ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {showAssignmentSection && (
            <div className="mt-2.5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Assigned To
                  </label>
                  <select
                    value={formState.Assigned_To}
                    onChange={(e) => handleSelectAssignee(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200"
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
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Backup Assignee
                  </label>
                  <select
                    value={formState.Backup_Assigned_To}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, Backup_Assigned_To: e.target.value }))
                    }
                    className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200"
                  >
                    <option value="">None</option>
                    {users.map((u) => (
                      <option key={u.id} value={String(u.id)}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Team
                  </label>
                  <Input
                    value={formState.Team}
                    onChange={(e) => setFormState((s) => ({ ...s, Team: e.target.value }))}
                    placeholder="e.g. Backend Support"
                    className="h-9 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    SLA Target
                  </label>
                  <Input
                    value={formState.SLA}
                    onChange={(e) => setFormState((s) => ({ ...s, SLA: e.target.value }))}
                    placeholder="e.g. 4 Hours"
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Level
                  </label>
                  <select
                    value={formState.Ticket_Level}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, Ticket_Level: e.target.value }))
                    }
                    className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs text-slate-800 dark:text-slate-200"
                  >
                    {TICKET_LEVEL_OPTIONS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Source
                  </label>
                  <select
                    value={formState.Source}
                    onChange={(e) => setFormState((s) => ({ ...s, Source: e.target.value }))}
                    className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs text-slate-800 dark:text-slate-200"
                  >
                    {TICKET_SOURCE_OPTIONS.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Due Date
                  </label>
                  <Input
                    type="date"
                    value={formState.Due_Date}
                    onChange={(e) => setFormState((s) => ({ ...s, Due_Date: e.target.value }))}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Section 4: Remarks & Optional Edit Effort Hours */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Remarks
            </label>
            <textarea
              rows={2}
              value={formState.Remarks}
              onChange={(e) => setFormState((s) => ({ ...s, Remarks: e.target.value }))}
              placeholder="Optional notes or escalation remarks..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs outline-hidden focus:ring-2 focus:ring-[#6222cc]"
            />
          </div>

          {editingTicket && (
            <>
              <button
                type="button"
                onClick={() => setShowScheduleSection((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 py-1 cursor-pointer"
              >
                <span>Effort Hours</span>
                {showScheduleSection ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </button>

              {showScheduleSection && (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Est. Hrs
                    </label>
                    <Input
                      type="number"
                      step="0.25"
                      min="0"
                      value={formState.Estimation_Hours}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, Estimation_Hours: e.target.value }))
                      }
                      placeholder="0.00"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Comp. Hrs
                    </label>
                    <Input
                      type="number"
                      step="0.25"
                      min="0"
                      value={formState.Completion_Hours}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, Completion_Hours: e.target.value }))
                      }
                      placeholder="0.00"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Closed Hrs
                    </label>
                    <Input
                      type="number"
                      step="0.25"
                      min="0"
                      value={formState.Closed_Hours}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, Closed_Hours: e.target.value }))
                      }
                      placeholder="0.00"
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSaving}
            className="text-xs h-9 cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs h-9 gap-1.5 cursor-pointer"
          >
            {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{editingTicket ? 'Save Changes' : 'Create Ticket'}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
