import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { usePathname, useRouter } from 'next/navigation';
import { Navigation } from '@/components/layout/Navigation';
import { UsageScreen } from './UsageScreen';
import { USAGE_TABS } from './usageNavigation';

vi.mock('next/navigation', () => ({
  usePathname: vi.fn(),
  useRouter: vi.fn(),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/store/useStore', () => ({ useStore: () => ({ primaryColor: '#6222cc' }) }));
vi.mock('@/service/api/usageApi', () => ({
  getUsageOverview: vi.fn().mockResolvedValue(null),
  getProductMasterDropdownList: vi.fn().mockResolvedValue([]),
  invalidateUsageCache: vi.fn(),
}));
vi.mock('./ResourceUsageTab', () => ({ ResourceUsageTab: () => <p>Resource panel</p> }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('opens Usage in the sidebar and selects the panel from its route', async () => {
  vi.mocked(usePathname).mockReturnValue('/usage/resource-usage');
  vi.mocked(useRouter).mockReturnValue({
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  });

  render(<><Navigation /><UsageScreen /></>);

  expect((await screen.findByRole('button', { name: 'Usage' })).getAttribute('aria-expanded')).toBe('true');
  const pageTabs = screen.getByRole('navigation', { name: 'Usage analytics sections' });
  for (const { label, path } of USAGE_TABS) {
    const links = screen.getAllByRole('link', { name: label });
    expect(links).toHaveLength(2);
    expect(links.every((link) => link.getAttribute('href') === path)).toBe(true);
  }
  expect(within(pageTabs).getByRole('link', { name: 'Resource Usage' }).getAttribute('aria-current')).toBe('page');
  const sidebarResource = screen.getAllByRole('link', { name: 'Resource Usage' }).find((link) => !pageTabs.contains(link));
  expect(sidebarResource?.className).toContain('bg-[#24126a]');
  expect(screen.getByText('Resource panel')).toBeTruthy();
  expect(screen.queryByRole('link', { name: 'User Activity' })).toBeNull();
});
