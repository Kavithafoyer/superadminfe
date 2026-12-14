'use client';

import { useState, type FormEvent } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  ArrowLeft, Check, CheckCircle2, ChevronLeft, ChevronRight, Coins, Download,
  FileText, Globe, Link2, Pencil, Plus, Search, Settings, Target, Trash2,
  TrendingUp, Users, X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  exportCountryCurrency, useCountryCurrencyDetailQuery, useCountryCurrencyKpiQuery,
  useCountryCurrencyListQuery, useCountryCurrencyLookupsQuery, useCountryCurrencyOptionsQuery,
  useDeleteCountryCurrencyMutation, useSaveCountryCurrencyMutation,
  type CountryCurrencyRecord, type CountryCurrencyResource, type CountryCurrencyValues,
} from '@/service/api/countryCurrencyApi';
import { useGetStatusLookupQuery } from '@/service/api/superAdminService';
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

const statusField: Field = { key: 'Status', label: 'Status', choices: [], defaultValue: 'Active' };
const regionField: Field = {
  key: 'Region', label: 'Region', optional: true, choices: [],
};

const resources: {
  resource: CountryCurrencyResource;
  label: string;
  singular: string;
  icon: typeof Globe;
  searchPlaceholder: string;
  fields: Field[];
  filters: string[];
}[] = [
  {
    resource: 'Country', label: 'Countries', singular: 'Country', icon: Globe,
    searchPlaceholder: 'Search by country name, code...',
    filters: ['Status', 'Region'],
    fields: [
      { key: 'Country_Name', label: 'Country Name', placeholder: 'e.g. India' },
      { key: 'ISO_Code', label: 'ISO Code', placeholder: 'e.g. IN', maxLength: 2 },
      regionField,
      { key: 'Default_Currency_Code', label: 'Default Currency', lookup: 'Currency', lookupByCode: true, optional: true },
      statusField,
    ],
  },
  {
    resource: 'Currency', label: 'Currencies', singular: 'Currency', icon: Coins,
    searchPlaceholder: 'Search by currency name, code or symbol...',
    filters: ['Status'],
    fields: [
      { key: 'Currency_Name', label: 'Currency Name', placeholder: 'e.g. Indian Rupee' },
      { key: 'Currency_Code', label: 'Currency Code', placeholder: 'e.g. INR', maxLength: 3 },
      { key: 'Symbol', label: 'Symbol', placeholder: 'Auto-filled from code', optional: true },
      { key: 'Decimal_Places', label: 'Decimal Places', placeholder: 'e.g. 2', type: 'number', defaultValue: '2' },
      statusField,
    ],
  },
  {
    resource: 'ExchangeRate', label: 'Exchange Rates', singular: 'Exchange Rate', icon: TrendingUp,
    searchPlaceholder: 'Search exchange rates...',
    filters: ['From_Currency_Id', 'To_Currency_Id', 'Status'],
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
    resource: 'CountryCurrencyMapping', label: 'Country-Currency Mapping', singular: 'Mapping', icon: Link2,
    searchPlaceholder: 'Search mappings...',
    filters: ['Country_Id', 'Currency_Id', 'Status'],
    fields: [
      { key: 'Country_Id', label: 'Country', lookup: 'Country' },
      { key: 'Currency_Id', label: 'Currency', lookup: 'Currency' },
      { key: 'Is_Default', label: 'Default Currency', type: 'boolean', defaultValue: true },
      statusField,
    ],
  },
  {
    resource: 'CountryCurrencySettings', label: 'Settings', singular: 'Settings Record', icon: Settings,
    searchPlaceholder: 'Search settings...',
    filters: ['Status'],
    fields: [
      { key: 'Default_Country_Id', label: 'Default Country', lookup: 'Country', optional: true },
      { key: 'Default_Currency_Id', label: 'Default Currency', lookup: 'Currency', optional: true },
      { key: 'Exchange_Rate_Source', label: 'Exchange Rate Source', choices: [], defaultValue: 'Manual' },
      { key: 'Auto_Update_Rates', label: 'Auto Update Exchange Rates', type: 'boolean', defaultValue: false },
      { key: 'Status', label: 'Status', choices: [], defaultValue: 'Published' },
    ],
  },
];

const selectClass = 'h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none transition focus:border-[#6222cc] focus:ring-2 focus:ring-purple-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';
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

function StatusPill({ value }: { value: unknown }) {
  const text = String(value ?? '—');
  const active = ['Active', 'Published'].includes(text);
  const draft = text === 'Draft';
  return (
    <span className={cn(
      'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium',
      active
        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300'
        : draft
          ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300'
          : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300',
    )}>
      {active && <CheckCircle2 className="size-3 text-emerald-600" />}
      {text}
    </span>
  );
}

function Options({ field, lookups, current, dynamicChoices }: {
  field: Field;
  lookups: Lookups;
  current: string;
  dynamicChoices?: string[];
}) {
  if (field.lookup) {
    const resource = field.lookup;
    const options = lookups[resource].filter((option) => optionValue(option, field));
    return <>
      {current && !options.some((option) => optionValue(option, field) === current) && <option value={current}>{current}</option>}
      {options.map((option) => <option key={option.id} value={optionValue(option, field)}>{optionLabel(option, resource)}</option>)}
    </>;
  }
  const choices = dynamicChoices?.length ? dynamicChoices : (field.choices ?? []);
  return <>
    {current && !choices.includes(current) && <option value={current}>{current}</option>}
    {choices.map((choice) => <option key={choice}>{choice}</option>)}
  </>;
}

function getCurrencySymbol(code: string): string {
  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(normalized)) return '';
  try {
    const part = new Intl.NumberFormat('en', {
      style: 'currency',
      currency: normalized,
      currencyDisplay: 'narrowSymbol',
    })
      .formatToParts(0)
      .find((item) => item.type === 'currency');
    return part?.value ?? '';
  } catch {
    return '';
  }
}

function Editor({
  resource, fields, record, lookups, getDynamicChoices, saving, close, save,
}: {
  resource: CountryCurrencyResource;
  fields: Field[];
  record?: CountryCurrencyRecord;
  lookups: Lookups;
  getDynamicChoices: (field: Field) => string[] | undefined;
  saving: boolean;
  close: () => void;
  save: (values: CountryCurrencyValues) => Promise<void>;
}) {
  const [error, setError] = useState('');
  const [symbol, setSymbol] = useState(String(record?.Symbol ?? ''));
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
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">{error}</p>}
    <fieldset disabled={saving} className="grid min-w-0 gap-3.5 sm:grid-cols-2">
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
              <Options field={field} lookups={lookups} current={value} dynamicChoices={getDynamicChoices(field)} />
            </select>
          ) : field.key === 'Currency_Code' ? (
            <Input
              name={field.key}
              type="text"
              required={!field.optional}
              defaultValue={value}
              placeholder={field.placeholder}
              maxLength={field.maxLength}
              minLength={field.maxLength}
              className="h-9 rounded-xl text-xs uppercase"
              onChange={(event) => {
                setSymbol(getCurrencySymbol(event.target.value));
              }}
            />
          ) : field.key === 'Symbol' ? (
            <Input
              name={field.key}
              type="text"
              value={symbol}
              onChange={(event) => setSymbol(event.target.value)}
              placeholder={field.placeholder}
              className="h-9 rounded-xl text-xs"
            />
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
    <div className="flex justify-end gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
      <Button type="button" variant="outline" size="sm" className="rounded-xl" disabled={saving} onClick={close}>Cancel</Button>
      <Button type="submit" size="sm" className={primaryClass} disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
    </div>
  </form>;
}

type Panel = { mode: 'create' } | { mode: 'view' | 'edit'; id: CountryCurrencyRecord['id'] };
type ActivePanel = { resource: CountryCurrencyResource; panel: Panel };

function KpiSummary() {
  const kpi = useCountryCurrencyKpiQuery();
  const useFallback = kpi.isError;
  const totalCountries = useCountryCurrencyListQuery({ resource: 'Country', mode: 'list', params: { page: 1 } }, { skip: !useFallback });
  const totalCurrencies = useCountryCurrencyListQuery({ resource: 'Currency', mode: 'list', params: { page: 1 } }, { skip: !useFallback });
  const activeCountries = useCountryCurrencyListQuery({ resource: 'Country', mode: 'filter', params: { page: 1, Status: 'Active' } }, { skip: !useFallback });
  const activeCurrencies = useCountryCurrencyListQuery({ resource: 'Currency', mode: 'filter', params: { page: 1, Status: 'Active' } }, { skip: !useFallback });
  const totalMappings = useCountryCurrencyListQuery({ resource: 'CountryCurrencyMapping', mode: 'list', params: { page: 1 } }, { skip: !useFallback });

  const cards = [
    { label: 'Total Countries', value: kpi.currentData?.total_countries ?? totalCountries.currentData?.count, icon: Globe, bg: 'from-[#f5f0ff] to-[#ede9fe]', iconColor: 'text-[#6222cc]' },
    { label: 'Total Currencies', value: kpi.currentData?.total_currencies ?? totalCurrencies.currentData?.count, icon: Coins, bg: 'from-[#ecfdf5] to-[#d1fae5]', iconColor: 'text-emerald-600' },
    { label: 'Active Countries', value: kpi.currentData?.active_countries ?? activeCountries.currentData?.count, icon: Check, bg: 'from-[#fefce8] to-[#fef9c3]', iconColor: 'text-amber-600' },
    { label: 'Active Currencies', value: kpi.currentData?.active_currencies ?? activeCurrencies.currentData?.count, icon: Coins, bg: 'from-[#eff6ff] to-[#dbeafe]', iconColor: 'text-blue-600' },
    { label: 'Tenant Mappings', value: kpi.currentData?.tenant_mappings ?? totalMappings.currentData?.count, icon: Users, bg: 'from-[#faf5ff] to-[#f3e8ff]', iconColor: 'text-[#6222cc]' },
  ];

  return (
    <section aria-label="Country and Currency summary" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {cards.map(({ label, value, icon: Icon, bg, iconColor }) => (
        <div key={label} className={cn(
          'flex items-center gap-3 rounded-2xl border border-white/90 bg-gradient-to-br p-3.5 shadow-[0_4px_16px_-6px_rgba(15,23,42,0.08)] dark:border-slate-800',
          bg,
        )}>
          <div className={cn('flex size-10 shrink-0 items-center justify-center rounded-full bg-white/90 shadow-xs dark:bg-slate-900', iconColor)}>
            <Icon className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-bold leading-tight text-slate-900 dark:text-white">{value ?? '—'}</p>
            <p className="truncate text-[11px] font-medium text-slate-600 dark:text-slate-300">{label}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

function DefaultSettingsBar() {
  const countries = useCountryCurrencyOptionsQuery('Country');
  const currencies = useCountryCurrencyOptionsQuery('Currency');
  const ccLookups = useCountryCurrencyLookupsQuery();
  const settingsList = useCountryCurrencyOptionsQuery('CountryCurrencySettings');
  const [save, saving] = useSaveCountryCurrencyMutation();
  const existing = settingsList.currentData?.[0];
  const sourceOptions = ccLookups.currentData?.exchangeRateSources ?? [];

  const [defaultCountry, setDefaultCountry] = useState<string | null>(null);
  const [defaultCurrency, setDefaultCurrency] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [autoUpdate, setAutoUpdate] = useState<boolean | null>(null);

  const countryValue = defaultCountry ?? lookupId(existing?.Default_Country_Id);
  const currencyValue = defaultCurrency ?? lookupId(existing?.Default_Currency_Id);
  const sourceValue = source ?? String(existing?.Exchange_Rate_Source ?? 'Open Exchange Rates');
  const autoValue = autoUpdate ?? Boolean(existing?.Auto_Update_Rates ?? true);

  async function saveDefaults(status: 'Draft' | 'Published') {
    try {
      await save({
        resource: 'CountryCurrencySettings',
        id: existing?.id,
        values: {
          Default_Country_Id: countryValue ? Number(countryValue) || countryValue : null,
          Default_Currency_Id: currencyValue ? Number(currencyValue) || currencyValue : null,
          Exchange_Rate_Source: sourceValue,
          Auto_Update_Rates: autoValue,
          Status: status,
        },
      }).unwrap();
      toast.success(status === 'Draft' ? 'Default settings saved as draft.' : 'Default settings saved & published.');
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <div className="space-y-3">
      <section aria-label="Default Settings" className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex min-w-[200px] items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f3eafa] text-[#6222cc]">
            <Target className="size-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">Default Settings</h3>
            <p className="text-[11px] text-slate-500">Set default country and currency for new tenants.</p>
          </div>
        </div>
        <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.2fr_auto] lg:items-end">
          <label className="grid gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            <span className="after:ml-0.5 after:text-rose-500 after:content-['*']">Default Country</span>
            <select value={countryValue} onChange={(e) => setDefaultCountry(e.target.value)} className={selectClass}>
              <option value="">Select country</option>
              {(countries.currentData ?? []).map((item) => (
                <option key={item.id} value={String(item.id)}>{optionLabel(item, 'Country')}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            <span className="after:ml-0.5 after:text-rose-500 after:content-['*']">Default Currency</span>
            <select value={currencyValue} onChange={(e) => setDefaultCurrency(e.target.value)} className={selectClass}>
              <option value="">Select currency</option>
              {(currencies.currentData ?? []).map((item) => (
                <option key={item.id} value={String(item.id)}>{optionLabel(item, 'Currency')}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            <span>Exchange Rate Source</span>
            <select value={sourceValue} onChange={(e) => setSource(e.target.value)} className={selectClass}>
              {sourceOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <div className="flex flex-col items-start gap-1 pb-1">
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">Auto Update</span>
            <button
              type="button"
              role="switch"
              aria-checked={autoValue}
              aria-label="Auto Update"
              onClick={() => setAutoUpdate(!autoValue)}
              className={cn(
                'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors',
                autoValue ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700',
              )}
            >
              <span className={cn(
                'inline-block size-4 transform rounded-full bg-white shadow transition-transform',
                autoValue ? 'translate-x-6' : 'translate-x-1',
              )} />
            </button>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="outline" size="sm" className="rounded-xl bg-white" onClick={() => {
          setDefaultCountry(null);
          setDefaultCurrency(null);
          setSource(null);
          setAutoUpdate(null);
        }}>
          <ArrowLeft className="size-3.5" /> Cancel
        </Button>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" className="rounded-xl bg-white text-[#6222cc] border-[#6222cc]/40 hover:bg-purple-50"
            disabled={saving.isLoading} onClick={() => saveDefaults('Draft')}>
            <FileText className="size-3.5" /> Save as Draft
          </Button>
          <Button type="button" size="sm" className={primaryClass}
            disabled={saving.isLoading} onClick={() => saveDefaults('Published')}>
            <Check className="size-3.5" /> Save &amp; Publish
          </Button>
        </div>
      </div>
    </div>
  );
}

function ResourcePanel({ config, activePanel, setActivePanel }: {
  config: typeof resources[number];
  activePanel?: ActivePanel;
  setActivePanel?: (next: ActivePanel | undefined) => void;
}) {
  const { resource, label, singular, icon: Icon, searchPlaceholder, fields } = config;
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [localPanel, setLocalPanel] = useState<Panel>();
  const isControlled = setActivePanel !== undefined;
  const panel = isControlled
    ? (activePanel?.resource === resource ? activePanel.panel : undefined)
    : localPanel;
  const setPanel = (next: Panel | undefined) => {
    if (isControlled) setActivePanel(next ? { resource, panel: next } : undefined);
    else setLocalPanel(next);
  };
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
  const usesCcLookups = resource === 'CountryCurrencySettings' || fields.some((field) => field.key === 'Region' || field.key === 'Exchange_Rate_Source');
  const statusLookup = useGetStatusLookupQuery(undefined, { skip: resource === 'CountryCurrencySettings' });
  const ccLookups = useCountryCurrencyLookupsQuery(undefined, { skip: !usesCcLookups });
  const lookups: Lookups = { Country: countries.currentData ?? [], Currency: currencies.currentData ?? [] };
  const getDynamicChoices = (field: Field): string[] | undefined => {
    if (field.key === 'Status') {
      return resource === 'CountryCurrencySettings'
        ? ccLookups.currentData?.settingsStatuses
        : statusLookup.currentData?.map((item) => item.value);
    }
    if (field.key === 'Region') return ccLookups.currentData?.regions;
    if (field.key === 'Exchange_Rate_Source') return ccLookups.currentData?.exchangeRateSources;
    return undefined;
  };
  const detail = useCountryCurrencyDetailQuery(panel && panel.mode !== 'create' ? { resource, id: panel.id } : skipToken);
  const [save, saving] = useSaveCountryCurrencyMutation();
  const [remove, removing] = useDeleteCountryCurrencyMutation();
  const data = list.currentData;
  const rows = data?.results ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const hasNext = data?.next === undefined ? page * pageSize < totalCount : !!data.next;
  const start = totalCount ? (page - 1) * pageSize + 1 : 0;
  const end = totalCount ? Math.min(page * pageSize, totalCount) : 0;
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
        <Card aria-label={label} role="region" className="gap-0 overflow-hidden rounded-2xl border-slate-200/90 bg-white py-0 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="flex items-center gap-2">
              <Icon className="size-4 text-[#6222cc]" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">{label}</h2>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" className="h-8 rounded-lg text-xs" disabled={exporting} onClick={download}>
                <Download className="size-3.5" /> {exporting ? 'Exporting…' : 'Export'}
              </Button>
              <Button type="button" size="sm" className={cn(primaryClass, 'h-8 rounded-lg px-3 text-xs')} onClick={() => setPanel({ mode: 'create' })}>
                <Plus className="size-3.5" /> Add {singular}
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-4 py-2.5 dark:border-slate-800">
            <div className="relative min-w-[160px] flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute top-2.5 left-3 size-3.5 text-[#6222cc]" />
              <Input
                type="search"
                aria-label="Search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  if (event.target.value.trim() && Object.keys(filtersByField).length) setFilters({});
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                className="h-9 rounded-lg border-slate-200 pl-8 text-xs"
              />
            </div>
            {fields.filter((field) => config.filters.includes(field.key)).map((field) => (
              <select
                key={field.key}
                aria-label={field.label}
                className="h-9 min-w-[115px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none focus:border-[#6222cc] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                value={filters[field.key] ?? ''}
                onChange={(event) => {
                  setFilters((current) => ({ ...current, [field.key]: event.target.value }));
                  if (event.target.value) setSearch('');
                  setPage(1);
                }}
              >
                <option value="">{field.label}: All</option>
                <Options field={field} lookups={lookups} current={filters[field.key] ?? ''} dynamicChoices={getDynamicChoices(field)} />
              </select>
            ))}
          </div>

          {(countries.isError || currencies.isError) && (
            <p role="alert" className="px-4 pb-2 text-xs text-rose-700 dark:text-rose-300">Some country or currency choices could not be loaded.</p>
          )}

          <div className="overflow-x-auto border-y border-slate-100 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-[11px] font-semibold text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                <tr>
                  {fields.map((field) => (
                    <th key={field.key} scope="col" className="whitespace-nowrap px-3.5 py-2.5 font-semibold">{field.label}</th>
                  ))}
                  <th scope="col" className="whitespace-nowrap px-3.5 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {list.isError || list.isFetching || !rows.length ? (
                  <tr>
                    <td colSpan={fields.length + 1} className="px-4 py-8 text-center text-muted-foreground">
                      {list.isError ? (
                        <div className="space-y-2">
                          <p role="alert">Could not load {label.toLowerCase()}. {errorMessage(list.error)}</p>
                          <Button type="button" variant="outline" size="sm" onClick={() => list.refetch()}>Retry</Button>
                        </div>
                      ) : <span role="status">{list.isFetching ? 'Loading records…' : 'No matching records.'}</span>}
                    </td>
                  </tr>
                ) : rows.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-purple-50/30 dark:hover:bg-purple-950/20">
                    {fields.map((field, index) => index === 0 ? (
                      <th key={field.key} scope="row" className="whitespace-nowrap px-3.5 py-2.5 font-medium">
                        <button
                          type="button"
                          className="text-left text-slate-900 hover:text-[#6222cc] hover:underline dark:text-slate-100 dark:hover:text-purple-300"
                          onClick={() => setPanel({ mode: 'view', id: row.id })}
                        >
                          {displayValue(row, field, lookups)}
                        </button>
                      </th>
                    ) : field.key === 'Status' ? (
                      <td key={field.key} className="whitespace-nowrap px-3.5 py-2.5">
                        <StatusPill value={row[field.key]} />
                      </td>
                    ) : (
                      <td key={field.key} className="whitespace-nowrap px-3.5 py-2.5 text-slate-600 dark:text-slate-300">
                        {displayValue(row, field, lookups)}
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Edit ${rowTitle(row, fields, lookups)}`}
                          onClick={() => setPanel({ mode: 'edit', id: row.id })}
                          className="rounded-lg p-1.5 text-[#6222cc] transition hover:bg-purple-50 dark:text-purple-300 dark:hover:bg-purple-950/60"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${rowTitle(row, fields, lookups)}`}
                          disabled={removing.isLoading}
                          onClick={() => setDeleteTarget(row)}
                          className="rounded-lg p-1.5 text-[#6222cc] transition hover:bg-rose-50 hover:text-rose-600 dark:text-purple-300 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[11px] text-slate-500">
            <span>{totalCount ? `Showing ${start}–${end} of ${totalCount} ${label.toLowerCase()}` : `0 ${label.toLowerCase()}`}</span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label="Previous"
                className="h-7 w-7 rounded-lg p-0"
                disabled={page <= 1 || list.isFetching}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft className="size-3.5" />
              </Button>
              <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg bg-[#6222cc] px-2 text-[11px] font-semibold text-white">
                {page}
              </span>
              {totalPages > 1 && <span className="px-1 text-slate-400">/ {totalPages}</span>}
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label="Next"
                className="h-7 w-7 rounded-lg p-0"
                disabled={!hasNext || list.isFetching || list.isError}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight className="size-3.5" />
              </Button>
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
              <StatusPill value={panelStatus} />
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
                record={panel.mode === 'edit' ? detail.currentData : undefined} lookups={lookups}
                getDynamicChoices={getDynamicChoices} saving={saving.isLoading} close={close}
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
  const [activePanel, setActivePanel] = useState<ActivePanel>();
  const config = resources.find((item) => item.resource === resource) ?? resources[0];
  const currencyConfig = resources[1];

  const switchTab = (next: CountryCurrencyResource) => {
    setResource(next);
    setActivePanel(undefined);
  };

  return (
    <div className="min-h-screen space-y-4 bg-[#f8f9fc] p-4 pb-10 md:p-6 dark:bg-slate-950">
      <SettingsMasterHeader
        breadcrumbs={['Country & Currency']}
        icon={Globe}
        title="Country & Currency"
        subtitle="Manage supported countries, currencies and their defaults for tenants, billing and localization."
      />

      <nav aria-label="Country & Currency sections" className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xs sm:grid-cols-3 lg:grid-cols-5 dark:border-slate-800 dark:bg-slate-900">
        {resources.map((item) => {
          const TabIcon = item.icon;
          const active = resource === item.resource;
          return (
            <button
              key={item.resource}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => switchTab(item.resource)}
              className={cn(
                'flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs transition',
                active
                  ? 'bg-[#6222cc] font-semibold text-white shadow-xs'
                  : 'font-medium text-slate-600 hover:bg-purple-50/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
              )}
            >
              <TabIcon className={cn('size-4 shrink-0', active ? 'text-white' : 'text-[#6222cc]')} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <KpiSummary />

      {resource === 'Country' ? (
        <div className="space-y-4">
          {activePanel ? (
            <ResourcePanel
              key={`split-${activePanel.resource}`}
              config={resources.find((item) => item.resource === activePanel.resource) ?? config}
              activePanel={activePanel}
              setActivePanel={setActivePanel}
            />
          ) : (
            <div className="grid items-start gap-4 xl:grid-cols-2">
              <ResourcePanel key="overview-Country" config={config} activePanel={activePanel} setActivePanel={setActivePanel} />
              <ResourcePanel key="overview-Currency" config={currencyConfig} activePanel={activePanel} setActivePanel={setActivePanel} />
            </div>
          )}
          <DefaultSettingsBar />
        </div>
      ) : resource === 'CountryCurrencySettings' ? (
        <DefaultSettingsBar />
      ) : (
        <ResourcePanel key={resource} config={config} activePanel={activePanel} setActivePanel={setActivePanel} />
      )}
    </div>
  );
}
