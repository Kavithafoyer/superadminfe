'use client';

import { CustomerSupportScreen } from '@/components/ticket-management/CustomerSupportScreen';

export function CentralTicketManagementScreen() {
  return (
    <CustomerSupportScreen
      title="Central Ticket Management"
      subtitle="Centralized hub to monitor, assign, filter, and resolve all customer and partner support tickets."
      entityLabel="Customer / Partner"
      defaultTypeName="Customer"
      typeFilter=""
      showTypeSelector
      showStatusTabs={false}
      centralFilterMode
      exportFilePrefix="central-tickets"
      allTicketsEndpoint="createdBy"
    />
  );
}
