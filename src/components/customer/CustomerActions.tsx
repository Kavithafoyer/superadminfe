'use client';

import { overviewPosition } from './customerReturn';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { CustomerQuickEmail, type EmailContext } from './CustomerQuickEmail';
import { Layers, Headphones, Package, Mail } from 'lucide-react';
import type { CustomerRecord } from './customerData';

export function CustomerActions({ customer, onTab, emailContext }: {
  emailContext: EmailContext;
  customer?: CustomerRecord | null;
  onTab?: (tab: 'subscriptions' | 'tickets') => void;
}) {
  const router = useRouter();
  const [compose, setCompose] = useState(false);
  const id = encodeURIComponent(customer?.id ?? '');
  const view = (tab: 'subscriptions' | 'tickets') => onTab
    ? onTab(tab) : router.push(`/customer/overview?id=${id}&tab=${tab}`);
  function openRequests(page: 'addon-subscription') {
    const position = overviewPosition();
    router.push('/customer/' + page + '?account=' + id + '&overviewScroll=' + position);
  }
  const email = customer?.email?.trim();
  const actions = [
    { label: 'View Plan', icon: Layers, run: () => view('subscriptions') },
    { label: 'View Tickets', icon: Headphones, run: () => view('tickets') },
    // { label: 'View Add-ons', icon: Package, run: () => openRequests('addon-subscription') },
    { label: 'Quick Email', icon: Mail, disabled: !email, run: () => setCompose(true) },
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
      {compose && customer && email && <CustomerQuickEmail customer={customer} context={emailContext} close={() => setCompose(false)} />}
    </div>
  );
}
