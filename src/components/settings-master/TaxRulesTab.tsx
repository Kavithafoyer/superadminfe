'use client';

import { useTaxRuleKpiQuery } from '@/service/api/taxMastersApi';
import { useTaxTable } from './useTaxTable';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Layers,
  Package,
  Pencil,
  Plus,
  Scale,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { SettingsField, SettingsPanel } from './SettingsControls';
import { MasterKpiCard } from './SettingsMasterShared';
import { ChoiceField, metricsGrid } from './RuleControls';
import {
  ALLOWED_CONDITION_KEYS,
  type AllowedConditionKey,
  type CalculationMethod,
  type RuleApplicability,
  type TaxMasterRef,
  type TaxRuleCondition,
  type TaxRuleRecord,
  TRANSACTION_TYPES,
  type TransactionType,
} from './taxMastersTypes';

interface TaxRulesTabProps {
  taxMasters: TaxMasterRef[];
  rules: TaxRuleRecord[];
}

const PAGE_SIZE = 10;

const STATUS_BADGE: Record<TaxRuleRecord['status'], string> = {
  Published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Draft: 'bg-amber-50 text-amber-700 border-amber-200',
  Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function TaxRulesTab({ taxMasters, rules }: TaxRulesTabProps) {
  const [search, setSearch] = useState('');
  const [taxFilter, setTaxFilter] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState('');
  const [appFilter, setAppFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaxRuleRecord | null>(null);
  const [viewingRule, setViewingRule] = useState<TaxRuleRecord | null>(null);
  const [form, setForm] = useState<Omit<TaxRuleRecord, 'id'>>({
    ruleName: '',
    ruleCode: '',
    taxMasterId: taxMasters[0]?.id ?? '',
    transactionType: 'Subscription',
    applicability: 'Services',
    calculationMethod: 'Exclusive',
    priority: 1,
    effectiveFrom: '',
    effectiveTo: '',
    conditions: [],
    status: 'Draft',
  });

  const [condKey, setCondKey] = useState<AllowedConditionKey>('country');
  const [condOp, setCondOp] = useState<TaxRuleCondition['operator']>('=');
  const [condVal, setCondVal] = useState('');

  const taxMap = useMemo(
    () => new Map(taxMasters.map((t) => [t.id, t])),
    [taxMasters]
  );

  const { visible, count, totalPages, safePage, tools, edit, commit } = useTaxTable(
    'TaxRule', page, setPage, PAGE_SIZE, search,
    { Tax_Id: taxFilter, Transaction_Type: txTypeFilter, Applicability: appFilter, Status: statusFilter }, taxMasters
  );

  const kpi = useTaxRuleKpiQuery(undefined, { refetchOnMountOrArgChange: true });
  const kpis = kpi.currentData;

  const resetForm = () => {
    setEditingId(null);
    setForm({
      ruleName: '',
      ruleCode: '',
      taxMasterId: taxMasters[0]?.id ?? '',
      transactionType: 'Subscription',
      applicability: 'Services',
      calculationMethod: 'Exclusive',
      priority: rules.length + 1,
      effectiveFrom: '',
      effectiveTo: '',
      conditions: [],
      status: 'Draft',
    });
    setCondVal('');
  };

  const handleEdit = (rule: TaxRuleRecord) => {
    setEditingId(rule.id);
    setForm({
      ruleName: rule.ruleName,
      ruleCode: rule.ruleCode,
      taxMasterId: rule.taxMasterId,
      transactionType: rule.transactionType,
      applicability: rule.applicability,
      calculationMethod: rule.calculationMethod,
      priority: rule.priority,
      effectiveFrom: rule.effectiveFrom,
      effectiveTo: rule.effectiveTo,
      conditions: rule.conditions,
      conditionObject: rule.conditionObject,
      status: rule.status,
    });
  };

  const handleAddCondition = () => {
    if (Object.keys(form.conditionObject ?? {}).length) {
      toast.error('Existing JSON conditions must be edited in their original format.');
      return;
    }
    const val = condVal.trim();
    if (!val) {
      toast.error('Enter a condition value.');
      return;
    }
    if (!ALLOWED_CONDITION_KEYS.includes(condKey)) {
      toast.error('Invalid condition key.');
      return;
    }
    setForm((f) => ({
      ...f,
      conditions: [...f.conditions, { key: condKey, operator: condOp, value: val }],
    }));
    setCondVal('');
  };

  const handleSave = async (targetStatus: TaxRuleRecord['status']) => {
    if (!form.ruleName.trim()) {
      toast.error('Rule Name is required.');
      return;
    }
    if (!form.taxMasterId) {
      toast.error('Please select a Tax Master.');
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
    if (!Number.isInteger(form.priority) || form.priority < 1) {
      toast.error('Priority must be a positive integer.');
      return;
    }
    const duplicateCode = rules.some(
      (r) =>
        r.id !== editingId &&
        r.ruleCode.trim().toUpperCase() === form.ruleCode.trim().toUpperCase()
    );
    if (form.ruleCode.trim() && duplicateCode) {
      toast.error('Rule Code must be unique.');
      return;
    }

    const record: TaxRuleRecord = {
      id: editingId ?? crypto.randomUUID(),
      ...form,
      ruleName: form.ruleName.trim(),
      ruleCode: form.ruleCode.trim().toUpperCase(),
      priority: Math.max(1, Number(form.priority) || 1),
      status: targetStatus,
    };

    if (await commit(editingId ?? undefined, record)) resetForm();
  };

  return (
    <div className="space-y-5">
      {kpi.isError && <p role="alert">Unable to load rules counts.{' '}
        <Button type="button" variant="outline" size="sm" onClick={() => kpi.refetch()}>Retry</Button>
      </p>}
      <div className={metricsGrid} aria-busy={kpi.isFetching}>
        <MasterKpiCard icon={Scale} value={kpis?.total ?? '\u2014'} label="Total Rules" tone="purple" />
        <MasterKpiCard icon={CheckCircle2} value={kpis?.active ?? '\u2014'} label="Active Rules" tone="green" />
        <MasterKpiCard icon={FileText} value={kpis?.draft ?? '\u2014'} label="Draft Rules" tone="amber" />
        <MasterKpiCard icon={Package} value={kpis?.product ?? '\u2014'} label="Product Rules" tone="sky" />
        <MasterKpiCard icon={Wrench} value={kpis?.service ?? '\u2014'} label="Service Rules" tone="rose" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Tax Rules List */}
        <div className="xl:col-span-8">
          <SettingsPanel
            title={`Tax Rules List (${count})`}
            icon={Layers}
            actions={<div className="flex flex-wrap gap-2">
              {tools}
              <Button
                type="button"
                size="sm"
                onClick={resetForm}
                className="bg-[#6222cc] text-white hover:bg-[#521bb0]"
              >
                <Plus className="size-4 mr-1" />
                Add Tax Rule
              </Button>
            </div>}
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
                  placeholder="Search by rule name, code or tax…"
                  className="pl-8"
                />
              </div>
              <select
                value={taxFilter}
                onChange={(e) => {
                  setTaxFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Tax Name"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">Tax: All</option>
                {taxMasters.map((tm) => (
                  <option key={tm.id} value={tm.id}>
                    {tm.name}
                  </option>
                ))}
              </select>
              <select
                value={txTypeFilter}
                onChange={(e) => {
                  setTxTypeFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Transaction Type"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">Transaction: All</option>
                {TRANSACTION_TYPES.map((tt) => (
                  <option key={tt} value={tt}>
                    {tt}
                  </option>
                ))}
              </select>
              <select
                value={appFilter}
                onChange={(e) => {
                  setAppFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Applicability"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">Applicability: All</option>
                <option value="Goods">Goods</option>
                <option value="Services">Services</option>
                <option value="Both">Both</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Rule Status"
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
                    <th className="py-2.5 px-2">Rule Name</th>
                    <th className="py-2.5 px-2">Rule Code</th>
                    <th className="py-2.5 px-2">Tax Name</th>
                    <th className="py-2.5 px-2">Transaction Type</th>
                    <th className="py-2.5 px-2">Applicability</th>
                    <th className="py-2.5 px-2">Calculation</th>
                    <th className="py-2.5 px-2">Priority</th>
                    <th className="py-2.5 px-2">Effective From</th>
                    <th className="py-2.5 px-2">Status</th>
                    <th className="py-2.5 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.map((r) => {
                    const tm = taxMap.get(r.taxMasterId);
                    return (
                      <tr
                        key={r.id}
                        className={cn(
                          'hover:bg-slate-50/70',
                          editingId === r.id && 'bg-purple-50/60'
                        )}
                      >
                        <td className="py-2.5 px-2 font-semibold text-slate-900">
                          {r.ruleName}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-[11px] text-slate-700">
                          {r.ruleCode}
                        </td>
                        <td className="py-2.5 px-2 text-slate-700">{tm?.name ?? '—'}</td>
                        <td className="py-2.5 px-2 text-slate-700">{r.transactionType}</td>
                        <td className="py-2.5 px-2">
                          <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-medium text-purple-900">
                            {r.applicability}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-slate-700">{r.calculationMethod}</td>
                        <td className="py-2.5 px-2 font-bold text-[#6222cc]">P{r.priority}</td>
                        <td className="py-2.5 px-2 whitespace-nowrap text-slate-600">
                          {r.effectiveFrom}
                        </td>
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
                        <td className="py-2.5 px-2 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setViewingRule(r)}
                            aria-label={`View ${r.ruleName}`}
                            className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            <Eye className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => edit(r.id, handleEdit)}
                            aria-label={`Edit ${r.ruleName}`}
                            className="p-1 text-[#6222cc] hover:text-[#521bb0] cursor-pointer"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(r)}
                            aria-label={`Delete ${r.ruleName}`}
                            className="p-1 text-rose-600 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {visible.length === 0 && (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-xs text-slate-500">
                        No tax rules configured yet. Use &ldquo;Add Tax Rule&rdquo; to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
              <span>
                Showing {count ? (safePage - 1) * PAGE_SIZE + 1 : 0}–
                {(safePage - 1) * PAGE_SIZE + visible.length} of {count} rules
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

        {/* Right: Add / Edit Tax Rule Form */}
        <div className="xl:col-span-4">
          <SettingsPanel
            title={editingId ? 'Edit Tax Rule' : 'Add Tax Rule'}
            icon={Scale}
          >
            <SettingsField label="Rule Name" required>
              <Input
                value={form.ruleName}
                onChange={(e) => setForm((f) => ({ ...f, ruleName: e.target.value }))}
                placeholder="e.g. Domestic SaaS GST"
              />
            </SettingsField>

            <SettingsField label="Rule Code">
              <Input
                value={form.ruleCode}
                onChange={(e) => setForm((f) => ({ ...f, ruleCode: e.target.value }))}
                placeholder="e.g. RULE-SAAS-18"
              />
            </SettingsField>

            <SettingsField label="Tax Master" required>
              <select
                value={form.taxMasterId}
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

            <SettingsField label="Transaction Type" required>
              <select
                value={form.transactionType}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    transactionType: e.target.value as TransactionType,
                  }))
                }
                className="h-8 w-full rounded-md border bg-background px-2 text-xs"
              >
                {TRANSACTION_TYPES.map((tt) => (
                  <option key={tt} value={tt}>
                    {tt}
                  </option>
                ))}
              </select>
            </SettingsField>

            <ChoiceField
              label="Applicability"
              options={['Goods', 'Services', 'Both'] as const}
              value={form.applicability}
              onChange={(applicability: RuleApplicability) =>
                setForm((f) => ({ ...f, applicability }))
              }
            />

            <ChoiceField
              label="Calculation Method"
              options={['Exclusive', 'Inclusive'] as const}
              value={form.calculationMethod}
              onChange={(calculationMethod: CalculationMethod) =>
                setForm((f) => ({ ...f, calculationMethod }))
              }
            />

            <SettingsField label="Priority" required>
              <Input
                type="number"
                min={1}
                value={form.priority}
                onChange={(e) =>
                  setForm((f) => ({ ...f, priority: Number(e.target.value) || 1 }))
                }
              />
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

            {/* Validated JSON Conditions Builder */}
            <div className="space-y-2 rounded-lg border border-slate-200 p-2.5 bg-slate-50/50">
              <div className="text-xs font-semibold text-slate-700">
                Conditions (JSON Schema Validated)
              </div>
              <div className="grid grid-cols-12 gap-1.5">
                <select
                  value={condKey}
                  onChange={(e) => setCondKey(e.target.value as AllowedConditionKey)}
                  className="col-span-5 h-8 rounded border bg-white px-1.5 text-[11px]"
                >
                  {ALLOWED_CONDITION_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
                <select
                  value={condOp}
                  onChange={(e) =>
                    setCondOp(e.target.value as TaxRuleCondition['operator'])
                  }
                  className="col-span-3 h-8 rounded border bg-white px-1 text-[11px]"
                >
                  <option value="=">=</option>
                  <option value="!=">!=</option>
                  <option value=">=">&gt;=</option>
                  <option value="<=">&lt;=</option>
                  <option value="in">in</option>
                </select>
                <Input
                  value={condVal}
                  onChange={(e) => setCondVal(e.target.value)}
                  placeholder="Value"
                  className="col-span-4 h-8 text-[11px]"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddCondition}
                className="w-full h-7 text-[11px]"
              >
                <Plus className="size-3 mr-1" />
                Add Condition
              </Button>
              {Object.keys(form.conditionObject ?? {}).length > 0 && <pre>{JSON.stringify(form.conditionObject, null, 2)}</pre>}
              {form.conditions.length > 0 && (
                <div className="space-y-1 pt-1">
                  {form.conditions.map((c, idx) => (
                    <div
                      key={`${c.key}-${idx}`}
                      className="flex items-center justify-between rounded bg-white border px-2 py-1 text-[11px] font-mono"
                    >
                      <span>
                        {c.key} {c.operator} {c.value}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            conditions: f.conditions.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-rose-500 hover:text-rose-700 cursor-pointer"
                        aria-label="Remove condition"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <SettingsField label="Status">
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    status: e.target.value as TaxRuleRecord['status'],
                  }))
                }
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
              <Button
                type="button"
                size="sm"
                onClick={() => handleSave(form.status)}
                className="bg-[#6222cc] text-white hover:bg-[#521bb0]"
              >
                Save Rule
              </Button>
            </div>
          </SettingsPanel>
        </div>
      </div>

      {/* View Rule Details Modal */}
      <Dialog open={Boolean(viewingRule)} onOpenChange={() => setViewingRule(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{viewingRule?.ruleName}</DialogTitle>
            <DialogDescription>
              Rule Code: {viewingRule?.ruleCode} &bull; Priority P{viewingRule?.priority}
            </DialogDescription>
          </DialogHeader>
          {viewingRule && (
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-500">Tax Master:</span>{' '}
                <strong>{taxMap.get(viewingRule.taxMasterId)?.name ?? '—'}</strong>
              </div>
              <div>
                <span className="text-slate-500">Transaction Type:</span>{' '}
                <strong>{viewingRule.transactionType}</strong>
              </div>
              <div>
                <span className="text-slate-500">Calculation:</span>{' '}
                <strong>{viewingRule.calculationMethod}</strong> ({viewingRule.applicability})
              </div>
              <div>
                <span className="text-slate-500">Effective:</span>{' '}
                <strong>
                  {viewingRule.effectiveFrom} to {viewingRule.effectiveTo || 'Open'}
                </strong>
              </div>
              <div>
                <div className="text-slate-500 mb-1">JSON Conditions:</div>
                <pre className="rounded bg-slate-900 text-slate-100 p-2.5 text-[11px] overflow-x-auto">
                  {JSON.stringify(viewingRule.conditionObject ?? viewingRule.conditions, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <ConfirmDeleteDialog
        isOpen={!!deleteTarget}
        title="Delete Tax Rule"
        description={deleteTarget ? `Delete tax rule “${deleteTarget.ruleName}”? This action cannot be undone.` : undefined}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          setDeleteTarget(null);
          if (await commit(target.id) && editingId === target.id) resetForm();
        }}
      />
    </div>
  );
}
