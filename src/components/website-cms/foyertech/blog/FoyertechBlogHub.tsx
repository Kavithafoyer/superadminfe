'use client';

import React, { useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CmsPageHeader } from '../CmsPageHeader';
import { FoyertechAuthorsTab } from './FoyertechAuthorsTab';
import { FoyertechCategoriesTab } from './FoyertechCategoriesTab';
import { FoyertechPostsListTab } from './FoyertechPostsListTab';
import { FoyertechTagsTab } from './FoyertechTagsTab';

export type FoyertechBlogHubTab = 'posts' | 'categories' | 'tags' | 'authors';

const VALID_TABS = new Set<FoyertechBlogHubTab>([
  'posts',
  'categories',
  'tags',
  'authors',
]);

export interface FoyertechBlogHubProps {
  initialTab?: FoyertechBlogHubTab;
}

/** Tabbed Foyertech Blog & Articles hub for Posts, Categories, Tags, and Authors. */
export function FoyertechBlogHub({ initialTab = 'posts' }: FoyertechBlogHubProps) {
  const [activeTab, setActiveTab] = useState<FoyertechBlogHubTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const paramTab = new URLSearchParams(window.location.search).get('tab');
    if (paramTab && VALID_TABS.has(paramTab as FoyertechBlogHubTab)) {
      setActiveTab(paramTab as FoyertechBlogHubTab);
    }
  }, []);

  function handleTabChange(nextValue: string) {
    if (VALID_TABS.has(nextValue as FoyertechBlogHubTab)) {
      setActiveTab(nextValue as FoyertechBlogHubTab);
    }
  }

  return (
    <section className="space-y-6">
      <CmsPageHeader
        title="Blog & Articles"
        description="Create and publish Foyertech blog articles, organize categories and topic tags, and manage editorial author profiles."
        breadcrumbs={[
          { label: 'Website CMS' },
          { label: 'Foyertech Website', href: '/website-cms/foyertech/blog' },
          { label: 'Blog & Articles' },
        ]}
      />

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="w-fit">
          <TabsTrigger value="posts">Posts</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="tags">Tags</TabsTrigger>
          <TabsTrigger value="authors">Authors</TabsTrigger>
        </TabsList>

        <TabsContent value="posts">
          <FoyertechPostsListTab />
        </TabsContent>

        <TabsContent value="categories">
          <FoyertechCategoriesTab />
        </TabsContent>

        <TabsContent value="tags">
          <FoyertechTagsTab />
        </TabsContent>

        <TabsContent value="authors">
          <FoyertechAuthorsTab />
        </TabsContent>
      </Tabs>
    </section>
  );
}
