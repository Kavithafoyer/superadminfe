export const USAGE_TABS = [
  { label: 'Overview', path: '/usage' },
  { label: 'Product Usage', path: '/usage/product-usage' },
  { label: 'Tenant Usage', path: '/usage/tenant-usage' },
  { label: 'Resource Usage', path: '/usage/resource-usage' },
  { label: 'API Usage', path: '/usage/api-usage' },
] as const;

export type UsageTabName = (typeof USAGE_TABS)[number]['label'];
