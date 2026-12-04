'use client';

import type { FormEvent } from 'react';
import { Layers, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  useCreateActivationQueueMutation,
  useGetPurchaseActivationLookupsQuery,
} from '@/service/api/superAdminService';

interface Props {
  onClose: () => void;
  onSuccess: (created: Record<string, unknown>) => void;
}

const fieldClassName =
  'mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800';

export function CreateActivationRequestForm({ onClose, onSuccess }: Props) {
  const { data: lookups, isLoading, isError, refetch } = useGetPurchaseActivationLookupsQuery();
  const [createRequest, { isLoading: isSaving }] = useCreateActivationQueueMutation();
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
      created = await createRequest({
        Customer_Id: Number(fields.get('customer')),
        Product_Id: Number(fields.get('product')),
        ...(planId ? { Plan_Id: Number(planId) } : {}),
        Request_Type: fields.get('requestType'),
        Priority: fields.get('priority'),
        ...(notes ? { Notes: notes } : {}),
      }).unwrap();
    } catch (error) {
      const response = error as { data?: { Error?: string; detail?: string } };
      toast.error(response.data?.Error || response.data?.detail || 'Failed to create activation request.');
      return;
    }

    toast.success('Activation request created.');
    onSuccess(created);
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f3e8ff] text-[#6222cc]">
          <Layers className="h-4 w-4" />
        </span>
        <h2 className="flex-1 text-sm font-bold text-slate-900 dark:text-slate-100">
          Create Activation Request
        </h2>
        <Button type="button" variant="ghost" size="icon" onClick={onClose} disabled={isSaving} aria-label="Close create request form">
          <X className="h-4 w-4" />
        </Button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4 p-5 text-xs text-slate-700 dark:text-slate-300">
        <label className="block font-semibold">
          Customer / Tenant
          <select name="customer" required defaultValue="" className={fieldClassName}>
            <option value="" disabled>{isLoading ? 'Loading customers…' : 'Select a customer'}</option>
            {customers.map((customer: { id: number; Organization_Name?: string; Contact_Name?: string; Account_Id: string }) => (
              <option key={customer.id} value={customer.id}>
                {customer.Organization_Name || customer.Contact_Name || customer.Account_Id}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="font-semibold">
            Product
            <select name="product" required defaultValue="" className={fieldClassName}>
              <option value="" disabled>Select a product</option>
              {products.map((product: { id: number; Product_Name: string }) => (
                <option key={product.id} value={product.id}>{product.Product_Name}</option>
              ))}
            </select>
          </label>
          <label className="font-semibold">
            Plan / Edition
            <select name="plan" defaultValue="" className={fieldClassName}>
              <option value="">Select a plan (optional)</option>
              {plans.map((plan: { id: number; Plan_Name: string }) => (
                <option key={plan.id} value={plan.id}>{plan.Plan_Name}</option>
              ))}
            </select>
          </label>
          <label className="font-semibold">
            Request Type
            <select name="requestType" defaultValue="Activation" className={fieldClassName}>
              {['Activation', 'Add-on', 'Upgrade', 'Renewal'].map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
          <label className="font-semibold">
            Priority
            <select name="priority" defaultValue="Medium" className={fieldClassName}>
              {['Low', 'Medium', 'High'].map((priority) => (
                <option key={priority}>{priority}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="block font-semibold">
          Notes (optional)
          <textarea name="notes" rows={3} className={fieldClassName} />
        </label>
        {isError ? (
          <div role="alert" className="flex flex-wrap items-center gap-2 text-rose-600">
            Could not load request options.
            <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>Retry</Button>
          </div>
        ) : !isLoading && (!customers.length || !products.length) && (
          <p>Add a customer and product before creating a request.</p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving || isLoading || !customers.length || !products.length}
            className="bg-[#6222cc] text-white hover:bg-[#5219b0]"
          >
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Request
          </Button>
        </div>
      </form>
    </section>
  );
}
