import type { ApprovalRequestItem } from '@/service/api/notificationsApi';

export function formatApprovalDateTime(raw?: string): string {
  if (!raw) return '—';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getApprovalRequesterLabel(item: ApprovalRequestItem): string {
  const fromExtra =
    item.extra_data?.requested_by ||
    item.extra_data?.created_by_name ||
    item.extra_data?.customer_name;
  if (fromExtra) return String(fromExtra);
  if (item.requested_by) return `User #${item.requested_by}`;
  return 'System';
}

export function getApprovalReferenceCode(item: ApprovalRequestItem): string {
  return String(
    item.extra_data?.reference_code ||
      item.extra_data?.Request_Id ||
      `APR-${String(item.id).padStart(5, '0')}`,
  );
}
