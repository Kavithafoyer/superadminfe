'use client';

import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { ReportPage } from './ReportPage';
import { Chart, Donut, Metrics, Table, pair, subscriptionFields, productFields } from './ReportWidgets';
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
      </>}
    </ReportPage>
  );
}
