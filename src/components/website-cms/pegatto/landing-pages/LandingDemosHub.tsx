'use client';

import React, { useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PegattoPageHeader } from '../PegattoPageHeader';
import { LandingPagesListTab } from './LandingPagesListTab';
import { ProductDemosTab } from './ProductDemosTab';

export type PegattoLandingDemosHubTab = 'landing-pages' | 'product-demos';

const VALID_TABS = new Set<PegattoLandingDemosHubTab>([
  'landing-pages',
  'product-demos',
]);

export interface LandingDemosHubProps {
  initialTab?: PegattoLandingDemosHubTab;
}

/** Tabbed Pegatto Landing Pages & Demos hub for 7-tab industry pages and product demo videos. */
export function LandingDemosHub({
  initialTab = 'landing-pages',
}: LandingDemosHubProps) {
  const [activeTab, setActiveTab] =
    useState<PegattoLandingDemosHubTab>(initialTab);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const paramTab = new URLSearchParams(window.location.search).get('tab');
    if (paramTab && VALID_TABS.has(paramTab as PegattoLandingDemosHubTab)) {
      setActiveTab(paramTab as PegattoLandingDemosHubTab);
    }
  }, []);

  function handleTabChange(nextValue: string) {
    if (VALID_TABS.has(nextValue as PegattoLandingDemosHubTab)) {
      setActiveTab(nextValue as PegattoLandingDemosHubTab);
    }
  }

  return (
    <section className="space-y-6">
      <PegattoPageHeader
        title="Landing Pages & Demos"
        description="Manage 7-section industry landing pages and product demo videos for Pegatto."
        breadcrumbs={[
          { label: 'Website CMS' },
          {
            label: 'Pegatto Website',
            href: '/website-cms/pegatto/landing-pages',
          },
          { label: 'Landing Pages & Demos' },
        ]}
      />

      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="space-y-4"
      >
        <TabsList className="w-fit">
          <TabsTrigger value="landing-pages">Landing Pages</TabsTrigger>
          <TabsTrigger value="product-demos">Product Demos</TabsTrigger>
        </TabsList>

        <TabsContent value="landing-pages">
          <LandingPagesListTab />
        </TabsContent>

        <TabsContent value="product-demos">
          <ProductDemosTab />
        </TabsContent>
      </Tabs>
    </section>
  );
}
