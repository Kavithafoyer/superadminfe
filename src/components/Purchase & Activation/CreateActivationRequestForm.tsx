'use client';

import { CustomerSelect } from '@/components/customer/CustomerSelect';
import type { FormEvent } from 'react';
import { Layers, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  useCreateActivationQueueMutation,
  useUpdateActivationQueueMutation,
  useGetPurchaseActivationLookupsQuery,
} from '@/service/api/superAdminService';

interface RequestEditRow {
  id: number;
  Customer_Id?: number;
  customer_name?: string;
  Product_Id?: number;
  product_name?: string;
  Plan_Id?: number;
  plan_edition_display?: string;
  Request_Type?: string;
  Priority?: string;
  Notes?: string;
}

interface Props {
  editRow?: RequestEditRow;
  onClose: () => void;
  onSuccess: (created: Record<string, unknown>) => void;
}

const fieldClassName =
  'mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800';

export function CreateActivationRequestForm({ onClose, onSuccess, editRow }: Props) {
  const { data: lookups, isLoading, isError, refetch } = useGetPurchaseActivationLookupsQuery();
  const [createRequest, { isLoading: isCreating }] = useCreateActivationQueueMutation();
  const [updateRequest, { isLoading: isUpdating }] = useUpdateActivationQueueMutation();
  const isSaving = isCreating || isUpdating;
  const customers = lookups?.customers ?? [];
  const products = lookups?.products ?? [];
  const plans = lookups?.plans ?? [];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    const fields = new FormData(event.currentTarget);
    const planId = fields.get('plan');
    const notes = String(fields.get('notes') ?? '').trim();
    let created;

    try {
      created = await (editRow ? updateRequest({ id: editRow.id, Priority: fields.get('priority'), Notes: notes || null }) : createRequest({
        Customer_Id: Number(fields.get('customer')),
        Product_Id: Number(fields.get('product')),
        ...(planId ? { Plan_Id: Number(planId) } : {}),
        Request_Type: fields.get('requestType'),
        Priority: fields.get('priority'),
        ...(notes ? { Notes: notes } : {}),
      })).unwrap();
    } catch (error) {
      const response = error as { data?: { Error?: string; detail?: string } };
      toast.error(response.data?.Error || response.data?.detail || (editRow ? 'Failed to update activation request.' : 'Failed to create activation request.'));
      return;
    }

    toast.success(editRow ? 'Activation request updated.' : 'Activation request created.');
    onSuccess(created);
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f3e8ff] text-[#6222cc]">
          <Layers className="h-4 w-4" />
        </span>
        <h2 className="flex-1 text-sm font-bold text-slate-900 dark:text-slate-100">
          {editRow ? 'Edit Activation Request' : 'Create Activation Request'}
        </h2>
        <Button type="button" variant="ghost" size="icon" onClick={onClose} disabled={isSaving} aria-label="Close create request form">
          <X className="h-4 w-4" />
        </Button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4 p-5 text-xs text-slate-700 dark:text-slate-300">
        <label className="block font-semibold">
          Customer / Tenant
          <CustomerSelect name="customer" disabled={Boolean(editRow)} required defaultValue={editRow?.Customer_Id ?? ""} className={fieldClassName}>
            <option value="" disabled>{isLoading ? 'Loading customers…' : 'Select a customer'}</option>
            {editRow?.Customer_Id && <option value={editRow.Customer_Id}>{editRow.customer_name || editRow.Customer_Id}</option>}
            {!editRow && customers.map((customer: { id: number; Organization_Name?: string; Contact_Name?: string; Account_Id: string }) => (
              <option key={customer.id} value={customer.id}>
                {customer.Organization_Name || customer.Contact_Name || customer.Account_Id}
              </option>
            ))}
          </CustomerSelect>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="font-semibold">
            Product
            <CustomerSelect name="product" disabled={Boolean(editRow)} required defaultValue={editRow?.Product_Id ?? ""} className={fieldClassName}>
              <option value="" disabled>Select a product</option>
              {editRow?.Product_Id && <option value={editRow.Product_Id}>{editRow.product_name || editRow.Product_Id}</option>}
            {!editRow && products.map((product: { id: number; Product_Name: string }) => (
                <option key={product.id} value={product.id}>{product.Product_Name}</option>
              ))}
            </CustomerSelect>
          </label>
          <label className="font-semibold">
            Plan / Edition
            <CustomerSelect name="plan" disabled={Boolean(editRow)} defaultValue={editRow?.Plan_Id ?? ""} className={fieldClassName}>
              <option value="">Select a plan (optional)</option>
              {editRow?.Plan_Id && <option value={editRow.Plan_Id}>{editRow.plan_edition_display || editRow.Plan_Id}</option>}
            {!editRow && plans.map((plan: { id: number; Plan_Name: string }) => (
                <option key={plan.id} value={plan.id}>{plan.Plan_Name}</option>
              ))}
            </CustomerSelect>
          </label>
          <label className="font-semibold">
            Request Type
            <CustomerSelect name="requestType" disabled={Boolean(editRow)} defaultValue={editRow?.Request_Type || "Activation"} className={fieldClassName}>
              {(editRow?.Request_Type ? [editRow.Request_Type] : ['Activation', 'Add-on', 'Upgrade', 'Renewal']).map((type) => (
                <option key={type}>{type}</option>
              ))}
            </CustomerSelect>
          </label>
          <label className="font-semibold">
            Priority
            <CustomerSelect name="priority" defaultValue={editRow?.Priority || "Medium"} className={fieldClassName}>
              {['Low', 'Medium', 'High'].map((priority) => (
                <option key={priority}>{priority}</option>
              ))}
            </CustomerSelect>
          </label>
        </div>
        <label className="block font-semibold">
          Notes (optional)
          <textarea name="notes" defaultValue={editRow?.Notes || ""} rows={3} className={fieldClassName} />
        </label>
        {!editRow && (isError ? (
          <div role="alert" className="flex flex-wrap items-center gap-2 text-rose-600">
            Could not load request options.
            <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>Retry</Button>
          </div>
        ) : !isLoading && (!customers.length || !products.length) && (
          <p>Add a customer and product before creating a request.</p>
        ))}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving || (!editRow && (isLoading || !customers.length || !products.length))}
            className="bg-[#6222cc] text-white hover:bg-[#5219b0]"
          >
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            {editRow ? 'Save Changes' : 'Create Request'}
          </Button>
        </div>
      </form>
    </section>
  );
}
