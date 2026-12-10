import { SchemaDocumentEditor } from '@/components/website-cms/foyertech/editor/SchemaDocumentEditor';

export default async function FoyertechServiceEditorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <SchemaDocumentEditor
      kind="service"
      slug={slug}
      backHref="/website-cms/foyertech/services"
    />
  );
}
