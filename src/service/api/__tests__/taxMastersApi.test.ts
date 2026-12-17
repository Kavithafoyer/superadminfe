import { describe, expect, it } from 'vitest';
import { decodeTax, encodeTax, type TaxResource } from '../taxMastersApi';

const examples = {
  TaxMaster: { Tax_Name: 'Test GST', Tax_Code: 'TST', Tax_Type: 'GST', Country: 'India',
    Applicability: 'Both', Tax_Category: 'Standard', Is_Active: false, Description: 'Test' },
  TaxRate: { Tax_Id: 1, Rate: '9.1234', Effective_From: '2026-01-01', Effective_To: null,
    Version: 2, Change_Reason: 'Review', Status: 'Published', Is_Active: true },
  TaxRule: { Tax_Id: 1, Rule_Name: 'Service', Rule_Code: 'S1', Transaction_Type: 'Addon',
    Applicability: 'Services', Calculation_Method: 'Inclusive', Priority: 3, Effective_From: '2026-01-01',
    Effective_To: null, Conditions: [{ key: 'country', operator: '=', value: 'India' }], Status: 'Draft', Is_Active: true },
  TaxMapping: { Mapping_Name: 'Service tax', Mapping_Type: 'Service', TaxRule_Id: 1, Product_Id: null,
    Plan_Id: null, Mapping_Reference_Id: 'Consulting', Effective_From: '2026-01-01',
    Effective_To: null, Status: 'Published', Is_Active: true },
  TaxExemption: { Exemption_Name: 'Education', Customer_Id: 1, Tax_Id: 1, Exemption_Type: 'Partial',
    Exemption_Percentage: '22.1234', Certificate_Number: 'ABC', Certificate_Document: 'files/cert.pdf',
    Valid_From: '2026-01-01', Valid_To: null, Reason: 'Eligibility', Approval_Status: 'Approved' },
  InvoiceTaxDetail: { Tax_Id: 1, TaxRate_Id: 1, TaxRule_Id: 1, Invoice_Id: null, InvoiceLineItem_Id: null,
    PurchaseInvoice_Id: null, Tax_Code: 'TST', Tax_Name: 'Test GST', Tax_Rate: 9.1234, Taxable_Amount: 100,
    Tax_Amount: 9.12, Total_Amount: 109.12, Calculation_Method: 'Exclusive', Created_Date: '2026-01-01T12:00:00Z' },
};

describe('Tax Django field contracts', () => {
  for (const resource of Object.keys(examples) as TaxResource[]) {
    it('round trips ' + resource + ' without leaking display fields', () => {
      const row = decodeTax(resource, { ...examples[resource], id: 1 });
      expect(encodeTax(resource, row)).toEqual(examples[resource]);
    });
  }

  it.each(['Addon', 'Storage', 'Service'])('maps %s references without stale product IDs', type => {
    const row = decodeTax('TaxMapping', { ...examples.TaxMapping, id: 1, Mapping_Type: type, Mapping_Reference_Id: '123' });
    expect(encodeTax('TaxMapping', { ...row, productId: '32', planId: '4' }))
      .toMatchObject({ Product_Id: null, Plan_Id: null, Mapping_Reference_Id: '123' });
  });
  it('maps plan and product primary keys independently', () => {
    expect(encodeTax('TaxMapping', { mappingType: 'Plan', productId: '9', planId: '7', taxRuleId: '4' }))
      .toEqual({ Mapping_Type: 'Plan', Product_Id: 9, Plan_Id: 7, TaxRule_Id: 4, Mapping_Reference_Id: null });
  });
  it('handles nested accounts and sends only approval status for approvals', () => {
    expect(decodeTax('TaxExemption', { ...examples.TaxExemption, id: 1, Customer_Id: { id: 3, Organization_Name: 'Alpha' } }))
      .toMatchObject({ accountId: '3', accountName: 'Alpha', exemptionName: 'Education' });
    expect(encodeTax('TaxExemption', { approvalStatus: 'Rejected' })).toEqual({ Approval_Status: 'Rejected' });
  });
  it('reads invoice identifiers from expanded records and preserves total precision', () => {
    expect(decodeTax('InvoiceTaxDetail', { ...examples.InvoiceTaxDetail, id: 10, Invoice_Id: { id: 3, Invoice_Id: 'INV03' } }))
      .toMatchObject({ invoiceId: '3', invoiceNumber: 'INV03', totalAmount: 109.12 });
    expect(decodeTax('InvoiceTaxDetail', { ...examples.InvoiceTaxDetail, id: 11, PurchaseInvoice_Id: { id: 2, Invoice_No: 'PI02' } }))
      .toMatchObject({ purchaseInvoiceId: '2', invoiceNumber: 'PI02' });
  });
  it('keeps object-shaped conditions when editing existing rules', () => {
    const row = decodeTax('TaxRule', { ...examples.TaxRule, id: 2, Conditions: { country: 'India' } });
    expect(encodeTax('TaxRule', row).Conditions).toEqual({ country: 'India' });
  });
});
