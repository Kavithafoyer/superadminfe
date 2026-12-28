'use client';

import { useEffect, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { readRecipients, type ContactImport } from './readRecipients';

type Props = {
  selected: ReadonlyMap<string, { name: string }>;
  setReviewing: (active: boolean) => void;
  onImport: (batch: ContactImport) => void;
  busy: boolean;
  setBusy: (value: boolean) => void;
};

export function RecipientImport({ onImport, busy, setBusy, selected, setReviewing }: Props) {
  const [problem, setProblem] = useState('');
  const [batch, setBatch] = useState<ContactImport | null>(null);
  const [chosen, setChosen] = useState(new Set<string>());
  const [page, setPage] = useState(0);
  const [column, setColumn] = useState('');
  // A different name can be reviewed and applied without adding a second address.
  const available = batch?.contacts.filter(c => !selected.has(c.email) ||
    (c.name && c.name !== selected.get(c.email)?.name)) ?? [];
  const existing = batch?.contacts.filter(c => selected.has(c.email) &&
    (!c.name || c.name === selected.get(c.email)?.name)) ?? [];
  const included = available.filter(c => chosen.has(c.email));
  useEffect(() => () => setReviewing(false), [setReviewing]);

  function clear() {
    setReviewing(false);
    setBatch(null);
    setColumn('');
    setChosen(new Set());
    setPage(0);
  }
  async function load(file: File) {
    clear();
    setBusy(true);
    setProblem('');
    try {
      const result = await readRecipients(file);
      setReviewing(true);
      setBatch(result);
    } catch (err) {
      setProblem(err instanceof Error ? err.message : 'Unable to read the file.');
    } finally {
      setBusy(false);
    }
  }

  function downloadSample() {
    const csv = 'Name,Email\nAarav Sharma,aarav.sharma@company.com\nPriya Nair,priya.nair@enterprise.com\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'campaign_recipients_template.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section aria-label="Import recipients" className="space-y-2 rounded-lg bg-slate-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-slate-800">Import contacts</strong>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={downloadSample}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-purple-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#6222cc] hover:bg-purple-50"
          >
            <Download aria-hidden="true" className="size-3.5" />
            Sample CSV
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-purple-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#6222cc] hover:bg-purple-50 focus-within:ring-2 focus-within:ring-purple-400">
            <Upload aria-hidden="true" className="size-3.5" />
            {busy ? 'Reading...' : 'Browse files'}
            <input type="file" className="sr-only" aria-label="Import recipient file" disabled={busy}
              accept=".csv,.xlsx,.xls,.txt,.docx,.pdf" onChange={event => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (file) void load(file);
              }} />
          </label>
        </div>
      </div>
      <p className="text-xs text-slate-600">CSV, Excel, TXT, DOCX or text-based PDF up to 5 MB. Use Name and Email columns, or First Name, Last Name and Email. Review names before adding recipients.</p>
      {batch && <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="break-all">Review {batch.filename}</strong>
          <button type="button" onClick={clear} className="text-red-700">Remove file</button>
        </div>
        {batch.nameColumns.length > 0 && <label className="block space-y-1 font-medium">Name column
          <select className="block w-full rounded-md border bg-white p-2" value={column}
            onChange={event => {
              setColumn(event.target.value);
              setBatch(batch.selectNameColumn(event.target.value));
            }}>
            <option value="">Automatic{!column && (batch.detectedNames.length ? ' (' + batch.detectedNames.join(', ') + ')' : ' (no matching column)')}</option>
            {batch.nameColumns.map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>}
        <p role="status">{available.length} eligible / {batch.duplicates + existing.length} {batch.duplicates + existing.length === 1 ? 'duplicate' : 'duplicates'} / {batch.invalid} invalid or missing / {included.length} selected</p>
        <p className="text-slate-600">Addresses are checked for format and blocked domains. The server checks domains again before sending. This does not verify mailbox ownership.</p>
        {(batch.issues.length > 0 || existing.length > 0) && <details open>
          <summary className="cursor-pointer font-medium text-amber-800">Skipped entries</summary>
          <ul className="max-h-28 overflow-y-auto break-words py-1 text-amber-900">
            {batch.issues.slice(0, 100).map((issue, i) => <li key={i}>{issue}</li>)}
            {existing.slice(0, 100).map(c => <li key={c.email}>{c.email} (already selected)</li>)}
          </ul>
          {(batch.issues.length > 100 || existing.length > 100) && <p>Showing the first 100 issues per group.</p>}
        </details>}
        {available.length > 0 && <>
          <label className="flex items-center gap-2 font-medium">
            <input type="checkbox" checked={included.length === available.length}
              onChange={event => setChosen(new Set(event.target.checked ? available.map(c => c.email) : []))} />
            Select all imported addresses
          </label>
          <div className="max-h-52 divide-y overflow-y-auto">
            {available.slice(page * 50, page * 50 + 50).map(c => <label key={c.email} className="flex items-center gap-2 py-2">
              <input type="checkbox" checked={chosen.has(c.email)} onChange={event => {
                const next = new Set(chosen);
                if (event.target.checked) next.add(c.email); else next.delete(c.email);
                setChosen(next);
              }} />
              <span className="min-w-0 break-all"><strong className="mr-2">{c.name || 'Name not detected'}</strong>{c.email}{selected.has(c.email) && <span className="block text-purple-800">Update name only</span>}</span>
            </label>)}
          </div>
          {available.length > 50 && <div className="flex justify-between">
            <button type="button" disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page + 1} of {Math.ceil(available.length / 50)}</span>
            <button type="button" disabled={(page + 1) * 50 >= available.length} onClick={() => setPage(page + 1)}>Next</button>
          </div>}
          <button type="button" disabled={!included.length || busy} className="rounded-md bg-[#6222cc] px-3 py-2 font-medium text-white disabled:opacity-40"
            onClick={() => {
              onImport({ ...batch, contacts: included, duplicates: batch.duplicates + existing.length });
              clear();
            }}>Add selected ({included.length})</button>
        </>}
      </div>}
      {problem && <p role="alert" className="break-words text-red-700">{problem}</p>}
    </section>
  );
}
