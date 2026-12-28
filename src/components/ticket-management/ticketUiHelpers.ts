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
  const [currentOrgName, setCurrentOrgName] = useState<string>('');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let detailsUserId: unknown = null;
    let detailsOrgId: unknown = null;
    let detailsOrgName = '';
    let roleVal = '';
    for (const storageKey of ['UserDetails', 'userData', 'user', 'authUser']) {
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
          const orgObj =
            parsed?.Organization_Id && typeof parsed.Organization_Id === 'object'
              ? parsed.Organization_Id
              : parsed?.Organization && typeof parsed.Organization === 'object'
                ? parsed.Organization
                : null;
          detailsOrgId =
            detailsOrgId ??
            orgObj?.id ??
            parsed?.Organization_Id ??
            parsed?.OrganizationId ??
            parsed?.organization_id;
          detailsOrgName =
            detailsOrgName ||
            String(
              orgObj?.Organization_Name ||
                orgObj?.Name ||
                parsed?.Organization_Name ||
                parsed?.OrganizationName ||
                parsed?.organization_name ||
                ''
            ).trim();
          roleVal =
            roleVal ||
            String(
              parsed?.role ||
                parsed?.UserType ||
                parsed?.Designation ||
                (parsed?.is_superuser ? 'SuperAdmin' : '')
            );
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
    const rawOrgName =
      localStorage.getItem('Organization_Name') ||
      localStorage.getItem('OrganizationName') ||
      localStorage.getItem('organization_name') ||
      detailsOrgName ||
      '';
    const storedRole =
      localStorage.getItem('role') ||
      localStorage.getItem('UserType') ||
      roleVal;
    const u = Number(rawUser);
    const o = Number(rawOrg);
    if (Number.isFinite(u) && u > 0) setCurrentUserId(u);
    if (Number.isFinite(o) && o > 0) setCurrentOrgId(o);
    if (rawOrgName) setCurrentOrgName(String(rawOrgName).trim());
    setIsSuperAdmin(/superadmin|admin/i.test(String(storedRole || '')));
    setIdentityReady(true);
  }, []);

  return { identityReady, currentUserId, currentOrgId, currentOrgName, isSuperAdmin };
}

export const CUSTOMER_TICKET_CATEGORIES = [
  'Technical Issue',
  'Technical Integration',
  'Billing',
] as const;

export function formatCustomerTicketStatusLabel(status?: string | null): string {
  const s = String(status || 'New').trim();
  switch (s) {
    case 'Pending':
      return 'On Hold';
    case 'Fixed':
      return 'Resolved';
    case 'Reopen':
      return 'Reopened';
    default:
      return s || 'New';
  }
}

export function createEmptyTicketFormState(
  orgId: number | null,
  defaultTypeName = 'Customer',
  customerSupportMode = false
): CustomerTicketFormState {
  return {
    Organization_Id: orgId ? String(orgId) : '',
    Tenant_Id: '',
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
    Ticket_Level: customerSupportMode ? '' : 'L1',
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
    AttachmentItems: [],
    File: '',
    File_Name: '',
    existingFileUrl: '',
  };
}

export function mapTicketRecordToFormState(
  rec: TicketManagementRecord,
  fallbackOrgId: number | null,
  defaultTypeName = 'Customer',
  customerSupportMode = false
): CustomerTicketFormState {
  const orgId = resolveFkId(rec.Organization_Id) ?? fallbackOrgId;
  const tenantId = resolveFkId(rec.Tenant_Id);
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
    Tenant_Id: tenantId ? String(tenantId) : '',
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
    Ticket_Level: customerSupportMode ? (rec.Ticket_Level || '') : (rec.Ticket_Level || 'L1'),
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
    AttachmentItems: Array.isArray(rec.Attachment)
      ? rec.Attachment.map((att: any) => {
          if (att && typeof att === 'object') {
            return {
              id: Number(att.id),
              FileName: String(att.FileName || att.File || `File #${att.id}`).split('/').pop() || `File #${att.id}`,
              File: typeof att.File === 'string' ? att.File : undefined,
            };
          }
          const numId = Number(att);
          return Number.isFinite(numId) && numId > 0
            ? { id: numId, FileName: `File #${numId}` }
            : null;
        }).filter((x): x is { id: number; FileName: string; File?: string } => Boolean(x && x.id > 0))
      : [],
    File: '',
    File_Name: '',
    existingFileUrl: typeof rec.File === 'string' ? rec.File : '',
  };
}

export function buildCreateTicketPayload(
  formState: CustomerTicketFormState,
  orgIdNum: number,
  currentUserId: number | null,
  defaultTypeName = 'Customer',
  customerSupportMode = false
): CreateTicketManagementPayload {
  const productId = formState.Product_Id ? Number(formState.Product_Id) : null;
  const tenantId = formState.Tenant_Id ? Number(formState.Tenant_Id) : null;
  const assignedToId = formState.Assigned_To ? Number(formState.Assigned_To) : null;
  const backupToId = formState.Backup_Assigned_To
    ? Number(formState.Backup_Assigned_To)
    : null;
  const partnerId = formState.Partner_Id ? Number(formState.Partner_Id) : null;
  const typeName = formState.Type_Name.trim() || defaultTypeName;
  const entityName = formState.Name.trim();
  const isPartner = typeName === 'Partner' || Boolean(partnerId);

  const attachmentIds = (formState.AttachmentItems || [])
    .map((a) => Number(a.id))
    .filter((id) => Number.isFinite(id) && id > 0);

  if (customerSupportMode) {
    return {
      Organization_Id: orgIdNum,
      Product_Id: productId,
      ...(isPartner
        ? {
            Partner_Id: partnerId,
            Partner_Name: formState.Partner_Name.trim() || entityName || null,
          }
        : {
            ...(tenantId ? { Tenant_Id: tenantId } : {}),
            Customer_Name: formState.Customer_Name.trim() || undefined,
          }),
      Type_Name: isPartner ? 'Partner' : 'Customer',
      Name: entityName || undefined,
      Mail_Id: formState.Mail_Id.trim() || undefined,
      Requester_Phone: formState.Requester_Phone.trim() || undefined,
      Subject: formState.Subject.trim() || undefined,
      Category: formState.Category.trim() || undefined,
      Related_Module: formState.Related_Module.trim() || undefined,
      Priority: formState.Priority,
      Ticket_Status: formState.Ticket_Status || 'New',
      Impact: formState.Impact || undefined,
      Urgency: formState.Urgency || undefined,
      Source: formState.Source || 'Manual',
      Ticket_Description: formState.Ticket_Description.trim(),
      ...(currentUserId ? { Created_By: currentUserId } : {}),
      ...(attachmentIds.length > 0 ? { Attachment: attachmentIds } : {}),
    };
  }

  return {
    Organization_Id: orgIdNum,
    Product_Id: productId,
    ...(tenantId ? { Tenant_Id: tenantId } : {}),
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
    ...(attachmentIds.length > 0 ? { Attachment: attachmentIds } : {}),
  };
}

export function buildUpdateTicketPayload(
  ticketId: number,
  formState: CustomerTicketFormState,
  orgIdNum: number,
  currentUserId: number | null,
  defaultTypeName = 'Customer',
  customerSupportMode = false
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
  const attachmentIds = (formState.AttachmentItems || [])
    .map((a) => Number(a.id))
    .filter((id) => Number.isFinite(id) && id > 0);

  if (customerSupportMode) {
    return {
      id: ticketId,
      Organization_Id: orgIdNum,
      Product_Id: productId,
      Subject: formState.Subject.trim() || null,
      Related_Module: formState.Related_Module.trim() || null,
      Ticket_Description: formState.Ticket_Description.trim(),
      Priority: formState.Priority,
      Category: formState.Category.trim() || null,
      Impact: formState.Impact || null,
      Urgency: formState.Urgency || null,
      Source: formState.Source || null,
      Name: entityName || null,
      Mail_Id: formState.Mail_Id.trim() || null,
      Requester_Phone: formState.Requester_Phone.trim() || null,
      ...(currentUserId ? { Updated_By: currentUserId } : {}),
      Remarks: formState.Remarks.trim() || null,
      Attachment: attachmentIds,
    };
  }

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
    Attachment: attachmentIds,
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
    case 'Closed':
      return 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200';
    case 'Escalated':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
    case 'Reopen':
      return 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300';
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
}

export function isTicketTerminalStatus(status?: string | null): boolean {
  const norm = (status || '').trim().toLowerCase();
  return norm === 'fixed' || norm === 'closed';
}

export interface TicketPermissionsState {
  isSuperUser: boolean;
  canAssignTicket: boolean;
  canAllocateTicket: boolean;
  canConfigureSupport: boolean;
  canEscalateTicket: (ticket: TicketManagementRecord, currentUserId: number | null) => boolean;
  canAllocateThisTicket: (ticket: TicketManagementRecord, currentUserId: number | null) => boolean;
}

export function useTicketPermissions(): TicketPermissionsState {
  const [state, setState] = useState<Omit<TicketPermissionsState, 'canEscalateTicket' | 'canAllocateThisTicket'>>({
    isSuperUser: true,
    canAssignTicket: true,
    canAllocateTicket: true,
    canConfigureSupport: true,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem('UserDetails');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const isSuper = Boolean(parsed?.is_superuser || parsed?.all_permissions);

      // Collect any permission strings returned by auth or UserDetails
      const permStrings: string[] = [];
      if (Array.isArray(parsed?.permissions)) {
        parsed.permissions.forEach((p: any) => {
          if (typeof p === 'string') permStrings.push(p.toLowerCase());
          else if (p && typeof p === 'object' && typeof p.codename === 'string') {
            permStrings.push(p.codename.toLowerCase());
          }
        });
      }
      if (Array.isArray(parsed?.user_permissions)) {
        parsed.user_permissions.forEach((p: any) => {
          if (typeof p === 'string') permStrings.push(p.toLowerCase());
          else if (p && typeof p === 'object' && typeof p.codename === 'string') {
            permStrings.push(p.codename.toLowerCase());
          }
        });
      }

      const hasExplicitPerms = permStrings.length > 0;
      const hasPerm = (codename: string) =>
        isSuper ||
        permStrings.some(
          (p) => p === codename || p.endsWith(`.${codename}`) || p.includes(codename)
        );

      const designation = String(
        parsed?.Designation || parsed?.designation || localStorage.getItem('Designation') || ''
      ).toLowerCase();
      const userType = String(
        parsed?.UserType || localStorage.getItem('UserType') || ''
      ).toLowerCase();
      const isAdminFallback =
        !hasExplicitPerms &&
        (isSuper ||
          designation.includes('superadmin') ||
          designation.includes('admin') ||
          userType === 'superadmin');

      const canAssign = hasExplicitPerms
        ? hasPerm('assign_support_ticket')
        : isSuper || isAdminFallback || true;
      const canAllocate = hasExplicitPerms
        ? hasPerm('allocate_support_ticket')
        : isSuper || isAdminFallback || true;
      const canConfigure = isSuper || canAssign || !hasExplicitPerms;

      setState({
        isSuperUser: isSuper || isAdminFallback,
        canAssignTicket: canAssign,
        canAllocateTicket: canAllocate,
        canConfigureSupport: canConfigure,
      });
    } catch {
      // Keep default permissive UI visibility; backend enforces 403 authoritatively
    }
  }, []);

  return {
    ...state,
    canAllocateThisTicket: (ticket, currentUserId) => {
      if (isTicketTerminalStatus(ticket.Ticket_Status)) return false;
      const hasStep = Boolean(resolveFkId(ticket.Current_WorkflowStep) || ticket.Team);
      if (!hasStep) return false;
      const teamLeadId = resolveFkId(ticket.Team_Lead);
      if (teamLeadId && currentUserId) {
        return state.canAllocateTicket && teamLeadId === currentUserId;
      }
      return state.canAllocateTicket;
    },
    canEscalateTicket: (ticket, currentUserId) => {
      if (isTicketTerminalStatus(ticket.Ticket_Status)) return false;
      const hasStep = Boolean(resolveFkId(ticket.Current_WorkflowStep) || ticket.Team);
      if (!hasStep) return false;
      if (state.canAssignTicket) return true;
      const teamLeadId = resolveFkId(ticket.Team_Lead);
      if (teamLeadId && currentUserId) {
        return state.canAllocateTicket && teamLeadId === currentUserId;
      }
      return state.canAllocateTicket;
    },
  };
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
