'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { skipToken } from '@reduxjs/toolkit/query';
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
  UserPlus,
  UserCog,
  ArrowUpRight,
  CheckCircle2,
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
  resolveFkId,
  resolveOrganizationDisplayName,
  resolveTicketFileUrl,
  resolveUserDisplayName,
  useGetTicketProductCustomersQuery,
  useGetTicketPartnersQuery,
  useUploadUserFileAndUrlMutation,
} from '@/service/api/ticketManagementApi';
import { useGetTicketAssignmentHistoryQuery } from '@/service/api/ticketAssignmentApi';
import { CUSTOMER_TICKET_CATEGORIES, formatCustomerTicketStatusLabel } from './ticketUiHelpers';
import { toast } from 'sonner';

export interface TicketAttachmentItem {
  id: number;
  FileName: string;
  File?: string;
}

export interface CustomerTicketFormState {
  Organization_Id: string;
  Tenant_Id: string;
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
  AttachmentItems: TicketAttachmentItem[];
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
  'Reopen',
] as const;

export const TICKET_LEVEL_OPTIONS = ['L1', 'L2', 'L3'] as const;
export const TICKET_IMPACT_OPTIONS = ['Multiple Users', 'Single User', 'Department', 'Organization-Wide', 'Critical', 'High', 'Medium', 'Low'] as const;
export const TICKET_URGENCY_OPTIONS = ['Critical', 'High', 'Medium', 'Low'] as const;
export const TICKET_IMPACT_URGENCY_OPTIONS = ['Critical', 'High', 'Medium', 'Low'] as const;
export const TICKET_SOURCE_OPTIONS = ['Manual', 'Portal', 'Email', 'Phone', 'Chat', 'API'] as const;
export const TICKET_TYPE_OPTIONS = ['Customer', 'Partner'] as const;

interface Props {
  mode: 'create' | 'edit' | 'view';
  customerSupportMode?: boolean;
  currentUserId?: number | null;
  currentOrgName?: string;
  isSuperAdmin?: boolean;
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
  onAssignTicket?: (ticket: TicketManagementRecord) => void;
  onAllocateTicket?: (ticket: TicketManagementRecord) => void;
  onEscalateTicket?: (ticket: TicketManagementRecord) => void;
  onQuickStatusChange?: (ticket: TicketManagementRecord, status: string) => void;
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
  customerSupportMode = false,
  currentUserId = null,
  currentOrgName = '',
  isSuperAdmin = false,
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
  onAssignTicket,
  onAllocateTicket,
  onEscalateTicket,
  onQuickStatusChange,
  hideEditButton = false,
  getPriorityBadgeClass,
  getStatusBadgeClass,
}: Props) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showRequesterSection, setShowRequesterSection] = useState(true);
  const [showAssignmentSection, setShowAssignmentSection] = useState(true);
  const [showScheduleSection, setShowScheduleSection] = useState(false);
  const [detailSection, setDetailSection] = useState<
    'overview' | 'assignment' | 'history' | 'attachments' | 'resolution'
  >('overview');

  const productCustomersQuery = useGetTicketProductCustomersQuery(
    customerSupportMode && mode !== 'view' && formState.Product_Id
      ? { Product_Id: formState.Product_Id }
      : skipToken
  );

  const productCustomers = useMemo(() => {
    return Array.isArray(productCustomersQuery.data) ? productCustomersQuery.data : [];
  }, [productCustomersQuery.data]);

  const assignmentHistoryQuery = useGetTicketAssignmentHistoryQuery(
    customerSupportMode && mode === 'view' && viewingTicket?.id
      ? { Ticket_Id: viewingTicket.id }
      : skipToken
  );

  const [uploadUserFile, { isLoading: isUploadingAttachments }] =
    useUploadUserFileAndUrlMutation();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const orgIdNum = Number(formState.Organization_Id);
    if (!Number.isFinite(orgIdNum) || orgIdNum <= 0) {
      toast.error('Organization is required before uploading attachments');
      e.target.value = '';
      return;
    }

    const uploadedItems: TicketAttachmentItem[] = [];
    for (const file of files) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`"${file.name}" exceeds the 10 MB size limit`);
        continue;
      }
      try {
        const { File, File_Name } = await fileToBase64Payload(file);
        const res = await uploadUserFile({
          Organization_Id: orgIdNum,
          FileName: File_Name,
          File,
          Description: `Ticket attachment: ${File_Name}`,
          ...(currentUserId ? { Created_By: currentUserId, Updated_By: currentUserId } : {}),
        }).unwrap();
        if (res?.id) {
          uploadedItems.push({
            id: Number(res.id),
            FileName: res.FileName || File_Name,
            File: res.File,
          });
        }
      } catch (err: any) {
        toast.error(
          err?.data?.Error ||
            err?.data?.FileName?.[0] ||
            err?.message ||
            `Failed to upload "${file.name}"`
        );
      }
    }

    if (uploadedItems.length > 0) {
      setFormState((prev) => {
        const existingIds = new Set((prev.AttachmentItems || []).map((a) => a.id));
        const nextItems = [
          ...(prev.AttachmentItems || []),
          ...uploadedItems.filter((item) => !existingIds.has(item.id)),
        ];
        return { ...prev, AttachmentItems: nextItems };
      });
      toast.success(
        uploadedItems.length === 1
          ? `Uploaded "${uploadedItems[0].FileName}"`
          : `Uploaded ${uploadedItems.length} attachments`
      );
    }
    e.target.value = '';
  };

  const handleRemoveAttachmentItem = (attachmentId: number) => {
    setFormState((prev) => ({
      ...prev,
      AttachmentItems: (prev.AttachmentItems || []).filter((a) => a.id !== attachmentId),
    }));
  };

  const isPartnerContext =
    formState.Type_Name === 'Partner' || entityLabel === 'Partner';

  const selectedProductObj = useMemo(
    () => modules.find((m) => String(m.id) === String(formState.Product_Id)),
    [modules, formState.Product_Id]
  );

  const productPartnersQuery = useGetTicketPartnersQuery(
    customerSupportMode && isPartnerContext && mode !== 'view' && formState.Product_Id
      ? {
          Product_Id: formState.Product_Id,
          product: selectedProductObj?.name || undefined,
        }
      : skipToken
  );

  const availablePartners = useMemo(() => {
    if (customerSupportMode && isPartnerContext) {
      return Array.isArray(productPartnersQuery.data)
        ? productPartnersQuery.data
        : [];
    }
    return partners;
  }, [customerSupportMode, isPartnerContext, productPartnersQuery.data, partners]);

  const handleSelectPartner = (partnerIdStr: string) => {
    const matched = availablePartners.find((p) => String(p.id) === partnerIdStr);
    setFormState((prev) => ({
      ...prev,
      Partner_Id: partnerIdStr,
      Partner_Name: matched ? matched.name : '',
      Customer_Name: '',
      Name: matched ? matched.name : '',
      Mail_Id: matched ? matched.email || '' : '',
      Requester_Phone: matched ? matched.phone || '' : '',
      Requester_Location: matched ? matched.location || '' : '',
    }));
  };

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

  const handleSelectOrganization = (orgIdStr: string) => {
    setFormState((prev) => ({
      ...prev,
      Organization_Id: orgIdStr,
      ...(customerSupportMode
        ? {
          Product_Id: '',
          Product_Name: '',
          Tenant_Id: '',
          Customer_Name: '',
          Name: '',
          Mail_Id: '',
          Requester_Phone: '',
        }
        : {}),
    }));
  };

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');

  const handleSelectProduct = (productIdStr: string) => {
    const matched = modules.find((m) => String(m.id) === productIdStr);
    setSelectedCustomerId('');
    setFormState((prev) => ({
      ...prev,
      Product_Id: productIdStr,
      Product_Name: matched ? matched.name : '',
      ...(customerSupportMode
        ? {
          Tenant_Id: '',
          Partner_Id: '',
          Partner_Name: '',
          Customer_Name: '',
          Name: '',
          Mail_Id: '',
          Requester_Phone: '',
        }
        : {
          Related_Module:
            matched && !prev.Related_Module.trim() ? matched.name : prev.Related_Module,
        }),
    }));
  };

  const handleSelectProductCustomer = (customerIdStr: string) => {
    setSelectedCustomerId(customerIdStr);
    const matched = productCustomers.find((c) => String(c.id) === customerIdStr);
    setFormState((prev) => ({
      ...prev,
      Tenant_Id: matched?.Tenant_Id ? String(matched.Tenant_Id) : '',
      Customer_Name: matched ? String(matched.Customer_Name || matched.Organization_Name || '') : '',
      Name: matched ? String(matched.Contact_Name || matched.Customer_Name || '') : '',
      Mail_Id: matched ? String(matched.Mail || '') : '',
      Requester_Phone: matched ? String(matched.Phone_Number || '') : '',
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

    if (customerSupportMode) {
      const assignedToId = resolveFkId(ticket.Assigned_To);
      const teamLeadId = resolveFkId(ticket.Team_Lead);
      const hasWorkflowStep = Boolean(ticket.Current_WorkflowStep);
      const isAssigned = Boolean(hasWorkflowStep || assignedToId);
      const isTeamLead = Boolean(currentUserId && teamLeadId && currentUserId === teamLeadId);
      const isAssignee = Boolean(currentUserId && assignedToId && currentUserId === assignedToId);
      const canUpdateWork = Boolean(assignedToId) && (isAssignee || isSuperAdmin);
      const canClose = (isTeamLead || isSuperAdmin) && ticket.Ticket_Status === 'Fixed';
      const historyRows = Array.isArray(assignmentHistoryQuery.data)
        ? assignmentHistoryQuery.data
        : [];
      const tenantObj =
        ticket.Tenant_Id && typeof ticket.Tenant_Id === 'object'
          ? (ticket.Tenant_Id as Record<string, any>)
          : null;
      const tenantDisplay =
        tenantObj?.account_name ||
        ticket.Customer_Name ||
        tenantObj?.tenant_name ||
        tenantObj?.Organization_Name ||
        '—';
      const tenantCode = tenantObj?.account_code || tenantObj?.tenant_code || '';
      const productDisplay =
        ticket.Product_Name ||
        (typeof ticket.Product_Id === 'object' && ticket.Product_Id
          ? ticket.Product_Id.Product_Name || ticket.Product_Id.name || '—'
          : ticket.Product_Id
            ? `#${ticket.Product_Id}`
            : '—');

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
                  {tenantDisplay} • {productDisplay}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="px-4 pt-2 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 overflow-x-auto bg-slate-50/60">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'assignment', label: 'Assignment' },
              { id: 'history', label: 'History' },
              { id: 'attachments', label: 'Attachments' },
              { id: 'resolution', label: 'Resolution' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setDetailSection(s.id as any)}
                className={cn(
                  'px-2.5 py-2 text-[11px] font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer',
                  detailSection === s.id
                    ? 'border-[#6222cc] text-[#6222cc]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                )}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="p-5 space-y-4 text-xs max-h-[70vh] overflow-y-auto">
            {isLoadingDetail && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-purple-50/70 text-[#6222cc] text-[11px] font-medium">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Refreshing latest ticket details...</span>
              </div>
            )}

            {detailError && (
              <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-rose-50 text-rose-700 text-[11px]">
                <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                <span>{detailError}</span>
              </div>
            )}

            {detailSection === 'overview' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold', getStatusBadgeClass(ticket.Ticket_Status || 'New'))}>
                    {formatCustomerTicketStatusLabel(ticket.Ticket_Status || 'New')}
                  </span>
                  <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold', getPriorityBadgeClass(ticket.Priority || 'P2-Medium'))}>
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

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  <div>
                    <p className="text-slate-500">Customer / Tenant</p>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {tenantDisplay}
                      {tenantCode ? ` (${tenantCode})` : ''}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Product</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{productDisplay}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Requester</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{ticket.Name || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Email / Phone</p>
                    <p className="font-semibold text-slate-800 mt-0.5 break-all">
                      {[ticket.Mail_Id, ticket.Requester_Phone].filter(Boolean).join(' • ') || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Category</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{ticket.Category || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Related Module</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{ticket.Related_Module || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Impact / Urgency</p>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {[ticket.Impact, ticket.Urgency].filter(Boolean).join(' • ') || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Source</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{ticket.Source || '—'}</p>
                  </div>
                </div>
              </div>
            )}

            {detailSection === 'assignment' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-slate-500">Current Workflow</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{ticket.Workflow_Name || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Current Support Team</p>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {hasWorkflowStep ? (ticket.Team || '—') : 'Not Assigned'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Current Team Lead</p>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {ticket.Team_Lead ? resolveUserDisplayName(ticket.Team_Lead) : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Current Assignee</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{assignedName}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Escalation Level</p>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {hasWorkflowStep ? (ticket.Ticket_Level || '—') : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Allocated Date</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{formatDisplayDateTime(ticket.Allocated_Date)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Last Activity Date</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{formatDisplayDateTime(ticket.Last_Activity_Date)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">SLA Due Date</p>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {ticket.SLA_Due_Date ? formatDisplayDateTime(ticket.SLA_Due_Date) : 'Not Configured'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => router.push(`/ticket-management/assignment-escalation?ticket_id=${ticket.id}`)}
                    className="h-8 bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs gap-1.5 cursor-pointer"
                  >
                    <UserCog className="h-3.5 w-3.5" />
                    Manage Assignment
                  </Button>
                </div>
              </div>
            )}

            {detailSection === 'history' && (
              <div className="space-y-2.5">
                {assignmentHistoryQuery.isLoading ? (
                  <div className="py-6 flex items-center justify-center gap-2 text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                    <span>Loading assignment history...</span>
                  </div>
                ) : historyRows.length === 0 ? (
                  <div className="py-6 text-center text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                    No assignment or escalation history recorded yet.
                  </div>
                ) : (
                  historyRows.map((h: any, idx: number) => (
                    <div key={String(h.id ?? idx)} className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#6222cc] capitalize">{h.Action || 'Updated'}</span>
                        <span className="text-[11px] text-slate-400">
                          {formatDisplayDateTime(h.Action_Date || h.Created_Date)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-700">
                        {h.Previous_Assignee_Name || 'Unassigned'} → <strong>{h.New_Assignee_Name || 'Unassigned'}</strong>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {[h.Team_Name, h.Ticket_Level].filter(Boolean).join(' • ') || '—'}
                        {h.Performed_By_Name ? ` • By ${h.Performed_By_Name}` : ''}
                      </div>
                      {h.Remarks && <p className="text-[11px] text-slate-600 pt-0.5">{h.Remarks}</p>}
                    </div>
                  ))
                )}
              </div>
            )}

            {detailSection === 'attachments' && (
              <div className="space-y-2">
                {ticket.File && (
                  <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                    <span className="truncate font-medium text-slate-700">
                      {extractTicketFileName(ticket.File)}
                    </span>
                    {resolveTicketFileUrl(ticket.File) && (
                      <a
                        href={resolveTicketFileUrl(ticket.File) || undefined}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-semibold text-[#6222cc] hover:underline shrink-0"
                      >
                        Preview / Download
                      </a>
                    )}
                  </div>
                )}
                {Array.isArray(ticket.Attachment) &&
                  ticket.Attachment.map((att: any, idx: number) => {
                    const attPath = typeof att === 'object' ? att?.File || att?.Urls : null;
                    const attName =
                      typeof att === 'object'
                        ? att?.FileName || extractTicketFileName(attPath)
                        : `File #${att}`;
                    const attUrl = resolveTicketFileUrl(attPath);
                    return (
                      <div key={String(att?.id ?? idx)} className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                        <span className="truncate font-medium text-slate-700">{attName}</span>
                        {attUrl && (
                          <a href={attUrl} target="_blank" rel="noreferrer" className="text-[11px] font-semibold text-[#6222cc] hover:underline shrink-0">
                            Preview / Download
                          </a>
                        )}
                      </div>
                    );
                  })}
                {!ticket.File && (!Array.isArray(ticket.Attachment) || ticket.Attachment.length === 0) && (
                  <div className="py-6 text-center text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                    No attachments uploaded for this ticket.
                  </div>
                )}
              </div>
            )}

            {detailSection === 'resolution' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-slate-500">Current Status</p>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {formatCustomerTicketStatusLabel(ticket.Ticket_Status || 'New')}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Completion Date</p>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {ticket.Completion_Date ? formatDisplayDateTime(ticket.Completion_Date) : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Est. / Comp. / Closed Hrs</p>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {[ticket.Estimation_Hours ?? '—', ticket.Completion_Hours ?? '—', ticket.Closed_Hours ?? '—'].join(' / ')}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Remarks</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{ticket.Remarks || '—'}</p>
                  </div>
                </div>

                {onQuickStatusChange && (canUpdateWork || canClose) && (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <p className="text-[11px] font-semibold text-slate-500">Permitted Status Actions</p>
                    <div className="flex flex-wrap gap-2">
                      {canUpdateWork &&
                        ['In Progress', 'Pending', 'Testing', 'Fixed'].map((st) => (
                          <Button
                            key={st}
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={ticket.Ticket_Status === st}
                            onClick={() => onQuickStatusChange(ticket, st)}
                            className="h-8 text-xs cursor-pointer"
                          >
                            {formatCustomerTicketStatusLabel(st)}
                          </Button>
                        ))}
                      {canClose && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => onQuickStatusChange(ticket, 'Closed')}
                          className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white text-xs gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verify &amp; Close
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <Button type="button" variant="outline" onClick={onClose} className="text-xs h-9 cursor-pointer">
                Close
              </Button>
              {!hideEditButton && (
                <Button type="button" onClick={() => onSwitchToEdit(ticket)} className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs h-9 gap-1.5 cursor-pointer">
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

        {customerSupportMode && !editingTicket ? (
          <>
            {/* Section 1 — Customer / Partner & Requester Details */}
            <div className="space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                1. {isPartnerContext ? 'Partner' : 'Customer'} &amp; Requester Details
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Organization <span className="text-rose-500">*</span>
                  </label>
                  {organizations.length > 0 &&
                  organizations.some((o) => String(o.id) === String(formState.Organization_Id)) ? (
                    <select
                      value={formState.Organization_Id}
                      disabled
                      required
                      aria-readonly="true"
                      className="w-full h-9 rounded-lg border border-slate-200 bg-slate-100 px-2.5 text-xs text-slate-600 cursor-not-allowed"
                    >
                      {organizations.map((org) => (
                        <option key={org.id} value={String(org.id)}>
                          {org.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      readOnly
                      disabled
                      required
                      value={
                        currentOrgName ||
                        (formState.Organization_Id ? `Organization #${formState.Organization_Id}` : '')
                      }
                      placeholder="Auto-fetched from login"
                      className="h-9 text-xs bg-slate-100 text-slate-600 cursor-not-allowed"
                    />
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Product <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formState.Product_Id}
                    onChange={(e) => handleSelectProduct(e.target.value)}
                    required
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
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

              {isPartnerContext ? (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Partner <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formState.Partner_Id}
                    onChange={(e) => handleSelectPartner(e.target.value)}
                    required
                    disabled={!formState.Product_Id || productPartnersQuery.isFetching}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 disabled:bg-slate-50 disabled:text-slate-400"
                  >
                    <option value="">
                      {!formState.Product_Id
                        ? 'Select a Product first'
                        : productPartnersQuery.isFetching
                          ? 'Loading product partners...'
                          : availablePartners.length === 0
                            ? 'No partners found for this product'
                            : 'Select Partner'}
                    </option>
                    {availablePartners.map((p) => (
                      <option key={String(p.id)} value={String(p.id)}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Customer <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => handleSelectProductCustomer(e.target.value)}
                    required
                    disabled={!formState.Product_Id || productCustomersQuery.isFetching}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 disabled:bg-slate-50 disabled:text-slate-400"
                  >
                    <option value="">
                      {!formState.Product_Id
                        ? 'Select a Product first'
                        : productCustomersQuery.isFetching
                          ? 'Loading product customers...'
                          : productCustomers.length === 0
                            ? 'No customers purchased this product'
                            : 'Select Customer'}
                    </option>
                    {productCustomers.map((c) => (
                      <option key={String(c.id)} value={String(c.id)}>
                        {c.Customer_Name}
                        {c.Account_Id ? ` (${c.Account_Id})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Requester Name <span className="text-rose-500">*</span>
                </label>
                <Input
                  required
                  value={formState.Name}
                  onChange={(e) => setFormState((s) => ({ ...s, Name: e.target.value }))}
                  placeholder="Enter requester full name"
                  className="h-9 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Email
                  </label>
                  <Input
                    type="email"
                    value={formState.Mail_Id}
                    onChange={(e) => setFormState((s) => ({ ...s, Mail_Id: e.target.value }))}
                    placeholder="requester@company.com"
                    className="h-9 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Mobile Number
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

            {/* Section 2 — Issue Details */}
            <div className="border-t border-slate-100 pt-3 space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                2. Issue Details
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Subject <span className="text-rose-500">*</span>
                </label>
                <Input
                  required
                  value={formState.Subject}
                  onChange={(e) => setFormState((s) => ({ ...s, Subject: e.target.value }))}
                  placeholder="e.g. Unable to submit student attendance"
                  className="h-9 text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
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
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-hidden focus:ring-2 focus:ring-[#6222cc]"
                />
              </div>
            </div>

            {/* Section 3 — Issue Classification & Attachment */}
            <div className="border-t border-slate-100 pt-3 space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                3. Issue Classification &amp; Attachment
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={formState.Category}
                    onChange={(e) => setFormState((s) => ({ ...s, Category: e.target.value }))}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
                  >
                    <option value="">Select Category</option>
                    {CUSTOMER_TICKET_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Related Module
                  </label>
                  <Input
                    value={formState.Related_Module}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, Related_Module: e.target.value }))
                    }
                    placeholder="e.g. Attendance Management"
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Priority <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formState.Priority}
                    onChange={(e) => setFormState((s) => ({ ...s, Priority: e.target.value }))}
                    required
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
                  >
                    {TICKET_PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Status <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formState.Ticket_Status}
                    onChange={(e) => setFormState((s) => ({ ...s, Ticket_Status: e.target.value }))}
                    required
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
                  >
                    {TICKET_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Source <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formState.Source}
                    onChange={(e) => setFormState((s) => ({ ...s, Source: e.target.value }))}
                    required
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-800"
                  >
                    {TICKET_SOURCE_OPTIONS.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Impact
                  </label>
                  <select
                    value={formState.Impact}
                    onChange={(e) => setFormState((s) => ({ ...s, Impact: e.target.value }))}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-800"
                  >
                    <option value="">Select Impact</option>
                    {TICKET_IMPACT_OPTIONS.map((imp) => (
                      <option key={imp} value={imp}>
                        {imp}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Urgency
                  </label>
                  <select
                    value={formState.Urgency}
                    onChange={(e) => setFormState((s) => ({ ...s, Urgency: e.target.value }))}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-800"
                  >
                    <option value="">Select Urgency</option>
                    {TICKET_URGENCY_OPTIONS.map((urg) => (
                      <option key={urg} value={urg}>
                        {urg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Attachments (Optional — Multiple)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isUploadingAttachments}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-9 text-xs gap-1.5 cursor-pointer"
                  >
                    {isUploadingAttachments ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                    ) : (
                      <Paperclip className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {isUploadingAttachments
                        ? 'Uploading...'
                        : formState.AttachmentItems.length > 0
                          ? `Add More Files (${formState.AttachmentItems.length} attached)`
                          : 'Attach Files'}
                    </span>
                  </Button>
                  {formState.AttachmentItems.length > 0 && (
                    <div className="space-y-1.5">
                      {formState.AttachmentItems.map((att) => (
                        <div
                          key={att.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-purple-100 bg-purple-50/40 px-3 py-1.5 text-[11px]"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <FileText className="h-3.5 w-3.5 text-[#6222cc] shrink-0" />
                            <span className="truncate font-medium text-slate-700">
                              {att.FileName}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {att.File && resolveTicketFileUrl(att.File) && (
                              <a
                                href={resolveTicketFileUrl(att.File) || undefined}
                                target="_blank"
                                rel="noreferrer"
                                className="font-semibold text-[#6222cc] hover:underline"
                              >
                                Open
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveAttachmentItem(att.id)}
                              className="text-rose-500 hover:text-rose-700 cursor-pointer"
                              title="Remove attachment"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Section 1: Context & Requester (Dependency-first: Type -> Org & Product -> Customer/Partner -> Contact) */}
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Organization <span className="text-rose-500">*</span>
                  </label>
                  {organizations.length > 0 &&
                  (!editingTicket
                    ? organizations.some((o) => String(o.id) === String(formState.Organization_Id))
                    : true) ? (
                    <select
                      value={formState.Organization_Id}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, Organization_Id: e.target.value }))
                      }
                      disabled={!editingTicket}
                      required
                      className={cn(
                        'w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs',
                        !editingTicket
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-not-allowed'
                          : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200'
                      )}
                    >
                      {editingTicket && <option value="">Select Organization</option>}
                      {organizations.map((org) => (
                        <option key={org.id} value={String(org.id)}>
                          {org.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      type={!editingTicket ? 'text' : 'number'}
                      min={1}
                      required
                      disabled={!editingTicket}
                      readOnly={!editingTicket}
                      value={
                        !editingTicket
                          ? currentOrgName ||
                            (formState.Organization_Id ? `Organization #${formState.Organization_Id}` : '')
                          : formState.Organization_Id
                      }
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, Organization_Id: e.target.value }))
                      }
                      placeholder="Organization ID"
                      className={cn(
                        'h-9 text-xs',
                        !editingTicket && 'bg-slate-100 text-slate-600 cursor-not-allowed'
                      )}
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

              {/* Customer / Partner & Auto-filled Contact Details */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                <button
                  type="button"
                  onClick={() => setShowRequesterSection((v) => !v)}
                  className="w-full flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 py-1 cursor-pointer"
                >
                  <span>{isPartnerContext ? 'Partner' : entityLabel} &amp; Requester Details</span>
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
            </div>

            {/* Section 2: Ticket Details */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-3">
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
                    Category
                  </label>
                  {customerSupportMode ? (
                    <select
                      value={formState.Category}
                      onChange={(e) => setFormState((s) => ({ ...s, Category: e.target.value }))}
                      className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200"
                    >
                      <option value="">Select Category</option>
                      {Array.from(
                        new Set([
                          ...CUSTOMER_TICKET_CATEGORIES,
                          ...(formState.Category ? [formState.Category] : []),
                        ])
                      ).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      value={formState.Category}
                      onChange={(e) => setFormState((s) => ({ ...s, Category: e.target.value }))}
                      placeholder="e.g. Technical Issue, Billing"
                      className="h-9 text-xs"
                    />
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Related Module
                  </label>
                  <Input
                    value={formState.Related_Module}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, Related_Module: e.target.value }))
                    }
                    placeholder="e.g. Billing / Invoices"
                    className="h-9 text-xs"
                  />
                </div>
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

                {!customerSupportMode && (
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
                )}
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
            </div>

            {/* Section 3: Assignment, Severity & SLA (hidden in Customer Support edit mode — workflow controlled) */}
            {!customerSupportMode && (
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
            )}

            {/* Section 4: Remarks, Effort Hours & Attachment (At Last) */}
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

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Attachments (Optional — Multiple)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isUploadingAttachments}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-9 text-xs gap-1.5 cursor-pointer"
                  >
                    {isUploadingAttachments ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                    ) : (
                      <Paperclip className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {isUploadingAttachments
                        ? 'Uploading...'
                        : formState.AttachmentItems.length > 0
                          ? `Add More Files (${formState.AttachmentItems.length} attached)`
                          : 'Attach Files'}
                    </span>
                  </Button>
                  {formState.AttachmentItems.length > 0 && (
                    <div className="space-y-1.5">
                      {formState.AttachmentItems.map((att) => (
                        <div
                          key={att.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-purple-100 dark:border-purple-900 bg-purple-50/40 dark:bg-purple-950/20 px-3 py-1.5 text-[11px]"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <FileText className="h-3.5 w-3.5 text-[#6222cc] shrink-0" />
                            <span className="truncate text-slate-700 dark:text-slate-200 font-medium">
                              {att.FileName}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {att.File && resolveTicketFileUrl(att.File) && (
                              <a
                                href={resolveTicketFileUrl(att.File) || undefined}
                                target="_blank"
                                rel="noreferrer"
                                className="font-semibold text-[#6222cc] hover:underline"
                              >
                                Open
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveAttachmentItem(att.id)}
                              className="text-rose-500 hover:text-rose-700 cursor-pointer"
                              title="Remove attachment"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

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
            disabled={isSaving || isUploadingAttachments}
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
