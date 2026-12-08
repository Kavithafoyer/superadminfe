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
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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

const TABS: Array<{ id: CcMainTab; label: string; icon: React.ElementType }> = [
  { id: 'countries', label: 'Countries', icon: Globe },
  { id: 'currencies', label: 'Currencies', icon: Coins },
  { id: 'exchange-rates', label: 'Exchange Rates', icon: TrendingUp },
  { id: 'mapping', label: 'Country-Currency Mapping', icon: Link2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function CountryCurrencyScreen() {
  const [activeTab, setActiveTab] = useState<CcMainTab>('countries');
  const [countries, setCountries] = useState<CountryRecord[]>(INITIAL_COUNTRIES);
  const [currencies, setCurrencies] = useState<CurrencyRecord[]>(INITIAL_CURRENCIES);

  const [countrySearch, setCountrySearch] = useState('');
  const [countryStatus, setCountryStatus] = useState('All');
  const [countryRegion, setCountryRegion] = useState('All');

  const [currencySearch, setCurrencySearch] = useState('');
  const [currencyStatus, setCurrencyStatus] = useState('All');

  const [defaultCountry, setDefaultCountry] = useState('India (IN)');
  const [defaultCurrency, setDefaultCurrency] = useState('INR (₹)');
  const [exchangeSource, setExchangeSource] = useState('Open Exchange Rates');
  const [autoUpdate, setAutoUpdate] = useState(true);

  const [addCountryOpen, setAddCountryOpen] = useState(false);
  const [newCountryName, setNewCountryName] = useState('');
  const [newCountryIso, setNewCountryIso] = useState('');
  const [newCountryRegion, setNewCountryRegion] = useState('Asia');
  const [newCountryCurrency, setNewCountryCurrency] = useState('INR (₹)');

  const [addCurrencyOpen, setAddCurrencyOpen] = useState(false);
  const [newCurrencyName, setNewCurrencyName] = useState('');
  const [newCurrencyCode, setNewCurrencyCode] = useState('');
  const [newCurrencySymbol, setNewCurrencySymbol] = useState('');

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

  const handleAddCountry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCountryName.trim() || !newCountryIso.trim()) {
      toast.error('Country Name and ISO Code are required.');
      return;
    }
    setCountries((prev) => [
      {
        id: `c-${Date.now()}`,
        name: newCountryName.trim(),
        isoCode: newCountryIso.trim().toUpperCase().slice(0, 2),
        region: newCountryRegion,
        defaultCurrency: newCountryCurrency,
        active: true,
      },
      ...prev,
    ]);
    setAddCountryOpen(false);
    setNewCountryName('');
    setNewCountryIso('');
    toast.success(`${newCountryName.trim()} added.`);
  };

  const handleAddCurrency = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCurrencyName.trim() || !newCurrencyCode.trim() || !newCurrencySymbol.trim()) {
      toast.error('Currency Name, Code, and Symbol are required.');
      return;
    }
    setCurrencies((prev) => [
      {
        id: `cur-${Date.now()}`,
        name: newCurrencyName.trim(),
        code: newCurrencyCode.trim().toUpperCase().slice(0, 3),
        symbol: newCurrencySymbol.trim(),
        decimal: 2,
        active: true,
        rateToInr: '1.00',
      },
      ...prev,
    ]);
    setAddCurrencyOpen(false);
    setNewCurrencyName('');
    setNewCurrencyCode('');
    setNewCurrencySymbol('');
    toast.success(`${newCurrencyName.trim()} added.`);
  };

  return (
    <div className="space-y-5 pb-8">
      <SettingsMasterHeader
        breadcrumbs={['Country & Currency']}
        icon={Globe}
        title="Country & Currency"
        subtitle="Manage supported countries, currencies and their defaults for tenants, billing and localization."
      />

      {/* Top Pill Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer',
                active
                  ? 'bg-gradient-to-r from-[#6222cc] to-[#7c3aed] text-white border-transparent shadow-md shadow-indigo-500/20'
                  : 'bg-white text-slate-600 border-slate-200/80 shadow-2xs hover:bg-slate-50'
              )}
            >
              <Icon className={cn('h-4 w-4', active ? 'text-white' : 'text-[#6222cc]')} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 5 Pastel KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <MasterKpiCard icon={Globe} value={238} label="Total Countries" tone="purple" />
        <MasterKpiCard icon={Coins} value={180} label="Total Currencies" tone="green" />
        <MasterKpiCard icon={CheckCircle2} value={32} label="Active Countries" tone="amber" />
        <MasterKpiCard icon={Coins} value={12} label="Active Currencies" tone="sky" />
        <MasterKpiCard icon={Users} value={36} label="Tenant Mappings" tone="indigo" />
      </div>

      {activeTab === 'countries' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left: Countries Table */}
            <Card className="xl:col-span-6 border-slate-200/90 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Globe className="h-4 w-4 text-[#6222cc]" />
                  Countries
                </CardTitle>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setAddCountryOpen(true)}
                  className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Add Country
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <div className="relative flex-1 min-w-[160px]">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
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
                    <option value="Asia">Asia</option>
                    <option value="North America">North America</option>
                    <option value="Europe">Europe</option>
                    <option value="Oceania">Oceania</option>
                  </select>
                </div>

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
                      {filteredCountries.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-2">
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
                          <td className="py-2.5 px-2 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setCountries((prev) =>
                                    prev.map((item) =>
                                      item.id === c.id
                                        ? { ...item, active: !item.active }
                                        : item
                                    )
                                  )
                                }
                                className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                                aria-label={`Toggle ${c.name}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCountries((prev) =>
                                    prev.filter((item) => item.id !== c.id)
                                  );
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
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="text-[11px] text-slate-500 pt-1">
                  Showing 1-{filteredCountries.length} of 238 countries
                </div>
              </CardContent>
            </Card>

            {/* Right: Currencies Table */}
            <Card className="xl:col-span-6 border-slate-200/90 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Coins className="h-4 w-4 text-[#6222cc]" />
                  Currencies
                </CardTitle>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setAddCurrencyOpen(true)}
                  className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Add Currency
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <div className="relative flex-1 min-w-[160px]">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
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
                      {filteredCurrencies.map((cur) => (
                        <tr key={cur.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-2">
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
                          <td className="py-2.5 px-2 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setCurrencies((prev) =>
                                    prev.map((item) =>
                                      item.id === cur.id
                                        ? { ...item, active: !item.active }
                                        : item
                                    )
                                  )
                                }
                                className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                                aria-label={`Toggle ${cur.name}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCurrencies((prev) =>
                                    prev.filter((item) => item.id !== cur.id)
                                  );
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
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="text-[11px] text-slate-500 pt-1">
                  Showing 1-{filteredCurrencies.length} of 180 currencies
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Default Settings Bar */}
          <Card className="border-slate-200/90 shadow-xs">
            <CardContent className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center text-xs">
              <div className="md:col-span-3">
                <div className="font-bold text-slate-900">Default Settings</div>
                <div className="text-[11px] text-slate-500">
                  Set default country and currency for new tenants.
                </div>
              </div>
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
              <div className="md:col-span-2 space-y-1">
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
              <div className="md:col-span-3 space-y-1">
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
              <div className="md:col-span-1 flex flex-col items-end gap-1">
                <span className="text-[11px] font-semibold text-slate-700">
                  Auto Update
                </span>
                <ToggleSwitch
                  checked={autoUpdate}
                  onChange={setAutoUpdate}
                  ariaLabel="Auto Update Exchange Rates"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'currencies' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-bold text-slate-900">
              Supported Currencies ({currencies.length})
            </CardTitle>
            <Button
              type="button"
              size="sm"
              onClick={() => setAddCurrencyOpen(true)}
              className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add Currency
            </Button>
          </CardHeader>
          <CardContent>
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2 px-3">Currency</th>
                  <th className="py-2 px-3">Code</th>
                  <th className="py-2 px-3">Symbol</th>
                  <th className="py-2 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currencies.map((cur) => (
                  <tr key={cur.id}>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{cur.name}</td>
                    <td className="py-2.5 px-3">{cur.code}</td>
                    <td className="py-2.5 px-3">{cur.symbol}</td>
                    <td className="py-2.5 px-3">
                      <StatusPill active={cur.active} activeLabel="Active" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'exchange-rates' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-sm font-bold text-slate-900">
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
            <CardTitle className="text-sm font-bold text-slate-900">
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
        <Card className="border-slate-200/90 shadow-xs max-w-2xl">
          <CardHeader>
            <CardTitle className="text-sm font-bold text-slate-900">
              Localization &amp; Exchange Sync Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
              <span>Auto-sync daily exchange rates from {exchangeSource}</span>
              <ToggleSwitch
                checked={autoUpdate}
                onChange={setAutoUpdate}
                ariaLabel="Auto-sync daily exchange rates"
              />
            </div>
          </CardContent>
        </Card>
      )}

      <SettingsMasterFooter
        primaryLabel="Save & Publish"
        onPrimary={() => toast.success('Country & Currency defaults published.')}
      />

      {/* Add Country Modal */}
      <Dialog open={addCountryOpen} onOpenChange={setAddCountryOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Country</DialogTitle>
            <DialogDescription>
              Enable a new country for tenant onboarding and billing.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddCountry} className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Country Name *</Label>
              <Input
                value={newCountryName}
                onChange={(e) => setNewCountryName(e.target.value)}
                placeholder="e.g. United Arab Emirates"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">ISO Code *</Label>
                <Input
                  value={newCountryIso}
                  onChange={(e) => setNewCountryIso(e.target.value)}
                  placeholder="AE"
                  maxLength={2}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Region</Label>
                <select
                  value={newCountryRegion}
                  onChange={(e) => setNewCountryRegion(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                >
                  <option value="Asia">Asia</option>
                  <option value="North America">North America</option>
                  <option value="Europe">Europe</option>
                  <option value="Oceania">Oceania</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Default Currency</Label>
              <Input
                value={newCountryCurrency}
                onChange={(e) => setNewCountryCurrency(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddCountryOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Add Country
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Currency Modal */}
      <Dialog open={addCurrencyOpen} onOpenChange={setAddCurrencyOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Currency</DialogTitle>
            <DialogDescription>
              Register a new billing currency for tenant subscriptions.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddCurrency} className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Currency Name *</Label>
              <Input
                value={newCurrencyName}
                onChange={(e) => setNewCurrencyName(e.target.value)}
                placeholder="e.g. UAE Dirham"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Code *</Label>
                <Input
                  value={newCurrencyCode}
                  onChange={(e) => setNewCurrencyCode(e.target.value)}
                  placeholder="AED"
                  maxLength={3}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Symbol *</Label>
                <Input
                  value={newCurrencySymbol}
                  onChange={(e) => setNewCurrencySymbol(e.target.value)}
                  placeholder="د.إ"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddCurrencyOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Add Currency
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
