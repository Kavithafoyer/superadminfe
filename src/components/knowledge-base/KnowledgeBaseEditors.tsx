'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { Check, ChevronDown, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { CategoryIcon, categoryIcons } from '@/components/addons/categories/categoryIcons';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { useGetLeadProductDropdownQuery } from '@/service/api/leadsApi';
import {
  KB_VISIBILITIES, useKbDetailQuery, useKbListQuery, useKbLookupsQuery, useKbSaveRecordMutation, useKbSettingsQuery,
  useKbUpdateSettingsMutation, useKbWorkflowMutation, type Article, type Category, type ContentKind, type ContentType,
  type KbListArgs, type KbParams, type KbResource, type KbResources, type KbSettings, type KbStatusOption, type KbVisibility,
} from '@/service/api/knowledgeBaseApi';

export const selectClass = 'min-h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none transition focus:border-[#6222cc] focus:ring-2 focus:ring-purple-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';
export const cardClass = 'rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900';
export const primaryClass = 'rounded-xl bg-[#6222cc] text-white shadow-xs hover:bg-[#521cb0]';

export function useRecords<R extends KbResource>(resource: R, mode: KbListArgs['mode'], params?: KbParams, enabled = true) {
  const query = useKbListQuery(enabled ? { resource, mode, params } : skipToken);
  return { ...query, records: query.currentData?.results as KbResources[R][] | undefined };
}

export function useRecord<R extends KbResource>(resource: R, id?: number) {
  const query = useKbDetailQuery(id ? { resource, id } : skipToken);
  return { ...query, record: query.currentData as KbResources[R] | undefined };
}

export async function submitForApproval(
  workflow: ReturnType<typeof useKbWorkflowMutation>[0], id: number, version: number,
) {
  const updated = await workflow({ id, Action: 'submit', Version: version, Remarks: '' }).unwrap();
  if (updated?.id !== id || updated.Current_Version !== version || updated.Status !== 'Pending Approval') {
    throw new Error('The server did not confirm Pending Approval for this version. Check the current status before retrying.');
  }
  toast.success('Submitted for approval');
}

export function errorText(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (!error || typeof error !== 'object' || !('data' in error)) return 'The request could not be completed.';
  const data = error.data;
  if (typeof data === 'string') return 'The API returned an unexpected response.';
  if (!data || typeof data !== 'object') return 'The request could not be completed.';
  return Object.entries(data).map(([name, value]) => {
    const label = name.replaceAll('_', ' ');
    const message = Array.isArray(value) ? value.join(' ') : typeof value === 'object' ? JSON.stringify(value) : String(value);
    return ['detail', 'error', 'Error'].includes(name) ? message : `${label} · ${message}`;
  }).join(' ') || 'The request could not be completed.';
}

export function Status({ value, options }: { value?: string | null; options?: KbStatusOption[] }) {
  const label = options?.find(option => option.value === value)?.label ?? value;
  const normalized = value?.toLowerCase() ?? '';
  const tone = ['active', 'approved', 'published'].includes(normalized)
    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
    : ['draft', 'pending', 'pending approval'].includes(normalized)
      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
      : ['rejected', 'inactive', 'archived', 'retired'].includes(normalized)
        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-200'
        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200';
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium ${tone}`}>
    {label || '—'}
  </span>;
}

export function SidePanel({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  return (
    <Sheet open onOpenChange={(open) => { if (!open) close(); }}>
      <SheetContent side="right" className="w-full gap-0 dark:bg-slate-950 data-[side=right]:w-full data-[side=right]:sm:max-w-[42rem]">
        <SheetHeader className="border-b border-purple-100 bg-[#f3eafa] px-5 py-4 pr-12 dark:border-purple-900 dark:bg-purple-950/60">
          <SheetTitle className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</SheetTitle>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

export function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return <label className="grid gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
    <span className={required ? "after:ml-0.5 after:text-rose-600 after:content-['*']" : undefined}>{label}</span>
    {children}
  </label>;
}

export function Problem({ error }: { error?: string }) {
  return error ? <p role="alert" className="rounded-lg bg-rose-50 p-2 text-xs text-rose-800 dark:bg-rose-950 dark:text-rose-100">{error}</p> : null;
}

export function FormButtons({ close, saving, label = 'Save', disabled }: {
  close: () => void; saving: boolean; label?: string; disabled?: boolean;
}) {
  return <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-slate-200/80 bg-white pt-3.5 pb-1 dark:border-slate-800 dark:bg-slate-900">
    <Button type="button" variant="outline" size="sm" className="h-9 rounded-xl px-4 text-xs" disabled={saving} onClick={close}>Cancel</Button>
    <Button type="submit" size="sm" className={cn(primaryClass, 'h-9 px-4 text-xs')} disabled={saving || disabled}>{saving ? 'Saving…' : label}</Button>
  </div>;
}

type Choice = { id: number; label: string };

function MultipleChoice({ name, values = [], options, placeholder = 'Select options...' }: {
  name: string;
  values?: number[];
  options: Choice[];
  placeholder?: string;
}) {
  const [selected, setSelected] = useState<number[]>(values);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const allOptions = [
    ...options,
    ...selected
      .filter((id) => !options.some((option) => option.id === id))
      .map((id) => ({ id, label: `Record #${id}` })),
  ];

  const toggle = (id: number) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  return (
    <div ref={containerRef} className="relative">
      {selected.map((id) => <input key={id} type="hidden" name={name} value={id} />)}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-9 w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-left text-xs text-slate-800 outline-none transition hover:border-slate-300 focus:border-[#6222cc] focus:ring-2 focus:ring-purple-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      >
        <div className="flex flex-1 flex-wrap items-center gap-1.5">
          {selected.length === 0 ? (
            <span className="text-slate-400">{placeholder}</span>
          ) : (
            selected.map((id) => {
              const label = allOptions.find((option) => option.id === id)?.label ?? `Record #${id}`;
              return (
                <span key={id} className="inline-flex items-center gap-1 rounded-lg bg-[#f3eafa] px-2 py-0.5 text-[11px] font-medium text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-200">
                  {label}
                </span>
              );
            })
          )}
        </div>
        <ChevronDown className={cn('size-4 shrink-0 text-slate-400 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="absolute z-30 mt-1.5 max-h-52 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          {allOptions.length === 0 ? (
            <p className="px-3 py-2 text-xs text-slate-400">No options available</p>
          ) : (
            allOptions.map((option) => {
              const isSelected = selected.includes(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggle(option.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition',
                    isSelected
                      ? 'bg-[#f3eafa] font-semibold text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-200'
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800',
                  )}
                >
                  <span className="truncate">{option.label}</span>
                  {isSelected && <Check className="size-3.5 shrink-0 text-[#6222cc]" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

function text(form: FormData, key: string) {
  return String(form.get(key) ?? '').trim();
}

function IconPicker({ initialValue, disabled }: { initialValue: string; disabled: boolean }) {
  const [value, setValue] = useState(initialValue);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const choices = categoryIcons.filter(([key, label]) => key.includes(term) || label.toLowerCase().includes(term));
  const label = categoryIcons.find(([key]) => key === value)?.[1] ?? value;

  function choose(icon: string) {
    setValue(icon);
    setOpen(false);
  }

  return <div className="grid min-w-0 gap-1.5 text-xs font-medium">
    <span>Icon</span>
    <input type="hidden" name="icon" value={value} />
    <Popover open={open && !disabled} onOpenChange={(nextOpen) => {
      if (nextOpen) setSearch('');
      setOpen(nextOpen);
    }}>
      <PopoverTrigger type="button" disabled={disabled}
        className={cn(selectClass, 'flex items-center gap-2 text-left')}>
        {value && <CategoryIcon value={value} />}
        <span className="min-w-0 flex-1 truncate">{label || 'Choose icon'}</span>
        <ChevronDown className="size-4 shrink-0" />
      </PopoverTrigger>
      <PopoverContent align="start" className="max-w-[calc(100vw-2rem)]">
        <div className="flex items-center justify-between gap-2">
          <PopoverTitle className="font-semibold">Choose icon</PopoverTitle>
          <Button type="button" size="sm" variant="ghost" aria-pressed={!value} onClick={() => choose('')}>No icon</Button>
        </div>
        <Input type="search" aria-label="Search icons" placeholder="Search icons"
          value={search} onChange={(event) => setSearch(event.target.value)} />
        <div className="grid max-h-60 grid-cols-3 gap-1 overflow-y-auto">
          {choices.map(([key, name, Icon]) => <Button key={key} type="button" size="sm"
            variant={value === key ? 'secondary' : 'ghost'} aria-pressed={value === key}
            className="h-auto min-h-12 flex-col whitespace-normal px-1 py-2 text-xs" onClick={() => choose(key)}>
            <Icon aria-hidden="true" />{name}
          </Button>)}
          {!choices.length && <p className="col-span-3 p-2 text-muted-foreground">No matching icons.</p>}
        </div>
      </PopoverContent>
    </Popover>
  </div>;
}

function multi(form: FormData, key: string) {
  return form.getAll(key).map(Number);
}

export function RecordEditor({
  resource, id, kind = 'article', parent, sourceVersion, close, saved,
}: {
  resource: 'Article' | 'Category' | 'ContentType';
  id?: number;
  kind?: ContentKind;
  parent?: number;
  sourceVersion?: number;
  close: () => void;
  saved: (id: number, options?: { submissionError?: string }) => void;
}) {
  const detail = useRecord(resource, id);
  const current = detail.record;
  const displayOrder = current && 'Display_Order' in current ? current.Display_Order ?? 0 : 0;
  const article = resource === 'Article' ? current as Article | undefined : undefined;
  const category = resource === 'Category' ? current as Category | undefined : undefined;
  const contentType = resource === 'ContentType' ? current as ContentType | undefined : undefined;
  const formArticle = article;
  const contentKind = article?.Content_Kind ?? kind;
  const categories = useRecords('Category', 'all', undefined, resource !== 'ContentType');
  const types = useRecords('ContentType', 'all', { Status: 'Active', Content_Kind: contentKind }, resource === 'Article');
  const config = useKbSettingsQuery(undefined, { skip: resource !== 'Article' });
  const productQuery = useGetLeadProductDropdownQuery(undefined, { skip: resource === 'ContentType' });
  const products = (productQuery.currentData ?? []).flatMap((option) => {
    const id = Number(option.id);
    return Number.isSafeInteger(id) && id > 0 ? [{ id, label: option.label }] : [];
  });
  const kbLookups = useKbLookupsQuery();
  const statusOptions = (resource === 'Article'
    ? kbLookups.currentData?.entryStatuses
    : kbLookups.currentData?.masterStatuses) ?? [];
  const defaultStatus = statusOptions.find(option => option.isDefault)?.value ?? statusOptions[0]?.value;
  const visibilityOptions = kbLookups.currentData?.visibilities?.length
    ? kbLookups.currentData.visibilities
    : KB_VISIBILITIES;
  const contentKindOptions = kbLookups.currentData?.contentKinds?.length
    ? kbLookups.currentData.contentKinds
    : [{ label: 'Article', value: 'article' as ContentKind }, { label: 'FAQ', value: 'faq' as ContentKind }];
  const [save, saving] = useKbSaveRecordMutation();
  const [workflow, changingStatus] = useKbWorkflowMutation();
  const createdVersion = useRef<{ version: number | null } | undefined>(undefined);
  const submitIntent = useRef<'draft' | 'submit' | 'publish'>('draft');
  const busy = saving.isLoading || changingStatus.isLoading;
  const [problem, setProblem] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | undefined>(formArticle?.Category ?? parent);
  const [selectedContentTypeId, setSelectedContentTypeId] = useState<number | undefined>(formArticle?.Content_Type);
  const [selectedParentId, setSelectedParentId] = useState<number | undefined>(parent);
  const [masterStatus, setMasterStatus] = useState<string>(category?.Status ?? contentType?.Status ?? '');
  useEffect(() => {
    const existing = category?.Status ?? contentType?.Status;
    if (existing) setMasterStatus(existing);
  }, [category?.Status, contentType?.Status]);
  useEffect(() => {
    setSelectedCategoryId(formArticle?.Category ?? parent);
  }, [formArticle?.Category, parent]);
  useEffect(() => {
    setSelectedContentTypeId(formArticle?.Content_Type);
  }, [formArticle?.Content_Type]);
  const label = resource === 'Article' ? contentKind === 'faq' ? 'FAQ' : 'Article' : resource === 'Category' ? 'Category' : 'Content Type';
  const selectedContentType = types.records?.find((item) => item.id === selectedContentTypeId);
  const globalApprovalRequired = contentKind === 'faq' ? config.currentData?.FAQ_Approval_Required : config.currentData?.Article_Approval_Required;
  const approvalRequired = (selectedContentType?.Approval_Required ?? true) && (globalApprovalRequired ?? true);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setProblem('');
    const form = new FormData(event.currentTarget);
    const field = (key: string) => text(form, key);
    const intent = submitIntent.current;
    const selectedStatus = field('status');
    try {
      if (resource !== 'Article') {
        if (!selectedStatus) throw new Error('Select a status.');
        if (!statusOptions.some(option => option.value === selectedStatus)) {
          throw new Error('Select a configured status.');
        }
      }
      const editableStatuses = ['Draft', 'Rejected', 'Changes Requested'];
      if (resource === 'Article' && id && !sourceVersion && !editableStatuses.includes(article?.Status ?? '')) {
        throw new Error('Only Draft, Rejected, or Changes Requested content can be edited. Use Create Version to start a new draft.');
      }
      if (!field('title')) throw new Error(resource === 'Article' ? 'Enter a title.' : 'Enter a name.');
      if (resource !== 'Article' && !field('code')) throw new Error('Enter a code.');
      if (resource === 'Article' && !field('content')) throw new Error('Enter the content.');
      const needsVersion = resource === 'Article' && (!id || Boolean(sourceVersion));
      const versionNumber = needsVersion ? field('versionNumber') : undefined;
      if (needsVersion && !versionNumber) throw new Error('Enter a version number.');
      if (versionNumber && !/^\d+(?:\.\d+)+$/.test(versionNumber)) {
        throw new Error('Enter a valid version number (e.g. 1.0, 1.1, 2.0).');
      }
      const changeSummary = sourceVersion ? field('changeSummary') : '';
      if (resource === 'Article' && sourceVersion && !changeSummary) {
        throw new Error('Enter a change summary for the new version.');
      }
      const visibility = field('visibility') as KbVisibility;
      if (resource === 'Article' && visibility === 'Product Customers' && !multi(form, 'products').length) {
        throw new Error('Select at least one product for Product Customers visibility.');
      }
      if (sourceVersion && id && !createdVersion.current) {
        if (article?.Current_Version !== sourceVersion) {
          throw new Error('The current version changed. Reopen Create Version and try again.');
        }
        const draft = await workflow({
          id,
          Action: 'restore',
          Version: sourceVersion,
          Version_Number: versionNumber,
          Remarks: changeSummary,
        }).unwrap();
        createdVersion.current = { version: draft.Current_Version };
      } else if (createdVersion.current?.version && article?.Current_Version !== createdVersion.current.version) {
        throw new Error('The current draft changed. Open Version History before editing it.');
      }
      const parsedTags = contentKind === 'article'
        ? field('tags').split(',').map((tag) => tag.trim()).filter(Boolean)
        : (formArticle?.Tags ?? []);
      const result = resource === 'Article'
        ? await save({ resource, id, body: {
          Article_Title: field('title'), Article_Content: field('content'), Summary: field('summary'),
          Content_Kind: contentKind, Category: Number(field('category')), Content_Type: Number(field('type')),
          Products: multi(form, 'products'), Tenants: article?.Tenants ?? [],
          Tags: parsedTags,
          Visibility: visibility, Display_Order: displayOrder,
          ...(versionNumber !== undefined && !sourceVersion ? { version: versionNumber } : {}),
        } }).unwrap()
        : resource === 'Category'
          ? await save({ resource, id, body: {
            Category_Name: field('title'), Category_Code: field('code'), Parent_Category: Number(field('parent')) || null,
            Description: field('summary'), Products: inheritsProducts ? newCategoryProducts : multi(form, 'products'),
            Category_Icon: field('icon'),
            Display_Order: displayOrder, Status: selectedStatus as 'Active' | 'Inactive',
          } }).unwrap()
          : await save({ resource, id, body: {
            ContentType_Name: field('title'), ContentType_Code: field('code'), Content_Kind: field('kind') as ContentKind,
            Description: field('summary'), ContentType_Icon: field('icon'),
            Approval_Required: form.has('approvalRequired'),
            Display_Order: displayOrder, Status: selectedStatus as 'Active' | 'Inactive',
          } }).unwrap();
      if (resource !== 'Article' || intent === 'draft') {
        toast.success(sourceVersion ? 'Draft version saved' : resource === 'Article' ? 'Draft saved' : `${label} saved`);
        saved(result.id);
        return;
      }
      // CRUD creates or updates the draft. Only its returned version can be submitted or published.
      if (!('Current_Version' in result) || !result.Current_Version || !['Draft', 'Rejected', 'Changes Requested'].includes(result.Status)) {
        saved(result.id, { submissionError: 'The server did not return an editable draft version. Check Version History before retrying.' });
        return;
      }
      try {
        if (intent === 'publish') {
          await workflow({ id: result.id, Action: 'publish', Version: result.Current_Version }).unwrap();
          toast.success('Published');
        } else {
          await submitForApproval(workflow, result.id, result.Current_Version);
        }
      } catch (error) {
        saved(result.id, { submissionError: `Draft saved. ${errorText(error)}` });
        return;
      }
      saved(result.id);
    } catch (error) {
      setProblem(createdVersion.current
        ? `The draft version was created. Your edits could not be saved. ${errorText(error)}`
        : errorText(error));
    }
  }

  const optionQueries: { currentData?: unknown; isError: boolean; error?: unknown }[] =
    resource === 'ContentType' ? [] : [categories, productQuery];
  if (resource === 'Article') {
    optionQueries.push(types, config);
  }
  optionQueries.push(kbLookups);
  const optionError = optionQueries.find((query) => query.isError && !query.currentData)?.error;
  const missingOptions = optionQueries.some((query) => !query.currentData);
  const categoryRecords = categories.records ?? [];
  const categoryById = new Map(categoryRecords.map((item) => [item.id, item]));
  const parentOptions = categoryRecords.filter((item) => {
    if (resource === 'Article') return item.Status === 'Active' || item.id === formArticle?.Category;
    if (item.Status !== 'Active' && item.id !== category?.Parent_Category && item.id !== parent) return false;
    const seen = new Set<number>();
    let ancestor: Category | undefined = item;
    while (ancestor) {
      if (ancestor.id === id || seen.has(ancestor.id)) return false;
      seen.add(ancestor.id);
      ancestor = categoryById.get(ancestor.Parent_Category ?? 0);
    }
    return true;
  });
  const selectedCategory = resource === 'Article' ? parentOptions.find((item) => item.id === selectedCategoryId) : undefined;
  const categoryProducts = selectedCategory?.Products ?? [];
  const availableProducts = resource === 'Article'
    ? categoryProducts.map((id) => products.find((item) => item.id === id) ?? { id, label: `Product #${id}` })
    : products;
  const articleProducts = selectedCategoryId === formArticle?.Category
    ? (formArticle?.Products ?? [])
    : categoryProducts;
  const newCategoryProducts = categoryById.get(selectedParentId ?? 0)?.Products ?? [];
  const inheritsProducts = resource === 'Category' && !category && selectedParentId !== undefined;
  const currentStatus = sourceVersion ? defaultStatus : current?.Status ?? defaultStatus;
  const statusLabels = resource === 'Article' ? kbLookups.currentData?.articleStatuses : statusOptions;
  const statusField = (
    <Field label="Status" required={!id}>
      <select name="status" required={!id} className={selectClass} value={masterStatus} onChange={(event) => setMasterStatus(event.target.value)}>
        {!id && <option value="">Select status</option>}
        {statusOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </Field>
  );
  return (
    <section aria-labelledby="kb-editor-title" className="order-first min-w-0 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:order-none">
      <header className="flex items-start justify-between gap-3 border-b border-purple-100 bg-[#f3eafa]/80 px-5 py-4 dark:border-purple-900 dark:bg-purple-950/60">
        <div>
          <h2 id="kb-editor-title" className="text-base font-bold text-slate-900 dark:text-slate-100">{sourceVersion ? 'Create Version' : id ? `Edit ${label}` : `Create ${label}`}</h2>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {sourceVersion ? 'Update the details for the new version.'
              : id ? `Update ${label.toLowerCase()} details and save changes.`
                : resource === 'Article' ? 'Enter the details for the first version.' : `Fill in details to create a new ${label.toLowerCase()}.`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Status value={currentStatus} options={statusLabels} />
          <button type="button" onClick={close} disabled={busy} aria-label="Close editor"
            className="rounded-lg p-1 text-slate-500 transition hover:bg-purple-100 hover:text-slate-900 dark:hover:bg-purple-900 dark:hover:text-white">
            <X className="size-4" />
          </button>
        </div>
      </header>
      <div className="max-h-[calc(100vh-275px)] overflow-y-auto p-4 sm:p-5">
      {detail.isError ? <Problem error={errorText(detail.error)} /> : id && !current || missingOptions ? (
        optionError ? <Problem error={errorText(optionError)} /> : <p role="status" className="text-sm text-slate-500">Loading form…</p>
      ) : resource !== 'Article' && !statusOptions.length ? (
        <Problem error="No status options are configured for this form. Check the Knowledge Base lookups." />
      ) : (
        <form onSubmit={submit} className="space-y-4 [&_input]:rounded-xl [&_select]:rounded-xl">
          <Problem error={problem} />
          <fieldset disabled={busy} className="grid min-w-0 gap-3.5 sm:grid-cols-2">
            {resource === 'Article' ? <>
              <div className="sm:col-span-2"><Field label={contentKind === 'faq' ? 'Question' : 'Title'} required>
                <Input name="title" required maxLength={250} placeholder={contentKind === 'faq' ? 'Enter question...' : 'Enter article title...'} defaultValue={formArticle?.Article_Title ?? ''} />
              </Field></div>
              <div className="grid gap-3.5 sm:col-span-2 sm:grid-cols-2">
                <Field label="Category" required>
                  <select
                    name="category"
                    required
                    value={selectedCategoryId ?? ''}
                    onChange={(event) => setSelectedCategoryId(Number(event.target.value) || undefined)}
                    className={selectClass}
                  >
                    <option value="">Select active category</option>
                    {parentOptions.map((item) => <option key={item.id} value={item.id}>{item.Category_Name} ({item.Category_Code})</option>)}
                  </select>
                </Field>
                <Field label="Content type" required>
                  <select name="type" required value={selectedContentTypeId ?? ''} onChange={(event) => setSelectedContentTypeId(Number(event.target.value) || undefined)} className={selectClass}>
                    <option value="">Select active content type</option>
                    {formArticle?.Content_Type != null && !types.records?.some((item) => item.id === formArticle.Content_Type) &&
                      <option value={formArticle.Content_Type}>Current content type (#{formArticle.Content_Type})</option>}
                    {(types.records ?? []).map((item) => <option key={item.id} value={item.id}>{item.ContentType_Name}</option>)}
                  </select>
                </Field>
              </div>
              <div className="sm:col-span-2"><Field label="Summary"><textarea name="summary" rows={2} placeholder="Brief overview..." className={`${selectClass} py-2`} defaultValue={formArticle?.Summary ?? ''} /></Field></div>
              <div className="sm:col-span-2"><Field label={contentKind === 'faq' ? 'Answer' : 'Article content'} required>
                <textarea name="content" rows={5} required placeholder={contentKind === 'faq' ? 'Write clear answer...' : 'Write article content...'} className={`${selectClass} py-2`} defaultValue={formArticle?.Article_Content ?? ''} />
              </Field></div>
              <div className={cn('grid gap-3.5 sm:col-span-2', (!id || Boolean(sourceVersion)) ? 'sm:grid-cols-2' : 'sm:grid-cols-1')}>
                <Field label="Visibility">
                  <select name="visibility" defaultValue={formArticle?.Visibility ??
                    (config.currentData?.Default_Visibility === 'Selected Tenants'
                      ? 'Internal' : config.currentData?.Default_Visibility ?? 'Internal')} className={selectClass}>
                    {visibilityOptions.filter((value) => value !== 'Selected Tenants' || formArticle?.Visibility === value)
                      .map((value) => <option key={value}>{value}</option>)}
                  </select>
                </Field>
                {(!id || Boolean(sourceVersion)) && <Field label="Version" required>
                  <Input name="versionNumber" placeholder="e.g. 1.0, 1.1, 2.0" required className="mb-0 min-h-9" />
                </Field>}
              </div>
              {sourceVersion && (
                <div className="sm:col-span-2">
                  <Field label="Change Summary" required>
                    <Input name="changeSummary" required maxLength={500} placeholder="Describe what changed in this version..." />
                  </Field>
                </div>
              )}
              {contentKind === 'article' && (
                <div className="sm:col-span-2">
                  <Field label="Tags (comma-separated)">
                    <Input name="tags" placeholder="e.g. billing, setup" defaultValue={formArticle?.Tags?.join(', ') ?? ''} />
                  </Field>
                </div>
              )}
            </> : <>
              <div className="grid gap-3.5 sm:col-span-2 sm:grid-cols-2">
                <Field label="Code" required><Input name="code" maxLength={50} required placeholder={resource === 'Category' ? 'e.g. KBC-01' : 'e.g. KBT-01'} defaultValue={category?.Category_Code ?? contentType?.ContentType_Code ?? ''} /></Field>
                <Field label="Name" required>
                  <Input name="title" required maxLength={resource === 'ContentType' ? 150 : 250} placeholder={`Enter ${label.toLowerCase()} name...`}
                    defaultValue={category?.Category_Name ?? contentType?.ContentType_Name ?? ''} />
                </Field>
              </div>
              {resource === 'Category' ? <div className="grid min-w-0 gap-3.5 border-y border-slate-200/80 py-3.5 sm:col-span-2 dark:border-slate-800">
                <Field label="Parent category">
                  <select name="parent" defaultValue={category?.Parent_Category ?? parent ?? ''} className={selectClass}
                    onChange={(event) => setSelectedParentId(Number(event.target.value) || undefined)}>
                    <option value="">No parent</option>
                    {parentOptions.map((item) => <option key={item.id} value={item.id}>{item.Category_Name} ({item.Category_Code})</option>)}
                  </select>
                </Field>
                {inheritsProducts ? (
                  <div className="min-w-0 space-y-2 rounded-lg bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60" role="status" aria-atomic="true">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-200">Inherited products</p>
                    {newCategoryProducts.length ? (
                      <ul className="flex flex-wrap gap-1.5">
                        {newCategoryProducts.map((productId) => (
                          <li key={productId} className="max-w-full break-words rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                            {products.find((product) => product.id === productId)?.label ?? `Product #${productId}`}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-slate-600 dark:text-slate-400">This parent has no mapped products.</p>
                    )}
                  </div>
                ) : (
                  <Field label="Products">
                    <MultipleChoice name="products" values={category?.Products ?? []} options={products} placeholder="+ Add product..." />
                  </Field>
                )}
              </div> : <div className="grid gap-3.5 sm:col-span-2 sm:grid-cols-2">
                <Field label="Content kind">
                  <select name="kind" defaultValue={contentType?.Content_Kind ?? kind} className={selectClass}>
                    {contentKindOptions.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </Field>
                <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:border-purple-200 hover:bg-purple-50/40 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-200">
                  <input type="checkbox" name="approvalRequired" defaultChecked={contentType?.Approval_Required ?? true} className="size-4 rounded accent-[#6222cc]" />
                  Require approval before publishing
                </label>
              </div>}
              <div className="sm:col-span-2"><Field label="Description"><textarea name="summary" rows={3} placeholder="Optional description..." className={`${selectClass} py-2`} defaultValue={category?.Description ?? contentType?.Description ?? ''} /></Field></div>
              <div className="grid gap-3.5 sm:col-span-2 sm:grid-cols-2">
                <IconPicker initialValue={category?.Category_Icon ?? contentType?.ContentType_Icon ?? ''} disabled={saving.isLoading} />
                {statusField}
              </div>
            </>}
            {resource === 'Article' && (
              <div className="sm:col-span-2">
                <Field label="Products">
                  <MultipleChoice
                    key={selectedCategoryId}
                    name="products"
                    values={articleProducts}
                    options={availableProducts}
                    placeholder={!selectedCategoryId ? 'Select a category first' :
                      categoryProducts.length ? '+ Add product...' : 'No products mapped to this category'}
                  />
                </Field>
              </div>
            )}
          </fieldset>
          {resource === 'Article' ? (
            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <Button type="button" size="sm" variant="outline" className="rounded-xl" onClick={close} disabled={busy}>Cancel</Button>
              <Button type="submit" size="sm" variant="outline" className="rounded-xl border-purple-200 text-[#6222cc] hover:bg-purple-50"
                disabled={busy} onClick={() => { submitIntent.current = 'draft'; }}>
                {busy && submitIntent.current === 'draft' ? 'Saving…' : 'Save Draft'}
              </Button>
              <Button type="submit" size="sm" className={primaryClass}
                disabled={busy} onClick={() => { submitIntent.current = approvalRequired ? 'submit' : 'publish'; }}>
                {busy && submitIntent.current !== 'draft'
                  ? 'Saving…'
                  : approvalRequired ? 'Submit for Approval' : 'Publish'}
              </Button>
            </div>
          ) : (
            <FormButtons close={close} saving={busy} label="Save" />
          )}
        </form>
      )}
      </div>
    </section>
  );
}

const settingLabels = {
  Is_Enabled: 'Enable Knowledge Base',
  Article_Approval_Required: 'Require approval for articles',
  FAQ_Approval_Required: 'Require approval for FAQs',
  Auto_Publish_After_Approval: 'Publish automatically after approval',
  Allow_Attachments: 'Allow attachments',
  Enable_Related_Articles: 'Enable related articles',
  Enable_Customer_Search: 'Enable customer search',
  Enable_Approval_Notifications: 'Send approval notifications',
} as const;

export function SettingsPanel() {
  const query = useKbSettingsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [save, saving] = useKbUpdateSettingsMutation();
  const [problem, setProblem] = useState('');
  const data = query.currentData;
  if (!data) return <div className={cardClass}>
    {query.isError ? <div className="space-y-3">
      <Problem error={errorText(query.error)} />
      <Button type="button" size="sm" variant="outline" onClick={() => query.refetch()}>Retry</Button>
    </div> : <p role="status">Loading settings…</p>}
  </div>;

  return <form className="max-w-3xl overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900" key={JSON.stringify(data)} onSubmit={async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const switches = Object.fromEntries(Object.keys(settingLabels).map((name) => [name, form.has(name)]));
    const body = { ...data, ...switches, Default_Visibility: (text(form, 'visibility') || null) as KbVisibility | null,
      Max_Attachment_Size_MB: Number(form.get('maxSize')) };
    setProblem('');
    try {
      await save(body as KbSettings).unwrap();
      toast.success('Settings saved');
    } catch (error) {
      setProblem(errorText(error));
    }
  }}>
    <div className="border-b border-purple-100 bg-[#f3eafa] px-5 py-3.5 dark:border-purple-900 dark:bg-purple-950/60">
      <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Global Knowledge Base Settings</h2>
      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Configure approval workflows, visibility defaults, and search preferences.</p>
    </div>
    <fieldset disabled={saving.isLoading} className="min-w-0 space-y-4 p-5">
      <Problem error={problem} />
      <div className="grid gap-2.5 sm:grid-cols-2">
        {(Object.keys(settingLabels) as (keyof typeof settingLabels)[]).map((key) => (
          <label key={key} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium text-slate-700 transition hover:border-purple-200 hover:bg-purple-50/40 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-200">
            <input type="checkbox" name={key} defaultChecked={data[key]} className="size-4 rounded accent-[#6222cc]" />
            {settingLabels[key]}
          </label>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Default visibility"><select name="visibility" className={selectClass} defaultValue={data.Default_Visibility ?? ''}>
          <option value="">Use system default</option>
          {KB_VISIBILITIES.map((name) => <option key={name}>{name}</option>)}
        </select></Field>
        <Field label="Maximum attachment size in MB"><Input name="maxSize" type="number" min={1} className="rounded-xl" defaultValue={data.Max_Attachment_Size_MB} required /></Field>
      </div>
      <div className="flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
        <Button type="submit" size="sm" className={primaryClass} disabled={saving.isLoading}>{saving.isLoading ? 'Saving…' : 'Save Settings'}</Button>
      </div>
    </fieldset>
  </form>;
}
