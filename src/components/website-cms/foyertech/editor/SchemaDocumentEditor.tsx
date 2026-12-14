'use client';

import React, { useMemo } from 'react';
import {
  type CmsDocumentDetail,
  type CmsDocumentSchema,
  type CmsMediaRef,
  useGetFoyertechIndustryQuery,
  useGetFoyertechPageQuery,
  useGetFoyertechSchemasQuery,
  useGetFoyertechServiceQuery,
  usePatchFoyertechIndustryMutation,
  usePatchFoyertechPageMutation,
  usePatchFoyertechServiceMutation,
} from '@/service/api/foyertechCmsApi';
import { SharedSchemaDocumentEditor } from '../../shared/editor/SharedSchemaDocumentEditor';
import { CmsPageHeader, type CmsBreadcrumbItem } from '../CmsPageHeader';
import { MediaPickerField } from '../media/MediaPickerField';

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

function buildDocHydrationKey(
  kind: SchemaDocumentEditorProps['kind'],
  slug: string,
  doc?: CmsDocumentDetail,
): string | null {
  if (!doc) return null;
  return `${kind}:${slug}:${doc.id}:${doc.updated_at}`;
}

/** Foyertech CMS wrapper around SharedSchemaDocumentEditor wired to Foyertech RTK Query hooks. */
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

  const hydrationKey = buildDocHydrationKey(kind, slug, doc);
  const isTitleEditable = kind === 'service' || kind === 'industry';
  const kindMeta = KIND_LABELS[kind];
  const isLoading = schemasQuery.isLoading || detailQuery.isLoading;
  const isError = schemasQuery.isError || detailQuery.isError;
  const error = schemasQuery.isError ? schemasQuery.error : detailQuery.error;

  function buildBreadcrumbs(displayTitle: string): CmsBreadcrumbItem[] {
    const base: CmsBreadcrumbItem[] = [
      { label: 'Website CMS' },
      { label: 'Foyertech Website', href: '/website-cms/foyertech/pages' },
    ];
    if (kind === 'page' && slug === 'site-settings' && !backHref) {
      return [...base, { label: displayTitle || 'Site Settings' }];
    }
    return [
      ...base,
      { label: kindMeta.plural, href: backHref ?? kindMeta.defaultHref },
      { label: displayTitle || schema?.title || slug },
    ];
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

  return (
    <SharedSchemaDocumentEditor<CmsMediaRef>
      doc={doc}
      schema={schema}
      hydrationKey={hydrationKey}
      slug={slug}
      isTitleEditable={isTitleEditable}
      isLoading={isLoading}
      isError={isError}
      error={error}
      isSaving={isSaving}
      backHref={backHref}
      renderHeader={({ title, description, badge, actions }) => (
        <CmsPageHeader
          title={title}
          description={description}
          badge={badge}
          breadcrumbs={buildBreadcrumbs(title)}
          actions={actions}
        />
      )}
      renderMediaField={({ field, mediaId, media, error: mediaError, onChange }) => (
        <MediaPickerField
          label={field.label}
          description={field.description ?? field.hint}
          value={mediaId}
          media={media}
          required={field.required}
          error={mediaError}
          onChange={onChange}
        />
      )}
      onRetry={handleRetry}
      onSave={(body) => patchDocument({ slug, body }).unwrap()}
    />
  );
}
