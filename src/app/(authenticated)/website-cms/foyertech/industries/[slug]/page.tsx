import { SchemaDocumentEditor } from '@/components/website-cms/foyertech/editor/SchemaDocumentEditor';

export default async function FoyertechIndustryEditorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <SchemaDocumentEditor
      kind="industry"
      slug={slug}
      backHref="/website-cms/foyertech/industries"
    />
  );
}
