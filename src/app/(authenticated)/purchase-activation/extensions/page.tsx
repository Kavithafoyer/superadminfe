'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BadgePercent,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Coins,
  CreditCard,
  Edit2,
  Eye,
  Gift,
  ImagePlus,
  Layers,
  MessageSquareText,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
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
import { Textarea } from '@/components/ui/textarea';
import {
  CurrencyOptionRecord,
  deleteExtensionReview,
  deleteProjectExtension,
  ExtensionReviewListResponse,
  ExtensionReviewRecord,
  ExtensionScreenshotItem,
  listCurrenciesWithoutPagination,
  listExtensionReviews,
  listProjectExtensions,
  getProductTaxOptions,
  ProductTaxOption,
  ProjectExtensionComponentRecord,
  saveProjectExtension,
  updateProjectExtension,
} from '@/service/api/extensionService';
import { useGetProductMasterListWithoutPaginationQuery } from '@/service/api/productAdminAccessApi';
import { SuperAdminPlayStoreOverview } from '@/components/extensions/SuperAdminPlayStoreOverview';

const PROJECT_OPTIONS = ['ALL', 'IT_CRM', 'EDUCATION_CRM', 'REALESTATE_CRM'];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file'));
    reader.readAsDataURL(file);
  });
}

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

export default function ExtensionCatalogPage() {
  const [items, setItems] = useState<ProjectExtensionComponentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [productFilter, setProductFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const { data: products = [] } = useGetProductMasterListWithoutPaginationQuery();

  const [activeTab, setActiveTab] = useState<'catalog' | 'reviews'>('catalog');
  const [reviews, setReviews] = useState<ExtensionReviewRecord[]>([]);
  const [reviewSummary, setReviewSummary] = useState<ExtensionReviewListResponse['Rating_Summary']>({
    average_rating: 0,
    total_reviews: 0,
    breakdown: { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 },
  });
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'edit' | 'preview'>('edit');
  const [overviewItem, setOverviewItem] = useState<ProjectExtensionComponentRecord | null>(null);
  const [editingItem, setEditingItem] = useState<ProjectExtensionComponentRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ProjectExtensionComponentRecord | null>(null);

  const emptyForm = {
    Project_Code: '',
    Product_Ids: [] as number[],
    Component_Key: '',
    Component_Name: '',
    Category: 'CRM Extension',
    Route_Path: '',
    Description: '',
    Publisher_Name: 'Foyer CRM Core',
    Icon_Url: '',
    Hero_Banner_Url: '',
    Tagline: '',
    Overview_Content: '',
    Feature_Tags_Text: '',
    Whats_New_Text: '',
    Screenshots: [] as ExtensionScreenshotItem[],
    Version: 'v1.0.0',
    Verified_Badge_Text: 'Verified for CRM',
    Support_Email: 'support@foyertech.com',
    Support_Url: '',
    Module_Requirements_Text: '',
    Data_Safety_Text: '',
    Is_Free: false,
    Monthly_Price: '1000',
    Annual_Free_Months: '2',
    Annual_Price: '',
    Currency_Code: 'INR',
    Tax_Percentage: '18',
    Has_Offer: false,
    Offer_Title: '',
    Offer_Type: 'PERCENTAGE' as 'NONE' | 'PERCENTAGE' | 'FLAT' | 'FREE_MONTHS',
    Offer_Discount_Percentage: '0',
    Offer_Discount_Amount: '0',
    Offer_Valid_From: '',
    Offer_Valid_Until: '',
    Is_Active: true,
  };

  const [form, setForm] = useState(emptyForm);
  const [currencies, setCurrencies] = useState<CurrencyOptionRecord[]>([]);
  const [productTaxOptions, setProductTaxOptions] = useState<ProductTaxOption[]>([]);
  const [taxOptionsLoading, setTaxOptionsLoading] = useState(false);

  const selectedProductId = form.Product_Ids[0] ?? null;

  useEffect(() => {
    if (!isFormOpen || !selectedProductId) {
      setProductTaxOptions([]);
      return;
    }
    let cancelled = false;
    setTaxOptionsLoading(true);
    getProductTaxOptions(selectedProductId)
      .then((opts) => {
        if (cancelled) return;
        setProductTaxOptions(opts);
        if (opts.length > 0 && !editingItem) {
          setForm((f) => ({ ...f, Tax_Percentage: String(opts[0].rate) }));
        }
      })
      .catch(() => {
        if (!cancelled) setProductTaxOptions([]);
      })
      .finally(() => {
        if (!cancelled) setTaxOptionsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isFormOpen, selectedProductId, editingItem]);

  useEffect(() => {
    let active = true;
    listCurrenciesWithoutPagination()
      .then((list) => {
        if (active) setCurrencies(list);
      })
      .catch(() => { });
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

  const loadExtensions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listProjectExtensions({
        Project_Code: projectFilter === 'ALL' ? undefined : projectFilter,
        Product_Id: productFilter || undefined,
        search: debouncedSearch || undefined,
      });
      setItems(data);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load extension catalog');
    } finally {
      setLoading(false);
    }
  }, [projectFilter, productFilter, debouncedSearch]);

  useEffect(() => {
    loadExtensions();
  }, [loadExtensions]);

  useEffect(() => {
    setPage(1);
  }, [projectFilter, productFilter, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(
    () => items.slice((safePage - 1) * pageSize, safePage * pageSize),
    [items, safePage, pageSize]
  );
  const pageNumbers = useMemo(() => buildPageNumbers(safePage, totalPages), [safePage, totalPages]);
  const startRow = items.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endRow = Math.min(safePage * pageSize, items.length);

  const catalogStats = useMemo(() => {
    const total = items.length;
    const active = items.filter((i) => i.Is_Active).length;
    const free = items.filter((i) => i.Is_Free).length;
    const paid = total - free;
    const activeOffers = items.filter(
      (i) => i.Has_Offer && i.Pricing_Summary?.Offer_Active_Now
    ).length;
    const withFreeMonths = items.filter((i) => Number(i.Annual_Free_Months || 0) > 0).length;
    const paidActive = items.filter((i) => i.Is_Active && !i.Is_Free);
    const avgMonthly = paidActive.length
      ? paidActive.reduce(
          (acc, i) => acc + Number(i.Pricing_Summary?.Effective_Monthly_Price ?? i.Monthly_Price ?? 0),
          0
        ) / paidActive.length
      : 0;
    return { total, active, inactive: total - active, free, paid, activeOffers, withFreeMonths, avgMonthly };
  }, [items]);

  const loadReviews = useCallback(async () => {
    setReviewsLoading(true);
    try {
      const res = await listExtensionReviews({
        Project_Code: projectFilter === 'ALL' ? undefined : projectFilter,
      });
      setReviews(res?.Data || []);
      if (res?.Rating_Summary) setReviewSummary(res.Rating_Summary);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load reviews');
    } finally {
      setReviewsLoading(false);
    }
  }, [projectFilter]);

  useEffect(() => {
    if (activeTab === 'reviews') {
      loadReviews();
    }
  }, [activeTab, loadReviews]);

  const openCreate = () => {
    setEditingItem(null);
    setFormMode('edit');
    setForm({
      ...emptyForm,
      Project_Code: projectFilter === 'ALL' ? '' : projectFilter,
      Product_Ids: productFilter ? [Number(productFilter)] : [],
    });
    setIsFormOpen(true);
  };

  const openEdit = (item: ProjectExtensionComponentRecord) => {
    setEditingItem(item);
    setFormMode('edit');
    const resolvedIds =
      Array.isArray(item.Product_Ids) && item.Product_Ids.length > 0
        ? item.Product_Ids
        : item.Product_Id
          ? [item.Product_Id]
          : [];
    setForm({
      Project_Code: item.Project_Code,
      Product_Ids: resolvedIds.length > 0 ? [resolvedIds[0]] : [],
      Component_Key: item.Component_Key,
      Component_Name: item.Component_Name,
      Category: item.Category || '',
      Route_Path: item.Route_Path || '',
      Description: item.Description || '',
      Publisher_Name: item.Publisher_Name || 'Foyer CRM Core',
      Icon_Url: item.Icon_Url || '',
      Hero_Banner_Url: item.Hero_Banner_Url || '',
      Tagline: item.Tagline || '',
      Overview_Content: item.Overview_Content || '',
      Feature_Tags_Text: Array.isArray(item.Feature_Tags) ? item.Feature_Tags.join(', ') : '',
      Whats_New_Text: Array.isArray(item.Whats_New) ? item.Whats_New.join('\n') : '',
      Screenshots: Array.isArray(item.Screenshots) ? item.Screenshots : [],
      Version: item.Version || 'v1.0.0',
      Verified_Badge_Text: item.Verified_Badge_Text || 'Verified for CRM',
      Support_Email: item.Support_Email || 'support@foyertech.com',
      Support_Url: item.Support_Url || '',
      Module_Requirements_Text: Array.isArray(item.Module_Requirements) ? item.Module_Requirements.join('\n') : '',
      Data_Safety_Text: Array.isArray(item.Data_Safety_Items) ? item.Data_Safety_Items.join('\n') : '',
      Is_Free: Boolean(item.Is_Free),
      Monthly_Price: String(item.Monthly_Price ?? 0),
      Annual_Free_Months: String(item.Annual_Free_Months ?? 0),
      Annual_Price: String(item.Annual_Price ?? 0),
      Currency_Code: item.Currency_Code || 'INR',
      Tax_Percentage: String(item.Tax_Percentage ?? 18),
      Has_Offer: Boolean(item.Has_Offer),
      Offer_Title: item.Offer_Title || '',
      Offer_Type: item.Offer_Type || 'NONE',
      Offer_Discount_Percentage: String(item.Offer_Discount_Percentage ?? 0),
      Offer_Discount_Amount: String(item.Offer_Discount_Amount ?? 0),
      Offer_Valid_From: item.Offer_Valid_From || '',
      Offer_Valid_Until: item.Offer_Valid_Until || '',
      Is_Active: Boolean(item.Is_Active),
    });
    setIsFormOpen(true);
  };

  const livePreview = useMemo(() => {
    const monthly = Number(form.Monthly_Price || 0);
    const freeMonths = Math.min(11, Math.max(0, Number(form.Annual_Free_Months || 0)));
    const rawAnnual = Number(form.Annual_Price || 0);
    const annual = rawAnnual > 0 ? rawAnnual : monthly * (12 - freeMonths);

    let effMonthly = monthly;
    let effAnnual = annual;
    if (form.Has_Offer) {
      if (form.Offer_Type === 'PERCENTAGE') {
        const pct = Math.min(100, Math.max(0, Number(form.Offer_Discount_Percentage || 0))) / 100;
        effMonthly = Math.max(0, monthly * (1 - pct));
        effAnnual = Math.max(0, annual * (1 - pct));
      } else if (form.Offer_Type === 'FLAT') {
        const flat = Math.max(0, Number(form.Offer_Discount_Amount || 0));
        effMonthly = Math.max(0, monthly - flat);
        effAnnual = Math.max(0, annual - flat);
      }
    }
    return { monthly, annual, freeMonths, effMonthly, effAnnual };
  }, [form]);

  const handleToggleProduct = (productId: number) => {
    setForm((f) => ({
      ...f,
      Product_Ids: f.Product_Ids.includes(productId)
        ? f.Product_Ids.filter((id) => id !== productId)
        : [...f.Product_Ids, productId],
    }));
  };

  const handleSave = async () => {
    if (
      (form.Product_Ids.length === 0 && !form.Project_Code.trim()) ||
      !form.Component_Key.trim() ||
      !form.Component_Name.trim()
    ) {
      toast.error('Please select at least one Supported Product, Component Key, and Component Name');
      return;
    }
    setSaving(true);
    try {
      const firstSelected = products.find((p) => p.id === form.Product_Ids[0]);
      const resolvedProjectCode =
        form.Project_Code.trim() ||
        firstSelected?.label ||
        '';
      const payload: any = {
        Project_Code: resolvedProjectCode,
        Product_Ids: form.Product_Ids,
        Product_Id: form.Product_Ids[0] ?? null,
        Product_Name: firstSelected?.label || '',
        Component_Key: form.Component_Key.trim(),
        Component_Name: form.Component_Name.trim(),
        Category: form.Category.trim() || null,
        Route_Path: form.Route_Path.trim() || null,
        Description: form.Description.trim() || null,
        Publisher_Name: form.Publisher_Name.trim() || 'Foyer CRM Core',
        Icon_Url: form.Icon_Url.trim() || null,
        Hero_Banner_Url: form.Hero_Banner_Url.trim() || null,
        Tagline: form.Tagline.trim() || null,
        Overview_Content: form.Overview_Content.trim() || null,
        Feature_Tags: form.Feature_Tags_Text.split(',').map((s) => s.trim()).filter(Boolean),
        Whats_New: form.Whats_New_Text.split('\n').map((s) => s.trim()).filter(Boolean),
        Screenshots: form.Screenshots.filter((s) => s.image_url?.trim()),
        Version: form.Version.trim() || 'v1.0.0',
        Verified_Badge_Text: form.Verified_Badge_Text.trim() || 'Verified for CRM',
        Support_Email: form.Support_Email.trim() || 'support@foyertech.com',
        Support_Url: form.Support_Url.trim() || null,
        Module_Requirements: form.Module_Requirements_Text.split('\n').map((s) => s.trim()).filter(Boolean),
        Data_Safety_Items: form.Data_Safety_Text.split('\n').map((s) => s.trim()).filter(Boolean),
        Is_Free: form.Is_Free,
        Monthly_Price: Number(form.Monthly_Price || 0),
        Annual_Free_Months: Number(form.Annual_Free_Months || 0),
        Annual_Price: form.Annual_Price ? Number(form.Annual_Price) : 0,
        Currency_Code: form.Currency_Code,
        Tax_Percentage: Number(form.Tax_Percentage || 18),
        Has_Offer: form.Has_Offer,
        Offer_Title: form.Has_Offer ? form.Offer_Title.trim() || null : null,
        Offer_Type: form.Has_Offer ? form.Offer_Type : 'NONE',
        Offer_Discount_Percentage: form.Has_Offer ? Number(form.Offer_Discount_Percentage || 0) : 0,
        Offer_Discount_Amount: form.Has_Offer ? Number(form.Offer_Discount_Amount || 0) : 0,
        Offer_Valid_From: form.Has_Offer && form.Offer_Valid_From ? form.Offer_Valid_From : null,
        Offer_Valid_Until: form.Has_Offer && form.Offer_Valid_Until ? form.Offer_Valid_Until : null,
        Is_Active: form.Is_Active,
      };

      if (editingItem) {
        await updateProjectExtension({ ...payload, Extension_Id: editingItem.Extension_Id });
        toast.success('Extension updated successfully');
      } else {
        await saveProjectExtension({ ...payload, Upsert: true });
        toast.success('Extension saved to catalog');
      }
      setIsFormOpen(false);
      await loadExtensions();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save extension');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProjectExtension(deleteTarget.Extension_Id);
      toast.success('Extension deleted');
      setDeleteTarget(null);
      await loadExtensions();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete extension');
    }
  };

  return (
    <div className="flex flex-col gap-5 w-full p-6">
      {/* Header & Breadcrumb (Matches PurchasesScreen) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mb-1">
            <span>Purchase &amp; Activation</span>
            <span className="text-slate-400">&rsaquo;</span>
            <span className="text-slate-800 dark:text-slate-200 font-bold">Extension Catalog</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Project-Wise Extension Catalog
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Configure extensions per project with monthly pricing, annual free months, and promotional offers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${activeTab === 'catalog' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
            >
              Catalog ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${activeTab === 'reviews' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              Reviews &amp; Ratings
            </button>
          </div>
          <Link href="/purchase-activation/extension-purchases">
            <Button variant="outline" className="gap-2 rounded-lg text-xs sm:text-sm h-10 border-slate-200">
              <CreditCard className="h-4 w-4" />
              Extension Purchases
            </Button>
          </Link>
          <Button variant="outline" onClick={loadExtensions} disabled={loading} className="gap-2 rounded-lg text-xs sm:text-sm h-10 border-slate-200">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            onClick={openCreate}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs sm:text-sm px-5 h-10 rounded-lg flex items-center gap-2 shadow-xs transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Add Extension</span>
          </Button>
        </div>
      </div>

      {/* Dashboard KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="border-purple-200/80 bg-gradient-to-br from-purple-50/60 via-white to-indigo-50/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Total Extensions</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{catalogStats.total}</p>
              <p className="text-[11px] text-purple-700 mt-0.5">
                {catalogStats.active} Active · {catalogStats.inactive} Inactive
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-purple-100 text-[#6222cc] flex items-center justify-center shrink-0">
              <Layers className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-200/80 bg-gradient-to-br from-emerald-50/60 via-white to-teal-50/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Paid Extensions</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{catalogStats.paid}</p>
              <p className="text-[11px] text-emerald-700 mt-0.5">
                {catalogStats.withFreeMonths} with Free Months
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-sky-200/80 bg-gradient-to-br from-sky-50/60 via-white to-blue-50/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Free Extensions</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{catalogStats.free}</p>
              <p className="text-[11px] text-sky-700 mt-0.5">Unlocked for all tenants</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
              <Gift className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-200/80 bg-gradient-to-br from-amber-50/60 via-white to-orange-50/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Active Offers</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{catalogStats.activeOffers}</p>
              <p className="text-[11px] text-amber-700 mt-0.5">Promotional discounts live</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <BadgePercent className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-indigo-200/80 bg-gradient-to-br from-indigo-50/60 via-white to-violet-50/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Avg. Monthly Price</p>
              <p className="text-2xl font-extrabold text-[#6222cc] mt-1">
                {formatCurrency(catalogStats.avgMonthly)}
              </p>
              <p className="text-[11px] text-indigo-700 mt-0.5">Across paid active items</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
              <Coins className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-start gap-2.5">
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search extension..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8 h-9 text-xs bg-white"
          />
        </div>
        <select
          value={productFilter}
          onChange={(e) => setProductFilter(e.target.value)}
          className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
        >
          <option value="">All Products</option>
          {products.map((p) => (
            <option key={p.id} value={String(p.id)}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {/* Table or Reviews Analytics */}
      {activeTab === 'catalog' ? (
        <Card className="rounded-xl border-slate-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <CardContent className="pt-5">
            <div className="rounded-xl border border-slate-200 overflow-x-auto bg-white">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/90 hover:bg-slate-50/90">
                    <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Extension</TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Project</TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Monthly</TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Annual &amp; Free Months</TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Offer</TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Status</TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-10 text-slate-500">
                        Loading extension catalog...
                      </TableCell>
                    </TableRow>
                  ) : items.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-10 text-slate-500">
                        No extensions configured yet. Click &ldquo;Add Extension&rdquo; to create one.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedItems.map((item) => (
                      <TableRow key={item.Extension_Id}>
                        <TableCell>
                          <div className="font-semibold text-slate-900">{item.Component_Name}</div>
                          <div className="text-xs font-mono text-slate-400">
                            {item.Component_Key} · {item.Extension_Id}
                          </div>
                        </TableCell>
                        <TableCell>
                          {Array.isArray(item.Supported_Products) && item.Supported_Products.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {item.Supported_Products.map((sp) => (
                                <Badge
                                  key={sp.id}
                                  className="bg-[#e9dfff] text-[#34205e] border-purple-200 hover:bg-[#e9dfff] text-[11px]"
                                >
                                  {sp.Product_Name}
                                </Badge>
                              ))}
                            </div>
                          ) : (
                            <Badge variant="outline">{item.Product_Name || item.Project_Code}</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">
                            {formatCurrency(item.Pricing_Summary?.Effective_Monthly_Price ?? item.Monthly_Price, item.Currency_Code)}
                          </div>
                          {item.Pricing_Summary?.Offer_Active_Now && (
                            <div className="text-xs line-through text-slate-400">
                              {formatCurrency(item.Monthly_Price, item.Currency_Code)}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">
                            {formatCurrency(item.Pricing_Summary?.Effective_Annual_Price ?? item.Annual_Price, item.Currency_Code)}
                          </div>
                          {item.Annual_Free_Months > 0 && (
                            <Badge className="mt-1 bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-50 text-[11px] gap-1">
                              <Gift className="h-3 w-3" />
                              {item.Annual_Free_Months} mo free
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {item.Has_Offer ? (
                            <Badge className="bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-50 gap-1">
                              <Tag className="h-3 w-3" />
                              {item.Offer_Title || item.Offer_Type}
                            </Badge>
                          ) : (
                            <span className="text-xs text-slate-400">No Offer</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={
                              item.Is_Active
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                                : 'bg-slate-100 text-slate-600'
                            }
                          >
                            {item.Is_Active ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              title="View Play Store Overview"
                              onClick={() => setOverviewItem(item)}
                              className="text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="ghost" title="Edit Extension & Overview" onClick={() => openEdit(item)}>
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-rose-600 hover:text-rose-700"
                              onClick={() => setDeleteTarget(item)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-xs text-slate-500">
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
                      className={`h-7 min-w-7 px-2 rounded-md flex items-center justify-center font-semibold cursor-pointer transition-colors ${p === safePage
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
              <div className="flex items-center gap-2.5">
                <span>
                  Showing <span className="font-semibold text-slate-800">{startRow}–{endRow}</span> of{' '}
                  <span className="font-semibold text-slate-800">{items.length}</span> extensions
                </span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="h-7 px-2 rounded-md border border-slate-200 bg-white font-semibold text-slate-700 cursor-pointer"
                >
                  <option value={8}>8 per page</option>
                  <option value={10}>10 per page</option>
                  <option value={20}>20 per page</option>
                  <option value={50}>50 per page</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card className="rounded-xl border-slate-200/80">
              <CardContent className="pt-4">
                <div className="text-xs text-slate-500 font-medium">Average Rating</div>
                <div className="text-2xl font-extrabold mt-1 flex items-center gap-1.5">
                  <span>{reviewSummary.average_rating.toFixed(1)}</span>
                  <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                </div>
              </CardContent>
            </Card>
            <Card className="rounded-xl border-slate-200/80">
              <CardContent className="pt-4">
                <div className="text-xs text-slate-500 font-medium">Total Verified Reviews</div>
                <div className="text-2xl font-extrabold mt-1">{reviewSummary.total_reviews}</div>
              </CardContent>
            </Card>
            <Card className="rounded-xl border-slate-200/80">
              <CardContent className="pt-4">
                <div className="text-xs text-slate-500 font-medium">5-Star Reviews</div>
                <div className="text-2xl font-extrabold mt-1 text-emerald-600">{reviewSummary.breakdown['5'] || 0}</div>
              </CardContent>
            </Card>
            <Card className="rounded-xl border-slate-200/80">
              <CardContent className="pt-4">
                <div className="text-xs text-slate-500 font-medium">1–3 Star Reviews</div>
                <div className="text-2xl font-extrabold mt-1 text-amber-600">
                  {(reviewSummary.breakdown['3'] || 0) + (reviewSummary.breakdown['2'] || 0) + (reviewSummary.breakdown['1'] || 0)}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="rounded-xl border-slate-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-bold">Tenant Extension Reviews</CardTitle>
              <Button variant="outline" size="sm" onClick={loadReviews} disabled={reviewsLoading} className="h-8 text-xs">
                <RefreshCw className={`h-3.5 w-3.5 mr-1 ${reviewsLoading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
            </CardHeader>
            <CardContent>
              <div className="rounded-xl border border-slate-200 overflow-x-auto bg-white">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow>
                      <TableHead className="text-[11px] font-semibold uppercase text-slate-500">Extension</TableHead>
                      <TableHead className="text-[11px] font-semibold uppercase text-slate-500">Tenant &amp; Reviewer</TableHead>
                      <TableHead className="text-[11px] font-semibold uppercase text-slate-500">Rating</TableHead>
                      <TableHead className="text-[11px] font-semibold uppercase text-slate-500">Review</TableHead>
                      <TableHead className="text-[11px] font-semibold uppercase text-slate-500">Helpful</TableHead>
                      <TableHead className="text-[11px] font-semibold uppercase text-slate-500 text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reviewsLoading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-xs text-slate-500">
                          Loading tenant reviews...
                        </TableCell>
                      </TableRow>
                    ) : reviews.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-xs text-slate-500">
                          No verified reviews submitted yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      reviews.map((rev) => (
                        <TableRow key={rev.id}>
                          <TableCell>
                            <div className="font-semibold text-xs text-slate-900">{rev.Component_Name || rev.Component_Key}</div>
                            <div className="text-[11px] font-mono text-slate-400">{rev.Project_Code} · {rev.Review_Id}</div>
                          </TableCell>
                          <TableCell>
                            <div className="text-xs font-medium text-slate-800">{rev.Reviewer_Name}</div>
                            <div className="text-[11px] text-slate-500">{rev.Tenant_Slug} · {rev.Device_Type}</div>
                          </TableCell>
                          <TableCell>
                            <div className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                              <span>{rev.Rating}</span>
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            </div>
                          </TableCell>
                          <TableCell className="max-w-xs text-xs text-slate-600">{rev.Review_Text}</TableCell>
                          <TableCell className="text-xs text-slate-500">
                            Yes: {rev.Helpful_Yes} / No: {rev.Helpful_No}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={async () => {
                                await deleteExtensionReview(rev.id);
                                toast.success('Review removed');
                                loadReviews();
                              }}
                              className="h-8 w-8 p-0 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent
          showCloseButton={false}
          className="max-w-4xl max-h-[90vh] overflow-y-auto p-0 gap-0 border-purple-200/80"
        >
          <DialogHeader className="relative px-6 py-4 bg-gradient-to-r from-purple-50 via-indigo-50/80 to-sky-50/70 border-b border-purple-100 rounded-t-xl">
            <button
              type="button"
              aria-label="Close"
              onClick={() => setIsFormOpen(false)}
              className="absolute top-4 right-4 h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex flex-wrap items-center justify-between gap-3 pr-12">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#6222cc] to-indigo-600 text-white shadow-sm flex items-center justify-center shrink-0">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <DialogTitle className="text-slate-900 text-base font-bold">
                    {editingItem ? 'Edit Extension Component' : 'Add Project Extension Component'}
                  </DialogTitle>
                  <DialogDescription className="text-slate-500 text-xs">
                    Configure pricing, offers, Play Store overview content &amp; screenshots, and preview live.
                  </DialogDescription>
                </div>
              </div>
              <div className="inline-flex rounded-lg bg-white border border-purple-200/80 p-0.5 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setFormMode('edit')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                    formMode === 'edit'
                      ? 'bg-[#6222cc] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Configure Details
                </button>
                <button
                  type="button"
                  onClick={() => setFormMode('preview')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer inline-flex items-center gap-1 transition-all ${
                    formMode === 'preview'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-emerald-700'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" /> Live Play Store Preview
                </button>
              </div>
            </div>
          </DialogHeader>

          <div className="p-6">

            {formMode === 'preview' ? (
              <div className="py-2">
                <SuperAdminPlayStoreOverview
                  data={{
                    Extension_Id: editingItem?.Extension_Id,
                    Project_Code: form.Project_Code,
                    Component_Key: form.Component_Key || 'preview-module',
                    Component_Name: form.Component_Name || 'Untitled Extension',
                    Category: form.Category,
                    Route_Path: form.Route_Path,
                    Description: form.Description,
                    Publisher_Name: form.Publisher_Name,
                    Icon_Url: form.Icon_Url,
                    Hero_Banner_Url: form.Hero_Banner_Url,
                    Tagline: form.Tagline,
                    Overview_Content: form.Overview_Content,
                    Feature_Tags: form.Feature_Tags_Text.split(',').map((s) => s.trim()).filter(Boolean),
                    Whats_New: form.Whats_New_Text.split('\n').map((s) => s.trim()).filter(Boolean),
                    Screenshots: form.Screenshots,
                    Version: form.Version,
                    Verified_Badge_Text: form.Verified_Badge_Text,
                    Support_Email: form.Support_Email,
                    Support_Url: form.Support_Url,
                    Module_Requirements: form.Module_Requirements_Text.split('\n').map((s) => s.trim()).filter(Boolean),
                    Data_Safety_Items: form.Data_Safety_Text.split('\n').map((s) => s.trim()).filter(Boolean),
                    Monthly_Price: livePreview.effMonthly,
                    Annual_Price: livePreview.effAnnual,
                    Annual_Free_Months: livePreview.freeMonths,
                    Currency_Code: form.Currency_Code,
                    Tax_Percentage: Number(form.Tax_Percentage || 18),
                    Has_Offer: form.Has_Offer,
                    Offer_Title: form.Offer_Title,
                  }}
                />
              </div>
            ) : (
              <div className="space-y-4">
                {/* Section 1: Core Details & Supported Products */}
                <div className="rounded-xl border border-purple-200/80 bg-gradient-to-br from-purple-50/50 via-white to-indigo-50/40 p-4 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <span className="h-6 w-6 rounded-lg bg-[#6222cc]/10 text-[#6222cc] flex items-center justify-center">
                      <Tag className="h-3.5 w-3.5" />
                    </span>
                    <span>Extension Details &amp; Supported Products</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Component Key</Label>
                      <Input
                        value={form.Component_Key}
                        onChange={(e) => setForm((f) => ({ ...f, Component_Key: e.target.value }))}
                        placeholder="e.g. call-management"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label>Component Name</Label>
                      <Input
                        value={form.Component_Name}
                        onChange={(e) => setForm((f) => ({ ...f, Component_Name: e.target.value }))}
                        placeholder="e.g. Call Management"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label>Category</Label>
                      <Input
                        value={form.Category}
                        onChange={(e) => setForm((f) => ({ ...f, Category: e.target.value }))}
                        placeholder="e.g. Communication"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label>CRM Route Path (optional)</Label>
                      <Input
                        value={form.Route_Path}
                        onChange={(e) => setForm((f) => ({ ...f, Route_Path: e.target.value }))}
                        placeholder="e.g. /call-management/call-lists or /chats"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <Label>Supported Product *</Label>
                      <Select
                        value={form.Product_Ids[0] ? String(form.Product_Ids[0]) : ''}
                        onValueChange={(v) =>
                          setForm((f) => ({ ...f, Product_Ids: v ? [Number(v)] : [] }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a product...">
                            {form.Product_Ids[0]
                              ? products.find((p) => p.id === form.Product_Ids[0])?.label ||
                              editingItem?.Supported_Products?.find((p) => p.id === form.Product_Ids[0])?.Product_Name ||
                              `Product #${form.Product_Ids[0]}`
                              : undefined}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {form.Product_Ids[0] &&
                            !products.some((p) => p.id === form.Product_Ids[0]) && (
                              <SelectItem value={String(form.Product_Ids[0])}>
                                {editingItem?.Supported_Products?.find((p) => p.id === form.Product_Ids[0])?.Product_Name ||
                                  `Product #${form.Product_Ids[0]}`}
                              </SelectItem>
                            )}
                          {products.map((p) => (
                            <SelectItem key={p.id} value={String(p.id)}>
                              {p.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {editingItem?.Project_Code && form.Product_Ids.length === 0 && (
                        <p className="text-[11px] text-slate-500">
                          Legacy Project Code: <span className="font-mono font-semibold">{editingItem.Project_Code}</span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <Label>Description</Label>
                      <Textarea
                        rows={2}
                        value={form.Description}
                        onChange={(e) => setForm((f) => ({ ...f, Description: e.target.value }))}
                        className="bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Pricing, Plans & Offers */}
                <div className="rounded-xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/50 via-white to-teal-50/40 p-4 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <span className="h-6 w-6 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <CreditCard className="h-3.5 w-3.5" />
                    </span>
                    <span>Pricing, Free Months &amp; Promotional Offers</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    <div className="space-y-1.5">
                      <Label>Monthly Price</Label>
                      <Input
                        type="number"
                        value={form.Monthly_Price}
                        onChange={(e) => setForm((f) => ({ ...f, Monthly_Price: e.target.value, Annual_Price: '' }))}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label>Annual Free Months</Label>
                      <Input
                        type="number"
                        min={0}
                        max={11}
                        value={form.Annual_Free_Months}
                        onChange={(e) => setForm((f) => ({ ...f, Annual_Free_Months: e.target.value, Annual_Price: '' }))}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label>Annual Price (leave 0/blank to auto-calculate)</Label>
                      <Input
                        type="number"
                        value={form.Annual_Price}
                        onChange={(e) => setForm((f) => ({ ...f, Annual_Price: e.target.value }))}
                        placeholder={`Auto: ${livePreview.monthly * (12 - livePreview.freeMonths)}`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1.5">
                        <Label>Currency</Label>
                        <Select
                          value={form.Currency_Code}
                          onValueChange={(v) => setForm((f) => ({ ...f, Currency_Code: v || 'INR' }))}
                        >
                          <SelectTrigger>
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
                        <Label>Tax % {productTaxOptions.length > 0 ? '(Tax Master)' : ''}</Label>
                        {taxOptionsLoading ? (
                          <Input disabled value="Loading product tax..." />
                        ) : productTaxOptions.length > 0 ? (
                          <Select
                            value={String(Number(form.Tax_Percentage || 0))}
                            onValueChange={(v) => setForm((f) => ({ ...f, Tax_Percentage: v || '0' }))}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select Tax..." />
                            </SelectTrigger>
                            <SelectContent>
                              {!productTaxOptions.some(
                                (opt) => Number(opt.rate) === Number(form.Tax_Percentage || 0)
                              ) && (
                                <SelectItem value={String(Number(form.Tax_Percentage || 0))}>
                                  {Number(form.Tax_Percentage || 0)}% (Saved)
                                </SelectItem>
                              )}
                              {productTaxOptions.map((opt) => (
                                <SelectItem
                                  key={`${opt.mapping_id}-${opt.rate_id}`}
                                  value={String(Number(opt.rate))}
                                >
                                  {opt.tax_name} — {opt.rate}% ({opt.mapping_name})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <>
                            <Input
                              type="number"
                              value={form.Tax_Percentage}
                              onChange={(e) => setForm((f) => ({ ...f, Tax_Percentage: e.target.value }))}
                            />
                            {selectedProductId && (
                              <p className="text-[10px] text-slate-500">
                                No Product Tax Mapping in Tax Master — enter manually.
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <div className="md:col-span-2 flex flex-wrap items-center gap-6 pt-2">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="is-free"
                          checked={form.Is_Free}
                          onCheckedChange={(v) => setForm((f) => ({ ...f, Is_Free: Boolean(v) }))}
                        />
                        <Label htmlFor="is-free" className="cursor-pointer font-semibold text-emerald-700 dark:text-emerald-400">
                          Free Extension (All tenants access without purchase)
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="is-active"
                          checked={form.Is_Active}
                          onCheckedChange={(v) => setForm((f) => ({ ...f, Is_Active: Boolean(v) }))}
                        />
                        <Label htmlFor="is-active" className="cursor-pointer font-medium">
                          Active (visible in CRM)
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="has-offer"
                          checked={form.Has_Offer}
                          onCheckedChange={(v) => setForm((f) => ({ ...f, Has_Offer: Boolean(v) }))}
                        />
                        <Label htmlFor="has-offer" className="cursor-pointer font-medium">
                          Enable Promotional Offer
                        </Label>
                      </div>
                    </div>

                    {form.Has_Offer && (
                      <>
                        <div className="space-y-1.5">
                          <Label>Offer Title</Label>
                          <Input
                            value={form.Offer_Title}
                            onChange={(e) => setForm((f) => ({ ...f, Offer_Title: e.target.value }))}
                            placeholder="e.g. Launch 20% Off"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Offer Type</Label>
                          <Select
                            value={form.Offer_Type}
                            onValueChange={(v: any) => setForm((f) => ({ ...f, Offer_Type: v }))}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="PERCENTAGE">Percentage Discount</SelectItem>
                              <SelectItem value="FLAT">Flat Discount</SelectItem>
                              <SelectItem value="FREE_MONTHS">Free Months</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        {form.Offer_Type === 'PERCENTAGE' && (
                          <div className="space-y-1.5">
                            <Label>Discount %</Label>
                            <Input
                              type="number"
                              value={form.Offer_Discount_Percentage}
                              onChange={(e) => setForm((f) => ({ ...f, Offer_Discount_Percentage: e.target.value }))}
                            />
                          </div>
                        )}
                        {form.Offer_Type === 'FLAT' && (
                          <div className="space-y-1.5">
                            <Label>Flat Discount Amount</Label>
                            <Input
                              type="number"
                              value={form.Offer_Discount_Amount}
                              onChange={(e) => setForm((f) => ({ ...f, Offer_Discount_Amount: e.target.value }))}
                            />
                          </div>
                        )}
                        <div className="space-y-1.5">
                          <Label>Valid From</Label>
                          <Input
                            type="date"
                            value={form.Offer_Valid_From}
                            onChange={(e) => setForm((f) => ({ ...f, Offer_Valid_From: e.target.value }))}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Valid Until</Label>
                          <Input
                            type="date"
                            value={form.Offer_Valid_Until}
                            onChange={(e) => setForm((f) => ({ ...f, Offer_Valid_Until: e.target.value }))}
                          />
                        </div>
                      </>
                    )}

                    {/* Play Store Overview Content & Media */}
                  </div>
                </div>

                <div className="rounded-xl border border-sky-200/80 bg-gradient-to-br from-sky-50/50 via-white to-indigo-50/40 p-4 space-y-4">
                  <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
                      <ImagePlus className="h-3.5 w-3.5" />
                    </span>
                    <span>Play Store Overview Content &amp; Media</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Publisher Name</Label>
                      <Input
                        value={form.Publisher_Name}
                        onChange={(e) => setForm((f) => ({ ...f, Publisher_Name: e.target.value }))}
                        placeholder="Foyer CRM Core"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Short Tagline</Label>
                      <Input
                        value={form.Tagline}
                        onChange={(e) => setForm((f) => ({ ...f, Tagline: e.target.value }))}
                        placeholder="Short Play Store hero tagline..."
                      />
                    </div>
                    <div className="space-y-1.5 md:col-span-2">
                      <Label>About this Extension (Overview Content)</Label>
                      <Textarea
                        rows={3}
                        value={form.Overview_Content}
                        onChange={(e) => setForm((f) => ({ ...f, Overview_Content: e.target.value }))}
                        placeholder="Detailed description displayed in About this extension..."
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label>App Icon (Image)</Label>
                      <div className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 bg-slate-50/50 dark:bg-slate-900/50">
                        {form.Icon_Url ? (
                          <img
                            src={form.Icon_Url}
                            alt="App Icon"
                            className="h-9 w-9 rounded-md object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="h-9 w-9 rounded-md bg-slate-200/70 dark:bg-slate-800 flex items-center justify-center text-[10px] text-slate-500 shrink-0">
                            None
                          </div>
                        )}
                        <div className="flex-1 min-w-0 text-xs text-slate-500 truncate">
                          {form.Icon_Url ? 'Icon image uploaded' : 'Select an icon image file'}
                        </div>
                        <label className="inline-flex items-center px-3 h-8 rounded-md border bg-white dark:bg-slate-900 text-xs font-semibold cursor-pointer hover:bg-slate-50 shrink-0">
                          <Upload className="h-3.5 w-3.5 mr-1" /> {form.Icon_Url ? 'Replace' : 'Choose Image'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setUploadingMedia(true);
                              try {
                                const b64 = await fileToBase64(file);
                                setForm((f) => ({ ...f, Icon_Url: b64 }));
                                toast.success('Icon selected');
                              } catch (err: any) {
                                toast.error(err?.message || 'Failed to read file');
                              } finally {
                                setUploadingMedia(false);
                              }
                            }}
                          />
                        </label>
                        {form.Icon_Url && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-rose-500"
                            onClick={() => setForm((f) => ({ ...f, Icon_Url: '' }))}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label>Hero Banner (Image / Video)</Label>
                      <div className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 bg-slate-50/50 dark:bg-slate-900/50">
                        {form.Hero_Banner_Url ? (
                          (form.Hero_Banner_Url.startsWith('data:video/') || /\.(mp4|webm|mov|m4v|ogg)(\?|$)/i.test(form.Hero_Banner_Url)) ? (
                            <video
                              src={form.Hero_Banner_Url}
                              muted
                              playsInline
                              className="h-9 w-14 rounded-md object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <img
                              src={form.Hero_Banner_Url}
                              alt="Hero Banner"
                              className="h-9 w-14 rounded-md object-cover border border-slate-200 shrink-0"
                            />
                          )
                        ) : (
                          <div className="h-9 w-14 rounded-md bg-slate-200/70 dark:bg-slate-800 flex items-center justify-center text-[10px] text-slate-500 shrink-0">
                            None
                          </div>
                        )}
                        <div className="flex-1 min-w-0 text-xs text-slate-500 truncate">
                          {form.Hero_Banner_Url ? 'Banner media uploaded' : 'Select image or video file'}
                        </div>
                        <label className="inline-flex items-center px-3 h-8 rounded-md border bg-white dark:bg-slate-900 text-xs font-semibold cursor-pointer hover:bg-slate-50 shrink-0">
                          <Upload className="h-3.5 w-3.5 mr-1" /> {form.Hero_Banner_Url ? 'Replace' : 'Choose File'}
                          <input
                            type="file"
                            accept="image/*,video/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setUploadingMedia(true);
                              try {
                                const b64 = await fileToBase64(file);
                                setForm((f) => ({ ...f, Hero_Banner_Url: b64 }));
                                toast.success('Hero banner selected');
                              } catch (err: any) {
                                toast.error(err?.message || 'Failed to read file');
                              } finally {
                                setUploadingMedia(false);
                              }
                            }}
                          />
                        </label>
                        {form.Hero_Banner_Url && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-rose-500"
                            onClick={() => setForm((f) => ({ ...f, Hero_Banner_Url: '' }))}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label>Feature Tags (comma separated)</Label>
                      <Input
                        value={form.Feature_Tags_Text}
                        onChange={(e) => setForm((f) => ({ ...f, Feature_Tags_Text: e.target.value }))}
                        placeholder="Broadcasts, Templates, Analytics"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>What&apos;s New Highlights (one per line)</Label>
                      <Textarea
                        rows={2}
                        value={form.Whats_New_Text}
                        onChange={(e) => setForm((f) => ({ ...f, Whats_New_Text: e.target.value }))}
                        placeholder="Bulk messaging&#10;Real-time analytics"
                      />
                    </div>

                    <div className="md:col-span-2 space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>Screenshots (Images) ({form.Screenshots.length})</Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              Screenshots: [...f.Screenshots, { title: '', caption: '', image_url: '' }],
                            }))
                          }
                          className="h-7 text-xs"
                        >
                          <Plus className="h-3 w-3 mr-1" /> Add Screenshot
                        </Button>
                      </div>
                      {form.Screenshots.map((sc, idx) => (
                        <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center border rounded-lg p-2 bg-slate-50/70">
                          <Input
                            className="sm:col-span-3 h-8 text-xs"
                            placeholder="Title"
                            value={sc.title || ''}
                            onChange={(e) =>
                              setForm((f) => ({
                                ...f,
                                Screenshots: f.Screenshots.map((s, i) => (i === idx ? { ...s, title: e.target.value } : s)),
                              }))
                            }
                          />
                          <Input
                            className="sm:col-span-3 h-8 text-xs"
                            placeholder="Caption"
                            value={sc.caption || ''}
                            onChange={(e) =>
                              setForm((f) => ({
                                ...f,
                                Screenshots: f.Screenshots.map((s, i) => (i === idx ? { ...s, caption: e.target.value } : s)),
                              }))
                            }
                          />
                          <div className="sm:col-span-4 flex items-center gap-2">
                            {sc.image_url ? (
                              <img
                                src={sc.image_url}
                                alt={sc.title || `Screenshot ${idx + 1}`}
                                className="h-8 w-12 rounded object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <div className="h-8 w-12 rounded bg-slate-200/70 flex items-center justify-center text-[10px] text-slate-500 shrink-0">
                                None
                              </div>
                            )}
                            <span className="text-[11px] text-slate-500 truncate">
                              {sc.image_url ? 'Image uploaded' : 'No file selected'}
                            </span>
                          </div>
                          <div className="sm:col-span-2 flex items-center justify-end gap-1">
                            <label className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md border bg-white text-[11px] font-semibold cursor-pointer hover:bg-slate-50">
                              <Upload className="h-3 w-3" /> {sc.image_url ? 'Replace' : 'Choose'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  setUploadingMedia(true);
                                  try {
                                    const b64 = await fileToBase64(file);
                                    setForm((f) => ({
                                      ...f,
                                      Screenshots: f.Screenshots.map((s, i) => (i === idx ? { ...s, image_url: b64 } : s)),
                                    }));
                                    toast.success('Screenshot selected');
                                  } catch (err: any) {
                                    toast.error(err?.message || 'Failed to read file');
                                  } finally {
                                    setUploadingMedia(false);
                                  }
                                }}
                              />
                            </label>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setForm((f) => ({
                                  ...f,
                                  Screenshots: f.Screenshots.filter((_, i) => i !== idx),
                                }))
                              }
                              className="h-8 w-8 p-0 text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Module Specifications, Data Safety & Support */}
                <div className="rounded-xl border border-amber-200/80 bg-gradient-to-br from-amber-50/50 via-white to-orange-50/40 p-4 space-y-3">
                  <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                      <Gift className="h-3.5 w-3.5" />
                    </span>
                    <span>Module Specifications, Data Safety &amp; Support</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Version</Label>
                      <Input
                        value={form.Version}
                        onChange={(e) => setForm((f) => ({ ...f, Version: e.target.value }))}
                        placeholder="v1.0.0"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Verified Badge Text</Label>
                      <Input
                        value={form.Verified_Badge_Text}
                        onChange={(e) => setForm((f) => ({ ...f, Verified_Badge_Text: e.target.value }))}
                        placeholder="Verified for Education CRM"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Support Email</Label>
                      <Input
                        value={form.Support_Email}
                        onChange={(e) => setForm((f) => ({ ...f, Support_Email: e.target.value }))}
                        placeholder="support@foyertech.com"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Support / Docs URL</Label>
                      <Input
                        value={form.Support_Url}
                        onChange={(e) => setForm((f) => ({ ...f, Support_Url: e.target.value }))}
                        placeholder="https://docs.foyertech.com/..."
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Module Requirements (one per line)</Label>
                      <Textarea
                        rows={3}
                        value={form.Module_Requirements_Text}
                        onChange={(e) => setForm((f) => ({ ...f, Module_Requirements_Text: e.target.value }))}
                        placeholder="Active Education CRM tenant&#10;Admin role approval enabled"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Data Safety Points (one per line)</Label>
                      <Textarea
                        rows={3}
                        value={form.Data_Safety_Text}
                        onChange={(e) => setForm((f) => ({ ...f, Data_Safety_Text: e.target.value }))}
                        placeholder="No cross-tenant data sharing&#10;Encrypted in transit"
                      />
                    </div>
                  </div>
                </div>

                {/* Live Pricing Preview */}
                <div className="rounded-xl bg-gradient-to-r from-[#6222cc]/10 via-indigo-50 to-emerald-50 border border-purple-200 p-4 text-xs space-y-2">
                  <div className="font-bold text-[#6222cc] flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-[#6222cc]" />
                    Live Pricing Preview (excl. tax)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-center justify-between rounded-lg bg-white/80 border border-purple-100 px-3 py-2">
                      <span className="text-slate-600 font-medium">Effective Monthly</span>
                      <span className="font-extrabold text-[#6222cc] text-sm">{formatCurrency(livePreview.effMonthly, form.Currency_Code)}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-white/80 border border-emerald-100 px-3 py-2">
                      <span className="text-slate-600 font-medium">Effective Annual ({12 - livePreview.freeMonths} billed + {livePreview.freeMonths} free)</span>
                      <span className="font-extrabold text-emerald-700 text-sm">{formatCurrency(livePreview.effAnnual, form.Currency_Code)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 rounded-b-lg">
            <Button variant="outline" onClick={() => setIsFormOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving || uploadingMedia}
              className="bg-[#6222cc] hover:bg-[#521cb0] text-white"
            >
              {saving ? 'Saving...' : uploadingMedia ? 'Uploading...' : 'Save Extension'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Play Store Overview Modal */}
      <Dialog open={!!overviewItem} onOpenChange={(o) => !o && setOverviewItem(null)}>
        <DialogContent
          showCloseButton={false}
          className="max-w-5xl max-h-[90vh] overflow-y-auto p-0 gap-0 border-purple-200/80"
        >
          <DialogHeader className="relative px-6 py-4 bg-gradient-to-r from-purple-50 via-indigo-50/80 to-sky-50/70 border-b border-purple-100 rounded-t-xl">
            <button
              type="button"
              aria-label="Close"
              onClick={() => setOverviewItem(null)}
              className="absolute top-4 right-4 h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-3 pr-12">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#6222cc] to-indigo-600 text-white shadow-sm flex items-center justify-center shrink-0">
                  <Eye className="h-5 w-5" />
                </div>
                <div>
                  <DialogTitle className="text-slate-900 text-base font-bold">
                    {overviewItem?.Component_Name} — Play Store Overview
                  </DialogTitle>
                  <DialogDescription className="text-slate-500 text-xs">
                    Live preview of the extension overview page, screenshots, pricing, and tenant reviews.
                  </DialogDescription>
                </div>
            </div>
          </DialogHeader>
          <div className="p-6">
            {overviewItem && (
              <SuperAdminPlayStoreOverview
                data={{
                  Extension_Id: overviewItem.Extension_Id,
                  Project_Code: overviewItem.Project_Code,
                  Component_Key: overviewItem.Component_Key,
                  Component_Name: overviewItem.Component_Name,
                  Category: overviewItem.Category,
                  Route_Path: overviewItem.Route_Path,
                  Description: overviewItem.Description,
                  Publisher_Name: overviewItem.Publisher_Name,
                  Icon_Url: overviewItem.Icon_Url,
                  Hero_Banner_Url: overviewItem.Hero_Banner_Url,
                  Tagline: overviewItem.Tagline,
                  Overview_Content: overviewItem.Overview_Content,
                  Feature_Tags: overviewItem.Feature_Tags,
                  Whats_New: overviewItem.Whats_New,
                  Screenshots: overviewItem.Screenshots,
                  Version: overviewItem.Version,
                  Verified_Badge_Text: overviewItem.Verified_Badge_Text,
                  Support_Email: overviewItem.Support_Email,
                  Support_Url: overviewItem.Support_Url,
                  Module_Requirements: overviewItem.Module_Requirements,
                  Data_Safety_Items: overviewItem.Data_Safety_Items,
                  Monthly_Price: Number(overviewItem.Pricing_Summary?.Effective_Monthly_Price ?? overviewItem.Monthly_Price ?? 0),
                  Annual_Price: Number(overviewItem.Pricing_Summary?.Effective_Annual_Price ?? overviewItem.Annual_Price ?? 0),
                  Annual_Free_Months: overviewItem.Annual_Free_Months,
                  Currency_Code: overviewItem.Currency_Code,
                  Tax_Percentage: Number(overviewItem.Tax_Percentage ?? 18),
                  Has_Offer: overviewItem.Has_Offer,
                  Offer_Title: overviewItem.Offer_Title,
                }}
              />
            )}
          </div>
          <DialogFooter className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 rounded-b-lg">
            {overviewItem && (
              <Button
                variant="outline"
                onClick={() => {
                  const target = overviewItem;
                  setOverviewItem(null);
                  openEdit(target);
                }}
                className="border-purple-200 text-[#6222cc] hover:bg-purple-50"
              >
                <Edit2 className="h-3.5 w-3.5 mr-1.5" /> Edit Overview &amp; Pricing
              </Button>
            )}
            <Button
              onClick={() => setOverviewItem(null)}
              className="bg-[#6222cc] hover:bg-[#521cb0] text-white"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Extension Component"
        description={`Are you sure you want to delete ${deleteTarget?.Component_Name}?`}
      />
    </div>
  );
}
