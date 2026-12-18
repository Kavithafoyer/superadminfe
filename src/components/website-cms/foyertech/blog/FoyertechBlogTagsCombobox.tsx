'use client';

import React, { useMemo, useState } from 'react';
import { Check, Loader2, Plus, Search, Tag, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';
import {
  type FoyertechBlogSummaryRef,
  useCreateFoyertechBlogTagMutation,
  useGetFoyertechBlogTagsQuery,
} from '@/service/api/foyertechCmsApi';
import {
  formatBlogSlug,
  getFoyertechBlogApiErrorMessage,
  showBlogRevalidationToast,
} from './blogHelpers';

export interface FoyertechBlogTagsComboboxProps {
  selectedIds: number[];
  selectedSummaries?: FoyertechBlogSummaryRef[];
  onChange: (ids: number[], summaries?: FoyertechBlogSummaryRef[]) => void;
  disabled?: boolean;
  error?: string;
}

/** Multi-select plain-label tag combobox with debounced server search and 1-click inline tag creation. */
export function FoyertechBlogTagsCombobox({
  selectedIds,
  selectedSummaries,
  onChange,
  disabled = false,
  error,
}: FoyertechBlogTagsComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [cachedTags, setCachedTags] = useState<Record<number, FoyertechBlogSummaryRef>>({});

  const debouncedSearch = useDebounce(search, 250);

  const { data: fetchedTags = [], isLoading, isFetching } = useGetFoyertechBlogTagsQuery(
    { search: debouncedSearch.trim() || undefined },
    { skip: disabled },
  );

  const [createTag, { isLoading: isCreating }] = useCreateFoyertechBlogTagMutation();

  const tagMap = useMemo(() => {
    const map = new Map<number, FoyertechBlogSummaryRef>();
    for (const entry of Object.values(cachedTags)) {
      map.set(entry.id, entry);
    }
    if (selectedSummaries) {
      for (const summary of selectedSummaries) {
        map.set(summary.id, summary);
      }
    }
    for (const tag of fetchedTags) {
      map.set(tag.id, { id: tag.id, name: tag.name, slug: tag.slug });
    }
    return map;
  }, [cachedTags, selectedSummaries, fetchedTags]);

  const resolvedSelectedTags = useMemo<FoyertechBlogSummaryRef[]>(
    () =>
      selectedIds.map((id) => {
        const found = tagMap.get(id);
        return found ?? { id, name: `Tag ${id}`, slug: String(id) };
      }),
    [selectedIds, tagMap],
  );

  const trimmedQuery = search.trim();
  const canCreateQuery = trimmedQuery.length > 0;
  const hasExactMatch = useMemo(() => {
    if (!canCreateQuery) return true;
    const lowered = trimmedQuery.toLowerCase();
    const expectedSlug = formatBlogSlug(trimmedQuery);
    return fetchedTags.some((tag) => {
      if (tag.name.trim().toLowerCase() === lowered) return true;
      return Boolean(expectedSlug) && tag.slug.toLowerCase() === expectedSlug;
    });
  }, [canCreateQuery, fetchedTags, trimmedQuery]);

  function emitSelection(nextIds: number[], extraTag?: FoyertechBlogSummaryRef) {
    const nextMap = new Map(tagMap);
    if (extraTag) {
      nextMap.set(extraTag.id, extraTag);
      setCachedTags((prev) => ({ ...prev, [extraTag.id]: extraTag }));
    }
    const nextSummaries = nextIds.map(
      (id) => nextMap.get(id) ?? { id, name: `Tag ${id}`, slug: String(id) },
    );
    onChange(nextIds, nextSummaries);
  }

  function handleToggleTag(tag: FoyertechBlogSummaryRef) {
    setCreateError(null);
    if (selectedIds.includes(tag.id)) {
      emitSelection(selectedIds.filter((id) => id !== tag.id));
    } else {
      emitSelection([...selectedIds, tag.id], tag);
    }
  }

  function handleRemoveTag(idToRemove: number) {
    if (disabled) return;
    emitSelection(selectedIds.filter((id) => id !== idToRemove));
  }

  async function handleCreateTag(trimmedLabel: string) {
    setCreateError(null);
    try {
      const created = await createTag({ name: trimmedLabel }).unwrap();
      const option: FoyertechBlogSummaryRef = {
        id: created.id,
        name: created.name,
        slug: created.slug,
      };
      const nextIds = selectedIds.includes(created.id)
        ? selectedIds
        : [...selectedIds, created.id];
      emitSelection(nextIds, option);
      setSearch('');
      showBlogRevalidationToast(created, `Created tag "${created.name}".`);
    } catch (err) {
      const message = getFoyertechBlogApiErrorMessage(err, 'Failed to create tag.');
      setCreateError(message);
      toast.error(message);
    }
  }

  return (
    <div className="space-y-2">
      <div
        className={cn(
          'flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border bg-background p-2',
          error ? 'border-destructive' : 'border-border',
          disabled ? 'opacity-60' : '',
        )}
      >
        {resolvedSelectedTags.length > 0 ? (
          resolvedSelectedTags.map((tag) => (
            <Badge
              key={tag.id}
              variant="secondary"
              className="gap-1 pr-1 text-xs text-foreground"
            >
              <span>{tag.name}</span>
              <button
                type="button"
                disabled={disabled}
                aria-label={`Remove ${tag.name}`}
                onClick={() => handleRemoveTag(tag.id)}
                className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </Badge>
          ))
        ) : (
          <span className="px-1 text-xs text-muted-foreground">No tags selected</span>
        )}

        <Popover
          open={open}
          onOpenChange={(nextOpen) => {
            setOpen(nextOpen);
            if (!nextOpen) {
              setSearch('');
              setCreateError(null);
            }
          }}
        >
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={disabled}
              className="ml-auto border-border text-foreground"
            >
              <Tag className="h-3 w-3" aria-hidden="true" />
              Add Tags
            </Button>
          </PopoverTrigger>

          <PopoverContent
            align="start"
            className="w-72 border border-border bg-popover p-2.5 text-popover-foreground"
          >
            <div className="space-y-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    if (createError) setCreateError(null);
                  }}
                  placeholder="Search or create tag..."
                  aria-label="Search tags"
                  className="mb-0 h-8 border-border bg-background pl-8 text-xs text-foreground"
                />
              </div>

              {createError ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {createError}
                </p>
              ) : null}

              <ScrollArea className="max-h-48">
                <div className="space-y-1 pr-1">
                  {isLoading || isFetching ? (
                    <div className="flex items-center justify-center gap-2 py-4 text-xs text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      Searching tags...
                    </div>
                  ) : fetchedTags.length === 0 ? (
                    <p className="px-2 py-3 text-center text-xs text-muted-foreground">
                      No matching tags found.
                    </p>
                  ) : (
                    fetchedTags.map((tag) => {
                      const isSelected = selectedIds.includes(tag.id);
                      const option: FoyertechBlogSummaryRef = {
                        id: tag.id,
                        name: tag.name,
                        slug: tag.slug,
                      };
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => handleToggleTag(option)}
                          aria-pressed={isSelected}
                          className={cn(
                            'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-muted',
                            isSelected ? 'bg-muted font-medium text-foreground' : 'text-foreground',
                          )}
                        >
                          <span className="truncate">{tag.name}</span>
                          {isSelected ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                          ) : null}
                        </button>
                      );
                    })
                  )}
                </div>
              </ScrollArea>

              {canCreateQuery && !hasExactMatch ? (
                <div className="border-t border-border pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isCreating}
                    onClick={() => void handleCreateTag(trimmedQuery)}
                    className="w-full justify-start gap-1.5 text-xs text-primary hover:bg-muted hover:text-primary"
                  >
                    {isCreating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {`+ Create "${trimmedQuery}"`}
                  </Button>
                </div>
              ) : null}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
