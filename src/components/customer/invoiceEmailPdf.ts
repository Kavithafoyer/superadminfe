import type { CompanyDetailsRecord } from '@/service/api/superAdminService';
import { invoicePrintHtml, type StandardInvoiceData } from '../Purchase & Activation/StandardInvoiceTemplate';

export async function invoiceEmailPdf(invoice: StandardInvoiceData, company?: CompanyDetailsRecord | null) {
  const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.setAttribute('sandbox', 'allow-same-origin');
  frame.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px;height:1200px;border:none';
  try {
    await new Promise<void>((resolve, reject) => {
      frame.onload = () => resolve();
      frame.onerror = reject;
      frame.srcdoc = invoicePrintHtml(invoice, company);
      document.body.appendChild(frame);
    });
    const sheet = frame.contentDocument?.querySelector<HTMLElement>('.wrap');
    if (!sheet) throw new Error('Invoice layout unavailable');
    const canvas = await html2canvas(sheet, { scale: 2, logging: false, backgroundColor: '#ffffff' });
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
    const width = Math.min(190, 277 * canvas.width / canvas.height);
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', (210 - width) / 2, 10, width, width * canvas.height / canvas.width);
    return pdf.output('blob');
  } finally {
    frame.remove();
  }
}
