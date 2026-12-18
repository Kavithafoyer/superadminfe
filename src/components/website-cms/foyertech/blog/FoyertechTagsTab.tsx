'use client';

import React, { useId, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tag,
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
  type FoyertechBlogTag,
  useCreateFoyertechBlogTagMutation,
  useDeleteFoyertechBlogTagMutation,
  useGetFoyertechBlogTagsQuery,
  useUpdateFoyertechBlogTagMutation,
} from '@/service/api/foyertechCmsApi';
import {
  applyBlogFormMutationError,
  formatBlogDateTime,
  formatBlogSlug,
  getFoyertechBlogApiErrorMessage,
  showBlogRevalidationToast,
} from './blogHelpers';

/** Foyertech blog plain-label tags management tab with server search, inline 400 errors, and safe delete. */
export function FoyertechTagsTab() {
  const nameInputId = useId();
  const slugInputId = useId();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<FoyertechBlogTag | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [tagToDelete, setTagToDelete] = useState<FoyertechBlogTag | null>(null);

  const { data: tags = [], isLoading, isError, error, refetch } =
    useGetFoyertechBlogTagsQuery({ search: debouncedSearch.trim() || undefined });

  const [createTag, { isLoading: isCreating }] = useCreateFoyertechBlogTagMutation();
  const [updateTag, { isLoading: isUpdating }] = useUpdateFoyertechBlogTagMutation();
  const [deleteTag, { isLoading: isDeleting }] = useDeleteFoyertechBlogTagMutation();

  const isSaving = isCreating || isUpdating;

  function openCreateDrawer() {
    setEditingTag(null);
    setName('');
    setSlug('');
    setSlugManuallyEdited(false);
    setFieldErrors({});
    setFormError(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(tag: FoyertechBlogTag) {
    setEditingTag(tag);
    setName(tag.name);
    setSlug(tag.slug);
    setSlugManuallyEdited(true);
    setFieldErrors({});
    setFormError(null);
    setDrawerOpen(true);
  }

  function handleNameChange(nextName: string) {
    setName(nextName);
    if (!editingTag && !slugManuallyEdited) {
      setSlug(formatBlogSlug(nextName));
    }
    if (fieldErrors.name) {
      setFieldErrors((prev) => ({ ...prev, name: '' }));
    }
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
        showBlogRevalidationToast(res, `Updated tag "${res.name}".`);
      } else {
        const res = await createTag(payload).unwrap();
        showBlogRevalidationToast(res, `Created tag "${res.name}".`);
      }
      setDrawerOpen(false);
    } catch (err) {
      applyBlogFormMutationError(
        err,
        'Failed to save tag.',
        setFieldErrors,
        setFormError,
      );
    }
  }

  async function handleConfirmDelete() {
    if (!tagToDelete) return;
    const target = tagToDelete;
    try {
      const res = await deleteTag(target.id).unwrap();
      showBlogRevalidationToast(res, `Deleted tag "${target.name}".`);
      setTagToDelete(null);
    } catch (err) {
      setTagToDelete(null);
      toast.error(getFoyertechBlogApiErrorMessage(err, 'Failed to delete tag.'));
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
              {getFoyertechBlogApiErrorMessage(error, 'Failed to load tags.')}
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
            <Tag className="h-9 w-9 text-muted-foreground" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">No tags found</p>
              <p className="text-xs text-muted-foreground">
                Create plain-label topic tags to organize Foyertech blog articles.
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
                    <Badge variant="secondary" className="text-xs">
                      {tag.name}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {tag.slug}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatBlogDateTime(tag.updated_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        aria-label={`Edit ${tag.name}`}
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
                        aria-label={`Delete ${tag.name}`}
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
              Tags use clear human-readable labels and auto-generated URL slugs.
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
                  onChange={(event) => handleNameChange(event.target.value)}
                  placeholder="e.g. AI Automation"
                  aria-invalid={Boolean(fieldErrors.name)}
                  className="mb-0 border-border bg-background text-foreground"
                />
                {fieldErrors.name ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.name}
                  </p>
                ) : null}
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
                    setSlugManuallyEdited(true);
                    if (fieldErrors.slug) {
                      setFieldErrors((prev) => ({ ...prev, slug: '' }));
                    }
                  }}
                  placeholder="ai-automation"
                  aria-invalid={Boolean(fieldErrors.slug)}
                  className="mb-0 border-border bg-background font-mono text-sm text-foreground"
                />
                {fieldErrors.slug ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.slug}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Leave blank to let the server generate a slug automatically.
                  </p>
                )}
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
            ? `Delete tag "${tagToDelete.name}"? It will be detached from all Foyertech blog articles.`
            : undefined
        }
        itemType="tag"
        isDeleting={isDeleting}
      />
    </div>
  );
}
