export type TicketStatus = 'Open' | 'In Progress' | 'On Hold' | 'Resolved' | 'Closed';

export type TicketPriority = 'Critical' | 'High' | 'Medium' | 'Low';

export type TicketSlaStatus = 'on_track' | 'at_risk' | 'breached';

export interface CentralTicket {
  id: string;
  ticketId: string;
  subject: string;
  description: string;
  product: string;
  category: string;
  priority: TicketPriority;
  assignedTo: string;
  isMyAssignment?: boolean;
  isMyTicket?: boolean;
  customerTenant: string;
  status: TicketStatus;
  slaStatus: TicketSlaStatus;
  createdDate: string;
  createdTime: string;
  updatedDate: string;
  updatedTime: string;
}
