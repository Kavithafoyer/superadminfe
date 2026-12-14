'use client';

import React, { useId, useMemo, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
  PEGATTO_AUTHOR_ROLES,
  type PegattoAuthor,
  type PegattoAuthorRole,
  type PegattoMediaRef,
  useCreatePegattoAuthorMutation,
  useDeletePegattoAuthorMutation,
  useGetPegattoAuthorsQuery,
  useUpdatePegattoAuthorMutation,
} from '@/service/api/pegattoCmsApi';
import { PegattoMediaPickerField } from '../media/PegattoMediaPickerField';
import { getPegattoApiErrorMessage } from '../media/PegattoMediaPickerModal';
import { extractPegattoFieldErrors } from './blogHelpers';

const ROLE_LABELS = new Map<PegattoAuthorRole, string>(
  PEGATTO_AUTHOR_ROLES.map((item) => [item.value, item.label]),
);

const AUTHOR_ROLE_ITEMS = PEGATTO_AUTHOR_ROLES.map((role) => ({
  value: role.value,
  label: role.label,
}));

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Blog authors management tab with R2 avatar picker, role selection, and duplicate-email error mapping. */
export function AuthorsTab() {
  const nameInputId = useId();
  const emailInputId = useId();
  const roleSelectId = useId();
  const jobTitleInputId = useId();
  const bioInputId = useId();
  const linkedinInputId = useId();

  const [search, setSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingAuthor, setEditingAuthor] = useState<PegattoAuthor | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<PegattoAuthorRole>('author');
  const [jobTitle, setJobTitle] = useState('');
  const [avatar, setAvatar] = useState<number | null>(null);
  const [avatarMedia, setAvatarMedia] = useState<PegattoMediaRef | null>(null);
  const [bio, setBio] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [authorToDelete, setAuthorToDelete] = useState<PegattoAuthor | null>(null);

  const { data: authors = [], isLoading, isError, error, refetch } =
    useGetPegattoAuthorsQuery();

  const [createAuthor, { isLoading: isCreating }] = useCreatePegattoAuthorMutation();
  const [updateAuthor, { isLoading: isUpdating }] = useUpdatePegattoAuthorMutation();
  const [deleteAuthor, { isLoading: isDeleting }] = useDeletePegattoAuthorMutation();

  const isSaving = isCreating || isUpdating;

  const filteredAuthors = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return authors;
    return authors.filter(
      (author) =>
        author.name.toLowerCase().includes(query) ||
        author.email.toLowerCase().includes(query) ||
        author.job_title.toLowerCase().includes(query),
    );
  }, [authors, search]);

  function openCreateDrawer() {
    setEditingAuthor(null);
    setName('');
    setEmail('');
    setRole('author');
    setJobTitle('');
    setAvatar(null);
    setAvatarMedia(null);
    setBio('');
    setLinkedin('');
    setFieldErrors({});
    setFormError(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(author: PegattoAuthor) {
    setEditingAuthor(author);
    setName(author.name);
    setEmail(author.email);
    setRole(author.role);
    setJobTitle(author.job_title ?? '');
    setAvatar(author.avatar ?? null);
    setAvatarMedia(
      author.avatar !== null ? (author.resolved_media?.[String(author.avatar)] ?? null) : null,
    );
    setBio(author.bio ?? '');
    setLinkedin(author.linkedin ?? '');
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
      email: email.trim(),
      role,
      job_title: jobTitle.trim(),
      avatar,
      bio: bio.trim(),
      linkedin: linkedin.trim(),
    };

    try {
      if (editingAuthor) {
        const res = await updateAuthor({
          id: editingAuthor.id,
          body: payload,
        }).unwrap();
        toast.success(`Updated author "${res.name}".`);
      } else {
        const res = await createAuthor(payload).unwrap();
        toast.success(`Created author "${res.name}".`);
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
        const message = getPegattoApiErrorMessage(err, 'Failed to save author.');
        setFormError(message);
        toast.error(message);
      }
    }
  }

  async function handleConfirmDelete() {
    if (!authorToDelete) return;
    const target = authorToDelete;
    try {
      await deleteAuthor(target.id).unwrap();
      toast.success(`Deleted author "${target.name}".`);
      setAuthorToDelete(null);
    } catch (err) {
      toast.error(getPegattoApiErrorMessage(err, 'Failed to delete author.'));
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
            placeholder="Filter authors by name, email, or title..."
            aria-label="Filter authors"
            className="mb-0 border-border bg-background pl-8 text-foreground"
          />
        </div>

        <Button
          type="button"
          onClick={openCreateDrawer}
          className="shrink-0 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Author
        </Button>
      </div>

      {/* Content */}
      {isLoading ? (
        <Card aria-busy="true" aria-label="Loading authors" className="border-border bg-card">
          <CardContent className="space-y-3 p-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  <Skeleton className="h-4 w-40" />
                </div>
                <Skeleton className="h-4 w-44" />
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
              Unable to load authors
            </CardTitle>
            <CardDescription>
              {getPegattoApiErrorMessage(error, 'Failed to load authors.')}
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
      ) : filteredAuthors.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <Users className="h-9 w-9 text-muted-foreground" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">No authors found</p>
              <p className="text-xs text-muted-foreground">
                Add Pegatto authors and editors to assign bylines on blog articles.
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
              New Author
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden border-border bg-card py-0">
          <Table>
            <TableHeader>
              <TableRow className="border-border bg-muted/40 hover:bg-muted/40">
                <TableHead>Author</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>LinkedIn</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAuthors.map((author) => {
                const avatarRef =
                  author.avatar !== null
                    ? author.resolved_media?.[String(author.avatar)]
                    : undefined;
                return (
                  <TableRow key={author.id} className="border-border">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-xs font-semibold text-muted-foreground">
                          {avatarRef?.url ? (
                            <img
                              src={avatarRef.url}
                              alt={avatarRef.alt || author.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span>{getInitials(author.name)}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {author.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {author.job_title || 'No job title'}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {author.email}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {ROLE_LABELS.get(author.role) ?? author.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {author.linkedin ? (
                        <a
                          href={author.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          Profile
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => openEditDrawer(author)}
                          className="border-border text-foreground"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => setAuthorToDelete(author)}
                          className="border-border text-destructive hover:bg-destructive/10 hover:text-destructive"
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

      {/* Create / Edit Drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="border-l border-border bg-card text-foreground sm:max-w-lg">
          <SheetHeader className="border-b border-border pb-4">
            <SheetTitle className="text-foreground">
              {editingAuthor ? 'Edit Author' : 'New Author'}
            </SheetTitle>
            <SheetDescription className="text-muted-foreground">
              Manage Pegatto author profile details, role, and R2 avatar.
            </SheetDescription>
          </SheetHeader>

          <form
            onSubmit={handleSubmit}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-2">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor={nameInputId} className="text-foreground">
                    Name <span className="text-destructive">*</span>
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
                    placeholder="Ava Patel"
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
                  <Label htmlFor={emailInputId} className="text-foreground">
                    Email <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id={emailInputId}
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (fieldErrors.email) {
                        setFieldErrors((prev) => ({ ...prev, email: '' }));
                      }
                    }}
                    placeholder="ava@pegatto.com"
                    aria-invalid={Boolean(fieldErrors.email)}
                    className="mb-0 border-border bg-background text-foreground"
                  />
                  {fieldErrors.email ? (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {fieldErrors.email}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor={roleSelectId} className="text-foreground">
                    Role
                  </Label>
                  <Select
                    value={role}
                    items={AUTHOR_ROLE_ITEMS}
                    onValueChange={(value) => {
                      if (value) {
                        setRole(value as PegattoAuthorRole);
                      }
                    }}
                  >
                    <SelectTrigger
                      id={roleSelectId}
                      className="border-border bg-background text-foreground"
                    >
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      {AUTHOR_ROLE_ITEMS.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldErrors.role ? (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {fieldErrors.role}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={jobTitleInputId} className="text-foreground">
                    Job Title
                  </Label>
                  <Input
                    id={jobTitleInputId}
                    value={jobTitle}
                    onChange={(event) => {
                      setJobTitle(event.target.value);
                      if (fieldErrors.job_title) {
                        setFieldErrors((prev) => ({ ...prev, job_title: '' }));
                      }
                    }}
                    placeholder="Head of Content"
                    aria-invalid={Boolean(fieldErrors.job_title)}
                    className="mb-0 border-border bg-background text-foreground"
                  />
                  {fieldErrors.job_title ? (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {fieldErrors.job_title}
                    </p>
                  ) : null}
                </div>
              </div>

              <PegattoMediaPickerField
                label="Avatar"
                description="Square portrait uploaded to Cloudflare R2."
                value={avatar}
                media={avatarMedia}
                acceptTypes="image"
                error={fieldErrors.avatar}
                onChange={(mediaId, mediaRef) => {
                  setAvatar(mediaId);
                  setAvatarMedia(mediaId !== null ? (mediaRef ?? null) : null);
                  if (fieldErrors.avatar) {
                    setFieldErrors((prev) => ({ ...prev, avatar: '' }));
                  }
                }}
              />

              <div className="space-y-1.5">
                <Label htmlFor={bioInputId} className="text-foreground">
                  Bio
                </Label>
                <Textarea
                  id={bioInputId}
                  rows={3}
                  value={bio}
                  onChange={(event) => {
                    setBio(event.target.value);
                    if (fieldErrors.bio) {
                      setFieldErrors((prev) => ({ ...prev, bio: '' }));
                    }
                  }}
                  placeholder="Short author biography displayed on blog articles"
                  aria-invalid={Boolean(fieldErrors.bio)}
                  className="border-border bg-background text-foreground"
                />
                {fieldErrors.bio ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.bio}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={linkedinInputId} className="text-foreground">
                  LinkedIn URL
                </Label>
                <Input
                  id={linkedinInputId}
                  value={linkedin}
                  onChange={(event) => {
                    setLinkedin(event.target.value);
                    if (fieldErrors.linkedin) {
                      setFieldErrors((prev) => ({ ...prev, linkedin: '' }));
                    }
                  }}
                  placeholder="https://linkedin.com/in/username"
                  aria-invalid={Boolean(fieldErrors.linkedin)}
                  className="mb-0 border-border bg-background text-foreground"
                />
                {fieldErrors.linkedin ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.linkedin}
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
                  'Save Author'
                )}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDeleteDialog
        open={authorToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setAuthorToDelete(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete Author"
        description={
          authorToDelete
            ? `Delete author "${authorToDelete.name}"? Posts written by them will keep their content without an assigned author.`
            : undefined
        }
        itemType="author"
        isDeleting={isDeleting}
      />
    </div>
  );
}
