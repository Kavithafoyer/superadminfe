import { Suspense } from 'react';
import { ApprovalDetailScreen } from '@/components/approvals/ApprovalDetailScreen';

export default async function ApprovalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={null}>
      <ApprovalDetailScreen approvalId={Number(id)} />
    </Suspense>
  );
}
