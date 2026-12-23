import { CustomerSupportScreen } from '@/components/ticket-management/CustomerSupportScreen';

export default function PartnerSupportPage() {
  return (
    <CustomerSupportScreen
      customerSupportMode
      title="Partner Support"
      subtitle="Handle partner queries, implementation support, product issues and service requests."
      entityLabel="Partner"
      defaultTypeName="Partner"
      typeFilter="Partner"
      unifiedFilterMode
      assignedTabParam="assigned_to_me"
      assignedTabLabel="Assigned to Me"
      showAssigneeFilter={false}
      showStatusTabs={false}
      exportFilePrefix="partner-support-tickets"
      allTicketsEndpoint="createdBy"
    />
  );
}
