import { BrandingUiScreen } from '@/components/branding-ui/BrandingUiScreen';
import type { BrandingTabSlug } from '@/components/branding-ui/types';

const VALID_TABS = new Set<BrandingTabSlug>([
  'branding-appearance',
  'email-branding',
  'login-portal',
  'white-labeling',
  'custom-assets',
]);

export default async function BrandingUiTabPage({
  params,
}: {
  params: Promise<{ tab: string }>;
}) {
  const { tab } = await params;
  const resolvedTab: BrandingTabSlug = VALID_TABS.has(tab as BrandingTabSlug)
    ? (tab as BrandingTabSlug)
    : 'branding-appearance';

  return <BrandingUiScreen initialTab={resolvedTab} />;
}
