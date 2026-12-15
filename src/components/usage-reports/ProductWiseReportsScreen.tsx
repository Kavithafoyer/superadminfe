'use client';

import { BarChart3 } from 'lucide-react';
import { ReportPage } from './ReportPage';
import { Chart, Donut, Metrics, Table, pair, revenueFields, productFields } from './ReportWidgets';
import type { Row, Trend } from '@/service/api/usageReportsApi';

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
          ...revenueFields, ['renewal_rate', 'Renewal rate', 'pct'],
        ]} />
        <Table title="Product-wise Performance" rows={data.products} columns={productFields} />
        <div className={pair}>
          <Donut title="Revenue by Product (MRR)" rows={data.products} metric="mrr" unit="inr" />
          <Donut title="Tenants by Product" rows={data.products} metric="total_tenants" />
        </div>
        <ProductTrend products={data.products ?? []} />
        <Chart title="Tenant Growth" rows={data.tenant_growth} fields={[['total', 'Total tenants'], ['new', 'New tenants']]} />
      </>}
    </ReportPage>
  );
}
