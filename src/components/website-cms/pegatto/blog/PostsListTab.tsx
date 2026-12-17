'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
  type PegattoPost,
  type PegattoPublishStatus,
  useDeletePegattoPostMutation,
  useGetPegattoCategoriesQuery,
  useGetPegattoPostsQuery,
} from '@/service/api/pegattoCmsApi';
import { getPegattoApiErrorMessage } from '../media/PegattoMediaPickerModal';
import { formatPegattoDateTime } from './blogHelpers';

const POSTS_PAGE_SIZE = 20;
const ALL_CATEGORIES_VALUE = '__all__';

const STATUS_FILTER_OPTIONS: ReadonlyArray<{
  label: string;
  value: PegattoPublishStatus | '';
}> = [
  { label: 'All', value: '' },
  { label: 'Published', value: 'published' },
  { label: 'Draft', value: 'draft' },
];

/** Blog posts management tab with search, status/category/featured filters, pagination, and safe delete. */
export function PostsListTab() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PegattoPublishStatus | ''>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [postToDelete, setPostToDelete] = useState<PegattoPost | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetPegattoPostsQuery({
      page,
      page_size: POSTS_PAGE_SIZE,
      search: debouncedSearch.trim() || undefined,
      status: statusFilter || undefined,
      category: categoryFilter ? Number(categoryFilter) : undefined,
      featured: featuredOnly ? true : undefined,
    });

  const { data: categories = [] } = useGetPegattoCategoriesQuery();
  const [deletePost, { isLoading: isDeleting }] = useDeletePegattoPostMutation();

  const categoryItems = useMemo(
    () => [
      { value: ALL_CATEGORIES_VALUE, label: 'All Categories' },
      ...categories.map((cat) => ({ value: String(cat.id), label: cat.name })),
    ],
    [categories],
  );

  const posts = data?.results ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / POSTS_PAGE_SIZE));
  const hasPrevious = Boolean(data?.previous) || page > 1;
  const hasNext = Boolean(data?.next) || page < totalPages;

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleStatusChange(nextStatus: PegattoPublishStatus | '') {
    setStatusFilter(nextStatus);
    setPage(1);
  }

  function handleCategoryChange(value: string | null) {
    if (!value || value === ALL_CATEGORIES_VALUE) {
      setCategoryFilter('');
    } else {
      setCategoryFilter(value);
    }
    setPage(1);
  }

  function handleFeaturedToggle(nextFeatured: boolean) {
    setFeaturedOnly(nextFeatured);
    setPage(1);
  }

  async function handleConfirmDelete() {
    if (!postToDelete) return;
    const target = postToDelete;
    try {
      await deletePost(target.id).unwrap();
      toast.success(`Deleted "${target.title}".`);
      setPostToDelete(null);
      if (posts.length === 1 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      }
    } catch (err) {
      toast.error(getPegattoApiErrorMessage(err, 'Failed to delete post.'));
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder="Search posts by title or slug..."
              aria-label="Search posts"
              className="mb-0 border-border bg-background pl-8 text-foreground"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by post status"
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

          <div className="w-44">
            <Select
              value={categoryFilter || ALL_CATEGORIES_VALUE}
              items={categoryItems}
              onValueChange={handleCategoryChange}
            >
              <SelectTrigger
                aria-label="Filter by category"
                className="border-border bg-background text-foreground"
              >
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                {categoryItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div
            role="group"
            aria-label="Filter by featured spotlight"
            className="flex items-center gap-1 rounded-lg border border-border bg-background p-1"
          >
            <Button
              type="button"
              size="xs"
              variant={!featuredOnly ? 'default' : 'ghost'}
              aria-pressed={!featuredOnly}
              onClick={() => handleFeaturedToggle(false)}
              className={
                !featuredOnly
                  ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                  : 'text-muted-foreground hover:text-foreground'
              }
            >
              All Posts
            </Button>
            <Button
              type="button"
              size="xs"
              variant={featuredOnly ? 'default' : 'ghost'}
              aria-pressed={featuredOnly}
              onClick={() => handleFeaturedToggle(true)}
              className={
                featuredOnly
                  ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                  : 'text-muted-foreground hover:text-foreground'
              }
            >
              <Star className="h-3 w-3" aria-hidden="true" />
              Featured
            </Button>
          </div>
        </div>

        <Link
          href="/website-cms/pegatto/blog/posts/new"
          className={cn(
            buttonVariants({ variant: 'default', size: 'default' }),
            'shrink-0 bg-primary text-primary-foreground hover:bg-primary/90',
          )}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Post
        </Link>
      </div>

      {/* Table / States */}
      {isLoading ? (
        <Card aria-busy="true" aria-label="Loading blog posts" className="border-border bg-card">
          <CardContent className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-60" />
                  <Skeleton className="h-3 w-40" />
                </div>
                <Skeleton className="h-6 w-20 rounded-full" />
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
              Unable to load blog posts
            </CardTitle>
            <CardDescription>
              {getPegattoApiErrorMessage(error, 'Failed to load blog posts.')}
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
      ) : posts.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <FileText className="h-9 w-9 text-muted-foreground" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">No blog posts found</p>
              <p className="text-xs text-muted-foreground">
                Adjust your search or filters, or create a new Pegatto blog article.
              </p>
            </div>
            <Link
              href="/website-cms/pegatto/blog/posts/new"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                'border-border text-foreground',
              )}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Post
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden border-border bg-card py-0">
          <Table>
            <TableHeader>
              <TableRow className="border-border bg-muted/40 hover:bg-muted/40">
                <TableHead>Title &amp; Slug</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Author</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Spotlight</TableHead>
                <TableHead className="text-right">Views</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {posts.map((post) => (
                <TableRow key={post.id} className="border-border">
                  <TableCell className="max-w-[280px] whitespace-normal">
                    <Link
                      href={`/website-cms/pegatto/blog/posts/${post.id}`}
                      className="block font-medium text-foreground transition-colors hover:text-primary"
                    >
                      {post.title}
                    </Link>
                    <span className="block truncate font-mono text-xs text-muted-foreground">
                      /{post.slug}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-foreground">
                    {post.category_summary?.name ?? (
                      <span className="text-muted-foreground">Uncategorized</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-foreground">
                    {post.author_summary?.name ?? (
                      <span className="text-muted-foreground">Unassigned</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={post.status === 'published' ? 'default' : 'secondary'}
                    >
                      {post.status === 'published' ? 'Published' : 'Draft'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1">
                      {post.featured ? (
                        <Badge variant="outline" className="text-[11px]">
                          Featured
                        </Badge>
                      ) : null}
                      {post.must_read ? (
                        <Badge variant="outline" className="text-[11px]">
                          Must Read
                        </Badge>
                      ) : null}
                      {post.trending ? (
                        <Badge variant="outline" className="text-[11px]">
                          Trending
                        </Badge>
                      ) : null}
                      {!post.featured && !post.must_read && !post.trending ? (
                        <span className="text-xs text-muted-foreground">—</span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      {post.views}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatPegattoDateTime(post.updated_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Link
                        href={`/website-cms/pegatto/blog/posts/${post.id}`}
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
                        onClick={() => setPostToDelete(post)}
                        aria-label={`Delete ${post.title}`}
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

      {/* Pagination */}
      {!isLoading && !isError ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
          <span>
            Page {page} of {totalPages} · {totalCount}{' '}
            {totalCount === 1 ? 'post' : 'posts'}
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
        open={postToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPostToDelete(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete Blog Post"
        description={
          postToDelete
            ? `Are you sure you want to permanently delete "${postToDelete.title}"? This action cannot be undone.`
            : undefined
        }
        itemType="blog post"
        isDeleting={isDeleting}
      />
    </div>
  );
}
