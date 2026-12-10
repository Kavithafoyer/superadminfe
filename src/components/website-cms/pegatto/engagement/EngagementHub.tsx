'use client';

import React, { useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PegattoPageHeader } from '../PegattoPageHeader';
import { AssessmentsTab } from './AssessmentsTab';
import { CommentsModerationTab } from './CommentsModerationTab';
import { NewsletterTab } from './NewsletterTab';

export type PegattoEngagementHubTab = 'comments' | 'newsletter' | 'assessments';

const VALID_TABS = new Set<PegattoEngagementHubTab>([
  'comments',
  'newsletter',
  'assessments',
]);

export interface EngagementHubProps {
  initialTab?: PegattoEngagementHubTab;
}

/** Tabbed Pegatto Engagement hub for Comments moderation, Newsletter subscribers, and Assessments. */
export function EngagementHub({ initialTab = 'comments' }: EngagementHubProps) {
  const [activeTab, setActiveTab] = useState<PegattoEngagementHubTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const paramTab = new URLSearchParams(window.location.search).get('tab');
    if (paramTab && VALID_TABS.has(paramTab as PegattoEngagementHubTab)) {
      setActiveTab(paramTab as PegattoEngagementHubTab);
    }
  }, []);

  function handleTabChange(nextValue: string) {
    if (VALID_TABS.has(nextValue as PegattoEngagementHubTab)) {
      setActiveTab(nextValue as PegattoEngagementHubTab);
    }
  }

  return (
    <section className="space-y-6">
      <PegattoPageHeader
        title="Engagement"
        description="Moderate blog comments, manage newsletter subscribers, and review assessment submissions and templates."
        breadcrumbs={[
          { label: 'Website CMS' },
          {
            label: 'Pegatto Website',
            href: '/website-cms/pegatto/engagement',
          },
          { label: 'Engagement' },
        ]}
      />

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="w-fit">
          <TabsTrigger value="comments">Comments</TabsTrigger>
          <TabsTrigger value="newsletter">Newsletter</TabsTrigger>
          <TabsTrigger value="assessments">Assessments</TabsTrigger>
        </TabsList>

        <TabsContent value="comments">
          <CommentsModerationTab />
        </TabsContent>

        <TabsContent value="newsletter">
          <NewsletterTab />
        </TabsContent>

        <TabsContent value="assessments">
          <AssessmentsTab />
        </TabsContent>
      </Tabs>
    </section>
  );
}
