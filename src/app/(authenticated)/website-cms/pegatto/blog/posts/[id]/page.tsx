import { notFound } from 'next/navigation';
import { PostEditorScreen } from '@/components/website-cms/pegatto/blog/PostEditorScreen';

export default async function PegattoEditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numericId = /^\d+$/.test(id) ? Number(id) : NaN;
  if (!Number.isInteger(numericId) || numericId <= 0) {
    notFound();
  }

  return <PostEditorScreen postId={numericId} />;
}
