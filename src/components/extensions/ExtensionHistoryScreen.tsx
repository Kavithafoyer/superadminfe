'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  History,
  Layers,
  Plus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { Textarea } from '@/components/ui/textarea';
import {
  ExtensionPriceHistoryRecord,
  listExtensionPriceHistory,
  listProjectExtensions,
  logExtensionPriceChange,
  ProjectExtensionComponentRecord,
} from '@/service/api/extensionService';
import { useGetProductMasterListWithoutPaginationQuery } from '@/service/api/productAdminAccessApi';

type BillingTab = 'MONTHLY' | 'ANNUAL';

interface PricePoint {
  dateLabel: string;
  price: number;
}

interface NormalizedChangeRow {
  id: string;
  effectiveDate: string;
  isoDate: string;
  previousPrice: number;
  newPrice: number;
  changeAmount: number;
  changePercentage: number;
  reason: string;
  changedBy: string;
}

function symFor(currency = 'INR') {
  if (currency === 'USD') return '$';
  if (currency === 'EUR') return '€';
  return '₹';
}

function formatMoney(val: number, currency = 'INR') {
  return `${symFor(currency)}${Number(val || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`;
}

function formatShortDate(raw?: string | null) {
  if (!raw) return '—';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatAxisDate(raw?: string | null) {
  if (!raw) return '—';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

export function ExtensionHistoryScreen() {
  const [extensions, setExtensions] = useState<ProjectExtensionComponentRecord[]>([]);
  const [historyRecords, setHistoryRecords] = useState<ExtensionPriceHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [billingTab, setBillingTab] = useState<BillingTab>('MONTHLY');
  const [productFilter, setProductFilter] = useState('');
  const [selectedExtId, setSelectedExtId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Applied filter state for API
  const [appliedProductId, setAppliedProductId] = useState('');
  const [appliedFromDate, setAppliedFromDate] = useState('');
  const [appliedToDate, setAppliedToDate] = useState('');

  // Log Price Change modal
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [savingLog, setSavingLog] = useState(false);
  const [newMonthlyInput, setNewMonthlyInput] = useState('');
  const [newAnnualInput, setNewAnnualInput] = useState('');
  const [effectiveDateInput, setEffectiveDateInput] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [reasonInput, setReasonInput] = useState('');

  const { data: products = [] } = useGetProductMasterListWithoutPaginationQuery();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [extList, histRes] = await Promise.all([
        listProjectExtensions({
          Product_Id: appliedProductId || undefined,
        }),
        listExtensionPriceHistory({
          Product_Id: appliedProductId || undefined,
          From_Date: appliedFromDate || undefined,
          To_Date: appliedToDate || undefined,
        }),
      ]);
      const exts = Array.isArray(extList) ? extList : [];
      setExtensions(exts);
      setHistoryRecords(Array.isArray(histRes?.Data) ? histRes.Data : []);
      if (exts.length > 0) {
        setSelectedExtId((prev) =>
          prev && exts.some((e) => e.Extension_Id === prev) ? prev : exts[0].Extension_Id
        );
      } else {
        setSelectedExtId('');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load extension price history');
    } finally {
      setLoading(false);
    }
  }, [appliedProductId, appliedFromDate, appliedToDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedExtension = useMemo(
    () => extensions.find((e) => e.Extension_Id === selectedExtId) || extensions[0] || null,
    [extensions, selectedExtId]
  );

  // Build normalized price changes for the selected extension and billing cycle
  const selectedChanges: NormalizedChangeRow[] = useMemo(() => {
    if (!selectedExtension) return [];
    const matching = historyRecords
      .filter((r) => r.Extension_Id === selectedExtension.Extension_Id)
      .slice()
      .sort((a, b) => {
        const da = a.Effective_Date || a.Change_Date || '';
        const db = b.Effective_Date || b.Change_Date || '';
        return db.localeCompare(da) || b.id - a.id;
      });

    return matching
      .map((r) => {
        const prev =
          billingTab === 'MONTHLY' ? Number(r.Old_Monthly_Price || 0) : Number(r.Old_Annual_Price || 0);
        const next =
          billingTab === 'MONTHLY' ? Number(r.New_Monthly_Price || 0) : Number(r.New_Annual_Price || 0);
        const diff = Number((next - prev).toFixed(2));
        const pct = prev > 0 ? Number(((diff / prev) * 100).toFixed(1)) : next > 0 ? 100 : 0;
        const iso = r.Effective_Date || (r.Change_Date ? r.Change_Date.slice(0, 10) : '');
        return {
          id: String(r.id),
          effectiveDate: formatShortDate(iso),
          isoDate: iso,
          previousPrice: prev,
          newPrice: next,
          changeAmount: diff,
          changePercentage: pct,
          reason: r.Reason || 'Updated extension pricing configuration',
          changedBy: r.Changed_By_Name || 'Super Admin',
        };
      })
      .filter((row) => row.previousPrice !== row.newPrice || historyRecords.length > 0);
  }, [selectedExtension, historyRecords, billingTab]);

  // Global KPIs for the active billing tab
  const kpis = useMemo(() => {
    let total = 0;
    let increases = 0;
    let decreases = 0;
    let lastDate: string | null = null;
    for (const r of historyRecords) {
      const prev =
        billingTab === 'MONTHLY' ? Number(r.Old_Monthly_Price || 0) : Number(r.Old_Annual_Price || 0);
      const next =
        billingTab === 'MONTHLY' ? Number(r.New_Monthly_Price || 0) : Number(r.New_Annual_Price || 0);
      if (prev === next) continue;
      total += 1;
      if (next > prev) increases += 1;
      else if (next < prev) decreases += 1;
      const d = r.Effective_Date || (r.Change_Date ? r.Change_Date.slice(0, 10) : null);
      if (!lastDate && d) lastDate = d;
    }
    return {
      total,
      increases,
      decreases,
      lastChange: lastDate ? formatShortDate(lastDate) : '—',
    };
  }, [historyRecords, billingTab]);

  const currentPrice = useMemo(() => {
    if (!selectedExtension) return 0;
    if (selectedExtension.Is_Free) return 0;
    return billingTab === 'MONTHLY'
      ? Number(selectedExtension.Monthly_Price || 0)
      : Number(selectedExtension.Annual_Price || 0);
  }, [selectedExtension, billingTab]);

  const initialPrice = useMemo(() => {
    if (selectedChanges.length > 0) {
      return selectedChanges[selectedChanges.length - 1].previousPrice;
    }
    return currentPrice;
  }, [selectedChanges, currentPrice]);

  const lastUpdatedLabel = useMemo(() => {
    if (selectedChanges.length > 0) return selectedChanges[0].effectiveDate;
    return formatShortDate(selectedExtension?.Updated_Date || selectedExtension?.Created_Date);
  }, [selectedChanges, selectedExtension]);

  // Build chronological step points for the SVG Step Chart
  const chartModel = useMemo(() => {
    const chrono = selectedChanges
      .slice()
      .filter((c) => c.previousPrice !== c.newPrice)
      .reverse();

    const points: PricePoint[] = [];
    if (chrono.length === 0) {
      const baseDate = formatAxisDate(
        selectedExtension?.Created_Date || selectedExtension?.Updated_Date || new Date().toISOString()
      );
      points.push({ dateLabel: baseDate, price: currentPrice });
      points.push({ dateLabel: 'Current', price: currentPrice });
    } else {
      points.push({
        dateLabel: 'Initial',
        price: chrono[0].previousPrice,
      });
      chrono.forEach((c) => {
        points.push({
          dateLabel: formatAxisDate(c.isoDate),
          price: c.newPrice,
        });
      });
    }

    const prices = points.map((p) => p.price);
    const minRaw = Math.min(...prices);
    const maxRaw = Math.max(...prices);
    const pad = maxRaw === minRaw ? Math.max(100, Math.round(maxRaw * 0.2)) : (maxRaw - minRaw) * 0.2;
    const minY = Math.max(0, Math.floor((minRaw - pad) / 50) * 50);
    const maxY = Math.max(minY + 100, Math.ceil((maxRaw + pad) / 50) * 50);
    const spanY = maxY - minY || 1;

    const svgW = 600;
    const svgH = 180;
    const leftX = 36;
    const rightX = 564;
    const topY = 20;
    const bottomY = 165;
    const plotH = bottomY - topY;
    const stepW = points.length > 1 ? (rightX - leftX) / (points.length - 1) : 0;

    const coords = points.map((pt, idx) => {
      const x = points.length === 1 ? leftX : Math.round(leftX + idx * stepW);
      const y = Math.round(bottomY - ((pt.price - minY) / spanY) * plotH);
      return { ...pt, x, y };
    });

    // Step path: horizontal first then vertical step
    let strokePath = '';
    if (coords.length > 0) {
      strokePath = `M ${coords[0].x},${coords[0].y}`;
      for (let i = 1; i < coords.length; i++) {
        strokePath += ` L ${coords[i].x},${coords[i - 1].y} L ${coords[i].x},${coords[i].y}`;
      }
      strokePath += ` L ${rightX + 20},${coords[coords.length - 1].y}`;
    }
    const fillPath =
      coords.length > 0
        ? `${strokePath} L ${rightX + 20},${bottomY} L ${coords[0].x},${bottomY} Z`
        : '';

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxY - t * spanY));

    return { coords, strokePath, fillPath, yTicks };
  }, [selectedChanges, selectedExtension, currentPrice]);

  const handleApplyFilter = () => {
    setAppliedProductId(productFilter);
    setAppliedFromDate(fromDate);
    setAppliedToDate(toDate);
  };

  const handleResetFilter = () => {
    setProductFilter('');
    setFromDate('');
    setToDate('');
    setAppliedProductId('');
    setAppliedFromDate('');
    setAppliedToDate('');
  };

  const openLogModal = () => {
    if (!selectedExtension) return;
    setNewMonthlyInput(String(selectedExtension.Monthly_Price ?? 0));
    setNewAnnualInput(String(selectedExtension.Annual_Price ?? 0));
    setReasonInput('');
    setIsLogModalOpen(true);
  };

  const handleSavePriceLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExtension) return;
    setSavingLog(true);
    try {
      await logExtensionPriceChange({
        Extension_Id: selectedExtension.Extension_Id,
        New_Monthly_Price: Number(newMonthlyInput || 0),
        New_Annual_Price: Number(newAnnualInput || 0),
        Effective_Date: effectiveDateInput || undefined,
        Reason: reasonInput.trim() || 'Manual price revision',
      });
      toast.success('Price change logged');
      setIsLogModalOpen(false);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to log price change');
    } finally {
      setSavingLog(false);
    }
  };

  const currency = selectedExtension?.Currency_Code || 'INR';
  const productLabel =
    (selectedExtension?.Supported_Products &&
      selectedExtension.Supported_Products.map((p) => p.Product_Name).join(', ')) ||
    selectedExtension?.Product_Name ||
    selectedExtension?.Project_Code ||
    '—';

  return (
    <div className="flex flex-col gap-5 w-full p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mb-1">
            <span>Extension Marketplace</span>
            <span className="text-slate-400">&rsaquo;</span>
            <span className="text-slate-800 dark:text-slate-200 font-bold">Extension History</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Extension Price History
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            View and track all monthly &amp; yearly price changes for extensions with effective dates and change details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            onClick={loadData}
            disabled={loading}
            className="gap-2 rounded-lg text-xs sm:text-sm h-10 border-slate-200"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            onClick={openLogModal}
            disabled={!selectedExtension}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs sm:text-sm px-5 h-10 rounded-lg flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Log Price Change</span>
          </Button>
        </div>
      </div>

      {/* 4 KPI Cards (matching Add-on Price History) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-purple-200/80 bg-gradient-to-br from-purple-50/60 via-white to-indigo-50/40 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Price Changes</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{kpis.total}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-purple-100 text-[#6222cc] flex items-center justify-center">
            <History className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/60 via-white to-teal-50/40 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Price Increases</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{kpis.increases}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl border border-amber-200/80 bg-gradient-to-br from-amber-50/60 via-white to-orange-50/40 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Price Decreases</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{kpis.decreases}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <TrendingDown className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/60 via-white to-violet-50/40 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Last Change</p>
            <p className="text-xl font-extrabold text-slate-900 mt-1">{kpis.lastChange}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
            <Calendar className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Billing Cycle Tabs: Monthly | Yearly */}
      <div className="border-b border-slate-200 flex items-center gap-6">
        {(
          [
            { key: 'MONTHLY', label: 'Monthly Standard' },
            { key: 'ANNUAL', label: 'Yearly Standard' },
          ] as Array<{ key: BillingTab; label: string }>
        ).map((tab) => {
          const active = billingTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setBillingTab(tab.key)}
              className={`pb-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${active
                ? 'border-[#6222cc] text-[#6222cc]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Product</label>
            <select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 font-semibold"
            >
              <option value="">All Products</option>
              {products.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Extension</label>
            <select
              value={selectedExtension?.Extension_Id || ''}
              onChange={(e) => setSelectedExtId(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 font-semibold"
            >
              {extensions.map((ext) => (
                <option key={ext.Extension_Id} value={ext.Extension_Id}>
                  {ext.Component_Name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">From Date</label>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-9 text-xs bg-white rounded-lg border-slate-200"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">To Date</label>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-9 text-xs bg-white rounded-lg border-slate-200"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetFilter}
              className="h-9 text-xs px-4 border-slate-200"
            >
              Reset
            </Button>
            <Button
              size="sm"
              onClick={handleApplyFilter}
              className="h-9 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs px-5 shadow-sm"
            >
              Apply
            </Button>
          </div>
        </div>
      </div>

      {/* Main 2-Column Split: Step Chart + History Table (8 cols) | Details + Timeline (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Dynamic Step-Line Price Trend Chart */}
          <div className="bg-white border border-slate-200/90 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Price Trend – {selectedExtension?.Component_Name || 'Select Extension'} (
                {billingTab === 'MONTHLY' ? 'Monthly' : 'Yearly'})
              </h3>
              <Badge
                variant="outline"
                className="text-xs border-purple-200 bg-purple-50 text-[#6222cc] font-mono"
              >
                Current: {selectedExtension?.Is_Free ? 'Free' : formatMoney(currentPrice, currency)}
              </Badge>
            </div>

            <div className="w-full h-64 relative pt-2 pb-6 select-none">
              {/* Y-Axis grid lines & labels */}
              <div className="absolute inset-0 flex flex-col justify-between text-[11px] text-slate-400 pointer-events-none pb-7">
                {chartModel.yTicks.map((val, idx) => (
                  <div key={`${val}-${idx}`} className="flex items-center w-full">
                    <span className="w-16 text-right pr-2 text-slate-400 font-mono text-[10px]">
                      {formatMoney(val, currency)}
                    </span>
                    <div className="flex-1 border-b border-slate-100" />
                  </div>
                ))}
              </div>

              {/* SVG Step Chart */}
              <svg
                viewBox="0 0 600 185"
                className="w-full h-[calc(100%-26px)] overflow-visible pl-16"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="extPriceStepGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6222cc" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#6222cc" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {chartModel.fillPath && (
                  <path d={chartModel.fillPath} fill="url(#extPriceStepGradient)" />
                )}
                {chartModel.strokePath && (
                  <path
                    d={chartModel.strokePath}
                    fill="none"
                    stroke="#6222cc"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {chartModel.coords.map((pt, i) => (
                  <g key={i}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="4.5"
                      fill="#ffffff"
                      stroke="#6222cc"
                      strokeWidth="2.5"
                    >
                      <title>{`${pt.dateLabel}: ${formatMoney(pt.price, currency)}`}</title>
                    </circle>
                    <g transform={`translate(${pt.x}, ${Math.max(14, pt.y - 14)})`}>
                      <rect
                        x="-26"
                        y="-10"
                        width="52"
                        height="18"
                        rx="5"
                        fill="#ffffff"
                        stroke="#e2e8f0"
                      />
                      <text
                        x="0"
                        y="2"
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill={i === chartModel.coords.length - 1 ? '#6222cc' : '#1e293b'}
                      >
                        {formatMoney(pt.price, currency)}
                      </text>
                    </g>
                  </g>
                ))}
              </svg>

              {/* X-Axis Labels */}
              <div className="pl-16 flex justify-between text-[10px] text-slate-400 font-medium pt-2 border-t border-slate-200">
                {chartModel.coords.map((pt, i) => (
                  <span
                    key={i}
                    className={
                      i === chartModel.coords.length - 1 ? 'font-semibold text-[#6222cc]' : ''
                    }
                  >
                    {pt.dateLabel}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Price Change History Table */}
          <div className="bg-white border border-slate-200/90 rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Price Change History ({selectedChanges.filter((c) => c.previousPrice !== c.newPrice).length})
                </h3>
                {selectedExtension && (
                  <Badge variant="secondary" className="bg-purple-50 text-[#6222cc] text-xs">
                    {selectedExtension.Component_Name}
                  </Badge>
                )}
              </div>
              <span className="text-[11px] text-slate-400">Chronological revisions</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold text-[10px] uppercase">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Effective Date</th>
                    <th className="py-2.5 px-3">Previous Price</th>
                    <th className="py-2.5 px-3">New Price</th>
                    <th className="py-2.5 px-3">Change</th>
                    <th className="py-2.5 px-3">Change (%)</th>
                    <th className="py-2.5 px-3">Reason</th>
                    <th className="py-2.5 px-3">Changed By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedChanges.filter((c) => c.previousPrice !== c.newPrice).length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        No {billingTab === 'MONTHLY' ? 'monthly' : 'yearly'} price changes recorded for this extension yet.
                      </td>
                    </tr>
                  ) : (
                    selectedChanges
                      .filter((c) => c.previousPrice !== c.newPrice)
                      .map((c, idx) => {
                        const isUp = c.changeAmount > 0;
                        return (
                          <tr key={c.id} className="hover:bg-slate-50/60">
                            <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                            <td className="py-2.5 px-3 font-medium text-slate-700 whitespace-nowrap">
                              {c.effectiveDate}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              {formatMoney(c.previousPrice, currency)}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-slate-900">
                              {formatMoney(c.newPrice, currency)}
                            </td>
                            <td
                              className={`py-2.5 px-3 font-semibold ${isUp ? 'text-emerald-600' : 'text-rose-600'
                                }`}
                            >
                              {isUp ? '+' : ''}
                              {formatMoney(c.changeAmount, currency)}
                            </td>
                            <td
                              className={`py-2.5 px-3 font-semibold ${isUp ? 'text-emerald-600' : 'text-rose-600'
                                }`}
                            >
                              {isUp ? '+' : ''}
                              {c.changePercentage}%
                            </td>
                            <td className="py-2.5 px-3 text-slate-600 max-w-[200px] truncate" title={c.reason}>
                              {c.reason}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                              {c.changedBy}
                            </td>
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Extension Details + Price Change Timeline */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-xl shadow-sm p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">Extension Details</h3>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-purple-50/60 border border-purple-100">
              <div className="h-9 w-9 rounded-lg bg-[#6222cc] text-white flex items-center justify-center shrink-0">
                <Layers className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-xs text-slate-900 truncate">
                  {selectedExtension?.Component_Name || '—'}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {productLabel} &gt; {selectedExtension?.Category || 'CRM Extension'}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Current Price ({billingTab === 'MONTHLY' ? 'Monthly' : 'Yearly'})</span>
                <span className="font-bold text-slate-900">
                  {selectedExtension?.Is_Free ? 'Free' : formatMoney(currentPrice, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Initial Price</span>
                <span className="font-bold text-slate-900">
                  {selectedExtension?.Is_Free ? 'Free' : formatMoney(initialPrice, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Changes</span>
                <span className="font-bold text-slate-900">
                  {selectedChanges.filter((c) => c.previousPrice !== c.newPrice).length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Last Updated</span>
                <span className="font-bold text-slate-900">{lastUpdatedLabel}</span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl shadow-sm p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">Price Change Timeline</h3>
            {selectedChanges.filter((c) => c.previousPrice !== c.newPrice).length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 text-center text-xs text-slate-400">
                No revisions recorded yet.
              </div>
            ) : (
              <div className="space-y-3">
                {selectedChanges
                  .filter((c) => c.previousPrice !== c.newPrice)
                  .slice(0, 6)
                  .map((c) => {
                    const isUp = c.changeAmount > 0;
                    return (
                      <div key={c.id} className="flex items-start gap-2.5 text-xs">
                        <span className="mt-1.5 h-2.5 w-2.5 rounded-full bg-[#6222cc] shrink-0" />
                        <div className="flex-1 rounded-xl border border-slate-100 bg-slate-50/70 p-3 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-purple-100 text-[#6222cc] font-bold text-[11px]">
                              {formatMoney(c.newPrice, currency)}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-700">
                              {c.effectiveDate}
                            </span>
                          </div>
                          <div
                            className={`text-[11px] font-semibold flex items-center gap-1 ${isUp ? 'text-emerald-600' : 'text-rose-600'
                              }`}
                          >
                            {isUp ? (
                              <ArrowUpRight className="h-3 w-3" />
                            ) : (
                              <ArrowDownRight className="h-3 w-3" />
                            )}
                            {isUp ? 'Increased' : 'Decreased'} by{' '}
                            {formatMoney(Math.abs(c.changeAmount), currency)} (
                            {Math.abs(c.changePercentage)}%)
                          </div>
                          <div className="text-[11px] text-slate-500">{c.reason}</div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Log Price Change Modal */}
      <Dialog open={isLogModalOpen} onOpenChange={setIsLogModalOpen}>
        <DialogContent
          showCloseButton={false}
          className="max-w-md p-0 gap-0 overflow-hidden rounded-2xl border-purple-200/80"
        >
          <DialogHeader className="relative px-6 py-4 bg-gradient-to-r from-purple-50 via-indigo-50/80 to-sky-50/70 border-b border-purple-100 rounded-t-2xl">
            <button
              type="button"
              aria-label="Close"
              onClick={() => setIsLogModalOpen(false)}
              className="absolute top-4 right-4 h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="pr-10">
              <DialogTitle className="text-slate-900 text-base font-bold">
                Log Extension Price Change
              </DialogTitle>
              <DialogDescription className="text-slate-500 text-xs mt-0.5">
                {selectedExtension?.Component_Name}
              </DialogDescription>
            </div>
          </DialogHeader>
          <form onSubmit={handleSavePriceLog}>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">New Monthly Price</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={newMonthlyInput}
                    onChange={(e) => setNewMonthlyInput(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">New Yearly Price</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={newAnnualInput}
                    onChange={(e) => setNewAnnualInput(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Effective Date</Label>
                <Input
                  type="date"
                  value={effectiveDateInput}
                  onChange={(e) => setEffectiveDateInput(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Reason</Label>
                <Textarea
                  rows={2}
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  placeholder="e.g. Annual pricing revision"
                  required
                />
              </div>
            </div>
            <DialogFooter className="m-0 px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 rounded-b-2xl">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsLogModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={savingLog}
                className="bg-[#6222cc] hover:bg-[#521cb0] text-white"
              >
                {savingLog ? 'Saving...' : 'Save Price Change'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
