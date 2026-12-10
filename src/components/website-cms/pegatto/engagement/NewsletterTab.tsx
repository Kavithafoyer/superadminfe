'use client';

import React, { useId, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MailCheck,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import {
  PEGATTO_NEWSLETTER_SOURCES,
  PEGATTO_NEWSLETTER_STATUSES,
  type PegattoNewsletterSource,
  type PegattoNewsletterStatus,
  type PegattoNewsletterSubscriber,
  useCreatePegattoNewsletterSubscriberMutation,
  useDeletePegattoNewsletterSubscriberMutation,
  useGetPegattoNewsletterSubscribersQuery,
  useUpdatePegattoNewsletterSubscriberMutation,
} from '@/service/api/pegattoCmsApi';
import {
  extractPegattoFieldErrors,
  formatPegattoDateTime,
} from '../blog/blogHelpers';
import { getPegattoApiErrorMessage } from '../media/PegattoMediaPickerModal';

const NEWSLETTER_PAGE_SIZE = 20;
const ALL_SOURCES_VALUE = '__all__';

const STATUS_FILTER_OPTIONS: ReadonlyArray<{
  label: string;
  value: PegattoNewsletterStatus | '';
}> = [
  { label: 'All', value: '' },
  { label: 'Active', value: 'active' },
  { label: 'Unsubscribed', value: 'unsubscribed' },
];

const SOURCE_FILTER_ITEMS = [
  { value: ALL_SOURCES_VALUE, label: 'All Sources' },
  ...PEGATTO_NEWSLETTER_SOURCES.map((item) => ({
    value: item.value,
    label: item.label,
  })),
];

const SOURCE_SELECT_ITEMS = PEGATTO_NEWSLETTER_SOURCES.map((item) => ({
  value: item.value,
  label: item.label,
}));

const STATUS_SELECT_ITEMS = PEGATTO_NEWSLETTER_STATUSES.map((item) => ({
  value: item.value,
  label: item.label,
}));

const SOURCE_LABELS = new Map<PegattoNewsletterSource, string>(
  PEGATTO_NEWSLETTER_SOURCES.map((item) => [item.value, item.label]),
);

function extract400FieldErrors(error: unknown): Record<string, string> {
  if (!error || typeof error !== 'object') return {};
  if ((error as { status?: unknown }).status !== 400) return {};
  return extractPegattoFieldErrors(error);
}

/** Newsletter subscribers management tab with status/source filters, inline creation, toggle, and delete. */
export function NewsletterTab() {
  const emailInputId = useId();
  const nameInputId = useId();
  const statusSelectId = useId();
  const sourceSelectId = useId();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PegattoNewsletterStatus | ''>('');
  const [sourceFilter, setSourceFilter] = useState<PegattoNewsletterSource | ''>('');
  const [page, setPage] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [status, setStatus] = useState<PegattoNewsletterStatus>('active');
  const [source, setSource] = useState<PegattoNewsletterSource>('other');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [subscriberToDelete, setSubscriberToDelete] =
    useState<PegattoNewsletterSubscriber | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetPegattoNewsletterSubscribersQuery({
      page,
      page_size: NEWSLETTER_PAGE_SIZE,
      status: statusFilter || undefined,
      source: sourceFilter || undefined,
      search: debouncedSearch.trim() || undefined,
    });

  const [createSubscriber, { isLoading: isCreating }] =
    useCreatePegattoNewsletterSubscriberMutation();
  const [updateSubscriber] = useUpdatePegattoNewsletterSubscriberMutation();
  const [deleteSubscriber, { isLoading: isDeleting }] =
    useDeletePegattoNewsletterSubscriberMutation();

  const subscribers = data?.results ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / NEWSLETTER_PAGE_SIZE));
  const hasPrevious = Boolean(data?.previous) || page > 1;
  const hasNext = Boolean(data?.next) || page < totalPages;

  function openCreateDialog() {
    setEmail('');
    setName('');
    setStatus('active');
    setSource('other');
    setFieldErrors({});
    setFormError(null);
    setDialogOpen(true);
  }

  async function handleCreateSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    try {
      const created = await createSubscriber({
        email: email.trim(),
        name: name.trim(),
        status,
        source,
      }).unwrap();
      toast.success(`Added subscriber "${created.email}".`);
      setDialogOpen(false);
    } catch (err) {
      const extracted = extract400FieldErrors(err);
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted);
        if (extracted.non_field_errors || extracted.detail) {
          setFormError(extracted.non_field_errors ?? extracted.detail);
        }
      } else {
        const message = getPegattoApiErrorMessage(
          err,
          'Failed to add newsletter subscriber.',
        );
        setFormError(message);
        toast.error(message);
      }
    }
  }

  async function handleToggleStatus(subscriber: PegattoNewsletterSubscriber) {
    const nextStatus: PegattoNewsletterStatus =
      subscriber.status === 'active' ? 'unsubscribed' : 'active';
    setTogglingId(subscriber.id);
    try {
      await updateSubscriber({
        id: subscriber.id,
        body: { status: nextStatus },
      }).unwrap();
      toast.success(
        nextStatus === 'active'
          ? `Reactivated "${subscriber.email}".`
          : `Unsubscribed "${subscriber.email}".`,
      );
    } catch (err) {
      toast.error(
        getPegattoApiErrorMessage(err, 'Failed to update subscriber status.'),
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!subscriberToDelete) return;
    const target = subscriberToDelete;
    try {
      await deleteSubscriber(target.id).unwrap();
      toast.success(`Deleted subscriber "${target.email}".`);
      setSubscriberToDelete(null);
      if (subscribers.length === 1 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      }
    } catch (err) {
      toast.error(
        getPegattoApiErrorMessage(err, 'Failed to delete subscriber.'),
      );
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
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search subscribers by email or name..."
              aria-label="Search subscribers"
              className="mb-0 border-border bg-background pl-8 text-foreground"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by subscription status"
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
                  onClick={() => {
                    setStatusFilter(option.value);
                    setPage(1);
                  }}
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
              value={sourceFilter || ALL_SOURCES_VALUE}
              items={SOURCE_FILTER_ITEMS}
              onValueChange={(value) => {
                setSourceFilter(
                  !value || value === ALL_SOURCES_VALUE
                    ? ''
                    : (value as PegattoNewsletterSource),
                );
                setPage(1);
              }}
            >
              <SelectTrigger
                aria-label="Filter by signup source"
                className="border-border bg-background text-foreground"
              >
                <SelectValue placeholder="All Sources" />
              </SelectTrigger>
              <SelectContent>
                {SOURCE_FILTER_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button
          type="button"
          onClick={openCreateDialog}
          className="shrink-0 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Subscriber
        </Button>
      </div>

      {/* Content */}
      {isLoading ? (
        <Card
          aria-busy="true"
          aria-label="Loading newsletter subscribers"
          className="border-border bg-card"
        >
          <CardContent className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex items-center justify-between gap-4">
                <Skeleton className="h-4 w-56" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-20" />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : isError ? (
        <Card className="border-destructive/40 bg-card">
          <CardContent className="flex flex-col items-start gap-3 p-6">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
              <p className="font-medium">Failed to load subscribers</p>
            </div>
            <p className="text-sm text-muted-foreground">
              {getPegattoApiErrorMessage(
                error,
                'Could not fetch newsletter subscribers.',
              )}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void refetch()}
              className="border-border"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : subscribers.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <MailCheck className="h-10 w-10 text-muted-foreground/60" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-base font-medium text-foreground">
                No newsletter subscribers found
              </p>
              <p className="text-sm text-muted-foreground">
                {search || statusFilter || sourceFilter
                  ? 'Try adjusting your search or filter selections.'
                  : 'Add a subscriber manually or wait for website signups.'}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="border-border">
                <TableHead>Email</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Subscribed / Unsubscribed</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subscribers.map((subscriber) => {
                const isActive = subscriber.status === 'active';
                const isToggling = togglingId === subscriber.id;
                return (
                  <TableRow key={subscriber.id} className="border-border">
                    <TableCell className="font-mono text-xs text-foreground">
                      {subscriber.email}
                    </TableCell>
                    <TableCell className="text-sm text-foreground">
                      {subscriber.name || '—'}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          isActive
                            ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'border-border bg-muted text-muted-foreground'
                        }
                      >
                        {isActive ? 'Active' : 'Unsubscribed'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {SOURCE_LABELS.get(subscriber.source) ?? subscriber.source}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {subscriber.unsubscribed_at
                        ? `Unsubscribed ${formatPegattoDateTime(subscriber.unsubscribed_at)}`
                        : formatPegattoDateTime(subscriber.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          disabled={isToggling}
                          onClick={() => void handleToggleStatus(subscriber)}
                          className="border-border text-foreground"
                        >
                          {isToggling ? (
                            <Loader2
                              className="h-3 w-3 animate-spin"
                              aria-hidden="true"
                            />
                          ) : isActive ? (
                            <UserX className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <UserCheck className="h-3 w-3" aria-hidden="true" />
                          )}
                          {isActive ? 'Unsubscribe' : 'Reactivate'}
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => setSubscriberToDelete(subscriber)}
                          className="border-destructive/30 text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Pagination */}
      {!isLoading && !isError ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
          <span>
            Page {page} of {totalPages} · {totalCount}{' '}
            {totalCount === 1 ? 'subscriber' : 'subscribers'}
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

      {/* Add Subscriber Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="border-border bg-card text-foreground sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Newsletter Subscriber</DialogTitle>
            <DialogDescription>
              Create a newsletter contact directly in Pegatto CMS.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(event) => void handleCreateSubmit(event)} className="space-y-4">
            {formError ? (
              <div
                role="alert"
                className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {formError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor={emailInputId}>Email *</Label>
              <Input
                id={emailInputId}
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="subscriber@company.com"
                className="mb-0 border-border bg-background text-foreground"
              />
              {fieldErrors.email ? (
                <p role="alert" className="text-xs text-destructive">
                  {fieldErrors.email}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={nameInputId}>Name</Label>
              <Input
                id={nameInputId}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Optional full name"
                className="mb-0 border-border bg-background text-foreground"
              />
              {fieldErrors.name ? (
                <p role="alert" className="text-xs text-destructive">
                  {fieldErrors.name}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={statusSelectId}>Status</Label>
                <Select
                  value={status}
                  items={STATUS_SELECT_ITEMS}
                  onValueChange={(value) => {
                    if (value) setStatus(value as PegattoNewsletterStatus);
                  }}
                >
                  <SelectTrigger
                    id={statusSelectId}
                    className="border-border bg-background text-foreground"
                  >
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_SELECT_ITEMS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={sourceSelectId}>Source</Label>
                <Select
                  value={source}
                  items={SOURCE_SELECT_ITEMS}
                  onValueChange={(value) => {
                    if (value) setSource(value as PegattoNewsletterSource);
                  }}
                >
                  <SelectTrigger
                    id={sourceSelectId}
                    className="border-border bg-background text-foreground"
                  >
                    <SelectValue placeholder="Select source" />
                  </SelectTrigger>
                  <SelectContent>
                    {SOURCE_SELECT_ITEMS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={isCreating}
                className="border-border"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isCreating}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isCreating ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : null}
                Save Subscriber
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={subscriberToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setSubscriberToDelete(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete Subscriber"
        description={
          subscriberToDelete
            ? `Are you sure you want to permanently delete "${subscriberToDelete.email}" from newsletter subscribers?`
            : undefined
        }
        itemType="newsletter subscriber"
        isDeleting={isDeleting}
      />
    </div>
  );
}
