export type ImportedContact = { name: string; email: string };
export type ContactImport = { filename: string; contacts: ImportedContact[]; duplicates: number; invalid: number };

const emailPattern = /^[a-z0-9!#$%&'*+/=?^_{}|~-]+(?:\.[a-z0-9!#$%&'*+/=?^_{}|~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const header = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
const emailHeader = /^(?:(?:primary|business|personal|work|contact|company|partner|customer|lead|recipient|official)?(?:email|mail)(?:id|address|s)?|eaddress)$/;
const nameHeader = /^(?:name|fullname|recipientname|contactname|partnername|leadname|customername|legalname|tradename|companyname|company)$/;

function parseContacts(tables: string[][][], filename: string): ContactImport {
  const unique = new Map<string, ImportedContact>();
  let duplicates = 0;
  let invalid = 0;
  for (const rows of tables) {
    const first = rows.findIndex(row => row.some(v => emailHeader.test(header(v)) && !v.includes('@')));
    const columns = first < 0 ? [] : rows[first].map(header);
    const emailColumns = columns.flatMap((field, i) => emailHeader.test(field) ? [i] : []);
    const nameIndex = columns.findIndex(col => nameHeader.test(col));
    for (const row of rows.slice(first + 1)) {
      const fields = emailColumns.length ? emailColumns.map(i => row[i] || '') : row;
      const name = row[nameIndex] || ['firstname', 'lastname'].map(key => row[columns.indexOf(key)]).filter(Boolean).join(' ');
      let found = false;
      for (const field of fields) {
        const candidates = field.replace(/mailto:/gi, '').split(/[\s,;<>()[\]":]+/);
        for (const candidate of candidates) {
          if (!candidate.includes('@')) continue;
          found = true;
          const email = candidate.replace(/\.$/, '').toLowerCase();
          if (email.length > 254 || !emailPattern.test(email)) {
            invalid++;
            continue;
          }
          const prefix = field.slice(0, field.toLowerCase().indexOf(email)).replace(/[\s<:,-]+$/, '');
          const inferred = !columns.length && (row.find(v => v && !v.includes('@')) || prefix);
          const label = name || (inferred && inferred.length <= 80 && !inferred.includes('@') ? inferred : '');
          const previous = unique.get(email);
          if (previous) {
            duplicates++;
            if (!previous.name) previous.name = label;
          } else {
            unique.set(email, { name: label, email });
          }
        }
      }
      if (emailColumns.length && !found && row.some(Boolean)) invalid++;
    }
  }
  if (!unique.size) throw new Error('No valid email addresses found. Check the Email column or use a document with selectable text.');
  return { filename, contacts: Array.from(unique.values()), duplicates, invalid };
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
    tables = [new TextDecoder().decode(bytes).split(/\r?\n/).map(line => [line.trim()])];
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
      const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false, defval: '', blankrows: false });
      return [rows.map(row => row.map(value => String(value ?? '').trim()))];
    });
  } else {
    throw new Error('Choose an Excel, CSV, TXT, DOCX or PDF file.');
  }
  return parseContacts(tables, file.name);
}
