'use client';

import { useEffect, useState } from 'react';
import {
  CreateTicketManagementPayload,
  TicketManagementRecord,
  UpdateTicketManagementPayload,
  resolveFkId,
  resolveUserDisplayName,
} from '@/service/api/ticketManagementApi';
import { CustomerTicketFormState } from './CustomerSupportSidePanel';

export function useTicketIdentity() {
  const [identityReady, setIdentityReady] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [currentOrgId, setCurrentOrgId] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let detailsUserId: unknown = null;
    let detailsOrgId: unknown = null;
    for (const storageKey of ['UserDetails', 'user', 'authUser']) {
      try {
        const rawDetails = localStorage.getItem(storageKey);
        if (rawDetails) {
          const parsed = JSON.parse(rawDetails);
          detailsUserId =
            detailsUserId ??
            parsed?.id ??
            parsed?.UserId ??
            parsed?.user_id ??
            parsed?.user?.id;
          detailsOrgId =
            detailsOrgId ??
            parsed?.Organization_Id ??
            parsed?.OrganizationId ??
            parsed?.organization_id;
        }
      } catch {
        // Ignore malformed JSON in storage
      }
    }
    const rawUser =
      localStorage.getItem('UserId') ||
      localStorage.getItem('userId') ||
      localStorage.getItem('user_id') ||
      detailsUserId ||
      '';
    const rawOrg =
      localStorage.getItem('OrganizationId') ||
      localStorage.getItem('Organization_Id') ||
      localStorage.getItem('organization_id') ||
      detailsOrgId ||
      '';
    const u = Number(rawUser);
    const o = Number(rawOrg);
    if (Number.isFinite(u) && u > 0) setCurrentUserId(u);
    if (Number.isFinite(o) && o > 0) setCurrentOrgId(o);
    setIdentityReady(true);
  }, []);

  return { identityReady, currentUserId, currentOrgId };
}

export function createEmptyTicketFormState(
  orgId: number | null,
  defaultTypeName = 'Customer'
): CustomerTicketFormState {
  return {
    Organization_Id: orgId ? String(orgId) : '',
    Product_Id: '',
    Product_Name: '',
    Partner_Id: '',
    Partner_Name: '',
    Customer_Name: '',
    Subject: '',
    Related_Module: '',
    Ticket_Description: '',
    Priority: 'P1-High',
    Ticket_Status: 'New',
    Type_Name: defaultTypeName,
    Category: '',
    Sub_Category: '',
    Ticket_Level: 'L1',
    Impact: 'Medium',
    Urgency: 'Medium',
    Source: 'Portal',
    Name: '',
    Mail_Id: '',
    Requester_Phone: '',
    Requester_Department: '',
    Requester_Location: '',
    Order_Number: '',
    Instance: '',
    Team: '',
    SLA: '',
    Assigned_To: '',
    Assigned_Person: '',
    Backup_Assigned_To: '',
    Due_Date: '',
    Start_Date: '',
    Completion_Date: '',
    Estimation_Hours: '',
    Completion_Hours: '',
    Closed_Hours: '',
    Remarks: '',
    File: '',
    File_Name: '',
    existingFileUrl: '',
  };
}

export function mapTicketRecordToFormState(
  rec: TicketManagementRecord,
  fallbackOrgId: number | null,
  defaultTypeName = 'Customer'
): CustomerTicketFormState {
  const orgId = resolveFkId(rec.Organization_Id) ?? fallbackOrgId;
  const productId = resolveFkId(rec.Product_Id);
  const productObj =
    rec.Product_Id && typeof rec.Product_Id === 'object'
      ? (rec.Product_Id as Record<string, unknown>)
      : null;
  const productName =
    rec.Product_Name ||
    (typeof productObj?.Product_Name === 'string' ? productObj.Product_Name : '') ||
    (typeof productObj?.name === 'string' ? productObj.name : '');
  const partnerId = resolveFkId(rec.Partner_Id);
  const assignedToId = resolveFkId(rec.Assigned_To);
  const backupId = resolveFkId(rec.Backup_Assigned_To ?? rec.Backup_Assigned_To_id);
  const assignedPerson =
    rec.Assigned_Person ||
    (rec.Assigned_To ? resolveUserDisplayName(rec.Assigned_To, '') : '');

  return {
    Organization_Id: orgId ? String(orgId) : '',
    Product_Id: productId ? String(productId) : '',
    Product_Name: productName || '',
    Partner_Id: partnerId ? String(partnerId) : '',
    Partner_Name: rec.Partner_Name || '',
    Customer_Name: rec.Customer_Name || '',
    Subject: rec.Subject || '',
    Related_Module: rec.Related_Module || '',
    Ticket_Description: rec.Ticket_Description || '',
    Priority: rec.Priority || 'P1-High',
    Ticket_Status: rec.Ticket_Status || 'New',
    Type_Name: rec.Type_Name || defaultTypeName,
    Category: rec.Category || '',
    Sub_Category: rec.Sub_Category || '',
    Ticket_Level: rec.Ticket_Level || 'L1',
    Impact: rec.Impact || 'Medium',
    Urgency: rec.Urgency || 'Medium',
    Source: rec.Source || 'Portal',
    Name: rec.Name || rec.Customer_Name || rec.Partner_Name || '',
    Mail_Id: rec.Mail_Id || '',
    Requester_Phone: rec.Requester_Phone || '',
    Requester_Department: rec.Requester_Department || '',
    Requester_Location: rec.Requester_Location || '',
    Order_Number: rec.Order_Number || '',
    Instance: rec.Instance || '',
    Team: rec.Team || '',
    SLA: rec.SLA || '',
    Assigned_To: assignedToId ? String(assignedToId) : '',
    Assigned_Person: assignedPerson === 'Unassigned' ? '' : assignedPerson,
    Backup_Assigned_To: backupId ? String(backupId) : '',
    Due_Date: rec.Due_Date ? String(rec.Due_Date).slice(0, 10) : '',
    Start_Date: rec.Start_Date || '',
    Completion_Date: rec.Completion_Date || '',
    Estimation_Hours:
      rec.Estimation_Hours !== null && rec.Estimation_Hours !== undefined
        ? String(rec.Estimation_Hours)
        : '',
    Completion_Hours:
      rec.Completion_Hours !== null && rec.Completion_Hours !== undefined
        ? String(rec.Completion_Hours)
        : '',
    Closed_Hours:
      rec.Closed_Hours !== null && rec.Closed_Hours !== undefined
        ? String(rec.Closed_Hours)
        : '',
    Remarks: rec.Remarks || '',
    File: '',
    File_Name: '',
    existingFileUrl: typeof rec.File === 'string' ? rec.File : '',
  };
}

export function buildCreateTicketPayload(
  formState: CustomerTicketFormState,
  orgIdNum: number,
  currentUserId: number | null,
  defaultTypeName = 'Customer'
): CreateTicketManagementPayload {
  const productId = formState.Product_Id ? Number(formState.Product_Id) : null;
  const assignedToId = formState.Assigned_To ? Number(formState.Assigned_To) : null;
  const backupToId = formState.Backup_Assigned_To
    ? Number(formState.Backup_Assigned_To)
    : null;
  const partnerId = formState.Partner_Id ? Number(formState.Partner_Id) : null;
  const typeName = formState.Type_Name.trim() || defaultTypeName;
  const entityName = formState.Name.trim();
  const isPartner = typeName === 'Partner' || Boolean(partnerId);

  return {
    Organization_Id: orgIdNum,
    Product_Id: productId,
    Product_Name: formState.Product_Name.trim() || null,
    Partner_Id: partnerId,
    Partner_Name: isPartner ? formState.Partner_Name.trim() || entityName || null : null,
    Customer_Name: !isPartner ? formState.Customer_Name.trim() || entityName || null : null,
    Subject: formState.Subject.trim() || undefined,
    Related_Module: formState.Related_Module.trim() || undefined,
    Ticket_Description: formState.Ticket_Description.trim(),
    Priority: formState.Priority,
    Ticket_Status: formState.Ticket_Status || 'New',
    Type_Name: typeName,
    Category: formState.Category.trim() || undefined,
    Ticket_Level: formState.Ticket_Level || undefined,
    Source: formState.Source || 'Portal',
    Name: entityName || undefined,
    Mail_Id: formState.Mail_Id.trim() || undefined,
    Requester_Phone: formState.Requester_Phone.trim() || undefined,
    Team: formState.Team.trim() || undefined,
    SLA: formState.SLA.trim() || undefined,
    Assigned_Person: formState.Assigned_Person.trim() || undefined,
    Assigned_To: assignedToId,
    Backup_Assigned_To: backupToId,
    ...(currentUserId ? { Created_By: currentUserId } : {}),
    Due_Date: formState.Due_Date || null,
    Remarks: formState.Remarks.trim() || undefined,
    ...(formState.File && formState.File_Name
      ? { File: formState.File, File_Name: formState.File_Name }
      : {}),
  };
}

export function buildUpdateTicketPayload(
  ticketId: number,
  formState: CustomerTicketFormState,
  orgIdNum: number,
  currentUserId: number | null,
  defaultTypeName = 'Customer'
): UpdateTicketManagementPayload {
  const productId = formState.Product_Id ? Number(formState.Product_Id) : null;
  const assignedToId = formState.Assigned_To ? Number(formState.Assigned_To) : null;
  const backupToId = formState.Backup_Assigned_To
    ? Number(formState.Backup_Assigned_To)
    : null;
  const partnerId = formState.Partner_Id ? Number(formState.Partner_Id) : null;
  const typeName = formState.Type_Name.trim() || defaultTypeName;
  const entityName = formState.Name.trim();
  const isPartner = typeName === 'Partner' || Boolean(partnerId);

  return {
    id: ticketId,
    Organization_Id: orgIdNum,
    Product_Id: productId,
    Product_Name: formState.Product_Name.trim() || null,
    Partner_Id: partnerId,
    Partner_Name: isPartner ? formState.Partner_Name.trim() || entityName || null : null,
    Customer_Name: !isPartner ? formState.Customer_Name.trim() || entityName || null : null,
    Subject: formState.Subject.trim() || null,
    Related_Module: formState.Related_Module.trim() || null,
    Ticket_Description: formState.Ticket_Description.trim(),
    Priority: formState.Priority,
    Ticket_Status: formState.Ticket_Status,
    Type_Name: typeName,
    Category: formState.Category.trim() || null,
    Ticket_Level: formState.Ticket_Level || null,
    Source: formState.Source || null,
    Name: entityName || null,
    Mail_Id: formState.Mail_Id.trim() || null,
    Requester_Phone: formState.Requester_Phone.trim() || null,
    Team: formState.Team.trim() || null,
    SLA: formState.SLA.trim() || null,
    Assigned_To: assignedToId,
    Assigned_Person: formState.Assigned_Person.trim() || null,
    Backup_Assigned_To: backupToId,
    ...(currentUserId ? { Updated_By: currentUserId } : {}),
    Due_Date: formState.Due_Date || null,
    Estimation_Hours: formState.Estimation_Hours || undefined,
    Completion_Hours: formState.Completion_Hours || undefined,
    Closed_Hours: formState.Closed_Hours || undefined,
    Remarks: formState.Remarks.trim() || null,
    ...(formState.File && formState.File_Name
      ? { File: formState.File, File_Name: formState.File_Name }
      : {}),
  };
}

export function getTicketPriorityBadgeClass(priority: string): string {
  const norm = (priority || '').toLowerCase();
  if (norm.includes('critical') || norm.startsWith('p0')) {
    return 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300';
  }
  if (norm.includes('high') || norm.startsWith('p1')) {
    return 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
  }
  if (norm.includes('medium') || norm.startsWith('p2')) {
    return 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';
  }
  return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
}

export function getTicketStatusBadgeClass(status: string): string {
  switch (status) {
    case 'New':
      return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300';
    case 'Open':
      return 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
    case 'In Progress':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300';
    case 'Pending':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300';
    case 'Testing':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';
    case 'Fixed':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
    case 'Reopen':
      return 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300';
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
}

export function formatTicketDateCell(value?: string | null): { date: string; time: string } {
  if (!value) return { date: '—', time: '' };
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return { date: value, time: '' };
  return {
    date: dt.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    time: dt.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }),
  };
}

export function resolveTicketEntityDisplayName(
  ticket: TicketManagementRecord,
  resolveOrgName: (orgRef: any, fallback?: string | null) => string
): string {
  if (ticket.Name && ticket.Name.trim()) return ticket.Name.trim();
  if (ticket.Customer_Name && ticket.Customer_Name.trim()) return ticket.Customer_Name.trim();
  if (ticket.Partner_Name && ticket.Partner_Name.trim()) return ticket.Partner_Name.trim();
  const partnerObj =
    ticket.Partner_Id && typeof ticket.Partner_Id === 'object'
      ? (ticket.Partner_Id as Record<string, unknown>)
      : null;
  const partnerDisplay =
    (typeof partnerObj?.Trade_Name === 'string' && partnerObj.Trade_Name) ||
    (typeof partnerObj?.Legal_Name === 'string' && partnerObj.Legal_Name) ||
    '';
  return partnerDisplay || resolveOrgName(ticket.Organization_Id);
}
