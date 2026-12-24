import { checkRecipientEmail } from './ManualEmailInput';

export type ImportedContact = { name: string; email: string };
export type ContactImport = { filename: string; contacts: ImportedContact[]; duplicates: number; invalid: number; issues: string[];
  nameColumns: string[]; detectedNames: string[]; selectNameColumn: (column: string) => ContactImport;
};

const emailPattern = /^[a-z0-9!#$%&'*+/=?^_{}|~-]+(?:\.[a-z0-9!#$%&'*+/=?^_{}|~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const header = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(?:required|optional|mandatory)$/, '');
const emailHeader = /^(?:(?:primary|business|personal|work|contact|company|partner|customer|lead|recipient|official)?(?:email|mail)(?:id|address|s)?|eaddress)$/;
const nameHeader = /^(?:(?:recipient|contact|primarycontact|partner|lead|customer|employee|client|user|person|candidate|student|display|member|applicant|staff|salutation)?(?:full)?names?|contactperson(?:name)?|nameof(?:the)?(?:person|recipient|customer|employee|contact|candidate|client|student))$/;

function personName(value: string) {
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length <= 200 && !text.includes('@') && /\p{L}/u.test(text) ? text : '';
}

function parseContacts(tables: string[][][], filename: string, chosen = ''): ContactImport {
  const options = new Set<string>();
  const detected = new Set<string>();
  const unique = new Map<string, ImportedContact>();
  let duplicates = 0;
  let invalid = 0;
  const issues: string[] = [];
  for (const rows of tables) {
    const hasEmailHeader = (row: string[]) => row.some(v => emailHeader.test(header(v)) && !v.includes('@'));
    // Skip a title or instructions above the actual table.
    const firstEmail = rows.findIndex(hasEmailHeader);
    const combined = rows.findIndex(row => hasEmailHeader(row) && row.some(v => nameHeader.test(header(v)) || /^(first|last)name$/.test(header(v))));
    const first = combined >= 0 && !rows.slice(0, combined).some(row => row.some(v => v.includes('@'))) ? combined : firstEmail;
    const columns = first < 0 ? [] : rows[first].map(header);
    const emailColumns = columns.flatMap((field, i) => emailHeader.test(field) ? [i] : []);
    const headings = first < 0 ? [] : rows[first].map(v => v.trim());
    headings.forEach((v, i) => { if (v && !emailColumns.includes(i)) options.add(v); });
    const override = chosen ? headings.indexOf(chosen) : -1;
    const nameColumns = override >= 0 ? [override] : columns.flatMap((col, i) => nameHeader.test(col) ? [i] : []);
    nameColumns.sort((a, b) => Number(columns[b] === 'name') - Number(columns[a] === 'name'));
    const parts = [/^(?:lead|contact)?(?:firstname|givenname)$/, /^middlename$/, /^(?:lead|contact)?(?:lastname|surname|familyname)$/]
      .map(pattern => columns.findIndex(col => pattern.test(col)));
    for (const i of [...nameColumns, ...parts]) if (i >= 0) detected.add(headings[i]);
    for (const row of rows.slice(first + 1)) {
      const fields = emailColumns.length ? emailColumns.map(i => row[i] || '') : row;
      const name = nameColumns.map(i => personName(row[i] || '')).find(Boolean)
        || parts.map(i => personName(row[i] || '')).filter(Boolean).join(' ');
      let found = false;
      for (const field of fields) {
        const candidates = field.replace(/mailto:/gi, '').split(/[\s,;<>()[\]":]+/);
        for (const candidate of candidates) {
          if (!candidate.includes('@')) continue;
          found = true;
          const email = candidate.replace(/\.$/, '').toLowerCase();
          const problem = !emailPattern.test(email) ? 'Invalid email format' : checkRecipientEmail(email);
          if (problem) {
            issues.push(email + ' (' + problem + ')');
            invalid++;
            continue;
          }
          const offset = field.toLowerCase().indexOf(email);
          const before = field.slice(0, offset).replace(/[\s<:,-]+$/, '');
          const after = field.slice(offset + email.length).replace(/^[\s>:,;-]+/, '');
          const inferred = !columns.length && (field.match(/@/g)?.length === 1)
            ? row.filter(v => !v.includes('@')).map(personName).find(Boolean) || personName(before) || personName(after)
            : '';
          const label = name || inferred;
          const previous = unique.get(email);
          if (previous) {
            duplicates++;
            issues.push(email + ' (duplicate in file)');
            if (!previous.name) previous.name = label;
          } else {
            unique.set(email, { name: label, email });
          }
        }
      }
      if (emailColumns.length && !found && row.some(Boolean)) {
        invalid++;
        issues.push((fields.filter(Boolean).join(', ') || name || 'Empty email field') + ' (invalid or missing email)');
      }
    }
  }
  if (!unique.size && !issues.length) throw new Error('No valid email addresses found. Check the Email column or use a document with selectable text.');
  return { filename, contacts: Array.from(unique.values()), duplicates, invalid, issues,
    nameColumns: [...options], detectedNames: [...detected],
    selectNameColumn: column => parseContacts(tables, filename, column),
  };
}

async function pdfRows(bytes: Uint8Array) {
  const pdf = await import('pdfjs-dist');
  pdf.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  const task = pdf.getDocument({ data: bytes });
  try {
    const doc = await task.promise;
    const rows: string[][] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const text = await page.getTextContent();
      let line = '';
      for (const part of text.items) {
        if (!('str' in part)) continue;
        line += part.str;
        if (part.hasEOL) {
          rows.push([line.trim()]);
          line = '';
        }
      }
      if (line) rows.push([line.trim()]);
      page.cleanup();
    }
    return rows;
  } finally {
    await task.destroy();
  }
}

async function wordRows(bytes: Uint8Array) {
  const { unzipSync, strFromU8 } = await import('fflate');
  const files = unzipSync(bytes, { filter: file => file.name === 'word/document.xml' && file.originalSize <= 32 * 1024 * 1024 });
  if (!files['word/document.xml']) throw new Error('Could not read this Word file. Try exporting it as plain text.');
  const doc = new DOMParser().parseFromString(strFromU8(files['word/document.xml']), 'application/xml');
  const tables: string[][][] = [];
  const paragraphs: string[][] = [];
  const words = (el: Element) => Array.from(el.getElementsByTagNameNS('*', 't'), t => t.textContent).join('').trim();
  for (const table of Array.from(doc.getElementsByTagNameNS('*', 'tbl'))) {
    tables.push(Array.from(table.getElementsByTagNameNS('*', 'tr'),
      row => Array.from(row.getElementsByTagNameNS('*', 'tc'), words)));
  }
  for (const paragraph of Array.from(doc.getElementsByTagNameNS('*', 'p'))) {
    let parent = paragraph.parentElement;
    while (parent && parent.localName !== 'tc') parent = parent.parentElement;
    if (!parent) paragraphs.push([words(paragraph)]);
  }
  return [...tables, paragraphs];
}

export async function readRecipients(file: File): Promise<ContactImport> {
  if (!file.size || file.size > 5 * 1024 * 1024) throw new Error('Choose a non-empty file up to 5 MB.');
  const ext = file.name.split('.').pop()?.toLowerCase();
  const bytes = new Uint8Array(await file.arrayBuffer());
  let tables: string[][][];
  if (ext === 'txt') {
    const lines = new TextDecoder().decode(bytes).split(/\r?\n/);
    const delimiter = ['\t', ',', ';', '|'].find(separator =>
      lines[0].includes(separator) && lines[0].split(separator).some(v => emailHeader.test(header(v)) && !v.includes('@')));
    tables = [lines.map(line => delimiter ? line.split(delimiter).map(v => v.trim().replace(/^"|"$/g, '')) : [line.trim()])];
  } else if (ext === 'docx') {
    tables = await wordRows(bytes);
  } else if (ext === 'pdf') {
    tables = [await pdfRows(bytes)];
  } else if (ext && ['xlsx', 'xls', 'csv'].includes(ext)) {
    const XLSX = await import('xlsx');
    const book = XLSX.read(bytes, { type: 'array', codepage: 65001, cellHTML: false, cellFormula: false });
    tables = book.SheetNames.flatMap((name, i) => {
      if (book.Workbook?.Sheets?.[i]?.Hidden) return [];
      const sheet = book.Sheets[name];
      const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1');
      if ((range.e.r + 1) * (range.e.c + 1) > 1000000) throw new Error('The worksheet is too large. Export only the contact columns.');
      const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false, defval: '', blankrows: true });
      // Only expand explicit vertical merges. Ordinary empty cells must stay empty.
      for (const merge of sheet['!merges'] ?? []) {
        if (merge.s.c !== merge.e.c || merge.s.r === merge.e.r) continue;
        const col = merge.s.c - range.s.c;
        const top = merge.s.r - range.s.r;
        const value = rows[top]?.[col];
        if (!value || String(value).includes('@')) continue;
        for (let i = top + 1; i <= Math.min(merge.e.r - range.s.r, rows.length - 1); i++) {
          if (rows[i]?.some(Boolean) && !rows[i][col]) rows[i][col] = value;
        }
      }
      return [rows.map(row => Array.from(row, value => String(value ?? '').trim()))];
    });
  } else {
    throw new Error('Choose an Excel, CSV, TXT, DOCX or PDF file.');
  }
  return parseContacts(tables, file.name);
}
