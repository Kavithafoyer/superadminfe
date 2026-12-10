import { notFound } from 'next/navigation';
import { LandingPageEditorScreen } from '@/components/website-cms/pegatto/landing-pages/LandingPageEditorScreen';

export default async function PegattoEditLandingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numericId = /^\d+$/.test(id) ? Number(id) : NaN;
  if (!Number.isInteger(numericId) || numericId <= 0) {
    notFound();
  }

  return <LandingPageEditorScreen landingPageId={numericId} />;
}
