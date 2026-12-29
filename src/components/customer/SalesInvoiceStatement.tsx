'use client';

import React from 'react';
import { FileText, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { InvoiceRecord } from '@/service/api/superAdminService';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
export function invoiceAmount(value: unknown, code = 'INR') {
  const formatter = code && code !== 'INR' && /^[A-Z]{3}$/.test(code)
    ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: code }) : currency;
  return value == null || value === '' || !Number.isFinite(Number(value)) ? '\u2014' : formatter.format(Number(value));
}

export function SalesInvoiceStatement({ invoice, onClose, onEdit, children }: {
  invoice: InvoiceRecord;
  onClose: () => void;
  onEdit?: () => void;
  children?: React.ReactNode;
}) {
  const contract = invoice.Subscription_Id?.Plan_Name || invoice.Subscription_Name || invoice.InvoiceFor;
  const customer = invoice.Customer_Name || invoice.Customer_Id?.Organization_Name;
  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent data-sales-statement="" className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <style>{`@media print {
          body:has([data-sales-statement]) > :not(:has([data-sales-statement])):not([data-sales-statement]),
          [data-slot="dialog-overlay"], [data-sales-statement] button, [data-sales-statement] [data-attachment] {display:none !important}
          [data-sales-statement] {position:static !important; translate:none !important; transform:none !important;
            max-height:none !important; overflow:visible !important; max-width:none !important; box-shadow:none !important}
        }`}</style>
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between gap-2 pr-6">
            <span className="flex items-center gap-2"><FileText className="size-5 text-blue-600" />Invoice {invoice.Invoice_Id || invoice.id}</span>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="size-4" />Print / Save PDF
            </Button>
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2 text-sm">
          <div className="grid grid-cols-2 gap-3 bg-muted/30 p-4 rounded-xl border border-border">
            <div>
              <span className="text-xs text-muted-foreground block">Customer</span>
              <span className="font-semibold text-foreground">{customer || '\u2014'}</span>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Contract</span>
              <span className="font-semibold text-foreground">{contract || '\u2014'}</span>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Invoice Date</span>
              <span className="font-semibold text-foreground">{invoice.Invoice_Date?.split('T')[0]}</span>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Payment Status</span>
              <span className="font-semibold text-foreground">{invoice.Payment_Status || 'Unknown'}</span>
            </div>
          </div>

          <div className="border border-border rounded-xl p-4 space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Base Commercial Amount</span>
              <span>{invoiceAmount(invoice.InvoiceAmount, invoice.Currency)}</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Applicable Tax</span>
              <span>{invoiceAmount(invoice.TaxAmount, invoice.Currency)}</span>
            </div>
            <div className="flex justify-between font-bold text-base text-foreground pt-2 border-t border-border">
              <span>Net Amount</span>
              <span>{invoiceAmount(invoice.NetAmount, invoice.Currency)}</span>
            </div>
          </div>
        </div>
        {children && <div data-attachment="">{children}</div>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
          {onEdit && <Button onClick={onEdit}>Edit This Invoice</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
