'use client';

import { useState } from 'react';
import { ChartColumn, Coins, FilePlus2, FileText, GitBranch, Layers, Link2, Percent, Scale, Settings, ShieldCheck } from 'lucide-react';
import { z } from 'zod';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { MasterRecordList, recordSchema, useMasterRecords } from './MasterRecords';
import { ChoiceField, metricsGrid, SwitchRow } from './RuleControls';
import { SettingsField, SettingsPanel, SettingsSelect, tabStyle } from './SettingsControls';
import { MasterKpiCard, SettingsMasterFooter, SettingsMasterHeader } from './SettingsMasterShared';
import { useSettingsDocument } from './SettingsTenant';
import { TaxRatesTab } from './TaxRatesTab';
import { TaxRulesTab } from './TaxRulesTab';
import { TaxMappingTab } from './TaxMappingTab';
import { TaxExemptionsTab } from './TaxExemptionsTab';
import { TaxReportsTab } from './TaxReportsTab';
import type {
  TaxExemptionRecord,
  TaxMappingRecord,
  TaxRateRecord,
  TaxRuleRecord,
} from './taxMastersTypes';

const tabs = [
  { label: 'Tax Configuration', icon: Settings }, { label: 'Tax Rates', icon: Layers }, { label: 'Tax Rules', icon: Scale },
  { label: 'Tax Mapping', icon: Link2 }, { label: 'Exemptions', icon: ShieldCheck }, { label: 'Reports', icon: FileText },
] as const;
const countries = { India: '🇮🇳', 'United Kingdom': '🇬🇧', 'United States': '🇺🇸', 'United Arab Emirates': '🇦🇪' };
const taxTypes = ['GST', 'IGST', 'CGST', 'SGST', 'VAT', 'Sales Tax', 'Service Tax', 'Other'] as const;
const applicability = ['Goods', 'Services', 'Both'] as const;
const entries = z.array(z.string().trim().min(1));
const taxSchema = recordSchema.extend({
  type: z.enum(taxTypes), code: z.string().trim().min(1, 'Enter a tax code.'),
  rate: z.string().regex(/^\d{1,3}(\.\d{1,2})?$/, 'Enter a percentage with up to two decimal places.').refine(v => Number(v) <= 100, 'Enter a rate between 0 and 100.'),
  country: z.enum(['India', 'United Kingdom', 'United States', 'United Arab Emirates']),
  applies: z.enum(applicability), category: z.enum(['Standard', 'Reduced', 'Zero-rated', 'Exempt']),
  description: z.string().max(500), rules: entries, mappings: entries, exemptions: entries,
});
type Tax = z.infer<typeof taxSchema>;
const standard: Tax = {
  id: 'gst18', name: 'GST – 18%', code: 'GST18', rate: '18.00', type: 'GST', country: 'India',
  applies: 'Both', category: 'Standard', active: true, description: 'Standard GST rate of 18% applicable on most goods and services.',
  rules: ['Domestic billing'], mappings: ['Implementation services', 'Software subscriptions'], exemptions: [],
};
function sample(code: string, type: Tax['type'], rate: string, overrides: Partial<Tax> = {}): Tax {
  return { ...standard, id: code.toLowerCase(), code, type, name: `${type} – ${Number(rate)}%`, rate,
    rules: [], mappings: [], exemptions: [], description: '', ...overrides };
}
const initial = [
  sample('GST05', 'GST', '5.00', { category: 'Reduced' }), sample('GST12', 'GST', '12.00', { category: 'Reduced' }), standard,
  sample('GST28', 'GST', '28.00'), sample('IGST18', 'IGST', '18.00', { rules: ['Interstate billing'] }),
  sample('VAT20', 'VAT', '20.00', { country: 'United Kingdom' }), sample('VAT05', 'VAT', '5.00', { country: 'United Arab Emirates' }),
  sample('GST00', 'GST', '0.00', { category: 'Exempt', exemptions: ['Exemption certificate on file'] }),
];
type Tab = typeof tabs[number]['label'];

export function TaxMastersScreen() {
  const records = useMasterRecords('tax-masters', initial, taxSchema, standard.id);
  const { row, rows, change } = records;
  const [tab, setTab] = useState<Tab>('Tax Configuration');

  const ratesDoc = useSettingsDocument<{ records: TaxRateRecord[] }>('tax-rates', { records: [] });
  const rulesDoc = useSettingsDocument<{ records: TaxRuleRecord[] }>('tax-rules', { records: [] });
  const mappingsDoc = useSettingsDocument<{ records: TaxMappingRecord[] }>('tax-mapping', { records: [] });
  const exemptionsDoc = useSettingsDocument<{ records: TaxExemptionRecord[] }>('tax-exemptions', { records: [] });

  function saveSubRecords<T>(
    docKey: string,
    setter: (next: { records: T[] }) => void,
    nextRecords: T[],
    mode: 'draft' | 'published',
    noun: string,
  ) {
    setter({ records: nextRecords });
    try {
      const prev = JSON.parse(localStorage.getItem(docKey) ?? '{}');
      const payload = mode === 'draft' ? { ...prev, draft: { records: nextRecords } } : { published: { records: nextRecords } };
      localStorage.setItem(docKey, JSON.stringify(payload));
      toast.success(mode === 'draft' ? `${noun} saved as draft.` : `${noun} saved.`);
    } catch {
      toast.success(`${noun} updated.`);
    }
  }

  function publish() {
    const codes = new Set<string>();
    for (const tax of rows) {
      const code = tax.code.trim().toUpperCase();
      if (code && codes.has(code)) {
        records.select(tax.id);
        setTab('Tax Configuration');
        toast.error('Tax codes must be unique.');
        return;
      }
      codes.add(code);
    }
    if (!records.publish()) setTab('Tax Configuration');
  }
  function add() {
    setTab('Tax Configuration');
    records.add({ ...standard, name: '', code: '', rate: '', rules: [], mappings: [], exemptions: [], description: '' });
  }

  return <div className="space-y-5 pb-8">
    <SettingsMasterHeader title="Tax Masters" breadcrumbs={['Tax Masters']} icon={Coins}
      subtitle="Define and manage tax types, tax rates, classifications and applicability for invoicing and billing." />
    <nav aria-label="Tax settings" className="flex gap-1 overflow-x-auto pb-1">
      {tabs.map(({ label, icon: Icon }) => <button key={label} type="button" aria-pressed={tab === label}
        className={tabStyle(tab === label)} onClick={() => setTab(label)}><Icon className="size-4 shrink-0" />{label}</button>)}
    </nav>
    {tab === 'Tax Configuration' && <>
      <div className={metricsGrid}>
        <MasterKpiCard icon={Percent} value={taxTypes.length} label="Tax Types" tone="purple" />
        <MasterKpiCard icon={Coins} value={rows.length} label="Tax Rates" tone="green" />
        <MasterKpiCard icon={GitBranch} value={rows.reduce((n, r) => n + r.rules.length, 0)} label="Tax Rules" tone="amber" />
        <MasterKpiCard icon={Link2} value={rows.reduce((n, r) => n + r.mappings.length, 0)} label="Product/Service Mappings" tone="sky" />
        <MasterKpiCard icon={ShieldCheck} value={rows.reduce((n, r) => n + r.exemptions.length, 0)} label="Exemptions" tone="rose" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8">
          <MasterRecordList title="Tax Masters List" noun="Tax" filename="tax-masters" rows={rows} schema={taxSchema}
            columns={[
              { label: 'Tax Name', cell: r => r.name || 'Untitled tax' }, { label: 'Tax Code', cell: r => r.code },
              { label: 'Tax Type', cell: r => r.type }, { label: 'Rate (%)', cell: r => r.rate === '' ? '—' : Number(r.rate).toFixed(2) },
              { label: 'Applicability', cell: r => <span className="rounded-full bg-purple-100 px-2 py-1 text-purple-900">{r.applies}</span> },
              { label: 'Country', cell: r => <span className="whitespace-nowrap">{countries[r.country]} {r.country}</span> },
            ]}
            filters={[{ label: 'Tax Type', get: r => r.type }, { label: 'Country', get: r => r.country }]}
            searchText={r => [r.name, r.code, r.type].join(' ')} placeholder="Search by tax name, code or type…"
            onAdd={add} onEdit={records.select} onRemove={records.remove} onImport={records.merge} />
        </div>
        <div className="xl:col-span-4">
          <SettingsPanel title="Add / Edit Tax" icon={FilePlus2}>
            {row ? <>
              <SettingsField label="Tax Type" required><SettingsSelect options={taxTypes} value={row.type} onChange={e => change({ type: e.target.value as Tax['type'] })} /></SettingsField>
              <SettingsField label="Tax Name" required><Input value={row.name} onChange={e => change({ name: e.target.value })} /></SettingsField>
              <SettingsField label="Tax Code" required><Input value={row.code} onChange={e => change({ code: e.target.value })} /></SettingsField>
              <SettingsField label="Rate (%)" required><Input type="number" min="0" max="100" step="0.01" value={row.rate} onChange={e => change({ rate: e.target.value })} /></SettingsField>
              <SettingsField label="Country" required><select className="h-8 rounded-md border bg-background px-2" value={row.country}
                onChange={e => change({ country: e.target.value as Tax['country'] })}>
                {taxSchema.shape.country.options.map(country => <option key={country} value={country}>{countries[country]} {country}</option>)}
              </select></SettingsField>
              <ChoiceField label="Applicability" options={applicability} value={row.applies} onChange={applies => change({ applies })} />
              <SettingsField label="Tax Category"><SettingsSelect options={taxSchema.shape.category.options} value={row.category} onChange={e => change({ category: e.target.value as Tax['category'] })} /></SettingsField>
              <SwitchRow label="Status" checked={row.active} onChange={active => change({ active })}>{row.active ? 'Active' : 'Inactive'}</SwitchRow>
              <SettingsField label="Description"><Textarea value={row.description} maxLength={500} onChange={e => change({ description: e.target.value })} /></SettingsField>
              <div className="text-right text-muted-foreground">{row.description.length} / 500</div>
            </> : <p>Add a tax to configure its billing defaults.</p>}
          </SettingsPanel>
        </div>
      </div>
      <SettingsMasterFooter primaryLabel="Save & Publish" onCancel={() => records.reset()} onSaveDraft={records.draft} onPrimary={publish} />
    </>}
    {tab === 'Tax Rates' && (
      <TaxRatesTab
        taxMasters={rows}
        rates={ratesDoc.value.records}
        onSaveRates={(next, mode) =>
          saveSubRecords('settings-master:v1:tax-rates', ratesDoc.setValue, next, mode, 'Tax rate')
        }
      />
    )}
    {tab === 'Tax Rules' && (
      <TaxRulesTab
        taxMasters={rows}
        rules={rulesDoc.value.records}
        onSaveRules={(next, mode) =>
          saveSubRecords('settings-master:v1:tax-rules', rulesDoc.setValue, next, mode, 'Tax rule')
        }
      />
    )}
    {tab === 'Tax Mapping' && (
      <TaxMappingTab
        taxMasters={rows}
        rules={rulesDoc.value.records}
        mappings={mappingsDoc.value.records}
        onSaveMappings={(next, mode) =>
          saveSubRecords('settings-master:v1:tax-mapping', mappingsDoc.setValue, next, mode, 'Tax mapping')
        }
      />
    )}
    {tab === 'Exemptions' && (
      <TaxExemptionsTab
        taxMasters={rows}
        exemptions={exemptionsDoc.value.records}
        onSaveExemptions={(next, mode) =>
          saveSubRecords('settings-master:v1:tax-exemptions', exemptionsDoc.setValue, next, mode, 'Tax exemption')
        }
      />
    )}
    {tab === 'Reports' && <TaxReportsTab taxMasters={rows} />}
  </div>;
}
