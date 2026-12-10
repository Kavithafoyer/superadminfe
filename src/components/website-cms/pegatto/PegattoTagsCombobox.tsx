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
  useCreatePegattoTagMutation,
  useGetPegattoTagsQuery,
} from '@/service/api/pegattoCmsApi';

export interface PegattoTagOption {
  id: number;
  name: string;
  slug: string;
}

export interface PegattoTagsComboboxProps {
  selectedIds: number[];
  selectedSummaries?: PegattoTagOption[];
  onChange: (ids: number[], summaries?: PegattoTagOption[]) => void;
  disabled?: boolean;
  error?: string;
}

/** Normalize raw tag search input into lowercase slug form without spaces or leading `#`. */
export function normalizePegattoTag(raw: string): string {
  return raw.trim().replace(/^#+/, '').replace(/\s+/g, '').toLowerCase();
}

function getTagErrorMessage(err: unknown, fallback: string): string {
  if (!err || typeof err !== 'object') return fallback;
  if ('data' in err && err.data && typeof err.data === 'object') {
    const data = err.data as Record<string, unknown>;
    for (const key of ['detail', 'message', 'error', 'name', 'slug']) {
      const value = data[key];
      if (typeof value === 'string' && value.trim()) return value.trim();
      if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim()) {
        return value[0].trim();
      }
    }
  }
  if ('message' in err && typeof (err as { message?: unknown }).message === 'string') {
    const msg = (err as { message: string }).message.trim();
    if (msg) return msg;
  }
  return fallback;
}

/** Multi-select tag combobox with debounced server search and 1-click inline tag creation. */
export function PegattoTagsCombobox({
  selectedIds,
  selectedSummaries,
  onChange,
  disabled = false,
  error,
}: PegattoTagsComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [cachedTags, setCachedTags] = useState<Record<number, PegattoTagOption>>({});

  const debouncedSearch = useDebounce(search, 250);

  const { data: fetchedTags = [], isLoading, isFetching } = useGetPegattoTagsQuery(
    { search: debouncedSearch.trim() || undefined },
    { skip: disabled },
  );

  const [createTag, { isLoading: isCreating }] = useCreatePegattoTagMutation();

  const tagMap = useMemo(() => {
    const map = new Map<number, PegattoTagOption>();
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

  const resolvedSelectedTags = useMemo<PegattoTagOption[]>(
    () =>
      selectedIds.map((id) => {
        const found = tagMap.get(id);
        return found ?? { id, name: `#${id}`, slug: String(id) };
      }),
    [selectedIds, tagMap],
  );

  const normalizedQuery = normalizePegattoTag(search);
  const canCreateQuery = /[a-z0-9]/.test(normalizedQuery);
  const hasExactMatch = useMemo(() => {
    if (!canCreateQuery) return true;
    return fetchedTags.some((tag) => {
      const tagCore = normalizePegattoTag(tag.name);
      return tagCore === normalizedQuery || tag.slug.toLowerCase() === normalizedQuery;
    });
  }, [canCreateQuery, fetchedTags, normalizedQuery]);

  function emitSelection(nextIds: number[], extraTag?: PegattoTagOption) {
    const nextMap = new Map(tagMap);
    if (extraTag) {
      nextMap.set(extraTag.id, extraTag);
      setCachedTags((prev) => ({ ...prev, [extraTag.id]: extraTag }));
    }
    const nextSummaries = nextIds.map(
      (id) => nextMap.get(id) ?? { id, name: `#${id}`, slug: String(id) },
    );
    onChange(nextIds, nextSummaries);
  }

  function handleToggleTag(tag: PegattoTagOption) {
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

  async function handleCreateTag(normalizedSlug: string) {
    setCreateError(null);
    try {
      const created = await createTag({ name: `#${normalizedSlug}` }).unwrap();
      const option: PegattoTagOption = {
        id: created.id,
        name: created.name,
        slug: created.slug,
      };
      const nextIds = selectedIds.includes(created.id)
        ? selectedIds
        : [...selectedIds, created.id];
      emitSelection(nextIds, option);
      setSearch('');
      toast.success(`Created tag "${created.name}".`);
    } catch (err) {
      const message = getTagErrorMessage(err, 'Failed to create tag.');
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
              className="gap-1 pr-1 font-mono text-xs text-foreground"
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

          <PopoverContent align="start" className="w-72 border border-border bg-popover p-2.5 text-popover-foreground">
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
                  className="mb-0 h-8 pl-8 text-xs border-border bg-background text-foreground"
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
                      const option: PegattoTagOption = {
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
                          <span className="truncate font-mono">{tag.name}</span>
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
                    onClick={() => void handleCreateTag(normalizedQuery)}
                    className="w-full justify-start gap-1.5 text-xs text-primary hover:bg-muted hover:text-primary"
                  >
                    {isCreating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {`Create #${normalizedQuery}`}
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
