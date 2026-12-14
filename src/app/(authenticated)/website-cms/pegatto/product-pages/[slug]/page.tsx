import { PegattoSchemaDocumentEditor } from '@/components/website-cms/pegatto/pages/PegattoSchemaDocumentEditor';

export default async function PegattoProductPageEditorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <PegattoSchemaDocumentEditor
      kind="product-page"
      slug={slug}
      backHref="/website-cms/pegatto/product-pages"
    />
  );
}
