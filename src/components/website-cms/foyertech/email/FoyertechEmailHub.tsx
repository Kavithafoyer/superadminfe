'use client';

import React, { useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CmsPageHeader } from '../CmsPageHeader';
import { EmailConfigsScreen } from './EmailConfigsScreen';
import { FoyertechNotificationSettingsTab } from './FoyertechNotificationSettingsTab';

export type FoyertechEmailHubTab = 'settings' | 'configs';

const VALID_TABS = new Set<FoyertechEmailHubTab>(['settings', 'configs']);

export interface FoyertechEmailHubProps {
  initialTab?: FoyertechEmailHubTab;
}

/** Tabbed Foyertech Email & SMTP hub for notification routing settings and encrypted SMTP profiles. */
export function FoyertechEmailHub({ initialTab = 'settings' }: FoyertechEmailHubProps) {
  const [activeTab, setActiveTab] = useState<FoyertechEmailHubTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const paramTab = new URLSearchParams(window.location.search).get('tab');
    if (paramTab && VALID_TABS.has(paramTab as FoyertechEmailHubTab)) {
      setActiveTab(paramTab as FoyertechEmailHubTab);
    }
  }, []);

  function handleTabChange(nextValue: string) {
    if (VALID_TABS.has(nextValue as FoyertechEmailHubTab)) {
      setActiveTab(nextValue as FoyertechEmailHubTab);
    }
  }

  return (
    <section className="space-y-6">
      <CmsPageHeader
        title="Email & SMTP"
        description="Configure automated notification routing, recipient lists, and encrypted SMTP profiles for the Foyertech website."
        badge="email-configs"
        breadcrumbs={[
          { label: 'Website CMS' },
          { label: 'Foyertech Website', href: '/website-cms/foyertech/pages' },
          { label: 'Email & SMTP' },
        ]}
      />

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="w-fit">
          <TabsTrigger value="settings">Notification Settings</TabsTrigger>
          <TabsTrigger value="configs">SMTP Configs</TabsTrigger>
        </TabsList>

        <TabsContent value="settings">
          <FoyertechNotificationSettingsTab />
        </TabsContent>

        <TabsContent value="configs">
          <EmailConfigsScreen embedded />
        </TabsContent>
      </Tabs>
    </section>
  );
}
