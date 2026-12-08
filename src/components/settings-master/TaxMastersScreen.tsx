'use client';

import { useState } from 'react';
import { ChartColumn, Coins, FilePlus2, FileText, GitBranch, Layers, Link2, Percent, Scale, Settings, ShieldCheck } from 'lucide-react';
import { z } from 'zod';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { MasterRecordList, recordSchema, tableStyle, useMasterRecords } from './MasterRecords';
import { ChoiceField, editorGrid, metricsGrid, SwitchRow } from './RuleControls';
import { SettingsField, SettingsPanel, SettingsSelect, tabStyle } from './SettingsControls';
import { MasterKpiCard, SettingsMasterFooter, SettingsMasterHeader } from './SettingsMasterShared';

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
const lists = { 'Tax Rules': 'rules', 'Tax Mapping': 'mappings', Exemptions: 'exemptions' } as const;

export function TaxMastersScreen() {
  const records = useMasterRecords('tax-masters', initial, taxSchema, standard.id);
  const { row, rows, change } = records;
  const [tab, setTab] = useState<Tab>('Tax Configuration');
  const [listInput, setListInput] = useState('');
  const property = tab === 'Tax Rules' || tab === 'Tax Mapping' || tab === 'Exemptions' ? lists[tab] : null;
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
        className={tabStyle(tab === label)} onClick={() => { setTab(label); setListInput(''); }}><Icon className="size-4 shrink-0" />{label}</button>)}
    </nav>
    <div className={metricsGrid}>
      <MasterKpiCard icon={Percent} value={taxTypes.length} label="Tax Types" tone="purple" />
      <MasterKpiCard icon={Coins} value={rows.length} label="Tax Rates" tone="green" />
      <MasterKpiCard icon={GitBranch} value={rows.reduce((n, r) => n + r.rules.length, 0)} label="Tax Rules" tone="amber" />
      <MasterKpiCard icon={Link2} value={rows.reduce((n, r) => n + r.mappings.length, 0)} label="Product/Service Mappings" tone="sky" />
      <MasterKpiCard icon={ShieldCheck} value={rows.reduce((n, r) => n + r.exemptions.length, 0)} label="Exemptions" tone="rose" />
    </div>
    {tab === 'Tax Configuration' && <div className={editorGrid}>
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
    </div>}
    {tab === 'Tax Rates' && <SettingsPanel title="Tax Rates" icon={Layers}>
      <div className="overflow-x-auto"><table className={tableStyle}><thead><tr><th>Tax Name</th><th>Code</th><th>Country</th><th>Rate (%)</th><th /></tr></thead>
        <tbody>{rows.map(tax => <tr key={tax.id}><td>{tax.name}</td><td>{tax.code}</td><td>{tax.country}</td><td>{tax.rate}%</td>
          <td><button type="button" className="font-semibold text-[#6222cc]" onClick={() => { records.select(tax.id); setTab('Tax Configuration'); }}>Edit rate</button></td></tr>)}</tbody></table></div>
    </SettingsPanel>}
    {property && <SettingsPanel title={tab} icon={tab === 'Tax Mapping' ? Link2 : tab === 'Exemptions' ? ShieldCheck : Scale}>
      {row ? <div className="max-w-2xl space-y-4">
        <SettingsField label="Tax"><select className="h-8 rounded border bg-background px-2" value={row.id} onChange={e => { records.select(e.target.value); setListInput(''); }}>
          {rows.map(tax => <option key={tax.id} value={tax.id}>{tax.name || 'Untitled tax'} ({tax.code})</option>)}
        </select></SettingsField>
        <ul className="divide-y">{row[property].map(item => <li key={item} className="flex items-center justify-between gap-3 py-2">
          {item}<button aria-label={`Remove ${item}`} className="text-[#6222cc]" onClick={() => change({ [property]: row[property].filter(entry => entry !== item) })}>Remove</button>
        </li>)}</ul>
        <form className="flex items-center gap-2" onSubmit={e => {
          e.preventDefault();
          const item = listInput.trim();
          if (item) change({ [property]: [...new Set([...row[property], item])] });
          setListInput('');
        }}>
          <Input aria-label={`New entry for ${tab}`} placeholder={tab === 'Tax Mapping' ? 'Product or service name' : 'Enter condition'} value={listInput} onChange={e => setListInput(e.target.value)} />
          <button disabled={!listInput.trim()} type="submit" className="rounded-md bg-[#6222cc] px-3 py-2 text-white disabled:opacity-50">Add</button>
        </form>
      </div> : <p>Add a tax in Tax Configuration to get started.</p>}
    </SettingsPanel>}
    {tab === 'Reports' && <SettingsPanel title="Tax Configuration by Country" icon={ChartColumn}>
      <div className="overflow-x-auto"><table className={tableStyle}><thead><tr><th>Country</th><th>Tax Rates</th><th>Active Rates</th><th>Mappings</th><th>Exemptions</th></tr></thead>
        <tbody>{Object.keys(countries).map(country => {
          const group = rows.filter(tax => tax.country === country);
          return <tr key={country}><td>{country}</td><td>{group.length}</td><td>{group.filter(tax => tax.active).length}</td>
            <td>{group.reduce((n, tax) => n + tax.mappings.length, 0)}</td><td>{group.reduce((n, tax) => n + tax.exemptions.length, 0)}</td></tr>;
        })}</tbody></table></div>
    </SettingsPanel>}
    <SettingsMasterFooter primaryLabel="Save & Publish" onCancel={() => { records.reset(); setListInput(''); }} onSaveDraft={records.draft} onPrimary={publish} />
  </div>;
}
