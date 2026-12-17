import { notFound } from 'next/navigation';
import { UsageScreen } from '@/components/usage/UsageScreen';
import { USAGE_TABS } from '@/components/usage/usageNavigation';

export default async function UsageTabPage({ params }: { params: Promise<{ tab: string }> }) {
  const { tab } = await params;
  if (!USAGE_TABS.some(({ path }) => path === `/usage/${tab}`)) notFound();

  return <UsageScreen />;
}
