'use client';

import { Layers } from 'lucide-react';
import { ReportPage } from './ReportPage';
import { Chart, Donut, Metrics, Table, pair } from './ReportWidgets';

export function AddonSalesReportScreen() {
  return (
    <ReportPage report="addon-sales" title="Add-on Sales" icon={Layers}
      subtitle="Track billed add-ons, adoption and request conversion.">
      {data => <>
        <Metrics data={data} fields={[
          ['addon_revenue', 'Add-on revenue', 'inr'], ['addons_sold', 'Add-ons sold'],
          ['customers_with_addons', 'Customers with add-ons'], ['avg_addons_per_customer', 'Avg. add-ons per customer'],
          ['attach_rate', 'Attach rate', 'pct'],
        ]} />
        <div className={pair}>
          <Chart title="Add-on Sales Trend" rows={data.trend} toggle
            fields={[['revenue', 'Revenue', 'inr'], ['units', 'Units'], ['customers', 'Customers']]} />
          <Donut title="Revenue by Category" rows={data.by_category} label="category" metric="revenue" unit="inr" />
          <Table title="Top Performing Add-ons" rows={data.top_addons} columns={[
            ['name', 'Add-on'], ['units', 'Units'], ['customers', 'Customers'], ['revenue', 'Revenue', 'inr'],
          ]} />
          <Table title="Attach Rate by Product" rows={data.by_product} columns={[
            ['name', 'Product'], ['eligible_customers', 'Eligible'], ['customers', 'Buyers'], ['attach_rate', 'Attach rate', 'pct'],
          ]} />
          <Donut title="Sales by Customer Plan" rows={data.by_plan} metric="units" />
          <Table title="Add-on Conversion" rows={[{
            requests: data.kpis.requests, paid: data.kpis.paid_requests, rate: data.kpis.conversion_rate,
          }]} columns={[['requests', 'Requests'], ['paid', 'Paid requests'], ['rate', 'Conversion rate', 'pct']]} />
        </div>
      </>}
    </ReportPage>
  );
}
