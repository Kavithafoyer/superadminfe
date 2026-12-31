'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgePercent,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Coins,
  Layers,
  Pencil,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  CurrencyOptionRecord,
  listCurrenciesWithoutPagination,
  listProjectExtensions,
  ProjectExtensionComponentRecord,
  updateProjectExtension,
} from '@/service/api/extensionService';

const PROJECT_OPTIONS = ['ALL', 'IT_CRM', 'EDUCATION_CRM', 'REALESTATE_CRM'];
const toggleSwitchClass =
  'relative h-5 w-9 cursor-pointer appearance-none rounded-full bg-slate-300 before:absolute before:left-0.5 before:top-0.5 before:size-4 before:rounded-full before:bg-white checked:bg-emerald-600 checked:before:translate-x-4 disabled:opacity-50 disabled:cursor-not-allowed';

function formatCurrency(val: string | number | undefined, currency = 'INR') {
  const n = Number(val || 0);
  const sym = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : '₹';
  return `${sym}${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function buildPageNumbers(current: number, totalPages: number): Array<number | '...'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | '...'> = [1];
  if (current > 3) pages.push('...');
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < totalPages - 2) pages.push('...');
  pages.push(totalPages);
  return pages;
}

interface PricingForm {
  id: number | null;
  Component_Name: string;
  Project_Code: string;
  Is_Free: boolean;
  Monthly_Price: string;
  Annual_Price: string;
  Annual_Free_Months: string;
  Currency_Code: string;
  Tax_Percentage: string;
  Has_Offer: boolean;
  Offer_Title: string;
  Offer_Type: 'NONE' | 'PERCENTAGE' | 'FLAT' | 'FREE_MONTHS';
  Offer_Discount_Percentage: string;
  Offer_Discount_Amount: string;
  Offer_Valid_From: string;
  Offer_Valid_Until: string;
  Is_Active: boolean;
}

const emptyPricingForm: PricingForm = {
  id: null,
  Component_Name: '',
  Project_Code: '',
  Is_Free: false,
  Monthly_Price: '0',
  Annual_Price: '0',
  Annual_Free_Months: '0',
  Currency_Code: 'INR',
  Tax_Percentage: '18',
  Has_Offer: false,
  Offer_Title: '',
  Offer_Type: 'NONE',
  Offer_Discount_Percentage: '0',
  Offer_Discount_Amount: '0',
  Offer_Valid_From: '',
  Offer_Valid_Until: '',
  Is_Active: true,
};

export function ExtensionPricingScreen() {
  const [items, setItems] = useState<ProjectExtensionComponentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [form, setForm] = useState<PricingForm>(emptyPricingForm);
  const [currencies, setCurrencies] = useState<CurrencyOptionRecord[]>([]);

  useEffect(() => {
    let active = true;
    listCurrenciesWithoutPagination()
      .then((list) => {
        if (active) setCurrencies(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 350);
    return () => clearTimeout(t);
  }, [searchTerm]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listProjectExtensions({
        Project_Code: projectFilter === 'ALL' ? undefined : projectFilter,
        search: debouncedSearch || undefined,
      });
      setItems(Array.isArray(res) ? res : []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load extension pricing');
    } finally {
      setLoading(false);
    }
  }, [projectFilter, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    setPage(1);
  }, [projectFilter, debouncedSearch]);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(
    () => items.slice((safePage - 1) * pageSize, safePage * pageSize),
    [items, safePage, pageSize]
  );
  const pageNumbers = useMemo(() => buildPageNumbers(safePage, totalPages), [safePage, totalPages]);
  const startRow = items.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endRow = Math.min(safePage * pageSize, items.length);

  const todayIso = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  const isOfferExpired = (item: ProjectExtensionComponentRecord) =>
    Boolean(item.Has_Offer && item.Offer_Valid_Until && item.Offer_Valid_Until < todayIso);

  const isOfferScheduled = (item: ProjectExtensionComponentRecord) =>
    Boolean(item.Has_Offer && item.Offer_Valid_From && item.Offer_Valid_From > todayIso);

  const stats = useMemo(() => {
    const active = items.filter((i) => i.Is_Active);
    const paidActive = active.filter((i) => !i.Is_Free);
    const offers = items.filter(
      (i) => i.Has_Offer && (i.Pricing_Summary ? i.Pricing_Summary.Offer_Active_Now : !isOfferExpired(i))
    );
    const avgMonthly = paidActive.length
      ? paidActive.reduce(
          (acc, i) =>
            acc + Number(i.Pricing_Summary?.Effective_Monthly_Price ?? i.Monthly_Price ?? 0),
          0
        ) / paidActive.length
      : 0;
    return {
      total: items.length,
      active: active.length,
      offers: offers.length,
      avgMonthly,
    };
  }, [items, todayIso]);

  const selectForEdit = (item: ProjectExtensionComponentRecord) => {
    const expired = isOfferExpired(item);
    if (expired) {
      toast.info('Previous promotional offer has expired — reset to normal pricing');
    }
    setForm({
      id: item.id,
      Component_Name: item.Component_Name,
      Project_Code: item.Project_Code,
      Is_Free: Boolean(item.Is_Free),
      Monthly_Price: String(item.Monthly_Price ?? 0),
      Annual_Price: String(item.Annual_Price ?? 0),
      Annual_Free_Months: String(item.Annual_Free_Months ?? 0),
      Currency_Code: item.Currency_Code || 'INR',
      Tax_Percentage: String(item.Tax_Percentage ?? 18),
      Has_Offer: expired ? false : Boolean(item.Has_Offer),
      Offer_Title: expired ? '' : item.Offer_Title || '',
      Offer_Type: expired ? 'NONE' : (item.Offer_Type as PricingForm['Offer_Type']) || 'NONE',
      Offer_Discount_Percentage: expired ? '0' : String(item.Offer_Discount_Percentage ?? 0),
      Offer_Discount_Amount: expired ? '0' : String(item.Offer_Discount_Amount ?? 0),
      Offer_Valid_From: expired ? '' : item.Offer_Valid_From || '',
      Offer_Valid_Until: expired ? '' : item.Offer_Valid_Until || '',
      Is_Active: Boolean(item.Is_Active),
    });
  };

  const offerPreview = useMemo(() => {
    const monthly = Math.max(0, Number(form.Monthly_Price || 0));
    const annual = Math.max(0, Number(form.Annual_Price || 0));
    const pct = Math.min(100, Math.max(0, Number(form.Offer_Discount_Percentage || 0)));
    const flat = Math.max(0, Number(form.Offer_Discount_Amount || 0));

    let monthlyDiscount = 0;
    let annualDiscount = 0;
    if (form.Has_Offer && !form.Is_Free) {
      if (form.Offer_Type === 'PERCENTAGE') {
        monthlyDiscount = Number(((monthly * pct) / 100).toFixed(2));
        annualDiscount = Number(((annual * pct) / 100).toFixed(2));
      } else if (form.Offer_Type === 'FLAT') {
        monthlyDiscount = Math.min(monthly, flat);
        annualDiscount = Math.min(annual, flat);
      }
    }
    return {
      monthly,
      annual,
      monthlyDiscount,
      annualDiscount,
      effMonthly: Math.max(0, Number((monthly - monthlyDiscount).toFixed(2))),
      effAnnual: Math.max(0, Number((annual - annualDiscount).toFixed(2))),
    };
  }, [
    form.Monthly_Price,
    form.Annual_Price,
    form.Has_Offer,
    form.Is_Free,
    form.Offer_Type,
    form.Offer_Discount_Percentage,
    form.Offer_Discount_Amount,
  ]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.id) {
      toast.error('Select an extension from the table to configure pricing');
      return;
    }

    if (form.Has_Offer) {
      if (!form.Offer_Title.trim()) {
        toast.error('Offer Title is required when Promotional Offer is enabled');
        return;
      }
      if (form.Offer_Type === 'NONE') {
        toast.error('Please select a valid Offer Type');
        return;
      }
      if (form.Offer_Type === 'PERCENTAGE') {
        const pct = Number(form.Offer_Discount_Percentage || 0);
        if (Number.isNaN(pct) || pct <= 0 || pct > 100) {
          toast.error('Discount (%) must be greater than 0 and at most 100');
          return;
        }
      } else if (form.Offer_Type === 'FLAT') {
        const flat = Number(form.Offer_Discount_Amount || 0);
        if (Number.isNaN(flat) || flat <= 0) {
          toast.error('Discount Amount must be greater than 0');
          return;
        }
      } else if (form.Offer_Type === 'FREE_MONTHS') {
        const fm = Number(form.Annual_Free_Months || 0);
        if (Number.isNaN(fm) || fm <= 0) {
          toast.error('Free Months must be greater than 0 for a Free Months offer');
          return;
        }
      }

      if (form.Offer_Valid_Until && form.Offer_Valid_Until < todayIso) {
        toast.error('Offer Valid Until date cannot be in the past');
        return;
      }
      if (form.Offer_Valid_From && form.Offer_Valid_Until && form.Offer_Valid_From > form.Offer_Valid_Until) {
        toast.error('Valid From date cannot be after Valid Until date');
        return;
      }
    }

    const computedPct =
      form.Has_Offer && form.Offer_Type === 'PERCENTAGE'
        ? Number(form.Offer_Discount_Percentage || 0)
        : 0;
    const computedAmount =
      form.Has_Offer && form.Offer_Type === 'PERCENTAGE'
        ? offerPreview.monthlyDiscount
        : form.Has_Offer && form.Offer_Type === 'FLAT'
          ? Number(form.Offer_Discount_Amount || 0)
          : 0;

    setSaving(true);
    try {
      await updateProjectExtension({
        id: form.id,
        Is_Free: form.Is_Free,
        Monthly_Price: Number(form.Monthly_Price || 0),
        Annual_Price: Number(form.Annual_Price || 0),
        Annual_Free_Months: Number(form.Annual_Free_Months || 0),
        Currency_Code: form.Currency_Code || 'INR',
        Tax_Percentage: Number(form.Tax_Percentage || 18),
        Has_Offer: form.Has_Offer,
        Offer_Title: form.Has_Offer ? form.Offer_Title.trim() : '',
        Offer_Type: form.Has_Offer ? form.Offer_Type : 'NONE',
        Offer_Discount_Percentage: computedPct,
        Offer_Discount_Amount: computedAmount,
        Offer_Valid_From: form.Has_Offer && form.Offer_Valid_From ? form.Offer_Valid_From : null,
        Offer_Valid_Until: form.Has_Offer && form.Offer_Valid_Until ? form.Offer_Valid_Until : null,
        Is_Active: form.Is_Active,
      });
      toast.success(`Pricing updated for ${form.Component_Name}`);
      setForm(emptyPricingForm);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update extension pricing');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Extension Pricing &amp; Offers
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Configure monthly &amp; annual rates, free months, taxes, and promotional offers for extensions.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadData} disabled={loading} className="gap-1.5 self-start">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Total Extensions</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.total}</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 flex items-center justify-center">
              <Layers className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Active Pricing</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.active}</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Active Offers</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.offers}</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center">
              <BadgePercent className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Avg. Monthly Price</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {formatCurrency(stats.avgMonthly, 'INR')}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 flex items-center justify-center">
              <Coins className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Split Workspace (matching Add-on Pricing) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <Card className="xl:col-span-7">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <CardTitle className="text-base">Extension Price Rules</CardTitle>
              <div className="flex items-center gap-2">
                <div className="relative w-48">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search extension..."
                    className="pl-8 h-8 text-xs"
                  />
                </div>
                <Select value={projectFilter} onValueChange={(v) => setProjectFilter(v || 'ALL')}>
                  <SelectTrigger className="w-36 h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROJECT_OPTIONS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Extension</TableHead>
                  <TableHead>Monthly</TableHead>
                  <TableHead>Annual</TableHead>
                  <TableHead>Tax</TableHead>
                  <TableHead>Offer</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-sm text-slate-500">
                      Loading extension pricing...
                    </TableCell>
                  </TableRow>
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-sm text-slate-500">
                      No extensions found.
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedItems.map((item) => (
                    <TableRow
                      key={item.id}
                      className={form.id === item.id ? 'bg-violet-50/70 dark:bg-violet-950/30' : ''}
                    >
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                            {item.Component_Name}
                          </span>
                          {item.Is_Free && (
                            <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] px-1.5 py-0">
                              FREE
                            </Badge>
                          )}
                          {!item.Is_Active && (
                            <Badge className="bg-slate-200 text-slate-700 border-slate-300 text-[10px] px-1.5 py-0">
                              Inactive
                            </Badge>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">{item.Project_Code}</div>
                      </TableCell>
                      <TableCell className="text-xs font-medium">
                        {item.Is_Free ? (
                          <span className="text-emerald-600 font-semibold">Free</span>
                        ) : (
                          <>
                            <div>
                              {formatCurrency(
                                item.Pricing_Summary?.Effective_Monthly_Price ?? item.Monthly_Price,
                                item.Currency_Code
                              )}
                            </div>
                            {item.Pricing_Summary?.Offer_Active_Now && (
                              <div className="text-[10px] line-through text-slate-400">
                                {formatCurrency(item.Monthly_Price, item.Currency_Code)}
                              </div>
                            )}
                          </>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        {item.Is_Free ? (
                          <span className="text-emerald-600 font-semibold">Free</span>
                        ) : (
                          <>
                            <div className="font-medium">
                              {formatCurrency(
                                item.Pricing_Summary?.Effective_Annual_Price ?? item.Annual_Price,
                                item.Currency_Code
                              )}
                            </div>
                            {item.Pricing_Summary?.Offer_Active_Now && (
                              <div className="text-[10px] line-through text-slate-400">
                                {formatCurrency(item.Annual_Price, item.Currency_Code)}
                              </div>
                            )}
                            {Number(item.Annual_Free_Months || 0) > 0 && (
                              <span className="text-[10px] text-emerald-600 font-medium">
                                +{item.Annual_Free_Months} free mo
                              </span>
                            )}
                          </>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">{item.Tax_Percentage ?? 18}%</TableCell>
                      <TableCell>
                        {item.Has_Offer ? (
                          isOfferExpired(item) ? (
                            <Badge className="bg-slate-100 text-slate-500 border-slate-200 text-[10px]">
                              Expired
                            </Badge>
                          ) : isOfferScheduled(item) ? (
                            <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200 text-[10px]">
                              <Tag className="h-2.5 w-2.5 mr-1" />
                              Scheduled: {item.Offer_Title || item.Offer_Type}
                            </Badge>
                          ) : (
                            <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[10px]">
                              <Tag className="h-2.5 w-2.5 mr-1" />
                              {item.Offer_Title || item.Offer_Type}
                            </Badge>
                          )
                        ) : (
                          <span className="text-[11px] text-slate-400">None</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant={form.id === item.id ? 'default' : 'outline'}
                          className="h-7 text-xs gap-1"
                          onClick={() => selectForEdit(item)}
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            {/* Pagination Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage(1)}
                  className="h-7 w-7 rounded-md border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  title="First page"
                >
                  <ChevronsLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-7 w-7 rounded-md border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  title="Previous page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                {pageNumbers.map((p, idx) =>
                  p === '...' ? (
                    <span key={`ellipsis-${idx}`} className="h-7 px-1.5 flex items-center text-slate-400">
                      ...
                    </span>
                  ) : (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      className={`h-7 min-w-7 px-2 rounded-md flex items-center justify-center font-semibold cursor-pointer transition-colors ${
                        p === safePage
                          ? 'bg-[#6222cc] text-white shadow-xs'
                          : 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      {p}
                    </button>
                  )
                )}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-7 w-7 rounded-md border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  title="Next page"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage(totalPages)}
                  className="h-7 w-7 rounded-md border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  title="Last page"
                >
                  <ChevronsRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span>
                  Showing <span className="font-semibold text-slate-800">{startRow}–{endRow}</span> of{' '}
                  <span className="font-semibold text-slate-800">{items.length}</span>
                </span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="h-7 px-2 rounded-md border border-slate-200 bg-white font-semibold text-slate-700 cursor-pointer"
                >
                  <option value={8}>8 / page</option>
                  <option value={10}>10 / page</option>
                  <option value={20}>20 / page</option>
                  <option value={50}>50 / page</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right Editor Panel */}
        <Card className="xl:col-span-5">
          <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-600" />
              {form.id ? `Configure: ${form.Component_Name}` : 'Select an Extension to Edit Pricing'}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleSave} className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 px-3 py-2.5">
                <div>
                  <div className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">Free Extension (All Tenants)</div>
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400">Unlock for all tenants without purchase</div>
                </div>
                <input
                  type="checkbox"
                  className={toggleSwitchClass}
                  checked={form.Is_Free}
                  onChange={(e) => setForm((f) => ({ ...f, Is_Free: e.target.checked }))}
                  disabled={!form.id}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Currency</Label>
                  <Select
                    value={form.Currency_Code}
                    onValueChange={(v) => setForm((f) => ({ ...f, Currency_Code: v || 'INR' }))}
                    disabled={!form.id}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {currencies.length === 0 ? (
                        <SelectItem value={form.Currency_Code || 'INR'}>
                          {form.Currency_Code || 'INR'}
                        </SelectItem>
                      ) : (
                        <>
                          {form.Currency_Code &&
                            !currencies.some((c) => c.Currency_Code === form.Currency_Code) && (
                              <SelectItem value={form.Currency_Code}>
                                {form.Currency_Code}
                              </SelectItem>
                            )}
                          {currencies.map((c) => (
                            <SelectItem key={c.id} value={c.Currency_Code}>
                              {c.Currency_Code}
                              {c.Symbol ? ` (${c.Symbol})` : c.Currency_Name ? ` - ${c.Currency_Name}` : ''}
                            </SelectItem>
                          ))}
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Tax (%)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.Tax_Percentage}
                    onChange={(e) => setForm((f) => ({ ...f, Tax_Percentage: e.target.value }))}
                    disabled={!form.id}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Monthly Price</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.Monthly_Price}
                    onChange={(e) => setForm((f) => ({ ...f, Monthly_Price: e.target.value }))}
                    disabled={!form.id}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Annual Price</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.Annual_Price}
                    onChange={(e) => setForm((f) => ({ ...f, Annual_Price: e.target.value }))}
                    disabled={!form.id}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Free Months</Label>
                  <Input
                    type="number"
                    min="0"
                    value={form.Annual_Free_Months}
                    onChange={(e) => setForm((f) => ({ ...f, Annual_Free_Months: e.target.value }))}
                    disabled={!form.id}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2.5">
                <div>
                  <div className="text-xs font-semibold">Promotional Offer</div>
                  <div className="text-[11px] text-slate-500">Enable discount or bonus months</div>
                </div>
                <input
                  type="checkbox"
                  className={toggleSwitchClass}
                  checked={form.Has_Offer}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setForm((f) => ({
                      ...f,
                      Has_Offer: checked,
                      Offer_Type: checked && f.Offer_Type === 'NONE' ? 'PERCENTAGE' : f.Offer_Type,
                    }));
                  }}
                  disabled={!form.id}
                />
              </div>

              {form.Has_Offer && (
                <div className="space-y-3 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 p-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Offer Title *</Label>
                      <Input
                        value={form.Offer_Title}
                        onChange={(e) => setForm((f) => ({ ...f, Offer_Title: e.target.value }))}
                        placeholder="e.g. Launch 20% Off"
                        className="h-8 text-xs bg-white dark:bg-slate-900"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Offer Type</Label>
                      <Select
                        value={form.Offer_Type === 'NONE' ? 'PERCENTAGE' : form.Offer_Type}
                        onValueChange={(v) =>
                          setForm((f) => ({
                            ...f,
                            Offer_Type: (v as PricingForm['Offer_Type']) || 'PERCENTAGE',
                          }))
                        }
                      >
                        <SelectTrigger className="h-8 text-xs bg-white dark:bg-slate-900">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PERCENTAGE">Percentage</SelectItem>
                          <SelectItem value="FLAT">Flat Amount</SelectItem>
                          <SelectItem value="FREE_MONTHS">Free Months</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {form.Offer_Type === 'PERCENTAGE' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Discount (%) *</Label>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            value={form.Offer_Discount_Percentage}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, Offer_Discount_Percentage: e.target.value }))
                            }
                            className="h-8 text-xs bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Calculated Discount (Monthly)</Label>
                          <Input
                            readOnly
                            value={formatCurrency(offerPreview.monthlyDiscount, form.Currency_Code)}
                            className="h-8 text-xs bg-slate-100/80 dark:bg-slate-800 font-semibold text-amber-800"
                          />
                        </div>
                      </div>
                      <div className="rounded-md bg-white/80 dark:bg-slate-900/60 border border-amber-200/70 px-2.5 py-1.5 text-[11px] flex flex-wrap items-center justify-between gap-2">
                        <span>
                          Monthly after discount:{' '}
                          <strong className="text-emerald-700">
                            {formatCurrency(offerPreview.effMonthly, form.Currency_Code)}
                          </strong>
                        </span>
                        <span>
                          Annual after discount:{' '}
                          <strong className="text-emerald-700">
                            {formatCurrency(offerPreview.effAnnual, form.Currency_Code)}
                          </strong>{' '}
                          <span className="text-slate-400">
                            (-{formatCurrency(offerPreview.annualDiscount, form.Currency_Code)})
                          </span>
                        </span>
                      </div>
                    </div>
                  )}

                  {form.Offer_Type === 'FLAT' && (
                    <div className="space-y-2">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Discount Amount ({form.Currency_Code}) *</Label>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={form.Offer_Discount_Amount}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, Offer_Discount_Amount: e.target.value }))
                          }
                          className="h-8 text-xs bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div className="rounded-md bg-white/80 dark:bg-slate-900/60 border border-amber-200/70 px-2.5 py-1.5 text-[11px] flex flex-wrap items-center justify-between gap-2">
                        <span>
                          Monthly after discount:{' '}
                          <strong className="text-emerald-700">
                            {formatCurrency(offerPreview.effMonthly, form.Currency_Code)}
                          </strong>
                        </span>
                        <span>
                          Annual after discount:{' '}
                          <strong className="text-emerald-700">
                            {formatCurrency(offerPreview.effAnnual, form.Currency_Code)}
                          </strong>
                        </span>
                      </div>
                    </div>
                  )}

                  {form.Offer_Type === 'FREE_MONTHS' && (
                    <div className="rounded-md bg-white/80 dark:bg-slate-900/60 border border-amber-200/70 px-2.5 py-2 text-[11px] text-amber-900">
                      Bonus <strong>{form.Annual_Free_Months || 0} free month(s)</strong> applied on the Annual Plan (configured in Free Months above).
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Valid From</Label>
                      <Input
                        type="date"
                        value={form.Offer_Valid_From}
                        onChange={(e) => setForm((f) => ({ ...f, Offer_Valid_From: e.target.value }))}
                        className="h-8 text-xs bg-white dark:bg-slate-900"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Valid Until</Label>
                      <Input
                        type="date"
                        min={
                          form.Offer_Valid_From && form.Offer_Valid_From > todayIso
                            ? form.Offer_Valid_From
                            : todayIso
                        }
                        value={form.Offer_Valid_Until}
                        onChange={(e) => setForm((f) => ({ ...f, Offer_Valid_Until: e.target.value }))}
                        className="h-8 text-xs bg-white dark:bg-slate-900"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    className={toggleSwitchClass}
                    checked={form.Is_Active}
                    onChange={(e) => setForm((f) => ({ ...f, Is_Active: e.target.checked }))}
                    disabled={!form.id}
                  />
                  <span className="text-xs text-slate-600 dark:text-slate-300">Active in Catalog</span>
                </div>
                <div className="flex gap-2">
                  {form.id && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setForm(emptyPricingForm)}
                    >
                      Cancel
                    </Button>
                  )}
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!form.id || saving}
                    className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                  >
                    {saving ? 'Saving...' : 'Save Pricing'}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
