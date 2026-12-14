'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  LayoutTemplate,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';
import {
  PEGATTO_LANDING_INDUSTRIES,
  type PegattoLandingIndustry,
  type PegattoLandingPage,
  type PegattoPublishStatus,
  useDeletePegattoLandingPageMutation,
  useGetPegattoLandingPagesQuery,
} from '@/service/api/pegattoCmsApi';
import {
  formatPegattoDateTime,
  showPegattoRevalidationToast,
} from '../blog/blogHelpers';
import { getPegattoApiErrorMessage } from '../media/PegattoMediaPickerModal';

const LANDING_PAGES_PAGE_SIZE = 20;

const INDUSTRY_LABELS = new Map<PegattoLandingIndustry, string>(
  PEGATTO_LANDING_INDUSTRIES.map((item) => [item.value, item.label]),
);

const INDUSTRY_FILTER_OPTIONS: ReadonlyArray<{
  label: string;
  value: PegattoLandingIndustry | '';
}> = [{ label: 'All', value: '' }, ...PEGATTO_LANDING_INDUSTRIES];

const STATUS_FILTER_OPTIONS: ReadonlyArray<{
  label: string;
  value: PegattoPublishStatus | '';
}> = [
  { label: 'All', value: '' },
  { label: 'Published', value: 'published' },
  { label: 'Draft', value: 'draft' },
];

/** Landing pages list tab with industry pills, status pills, debounced search, pagination, and safe delete. */
export function LandingPagesListTab() {
  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState<
    PegattoLandingIndustry | ''
  >('');
  const [statusFilter, setStatusFilter] = useState<PegattoPublishStatus | ''>(
    '',
  );
  const [page, setPage] = useState(1);
  const [pageToDelete, setPageToDelete] = useState<PegattoLandingPage | null>(
    null,
  );

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetPegattoLandingPagesQuery({
      page,
      page_size: LANDING_PAGES_PAGE_SIZE,
      industry: industryFilter || undefined,
      status: statusFilter || undefined,
      search: debouncedSearch.trim() || undefined,
    });

  const [deleteLandingPage, { isLoading: isDeleting }] =
    useDeletePegattoLandingPageMutation();

  const landingPages = data?.results ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(
    1,
    Math.ceil(totalCount / LANDING_PAGES_PAGE_SIZE),
  );
  const hasPrevious = Boolean(data?.previous) || page > 1;
  const hasNext = Boolean(data?.next) || page < totalPages;

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleIndustryChange(nextIndustry: PegattoLandingIndustry | '') {
    setIndustryFilter(nextIndustry);
    setPage(1);
  }

  function handleStatusChange(nextStatus: PegattoPublishStatus | '') {
    setStatusFilter(nextStatus);
    setPage(1);
  }

  async function handleConfirmDelete() {
    if (!pageToDelete) return;
    const target = pageToDelete;
    try {
      const res = await deleteLandingPage(target.id).unwrap();
      showPegattoRevalidationToast(res, `Deleted "${target.title}".`);
      setPageToDelete(null);
      if (landingPages.length === 1 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      }
    } catch (err) {
      toast.error(
        getPegattoApiErrorMessage(err, 'Failed to delete landing page.'),
      );
    }
  }

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(event) => handleSearchChange(event.target.value)}
                placeholder="Search by title, slug, or hero H1..."
                aria-label="Search landing pages"
                className="mb-0 border-border bg-background pl-8 text-foreground"
              />
            </div>

            <div
              role="group"
              aria-label="Filter by landing page status"
              className="flex items-center gap-1 rounded-lg border border-border bg-background p-1"
            >
              {STATUS_FILTER_OPTIONS.map((option) => {
                const isActive = statusFilter === option.value;
                return (
                  <Button
                    key={option.label}
                    type="button"
                    size="xs"
                    variant={isActive ? 'default' : 'ghost'}
                    aria-pressed={isActive}
                    onClick={() => handleStatusChange(option.value)}
                    className={
                      isActive
                        ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                        : 'text-muted-foreground hover:text-foreground'
                    }
                  >
                    {option.label}
                  </Button>
                );
              })}
            </div>
          </div>

          <Link
            href="/website-cms/pegatto/landing-pages/new"
            className={cn(
              buttonVariants({ variant: 'default', size: 'default' }),
              'shrink-0 bg-primary text-primary-foreground hover:bg-primary/90',
            )}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Landing Page
          </Link>
        </div>

        <div
          role="group"
          aria-label="Filter by industry"
          className="flex flex-wrap items-center gap-1.5"
        >
          {INDUSTRY_FILTER_OPTIONS.map((option) => {
            const isActive = industryFilter === option.value;
            return (
              <Button
                key={option.label}
                type="button"
                size="xs"
                variant={isActive ? 'default' : 'outline'}
                aria-pressed={isActive}
                onClick={() => handleIndustryChange(option.value)}
                className={
                  isActive
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }
              >
                {option.label}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Table / States */}
      {isLoading ? (
        <Card
          aria-busy="true"
          aria-label="Loading landing pages"
          className="border-border bg-card"
        >
          <CardContent className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-60" />
                  <Skeleton className="h-3 w-40" />
                </div>
                <Skeleton className="h-6 w-28 rounded-full" />
                <Skeleton className="h-8 w-24" />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : isError ? (
        <Card className="border-destructive/40 bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              Unable to load landing pages
            </CardTitle>
            <CardDescription>
              {getPegattoApiErrorMessage(
                error,
                'Failed to load landing pages.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              variant="outline"
              onClick={() => void refetch()}
              className="border-border text-foreground"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : landingPages.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <LayoutTemplate
              className="h-9 w-9 text-muted-foreground"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                No landing pages found
              </p>
              <p className="text-xs text-muted-foreground">
                Adjust your industry or status filters, or create a new 7-tab
                industry landing page.
              </p>
            </div>
            <Link
              href="/website-cms/pegatto/landing-pages/new"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                'border-border text-foreground',
              )}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Landing Page
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden border-border bg-card py-0">
          <Table>
            <TableHeader>
              <TableRow className="border-border bg-muted/40 hover:bg-muted/40">
                <TableHead>Title &amp; Slug</TableHead>
                <TableHead>Industry</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {landingPages.map((item) => (
                <TableRow key={item.id} className="border-border">
                  <TableCell className="max-w-[300px] whitespace-normal">
                    <Link
                      href={`/website-cms/pegatto/landing-pages/${item.id}`}
                      className="block font-medium text-foreground transition-colors hover:text-primary"
                    >
                      {item.title}
                    </Link>
                    <span className="block truncate font-mono text-xs text-muted-foreground">
                      /{item.slug}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs text-foreground">
                      {INDUSTRY_LABELS.get(item.industry) ?? item.industry}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        item.status === 'published' ? 'default' : 'secondary'
                      }
                    >
                      {item.status === 'published' ? 'Published' : 'Draft'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatPegattoDateTime(item.updated_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Link
                        href={`/website-cms/pegatto/landing-pages/${item.id}`}
                        className={cn(
                          buttonVariants({ variant: 'outline', size: 'xs' }),
                          'border-border text-foreground',
                        )}
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        Edit
                      </Link>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => setPageToDelete(item)}
                        aria-label={`Delete ${item.title}`}
                        className="border-border text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Server-side Pagination */}
      {!isLoading && !isError ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
          <span>
            Page {page} of {totalPages} · {totalCount}{' '}
            {totalCount === 1 ? 'landing page' : 'landing pages'}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasPrevious || isFetching}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="border-border text-foreground"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasNext || isFetching}
              onClick={() => setPage((current) => current + 1)}
              className="border-border text-foreground"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}

      <ConfirmDeleteDialog
        open={pageToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPageToDelete(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete Landing Page"
        description={
          pageToDelete
            ? `Are you sure you want to permanently delete "${pageToDelete.title}"? This action cannot be undone.`
            : undefined
        }
        itemType="landing page"
        isDeleting={isDeleting}
      />
    </div>
  );
}
