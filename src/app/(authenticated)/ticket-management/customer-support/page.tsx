import { CustomerSupportScreen } from '@/components/ticket-management/CustomerSupportScreen';

export default function CustomerSupportPage() {
  return (
    <CustomerSupportScreen
      customerSupportMode
      unifiedFilterMode
      typeFilter="Customer"
      assignedTabParam="assigned_to_me"
      assignedTabLabel="Assigned to Me"
      showAssigneeFilter={false}
      showStatusTabs={false}
    />
  );
}
