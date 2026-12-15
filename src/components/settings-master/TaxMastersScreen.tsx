'use client';

import { useState } from 'react';
import { CheckCircle2, Coins, FilePlus2, FileText, GitBranch, Layers, Link2, Pencil, Percent, Scale, Settings, ShieldCheck, Trash2 } from 'lucide-react';
import { z } from 'zod';
import { toast } from 'sonner';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { recordSchema, tableStyle } from './MasterRecords';
import { Button } from '@/components/ui/button';
import { useTaxOptions, useTaxTable } from './useTaxTable';
import { useTaxMasterKpiQuery, useTaxMasterLookupsQuery } from '@/service/api/taxMastersApi';
import { useCountryCurrencyOptionsQuery } from '@/service/api/countryCurrencyApi';
import { ChoiceField, metricsGrid, SwitchRow } from './RuleControls';
import { SettingsField, SettingsPanel, SettingsSelect, SettingsTransfer } from './SettingsControls';
import { MasterKpiCard, SettingsMasterHeader } from './SettingsMasterShared';
import { TaxRatesTab } from './TaxRatesTab';
import { TaxRulesTab } from './TaxRulesTab';
import { TaxMappingTab } from './TaxMappingTab';
import { TaxExemptionsTab } from './TaxExemptionsTab';
import { TaxReportsTab } from './TaxReportsTab';


const tabs = [
  { label: 'Tax Configuration', icon: Settings }, { label: 'Tax Rates', icon: Layers }, { label: 'Tax Rules', icon: Scale },
  { label: 'Tax Mapping', icon: Link2 }, { label: 'Exemptions', icon: ShieldCheck }, { label: 'Reports', icon: FileText },
] as const;
const taxTypes = ['GST', 'IGST', 'CGST', 'SGST', 'VAT', 'Custom'] as const;
const taxSchema = recordSchema.extend({
  type: z.string().refine(v => taxTypes.some(t => t === v), 'Select a valid tax type.'),
  name: recordSchema.shape.name.max(150),
  code: z.string().trim().max(100),
  country: z.string().trim().max(100),
  applies: z.string().trim().min(1, 'Select applicability.'),
  category: z.string().trim().max(100),
  description: z.string().max(500),
});
type Tax = z.infer<typeof taxSchema>;
const blank: Tax = {
  id: 'new', name: '', code: '', type: '', country: '',
  applies: '', category: '', active: true, description: '',
};
type Tab = typeof tabs[number]['label'];

export function TaxMastersScreen() {
  const [tab, setTab] = useState<Tab>('Tax Configuration');
  const kpi = useTaxMasterKpiQuery();
  const taxLookups = useTaxMasterLookupsQuery();
  const countryOptions = useCountryCurrencyOptionsQuery('Country');
  const taxTypeChoices = taxTypes;
  const applicabilityChoices = ['Goods', 'Services', 'Both'] as const;
  const categoryChoices = taxLookups.currentData?.categories ?? ['Standard', 'Reduced', 'Zero-rated', 'Exempt'];
  const statusChoices = ['Active', 'Inactive'];
  const countryChoices = countryOptions.currentData?.length
    ? Array.from(new Set(countryOptions.currentData.map((item) => String(item.Country_Name ?? '')).filter(Boolean)))
    : [];
  const masters = useTaxOptions('TaxMaster');
  const rates = useTaxOptions('TaxRate', tab !== 'Tax Rates');
  const rules = useTaxOptions('TaxRule', tab !== 'Tax Rules' && tab !== 'Tax Mapping');
  const options = [masters, rates, rules];
  const rows = masters.rows;
  const [row, setRow] = useState<Tax | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Tax | null>(null);
  const [pending, setPending] = useState<Tax[]>([]);
  function advance() {
    setRow(pending[0] ?? null);
    setPending(pending.slice(1));
  }
  function reviewImport(records: Tax[]) {
    const queue = records.map(tax => {
      const match = tax.code ? rows.find(r => r.code.toUpperCase() === tax.code.toUpperCase()) : undefined;
      return { ...tax, id: match?.id ?? 'new' };
    });
    setRow(queue[0]);
    setPending(queue.slice(1));
  }
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const table = useTaxTable('TaxMaster', page, setPage, 10, search, filters);
  function change(values: Partial<Tax>) {
    if (row) setRow({ ...row, ...values });
  }
  async function save() {
    const result = taxSchema.safeParse(row);
    if (!result.success) {
      toast.error(row ? result.error.issues[0].message : 'Add or edit a tax first.');
      return;
    }
    const tax = result.data;
    if (tax.code && rows.some(r => r.id !== tax.id && r.code.trim().toUpperCase() === tax.code.toUpperCase())) {
      toast.error('Tax codes must be unique.');
      return;
    }
    if (await table.commit(tax.id === 'new' ? undefined : tax.id, tax)) advance();
  }

  return <div className="min-h-screen space-y-5 bg-[#f8f9fc] p-4 pb-8 md:p-6 dark:bg-slate-950">
    <SettingsMasterHeader title="Tax Masters" breadcrumbs={['Tax Masters']} icon={Coins}
      subtitle="Define and manage tax types, tax rates, classifications and applicability for invoicing and billing." />
    <nav aria-label="Tax settings" className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xs sm:grid-cols-3 lg:grid-cols-6 dark:border-slate-800 dark:bg-slate-900">
      {tabs.map(({ label, icon: Icon }) => (
        <button
          key={label}
          type="button"
          aria-pressed={tab === label}
          className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs transition ${
            tab === label
              ? 'bg-[#6222cc] font-semibold text-white shadow-xs'
              : 'font-medium text-slate-600 hover:bg-purple-50/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
          onClick={() => setTab(label)}
        >
          <Icon className={`size-4 shrink-0 ${tab === label ? 'text-white' : 'text-[#6222cc]'}`} />
          <span className="truncate">{label}</span>
        </button>
      ))}
    </nav>
    {options.some(q => q.isError) && <p role="alert">Some tax records failed to load. <Button onClick={() => options.forEach(q => { if (q.isError) q.refetch(); })}>Retry</Button></p>}
    {options.some(q => q.isLoading) && <p role="status">Loading tax records?</p>}
    {tab === 'Tax Configuration' && <>
      <div className={metricsGrid}>
        <MasterKpiCard icon={Percent} value={kpi.currentData?.tax_types ?? 0} label="Tax Types" tone="purple" />
        <MasterKpiCard icon={Coins} value={kpi.currentData?.tax_rates ?? 0} label="Tax Rates" tone="green" />
        <MasterKpiCard icon={GitBranch} value={kpi.currentData?.tax_rules ?? 0} label="Tax Rules" tone="amber" />
        <MasterKpiCard icon={Link2} value={kpi.currentData?.tax_mappings ?? 0} label="Product/Service Mappings" tone="sky" />
        <MasterKpiCard icon={ShieldCheck} value={kpi.currentData?.tax_exemptions ?? 0} label="Exemptions" tone="rose" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8">
          <SettingsPanel title="Tax Masters List" icon={Layers} actions={
            <div className="flex flex-wrap gap-2">{table.tools}
              <SettingsTransfer rows={rows} filename="tax-masters" parse={data => taxSchema.array().min(1).parse(data)}
                onImport={records => reviewImport(records as Tax[])} />
              <Button className="rounded-xl bg-[#6222cc] text-white hover:bg-[#521cb0]" onClick={() => {
                setPending([]);
                setRow({
                  ...blank,
                  type: taxTypeChoices[0] ?? '',
                  country: countryChoices[0] ?? '',
                  applies: applicabilityChoices[0] ?? '',
                  category: categoryChoices[0] ?? '',
                });
              }}>Add Tax</Button></div>
          }>
            <div className="flex flex-wrap gap-2">
              <Input className="flex-1" aria-label="Search taxes" placeholder="Search name, code or type"
                value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
              {Object.entries({ Tax_Type: taxTypeChoices, Country: countryChoices, Status: statusChoices }).map(([key, choices]) =>
                <select key={key} aria-label={key.replace('_', ' ')} className="rounded-lg border border-slate-200 bg-white px-2.5 text-xs outline-none focus:border-[#6222cc]"
                  value={filters[key] ?? ''} onChange={e => { setFilters({ ...filters, [key]: e.target.value }); setPage(1); }}>
                  <option value="">All {key.replace('_', ' ')}</option>
                  {choices.map(choice => <option key={choice}>{choice}</option>)}
                </select>)}
            </div>
            <div className="overflow-x-auto">
              <table className={tableStyle} aria-label="Tax Masters List">
                <thead><tr>{['Tax Name','Code','Type','Applicability','Country','Status'].map(label => <th key={label}>{label}</th>)}<th className="text-right">Actions</th></tr></thead>
                <tbody>{table.visible.map(tax => <tr key={tax.id}>
                  <td>{tax.name}</td><td>{tax.code}</td><td>{tax.type}</td>
                  <td>{tax.applies}</td><td>{tax.country}</td>
                  <td>
                    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      tax.active
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80'
                        : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                    }`}>
                      {tax.active && <CheckCircle2 className="size-3 text-emerald-600" aria-hidden="true" />}
                      {tax.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap text-right"><div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#6222cc] transition hover:bg-purple-50 dark:text-purple-300 dark:hover:bg-purple-950/60"
                      onClick={() => table.edit(tax.id, data => { setPending([]); setRow(data as Tax); })}
                    >
                      <Pencil className="size-3.5" aria-hidden="true" /> Edit
                    </button>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      onClick={() => setDeleteTarget(tax)}
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" /> Delete
                    </button>
                  </div></td>
                </tr>)}</tbody>
              </table>
              {!table.count && !table.list.isFetching && !table.list.isError && <p>No matching taxes.</p>}
            </div>
            <div className="flex items-center justify-between">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
              {table.count} taxes · Page {table.safePage} / {table.totalPages}
              <Button variant="outline" disabled={page >= table.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          </SettingsPanel>
        </div>
        <div className="xl:col-span-4">
          <SettingsPanel title="Add / Edit Tax" icon={FilePlus2}>
            {pending.length > 0 && <p>Review each imported tax and save or cancel to continue. Remaining after this tax: {pending.length}</p>}
            {row ? <>
              <SettingsField label="Tax Type" required><SettingsSelect options={taxTypeChoices} value={row.type} onChange={e => change({ type: e.target.value })} /></SettingsField>
              <SettingsField label="Tax Name" required><Input value={row.name} onChange={e => change({ name: e.target.value })} /></SettingsField>
              <SettingsField label="Tax Code"><Input value={row.code} onChange={e => change({ code: e.target.value })} /></SettingsField>

              <SettingsField label="Country"><select className="h-8 rounded-md border bg-background px-2" value={row.country}
                onChange={e => change({ country: e.target.value })}>
                <option value="">Select country</option>
                {row.country && !countryChoices.includes(row.country) && <option value={row.country}>{row.country}</option>}
                {countryChoices.map(country => <option key={country} value={country}>{country}</option>)}
              </select></SettingsField>
              <ChoiceField label="Applicability" options={applicabilityChoices} value={row.applies} onChange={applies => change({ applies })} />
              <SettingsField label="Tax Category"><SettingsSelect options={Array.from(new Set(['', ...categoryChoices, row.category]))} value={row.category} onChange={e => change({ category: e.target.value })} /></SettingsField>
              <SwitchRow label="Status" checked={row.active} onChange={active => change({ active })}>{row.active ? 'Active' : 'Inactive'}</SwitchRow>
              <SettingsField label="Description"><Textarea value={row.description} maxLength={500} onChange={e => change({ description: e.target.value })} /></SettingsField>
              <div className="text-right text-muted-foreground">{row.description.length} / 500</div>
            </> : <p>Add a tax to configure its billing defaults.</p>}
          </SettingsPanel>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" className="rounded-xl" onClick={advance} disabled={!row}>Cancel</Button>
        <Button className="rounded-xl bg-[#6222cc] text-white hover:bg-[#521cb0]" onClick={save} disabled={!row}>Save Tax</Button>
      </div>
    </>}
    {tab === 'Tax Rates' && (
      <TaxRatesTab
        taxMasters={rows}
        rates={rates.rows}
      />
    )}
    {tab === 'Tax Rules' && (
      <TaxRulesTab
        taxMasters={rows}
        rules={rules.rows}
      />
    )}
    {tab === 'Tax Mapping' && (
      <TaxMappingTab
        taxMasters={rows}
        rules={rules.rows}
      />
    )}
    {tab === 'Exemptions' && (
      <TaxExemptionsTab
        taxMasters={rows}
      />
    )}
    {tab === 'Reports' && <TaxReportsTab taxMasters={rows} />}
    <ConfirmDeleteDialog
      isOpen={!!deleteTarget}
      title="Delete Tax"
      description={deleteTarget ? `Delete “${deleteTarget.name}” (${deleteTarget.code})? This action cannot be undone.` : undefined}
      onClose={() => setDeleteTarget(null)}
      onConfirm={async () => {
        if (!deleteTarget) return;
        const target = deleteTarget;
        setDeleteTarget(null);
        if (await table.commit(target.id) && row?.id === target.id) setRow(null);
      }}
    />
  </div>;
}
