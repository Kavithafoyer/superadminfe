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
import { Textarea } from '@/components/ui/textarea';
import {
  type FoyertechBlogCategory,
  useCreateFoyertechBlogCategoryMutation,
  useDeleteFoyertechBlogCategoryMutation,
  useGetFoyertechBlogCategoriesQuery,
  useUpdateFoyertechBlogCategoryMutation,
} from '@/service/api/foyertechCmsApi';
import {
  applyBlogFormMutationError,
  formatBlogDateTime,
  formatBlogSlug,
  getFoyertechBlogApiErrorMessage,
  showBlogRevalidationToast,
} from './blogHelpers';

/** Foyertech blog categories management tab with display order, create/edit drawer, and 409-safe delete. */
export function FoyertechCategoriesTab() {
  const nameInputId = useId();
  const slugInputId = useId();
  const displayOrderInputId = useId();
  const descInputId = useId();

  const [search, setSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<FoyertechBlogCategory | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [displayOrder, setDisplayOrder] = useState('0');
  const [description, setDescription] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<FoyertechBlogCategory | null>(null);

  const { data: categories = [], isLoading, isError, error, refetch } =
    useGetFoyertechBlogCategoriesQuery();

  const [createCategory, { isLoading: isCreating }] =
    useCreateFoyertechBlogCategoryMutation();
  const [updateCategory, { isLoading: isUpdating }] =
    useUpdateFoyertechBlogCategoryMutation();
  const [deleteCategory, { isLoading: isDeleting }] =
    useDeleteFoyertechBlogCategoryMutation();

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
    setDisplayOrder('0');
    setDescription('');
    setFieldErrors({});
    setFormError(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(category: FoyertechBlogCategory) {
    setEditingCategory(category);
    setName(category.name);
    setSlug(category.slug);
    setSlugManuallyEdited(true);
    setDisplayOrder(String(category.display_order ?? 0));
    setDescription(category.description ?? '');
    setFieldErrors({});
    setFormError(null);
    setDrawerOpen(true);
  }

  function handleNameChange(nextName: string) {
    setName(nextName);
    if (!editingCategory && !slugManuallyEdited) {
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

    const parsedOrder = Number.parseInt(displayOrder, 10);
    const payload = {
      name: name.trim(),
      slug: slug.trim() || undefined,
      description: description.trim(),
      display_order: Number.isFinite(parsedOrder) ? parsedOrder : 0,
    };

    try {
      if (editingCategory) {
        const res = await updateCategory({
          id: editingCategory.id,
          body: payload,
        }).unwrap();
        showBlogRevalidationToast(res, `Updated category "${res.name}".`);
      } else {
        const res = await createCategory(payload).unwrap();
        showBlogRevalidationToast(res, `Created category "${res.name}".`);
      }
      setDrawerOpen(false);
    } catch (err) {
      applyBlogFormMutationError(
        err,
        'Failed to save category.',
        setFieldErrors,
        setFormError,
      );
    }
  }

  async function handleConfirmDelete() {
    if (!categoryToDelete) return;
    const target = categoryToDelete;
    try {
      const res = await deleteCategory(target.id).unwrap();
      showBlogRevalidationToast(res, `Deleted category "${target.name}".`);
      setCategoryToDelete(null);
    } catch (err) {
      setCategoryToDelete(null);
      toast.error(getFoyertechBlogApiErrorMessage(err, 'Failed to delete category.'));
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
              {getFoyertechBlogApiErrorMessage(error, 'Failed to load categories.')}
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
                Create a category to organize Foyertech blog articles.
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
                <TableHead className="w-20">Order</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead className="text-right">Posts</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCategories.map((category) => (
                <TableRow key={category.id} className="border-border">
                  <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                    {category.display_order}
                  </TableCell>
                  <TableCell className="max-w-sm whitespace-normal">
                    <p className="font-medium text-foreground">{category.name}</p>
                    {category.description ? (
                      <p className="truncate text-xs text-muted-foreground">
                        {category.description}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {category.slug}
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant="secondary" className="font-mono text-xs tabular-nums">
                      {category.post_count}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatBlogDateTime(category.updated_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        aria-label={`Edit ${category.name}`}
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
                        aria-label={`Delete ${category.name}`}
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
              Organize Foyertech blog articles under clear topical categories.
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
                  placeholder="e.g. AI Engineering"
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
                  placeholder="ai-engineering"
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
                <Label htmlFor={displayOrderInputId} className="text-foreground">
                  Display Order
                </Label>
                <Input
                  id={displayOrderInputId}
                  type="number"
                  min={0}
                  value={displayOrder}
                  onChange={(event) => {
                    setDisplayOrder(event.target.value);
                    if (fieldErrors.display_order) {
                      setFieldErrors((prev) => ({ ...prev, display_order: '' }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.display_order)}
                  className="mb-0 border-border bg-background text-foreground"
                />
                {fieldErrors.display_order ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.display_order}
                  </p>
                ) : null}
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
            ? `Delete category "${categoryToDelete.name}"? Categories with assigned posts cannot be deleted until reassigned.`
            : undefined
        }
        itemType="category"
        isDeleting={isDeleting}
      />
    </div>
  );
}
