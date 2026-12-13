import { SupportTicketsBoard } from '@/components/ticket-management/SupportTicketsBoard';
import {
  CUSTOMER_SUPPORT_AGENTS,
  CUSTOMER_SUPPORT_CATEGORIES,
  INITIAL_CUSTOMER_SUPPORT_TICKETS,
} from '@/components/ticket-management/supportData';

export default function CustomerSupportPage() {
  return (
    <SupportTicketsBoard
      title="Customer Support"
      subtitle="Manage customer queries, incidents, service requests and resolutions."
      entityLabel="Customer"
      searchPlaceholder="Search by Ticket ID, Subject, Customer..."
      ticketPrefix="TKT-2026-"
      categories={CUSTOMER_SUPPORT_CATEGORIES}
      agents={CUSTOMER_SUPPORT_AGENTS}
      initialTickets={INITIAL_CUSTOMER_SUPPORT_TICKETS}
      exportFileName="customer-support-tickets.csv"
    />
  );
}
