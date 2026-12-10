import { fetchFromApi } from '../apiClient';

export interface TaxDropdownProduct {
  id: string;
  name: string;
}

export interface TaxDropdownPlan {
  id: string;
  name: string;
  productId?: string;
}

export interface TaxDropdownAddon {
  id: string;
  name: string;
}

export interface TaxDropdownStorage {
  id: string;
  name: string;
}

export interface TaxDropdownAccount {
  id: string;
  name: string;
  country?: string;
}

export interface TaxInvoiceRow {
  id: string;
  invoiceNumber: string;
  customerName: string;
  transactionType: string;
  taxName: string;
  taxRate: number;
  taxableAmount: number;
  taxAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  invoiceDate: string;
  country: string;
  status: string;
}

function extractList(res: any): any[] {
  const raw = res?.results ?? res?.data ?? res;
  return Array.isArray(raw) ? raw : [];
}

export async function fetchTaxDropdownProducts(): Promise<TaxDropdownProduct[]> {
  try {
    const res = await fetchFromApi('superadmin/ProductDropdownAPI/');
    return extractList(res).map((item: any) => ({
      id: String(item.id ?? item.Product_Id ?? ''),
      name: String(item.name ?? item.Product_Name ?? 'Unnamed Product'),
    })).filter((p) => p.id);
  } catch {
    return [];
  }
}

export async function fetchTaxDropdownPlans(): Promise<TaxDropdownPlan[]> {
  try {
    const res = await fetchFromApi('superadmin/planCRUD/');
    return extractList(res).map((item: any) => ({
      id: String(item.id ?? item.Plan_Id ?? ''),
      name: String(item.Plan_Name ?? item.name ?? item.planname ?? 'Unnamed Plan'),
      productId: item.Product_Id !== undefined && item.Product_Id !== null
        ? String(typeof item.Product_Id === 'object' ? item.Product_Id.id : item.Product_Id)
        : item.Product !== undefined && item.Product !== null
          ? String(typeof item.Product === 'object' ? item.Product.id : item.Product)
          : undefined,
    })).filter((p) => p.id);
  } catch {
    return [];
  }
}

export async function fetchTaxDropdownAddons(): Promise<TaxDropdownAddon[]> {
  try {
    const res = await fetchFromApi('superadmin/AddonListAPI/');
    return extractList(res).map((item: any) => ({
      id: String(item.id ?? item.AddonMaster_Id ?? ''),
      name: String(item.addon_name ?? item.Addon_Name ?? item.name ?? 'Unnamed Add-on'),
    })).filter((a) => a.id);
  } catch {
    return [];
  }
}

export async function fetchTaxDropdownStorage(): Promise<TaxDropdownStorage[]> {
  try {
    const res = await fetchFromApi('superadmin/storagemasterlist/');
    return extractList(res).map((item: any) => ({
      id: String(item.id ?? item.Storage_Id ?? ''),
      name: String(item.Storage_Name ?? item.Size_Label ?? item.name ?? `Storage ${item.id ?? ''}`),
    })).filter((s) => s.id);
  } catch {
    return [];
  }
}

export async function fetchTaxDropdownAccounts(): Promise<TaxDropdownAccount[]> {
  try {
    const res = await fetchFromApi('superadmin/AccountFullList/?Is_Deleted=False');
    return extractList(res).map((item: any) => ({
      id: String(item.id ?? item.Account_Id ?? ''),
      name: String(
        item.Organization_Name ??
        item.Account_Name ??
        item.Customer_Name ??
        item.name ??
        'Unnamed Account'
      ),
      country: item.Country ? String(item.Country) : undefined,
    })).filter((a) => a.id);
  } catch {
    return [];
  }
}

export async function fetchTaxReportInvoices(): Promise<TaxInvoiceRow[]> {
  const results: TaxInvoiceRow[] = [];

  try {
    const invRes = await fetchFromApi('superadmin/InvoiceFullList/');
    extractList(invRes).forEach((inv: any, idx: number) => {
      const totalAmount = Number(inv.Total_Amount ?? inv.Amount ?? inv.TotalAmount ?? 0) || 0;
      const taxAmount = Number(inv.TaxAmount ?? inv.Tax_Amount ?? inv.PlanTaxAmount ?? 0) || 0;
      const taxRate = Number(inv.Tax_Percentage ?? inv.TaxRate ?? 0) || 0;
      const taxableAmount = Number(
        inv.Subtotal ?? inv.SubTotal ?? inv.Amount_Excl_Tax ?? Math.max(0, totalAmount - taxAmount)
      ) || 0;
      results.push({
        id: `inv-${inv.id ?? idx}`,
        invoiceNumber: String(inv.Invoice_Number ?? inv.Invoice_No ?? inv.id ?? `INV-${idx + 1}`),
        customerName: String(
          inv.Customer_Name ??
          inv.Customer_Id?.Organization_Name ??
          inv.Customer_Id?.name ??
          '—'
        ),
        transactionType: String(inv.InvoiceFor ?? inv.Transaction_Type ?? 'Subscription'),
        taxName: String(inv.Tax_Name ?? inv.Tax_Label ?? (taxRate ? `Tax (${taxRate}%)` : 'Standard Tax')),
        taxRate,
        taxableAmount,
        taxAmount,
        cgstAmount: Number(inv.CGST_Amount ?? inv.cgst_amount ?? 0) || 0,
        sgstAmount: Number(inv.SGST_Amount ?? inv.sgst_amount ?? 0) || 0,
        igstAmount: Number(inv.IGST_Amount ?? inv.igst_amount ?? 0) || 0,
        invoiceDate: String(inv.Invoice_Date ?? inv.Created_Date ?? '').slice(0, 10),
        country: String(inv.Country ?? 'India'),
        status: String(inv.Status ?? (inv.PaidFlag ? 'Paid' : 'Pending')),
      });
    });
  } catch {
    // Gracefully continue if InvoiceFullList is unreachable
  }

  try {
    const purRes = await fetchFromApi('superadmin/PurchaseInvoicelistwithoutpaginaton/');
    extractList(purRes).forEach((inv: any, idx: number) => {
      const totalAmount = Number(inv.Total_Amount ?? inv.Amount ?? 0) || 0;
      const taxAmount = Number(inv.Tax_Amount ?? inv.TaxAmount ?? 0) || 0;
      const taxRate = Number(inv.Tax_Percentage ?? inv.TaxRate ?? 0) || 0;
      const taxableAmount = Number(
        inv.Subtotal ?? inv.Amount_Excl_Tax ?? Math.max(0, totalAmount - taxAmount)
      ) || 0;
      results.push({
        id: `pinv-${inv.id ?? idx}`,
        invoiceNumber: String(inv.Invoice_No ?? inv.Invoice_Number ?? `PINV-${idx + 1}`),
        customerName: String(inv.Customer_Name ?? inv.Tenant_Name ?? '—'),
        transactionType: String(inv.Purchase_Type ?? inv.Transaction_Type ?? 'Purchase'),
        taxName: String(inv.Tax_Name ?? inv.Tax_Label ?? (taxRate ? `Tax (${taxRate}%)` : 'Purchase Tax')),
        taxRate,
        taxableAmount,
        taxAmount,
        cgstAmount: Number(inv.CGST_Amount ?? inv.cgst_amount ?? 0) || 0,
        sgstAmount: Number(inv.SGST_Amount ?? inv.sgst_amount ?? 0) || 0,
        igstAmount: Number(inv.IGST_Amount ?? inv.igst_amount ?? 0) || 0,
        invoiceDate: String(inv.Invoice_Date ?? inv.Created_Date ?? '').slice(0, 10),
        country: String(inv.Country ?? 'India'),
        status: String(inv.Payment_Status ?? inv.Status ?? 'Pending'),
      });
    });
  } catch {
    // Gracefully continue if PurchaseInvoicelistwithoutpaginaton is unreachable
  }

  return results;
}
