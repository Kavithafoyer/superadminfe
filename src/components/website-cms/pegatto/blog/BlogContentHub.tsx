'use client';

import React, { useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PegattoPageHeader } from '../PegattoPageHeader';
import { AuthorsTab } from './AuthorsTab';
import { CategoriesTab } from './CategoriesTab';
import { PostsListTab } from './PostsListTab';
import { TagsTab } from './TagsTab';

export type PegattoBlogHubTab = 'posts' | 'categories' | 'tags' | 'authors';

const VALID_TABS = new Set<PegattoBlogHubTab>([
  'posts',
  'categories',
  'tags',
  'authors',
]);

export interface BlogContentHubProps {
  initialTab?: PegattoBlogHubTab;
}

/** Tabbed Pegatto Blog & Content hub for Posts, Categories, Tags, and Authors. */
export function BlogContentHub({ initialTab = 'posts' }: BlogContentHubProps) {
  const [activeTab, setActiveTab] = useState<PegattoBlogHubTab>(initialTab);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const paramTab = new URLSearchParams(window.location.search).get('tab');
    if (paramTab && VALID_TABS.has(paramTab as PegattoBlogHubTab)) {
      setActiveTab(paramTab as PegattoBlogHubTab);
    }
  }, []);

  function handleTabChange(nextValue: string) {
    if (VALID_TABS.has(nextValue as PegattoBlogHubTab)) {
      setActiveTab(nextValue as PegattoBlogHubTab);
    }
  }

  return (
    <section className="space-y-6">
      <PegattoPageHeader
        title="Blog & Content"
        description="Create and publish Pegatto blog posts, organize categories and tags, and manage editorial author profiles."
        breadcrumbs={[
          { label: 'Website CMS' },
          { label: 'Pegatto Website', href: '/website-cms/pegatto/blog' },
          { label: 'Blog & Content' },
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
          <PostsListTab />
        </TabsContent>

        <TabsContent value="categories">
          <CategoriesTab />
        </TabsContent>

        <TabsContent value="tags">
          <TagsTab />
        </TabsContent>

        <TabsContent value="authors">
          <AuthorsTab />
        </TabsContent>
      </Tabs>
    </section>
  );
}
