import { SchemaDocumentEditor } from '@/components/website-cms/foyertech/editor/SchemaDocumentEditor';

export default async function FoyertechPageEditorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <SchemaDocumentEditor
      kind="page"
      slug={slug}
      backHref="/website-cms/foyertech/pages"
    />
  );
}
