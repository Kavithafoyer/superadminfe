import { notFound } from 'next/navigation';
import { FoyertechBlogPostEditorScreen } from '@/components/website-cms/foyertech/blog/FoyertechBlogPostEditorScreen';

export default async function FoyertechEditBlogPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numericId = /^\d+$/.test(id) ? Number(id) : NaN;
  if (!Number.isSafeInteger(numericId) || numericId <= 0) {
    notFound();
  }

  return <FoyertechBlogPostEditorScreen mode="edit" postId={numericId} />;
}
