'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Layers,
  PauseCircle,
  Pencil,
  Percent,
  Plus,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { SettingsField, SettingsPanel } from './SettingsControls';
import { MasterKpiCard } from './SettingsMasterShared';
import { metricsGrid } from './RuleControls';
import type { RateStatus, TaxMasterRef, TaxRateRecord } from './taxMastersTypes';

interface TaxRatesTabProps {
  taxMasters: TaxMasterRef[];
  rates: TaxRateRecord[];
  onSaveRates: (next: TaxRateRecord[], mode: 'draft' | 'published') => void;
}

const PAGE_SIZE = 5;

const STATUS_BADGE: Record<RateStatus, string> = {
  Published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Draft: 'bg-amber-50 text-amber-700 border-amber-200',
  Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
};

function hasOverlappingPeriod(
  candidate: TaxRateRecord,
  existing: TaxRateRecord[],
): boolean {
  const cStart = candidate.effectiveFrom;
  const cEnd = candidate.effectiveTo || '9999-12-31';
  return existing.some((r) => {
    if (r.id === candidate.id) return false;
    if (r.taxMasterId !== candidate.taxMasterId) return false;
    if (r.status !== 'Published') return false;
    const rStart = r.effectiveFrom;
    const rEnd = r.effectiveTo || '9999-12-31';
    return cStart <= rEnd && rStart <= cEnd;
  });
}

export function TaxRatesTab({ taxMasters, rates, onSaveRates }: TaxRatesTabProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<TaxRateRecord, 'id'>>({
    taxMasterId: taxMasters[0]?.id ?? '',
    rate: '',
    effectiveFrom: '',
    effectiveTo: '',
    version: 'v1.0',
    changeReason: '',
    status: 'Draft',
  });

  const taxMap = useMemo(
    () => new Map(taxMasters.map((t) => [t.id, t])),
    [taxMasters]
  );

  const editingRecord = editingId ? rates.find((r) => r.id === editingId) : null;
  const isPublishedLocked = editingRecord?.status === 'Published';

  const taxTypes = useMemo(
    () => Array.from(new Set(taxMasters.map((t) => t.type).filter(Boolean))),
    [taxMasters]
  );
  const countries = useMemo(
    () => Array.from(new Set(taxMasters.map((t) => t.country).filter(Boolean))),
    [taxMasters]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rates.filter((r) => {
      const tm = taxMap.get(r.taxMasterId);
      const name = tm?.name ?? '';
      const code = tm?.code ?? '';
      const type = tm?.type ?? '';
      const country = tm?.country ?? '';
      const matchesSearch =
        !q ||
        name.toLowerCase().includes(q) ||
        code.toLowerCase().includes(q) ||
        r.version.toLowerCase().includes(q);
      const matchesType = !typeFilter || type === typeFilter;
      const matchesCountry = !countryFilter || country === countryFilter;
      const matchesStatus = !statusFilter || r.status === statusFilter;
      return matchesSearch && matchesType && matchesCountry && matchesStatus;
    });
  }, [rates, taxMap, search, typeFilter, countryFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const today = new Date().toISOString().slice(0, 10);
  const in30Days = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  const kpis = useMemo(() => {
    const published = rates.filter((r) => r.status === 'Published').length;
    const draft = rates.filter((r) => r.status === 'Draft').length;
    const inactive = rates.filter((r) => r.status === 'Inactive').length;
    const expiring = rates.filter(
      (r) =>
        r.status === 'Published' &&
        Boolean(r.effectiveTo) &&
        r.effectiveTo >= today &&
        r.effectiveTo <= in30Days
    ).length;
    return { total: rates.length, published, draft, expiring, inactive };
  }, [rates, today, in30Days]);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      taxMasterId: taxMasters[0]?.id ?? '',
      rate: '',
      effectiveFrom: '',
      effectiveTo: '',
      version: `v${rates.length + 1}.0`,
      changeReason: '',
      status: 'Draft',
    });
  };

  const handleEdit = (record: TaxRateRecord) => {
    setEditingId(record.id);
    setForm({
      taxMasterId: record.taxMasterId,
      rate: record.rate,
      effectiveFrom: record.effectiveFrom,
      effectiveTo: record.effectiveTo,
      version: record.version,
      changeReason: record.changeReason,
      status: record.status,
    });
  };

  const handleSave = (targetStatus: RateStatus) => {
    if (isPublishedLocked && targetStatus === 'Published') {
      toast.error('Published historical rates cannot be overwritten. Create a new version instead.');
      return;
    }
    if (!form.taxMasterId) {
      toast.error('Please select a Tax Master.');
      return;
    }
    const numericRate = Number(form.rate);
    if (form.rate === '' || !Number.isFinite(numericRate) || numericRate < 0 || numericRate > 100) {
      toast.error('Enter a valid tax rate percentage between 0 and 100.');
      return;
    }
    if (!form.effectiveFrom) {
      toast.error('Effective From date is required.');
      return;
    }
    if (form.effectiveTo && form.effectiveTo < form.effectiveFrom) {
      toast.error('Effective To date cannot be earlier than Effective From.');
      return;
    }

    const record: TaxRateRecord = {
      id: editingId ?? crypto.randomUUID(),
      taxMasterId: form.taxMasterId,
      rate: numericRate.toFixed(2),
      effectiveFrom: form.effectiveFrom,
      effectiveTo: form.effectiveTo,
      version: form.version.trim() || 'v1.0',
      changeReason: form.changeReason.trim(),
      status: targetStatus,
    };

    if (targetStatus === 'Published' && hasOverlappingPeriod(record, rates)) {
      toast.error('Overlapping published effective period exists for this Tax Master.');
      return;
    }

    const next = editingId
      ? rates.map((r) => (r.id === editingId ? record : r))
      : [record, ...rates];

    onSaveRates(next, targetStatus === 'Draft' ? 'draft' : 'published');
    resetForm();
  };

  return (
    <div className="space-y-5">
      <div className={metricsGrid}>
        <MasterKpiCard icon={Percent} value={kpis.total} label="Total Rates" tone="purple" />
        <MasterKpiCard icon={CheckCircle2} value={kpis.published} label="Published Rates" tone="green" />
        <MasterKpiCard icon={FileText} value={kpis.draft} label="Draft Rates" tone="amber" />
        <MasterKpiCard icon={Clock} value={kpis.expiring} label="Expiring Rates" tone="sky" />
        <MasterKpiCard icon={PauseCircle} value={kpis.inactive} label="Inactive Rates" tone="rose" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Tax Rates List */}
        <div className="xl:col-span-8">
          <SettingsPanel
            title={`Tax Rates List (${filtered.length})`}
            icon={Layers}
            actions={
              <Button
                type="button"
                size="sm"
                onClick={resetForm}
                className="bg-[#6222cc] text-white hover:bg-[#521bb0]"
              >
                <Plus className="size-4 mr-1" />
                Add Tax Rate
              </Button>
            }
          >
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-44 flex-1">
                <Search className="absolute left-2.5 top-2.5 size-3.5 text-[#6222cc]" />
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by tax name, code or version…"
                  className="pl-8"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Tax Type"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">Tax Type: All</option>
                {taxTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                value={countryFilter}
                onChange={(e) => {
                  setCountryFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Country"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">Country: All</option>
                {countries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Status"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">Status: All</option>
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                    <th className="py-2.5 px-2">Tax Name</th>
                    <th className="py-2.5 px-2">Tax Code</th>
                    <th className="py-2.5 px-2">Rate (%)</th>
                    <th className="py-2.5 px-2">Effective From</th>
                    <th className="py-2.5 px-2">Effective To</th>
                    <th className="py-2.5 px-2">Version</th>
                    <th className="py-2.5 px-2">Status</th>
                    <th className="py-2.5 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.map((r) => {
                    const tm = taxMap.get(r.taxMasterId);
                    const isFuture = r.effectiveFrom > today;
                    return (
                      <tr
                        key={r.id}
                        className={cn(
                          'hover:bg-slate-50/70',
                          editingId === r.id && 'bg-purple-50/60'
                        )}
                      >
                        <td className="py-2.5 px-2 font-semibold text-slate-900">
                          {tm?.name ?? 'Unknown Tax'}
                        </td>
                        <td className="py-2.5 px-2 text-slate-700">{tm?.code ?? '—'}</td>
                        <td className="py-2.5 px-2 font-semibold text-slate-800">{r.rate}%</td>
                        <td className="py-2.5 px-2 whitespace-nowrap text-slate-600">
                          {r.effectiveFrom}
                          {isFuture && (
                            <span className="ml-1.5 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                              Scheduled
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap text-slate-600">
                          {r.effectiveTo || '—'}
                        </td>
                        <td className="py-2.5 px-2 text-slate-600">{r.version}</td>
                        <td className="py-2.5 px-2">
                          <span
                            className={cn(
                              'inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold',
                              STATUS_BADGE[r.status]
                            )}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleEdit(r)}
                            aria-label={`Edit ${tm?.name ?? 'rate'} ${r.version}`}
                            className="p-1 text-[#6222cc] hover:text-[#521bb0] cursor-pointer"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {visible.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-xs text-slate-500">
                        No tax rates configured yet. Use &ldquo;Add Tax Rate&rdquo; to create a rate version.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
              <span>
                Showing {filtered.length ? (safePage - 1) * PAGE_SIZE + 1 : 0}–
                {(safePage - 1) * PAGE_SIZE + visible.length} of {filtered.length} rates
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous rates page"
                >
                  <ChevronLeft className="size-3.5" />
                </Button>
                <span>
                  {safePage} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next rates page"
                >
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          </SettingsPanel>
        </div>

        {/* Right: Add / Edit Tax Rate Form */}
        <div className="xl:col-span-4">
          <SettingsPanel
            title={editingId ? `Edit Tax Rate (${form.version})` : 'Add Tax Rate'}
            icon={Percent}
          >
            {isPublishedLocked && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                Published historical rates are locked. Click &ldquo;Add Tax Rate&rdquo; to create a new version.
              </div>
            )}

            <SettingsField label="Tax Master" required>
              <select
                value={form.taxMasterId}
                disabled={isPublishedLocked}
                onChange={(e) => setForm((f) => ({ ...f, taxMasterId: e.target.value }))}
                className="h-8 w-full rounded-md border bg-background px-2 text-xs"
              >
                <option value="">Select Tax Master</option>
                {taxMasters.map((tm) => (
                  <option key={tm.id} value={tm.id}>
                    {tm.name || 'Untitled'} ({tm.code})
                  </option>
                ))}
              </select>
            </SettingsField>

            <SettingsField label="Rate (%)" required>
              <Input
                type="number"
                min="0"
                max="100"
                step="0.01"
                disabled={isPublishedLocked}
                value={form.rate}
                onChange={(e) => setForm((f) => ({ ...f, rate: e.target.value }))}
                placeholder="e.g. 18.00"
              />
            </SettingsField>

            <SettingsField label="Effective From" required>
              <Input
                type="date"
                disabled={isPublishedLocked}
                value={form.effectiveFrom}
                onChange={(e) => setForm((f) => ({ ...f, effectiveFrom: e.target.value }))}
              />
            </SettingsField>

            <SettingsField label="Effective To">
              <Input
                type="date"
                disabled={isPublishedLocked}
                value={form.effectiveTo}
                onChange={(e) => setForm((f) => ({ ...f, effectiveTo: e.target.value }))}
              />
            </SettingsField>

            <SettingsField label="Version">
              <Input
                disabled={isPublishedLocked}
                value={form.version}
                onChange={(e) => setForm((f) => ({ ...f, version: e.target.value }))}
                placeholder="v1.0"
              />
            </SettingsField>

            <SettingsField label="Change Reason">
              <Textarea
                rows={2}
                disabled={isPublishedLocked}
                value={form.changeReason}
                onChange={(e) => setForm((f) => ({ ...f, changeReason: e.target.value }))}
                placeholder="Reason for rate update"
              />
            </SettingsField>

            <SettingsField label="Status">
              <select
                value={form.status}
                disabled={isPublishedLocked}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as RateStatus }))}
                className="h-8 w-full rounded-md border bg-background px-2 text-xs"
              >
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
                <option value="Inactive">Inactive</option>
              </select>
            </SettingsField>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={resetForm}>
                Cancel
              </Button>
              {!isPublishedLocked && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleSave('Draft')}
                    className="border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50"
                  >
                    Save as Draft
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleSave('Published')}
                    className="bg-[#6222cc] text-white hover:bg-[#521bb0]"
                  >
                    Publish Rate
                  </Button>
                </>
              )}
            </div>
          </SettingsPanel>
        </div>
      </div>
    </div>
  );
}
