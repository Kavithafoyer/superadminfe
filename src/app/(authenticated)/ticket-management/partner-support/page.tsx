import { SupportTicketsBoard } from '@/components/ticket-management/SupportTicketsBoard';
import {
  INITIAL_PARTNER_SUPPORT_TICKETS,
  PARTNER_SUPPORT_AGENTS,
  PARTNER_SUPPORT_CATEGORIES,
} from '@/components/ticket-management/supportData';

export default function PartnerSupportPage() {
  return (
    <SupportTicketsBoard
      title="Partner Support"
      subtitle="Handle partner queries, implementation support, product issues and service requests."
      entityLabel="Partner"
      searchPlaceholder="Search by Ticket ID, Subject, Partner..."
      ticketPrefix="PS-2026-"
      categories={PARTNER_SUPPORT_CATEGORIES}
      agents={PARTNER_SUPPORT_AGENTS}
      initialTickets={INITIAL_PARTNER_SUPPORT_TICKETS}
      statusBeforeAssignee
      exportFileName="partner-support-tickets.csv"
    />
  );
}
