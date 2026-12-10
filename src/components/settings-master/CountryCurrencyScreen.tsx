'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Globe,
  Link2,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StatusPill, ToggleSwitch } from '@/components/integrations/IntegrationShared';
import {
  MasterKpiCard,
  SettingsMasterFooter,
  SettingsMasterHeader,
} from './SettingsMasterShared';

type CcMainTab = 'countries' | 'currencies' | 'exchange-rates' | 'mapping' | 'settings';

interface CountryRecord {
  id: string;
  name: string;
  isoCode: string;
  region: string;
  defaultCurrency: string;
  active: boolean;
}

interface CurrencyRecord {
  id: string;
  name: string;
  code: string;
  symbol: string;
  decimal: number;
  active: boolean;
  rateToInr: string;
}

const INITIAL_COUNTRIES: CountryRecord[] = [
  { id: 'c-in', name: 'India', isoCode: 'IN', region: 'Asia', defaultCurrency: 'INR (₹)', active: true },
  { id: 'c-us', name: 'United States', isoCode: 'US', region: 'North America', defaultCurrency: 'USD ($)', active: true },
  { id: 'c-gb', name: 'United Kingdom', isoCode: 'GB', region: 'Europe', defaultCurrency: 'GBP (£)', active: true },
  { id: 'c-sg', name: 'Singapore', isoCode: 'SG', region: 'Asia', defaultCurrency: 'SGD (S$)', active: true },
  { id: 'c-au', name: 'Australia', isoCode: 'AU', region: 'Oceania', defaultCurrency: 'AUD (A$)', active: true },
];

const INITIAL_CURRENCIES: CurrencyRecord[] = [
  { id: 'cur-inr', name: 'Indian Rupee', code: 'INR', symbol: '₹', decimal: 2, active: true, rateToInr: '1.00' },
  { id: 'cur-usd', name: 'US Dollar', code: 'USD', symbol: '$', decimal: 2, active: true, rateToInr: '84.50' },
  { id: 'cur-gbp', name: 'British Pound', code: 'GBP', symbol: '£', decimal: 2, active: true, rateToInr: '107.20' },
  { id: 'cur-eur', name: 'Euro', code: 'EUR', symbol: '€', decimal: 2, active: true, rateToInr: '91.40' },
  { id: 'cur-sgd', name: 'Singapore Dollar', code: 'SGD', symbol: 'S$', decimal: 2, active: true, rateToInr: '63.10' },
];

const TABS: Array<{ id: CcMainTab; label: string }> = [
  { id: 'countries', label: 'Countries' },
  { id: 'currencies', label: 'Currencies' },
  { id: 'exchange-rates', label: 'Exchange Rates' },
  { id: 'mapping', label: 'Country-Currency Mapping' },
  { id: 'settings', label: 'Settings' },
];

const REGIONS = ['Asia', 'North America', 'Europe', 'Oceania', 'Middle East', 'Africa'];

export function CountryCurrencyScreen() {
  const [activeTab, setActiveTab] = useState<CcMainTab>('countries');
  const [countries, setCountries] = useState<CountryRecord[]>(INITIAL_COUNTRIES);
  const [currencies, setCurrencies] = useState<CurrencyRecord[]>(INITIAL_CURRENCIES);

  // Countries Filters & Right Panel Form State
  const [countrySearch, setCountrySearch] = useState('');
  const [countryStatus, setCountryStatus] = useState('All');
  const [countryRegion, setCountryRegion] = useState('All');
  const [editingCountryId, setEditingCountryId] = useState<string | null>(null);
  const [countryForm, setCountryForm] = useState({
    name: '',
    isoCode: '',
    region: 'Asia',
    defaultCurrency: 'INR (₹)',
    active: true,
  });

  // Currencies Filters & Right Panel Form State
  const [currencySearch, setCurrencySearch] = useState('');
  const [currencyStatus, setCurrencyStatus] = useState('All');
  const [editingCurrencyId, setEditingCurrencyId] = useState<string | null>(null);
  const [currencyForm, setCurrencyForm] = useState({
    name: '',
    code: '',
    symbol: '',
    decimal: 2,
    rateToInr: '1.00',
    active: true,
  });

  // Default Settings State
  const [defaultCountry, setDefaultCountry] = useState('India (IN)');
  const [defaultCurrency, setDefaultCurrency] = useState('INR (₹)');
  const [exchangeSource, setExchangeSource] = useState('Open Exchange Rates');
  const [autoUpdate, setAutoUpdate] = useState(true);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    return countries.filter((c) => {
      const matchSearch =
        !q || c.name.toLowerCase().includes(q) || c.isoCode.toLowerCase().includes(q);
      const matchStatus =
        countryStatus === 'All' ||
        (countryStatus === 'Active' ? c.active : !c.active);
      const matchRegion = countryRegion === 'All' || c.region === countryRegion;
      return matchSearch && matchStatus && matchRegion;
    });
  }, [countries, countrySearch, countryStatus, countryRegion]);

  const filteredCurrencies = useMemo(() => {
    const q = currencySearch.trim().toLowerCase();
    return currencies.filter((c) => {
      const matchSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.symbol.toLowerCase().includes(q);
      const matchStatus =
        currencyStatus === 'All' ||
        (currencyStatus === 'Active' ? c.active : !c.active);
      return matchSearch && matchStatus;
    });
  }, [currencies, currencySearch, currencyStatus]);

  const resetCountryForm = () => {
    setEditingCountryId(null);
    setCountryForm({
      name: '',
      isoCode: '',
      region: 'Asia',
      defaultCurrency: 'INR (₹)',
      active: true,
    });
  };

  const startEditCountry = (c: CountryRecord) => {
    setEditingCountryId(c.id);
    setCountryForm({
      name: c.name,
      isoCode: c.isoCode,
      region: c.region,
      defaultCurrency: c.defaultCurrency,
      active: c.active,
    });
  };

  const handleSaveCountry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!countryForm.name.trim() || !countryForm.isoCode.trim()) {
      toast.error('Country Name and ISO Code are required.');
      return;
    }
    const iso = countryForm.isoCode.trim().toUpperCase().slice(0, 2);
    if (editingCountryId) {
      setCountries((prev) =>
        prev.map((c) =>
          c.id === editingCountryId
            ? { ...c, ...countryForm, name: countryForm.name.trim(), isoCode: iso }
            : c
        )
      );
      toast.success(`Country "${countryForm.name.trim()}" updated.`);
    } else {
      setCountries((prev) => [
        {
          id: `c-${Date.now()}`,
          name: countryForm.name.trim(),
          isoCode: iso,
          region: countryForm.region,
          defaultCurrency: countryForm.defaultCurrency,
          active: countryForm.active,
        },
        ...prev,
      ]);
      toast.success(`Country "${countryForm.name.trim()}" added.`);
    }
    resetCountryForm();
  };

  const resetCurrencyForm = () => {
    setEditingCurrencyId(null);
    setCurrencyForm({
      name: '',
      code: '',
      symbol: '',
      decimal: 2,
      rateToInr: '1.00',
      active: true,
    });
  };

  const startEditCurrency = (cur: CurrencyRecord) => {
    setEditingCurrencyId(cur.id);
    setCurrencyForm({
      name: cur.name,
      code: cur.code,
      symbol: cur.symbol,
      decimal: cur.decimal,
      rateToInr: cur.rateToInr,
      active: cur.active,
    });
  };

  const handleSaveCurrency = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currencyForm.name.trim() || !currencyForm.code.trim() || !currencyForm.symbol.trim()) {
      toast.error('Currency Name, Code, and Symbol are required.');
      return;
    }
    const code = currencyForm.code.trim().toUpperCase().slice(0, 3);
    if (editingCurrencyId) {
      setCurrencies((prev) =>
        prev.map((cur) =>
          cur.id === editingCurrencyId
            ? {
                ...cur,
                ...currencyForm,
                name: currencyForm.name.trim(),
                code,
                symbol: currencyForm.symbol.trim(),
              }
            : cur
        )
      );
      toast.success(`Currency "${currencyForm.name.trim()}" updated.`);
    } else {
      setCurrencies((prev) => [
        {
          id: `cur-${Date.now()}`,
          name: currencyForm.name.trim(),
          code,
          symbol: currencyForm.symbol.trim(),
          decimal: Number(currencyForm.decimal) || 2,
          rateToInr: currencyForm.rateToInr || '1.00',
          active: currencyForm.active,
        },
        ...prev,
      ]);
      toast.success(`Currency "${currencyForm.name.trim()}" added.`);
    }
    resetCurrencyForm();
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Header Row with Top-Right Primary Action (Purchase & Activation standard) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="flex-1">
          <SettingsMasterHeader
            breadcrumbs={['Country & Currency']}
            icon={Globe}
            title="Country & Currency"
            subtitle="Manage supported countries, currencies and their defaults for tenants, billing and localization."
          />
        </div>
        {activeTab === 'countries' && (
          <Button
            type="button"
            onClick={resetCountryForm}
            className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold self-start sm:self-end"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            Add Country
          </Button>
        )}
        {activeTab === 'currencies' && (
          <Button
            type="button"
            onClick={resetCurrencyForm}
            className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold self-start sm:self-end"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            Add Currency
          </Button>
        )}
      </div>

      {/* 5 Pastel KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <MasterKpiCard icon={Globe} value={238} label="Total Countries" tone="purple" />
        <MasterKpiCard icon={Coins} value={180} label="Total Currencies" tone="green" />
        <MasterKpiCard icon={CheckCircle2} value={32} label="Active Countries" tone="amber" />
        <MasterKpiCard icon={Coins} value={12} label="Active Currencies" tone="sky" />
        <MasterKpiCard icon={Users} value={36} label="Tenant Mappings" tone="indigo" />
      </div>

      {/* Underline Navigation Tabs (Purchase & Activation standard) */}
      <div className="flex items-center gap-6 border-b border-slate-200 overflow-x-auto">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'pb-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer',
                active
                  ? 'border-[#6222cc] text-[#6222cc]'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: COUNTRIES (Left = List, Right = Create / Edit Form) */}
      {activeTab === 'countries' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Side: Countries List */}
          <Card className="xl:col-span-8 border-slate-200/90 shadow-xs">
            <CardHeader className="pb-3 space-y-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Globe className="h-4 w-4 text-[#6222cc]" />
                  Countries ({filteredCountries.length})
                </CardTitle>
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={countrySearch}
                    onChange={(e) => setCountrySearch(e.target.value)}
                    placeholder="Search by country name, code..."
                    className="pl-8 h-8 text-xs"
                  />
                </div>
                <select
                  value={countryStatus}
                  onChange={(e) => setCountryStatus(e.target.value)}
                  className="h-8 rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  <option value="All">Status: All</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
                <select
                  value={countryRegion}
                  onChange={(e) => setCountryRegion(e.target.value)}
                  className="h-8 rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  <option value="All">Region: All</option>
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </CardHeader>

            <CardContent className="space-y-3">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-2 px-2 w-7">
                        <Checkbox />
                      </th>
                      <th className="py-2 px-2">Country Name</th>
                      <th className="py-2 px-2">Code (ISO)</th>
                      <th className="py-2 px-2">Region</th>
                      <th className="py-2 px-2">Default Currency</th>
                      <th className="py-2 px-2">Status</th>
                      <th className="py-2 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCountries.map((c) => {
                      const isEditing = editingCountryId === c.id;
                      return (
                        <tr
                          key={c.id}
                          onClick={() => startEditCountry(c)}
                          className={cn(
                            'cursor-pointer transition-colors',
                            isEditing ? 'bg-purple-50/70' : 'hover:bg-slate-50/70'
                          )}
                        >
                          <td className="py-2.5 px-2" onClick={(e) => e.stopPropagation()}>
                            <Checkbox />
                          </td>
                          <td className="py-2.5 px-2 font-semibold text-slate-900 whitespace-nowrap">
                            <span className="inline-flex items-center gap-2">
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-bold text-slate-700">
                                {c.isoCode}
                              </span>
                              {c.name}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-slate-700">{c.isoCode}</td>
                          <td className="py-2.5 px-2 text-slate-600">{c.region}</td>
                          <td className="py-2.5 px-2 text-slate-700">{c.defaultCurrency}</td>
                          <td className="py-2.5 px-2">
                            <StatusPill
                              active={c.active}
                              activeLabel="Active"
                              inactiveLabel="Inactive"
                            />
                          </td>
                          <td
                            className="py-2.5 px-2 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => startEditCountry(c)}
                                className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                                aria-label={`Edit ${c.name}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCountries((prev) =>
                                    prev.filter((item) => item.id !== c.id)
                                  );
                                  if (editingCountryId === c.id) resetCountryForm();
                                  toast.success(`${c.name} removed.`);
                                }}
                                className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                                aria-label={`Delete ${c.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="text-[11px] text-slate-500 pt-1">
                Showing 1-{filteredCountries.length} of 238 countries
              </div>
            </CardContent>
          </Card>

          {/* Right Side: Add / Edit Country Panel */}
          <Card className="xl:col-span-4 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
              <div className="flex items-start gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-purple-50 text-[#6222cc] flex items-center justify-center shrink-0">
                  <Globe className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-sm font-bold text-slate-900">
                    {editingCountryId ? 'Edit Country' : 'Add Country'}
                  </CardTitle>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {editingCountryId
                      ? 'Update country details and default currency'
                      : 'Add a new supported country for tenants & billing'}
                  </p>
                </div>
              </div>
              {editingCountryId && (
                <button
                  type="button"
                  onClick={resetCountryForm}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Clear edit mode"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSaveCountry} className="space-y-3.5 text-xs">
                <div className="space-y-1">
                  <Label className="font-semibold text-slate-700">
                    Country Name <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    value={countryForm.name}
                    onChange={(e) =>
                      setCountryForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g. United Arab Emirates"
                    className="h-9 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="font-semibold text-slate-700">
                      Code (ISO) <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      value={countryForm.isoCode}
                      onChange={(e) =>
                        setCountryForm((prev) => ({ ...prev, isoCode: e.target.value }))
                      }
                      placeholder="AE"
                      maxLength={2}
                      className="h-9 text-xs uppercase"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="font-semibold text-slate-700">Region</Label>
                    <select
                      value={countryForm.region}
                      onChange={(e) =>
                        setCountryForm((prev) => ({ ...prev, region: e.target.value }))
                      }
                      className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                    >
                      {REGIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="font-semibold text-slate-700">
                    Default Currency
                  </Label>
                  <select
                    value={countryForm.defaultCurrency}
                    onChange={(e) =>
                      setCountryForm((prev) => ({
                        ...prev,
                        defaultCurrency: e.target.value,
                      }))
                    }
                    className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                  >
                    {currencies.map((cur) => (
                      <option key={cur.id} value={`${cur.code} (${cur.symbol})`}>
                        {cur.code} ({cur.symbol}) - {cur.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5">
                  <span className="font-semibold text-slate-700">Status</span>
                  <div className="flex items-center gap-2">
                    <ToggleSwitch
                      checked={countryForm.active}
                      onChange={(val) =>
                        setCountryForm((prev) => ({ ...prev, active: val }))
                      }
                      ariaLabel="Country Active Status"
                    />
                    <span className="font-medium text-slate-700">
                      {countryForm.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetCountryForm}
                    className="h-8 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
                  >
                    {editingCountryId ? 'Update Country' : 'Save Country'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: CURRENCIES (Left = List, Right = Create / Edit Form) */}
      {activeTab === 'currencies' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Side: Currencies List */}
          <Card className="xl:col-span-8 border-slate-200/90 shadow-xs">
            <CardHeader className="pb-3 space-y-3">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Coins className="h-4 w-4 text-[#6222cc]" />
                Currencies ({filteredCurrencies.length})
              </CardTitle>
              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={currencySearch}
                    onChange={(e) => setCurrencySearch(e.target.value)}
                    placeholder="Search by currency name, code or symbol..."
                    className="pl-8 h-8 text-xs"
                  />
                </div>
                <select
                  value={currencyStatus}
                  onChange={(e) => setCurrencyStatus(e.target.value)}
                  className="h-8 rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  <option value="All">Status: All</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </CardHeader>

            <CardContent className="space-y-3">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-2 px-2 w-7">
                        <Checkbox />
                      </th>
                      <th className="py-2 px-2">Currency Name</th>
                      <th className="py-2 px-2">Code</th>
                      <th className="py-2 px-2">Symbol</th>
                      <th className="py-2 px-2">Decimal</th>
                      <th className="py-2 px-2">Status</th>
                      <th className="py-2 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCurrencies.map((cur) => {
                      const isEditing = editingCurrencyId === cur.id;
                      return (
                        <tr
                          key={cur.id}
                          onClick={() => startEditCurrency(cur)}
                          className={cn(
                            'cursor-pointer transition-colors',
                            isEditing ? 'bg-purple-50/70' : 'hover:bg-slate-50/70'
                          )}
                        >
                          <td className="py-2.5 px-2" onClick={(e) => e.stopPropagation()}>
                            <Checkbox />
                          </td>
                          <td className="py-2.5 px-2 font-semibold text-slate-900">
                            {cur.name}
                          </td>
                          <td className="py-2.5 px-2 text-slate-700">{cur.code}</td>
                          <td className="py-2.5 px-2 font-semibold text-slate-800">
                            {cur.symbol}
                          </td>
                          <td className="py-2.5 px-2 text-slate-600">{cur.decimal}</td>
                          <td className="py-2.5 px-2">
                            <StatusPill
                              active={cur.active}
                              activeLabel="Active"
                              inactiveLabel="Inactive"
                            />
                          </td>
                          <td
                            className="py-2.5 px-2 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => startEditCurrency(cur)}
                                className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                                aria-label={`Edit ${cur.name}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCurrencies((prev) =>
                                    prev.filter((item) => item.id !== cur.id)
                                  );
                                  if (editingCurrencyId === cur.id) resetCurrencyForm();
                                  toast.success(`${cur.name} removed.`);
                                }}
                                className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                                aria-label={`Delete ${cur.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="text-[11px] text-slate-500 pt-1">
                Showing 1-{filteredCurrencies.length} of 180 currencies
              </div>
            </CardContent>
          </Card>

          {/* Right Side: Add / Edit Currency Panel */}
          <Card className="xl:col-span-4 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
              <div className="flex items-start gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-purple-50 text-[#6222cc] flex items-center justify-center shrink-0">
                  <Coins className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-sm font-bold text-slate-900">
                    {editingCurrencyId ? 'Edit Currency' : 'Add Currency'}
                  </CardTitle>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {editingCurrencyId
                      ? 'Update currency formatting and status'
                      : 'Register a new billing currency for subscriptions'}
                  </p>
                </div>
              </div>
              {editingCurrencyId && (
                <button
                  type="button"
                  onClick={resetCurrencyForm}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Clear currency edit mode"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSaveCurrency} className="space-y-3.5 text-xs">
                <div className="space-y-1">
                  <Label className="font-semibold text-slate-700">
                    Currency Name <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    value={currencyForm.name}
                    onChange={(e) =>
                      setCurrencyForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g. UAE Dirham"
                    className="h-9 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="font-semibold text-slate-700">
                      Code <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      value={currencyForm.code}
                      onChange={(e) =>
                        setCurrencyForm((prev) => ({ ...prev, code: e.target.value }))
                      }
                      placeholder="AED"
                      maxLength={3}
                      className="h-9 text-xs uppercase"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="font-semibold text-slate-700">
                      Symbol <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      value={currencyForm.symbol}
                      onChange={(e) =>
                        setCurrencyForm((prev) => ({ ...prev, symbol: e.target.value }))
                      }
                      placeholder="₹ / $"
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="font-semibold text-slate-700">Decimal Places</Label>
                    <Input
                      type="number"
                      min={0}
                      max={4}
                      value={currencyForm.decimal}
                      onChange={(e) =>
                        setCurrencyForm((prev) => ({
                          ...prev,
                          decimal: Number(e.target.value) || 0,
                        }))
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="font-semibold text-slate-700">Rate to INR</Label>
                    <Input
                      value={currencyForm.rateToInr}
                      onChange={(e) =>
                        setCurrencyForm((prev) => ({ ...prev, rateToInr: e.target.value }))
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5">
                  <span className="font-semibold text-slate-700">Status</span>
                  <div className="flex items-center gap-2">
                    <ToggleSwitch
                      checked={currencyForm.active}
                      onChange={(val) =>
                        setCurrencyForm((prev) => ({ ...prev, active: val }))
                      }
                      ariaLabel="Currency Active Status"
                    />
                    <span className="font-medium text-slate-700">
                      {currencyForm.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetCurrencyForm}
                    className="h-8 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
                  >
                    {editingCurrencyId ? 'Update Currency' : 'Save Currency'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'exchange-rates' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#6222cc]" />
              Live Exchange Rates (Base: INR)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2 px-3">Currency</th>
                  <th className="py-2 px-3">Code</th>
                  <th className="py-2 px-3">Rate to INR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currencies.map((cur) => (
                  <tr key={cur.id}>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{cur.name}</td>
                    <td className="py-2.5 px-3">{cur.code}</td>
                    <td className="py-2.5 px-3 font-mono">&#8377;{cur.rateToInr}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'mapping' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Link2 className="h-4 w-4 text-[#6222cc]" />
              Country to Default Currency Mapping
            </CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2 px-3">Country</th>
                  <th className="py-2 px-3">ISO</th>
                  <th className="py-2 px-3">Default Currency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {countries.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{c.name}</td>
                    <td className="py-2.5 px-3">{c.isoCode}</td>
                    <td className="py-2.5 px-3">{c.defaultCurrency}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'settings' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Settings className="h-4 w-4 text-[#6222cc]" />
              Default Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center text-xs">
            <div className="md:col-span-3 space-y-1">
              <Label className="text-[11px] font-semibold text-slate-700">
                Default Country <span className="text-rose-500">*</span>
              </Label>
              <select
                value={defaultCountry}
                onChange={(e) => setDefaultCountry(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
              >
                {countries.map((c) => (
                  <option key={c.id} value={`${c.name} (${c.isoCode})`}>
                    {c.name} ({c.isoCode})
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3 space-y-1">
              <Label className="text-[11px] font-semibold text-slate-700">
                Default Currency <span className="text-rose-500">*</span>
              </Label>
              <select
                value={defaultCurrency}
                onChange={(e) => setDefaultCurrency(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
              >
                {currencies.map((c) => (
                  <option key={c.id} value={`${c.code} (${c.symbol})`}>
                    {c.code} ({c.symbol})
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-4 space-y-1">
              <Label className="text-[11px] font-semibold text-slate-700">
                Exchange Rate Source
              </Label>
              <select
                value={exchangeSource}
                onChange={(e) => setExchangeSource(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
              >
                <option value="Open Exchange Rates">Open Exchange Rates</option>
                <option value="European Central Bank">European Central Bank</option>
                <option value="Manual Override">Manual Override</option>
              </select>
            </div>
            <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-2 pt-4 md:pt-0">
              <span className="text-[11px] font-semibold text-slate-700">Auto Update</span>
              <ToggleSwitch
                checked={autoUpdate}
                onChange={setAutoUpdate}
                ariaLabel="Auto Update Exchange Rates"
              />
            </div>
          </CardContent>
        </Card>
      )}

      <SettingsMasterFooter
        primaryLabel="Save & Publish"
        onPrimary={() => toast.success('Country & Currency defaults published.')}
      />
    </div>
  );
}
