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
  type CmsDocumentSummary,
  useGetFoyertechIndustriesQuery,
  useGetFoyertechPagesQuery,
  useGetFoyertechServicesQuery,
} from '@/service/api/foyertechCmsApi';
import { CmsPageHeader } from './CmsPageHeader';

export type CmsDocumentKind = 'pages' | 'services' | 'industries';

export interface DocumentListScreenProps {
  kind: CmsDocumentKind;
}

interface KindMetadata {
  title: string;
  description: string;
  badge: string;
  routeBase: string;
  chipPrefix: string;
  sortByOrder: boolean;
  emptyMessage: string;
}

const KIND_METADATA: Record<CmsDocumentKind, KindMetadata> = {
  pages: {
    title: 'Main Pages',
    description: 'Edit global content, metadata, and sections for Foyertech main website pages.',
    badge: 'pages',
    routeBase: '/website-cms/foyertech/pages',
    chipPrefix: '',
    sortByOrder: false,
    emptyMessage: 'No main pages found.',
  },
  services: {
    title: 'Service Pages',
    description: 'Edit the 6 dedicated Foyertech service detail pages and review their display order.',
    badge: 'services',
    routeBase: '/website-cms/foyertech/services',
    chipPrefix: '/services',
    sortByOrder: true,
    emptyMessage: 'No service pages found.',
  },
  industries: {
    title: 'Industry Pages',
    description: 'Edit the 6 dedicated Foyertech industry detail pages and review their display order.',
    badge: 'industries',
    routeBase: '/website-cms/foyertech/industries',
    chipPrefix: '/industries',
    sortByOrder: true,
    emptyMessage: 'No industry pages found.',
  },
};

const SKELETON_CARD_COUNT = 6;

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
    return 'Failed to load CMS documents.';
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
  return 'Failed to load CMS documents.';
}

/** Tabbed Content & Pages hub listing Main Pages, Service Pages, and Industry Pages. */
export function DocumentListScreen({ kind }: DocumentListScreenProps) {
  const [activeKind, setActiveKind] = useState<CmsDocumentKind>(kind);
  const meta = KIND_METADATA[activeKind];

  const pagesQuery = useGetFoyertechPagesQuery(undefined, { skip: activeKind !== 'pages' });
  const servicesQuery = useGetFoyertechServicesQuery(undefined, { skip: activeKind !== 'services' });
  const industriesQuery = useGetFoyertechIndustriesQuery(undefined, { skip: activeKind !== 'industries' });

  const activeQuery =
    activeKind === 'pages'
      ? pagesQuery
      : activeKind === 'services'
        ? servicesQuery
        : industriesQuery;

  const documents = useMemo<CmsDocumentSummary[]>(() => {
    const raw = activeQuery.data ?? [];
    if (activeKind === 'pages') {
      return raw.filter((doc) => doc.slug !== 'site-settings');
    }
    if (meta.sortByOrder) {
      return [...raw].sort(
        (a, b) => (a.display_order ?? 99) - (b.display_order ?? 99),
      );
    }
    return raw;
  }, [activeQuery.data, activeKind, meta.sortByOrder]);

  return (
    <section className="space-y-6">
      <CmsPageHeader
        title="Content & Pages"
        description={meta.description}
        badge={meta.badge}
        breadcrumbs={[
          { label: 'Website CMS' },
          { label: 'Foyertech Website', href: '/website-cms/foyertech/pages' },
          { label: 'Content & Pages' },
        ]}
      />

      <Tabs
        value={activeKind}
        onValueChange={(next) => setActiveKind(next as CmsDocumentKind)}
      >
        <TabsList className="w-fit">
          <TabsTrigger value="pages">Main Pages</TabsTrigger>
          <TabsTrigger value="services">Service Pages</TabsTrigger>
          <TabsTrigger value="industries">Industry Pages</TabsTrigger>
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
              data-testid="cms-doc-skeleton-card"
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
              <AlertCircle className="h-5 w-5 shrink-0" />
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
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : documents.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="mb-3 h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">{meta.emptyMessage}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {documents.map((doc) => {
            const chipText = meta.chipPrefix
              ? `${meta.chipPrefix}/${doc.slug}`
              : doc.slug;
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
                      {meta.sortByOrder && doc.display_order !== undefined && doc.display_order !== null ? (
                        <Badge variant="secondary" className="font-mono text-xs shrink-0">
                          #{doc.display_order}
                        </Badge>
                      ) : null}
                    </div>
                    <CardDescription>
                      <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                        {chipText}
                      </span>
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="justify-between gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>Updated {formatUpdatedAt(doc.updated_at)}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-medium text-foreground transition-colors group-hover:text-primary">
                      Edit
                      <ArrowRight className="h-3.5 w-3.5" />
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
