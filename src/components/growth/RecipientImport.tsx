'use client';

import { useState } from 'react';
import { Upload } from 'lucide-react';
import { readRecipients, type ContactImport } from './readRecipients';

type Props = {
  batch: ContactImport | null;
  selected: Set<string>;
  onChange: (batch: ContactImport | null, selected: Set<string>) => void;
  busy: boolean;
  setBusy: (value: boolean) => void;
};

export function RecipientImport({ batch, selected, onChange, busy, setBusy }: Props) {
  const [problem, setProblem] = useState('');
  async function load(file: File) {
    setBusy(true);
    setProblem('');
    try {
      const result = await readRecipients(file);
      onChange(result, new Set());
    } catch (err) {
      setProblem(err instanceof Error ? err.message : 'Unable to read the file.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Import recipients" className="space-y-2 rounded-lg border border-purple-100 bg-purple-50/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-slate-800">Import recipients</strong>
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-purple-200 bg-white px-2.5 py-1.5 font-medium text-[#6222cc] focus-within:ring-2 focus-within:ring-purple-400">
          <Upload aria-hidden="true" className="size-3.5" />
          {busy ? 'Reading...' : batch ? 'Replace file' : 'Choose file'}
          <input type="file" className="sr-only" aria-label="Import recipient file" disabled={busy}
            accept=".csv,.xlsx,.xls,.txt,.docx,.pdf" onChange={event => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (file) void load(file);
            }} />
        </label>
      </div>
      <p className="text-[11px] text-slate-600">Excel, CSV, TXT, DOCX or text-based PDF · Up to 5 MB. For best results use Name and Email columns.</p>
      {problem && <p role="alert" className="break-words text-red-700">{problem} {batch && 'Previous file retained.'}</p>}
      {batch && (
        <fieldset disabled={busy} className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-medium" title={batch.filename}>{batch.filename}</span>
            <button type="button" className="shrink-0 text-purple-800 underline" onClick={() => { onChange(null, new Set()); setProblem(''); }}>Remove file</button>
          </div>
          <p role="status">{batch.contacts.length} unique · {batch.duplicates} duplicate · {batch.invalid} invalid or missing · {selected.size} selected</p>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={selected.size === batch.contacts.length}
              onChange={e => onChange(batch, new Set(e.target.checked ? batch.contacts.map(c => c.email) : []))} />
            Select all imported addresses
          </label>
          <div className="max-h-36 divide-y overflow-y-auto rounded-lg border bg-white">
            {batch.contacts.map(({ name, email }) => (
              <label key={email} className="flex cursor-pointer items-center gap-2 px-3 py-2 hover:bg-slate-50">
                <input type="checkbox" checked={selected.has(email)} onChange={e => {
                  const next = new Set(selected);
                  if (e.target.checked) next.add(email);
                  else next.delete(email);
                  onChange(batch, next);
                }} />
                <span className="min-w-0 break-words">
                  {name && <span className="block font-medium text-slate-800">{name}</span>}
                  {email}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </section>
  );
}
