'use client';

import { CustomerSelect } from '@/components/customer/CustomerSelect';
import { useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { Button } from '@/components/ui/button';
import {
  useGetAccountFullListQuery,
  useGetCustomerSubscriptionPageQuery,
  useGetPlanByIdQuery,
  useGetPurchaseActivationLookupsQuery,
  useGetSubscriptionByIdQuery,
} from '@/service/api/superAdminService';

type Reference = number | { id: number } | null | undefined;
type Addon = { id: number; Addon_Name?: string; Addon_Code?: string; Price?: number; Currency_code?: string; Is_Deleted?: boolean };
type PlanAddon = Addon | number;

function referenceId(value: Reference) {
  return typeof value === 'object' ? value?.id : value;
}

export function formatPurchaseAmount(amount: number, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: /^[A-Z]{3}$/.test(currency) ? currency : 'INR' }).format(amount);
}

export function usePurchaseSubscription(isOpen: boolean, initial?: { customerId?: number; subscriptionId?: number }) {
  const [customerId, setCustomerId] = useState(initial?.customerId ? String(initial.customerId) : '');
  const [subscriptionId, setSubscriptionId] = useState(initial?.subscriptionId ? String(initial.subscriptionId) : '');
  const [page, setPage] = useState(1);
  const accounts = useGetAccountFullListQuery(undefined, { skip: !isOpen });
  const { data: lookups } = useGetPurchaseActivationLookupsQuery(undefined, { skip: !isOpen });
  const subscriptions = useGetCustomerSubscriptionPageQuery(
    isOpen && customerId ? { customerId, page } : skipToken,
    { refetchOnMountOrArgChange: true }
  );
  const detail = useGetSubscriptionByIdQuery(isOpen && subscriptionId ? subscriptionId : skipToken, {
    refetchOnMountOrArgChange: true,
  });
  const customer = accounts.data?.find((account) => String(account.id) === customerId);
  const subscription = detail.currentData;
  const belongsToCustomer = !!customer && String(referenceId(subscription?.Customer_Id)) === customerId &&
    String(subscription?.id) === subscriptionId && !subscription?.Is_Deleted && !subscription?.Is_Archived;
  const planId = belongsToCustomer ? referenceId(subscription.Plan_Id) : undefined;
  const planQuery = useGetPlanByIdQuery(isOpen && planId ? planId : skipToken);
  const plan = planQuery.currentData;
  const productId = referenceId(subscription?.Product_Id) ?? plan?.Product_id;
  const rawAmount = subscription?.SuscriptionAmount;
  const amount = rawAmount == null || rawAmount === '' ? NaN : Number(rawAmount);
  const currency = String(subscription?.Currency_Code || 'INR').toUpperCase();
  const productName = subscription?.product_name || subscription?.Product_Id?.Product_Name || plan?.product_name || plan?.Product_name ||
    lookups?.products?.find((product: { id: number }) => product.id === productId)?.Product_Name;
  const planName = plan?.Plan_Name || subscription?.Plan_Name;
  const editionId = referenceId(plan?.ProductEdition_id);
  const editionName = plan?.ProductEdition_Name || plan?.ProductEdition_id?.Edition_Name;
  const addonDetails = new Map<number, Addon>();
  for (const entry of [...(plan?.AllocatedAddons ?? []), ...(subscription?.AllocatedAddons ?? [])] as PlanAddon[]) {
    const id = referenceId(entry);
    if (!id) continue;
    const addon = typeof entry === 'object' ? entry :
      lookups?.addons?.find((item: Addon) => item.id === id) ?? { id };
    if (!addon.Is_Deleted) addonDetails.set(id, { ...addonDetails.get(id), ...addon });
  }
  const addons = Array.from(addonDetails.values());
  const users = Number(subscription?.Base_Users ?? plan?.No_Of_Users ?? 0) + Number(subscription?.Additional_users ?? 0);
  const storage = Number(subscription?.Basestorage_Size ?? plan?.AllocatedStorage ?? 0) + Number(subscription?.Additional_storage ?? 0);
  const validFrom = subscription?.start_date || subscription?.SubscriptionDate || undefined;
  const validTo = subscription?.end_date || undefined;
  const customerName = customer?.Organization_Name || customer?.Contact_Name || customer?.Account_Id;
  const selection = belongsToCustomer && plan && Number(plan.id) === planId && productId &&
    (!plan.Product_id || Number(plan.Product_id) === Number(productId)) && customerName && productName && planName &&
    Number.isFinite(amount) && amount >= 0 && amount < 10_000_000_000 && /^[A-Z]{3}$/.test(currency) && !planQuery.isError && !detail.isError && !accounts.isError && !subscriptions.isError &&
    !planQuery.isFetching && !detail.isFetching
    ? { customerId, customerName, subscriptionId, subscription, planId, planName, editionId, editionName,
        productId, productName, amount, currency, addons, users, storage, validFrom, validTo }
    : null;

  return {
    accounts, customerId, subscriptionId, setSubscriptionId, page, setPage, subscriptions, detail, planQuery, selection,
    selectCustomer(id: string) {
      setCustomerId(id);
      setSubscriptionId('');
      setPage(1);
    },
  };
}

const selectClass = 'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900';

export function PurchaseSubscriptionFields({ flow, locked, saved }: {
  flow: ReturnType<typeof usePurchaseSubscription>;
  locked?: boolean;
  saved?: { customerTenant: string; subscriptionCode?: string; amount?: number; currency?: string };
}) {
  const { accounts, customerId, subscriptions, detail, planQuery, selection, subscriptionId, page } = flow;
  const rows = subscriptions.currentData?.results?.filter(
    (row) => String(referenceId(row.Customer_Id)) === customerId
  ) ?? [];
  const currentSubscription = detail.currentData;
  const showSelectedOption = subscriptionId && !rows.some((row) => String(row.id) === subscriptionId);
  const showCustomerOption = customerId && !accounts.data?.some((account) => String(account.id) === customerId);
  const failure = [accounts, subscriptions, detail, planQuery].find((query) => query.isError);

  return (
    <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
      <label className="block font-semibold">
        Customer / Tenant
        <CustomerSelect required disabled={locked} value={customerId} onChange={(e) => flow.selectCustomer(e.target.value)} className={selectClass}>
          <option value="">{accounts.isFetching ? 'Loading customers…' : 'Select a customer'}</option>
          {showCustomerOption && <option value={customerId}>{saved?.customerTenant || customerId}</option>}
          {accounts.data?.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.Organization_Name || customer.Contact_Name || customer.Account_Id}
              {customer.Account_Id && (customer.Organization_Name || customer.Contact_Name) ? ` (${customer.Account_Id})` : ''}
            </option>
          ))}
        </CustomerSelect>
      </label>
      <label className="block font-semibold">
        Subscription
        <CustomerSelect
          required
          value={subscriptionId}
          disabled={locked || !customerId || subscriptions.isFetching}
          onChange={(e) => flow.setSubscriptionId(e.target.value)}
          className={selectClass}
        >
          <option value="">{subscriptions.isFetching ? 'Loading subscriptions…' : 'Select a subscription'}</option>
          {showSelectedOption && (
            <option value={subscriptionId}>
              {currentSubscription?.Subscription_Id || saved?.subscriptionCode || subscriptionId}
              {currentSubscription?.Subscription_Name ? ` / ${currentSubscription.Subscription_Name}` : ''}
            </option>
          )}
          {rows.map((row) => (
            <option key={row.id} value={row.id}>
              {row.Subscription_Id || row.id} · {row.Subscription_Name || row.Plan_Name || 'Subscription'}
            </option>
          ))}
        </CustomerSelect>
      </label>
      {!locked && customerId && (page > 1 || subscriptions.currentData?.next) && (
        <div className="flex items-center justify-between gap-2">
          <Button type="button" variant="outline" size="sm" disabled={page === 1 || subscriptions.isFetching}
            onClick={() => flow.setPage(page - 1)}>
            Previous
          </Button>
          <span>Page {page}</span>
          <Button type="button" variant="outline" size="sm" disabled={!subscriptions.currentData?.next || subscriptions.isFetching}
            onClick={() => flow.setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
      {failure ? (
        <div role="alert" className="flex items-center gap-2 text-rose-600">
          Could not load customer, subscription, or plan data.
          <Button type="button" variant="outline" size="sm" onClick={() => failure.refetch()}>Retry</Button>
        </div>
      ) : !accounts.isFetching && accounts.data?.length === 0 ? (
        <p role="status">No customers found.</p>
      ) : customerId && !subscriptions.isFetching && rows.length === 0 && !subscriptionId ? (
        <p role="status">No subscriptions found for this customer.</p>
      ) : subscriptionId && (detail.isFetching || planQuery.isFetching) ? (
        <p role="status">Loading subscription and plan details…</p>
      ) : subscriptionId && !selection ? (
        <p role="status">This subscription is missing valid customer, product, plan, or pricing details.</p>
      ) : null}
      {selection && (
        <div className="space-y-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
          <dl className="grid grid-cols-2 gap-3">
            <div><dt>Subscription status</dt><dd className="font-semibold capitalize">{selection.subscription.status?.replaceAll('_', ' ') || '—'}</dd></div>
            <div><dt>Billing period</dt><dd className="font-semibold">{selection.subscription.SubscriptionPeriod || '—'}</dd></div>
            <div><dt>Product</dt><dd className="font-semibold">{selection.productName}</dd></div>
            <div><dt>Plan / Edition</dt><dd className="font-semibold">{[selection.planName, selection.editionName].filter(Boolean).join(' / ')}</dd></div>
            <div><dt>Entitled users</dt><dd className="font-semibold">{selection.users}</dd></div>
            <div><dt>Storage</dt><dd className="font-semibold">{selection.storage} GB</dd></div>
            <div><dt>Valid from</dt><dd className="font-semibold">{selection.validFrom || '—'}</dd></div>
            <div><dt>Valid to</dt><dd className="font-semibold">{selection.validTo || '—'}</dd></div>
          </dl>
          <div>
            <p className="font-semibold">Plan and subscription add-ons</p>
            {selection.addons.length ? (
              <ul className="mt-1 space-y-1">
                {selection.addons.map((addon) => (
                  <li key={addon.id} className="flex justify-between gap-2">
                    <span>{addon.Addon_Name || addon.Addon_Code || `Add-on #${addon.id}`}</span>
                    {addon.Price != null && <span>{formatPurchaseAmount(addon.Price, addon.Currency_code || selection.currency)}</span>}
                  </li>
                ))}
              </ul>
            ) : <p className="mt-1">No add-ons</p>}
          </div>
          <div className="flex justify-between gap-2 border-t border-slate-200 pt-2 font-semibold dark:border-slate-800">
            <span>{locked && saved?.amount !== undefined ? 'Purchase amount' : 'Subscription amount'}</span>
            <span>{locked && saved?.amount !== undefined ? formatPurchaseAmount(saved.amount, saved.currency) : formatPurchaseAmount(selection.amount, selection.currency)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
