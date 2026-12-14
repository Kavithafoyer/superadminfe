'use client';

import React, { useId, useMemo, useState } from 'react';
import {
  AlertCircle,
  FolderOpen,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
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
import { Textarea } from '@/components/ui/textarea';
import {
  type PegattoCategory,
  useCreatePegattoCategoryMutation,
  useDeletePegattoCategoryMutation,
  useGetPegattoCategoriesQuery,
  useUpdatePegattoCategoryMutation,
} from '@/service/api/pegattoCmsApi';
import { getPegattoApiErrorMessage } from '../media/PegattoMediaPickerModal';
import {
  extractPegattoFieldErrors,
  formatPegattoDateTime,
  formatPegattoSlug,
  showPegattoRevalidationToast,
} from './blogHelpers';

/** Blog & Media categories management tab with create/edit drawer and delete confirmation. */
export function CategoriesTab() {
  const nameInputId = useId();
  const slugInputId = useId();
  const descInputId = useId();

  const [search, setSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<PegattoCategory | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [description, setDescription] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<PegattoCategory | null>(null);

  const { data: categories = [], isLoading, isError, error, refetch } =
    useGetPegattoCategoriesQuery();

  const [createCategory, { isLoading: isCreating }] = useCreatePegattoCategoryMutation();
  const [updateCategory, { isLoading: isUpdating }] = useUpdatePegattoCategoryMutation();
  const [deleteCategory, { isLoading: isDeleting }] = useDeletePegattoCategoryMutation();

  const isSaving = isCreating || isUpdating;

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(query) ||
        cat.slug.toLowerCase().includes(query) ||
        cat.description.toLowerCase().includes(query),
    );
  }, [categories, search]);

  function openCreateDrawer() {
    setEditingCategory(null);
    setName('');
    setSlug('');
    setSlugManuallyEdited(false);
    setDescription('');
    setFieldErrors({});
    setFormError(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(category: PegattoCategory) {
    setEditingCategory(category);
    setName(category.name);
    setSlug(category.slug);
    setSlugManuallyEdited(true);
    setDescription(category.description ?? '');
    setFieldErrors({});
    setFormError(null);
    setDrawerOpen(true);
  }

  function handleNameChange(nextName: string) {
    setName(nextName);
    if (!editingCategory && !slugManuallyEdited) {
      setSlug(formatPegattoSlug(nextName));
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
      description: description.trim(),
    };

    try {
      if (editingCategory) {
        const res = await updateCategory({
          id: editingCategory.id,
          body: payload,
        }).unwrap();
        showPegattoRevalidationToast(res, `Updated category "${res.name}".`);
      } else {
        const res = await createCategory(payload).unwrap();
        showPegattoRevalidationToast(res, `Created category "${res.name}".`);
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
        const message = getPegattoApiErrorMessage(err, 'Failed to save category.');
        setFormError(message);
        toast.error(message);
      }
    }
  }

  async function handleConfirmDelete() {
    if (!categoryToDelete) return;
    const target = categoryToDelete;
    try {
      const res = await deleteCategory(target.id).unwrap();
      showPegattoRevalidationToast(res, `Deleted category "${target.name}".`);
      setCategoryToDelete(null);
    } catch (err) {
      toast.error(getPegattoApiErrorMessage(err, 'Failed to delete category.'));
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
            placeholder="Filter categories..."
            aria-label="Filter categories"
            className="mb-0 border-border bg-background pl-8 text-foreground"
          />
        </div>

        <Button
          type="button"
          onClick={openCreateDrawer}
          className="shrink-0 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Category
        </Button>
      </div>

      {/* Content */}
      {isLoading ? (
        <Card aria-busy="true" aria-label="Loading categories" className="border-border bg-card">
          <CardContent className="space-y-3 p-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center justify-between gap-4">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-4 w-32" />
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
              Unable to load categories
            </CardTitle>
            <CardDescription>
              {getPegattoApiErrorMessage(error, 'Failed to load categories.')}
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
      ) : filteredCategories.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <FolderOpen className="h-9 w-9 text-muted-foreground" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">No categories found</p>
              <p className="text-xs text-muted-foreground">
                Create a category to organize Pegatto blog posts and media assets.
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
              New Category
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden border-border bg-card py-0">
          <Table>
            <TableHeader>
              <TableRow className="border-border bg-muted/40 hover:bg-muted/40">
                <TableHead>Name</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCategories.map((category) => (
                <TableRow key={category.id} className="border-border">
                  <TableCell className="font-medium text-foreground">
                    {category.name}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {category.slug}
                  </TableCell>
                  <TableCell className="max-w-sm whitespace-normal text-xs text-muted-foreground">
                    {category.description || '—'}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatPegattoDateTime(category.updated_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => openEditDrawer(category)}
                        className="border-border text-foreground"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => setCategoryToDelete(category)}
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
              {editingCategory ? 'Edit Category' : 'New Category'}
            </SheetTitle>
            <SheetDescription className="text-muted-foreground">
              Organize Pegatto blog posts under clear topical categories.
            </SheetDescription>
          </SheetHeader>

          <form
            onSubmit={handleSubmit}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor={nameInputId} className="text-foreground">
                  Category Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={nameInputId}
                  value={name}
                  onChange={(event) => handleNameChange(event.target.value)}
                  placeholder="e.g. Product Updates"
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
                  Slug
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
                  placeholder="product-updates"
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

              <div className="space-y-1.5">
                <Label htmlFor={descInputId} className="text-foreground">
                  Description
                </Label>
                <Textarea
                  id={descInputId}
                  rows={3}
                  value={description}
                  onChange={(event) => {
                    setDescription(event.target.value);
                    if (fieldErrors.description) {
                      setFieldErrors((prev) => ({ ...prev, description: '' }));
                    }
                  }}
                  placeholder="Short editorial summary for this category"
                  aria-invalid={Boolean(fieldErrors.description)}
                  className="border-border bg-background text-foreground"
                />
                {fieldErrors.description ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.description}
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
                  'Save Category'
                )}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDeleteDialog
        open={categoryToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setCategoryToDelete(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete Category"
        description={
          categoryToDelete
            ? `Delete category "${categoryToDelete.name}"? Posts referencing it will become uncategorized.`
            : undefined
        }
        itemType="category"
        isDeleting={isDeleting}
      />
    </div>
  );
}
