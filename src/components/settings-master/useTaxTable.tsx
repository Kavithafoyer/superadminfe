'use client';

import { useEffect, useState } from 'react';
import type { TaxMasterRef } from './taxMastersTypes';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  encodeTax, exportTax, useLazyTaxListQuery, useLazyTaxDetailQuery, useTaxListQuery, useWriteTaxMutation,
  type TaxResource, type TaxRows, type Criteria,
} from '@/service/api/taxMastersApi';

export function useTaxOptions<R extends TaxResource>(resource: R, skip = false) {
  const query = useTaxListQuery({ resource, params: {}, all: true }, { skip });
  return { ...query, rows: (query.data?.rows ?? []) as TaxRows[R][] };
}

// Filter endpoints ignore search and several related fields. Apply those
// combinations to the complete collection, never to a single server page.
export function needsLocalTaxFilter(resource: TaxResource, criteria: Criteria) {
  return ('search' in criteria && Object.keys(criteria).length > 1)
    || (resource !== 'TaxMaster' && ('Country' in criteria || 'Tax_Type' in criteria))
    || (resource === 'TaxRule' && 'Applicability' in criteria)
    || (resource === 'TaxMaster' && criteria.Tax_Type === 'GST');
}

export function filterRows<R extends TaxResource>(resource: R, rows: TaxRows[R][], criteria: Criteria, masters: TaxMasterRef[]) {
  const byId = new Map(masters.map(t => [t.id, t]));
  return rows.filter(row => {
    const tax = 'taxMasterId' in row ? byId.get(row.taxMasterId) : undefined;
    const fields = encodeTax(resource, row);
    if (tax) Object.assign(fields, { Tax_Type: tax.type, Country: tax.country });
    return Object.entries(criteria).every(([key, value]) => {
      if (key === 'search') return [...Object.values(row), tax?.name, tax?.code]
        .some(v => String(v ?? '').toLowerCase().includes(String(value).toLowerCase()));
      if (key === 'fromdate' && 'createdDate' in row) return row.createdDate.slice(0, 10) >= String(value);
      if (key === 'todate' && 'createdDate' in row) return row.createdDate.slice(0, 10) <= String(value);
      if (key === 'Is_Active') return fields.Is_Active === (value === 'True');
      return String(fields[key]) === String(value);
    });
  });
}

function downloadRows(resource: TaxResource, rows: object[]) {
  if (!rows.length) return toast.info('No matching records to export.');
  const quote = (v: unknown) => {
    const text = typeof v === 'object' && v ? JSON.stringify(v) : String(v ?? '');
    return '"' + text.replace(/^[=+@-]/, "'export function useTaxTable").replaceAll('"', '""') + '"';
  };
  const keys = Object.keys(rows[0]);
  const csv = [keys, ...rows.map(row => keys.map(k => (row as Record<string, unknown>)[k]))]
    .map(line => line.map(quote).join(',')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  link.download = resource + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function useTaxTable<R extends TaxResource>(
  resource: R, page: number, setPage: (page: number) => void, size: number,
  search: string, filters: Record<string, string>, masters: TaxMasterRef[] = [],
) {
  const [term, setTerm] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const criteria: Criteria = Object.fromEntries(Object.entries(filters).filter(([,v]) => v));
  if (term) criteria.search = term;
  if (resource === 'TaxMaster' && criteria.Status) {
    criteria.Is_Active = criteria.Status === 'Active' ? 'True' : 'False';
    delete criteria.Status;
  }
  const local = needsLocalTaxFilter(resource, criteria);
  const list = useTaxListQuery(local ? { resource, params: {}, all: true }
    : { resource, params: { ...criteria, page, page_size: size } });
  const rows = (list.currentData?.rows ?? []) as TaxRows[R][];
  const matches = local ? filterRows(resource, rows, criteria, masters) : rows;
  const count = local ? matches.length : list.currentData?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(count / size));
  useEffect(() => {
    if (list.currentData && page > totalPages) setPage(totalPages);
  }, [list.currentData, page, totalPages, setPage]);

  const [loadAll] = useLazyTaxListQuery();
  const [detail, reading] = useLazyTaxDetailQuery();
  const [write, writing] = useWriteTaxMutation();
  async function edit(id: string, select: (row: TaxRows[R]) => void) {
    try {
      select(await detail({ resource, id }).unwrap() as TaxRows[R]);
    } catch {
      toast.error('Could not load this tax record.');
    }
  }
  async function commit(id?: string, record?: Partial<TaxRows[R]>) {
    if (writing.isLoading) return false;
    try {
      if (record) {
        await write({ resource, id, values: encodeTax(resource, record) }).unwrap();
      } else if (id) {
        await write({ resource, id, remove: true }).unwrap();
      } else return false;
      toast.success(record ? 'Tax record saved.' : 'Tax record deleted.');
      return true;
    } catch (error) {
      const data = (error as { data?: Record<string, unknown> }).data;
      const message = data && typeof data === 'object'
        ? Object.entries(data).map(([key, value]) => key + ' - ' + String(value)).join(' ? ')
        : error instanceof Error ? error.message : '';
      toast.error(message || 'Could not update this tax record.');
      return false;
    }
  }
  const tools = <div className="flex items-center gap-2">
    {list.isError ? <Button type="button" variant="outline" onClick={() => list.refetch()}>List failed. Retry</Button>
      : (list.isFetching || reading.isFetching || writing.isLoading) && <span role="status">Loading…</span>}
    <Button type="button" disabled={list.isFetching || list.isError} variant="outline" size="sm" onClick={async () => {
      if (local) return downloadRows(resource, matches);
      // The CSV views implement fewer filters than their list counterparts.
      if (Object.keys(criteria).some(key => ['Is_Active', 'Tax_Id', 'TaxRule_Id', 'Product_Id', 'Customer_Id', 'fromdate', 'todate'].includes(key))) {
        try {
          const all = await loadAll({ resource, all: true, params: {} }, true).unwrap();
          downloadRows(resource, filterRows(resource, all.rows as TaxRows[R][], criteria, masters));
        } catch {
          toast.error('Could not export the filtered records.');
        }
        return;
      }
      if (!await exportTax(resource, criteria)) toast.error('Tax export failed.');
    }}>Export CSV</Button>
  </div>;
  return { visible: local ? matches.slice((page - 1) * size, page * size) : rows, count, totalPages,
    safePage: Math.min(page, totalPages), tools, edit, commit, criteria, list };
}
