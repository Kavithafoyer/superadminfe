'use client';

import React, { useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PegattoPageHeader } from '../PegattoPageHeader';
import { NotificationSettingsTab } from './NotificationSettingsTab';
import { PegattoEmailConfigsTab } from './PegattoEmailConfigsTab';

export type PegattoEmailHubTab = 'settings' | 'configs';

const VALID_TABS = new Set<PegattoEmailHubTab>(['settings', 'configs']);

export interface PegattoEmailHubProps {
  initialTab?: PegattoEmailHubTab;
}

/** Tabbed Pegatto Email & SMTP hub for automated notification routing and encrypted SMTP profiles. */
export function PegattoEmailHub({ initialTab = 'settings' }: PegattoEmailHubProps) {
  const [activeTab, setActiveTab] = useState<PegattoEmailHubTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const paramTab = new URLSearchParams(window.location.search).get('tab');
    if (paramTab && VALID_TABS.has(paramTab as PegattoEmailHubTab)) {
      setActiveTab(paramTab as PegattoEmailHubTab);
    }
  }, []);

  function handleTabChange(nextValue: string) {
    if (VALID_TABS.has(nextValue as PegattoEmailHubTab)) {
      setActiveTab(nextValue as PegattoEmailHubTab);
    }
  }

  return (
    <section className="space-y-6">
      <PegattoPageHeader
        title="Email & SMTP"
        description="Configure automated notification routing, recipient lists, and encrypted SMTP profiles for the Pegatto website."
        breadcrumbs={[
          { label: 'Website CMS' },
          {
            label: 'Pegatto Website',
            href: '/website-cms/pegatto/email',
          },
          { label: 'Email & SMTP' },
        ]}
      />

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="w-fit">
          <TabsTrigger value="settings">Notification Settings</TabsTrigger>
          <TabsTrigger value="configs">SMTP Configs</TabsTrigger>
        </TabsList>

        <TabsContent value="settings">
          <NotificationSettingsTab />
        </TabsContent>

        <TabsContent value="configs">
          <PegattoEmailConfigsTab />
        </TabsContent>
      </Tabs>
    </section>
  );
}
