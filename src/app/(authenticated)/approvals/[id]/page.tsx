import { ApprovalDetailScreen } from '@/components/approvals/ApprovalDetailScreen';

export default async function ApprovalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ApprovalDetailScreen approvalId={Number(id)} />;
}
