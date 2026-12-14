'use client';

import { useState } from 'react';
import { ChartColumn, Coins, FileText, Layers, Percent } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { exportTax, useTaxSummaryQuery, type TaxInvoiceRow } from '@/service/api/taxMastersApi';
import { useTaxTable } from './useTaxTable';
import { SettingsPanel } from './SettingsControls';
import { MasterKpiCard } from './SettingsMasterShared';
import { tableStyle } from './MasterRecords';
import type { TaxMasterRef } from './taxMastersTypes';

const amount = (value: unknown) => value == null ? '—' :
  Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function TaxReportsTab({ taxMasters }: { taxMasters: TaxMasterRef[] }) {
  const [detail, setDetail] = useState<TaxInvoiceRow | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const invalidDates = Boolean(filters.fromdate) !== Boolean(filters.todate)
    || Boolean(filters.fromdate && filters.fromdate > filters.todate);
  const criteria = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
  const totals = useTaxSummaryQuery(criteria, { skip: invalidDates });
  const summary = totals.currentData?.summary as Record<string, number | string> | undefined;
  const breakdown = (totals.currentData?.tax_breakdown ?? []) as Record<string, string | number>[];
  const exemptions = (totals.currentData?.exemption_summary ?? {}) as Record<string, number>;
  const table = useTaxTable('InvoiceTaxDetail', page, setPage, 10, search, invalidDates ? {} : criteria, taxMasters);
  function change(key: string, value: string) {
    setFilters(previous => ({ ...previous, [key]: value }));
    setPage(1);
    setDetail(null);
  }

  return <div className="space-y-5">
    <SettingsPanel title="Report Filters" icon={ChartColumn} actions={
      <div className="flex gap-2">
        <Button variant="outline" disabled={invalidDates} onClick={() => {
          totals.refetch();
          table.list.refetch();
          setDetail(null);
        }}>Refresh</Button>
        <Button className="rounded-xl bg-[#6222cc] text-white hover:bg-[#521cb0]" disabled={invalidDates} onClick={async () => {
          if (!await exportTax('TaxReport', criteria)) toast.error('Report export failed.');
        }}>Export Report CSV</Button>
      </div>
    }>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {['fromdate', 'todate'].map(key => <label key={key} className="text-xs">
          {key === 'fromdate' ? 'Created from' : 'Created through'}
          <Input type="date" value={filters[key] ?? ''} onChange={e => change(key, e.target.value)} />
        </label>)}
        {Object.entries({ Country: taxMasters.map(t => t.country), Tax_Type: taxMasters.map(t => t.type) })
          .map(([key, values]) => <label key={key} className="grid text-xs">{key.replace('_', ' ')}
            <select className="h-8 rounded-md border bg-background px-2" value={filters[key] ?? ''}
              onChange={e => change(key, e.target.value)}>
              <option value="">All</option>
              {[...new Set(values.filter(Boolean))].map(v => <option key={v}>{v}</option>)}
            </select>
          </label>)}
      </div>
      {invalidDates && <p role="alert">Select both dates with the start on or before the end.</p>}
    </SettingsPanel>
    {!invalidDates && <>
      {totals.isError && <p role="alert">Could not load the report. Use Refresh to retry.</p>}
      {totals.isFetching && <p role="status">Loading report…</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MasterKpiCard icon={Layers} label="Invoice Tax Entries" value={summary?.invoice_tax_entries ?? '—'} tone="purple" />
        <MasterKpiCard icon={Coins} label="Taxable Amount" value={amount(summary?.total_taxable_amount)} tone="sky" />
        <MasterKpiCard icon={Percent} label="Tax Amount" value={amount(summary?.total_tax_amount)} tone="green" />
        <MasterKpiCard icon={FileText} label="Billed Amount" value={amount(summary?.total_billed_amount)} tone="amber" />
      </div>
      <SettingsPanel title="Tax Breakdown" icon={ChartColumn}>
        <div className="overflow-x-auto"><table className={tableStyle}>
          <thead><tr>{['Tax Code','Tax Name','Tax Type','Entries','Taxable','Tax','Billed'].map(k => <th key={k}>{k}</th>)}</tr></thead>
          <tbody>{breakdown.map((r, i) => <tr key={i}>
            <td>{r.Tax_Code}</td><td>{r.Tax_Name}</td><td>{r.Tax_Id__Tax_Type}</td><td>{r.invoice_count}</td>
            <td>{amount(r.taxable_amount)}</td><td>{amount(r.tax_amount)}</td><td>{amount(r.total_amount)}</td>
          </tr>)}</tbody>
        </table></div>
        {summary && !breakdown.length && <p>No matching tax entries.</p>}
        {Object.keys(exemptions).length > 0 && <p className="text-xs">Exemptions across all dates and countries · {
          Object.entries(exemptions).map(([label, count]) => label + ' ' + count).join(' · ')
        }</p>}
      </SettingsPanel>
      <SettingsPanel title={'Tax Transaction Details (' + table.count + ')'} icon={FileText} actions={table.tools}>
        <Input value={search} aria-label="Search tax details" placeholder="Search details by tax name, code or method"
          onChange={e => { setSearch(e.target.value); setPage(1); setDetail(null); }} />
        {detail && <div className="rounded-md border p-3 text-sm">
          <Button className="float-right" variant="outline" onClick={() => setDetail(null)}>Close</Button>
          <strong>{detail.invoiceNumber} · {detail.taxName} ({detail.taxRate}%)</strong>
          <p>{detail.calculationMethod} · Taxable {amount(detail.taxableAmount)} · Tax {amount(detail.taxAmount)} · Total {amount(detail.totalAmount)}</p>
        </div>}
        <div className="overflow-x-auto"><table className={tableStyle}>
          <thead><tr>{['Invoice','Tax Code','Tax Name','Rate','Method','Taxable','Tax','Total','Created'].map(k => <th key={k}>{k}</th>)}</tr></thead>
          <tbody>{table.visible.map(row => <tr key={row.id}>
            <td><button className="text-purple-700 underline" onClick={() => table.edit(row.id, item =>
              setDetail({ ...item, invoiceNumber: row.invoiceNumber }))}>{row.invoiceNumber}</button></td>
            <td>{row.taxCode}</td><td>{row.taxName}</td><td>{row.taxRate}%</td><td>{row.calculationMethod}</td>
            <td>{amount(row.taxableAmount)}</td><td>{amount(row.taxAmount)}</td><td>{amount(row.totalAmount)}</td>
            <td>{row.createdDate.slice(0, 10)}</td>
          </tr>)}</tbody>
        </table></div>
        <div className="flex items-center justify-between">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          {table.safePage} / {table.totalPages}
          <Button variant="outline" disabled={page >= table.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      </SettingsPanel>
    </>}
  </div>;
}
