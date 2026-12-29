import { useMemo } from 'react';
import { useGetInvoiceFullListQuery, useGetPurchaseInvoiceListWithoutPaginationQuery,
  type InvoiceRecord } from '@/service/api/superAdminService';

export function useCustomerInvoices(customerId: string | undefined, skip: boolean, search?: string) {
  const options = { skip, refetchOnMountOrArgChange: true };
  const sales = useGetInvoiceFullListQuery({ customerId, search }, options);
  const purchases = useGetPurchaseInvoiceListWithoutPaginationQuery({ customer_id: customerId }, options);
  const invoicesData = useMemo(() => {
    const query = search?.trim().toLowerCase();
    const rows: InvoiceRecord[] = (purchases.isError ? [] : purchases.currentData ?? [])
      .filter(row => !row.Is_Deleted && (!customerId || String(row.Customer_Id?.id ?? row.Customer_Id) === customerId))
      .map(row => ({
        // Keep list keys distinct while retaining the ID required by PurchaseInvoiceAction.
        id: 'purchase-' + row.id,
        purchaseInvoiceId: row.id,
        Invoice_Id: row.Invoice_No,
        Invoice_Date: row.Invoice_Date,
        Customer_Id: row.Customer_Id,
        Customer_Name: row.customer_name || row.Customer_Name,
        InvoiceFor: row.product_plan_display || row.Product_Name || row.Plan_Edition_Name,
        InvoiceAmount: row.Amount_Excl_Tax,
        TaxAmount: row.Tax_Amount,
        NetAmount: row.Total_Amount,
        Payment_Status: row.Status,
        Currency: row.Currency,
        source: 'Purchase',
      }))
      .filter(row => !query || [row.Customer_Name, row.Invoice_Id, row.InvoiceFor]
        .some(value => value?.toLowerCase().includes(query)));
    return [...(sales.isError ? [] : sales.currentData ?? []), ...rows]
      .sort((a, b) => (b.Invoice_Date || '').localeCompare(a.Invoice_Date || ''));
  }, [customerId, search, sales.currentData, sales.isError, purchases.currentData, purchases.isError]);

  return {
    invoicesData,
    isLoading: sales.isLoading || purchases.isLoading,
    isFetching: sales.isFetching || purchases.isFetching,
    isError: sales.isError || purchases.isError,
    refetchInvoices() {
      if (skip) return;
      sales.refetch();
      purchases.refetch();
    },
  };
}
