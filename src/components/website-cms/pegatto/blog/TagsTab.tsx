'use client';

import React, { useId, useMemo, useState } from 'react';
import {
  AlertCircle,
  Hash,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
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
  type PegattoTag,
  useCreatePegattoTagMutation,
  useDeletePegattoTagMutation,
  useGetPegattoTagsQuery,
  useUpdatePegattoTagMutation,
} from '@/service/api/pegattoCmsApi';
import { normalizePegattoTag } from '../PegattoTagsCombobox';
import { getPegattoApiErrorMessage } from '../media/PegattoMediaPickerModal';
import {
  extractPegattoFieldErrors,
  formatPegattoDateTime,
  showPegattoRevalidationToast,
} from './blogHelpers';

/** Blog & landing page tags management tab with server search, #normalized preview, and 400 error mapping. */
export function TagsTab() {
  const nameInputId = useId();
  const slugInputId = useId();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<PegattoTag | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [tagToDelete, setTagToDelete] = useState<PegattoTag | null>(null);

  const { data: tags = [], isLoading, isError, error, refetch } =
    useGetPegattoTagsQuery({ search: debouncedSearch.trim() || undefined });

  const [createTag, { isLoading: isCreating }] = useCreatePegattoTagMutation();
  const [updateTag, { isLoading: isUpdating }] = useUpdatePegattoTagMutation();
  const [deleteTag, { isLoading: isDeleting }] = useDeletePegattoTagMutation();

  const isSaving = isCreating || isUpdating;

  const normalizedCore = useMemo(() => normalizePegattoTag(name), [name]);
  const normalizedPreview = normalizedCore ? `#${normalizedCore}` : '#tag';
  const slugPreview = slug.trim() ? normalizePegattoTag(slug) : normalizedCore || 'tag';

  function openCreateDrawer() {
    setEditingTag(null);
    setName('');
    setSlug('');
    setFieldErrors({});
    setFormError(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(tag: PegattoTag) {
    setEditingTag(tag);
    setName(tag.name);
    setSlug(tag.slug);
    setFieldErrors({});
    setFormError(null);
    setDrawerOpen(true);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const payload = {
      name: name.trim(),
      slug: slug.trim() || undefined,
    };

    try {
      if (editingTag) {
        const res = await updateTag({
          id: editingTag.id,
          body: payload,
        }).unwrap();
        showPegattoRevalidationToast(res, `Updated tag "${res.name}".`);
      } else {
        const res = await createTag(payload).unwrap();
        showPegattoRevalidationToast(res, `Created tag "${res.name}".`);
      }
      setDrawerOpen(false);
    } catch (err) {
      const extracted = extractPegattoFieldErrors(err);
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted);
        if (extracted.non_field_errors || extracted.detail) {
          setFormError(extracted.non_field_errors ?? extracted.detail);
        }
      } else {
        const message = getPegattoApiErrorMessage(err, 'Failed to save tag.');
        setFormError(message);
        toast.error(message);
      }
    }
  }

  async function handleConfirmDelete() {
    if (!tagToDelete) return;
    const target = tagToDelete;
    try {
      const res = await deleteTag(target.id).unwrap();
      showPegattoRevalidationToast(res, `Deleted tag "${target.name}".`);
      setTagToDelete(null);
    } catch (err) {
      toast.error(getPegattoApiErrorMessage(err, 'Failed to delete tag.'));
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tags..."
            aria-label="Search tags"
            className="mb-0 border-border bg-background pl-8 text-foreground"
          />
        </div>

        <Button
          type="button"
          onClick={openCreateDrawer}
          className="shrink-0 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Tag
        </Button>
      </div>

      {/* Content */}
      {isLoading ? (
        <Card aria-busy="true" aria-label="Loading tags" className="border-border bg-card">
          <CardContent className="space-y-3 p-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center justify-between gap-4">
                <Skeleton className="h-5 w-32 rounded-full" />
                <Skeleton className="h-4 w-28" />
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
              Unable to load tags
            </CardTitle>
            <CardDescription>
              {getPegattoApiErrorMessage(error, 'Failed to load tags.')}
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
      ) : tags.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <Hash className="h-9 w-9 text-muted-foreground" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">No tags found</p>
              <p className="text-xs text-muted-foreground">
                Create normalized `#tag` labels shared across Pegatto blog posts and landing pages.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openCreateDrawer}
              className="border-border text-foreground"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Tag
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden border-border bg-card py-0">
          <Table>
            <TableHeader>
              <TableRow className="border-border bg-muted/40 hover:bg-muted/40">
                <TableHead>Tag Name</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tags.map((tag) => (
                <TableRow key={tag.id} className="border-border">
                  <TableCell>
                    <Badge variant="secondary" className="font-mono text-xs">
                      {tag.name}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {tag.slug}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatPegattoDateTime(tag.updated_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => openEditDrawer(tag)}
                        className="border-border text-foreground"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => setTagToDelete(tag)}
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

      {/* Create / Edit Drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="border-l border-border bg-card text-foreground sm:max-w-md">
          <SheetHeader className="border-b border-border pb-4">
            <SheetTitle className="text-foreground">
              {editingTag ? 'Edit Tag' : 'New Tag'}
            </SheetTitle>
            <SheetDescription className="text-muted-foreground">
              Tags are automatically normalized with a leading `#` and lowercase slug.
            </SheetDescription>
          </SheetHeader>

          <form
            onSubmit={handleSubmit}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor={nameInputId} className="text-foreground">
                  Tag Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={nameInputId}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (fieldErrors.name) {
                      setFieldErrors((prev) => ({ ...prev, name: '' }));
                    }
                  }}
                  placeholder="e.g. automation"
                  aria-invalid={Boolean(fieldErrors.name)}
                  className="mb-0 border-border bg-background text-foreground"
                />
                {fieldErrors.name ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.name}
                  </p>
                ) : null}
              </div>

              <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Normalized preview</span>
                  <Badge variant="secondary" className="font-mono text-xs">
                    {normalizedPreview}
                  </Badge>
                </div>
                <p className="mt-1.5 text-muted-foreground">
                  Auto-slug:{' '}
                  <span className="font-mono text-foreground">{slugPreview}</span>
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={slugInputId} className="text-foreground">
                  Slug (optional)
                </Label>
                <Input
                  id={slugInputId}
                  value={slug}
                  onChange={(event) => {
                    setSlug(event.target.value);
                    if (fieldErrors.slug) {
                      setFieldErrors((prev) => ({ ...prev, slug: '' }));
                    }
                  }}
                  placeholder="Auto-generated from tag name"
                  aria-invalid={Boolean(fieldErrors.slug)}
                  className="mb-0 border-border bg-background font-mono text-sm text-foreground"
                />
                {fieldErrors.slug ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.slug}
                  </p>
                ) : null}
              </div>

              {formError ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {formError}
                </p>
              ) : null}
            </div>

            <SheetFooter className="border-t border-border sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDrawerOpen(false)}
                disabled={isSaving}
                className="border-border text-foreground"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Saving...
                  </>
                ) : (
                  'Save Tag'
                )}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDeleteDialog
        open={tagToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setTagToDelete(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete Tag"
        description={
          tagToDelete
            ? `Delete tag "${tagToDelete.name}"? It will be detached from all posts and landing pages.`
            : undefined
        }
        itemType="tag"
        isDeleting={isDeleting}
      />
    </div>
  );
}
