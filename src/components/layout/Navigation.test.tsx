import { expect, it } from 'vitest';
import { getMenuGroups } from './Navigation';

it('keeps all 10 Product Management items alongside the rest of the sidebar navigation', () => {
  const groups = getMenuGroups();
  expect(groups.length).toBeGreaterThan(1);

  const productGroup = groups.find((g) => g.title === 'Product Management');
  expect(productGroup).toBeDefined();

  const productPaths = productGroup!.items.flatMap((item) => item.subItems?.map((sub) => sub.path) ?? []);
  expect(productPaths).toEqual([
    '/products/category',
    '/products/master',
    '/products/editions',
    '/products/modules',
    '/products/plans-pricing',
    '/products/configuration',
    '/products/trial-configuration',
    '/products/pricing',
    '/products/free-paid-plans',
    '/products/license-entitlements',
  ]);
});
