import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getMenuGroups, isRouteActive } from '@/components/layout/Navigation';
import {
  useGetFoyertechIndustriesQuery,
  useGetFoyertechPagesQuery,
  useGetFoyertechServicesQuery,
} from '@/service/api/foyertechCmsApi';
import { DocumentListScreen } from '../DocumentListScreen';

vi.mock('@/service/api/foyertechCmsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/service/api/foyertechCmsApi')>();
  return {
    ...actual,
    useGetFoyertechPagesQuery: vi.fn(),
    useGetFoyertechServicesQuery: vi.fn(),
    useGetFoyertechIndustriesQuery: vi.fn(),
  };
});

function idleQueryResult() {
  return {
    data: undefined,
    isLoading: false,
    isFetching: false,
    isError: false,
    error: undefined,
    refetch: vi.fn(),
  };
}

describe('Navigation Website CMS menu group', () => {
  it('contains Website CMS -> Foyertech Website with the 5 grouped sub-item routes', () => {
    const groups = getMenuGroups();
    const cmsGroup = groups.find((group) => group.title === 'Website CMS');

    expect(cmsGroup).toBeDefined();
    expect(cmsGroup?.items).toHaveLength(2);

    const foyertechItem = cmsGroup?.items.find((item) => item.label === 'Foyertech Website');
    expect(foyertechItem?.label).toBe('Foyertech Website');
    expect(foyertechItem?.path).toBe('/website-cms/foyertech/pages');
    expect(foyertechItem?.subItems).toEqual([
      { label: 'Content & Pages', path: '/website-cms/foyertech/pages' },
      { label: 'Blog & Articles', path: '/website-cms/foyertech/blog' },
      { label: 'Media Library', path: '/website-cms/foyertech/media' },
      { label: 'Site Settings', path: '/website-cms/foyertech/site-settings' },
      { label: 'Email & SMTP', path: '/website-cms/foyertech/email-configs' },
    ]);
  });

  it('highlights Content & Pages for pages, services, and industries routes', () => {
    expect(isRouteActive('/website-cms/foyertech/pages', '/website-cms/foyertech/pages/home-page')).toBe(true);
    expect(isRouteActive('/website-cms/foyertech/pages', '/website-cms/foyertech/services/ai-automation')).toBe(true);
    expect(isRouteActive('/website-cms/foyertech/pages', '/website-cms/foyertech/industries/education')).toBe(true);
    expect(isRouteActive('/website-cms/foyertech/pages', '/website-cms/foyertech/media')).toBe(false);
  });
});

describe('DocumentListScreen', () => {
  beforeEach(() => {
    vi.mocked(useGetFoyertechPagesQuery).mockReturnValue(
      idleQueryResult() as unknown as ReturnType<typeof useGetFoyertechPagesQuery>,
    );
    vi.mocked(useGetFoyertechServicesQuery).mockReturnValue(
      idleQueryResult() as unknown as ReturnType<typeof useGetFoyertechServicesQuery>,
    );
    vi.mocked(useGetFoyertechIndustriesQuery).mockReturnValue(
      idleQueryResult() as unknown as ReturnType<typeof useGetFoyertechIndustriesQuery>,
    );
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders global pages for kind="pages" and excludes site-settings', () => {
    vi.mocked(useGetFoyertechPagesQuery).mockReturnValue({
      data: [
        {
          id: 1,
          slug: 'home',
          title: 'Home Page',
          updated_at: '2026-12-01T10:30:00Z',
          updated_by: 1,
        },
        {
          id: 2,
          slug: 'site-settings',
          title: 'Site Settings',
          updated_at: '2026-12-01T11:00:00Z',
          updated_by: 1,
        },
        {
          id: 3,
          slug: 'about',
          title: 'About Us',
          updated_at: '2026-12-02T09:15:00Z',
          updated_by: 2,
        },
      ],
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetFoyertechPagesQuery>);

    render(<DocumentListScreen kind="pages" />);

    expect(useGetFoyertechPagesQuery).toHaveBeenCalledWith(undefined, { skip: false });
    expect(useGetFoyertechServicesQuery).toHaveBeenCalledWith(undefined, { skip: true });
    expect(useGetFoyertechIndustriesQuery).toHaveBeenCalledWith(undefined, { skip: true });

    expect(screen.getByRole('heading', { level: 1, name: 'Content & Pages' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Main Pages' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tab', { name: 'Service Pages' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Industry Pages' })).toBeTruthy();
    expect(screen.getByText('Home Page')).toBeTruthy();
    expect(screen.getByText('About Us')).toBeTruthy();
    expect(screen.queryByText('Site Settings')).toBeNull();
    expect(screen.queryByText('site-settings')).toBeNull();

    const homeLink = screen.getByRole('link', { name: /Home Page/i });
    expect(homeLink.getAttribute('href')).toBe('/website-cms/foyertech/pages/home');
    const aboutLink = screen.getByRole('link', { name: /About Us/i });
    expect(aboutLink.getAttribute('href')).toBe('/website-cms/foyertech/pages/about');
  });

  it('renders services sorted by display_order with #order badges and /services/<slug> chips', () => {
    vi.mocked(useGetFoyertechServicesQuery).mockReturnValue({
      data: [
        {
          id: 12,
          slug: 'cloud-devops',
          title: 'Cloud & DevOps',
          display_order: 3,
          updated_at: '2026-12-02T09:00:00Z',
          updated_by: 1,
        },
        {
          id: 10,
          slug: 'product-engineering',
          title: 'Product Engineering',
          display_order: 1,
          updated_at: '2026-12-01T08:00:00Z',
          updated_by: 1,
        },
        {
          id: 11,
          slug: 'ai-automation',
          title: 'AI & Automation',
          display_order: 2,
          updated_at: '2026-12-01T09:00:00Z',
          updated_by: 1,
        },
      ],
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetFoyertechServicesQuery>);

    render(<DocumentListScreen kind="services" />);

    expect(useGetFoyertechServicesQuery).toHaveBeenCalledWith(undefined, { skip: false });
    expect(useGetFoyertechPagesQuery).toHaveBeenCalledWith(undefined, { skip: true });

    const links = screen
      .getAllByRole('link')
      .filter((el) => el.getAttribute('href')?.startsWith('/website-cms/foyertech/services/'));
    expect(links.map((el) => el.getAttribute('href'))).toEqual([
      '/website-cms/foyertech/services/product-engineering',
      '/website-cms/foyertech/services/ai-automation',
      '/website-cms/foyertech/services/cloud-devops',
    ]);

    expect(screen.getByText('#1')).toBeTruthy();
    expect(screen.getByText('#2')).toBeTruthy();
    expect(screen.getByText('#3')).toBeTruthy();
    expect(screen.getByText('/services/product-engineering')).toBeTruthy();
    expect(screen.getByText('/services/ai-automation')).toBeTruthy();
    expect(screen.getByText('/services/cloud-devops')).toBeTruthy();
  });

  it('renders industries sorted by display_order with /industries/<slug> chips', () => {
    vi.mocked(useGetFoyertechIndustriesQuery).mockReturnValue({
      data: [
        {
          id: 21,
          slug: 'healthcare',
          title: 'Healthcare',
          display_order: 2,
          updated_at: '2026-12-03T10:00:00Z',
          updated_by: 1,
        },
        {
          id: 20,
          slug: 'fintech',
          title: 'Fintech',
          display_order: 1,
          updated_at: '2026-12-03T09:00:00Z',
          updated_by: 1,
        },
      ],
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetFoyertechIndustriesQuery>);

    render(<DocumentListScreen kind="industries" />);

    const links = screen
      .getAllByRole('link')
      .filter((el) => el.getAttribute('href')?.startsWith('/website-cms/foyertech/industries/'));
    expect(links.map((el) => el.getAttribute('href'))).toEqual([
      '/website-cms/foyertech/industries/fintech',
      '/website-cms/foyertech/industries/healthcare',
    ]);
    expect(screen.getByText('/industries/fintech')).toBeTruthy();
    expect(screen.getByText('/industries/healthcare')).toBeTruthy();
  });

  it('renders 6 skeleton cards while loading', () => {
    vi.mocked(useGetFoyertechPagesQuery).mockReturnValue({
      data: undefined,
      isLoading: true,
      isFetching: true,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetFoyertechPagesQuery>);

    const { container } = render(<DocumentListScreen kind="pages" />);

    const skeletonCards = container.querySelectorAll('[data-testid="cms-doc-skeleton-card"]');
    expect(skeletonCards).toHaveLength(6);
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThanOrEqual(6);
  });

  it('renders an error card with a Retry button that calls refetch()', () => {
    const refetch = vi.fn();
    vi.mocked(useGetFoyertechServicesQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isFetching: false,
      isError: true,
      error: { status: 500, data: { detail: 'Server unavailable' } },
      refetch,
    } as unknown as ReturnType<typeof useGetFoyertechServicesQuery>);

    render(<DocumentListScreen kind="services" />);

    expect(screen.getByText(/Server unavailable/i)).toBeTruthy();
    const retryButton = screen.getByRole('button', { name: 'Retry' });
    fireEvent.click(retryButton);
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('switches between Main Pages, Service Pages, and Industry Pages tabs', () => {
    vi.mocked(useGetFoyertechServicesQuery).mockReturnValue({
      data: [
        {
          id: 10,
          slug: 'ai-automation',
          title: 'AI & Automation',
          display_order: 1,
          updated_at: '2026-12-01T09:00:00Z',
          updated_by: 1,
        },
      ],
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetFoyertechServicesQuery>);

    render(<DocumentListScreen kind="pages" />);
    expect(screen.getByRole('tab', { name: 'Main Pages' }).getAttribute('aria-selected')).toBe('true');

    fireEvent.click(screen.getByRole('tab', { name: 'Service Pages' }));
    expect(screen.getByRole('tab', { name: 'Service Pages' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('AI & Automation')).toBeTruthy();
  });
});
