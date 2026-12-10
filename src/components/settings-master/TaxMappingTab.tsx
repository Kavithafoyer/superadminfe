'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Layers,
  Link2,
  Package,
  Pencil,
  Plus,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  fetchTaxDropdownAddons,
  fetchTaxDropdownPlans,
  fetchTaxDropdownProducts,
  fetchTaxDropdownStorage,
  type TaxDropdownAddon,
  type TaxDropdownPlan,
  type TaxDropdownProduct,
  type TaxDropdownStorage,
} from '@/service/api/taxMastersApi';
import { SettingsField, SettingsPanel } from './SettingsControls';
import { MasterKpiCard } from './SettingsMasterShared';
import { metricsGrid } from './RuleControls';
import {
  MAPPING_TYPES,
  type MappingType,
  type TaxMappingRecord,
  type TaxMasterRef,
  type TaxRuleRecord,
} from './taxMastersTypes';

interface TaxMappingTabProps {
  taxMasters: TaxMasterRef[];
  rules: TaxRuleRecord[];
  mappings: TaxMappingRecord[];
  onSaveMappings: (next: TaxMappingRecord[], mode: 'draft' | 'published') => void;
}

const PAGE_SIZE = 5;

export function TaxMappingTab({
  taxMasters,
  rules,
  mappings,
  onSaveMappings,
}: TaxMappingTabProps) {
  const [products, setProducts] = useState<TaxDropdownProduct[]>([]);
  const [plans, setPlans] = useState<TaxDropdownPlan[]>([]);
  const [addons, setAddons] = useState<TaxDropdownAddon[]>([]);
  const [storages, setStorages] = useState<TaxDropdownStorage[]>([]);
  const [loadingLookups, setLoadingLookups] = useState(true);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [ruleFilter, setRuleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<TaxMappingRecord | null>(null);
  const [form, setForm] = useState<Omit<TaxMappingRecord, 'id'>>({
    mappingName: '',
    mappingType: 'Product',
    productId: '',
    productName: '',
    planId: '',
    planName: '',
    addonId: '',
    addonName: '',
    storageId: '',
    storageName: '',
    serviceName: '',
    taxRuleId: rules[0]?.id ?? '',
    effectiveFrom: '',
    effectiveTo: '',
    status: 'Active',
  });

  useEffect(() => {
    let active = true;
    setLoadingLookups(true);
    Promise.all([
      fetchTaxDropdownProducts(),
      fetchTaxDropdownPlans(),
      fetchTaxDropdownAddons(),
      fetchTaxDropdownStorage(),
    ])
      .then(([p, pl, ad, st]) => {
        if (!active) return;
        setProducts(p);
        setPlans(pl);
        setAddons(ad);
        setStorages(st);
      })
      .finally(() => {
        if (active) setLoadingLookups(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const taxMap = useMemo(
    () => new Map(taxMasters.map((t) => [t.id, t])),
    [taxMasters]
  );
  const ruleMap = useMemo(
    () => new Map(rules.map((r) => [r.id, r])),
    [rules]
  );

  const filteredPlansForSelectedProduct = useMemo(() => {
    if (!form.productId) return plans;
    const scoped = plans.filter((pl) => !pl.productId || pl.productId === form.productId);
    return scoped.length > 0 ? scoped : plans;
  }, [plans, form.productId]);

  const targetDisplay = (m: TaxMappingRecord) => {
    if (m.mappingType === 'Product') return m.productName || '—';
    if (m.mappingType === 'Plan') return m.planName || m.productName || '—';
    if (m.mappingType === 'Add-on') return m.addonName || '—';
    if (m.mappingType === 'Storage') return m.storageName || '—';
    return m.serviceName || '—';
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mappings.filter((m) => {
      const rule = ruleMap.get(m.taxRuleId);
      const tm = rule ? taxMap.get(rule.taxMasterId) : undefined;
      const target = targetDisplay(m);
      const matchesSearch =
        !q ||
        m.mappingName.toLowerCase().includes(q) ||
        target.toLowerCase().includes(q) ||
        (rule?.ruleName ?? '').toLowerCase().includes(q) ||
        (tm?.name ?? '').toLowerCase().includes(q);
      const matchesType = !typeFilter || m.mappingType === typeFilter;
      const matchesProduct = !productFilter || m.productId === productFilter;
      const matchesRule = !ruleFilter || m.taxRuleId === ruleFilter;
      const matchesStatus = !statusFilter || m.status === statusFilter;
      return (
        matchesSearch &&
        matchesType &&
        matchesProduct &&
        matchesRule &&
        matchesStatus
      );
    });
  }, [mappings, ruleMap, taxMap, search, typeFilter, productFilter, ruleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const kpis = useMemo(() => {
    const productMappings = mappings.filter((m) => m.mappingType === 'Product').length;
    const planMappings = mappings.filter((m) => m.mappingType === 'Plan').length;
    const activeMappings = mappings.filter((m) => m.status === 'Active').length;
    const mappedProductIds = new Set(mappings.map((m) => m.productId).filter(Boolean));
    const mappedPlanIds = new Set(mappings.map((m) => m.planId).filter(Boolean));
    const unmapped =
      products.filter((p) => !mappedProductIds.has(p.id)).length +
      plans.filter((p) => !mappedPlanIds.has(p.id)).length;
    return {
      total: mappings.length,
      productMappings,
      planMappings,
      activeMappings,
      unmapped,
    };
  }, [mappings, products, plans]);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      mappingName: '',
      mappingType: 'Product',
      productId: '',
      productName: '',
      planId: '',
      planName: '',
      addonId: '',
      addonName: '',
      storageId: '',
      storageName: '',
      serviceName: '',
      taxRuleId: rules[0]?.id ?? '',
      effectiveFrom: '',
      effectiveTo: '',
      status: 'Active',
    });
  };

  const handleEdit = (m: TaxMappingRecord) => {
    setEditingId(m.id);
    setForm({
      mappingName: m.mappingName,
      mappingType: m.mappingType,
      productId: m.productId,
      productName: m.productName,
      planId: m.planId,
      planName: m.planName,
      addonId: m.addonId,
      addonName: m.addonName,
      storageId: m.storageId,
      storageName: m.storageName,
      serviceName: m.serviceName,
      taxRuleId: m.taxRuleId,
      effectiveFrom: m.effectiveFrom,
      effectiveTo: m.effectiveTo,
      status: m.status,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.mappingName.trim()) {
      toast.error('Mapping Name is required.');
      return;
    }
    if (!form.taxRuleId) {
      toast.error('Please select a Tax Rule.');
      return;
    }
    if (form.mappingType === 'Product' && !form.productId) {
      toast.error('Please select a Product.');
      return;
    }
    if (form.mappingType === 'Plan' && !form.planId) {
      toast.error('Please select a Plan.');
      return;
    }
    if (form.mappingType === 'Add-on' && !form.addonId) {
      toast.error('Please select an Add-on.');
      return;
    }
    if (form.mappingType === 'Storage' && !form.storageId) {
      toast.error('Please select a Storage option.');
      return;
    }
    if (form.mappingType === 'Service' && !form.serviceName.trim()) {
      toast.error('Please enter a Service name.');
      return;
    }
    if (!form.effectiveFrom) {
      toast.error('Effective From date is required.');
      return;
    }
    if (form.effectiveTo && form.effectiveTo < form.effectiveFrom) {
      toast.error('Effective To cannot be earlier than Effective From.');
      return;
    }

    const record: TaxMappingRecord = {
      id: editingId ?? crypto.randomUUID(),
      ...form,
      mappingName: form.mappingName.trim(),
      serviceName: form.serviceName.trim(),
    };

    const next = editingId
      ? mappings.map((m) => (m.id === editingId ? record : m))
      : [record, ...mappings];

    onSaveMappings(next, 'published');
    resetForm();
  };

  return (
    <div className="space-y-5">
      <div className={metricsGrid}>
        <MasterKpiCard icon={Link2} value={kpis.total} label="Total Mappings" tone="purple" />
        <MasterKpiCard icon={Package} value={kpis.productMappings} label="Product Mappings" tone="green" />
        <MasterKpiCard icon={Layers} value={kpis.planMappings} label="Plan Mappings" tone="amber" />
        <MasterKpiCard icon={CheckCircle2} value={kpis.activeMappings} label="Active Mappings" tone="sky" />
        <MasterKpiCard icon={AlertCircle} value={kpis.unmapped} label="Unmapped Items" tone="rose" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Tax Mapping List */}
        <div className="xl:col-span-8">
          <SettingsPanel
            title={`Tax Mapping List (${filtered.length})`}
            icon={Link2}
            actions={
              <Button
                type="button"
                size="sm"
                onClick={resetForm}
                className="bg-[#6222cc] text-white hover:bg-[#521bb0]"
              >
                <Plus className="size-4 mr-1" />
                Add Mapping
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
                  placeholder="Search by mapping, product, rule or tax…"
                  className="pl-8"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Mapping Type"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">Type: All</option>
                {MAPPING_TYPES.map((mt) => (
                  <option key={mt} value={mt}>
                    {mt}
                  </option>
                ))}
              </select>
              <select
                value={productFilter}
                onChange={(e) => {
                  setProductFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Product"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">Product: All</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                value={ruleFilter}
                onChange={(e) => {
                  setRuleFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Tax Rule"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">Tax Rule: All</option>
                {rules.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.ruleName}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Mapping Status"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">Status: All</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                    <th className="py-2.5 px-2">Mapping Name</th>
                    <th className="py-2.5 px-2">Mapping Type</th>
                    <th className="py-2.5 px-2">Product / Plan / Service</th>
                    <th className="py-2.5 px-2">Tax Rule</th>
                    <th className="py-2.5 px-2">Tax Name</th>
                    <th className="py-2.5 px-2">Effective From</th>
                    <th className="py-2.5 px-2">Effective To</th>
                    <th className="py-2.5 px-2">Status</th>
                    <th className="py-2.5 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.map((m) => {
                    const rule = ruleMap.get(m.taxRuleId);
                    const tm = rule ? taxMap.get(rule.taxMasterId) : undefined;
                    return (
                      <tr
                        key={m.id}
                        className={cn(
                          'hover:bg-slate-50/70',
                          editingId === m.id && 'bg-purple-50/60'
                        )}
                      >
                        <td className="py-2.5 px-2 font-semibold text-slate-900">
                          {m.mappingName}
                        </td>
                        <td className="py-2.5 px-2">
                          <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-medium text-purple-900">
                            {m.mappingType}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-slate-700">{targetDisplay(m)}</td>
                        <td className="py-2.5 px-2 text-slate-700">{rule?.ruleName ?? '—'}</td>
                        <td className="py-2.5 px-2 text-slate-700">{tm?.name ?? '—'}</td>
                        <td className="py-2.5 px-2 whitespace-nowrap text-slate-600">
                          {m.effectiveFrom}
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap text-slate-600">
                          {m.effectiveTo || '—'}
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={cn(
                              'inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold',
                              m.status === 'Active'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            )}
                          >
                            {m.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setViewing(m)}
                            aria-label={`View ${m.mappingName}`}
                            className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            <Eye className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEdit(m)}
                            aria-label={`Edit ${m.mappingName}`}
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
                      <td colSpan={9} className="py-8 text-center text-xs text-slate-500">
                        No tax mappings configured yet. Use &ldquo;Add Mapping&rdquo; to link a product, plan, add-on, storage, or service to a tax rule.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
              <span>
                Showing {filtered.length ? (safePage - 1) * PAGE_SIZE + 1 : 0}–
                {(safePage - 1) * PAGE_SIZE + visible.length} of {filtered.length} mappings
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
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
                >
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          </SettingsPanel>
        </div>

        {/* Right: Add / Edit Tax Mapping Form */}
        <div className="xl:col-span-4">
          <SettingsPanel
            title={editingId ? 'Edit Tax Mapping' : 'Add Tax Mapping'}
            icon={Link2}
          >
            <form onSubmit={handleSave} className="space-y-3">
              <SettingsField label="Mapping Name" required>
                <Input
                  value={form.mappingName}
                  onChange={(e) => setForm((f) => ({ ...f, mappingName: e.target.value }))}
                  placeholder="e.g. CRM Plan GST Mapping"
                />
              </SettingsField>

              <SettingsField label="Mapping Type" required>
                <select
                  value={form.mappingType}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      mappingType: e.target.value as MappingType,
                      productId: '',
                      productName: '',
                      planId: '',
                      planName: '',
                      addonId: '',
                      addonName: '',
                      storageId: '',
                      storageName: '',
                      serviceName: '',
                    }))
                  }
                  className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                >
                  {MAPPING_TYPES.map((mt) => (
                    <option key={mt} value={mt}>
                      {mt}
                    </option>
                  ))}
                </select>
              </SettingsField>

              {(form.mappingType === 'Product' || form.mappingType === 'Plan') && (
                <SettingsField
                  label="Product"
                  required={form.mappingType === 'Product'}
                >
                  <select
                    value={form.productId}
                    disabled={loadingLookups}
                    onChange={(e) => {
                      const prod = products.find((p) => p.id === e.target.value);
                      setForm((f) => ({
                        ...f,
                        productId: e.target.value,
                        productName: prod?.name ?? '',
                        planId: '',
                        planName: '',
                      }));
                    }}
                    className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                  >
                    <option value="">
                      {loadingLookups
                        ? 'Loading products…'
                        : products.length
                          ? 'Select Product'
                          : 'No products available'}
                    </option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </SettingsField>
              )}

              {form.mappingType === 'Plan' && (
                <SettingsField label="Plan" required>
                  <select
                    value={form.planId}
                    disabled={loadingLookups}
                    onChange={(e) => {
                      const pl = plans.find((p) => p.id === e.target.value);
                      setForm((f) => ({
                        ...f,
                        planId: e.target.value,
                        planName: pl?.name ?? '',
                      }));
                    }}
                    className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                  >
                    <option value="">
                      {loadingLookups
                        ? 'Loading plans…'
                        : filteredPlansForSelectedProduct.length
                          ? 'Select Plan'
                          : 'No plans available'}
                    </option>
                    {filteredPlansForSelectedProduct.map((pl) => (
                      <option key={pl.id} value={pl.id}>
                        {pl.name}
                      </option>
                    ))}
                  </select>
                </SettingsField>
              )}

              {form.mappingType === 'Add-on' && (
                <SettingsField label="Add-on" required>
                  <select
                    value={form.addonId}
                    disabled={loadingLookups}
                    onChange={(e) => {
                      const ad = addons.find((a) => a.id === e.target.value);
                      setForm((f) => ({
                        ...f,
                        addonId: e.target.value,
                        addonName: ad?.name ?? '',
                      }));
                    }}
                    className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                  >
                    <option value="">
                      {loadingLookups
                        ? 'Loading add-ons…'
                        : addons.length
                          ? 'Select Add-on'
                          : 'No add-ons available'}
                    </option>
                    {addons.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </SettingsField>
              )}

              {form.mappingType === 'Storage' && (
                <SettingsField label="Storage" required>
                  <select
                    value={form.storageId}
                    disabled={loadingLookups}
                    onChange={(e) => {
                      const st = storages.find((s) => s.id === e.target.value);
                      setForm((f) => ({
                        ...f,
                        storageId: e.target.value,
                        storageName: st?.name ?? '',
                      }));
                    }}
                    className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                  >
                    <option value="">
                      {loadingLookups
                        ? 'Loading storage…'
                        : storages.length
                          ? 'Select Storage'
                          : 'No storage options available'}
                    </option>
                    {storages.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </SettingsField>
              )}

              {form.mappingType === 'Service' && (
                <SettingsField label="Service" required>
                  <Input
                    value={form.serviceName}
                    onChange={(e) => setForm((f) => ({ ...f, serviceName: e.target.value }))}
                    placeholder="e.g. Implementation & Onboarding"
                  />
                </SettingsField>
              )}

              <SettingsField label="Tax Rule" required>
                <select
                  value={form.taxRuleId}
                  onChange={(e) => setForm((f) => ({ ...f, taxRuleId: e.target.value }))}
                  className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                >
                  <option value="">
                    {rules.length ? 'Select Tax Rule' : 'Create a Tax Rule first'}
                  </option>
                  {rules.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.ruleName} ({r.ruleCode})
                    </option>
                  ))}
                </select>
              </SettingsField>

              <SettingsField label="Effective From" required>
                <Input
                  type="date"
                  value={form.effectiveFrom}
                  onChange={(e) => setForm((f) => ({ ...f, effectiveFrom: e.target.value }))}
                />
              </SettingsField>

              <SettingsField label="Effective To">
                <Input
                  type="date"
                  value={form.effectiveTo}
                  onChange={(e) => setForm((f) => ({ ...f, effectiveTo: e.target.value }))}
                />
              </SettingsField>

              <SettingsField label="Status">
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      status: e.target.value as TaxMappingRecord['status'],
                    }))
                  }
                  className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </SettingsField>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button type="button" variant="outline" size="sm" onClick={resetForm}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  className="bg-[#6222cc] text-white hover:bg-[#521bb0]"
                >
                  {editingId ? 'Update Mapping' : 'Save Mapping'}
                </Button>
              </div>
            </form>
          </SettingsPanel>
        </div>
      </div>

      {/* View Mapping Modal */}
      <Dialog open={Boolean(viewing)} onOpenChange={() => setViewing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{viewing?.mappingName}</DialogTitle>
            <DialogDescription>
              {viewing?.mappingType} Mapping Details
            </DialogDescription>
          </DialogHeader>
          {viewing && (
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-500">Target:</span>{' '}
                <strong>{targetDisplay(viewing)}</strong>
              </div>
              <div>
                <span className="text-slate-500">Tax Rule:</span>{' '}
                <strong>{ruleMap.get(viewing.taxRuleId)?.ruleName ?? '—'}</strong>
              </div>
              <div>
                <span className="text-slate-500">Effective:</span>{' '}
                <strong>
                  {viewing.effectiveFrom} to {viewing.effectiveTo || 'Open'}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Status:</span>{' '}
                <strong>{viewing.status}</strong>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
