'use client';

import React, { useMemo } from 'react';
import type { CmsDocumentSchema, CmsFieldDef } from '@/service/api/foyertechCmsApi';
import {
  type PegattoMediaRef,
  type PegattoPageDetail,
  type PegattoProductPageDetail,
  useGetPegattoPageQuery,
  useGetPegattoProductPageQuery,
  useGetPegattoSchemasQuery,
  usePatchPegattoPageMutation,
  usePatchPegattoProductPageMutation,
} from '@/service/api/pegattoCmsApi';
import { SharedSchemaDocumentEditor } from '../../shared/editor/SharedSchemaDocumentEditor';
import { PegattoMediaPickerField } from '../media/PegattoMediaPickerField';
import type { PegattoAcceptMediaTypes } from '../media/PegattoMediaPickerModal';
import { PegattoPageHeader, type PegattoBreadcrumbItem } from '../PegattoPageHeader';

export interface PegattoSchemaDocumentEditorProps {
  kind: 'page' | 'product-page';
  slug: string;
  backHref?: string;
}

const KIND_LABELS: Record<
  PegattoSchemaDocumentEditorProps['kind'],
  { plural: string; defaultHref: string }
> = {
  page: {
    plural: 'Pages & Overviews',
    defaultHref: '/website-cms/pegatto/pages',
  },
  'product-page': {
    plural: 'Product Overviews',
    defaultHref: '/website-cms/pegatto/product-pages',
  },
};

/** Map a CMS schema field `accept` hint to PegattoMediaPickerField's `acceptTypes` prop. */
export function mapFieldAcceptToPegattoAcceptTypes(
  accept?: CmsFieldDef['accept'],
): PegattoAcceptMediaTypes {
  if (accept === 'image') return 'image';
  if (accept === 'video') return 'video';
  return 'all';
}

function buildDocHydrationKey(
  kind: PegattoSchemaDocumentEditorProps['kind'],
  slug: string,
  doc?: PegattoPageDetail | PegattoProductPageDetail,
): string | null {
  if (!doc) return null;
  return `${kind}:${slug}:${doc.id}:${doc.updated_at}`;
}

/** Pegatto CMS wrapper around SharedSchemaDocumentEditor wired to Pegatto RTK Query hooks. */
export function PegattoSchemaDocumentEditor({
  kind,
  slug,
  backHref,
}: PegattoSchemaDocumentEditorProps) {
  const schemasQuery = useGetPegattoSchemasQuery();
  const pageQuery = useGetPegattoPageQuery(slug, { skip: kind !== 'page' });
  const productPageQuery = useGetPegattoProductPageQuery(slug, {
    skip: kind !== 'product-page',
  });

  const detailQuery = kind === 'page' ? pageQuery : productPageQuery;

  const [patchPage, pagePatchState] = usePatchPegattoPageMutation();
  const [patchProductPage, productPagePatchState] = usePatchPegattoProductPageMutation();

  const patchDocument = kind === 'page' ? patchPage : patchProductPage;
  const isSaving =
    kind === 'page' ? pagePatchState.isLoading : productPagePatchState.isLoading;

  const doc = detailQuery.data;
  const schema: CmsDocumentSchema | undefined = useMemo(() => {
    const schemas = schemasQuery.data;
    if (!schemas) return undefined;
    return kind === 'page' ? schemas.pages?.[slug] : schemas.product;
  }, [schemasQuery.data, kind, slug]);

  const hydrationKey = buildDocHydrationKey(kind, slug, doc);
  const isTitleEditable = kind === 'product-page';
  const kindMeta = KIND_LABELS[kind];
  const isLoading = schemasQuery.isLoading || detailQuery.isLoading;
  const isError = schemasQuery.isError || detailQuery.isError;
  const error = schemasQuery.isError ? schemasQuery.error : detailQuery.error;

  function buildBreadcrumbs(displayTitle: string): PegattoBreadcrumbItem[] {
    const base: PegattoBreadcrumbItem[] = [
      { label: 'Website CMS' },
      { label: 'Pegatto Website', href: '/website-cms/pegatto/pages' },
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
    <SharedSchemaDocumentEditor<PegattoMediaRef>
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
        <PegattoPageHeader
          title={title}
          description={description}
          badge={badge}
          breadcrumbs={buildBreadcrumbs(title)}
          actions={actions}
        />
      )}
      renderMediaField={({ field, mediaId, media, error: mediaError, onChange }) => (
        <PegattoMediaPickerField
          label={field.label}
          description={field.description ?? field.hint}
          value={mediaId}
          media={media}
          acceptTypes={mapFieldAcceptToPegattoAcceptTypes(field.accept)}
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
