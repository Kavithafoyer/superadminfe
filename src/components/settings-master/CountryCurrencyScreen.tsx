'use client';

import { useState, type FormEvent } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { Download, Eye, Globe, MoreVertical, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  exportCountryCurrency, useCountryCurrencyDetailQuery, useCountryCurrencyListQuery,
  useCountryCurrencyOptionsQuery, useDeleteCountryCurrencyMutation, useSaveCountryCurrencyMutation,
  type CountryCurrencyRecord, type CountryCurrencyResource, type CountryCurrencyValues,
} from '@/service/api/countryCurrencyApi';
import { SettingsMasterHeader } from './SettingsMasterShared';

type Field = {
  key: string;
  label: string;
  placeholder?: string;
  type?: 'number' | 'date' | 'boolean';
  lookup?: 'Country' | 'Currency';
  lookupByCode?: boolean;
  choices?: readonly string[];
  optional?: boolean;
  defaultValue?: string | boolean;
  maxLength?: number;
};

const statusField: Field = { key: 'Status', label: 'Status', choices: ['Active', 'Inactive'], defaultValue: 'Active' };
const regionField: Field = {
  key: 'Region', label: 'Region', optional: true,
  choices: ['Africa', 'Asia', 'Europe', 'Middle East', 'North America', 'Oceania', 'South America'],
};

const resources: { resource: CountryCurrencyResource; label: string; singular: string; fields: Field[]; filters: string[] }[] = [
  {
    resource: 'Country', label: 'Countries', singular: 'Country', filters: ['Status', 'Region'],
    fields: [
      { key: 'Country_Name', label: 'Country Name', placeholder: 'e.g. India' },
      { key: 'ISO_Code', label: 'ISO Code', placeholder: 'e.g. IN', maxLength: 2 },
      regionField,
      { key: 'Default_Currency_Code', label: 'Default Currency', lookup: 'Currency', lookupByCode: true, optional: true },
      statusField,
    ],
  },
  {
    resource: 'Currency', label: 'Currencies', singular: 'Currency', filters: ['Status'],
    fields: [
      { key: 'Currency_Name', label: 'Currency Name', placeholder: 'e.g. Indian Rupee' },
      { key: 'Currency_Code', label: 'Currency Code', placeholder: 'e.g. INR', maxLength: 3 },
      { key: 'Symbol', label: 'Symbol', placeholder: 'e.g. ₹', optional: true },
      { key: 'Decimal_Places', label: 'Decimal Places', placeholder: 'e.g. 2', type: 'number', defaultValue: '2' },
      statusField,
    ],
  },
  {
    resource: 'ExchangeRate', label: 'Exchange Rates', singular: 'Exchange Rate', filters: ['From_Currency_Id', 'To_Currency_Id', 'Status'],
    fields: [
      { key: 'From_Currency_Id', label: 'Base Currency', lookup: 'Currency' },
      { key: 'To_Currency_Id', label: 'Target Currency', lookup: 'Currency' },
      { key: 'Rate', label: 'Exchange Rate', placeholder: 'e.g. 83.50', type: 'number' },
      { key: 'Effective_Date', label: 'Effective Date', type: 'date', optional: true },
      { key: 'Source', label: 'Source', placeholder: 'e.g. Manual, ECB, Open Exchange Rates', optional: true },
      statusField,
    ],
  },
  {
    resource: 'CountryCurrencyMapping', label: 'Country-Currency Mapping', singular: 'Mapping', filters: ['Country_Id', 'Currency_Id', 'Status'],
    fields: [
      { key: 'Country_Id', label: 'Country', lookup: 'Country' },
      { key: 'Currency_Id', label: 'Currency', lookup: 'Currency' },
      { key: 'Is_Default', label: 'Default Currency', type: 'boolean', defaultValue: true },
      statusField,
    ],
  },
  {
    resource: 'CountryCurrencySettings', label: 'Settings', singular: 'Settings Record', filters: ['Status'],
    fields: [
      { key: 'Default_Country_Id', label: 'Default Country', lookup: 'Country', optional: true },
      { key: 'Default_Currency_Id', label: 'Default Currency', lookup: 'Currency', optional: true },
      { key: 'Exchange_Rate_Source', label: 'Exchange Rate Source', choices: ['Manual', 'Open Exchange Rates', 'European Central Bank'], defaultValue: 'Manual' },
      { key: 'Auto_Update_Rates', label: 'Auto Update Exchange Rates', type: 'boolean', defaultValue: false },
      { key: 'Status', label: 'Status', choices: ['Draft', 'Published'], defaultValue: 'Published' },
    ],
  },
];

const selectClass = 'min-h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none transition focus:border-[#6222cc] focus:ring-2 focus:ring-purple-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';
const primaryClass = 'rounded-xl bg-[#6222cc] text-white shadow-xs hover:bg-[#521cb0]';
const pageSize = 10;

function errorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = error.data;
    const message = typeof data === 'string' ? data : data && typeof data === 'object' && 'Error' in data ? data.Error : '';
    if (typeof message === 'string' && /relation ["'](?:Country|Currency|ExchangeRate|CountryCurrencyMapping|CountryCurrencySettings)["'] does not exist/i.test(message)) {
      return 'The Country & Currency database tables are missing.';
    }
  }
  if (error && typeof error === 'object' && 'data' in error && error.data && typeof error.data === 'object') {
    const detail = error.data as Record<string, unknown>;
    return Object.entries(detail).map(([field, value]) => {
      const message = Array.isArray(value) ? value.join(' ') : String(value);
      return ['Error', 'error', 'detail'].includes(field) ? message : `${field.replaceAll('_', ' ')}: ${message}`;
    }).join(' ') || 'The request failed. Try again.';
  }
  return 'The request failed. Try again.';
}

function lookupId(value: unknown) {
  if (typeof value === 'object' && value !== null && 'id' in value) return String(value.id);
  return value == null ? '' : String(value);
}

function optionLabel(record: CountryCurrencyRecord, resource: 'Country' | 'Currency') {
  const name = resource === 'Country' ? record.Country_Name : record.Currency_Name;
  const code = resource === 'Country' ? record.ISO_Code : record.Currency_Code;
  return [name, code].filter(Boolean).join(' · ') || String(record.id);
}

type Lookups = Record<'Country' | 'Currency', CountryCurrencyRecord[]>;

function optionValue(record: CountryCurrencyRecord, field: Field) {
  return field.lookupByCode ? String(record.Currency_Code ?? '') : String(record.id);
}

function displayValue(record: CountryCurrencyRecord, field: Field, lookups: Lookups) {
  const value = record[field.key];
  if (value == null || value === '') return '—';
  if (field.lookup) {
    const match = lookups[field.lookup].find((option) => optionValue(option, field) === lookupId(value));
    if (match) return optionLabel(match, field.lookup);
    if (typeof value === 'object' && 'id' in value) return optionLabel(value as CountryCurrencyRecord, field.lookup);
    return lookupId(value);
  }
  return typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value);
}

function rowTitle(record: CountryCurrencyRecord, fields: Field[], lookups: Lookups) {
  return displayValue(record, fields[0], lookups);
}

function Options({ field, lookups, current }: { field: Field; lookups: Lookups; current: string }) {
  if (field.lookup) {
    const resource = field.lookup;
    const options = lookups[resource].filter((option) => optionValue(option, field));
    return <>
      {current && !options.some((option) => optionValue(option, field) === current) && <option value={current}>{current}</option>}
      {options.map((option) => <option key={option.id} value={optionValue(option, field)}>{optionLabel(option, resource)}</option>)}
    </>;
  }
  const choices = field.choices ?? [];
  return <>
    {current && !choices.includes(current) && <option value={current}>{current}</option>}
    {choices.map((choice) => <option key={choice}>{choice}</option>)}
  </>;
}

function Editor({
  resource, fields, record, lookups, saving, close, save,
}: {
  resource: CountryCurrencyResource;
  fields: Field[];
  record?: CountryCurrencyRecord;
  lookups: Lookups;
  saving: boolean;
  close: () => void;
  save: (values: CountryCurrencyValues) => Promise<void>;
}) {
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values: CountryCurrencyValues = {};
    for (const field of fields) {
      const value = String(data.get(field.key) ?? '').trim();
      if (field.type === 'boolean') values[field.key] = data.has(field.key);
      else if (!value && !field.optional) {
        setError(`Enter ${field.label.toLowerCase()}.`);
        return;
      } else if (field.lookupByCode) values[field.key] = value || null;
      else if (field.lookup) {
        const option = lookups[field.lookup].find((item) => String(item.id) === value);
        values[field.key] = option?.id ?? (value || null);
      } else if (field.type === 'number' && field.key === 'Decimal_Places') {
        const num = Number(value);
        if (!Number.isInteger(num) || num < 0 || num > 6) {
          setError('Decimal places must be a whole number between 0 and 6.');
          return;
        }
        values[field.key] = num;
      } else if (field.key === 'Rate') {
        const rate = Number(value);
        if (!Number.isFinite(rate) || rate <= 0) {
          setError('Exchange rate must be greater than 0.');
          return;
        }
        values[field.key] = value;
      } else if (field.key === 'ISO_Code') {
        if (!/^[A-Za-z]{2}$/.test(value)) {
          setError('ISO Code must be a 2-letter code (e.g. IN, US).');
          return;
        }
        values[field.key] = value.toUpperCase();
      } else if (field.key === 'Currency_Code') {
        if (!/^[A-Za-z]{3}$/.test(value)) {
          setError('Currency Code must be a 3-letter code (e.g. INR, USD).');
          return;
        }
        values[field.key] = value.toUpperCase();
      } else values[field.key] = field.type === 'date' && !value ? null : value;
    }
    if (values.Status === 'Active' || values.Status === 'Inactive') values.Is_Active = values.Status === 'Active';
    if (resource === 'ExchangeRate' && values.From_Currency_Id === values.To_Currency_Id) {
      setError('Choose different base and target currencies.');
      return;
    }
    setError('');
    try {
      await save(values);
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  return <form className="space-y-4" onSubmit={submit}>
    {error && <p role="alert" className="rounded-md bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">{error}</p>}
    <fieldset disabled={saving} className="grid min-w-0 gap-4 sm:grid-cols-2">
      {fields.map((field) => {
        const initial = record?.[field.key] ?? field.defaultValue;
        const value = field.lookup ? lookupId(initial) : String(initial ?? '');
        return <label key={field.key} className="grid min-w-0 gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
          <span className={cn(!field.optional && field.type !== 'boolean' && "after:ml-0.5 after:text-rose-500 after:content-['*']")}>
            {field.label}
          </span>
          {field.type === 'boolean' ? (
            <div className="flex min-h-9 items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 dark:border-slate-700 dark:bg-slate-900">
              <input type="checkbox" name={field.key} defaultChecked={initial === true} className="size-4 rounded accent-[#6222cc]" />
              <span className="text-xs font-normal text-slate-600 dark:text-slate-300">Enabled</span>
            </div>
          ) : field.lookup || field.choices ? (
            <select name={field.key} required={!field.optional} defaultValue={value} className={selectClass}>
              <option value="">{field.optional ? 'None' : 'Select…'}</option>
              <Options field={field} lookups={lookups} current={value} />
            </select>
          ) : (
            <Input name={field.key} type={field.type ?? 'text'} required={!field.optional} defaultValue={value}
              placeholder={field.placeholder}
              maxLength={field.maxLength} minLength={field.maxLength}
              step={field.key === 'Rate' ? '0.000001' : undefined}
              max={field.key === 'Decimal_Places' ? 6 : undefined}
              min={field.key === 'Rate' ? '0.000001' : field.type === 'number' ? 0 : undefined}
              className="h-9 rounded-xl text-xs" />
          )}
        </label>;
      })}
    </fieldset>
    <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
      <Button type="button" variant="outline" size="sm" className="rounded-xl" disabled={saving} onClick={close}>Cancel</Button>
      <Button type="submit" size="sm" className={primaryClass} disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
    </div>
  </form>;
}

type Panel = { mode: 'create' } | { mode: 'view' | 'edit'; id: CountryCurrencyRecord['id'] };

function ResourcePanel({ config }: { config: typeof resources[number] }) {
  const { resource, label, singular, fields } = config;
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [panel, setPanel] = useState<Panel>();
  const [deleteTarget, setDeleteTarget] = useState<CountryCurrencyRecord>();
  const [exporting, setExporting] = useState(false);
  const term = search.trim();
  const filtersByField = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
  const criteria = { ...filtersByField, search: term || undefined };
  const mode = Object.keys(filtersByField).length ? 'filter' : term ? 'search' : 'list';
  const list = useCountryCurrencyListQuery({ resource, mode, params: { ...criteria, page } });
  const usesLookup = (kind: 'Country' | 'Currency') => fields.some((field) => field.lookup === kind);
  const countries = useCountryCurrencyOptionsQuery(usesLookup('Country') ? 'Country' : skipToken);
  const currencies = useCountryCurrencyOptionsQuery(usesLookup('Currency') ? 'Currency' : skipToken);
  const lookups: Lookups = { Country: countries.currentData ?? [], Currency: currencies.currentData ?? [] };
  const detail = useCountryCurrencyDetailQuery(panel && panel.mode !== 'create' ? { resource, id: panel.id } : skipToken);
  const [save, saving] = useSaveCountryCurrencyMutation();
  const [remove, removing] = useDeleteCountryCurrencyMutation();
  const data = list.currentData;
  const rows = data?.results ?? [];
  const hasNext = data?.next === undefined ? page * pageSize < (data?.count ?? 0) : !!data.next;
  const close = () => setPanel(undefined);

  async function download() {
    setExporting(true);
    try {
      const downloaded = await exportCountryCurrency(resource, {});
      if (!downloaded) toast.error('Export failed. Try again.');
    } finally {
      setExporting(false);
    }
  }

  const panelTitle = panel
    ? panel.mode === 'create'
      ? `Add ${singular}`
      : panel.mode === 'edit'
        ? `Edit ${singular}`
        : `${singular} Details`
    : '';
  const panelStatus = panel?.mode === 'create'
    ? (resource === 'CountryCurrencySettings' ? 'Published' : 'Active')
    : String(detail.currentData?.Status ?? 'Active');

  return <>
    <div className={cn('grid items-start gap-4', panel && 'lg:grid-cols-12')}>
      <div className={cn('min-w-0', panel ? 'lg:col-span-7' : 'lg:col-span-12')}>
        <Card className="gap-0 overflow-hidden rounded-2xl border-slate-200/90 py-0 shadow-xs dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <h2 className="text-sm font-semibold">{label}</h2>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" className="rounded-xl" disabled={exporting} onClick={download}>
                <Download /> {exporting ? 'Exporting…' : 'Export all'}
              </Button>
              <Button type="button" size="sm" className={primaryClass} onClick={() => setPanel({ mode: 'create' })}>
                <Plus /> Add {singular}
              </Button>
            </div>
          </div>
      <div className="grid gap-2 border-t px-4 py-3 sm:grid-cols-2 lg:flex lg:items-end">
        <label className="grid min-w-0 flex-1 gap-1.5 text-xs font-medium">
          <span>Search</span>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
            <Input type="search" value={search} onChange={(event) => {
              setSearch(event.target.value);
              if (event.target.value.trim() && Object.keys(filtersByField).length) setFilters({});
              setPage(1);
            }}
              placeholder={`Search ${label.toLowerCase()}`} className="h-9 pl-8 text-xs" />
          </div>
        </label>
        {fields.filter((field) => config.filters.includes(field.key)).map((field) => (
          <label key={field.key} className="grid gap-1.5 text-xs font-medium">
            <span>{field.label}</span>
            <select className={selectClass} value={filters[field.key] ?? ''} onChange={(event) => {
              setFilters((current) => ({ ...current, [field.key]: event.target.value }));
              if (event.target.value) setSearch('');
              setPage(1);
            }}>
              <option value="">All</option>
              <Options field={field} lookups={lookups} current={filters[field.key] ?? ''} />
            </select>
          </label>
        ))}
        <Button variant="ghost" size="sm" disabled={!term && !Object.keys(filtersByField).length}
          onClick={() => { setFilters({}); setSearch(''); setPage(1); }}>Clear filters</Button>
      </div>
      {(countries.isError || currencies.isError) && (
        <p role="alert" className="px-4 pb-3 text-xs text-rose-700 dark:text-rose-300">Some country or currency choices could not be loaded.</p>
      )}
      <div className="overflow-x-auto border-y">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
            <tr>{fields.map((field) => <th key={field.key} scope="col" className="whitespace-nowrap px-4 py-2.5 font-semibold">{field.label}</th>)}
              <th scope="col" className="px-4 py-2.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {list.isError || list.isFetching || !rows.length ? (
              <tr><td colSpan={fields.length + 1} className="px-4 py-6 text-center text-muted-foreground">
                {list.isError ? <div className="space-y-2">
                  <p role="alert">Could not load {label.toLowerCase()}. {errorMessage(list.error)}</p>
                  <Button type="button" variant="outline" size="sm" onClick={() => list.refetch()}>Retry</Button>
                </div> : <span role="status">{list.isFetching ? 'Loading records…' : 'No matching records.'}</span>}
              </td></tr>
            ) : rows.map((row) => (
              <tr key={row.id}>
                {fields.map((field, index) => index === 0 ? (
                  <th key={field.key} scope="row" className="px-4 py-2.5 font-medium">
                    <button type="button" className="text-violet-700 hover:underline dark:text-violet-300"
                      onClick={() => setPanel({ mode: 'view', id: row.id })}>{displayValue(row, field, lookups)}</button>
                  </th>
                ) : <td key={field.key} className="whitespace-nowrap px-4 py-2.5">{displayValue(row, field, lookups)}</td>)}
                <td className="px-4 py-2">
                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger type="button" aria-label={`Actions for ${rowTitle(row, fields, lookups)}`}
                      className="rounded p-1 hover:bg-muted"><MoreVertical className="size-4" /></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setPanel({ mode: 'view', id: row.id })}><Eye /> Details</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setPanel({ mode: 'edit', id: row.id })}><Pencil /> Edit</DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" disabled={removing.isLoading} onClick={() => setDeleteTarget(row)}><Trash2 /> Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-muted-foreground">
        <span>Page {page}{data ? ` · ${data.count} records` : ''}</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1 || list.isFetching} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button variant="outline" size="sm" disabled={!hasNext || list.isFetching || list.isError} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      </div>
    </Card>
      </div>

      {panel && (
        <section aria-labelledby="cc-panel-title" className="order-first min-w-0 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:order-none lg:col-span-5">
          <header className="flex items-start justify-between gap-3 border-b border-purple-100 bg-[#f3eafa] px-4 py-3.5 dark:border-purple-900 dark:bg-purple-950/60">
            <div>
              <h2 id="cc-panel-title" className="text-base font-bold text-slate-900 dark:text-slate-100">{panelTitle}</h2>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {panel.mode === 'create'
                  ? `Fill in details to add a new ${singular.toLowerCase()}.`
                  : panel.mode === 'edit'
                    ? `Update ${singular.toLowerCase()} details and save changes.`
                    : `View ${singular.toLowerCase()} configuration details.`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={cn(
                'whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium',
                ['Active', 'Published'].includes(panelStatus)
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
              )}>
                {panelStatus}
              </span>
              <button
                type="button"
                onClick={close}
                disabled={saving.isLoading}
                aria-label="Close panel"
                className="rounded-lg p-1 text-slate-500 transition hover:bg-purple-100 hover:text-slate-900 dark:hover:bg-purple-900 dark:hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>
          </header>
          <div className="p-4">
            {panel.mode !== 'create' && !detail.currentData ? (
              detail.isError ? <p role="alert" className="text-sm text-rose-700">{errorMessage(detail.error)}</p>
                : <p role="status" className="text-sm text-muted-foreground">Loading details…</p>
            ) : panel.mode === 'view' && detail.currentData ? (
              <div className="space-y-4">
                <dl className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-950/40">
                  {fields.map((field) => <div key={field.key}>
                    <dt className="text-[11px] text-slate-400">{field.label}</dt>
                    <dd className="mt-0.5 text-xs font-semibold text-slate-800 dark:text-slate-100">{displayValue(detail.currentData!, field, lookups)}</dd>
                  </div>)}
                </dl>
                <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Button type="button" variant="outline" size="sm" className="rounded-xl" onClick={close}>Close</Button>
                  <Button type="button" size="sm" className={primaryClass} onClick={() => setPanel({ mode: 'edit', id: panel.id })}>
                    <Pencil className="size-3.5" /> Edit
                  </Button>
                </div>
              </div>
            ) : (
              <Editor key={panel.mode === 'create' ? 'new' : panel.id} resource={resource} fields={fields}
                record={panel.mode === 'edit' ? detail.currentData : undefined} lookups={lookups} saving={saving.isLoading} close={close}
                save={async (values) => {
                  await save({ resource, values, id: panel.mode === 'edit' ? panel.id : undefined }).unwrap();
                  if (panel.mode === 'create') setPage(1);
                  toast.success(`${singular} saved.`);
                  close();
                }} />
            )}
          </div>
        </section>
      )}
    </div>

    <ConfirmDeleteDialog isOpen={!!deleteTarget} loading={removing.isLoading}
      description={deleteTarget ? `Delete “${rowTitle(deleteTarget, fields, lookups)}”?` : undefined}
      onClose={() => setDeleteTarget(undefined)}
      onConfirm={async () => {
        if (!deleteTarget) return;
        try {
          await remove({ resource, id: deleteTarget.id }).unwrap();
          if (page > 1 && rows.length === 1) setPage(page - 1);
          toast.success(`${singular} deleted.`);
        } catch (error) {
          toast.error(errorMessage(error));
        }
      }} />
  </>;
}

export function CountryCurrencyScreen() {
  const [resource, setResource] = useState<CountryCurrencyResource>('Country');
  const config = resources.find((item) => item.resource === resource) ?? resources[0];
  return <div className="min-h-screen space-y-5 bg-[#f8f9fc] p-4 pb-8 md:p-6 dark:bg-slate-950">
    <SettingsMasterHeader breadcrumbs={['Country & Currency']} icon={Globe} title="Country & Currency"
      subtitle="Manage countries, currencies, exchange rates, and billing defaults." />
    <nav aria-label="Country & Currency sections" className="flex flex-wrap gap-2">
      {resources.map((item) => (
        <Button key={item.resource} type="button" size="sm" variant={resource === item.resource ? 'default' : 'outline'}
          aria-current={resource === item.resource ? 'page' : undefined}
          className={cn('rounded-xl', resource === item.resource ? 'bg-[#6222cc] text-white hover:bg-[#521cb0]' : 'bg-white')}
          onClick={() => setResource(item.resource)}>{item.label}</Button>
      ))}
    </nav>
    <ResourcePanel key={resource} config={config} />
  </div>;
}
