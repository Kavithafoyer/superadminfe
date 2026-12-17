'use client';

import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { ReportPage } from './ReportPage';
import { Chart, Donut, Metrics, Table, display, pair, subscriptionFields, productFields } from './ReportWidgets';
import { ReportCard } from './ReportsShell';
import type { Dashboard, Row, Trend } from '@/service/api/usageReportsApi';

function TenantBreakdown({ data }: { data: Dashboard }) {
  const [open, setOpen] = useState(false);
  return <section className="rounded-xl border border-slate-200 bg-white p-4">
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
      className="text-sm font-semibold text-violet-700">
      {open ? 'Hide tenant breakdown' : 'Show tenant breakdown'}
    </button>
    {open && <div className="mt-3 text-sm">
      <Metrics data={data} fields={[
        ['free_core_tenants', 'Free core tenants'], ['paying_tenants', 'Paying tenants'],
        ['trial_tenants', 'Trial tenants'], ['unclassified_tenants', 'Unclassified tenants'],
      ]} />
      {Number(data.kpis.unclassified_tenants) > 0 &&
        <p className="mt-2 text-xs text-slate-600">Unclassified tenants have no matching paid or trial subscription and no identified free plan.</p>}
    </div>}
  </section>;
}

function ProductTrend({ products }: { products: Row[] }) {
  const monthly = new Map<string, Trend>();
  products.forEach((product, i) => {
    if (!Array.isArray(product.trend)) return;
    for (const point of product.trend) {
      const row: Trend = monthly.get(point.month) ?? { month: point.month };
      row['product' + i] = point.mrr;
      monthly.set(point.month, row);
    }
  });
  return <Chart title="Revenue Trend by Product (MRR)" rows={[...monthly.values()]}
    fields={products.map((p, i) => ['product' + i, String(p.name || 'Unassigned'), 'inr'])} />;
}

export function ProductWiseReportsScreen() {
  return (
    <ReportPage report="product-wise-reports" title="Product-wise Reports" icon={BarChart3}
      subtitle="Compare product revenue, subscriptions and tenant growth.">
      {data => <>
        <Metrics data={data} fields={[
          ['total_tenants', 'Total tenants'], ['active_tenants', 'Active tenants'], ['new_tenants', 'New tenants in period'],
          ...subscriptionFields,
        ]} />
        <TenantBreakdown data={data} />
        <Table title="Product-wise Performance" rows={data.products} columns={productFields} />
        <div className={pair}>
          <Donut title="Revenue by Product (MRR)" rows={data.products} metric="mrr" unit="inr" />
          <Donut title="Tenants by Product" rows={data.products} metric="total_tenants" />
        </div>
        <ProductTrend products={data.products ?? []} />
        <div className={pair}>
          <Chart title="Tenant Growth" rows={data.tenant_growth} fields={[['total', 'Total tenants'], ['new', 'New tenants']]} />
          <Donut title="Tenants by Plan" rows={data.tenants_by_plan} />
        </div>
        {Array.isArray(data.products) && data.products.length > 0 && (() => {
          const topMrr = [...data.products].sort((a, b) => Number(b.mrr ?? 0) - Number(a.mrr ?? 0))[0];
          const topActive = [...data.products].sort((a, b) => Number(b.active_tenants ?? 0) - Number(a.active_tenants ?? 0))[0];
          const topRenewal = [...data.products].sort((a, b) => Number(b.renewal_rate ?? -1) - Number(a.renewal_rate ?? -1))[0];
          return (
            <ReportCard title="Key Highlights">
              <div className="grid gap-3 sm:grid-cols-3 text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <p className="text-slate-500">Top Product (MRR)</p>
                  <p className="mt-1 font-bold text-slate-900">{String(topMrr?.name || '—')}</p>
                  <p className="text-violet-700 font-semibold">{display(topMrr?.mrr, 'inr')}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <p className="text-slate-500">Highest Active Tenants</p>
                  <p className="mt-1 font-bold text-slate-900">{String(topActive?.name || '—')}</p>
                  <p className="text-violet-700 font-semibold">{display(topActive?.active_tenants)} active</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <p className="text-slate-500">Best Renewal Rate</p>
                  <p className="mt-1 font-bold text-slate-900">{String(topRenewal?.name || '—')}</p>
                  <p className="text-violet-700 font-semibold">{display(topRenewal?.renewal_rate, 'pct')}</p>
                </div>
              </div>
            </ReportCard>
          );
        })()}
      </>}
    </ReportPage>
  );
}
