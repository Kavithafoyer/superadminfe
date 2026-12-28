'use client';

import { useRouter } from 'next/navigation';
import { Layers, Users, Headphones, Package, Mail } from 'lucide-react';
import type { CustomerRecord } from './customerData';

export function CustomerActions({ customer, onTab }: {
  customer?: CustomerRecord | null;
  onTab?: (tab: 'subscriptions' | 'tickets') => void;
}) {
  const router = useRouter();
  const id = encodeURIComponent(customer?.id ?? '');
  const view = (tab: 'subscriptions' | 'tickets') => onTab
    ? onTab(tab) : router.push(`/customer/overview?id=${id}&tab=${tab}`);
  const email = customer?.email?.trim();
  const actions = [
    { label: 'View Plan', icon: Layers, run: () => view('subscriptions') },
    { label: 'View Additional Users', icon: Users, run: () => router.push('/customer/additional-license?account=' + id) },
    { label: 'View Tickets', icon: Headphones, run: () => view('tickets') },
    { label: 'View Add-ons', icon: Package, run: () => router.push('/customer/addon-subscription?account=' + id) },
    { label: 'Quick Email', icon: Mail, disabled: !email, run: () => {
      if (email) window.location.href = 'mailto:' + encodeURIComponent(email).replace('%40', '@');
    } },
  ];
  return (
    <div className="grid min-w-0 gap-2">
      <p className="truncate text-xs text-muted-foreground">{customer?.name || 'Select a customer'}</p>
      {actions.map(({ label, icon: Icon, run, disabled }) => (
        <button key={label} type="button" onClick={run} disabled={!id || disabled}
          data-customer-tip={disabled ? 'No email address on this account' : undefined}
          className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 text-left text-xs font-semibold hover:bg-indigo-50 disabled:opacity-50 sm:min-h-9">
          <Icon className="size-4 shrink-0 text-indigo-600" />{label}
        </button>
      ))}
    </div>
  );
}
