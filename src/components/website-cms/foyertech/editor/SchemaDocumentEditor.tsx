'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, RefreshCw, RotateCcw, Save } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  type CmsDocumentDetail,
  type CmsDocumentSchema,
  type CmsFieldDef,
  type CmsMediaRef,
  type CmsPatchDocumentPayload,
  useGetFoyertechIndustryQuery,
  useGetFoyertechPageQuery,
  useGetFoyertechSchemasQuery,
  useGetFoyertechServiceQuery,
  usePatchFoyertechIndustryMutation,
  usePatchFoyertechPageMutation,
  usePatchFoyertechServiceMutation,
} from '@/service/api/foyertechCmsApi';
import { CmsPageHeader, type CmsBreadcrumbItem } from '../CmsPageHeader';
import { FieldRenderer } from './FieldRenderer';
import {
  buildDirtyPatchContent,
  extractFieldErrors,
  getTabSectionErrorCount,
  getTabTopLevelKeys,
} from './schemaHelpers';

export interface SchemaDocumentEditorProps {
  kind: 'page' | 'service' | 'industry';
  slug: string;
  backHref?: string;
}

const KIND_LABELS: Record<
  SchemaDocumentEditorProps['kind'],
  { plural: string; singular: string; defaultHref: string }
> = {
  page: {
    plural: 'Pages',
    singular: 'Page',
    defaultHref: '/website-cms/foyertech/pages',
  },
  service: {
    plural: 'Services',
    singular: 'Service',
    defaultHref: '/website-cms/foyertech/services',
  },
  industry: {
    plural: 'Industries',
    singular: 'Industry',
    defaultHref: '/website-cms/foyertech/industries',
  },
};

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function deepCloneValue<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => deepCloneValue(item)) as unknown as T;
  }
  if (isPlainRecord(value)) {
    const copy: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      copy[key] = deepCloneValue(val);
    }
    return copy as T;
  }
  return value;
}

function deepCloneRecord(value: unknown): Record<string, unknown> {
  return isPlainRecord(value) ? deepCloneValue(value) : {};
}

function isFullWidthField(field: CmsFieldDef): boolean {
  return (
    field.type === 'textarea' ||
    field.type === 'media' ||
    field.type === 'group' ||
    field.type === 'array'
  );
}

function getQueryErrorMessage(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'Failed to load CMS document.';
  }
  if ('data' in error && error.data && typeof error.data === 'object') {
    const data = error.data as Record<string, unknown>;
    for (const key of ['detail', 'message', 'error']) {
      if (typeof data[key] === 'string' && data[key].trim()) {
        return data[key].trim();
      }
    }
  }
  if ('error' in error && typeof (error as { error?: unknown }).error === 'string') {
    return (error as { error: string }).error;
  }
  if ('message' in error && typeof (error as { message?: unknown }).message === 'string') {
    return (error as { message: string }).message;
  }
  return 'Failed to load CMS document.';
}

function buildDocHydrationKey(
  kind: SchemaDocumentEditorProps['kind'],
  slug: string,
  doc?: CmsDocumentDetail,
): string | null {
  if (!doc) return null;
  return `${kind}:${slug}:${doc.id}:${doc.updated_at}`;
}

/** Schema-driven tabbed CMS document editor with dirty-section PATCH tracking and inline validation. */
export function SchemaDocumentEditor({
  kind,
  slug,
  backHref,
}: SchemaDocumentEditorProps) {
  const schemasQuery = useGetFoyertechSchemasQuery();
  const pageQuery = useGetFoyertechPageQuery(slug, { skip: kind !== 'page' });
  const serviceQuery = useGetFoyertechServiceQuery(slug, { skip: kind !== 'service' });
  const industryQuery = useGetFoyertechIndustryQuery(slug, { skip: kind !== 'industry' });

  const detailQuery =
    kind === 'page' ? pageQuery : kind === 'service' ? serviceQuery : industryQuery;

  const [patchPage, pagePatchState] = usePatchFoyertechPageMutation();
  const [patchService, servicePatchState] = usePatchFoyertechServiceMutation();
  const [patchIndustry, industryPatchState] = usePatchFoyertechIndustryMutation();

  const patchDocument =
    kind === 'page' ? patchPage : kind === 'service' ? patchService : patchIndustry;
  const isSaving =
    kind === 'page'
      ? pagePatchState.isLoading
      : kind === 'service'
        ? servicePatchState.isLoading
        : industryPatchState.isLoading;

  const doc = detailQuery.data;
  const schema: CmsDocumentSchema | undefined = useMemo(() => {
    const schemas = schemasQuery.data;
    if (!schemas) return undefined;
    if (kind === 'page') return schemas.pages[slug];
    if (kind === 'service') return schemas.service;
    return schemas.industry;
  }, [schemasQuery.data, kind, slug]);

  const initialHydrationKey = buildDocHydrationKey(kind, slug, doc);
  const hydratedKeyRef = useRef<string | null>(initialHydrationKey);

  const [serverSnapshot, setServerSnapshot] = useState<CmsDocumentDetail | null>(
    () => doc ?? null,
  );
  const [draftContent, setDraftContent] = useState<Record<string, unknown>>(() =>
    deepCloneRecord(doc?.content),
  );
  const [draftTitle, setDraftTitle] = useState<string>(() => doc?.title ?? '');
  const [mediaMap, setMediaMap] = useState<Record<string, CmsMediaRef>>(() => ({
    ...(doc?.resolved_media ?? {}),
  }));
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(() => new Set());
  const [titleDirty, setTitleDirty] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [activeTab, setActiveTab] = useState<string>('');

  useEffect(() => {
    const nextKey = buildDocHydrationKey(kind, slug, doc);
    if (!doc || nextKey === hydratedKeyRef.current) return;

    hydratedKeyRef.current = nextKey;
    setServerSnapshot(doc);
    setDraftContent(deepCloneRecord(doc.content));
    setDraftTitle(doc.title ?? '');
    setMediaMap({ ...(doc.resolved_media ?? {}) });
    setDirtyKeys(new Set());
    setTitleDirty(false);
    setFieldErrors({});
  }, [doc, kind, slug]);

  const tabs = schema?.tabs ?? [];
  const effectiveActiveTab = useMemo(() => {
    if (tabs.length === 0) return '';
    if (tabs.some((tab) => tab.name === activeTab)) {
      return activeTab;
    }
    return tabs[0].name;
  }, [tabs, activeTab]);

  const isDirty = dirtyKeys.size > 0 || titleDirty;
  const isTitleEditable = kind === 'service' || kind === 'industry';
  const kindMeta = KIND_LABELS[kind];

  const breadcrumbs = useMemo<CmsBreadcrumbItem[]>(() => {
    const base: CmsBreadcrumbItem[] = [
      { label: 'Website CMS' },
      { label: 'Foyertech Website', href: '/website-cms/foyertech/pages' },
    ];
    if (kind === 'page' && slug === 'site-settings' && !backHref) {
      return [...base, { label: draftTitle || 'Site Settings' }];
    }
    return [
      ...base,
      { label: kindMeta.plural, href: backHref ?? kindMeta.defaultHref },
      { label: draftTitle || schema?.title || slug },
    ];
  }, [kind, slug, backHref, draftTitle, schema?.title, kindMeta]);

  function handleNestedFieldChange(tabName: string, fieldName: string, nextValue: unknown) {
    setDraftContent((prev) => {
      const rawPrevSection = prev[tabName];
      const prevSection: Record<string, unknown> = isPlainRecord(rawPrevSection)
        ? rawPrevSection
        : {};
      return {
        ...prev,
        [tabName]: {
          ...prevSection,
          [fieldName]: nextValue,
        },
      };
    });
    setDirtyKeys((prev) => {
      if (prev.has(tabName)) return prev;
      const next = new Set(prev);
      next.add(tabName);
      return next;
    });
  }

  function handleFlatFieldChange(fieldName: string, nextValue: unknown) {
    setDraftContent((prev) => ({
      ...prev,
      [fieldName]: nextValue,
    }));
    setDirtyKeys((prev) => {
      if (prev.has(fieldName)) return prev;
      const next = new Set(prev);
      next.add(fieldName);
      return next;
    });
  }

  function handleTitleChange(nextTitle: string) {
    setDraftTitle(nextTitle);
    const baselineTitle = serverSnapshot?.title ?? doc?.title ?? '';
    setTitleDirty(nextTitle !== baselineTitle);
  }

  function handleMediaResolved(media: CmsMediaRef) {
    setMediaMap((prev) => ({
      ...prev,
      [String(media.id)]: media,
    }));
  }

  function handleDiscard() {
    const baseline = serverSnapshot ?? doc;
    if (!baseline) return;

    setDraftContent(deepCloneRecord(baseline.content));
    setDraftTitle(baseline.title ?? '');
    setMediaMap({ ...(baseline.resolved_media ?? {}) });
    setDirtyKeys(new Set());
    setTitleDirty(false);
    setFieldErrors({});
  }

  async function handleSave() {
    if (!isDirty || isSaving) return;

    const body: CmsPatchDocumentPayload = {};
    if (dirtyKeys.size > 0) {
      body.content = buildDirtyPatchContent(draftContent, dirtyKeys);
    }
    if (titleDirty) {
      body.title = draftTitle.trim();
    }

    try {
      const res = await patchDocument({ slug, body }).unwrap();

      setDirtyKeys(new Set());
      setTitleDirty(false);
      setFieldErrors({});

      if (res) {
        const nextKey = buildDocHydrationKey(kind, slug, res);
        hydratedKeyRef.current = nextKey;
        setServerSnapshot(res);

        if (isPlainRecord(res.content)) {
          setDraftContent((prev) => ({
            ...prev,
            ...deepCloneRecord(res.content),
          }));
        }
        if (typeof res.title === 'string') {
          setDraftTitle(res.title);
        }
        if (res.resolved_media) {
          setMediaMap((prev) => ({
            ...prev,
            ...res.resolved_media,
          }));
        }
      }

      if (res?.revalidation?.error) {
        toast.warning(
          `Changes saved, but cache revalidation failed: ${res.revalidation.error}`,
        );
      } else if (res?.revalidation?.triggered) {
        toast.success('Changes saved and website cache revalidated.');
      } else {
        toast.success('Changes saved.');
      }
    } catch (err) {
      const errors = extractFieldErrors(err);
      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);

        const currentTab = tabs.find((tab) => tab.name === effectiveActiveTab);
        const currentTabErrorCount = currentTab
          ? getTabSectionErrorCount(currentTab, errors)
          : 0;
        if (currentTabErrorCount === 0) {
          const firstErrorTab = tabs.find(
            (tab) => getTabSectionErrorCount(tab, errors) > 0,
          );
          if (firstErrorTab) {
            setActiveTab(firstErrorTab.name);
          }
        }

        toast.error('Please fix the highlighted validation errors.');
      } else {
        toast.error('Failed to save changes.');
      }
    }
  }

  function handleRetry() {
    if (schemasQuery.isError) {
      void schemasQuery.refetch();
    }
    if (detailQuery.isError) {
      void detailQuery.refetch();
    }
    if (!schemasQuery.isError && !detailQuery.isError) {
      void schemasQuery.refetch();
      void detailQuery.refetch();
    }
  }

  if (schemasQuery.isLoading || detailQuery.isLoading) {
    return (
      <section aria-busy="true" aria-label="Loading CMS editor" className="space-y-6">
        <div className="space-y-2 border-b border-border pb-5">
          <Skeleton className="h-3.5 w-48" />
          <Skeleton className="h-7 w-64" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-52" />
            <Skeleton className="h-5 w-28 rounded-full" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-32" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex gap-2">
            <Skeleton className="h-9 w-28" />
            <Skeleton className="h-9 w-28" />
            <Skeleton className="h-9 w-28" />
          </div>
          <Card className="border-border bg-card">
            <CardHeader className="space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-72" />
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-28 w-full md:col-span-2" />
            </CardContent>
          </Card>
        </div>
      </section>
    );
  }

  if (schemasQuery.isError || detailQuery.isError || !doc || !schema) {
    const errorMessage = schemasQuery.isError
      ? getQueryErrorMessage(schemasQuery.error)
      : detailQuery.isError
        ? getQueryErrorMessage(detailQuery.error)
        : `No schema or document found for ${kindMeta.singular.toLowerCase()} "${slug}".`;

    return (
      <section className="space-y-6">
        <CmsPageHeader
          title={schema?.title ?? slug}
          badge={slug}
          breadcrumbs={breadcrumbs}
        />

        <Card className="border-destructive/40 bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              Unable to load {kindMeta.singular.toLowerCase()}
            </CardTitle>
            <CardDescription>{errorMessage}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleRetry}
              className="border-border text-foreground"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
            {backHref ? (
              <Link
                href={backHref}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back
              </Link>
            ) : null}
          </CardContent>
        </Card>
      </section>
    );
  }

  const titleErrors = fieldErrors.title ?? [];
  const rootContentErrors = fieldErrors.content ?? [];

  return (
    <section className="space-y-6">
      <CmsPageHeader
        title={draftTitle || schema.title}
        badge={slug}
        breadcrumbs={breadcrumbs}
      />

      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/95 p-4 backdrop-blur">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
          {backHref ? (
            <Link
              href={backHref}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back
            </Link>
          ) : null}

          {isTitleEditable ? (
            <div className="min-w-48 max-w-sm flex-1 space-y-1">
              <Label htmlFor="cms-document-title" className="sr-only">
                Document title
              </Label>
              <Input
                id="cms-document-title"
                aria-label="Document title"
                type="text"
                maxLength={64}
                value={draftTitle}
                aria-invalid={titleErrors.length > 0 || undefined}
                onChange={(e) => handleTitleChange(e.target.value)}
                className="mb-0 font-semibold text-foreground"
              />
              {titleErrors.length > 0 ? (
                <p role="alert" className="text-xs text-destructive">
                  {titleErrors.join(' ')}
                </p>
              ) : null}
            </div>
          ) : (
            <span className="truncate text-base font-semibold text-foreground">
              {draftTitle || schema.title}
            </span>
          )}

          <Badge variant="secondary" className="font-mono text-xs">
            {slug}
          </Badge>

          {isDirty ? (
            <Badge
              variant="outline"
              className="border-primary/40 bg-primary/10 text-primary"
            >
              Unsaved changes
            </Badge>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!isDirty || isSaving}
            onClick={handleDiscard}
            className="border-border text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Discard
          </Button>
          <Button
            type="button"
            disabled={!isDirty || isSaving}
            onClick={() => {
              void handleSave();
            }}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      {rootContentErrors.length > 0 ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-card p-3 text-xs text-destructive"
        >
          {rootContentErrors.join(' ')}
        </div>
      ) : null}

      <Tabs
        value={effectiveActiveTab}
        onValueChange={setActiveTab}
        className="space-y-4"
      >
        <TabsList
          role="tablist"
          className="flex h-auto w-full flex-wrap justify-start gap-1 bg-muted p-1"
        >
          {tabs.map((tab) => {
            const errorCount = getTabSectionErrorCount(tab, fieldErrors);
            const tabHasDirtyKeys = getTabTopLevelKeys(tab).some((key) =>
              dirtyKeys.has(key),
            );

            return (
              <TabsTrigger key={tab.name} value={tab.name} className="gap-1.5">
                <span>{tab.label}</span>
                {tabHasDirtyKeys && errorCount === 0 ? (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-primary"
                  />
                ) : null}
                {errorCount > 0 ? (
                  <Badge className="h-4 min-w-4 justify-center bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
                    {errorCount}
                  </Badge>
                ) : null}
              </TabsTrigger>
            );
          })}
        </TabsList>

        {tabs.map((tab) => {
          const isFlatTab = tab.nested === false;
          const rawSection = draftContent[tab.name];
          const nestedSection: Record<string, unknown> =
            !isFlatTab && isPlainRecord(rawSection) ? rawSection : {};
          const sectionLevelErrors = !isFlatTab ? fieldErrors[tab.name] ?? [] : [];

          return (
            <TabsContent key={tab.name} value={tab.name} className="mt-0">
              <Card className="border-border bg-card">
                <CardHeader className="border-b border-border">
                  <CardTitle className="text-foreground">{tab.label}</CardTitle>
                  {tab.description ? (
                    <CardDescription>{tab.description}</CardDescription>
                  ) : null}
                </CardHeader>

                <CardContent className="space-y-5">
                  {sectionLevelErrors.length > 0 ? (
                    <div
                      role="alert"
                      className="rounded-lg border border-destructive/40 bg-muted p-3 text-xs text-destructive"
                    >
                      {sectionLevelErrors.join(' ')}
                    </div>
                  ) : null}

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {tab.fields.map((field) => {
                      const fieldPath = isFlatTab
                        ? field.name
                        : `${tab.name}.${field.name}`;
                      const fieldValue = isFlatTab
                        ? draftContent[field.name]
                        : nestedSection[field.name];

                      return (
                        <div
                          key={field.name}
                          className={
                            isFullWidthField(field) ? 'md:col-span-2' : undefined
                          }
                        >
                          <FieldRenderer
                            field={field}
                            path={fieldPath}
                            value={fieldValue}
                            mediaMap={mediaMap}
                            errors={fieldErrors}
                            onChange={(nextValue) =>
                              isFlatTab
                                ? handleFlatFieldChange(field.name, nextValue)
                                : handleNestedFieldChange(tab.name, field.name, nextValue)
                            }
                            onMediaResolved={handleMediaResolved}
                          />
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          );
        })}
      </Tabs>
    </section>
  );
}
