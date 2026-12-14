'use client';

import { useTaxExemptionKpiQuery } from '@/service/api/taxMastersApi';
import { useTaxTable } from './useTaxTable';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileCheck2,
  Hourglass,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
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
import { Textarea } from '@/components/ui/textarea';
import {
  fetchTaxDropdownAccounts,
  uploadTaxCertificate,
  useTaxMasterLookupsQuery,
  type TaxDropdownAccount,
} from '@/service/api/taxMastersApi';
import { SettingsField, SettingsPanel } from './SettingsControls';
import { MasterKpiCard } from './SettingsMasterShared';
import { metricsGrid } from './RuleControls';
import type {
  ExemptionApprovalStatus,
  ExemptionType,
  TaxExemptionRecord,
  TaxMasterRef,
} from './taxMastersTypes';

interface TaxExemptionsTabProps {
  taxMasters: TaxMasterRef[];
}

const PAGE_SIZE = 10;

const APPROVAL_BADGE: Record<ExemptionApprovalStatus, string> = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Revoked: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function TaxExemptionsTab({
  taxMasters,
}: TaxExemptionsTabProps) {
  const [accounts, setAccounts] = useState<TaxDropdownAccount[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const { data: lookups } = useTaxMasterLookupsQuery();
  const approvalStatuses = lookups?.exemption_approval_statuses ?? [];

  const [search, setSearch] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');
  const [taxTypeFilter, setTaxTypeFilter] = useState('');
  const [exemptionTypeFilter, setExemptionTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [certificate, setCertificate] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaxExemptionRecord | null>(null);
  const [viewing, setViewing] = useState<TaxExemptionRecord | null>(null);

  const [form, setForm] = useState<Omit<TaxExemptionRecord, 'id' | 'approvalStatus'> & { approvalStatus: ExemptionApprovalStatus | '' }>({
    accountId: '',
    exemptionName: '',
    accountName: '',
    taxMasterId: taxMasters[0]?.id ?? '',
    exemptionType: 'Full',
    exemptionPercentage: '100',
    certificateNumber: '',
    certificateFileName: '',
    validFrom: '',
    validTo: '',
    description: '',
    approvalStatus: '',
  });

  useEffect(() => {
    let active = true;
    setLoadingAccounts(true);
    fetchTaxDropdownAccounts()
      .then((list) => {
        if (active) setAccounts(list);
      })
      .finally(() => {
        if (active) setLoadingAccounts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const taxMap = useMemo(
    () => new Map(taxMasters.map((t) => [t.id, t])),
    [taxMasters]
  );
  const taxTypes = useMemo(
    () => Array.from(new Set(taxMasters.map((t) => t.type).filter(Boolean))),
    [taxMasters]
  );

  const { visible, count, totalPages, safePage, tools, edit, commit } = useTaxTable(
    'TaxExemption', page, setPage, PAGE_SIZE, search,
    { Customer_Id: customerFilter, Tax_Type: taxTypeFilter, Exemption_Type: exemptionTypeFilter, Approval_Status: statusFilter }, taxMasters
  );

  const kpi = useTaxExemptionKpiQuery(undefined, { refetchOnMountOrArgChange: true });
  const kpis = kpi.currentData;

  const resetForm = () => {
    setCertificate(null);
    setEditingId(null);
    setForm({
      accountId: '',
      exemptionName: '',
      accountName: '',
      taxMasterId: taxMasters[0]?.id ?? '',
      exemptionType: 'Full',
      exemptionPercentage: '100',
      certificateNumber: '',
      certificateFileName: '',
      validFrom: '',
      validTo: '',
      description: '',
      approvalStatus: '',
    });
  };

  const handleEdit = (item: TaxExemptionRecord) => {
    setCertificate(null);
    setEditingId(item.id);
    setForm({
      accountId: item.accountId,
      exemptionName: item.exemptionName,
      accountName: item.accountName,
      taxMasterId: item.taxMasterId,
      exemptionType: item.exemptionType,
      exemptionPercentage: item.exemptionPercentage,
      certificateNumber: item.certificateNumber,
      certificateFileName: item.certificateFileName,
      validFrom: item.validFrom,
      validTo: item.validTo,
      description: item.description,
      approvalStatus: item.approvalStatus,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.accountId) {
      toast.error('Please select a Customer / Account.');
      return;
    }
    if (!form.taxMasterId) {
      toast.error('Please select a Tax Master.');
      return;
    }
    const pct = form.exemptionType === 'Full' ? 100 : Number(form.exemptionPercentage);
    if (form.exemptionPercentage === '' || !Number.isFinite(pct) || pct < 0 || pct > 100) {
      toast.error('Exemption percentage must be between 0 and 100.');
      return;
    }
    if (!form.exemptionName.trim()) {
      toast.error('Enter an exemption name.');
      return;
    }
    if (!form.validFrom) {
      toast.error('Valid From date is required.');
      return;
    }
    if (form.validTo && form.validTo < form.validFrom) {
      toast.error('Valid To cannot be earlier than Valid From.');
      return;
    }
    if (!form.approvalStatus) {
      toast.error('Please select an Approval Status.');
      return;
    }

    const record: TaxExemptionRecord = {
      id: editingId ?? crypto.randomUUID(),
      ...form,
      exemptionPercentage: String(pct),
      certificateNumber: form.certificateNumber.trim(),
      approvalStatus: form.approvalStatus,
    };

    const payload: Partial<TaxExemptionRecord> = record;
    if (saving) return;
    setSaving(true);
    try {
      if (certificate) {
        const reference = await uploadTaxCertificate(certificate);
        payload.certificateFileName = reference;
        // Keep the returned path for retry if saving the exemption fails.
        setForm(previous => ({ ...previous, certificateFileName: reference }));
        setCertificate(null);
      }
      if (await commit(editingId ?? undefined, payload)) resetForm();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Certificate upload failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleApprovalAction = async (
    item: TaxExemptionRecord,
    nextStatus: ExemptionApprovalStatus
  ) => {
    if (!await commit(item.id, { approvalStatus: nextStatus })) return;
    if (viewing?.id === item.id) {
      setViewing({ ...item, approvalStatus: nextStatus });
    }
  };

  return (
    <div className="space-y-5" inert={saving}>
      {kpi.isError && <p role="alert">Unable to load exemptions counts.{' '}
        <Button type="button" variant="outline" size="sm" onClick={() => kpi.refetch()}>Retry</Button>
      </p>}
      <div className={metricsGrid} aria-busy={kpi.isFetching}>
        <MasterKpiCard icon={ShieldCheck} value={kpis?.total ?? '\u2014'} label="Total Exemptions" tone="purple" />
        <MasterKpiCard icon={Hourglass} value={kpis?.pending ?? '\u2014'} label="Pending Approval" tone="amber" />
        <MasterKpiCard icon={CheckCircle2} value={kpis?.approved ?? '\u2014'} label="Approved" tone="green" />
        <MasterKpiCard icon={XCircle} value={kpis?.rejected ?? '\u2014'} label="Rejected" tone="rose" />
        <MasterKpiCard icon={Clock} value={kpis?.expiring ?? '\u2014'} label="Expiring Exemptions" tone="sky" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Tax Exemptions List */}
        <div className="xl:col-span-8">
          <SettingsPanel
            title={`Tax Exemptions List (${count})`}
            icon={ShieldCheck}
            actions={<div className="flex flex-wrap gap-2">
              {tools}
              <Button
                type="button"
                size="sm"
                onClick={resetForm}
                className="bg-[#6222cc] text-white hover:bg-[#521bb0]"
              >
                <Plus className="size-4 mr-1" />
                Add Exemption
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
                  placeholder="Search by exemption, certificate or status…"
                  className="pl-8"
                />
              </div>
              <select
                value={customerFilter}
                onChange={(e) => {
                  setCustomerFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Customer"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">Customer: All</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <select
                value={taxTypeFilter}
                onChange={(e) => {
                  setTaxTypeFilter(e.target.value);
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
                value={exemptionTypeFilter}
                onChange={(e) => {
                  setExemptionTypeFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Exemption Type"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">Exemption: All</option>
                <option value="Full">Full</option>
                <option value="Partial">Partial</option>
                <option value="Reduced">Reduced</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Approval Status"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="">Status: All</option>
                {approvalStatuses.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                    <th className="py-2.5 px-2">Customer Name</th>
                    <th className="py-2.5 px-2">Tax Name</th>
                    <th className="py-2.5 px-2">Exemption Type</th>
                    <th className="py-2.5 px-2">Percentage</th>
                    <th className="py-2.5 px-2">Certificate No.</th>
                    <th className="py-2.5 px-2">Valid From</th>
                    <th className="py-2.5 px-2">Valid To</th>
                    <th className="py-2.5 px-2">Approval Status</th>
                    <th className="py-2.5 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.map((ex) => {
                    const tm = taxMap.get(ex.taxMasterId);
                    return (
                      <tr
                        key={ex.id}
                        className={cn(
                          'hover:bg-slate-50/70',
                          editingId === ex.id && 'bg-purple-50/60'
                        )}
                      >
                        <td className="py-2.5 px-2 font-semibold text-slate-900">
                          {ex.accountName || accounts.find(a => a.id === ex.accountId)?.name || ex.accountId}
                          <div className="text-xs text-slate-500">{ex.exemptionName}</div>
                        </td>
                        <td className="py-2.5 px-2 text-slate-700">{tm?.name ?? '—'}</td>
                        <td className="py-2.5 px-2 text-slate-700">{ex.exemptionType}</td>
                        <td className="py-2.5 px-2 font-semibold text-slate-800">
                          {ex.exemptionPercentage}%
                        </td>
                        <td className="py-2.5 px-2 font-mono text-[11px] text-slate-700">
                          {ex.certificateNumber}
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap text-slate-600">
                          {ex.validFrom}
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap text-slate-600">
                          {ex.validTo || '—'}
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={cn(
                              'inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold',
                              APPROVAL_BADGE[ex.approvalStatus]
                            )}
                          >
                            {ex.approvalStatus}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => edit(ex.id, item => setViewing({ ...item, accountName: ex.accountName || accounts.find(a => a.id === item.accountId)?.name || item.accountId }))}
                            aria-label={`View exemption for ${ex.accountName}`}
                            className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            <Eye className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => edit(ex.id, handleEdit)}
                            aria-label={`Edit exemption for ${ex.accountName}`}
                            className="p-1 text-[#6222cc] hover:text-[#521bb0] cursor-pointer"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(ex)}
                            aria-label={`Delete exemption for ${ex.accountName}`}
                            className="p-1 text-rose-600 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                          {ex.approvalStatus === 'Pending' && (
                            <button
                              type="button"
                              onClick={() => handleApprovalAction(ex, 'Approved')}
                              aria-label={`Approve exemption for ${ex.accountName}`}
                              className="p-1 text-emerald-600 hover:text-emerald-700 cursor-pointer"
                            >
                              <FileCheck2 className="size-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {visible.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-xs text-slate-500">
                        No tax exemptions submitted yet. Use &ldquo;Add Exemption&rdquo; to submit a customer tax exemption request.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
              <span>
                Showing {count ? (safePage - 1) * PAGE_SIZE + 1 : 0}–
                {(safePage - 1) * PAGE_SIZE + visible.length} of {count} exemptions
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

        {/* Right: Add / Edit Tax Exemption Form */}
        <div className="xl:col-span-4">
          <SettingsPanel
            title={editingId ? 'Edit Tax Exemption' : 'Add Tax Exemption'}
            icon={ShieldCheck}
          >
            <form onSubmit={handleSave}>
              <fieldset disabled={saving} className="space-y-3">
              <SettingsField label="Exemption Name" required>
                <Input maxLength={200} value={form.exemptionName} onChange={e => setForm(f => ({ ...f, exemptionName: e.target.value }))} />
              </SettingsField>
              <SettingsField label="Customer / Account" required>
                <select
                  value={form.accountId}
                  disabled={loadingAccounts}
                  onChange={(e) => {
                    const acc = accounts.find((a) => a.id === e.target.value);
                    setForm((f) => ({
                      ...f,
                      accountId: e.target.value,
                      accountName: acc?.name ?? '',
                    }));
                  }}
                  className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                >
                  <option value="">
                    {loadingAccounts
                      ? 'Loading accounts…'
                      : accounts.length
                        ? 'Select Customer / Account'
                        : 'No accounts available'}
                  </option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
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

              <SettingsField label="Exemption Type" required>
                <select
                  value={form.exemptionType}
                  onChange={(e) => {
                    const nextType = e.target.value as ExemptionType;
                    setForm((f) => ({
                      ...f,
                      exemptionType: nextType,
                      exemptionPercentage: nextType === 'Full' ? '100' : f.exemptionPercentage === '100' ? '50' : f.exemptionPercentage,
                    }));
                  }}
                  className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                >
                  <option value="Full">Full (100%)</option>
                  <option value="Partial">Partial</option>
                  <option value="Reduced">Reduced</option>
                </select>
              </SettingsField>

              <SettingsField label="Exemption (%)" required>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="0.0001"
                  disabled={form.exemptionType === 'Full'}
                  value={form.exemptionType === 'Full' ? '100' : form.exemptionPercentage}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, exemptionPercentage: e.target.value }))
                  }
                />
              </SettingsField>

              <SettingsField label="Certificate Number">
                <Input
                  value={form.certificateNumber}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, certificateNumber: e.target.value }))
                  }
                  placeholder="e.g. EXM-2026-0041"
                />
              </SettingsField>

              <SettingsField label="Upload certificate">
                <Input key={editingId ?? 'new'} type="file" accept=".pdf,.png,.jpg,.jpeg"
                  onChange={e => { setCertificate(e.target.files?.[0] ?? null); e.target.value = ''; }} />
              </SettingsField>
              {certificate && <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate">{certificate.name}</span>
                <Button type="button" variant="outline" onClick={() => setCertificate(null)}>Remove file</Button>
              </div>}
              <SettingsField label="Certificate document reference">
                <Input disabled={!!certificate} maxLength={500} placeholder="Document URL or file reference" value={form.certificateFileName}
                  onChange={e => setForm(f => ({ ...f, certificateFileName: e.target.value }))} />
              </SettingsField>

              <SettingsField label="Valid From" required>
                <Input
                  type="date"
                  value={form.validFrom}
                  onChange={(e) => setForm((f) => ({ ...f, validFrom: e.target.value }))}
                />
              </SettingsField>

              <SettingsField label="Valid To">
                <Input
                  type="date"
                  value={form.validTo}
                  onChange={(e) => setForm((f) => ({ ...f, validTo: e.target.value }))}
                />
              </SettingsField>

              <SettingsField label="Description">
                <Textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Exemption remarks or authority reference"
                />
              </SettingsField>

              <SettingsField label="Approval Status" required>
                <select
                  id="ex-approval-status"
                  required
                  value={form.approvalStatus}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      approvalStatus: e.target.value as ExemptionApprovalStatus | '',
                    }))
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                >
                  <option value="">Select Approval Status</option>
                  {approvalStatuses.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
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
                  {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Save Exemption'}
                </Button>
              </div>
              </fieldset>
            </form>
          </SettingsPanel>
        </div>
      </div>

      {/* View & Approval Workflow Dialog */}
      <Dialog open={Boolean(viewing)} onOpenChange={() => setViewing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tax Exemption — {viewing?.accountName}</DialogTitle>
            <DialogDescription>
              Certificate: {viewing?.certificateNumber}
            </DialogDescription>
          </DialogHeader>
          {viewing && (
            <div className="space-y-2.5 text-xs">
              <div>
                <span className="text-slate-500">Tax Master:</span>{' '}
                <strong>{taxMap.get(viewing.taxMasterId)?.name ?? '—'}</strong>
              </div>
              <div>
                <span className="text-slate-500">Exemption:</span>{' '}
                <strong>
                  {viewing.exemptionType} ({viewing.exemptionPercentage}%)
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Validity:</span>{' '}
                <strong>
                  {viewing.validFrom} to {viewing.validTo || 'Open'}
                </strong>
              </div>
              {viewing.certificateFileName && (
                <div>
                  <span className="text-slate-500">Certificate reference:</span>{' '}
                  <strong>{viewing.certificateFileName}</strong>
                </div>
              )}
              <div>
                <span className="text-slate-500">Approval Status:</span>{' '}
                <span
                  className={cn(
                    'inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold',
                    APPROVAL_BADGE[viewing.approvalStatus]
                  )}
                >
                  {viewing.approvalStatus}
                </span>
              </div>
            </div>
          )}
          <DialogFooter className="flex-wrap gap-2">
            {viewing && viewing.approvalStatus === 'Pending' && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleApprovalAction(viewing, 'Rejected')}
                  className="border-rose-200 text-rose-700 hover:bg-rose-50"
                >
                  Reject
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleApprovalAction(viewing, 'Approved')}
                  className="bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  Approve
                </Button>
              </>
            )}
            {viewing && viewing.approvalStatus === 'Approved' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleApprovalAction(viewing, 'Revoked')}
                className="border-rose-200 text-rose-700 hover:bg-rose-50"
              >
                Revoke Exemption
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDeleteDialog
        isOpen={!!deleteTarget}
        title="Delete Tax Exemption"
        description={deleteTarget ? `Delete exemption for “${deleteTarget.accountName}”? This action cannot be undone.` : undefined}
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
