'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, Clock, FileText, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  type PegattoPageSummary,
  type PegattoProductPageSummary,
  useGetPegattoPagesQuery,
  useGetPegattoProductPagesQuery,
} from '@/service/api/pegattoCmsApi';
import { PegattoPageHeader } from '../PegattoPageHeader';

export type PegattoPagesHubTab = 'pages' | 'product-pages';

export interface PegattoPagesHubProps {
  initialTab?: PegattoPagesHubTab;
}

type PegattoHubDocument = PegattoPageSummary & {
  display_order?: number;
};

interface TabMetadata {
  title: string;
  description: string;
  badge: string;
  routeBase: string;
  sortByOrder: boolean;
  emptyMessage: string;
}

const TAB_METADATA: Record<PegattoPagesHubTab, TabMetadata> = {
  pages: {
    title: 'Main Pages',
    description:
      'Edit global sections, copy, and media for Pegatto main website pages.',
    badge: 'pages',
    routeBase: '/website-cms/pegatto/pages',
    sortByOrder: false,
    emptyMessage: 'No main pages found.',
  },
  'product-pages': {
    title: 'Product Overviews',
    description:
      'Edit the 5 Pegatto product overview pages and review their display order.',
    badge: 'product-pages',
    routeBase: '/website-cms/pegatto/product-pages',
    sortByOrder: true,
    emptyMessage: 'No product overview pages found.',
  },
};

const PAGE_PUBLIC_ROUTES: Record<string, string> = {
  'home-page': '/',
  'about-page': '/about',
  'products-page': '/products',
  'partners-page': '/partners',
  'contact-page': '/contact',
};

const PRODUCT_PAGE_PUBLIC_ROUTES: Record<string, string> = {
  education: '/industries/pegatto-education',
  it: '/industries/pegatto-it',
  retail: '/industries/pegatto-retail',
  'real-estate': '/industries/pegatto-real-estate',
  people: '/products/pegatto-people',
};

const SKELETON_CARD_COUNT = 6;

function resolvePublicRoute(tab: PegattoPagesHubTab, slug: string): string {
  if (tab === 'pages') {
    return PAGE_PUBLIC_ROUTES[slug] ?? `/${slug}`;
  }
  return PRODUCT_PAGE_PUBLIC_ROUTES[slug] ?? `/products/${slug}`;
}

function formatUpdatedAt(isoTimestamp: string): string {
  if (!isoTimestamp) return 'Unknown';
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) {
    return isoTimestamp;
  }
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}

function getErrorMessage(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'Failed to load Pegatto CMS documents.';
  }
  if ('data' in error && error.data && typeof error.data === 'object') {
    const data = error.data as Record<string, unknown>;
    for (const key of ['detail', 'message', 'error']) {
      if (typeof data[key] === 'string' && data[key].trim()) {
        return data[key].trim();
      }
    }
  }
  if ('error' in error && typeof (error as { error?: unknown }).error === 'string') {
    return (error as { error: string }).error;
  }
  if ('message' in error && typeof (error as { message?: unknown }).message === 'string') {
    return (error as { message: string }).message;
  }
  return 'Failed to load Pegatto CMS documents.';
}

/** Tabbed Pegatto Pages & Overviews hub listing Main Pages and Product Overviews. */
export function PegattoPagesHub({ initialTab = 'pages' }: PegattoPagesHubProps) {
  const [activeTab, setActiveTab] = useState<PegattoPagesHubTab>(initialTab);
  const meta = TAB_METADATA[activeTab];

  const pagesQuery = useGetPegattoPagesQuery(undefined, {
    skip: activeTab !== 'pages',
  });
  const productPagesQuery = useGetPegattoProductPagesQuery(undefined, {
    skip: activeTab !== 'product-pages',
  });

  const activeQuery = activeTab === 'pages' ? pagesQuery : productPagesQuery;

  const documents = useMemo<PegattoHubDocument[]>(() => {
    if (activeTab === 'pages') {
      const raw: PegattoPageSummary[] = pagesQuery.data ?? [];
      return raw.filter((doc) => doc.slug !== 'site-settings');
    }
    const raw: PegattoProductPageSummary[] = productPagesQuery.data ?? [];
    return [...raw].sort(
      (a, b) => (a.display_order ?? 99) - (b.display_order ?? 99),
    );
  }, [activeTab, pagesQuery.data, productPagesQuery.data]);

  return (
    <section className="space-y-6">
      <PegattoPageHeader
        title="Pages & Overviews"
        description={meta.description}
        badge={meta.badge}
        breadcrumbs={[
          { label: 'Website CMS' },
          { label: 'Pegatto Website', href: '/website-cms/pegatto/pages' },
          { label: 'Pages & Overviews' },
        ]}
      />

      <Tabs
        value={activeTab}
        onValueChange={(next) => setActiveTab(next as PegattoPagesHubTab)}
      >
        <TabsList className="w-fit">
          <TabsTrigger value="pages">Main Pages</TabsTrigger>
          <TabsTrigger value="product-pages">Product Overviews</TabsTrigger>
        </TabsList>
      </Tabs>

      {activeQuery.isLoading ? (
        <div
          aria-busy="true"
          aria-label={`Loading ${meta.title.toLowerCase()}`}
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: SKELETON_CARD_COUNT }).map((_, index) => (
            <Card
              key={index}
              data-testid="pegatto-doc-skeleton-card"
              className="border-border bg-card"
            >
              <CardHeader className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-5 w-10 rounded-full" />
                </div>
                <Skeleton className="h-4 w-32" />
              </CardHeader>
              <CardFooter className="justify-between">
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-3.5 w-10" />
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : activeQuery.isError ? (
        <Card className="border-destructive/40 bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              Unable to load {meta.title.toLowerCase()}
            </CardTitle>
            <CardDescription>{getErrorMessage(activeQuery.error)}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                void activeQuery.refetch();
              }}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : documents.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="mb-3 h-8 w-8 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">{meta.emptyMessage}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {documents.map((doc) => {
            const publicRoute = resolvePublicRoute(activeTab, doc.slug);
            const href = `${meta.routeBase}/${doc.slug}`;

            return (
              <Link
                key={doc.id ?? doc.slug}
                href={href}
                className="group block rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Card className="h-full justify-between border-border bg-card transition-colors group-hover:border-primary">
                  <CardHeader className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-foreground transition-colors group-hover:text-primary">
                        {doc.title}
                      </CardTitle>
                      {meta.sortByOrder &&
                      doc.display_order !== undefined &&
                      doc.display_order !== null ? (
                        <Badge variant="secondary" className="shrink-0 font-mono text-xs">
                          #{doc.display_order}
                        </Badge>
                      ) : null}
                    </div>
                    <CardDescription>
                      <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                        {publicRoute}
                      </span>
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="justify-between gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Updated {formatUpdatedAt(doc.updated_at)}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-medium text-foreground transition-colors group-hover:text-primary">
                      Edit
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </CardFooter>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
