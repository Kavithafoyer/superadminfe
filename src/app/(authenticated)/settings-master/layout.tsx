'use client';

import { SettingsTenantProvider } from '@/components/settings-master/SettingsTenant';

export default function SettingsMasterLayout({ children }: { children: React.ReactNode }) {
  return <SettingsTenantProvider>{children}</SettingsTenantProvider>;
}
