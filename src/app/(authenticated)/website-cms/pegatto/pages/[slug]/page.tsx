import { PegattoSchemaDocumentEditor } from '@/components/website-cms/pegatto/pages/PegattoSchemaDocumentEditor';

export default async function PegattoPageEditorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <PegattoSchemaDocumentEditor
      kind="page"
      slug={slug}
      backHref="/website-cms/pegatto/pages"
    />
  );
}
