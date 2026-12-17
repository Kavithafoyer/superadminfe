import { describe, expect, it } from 'vitest';
import { getMenuGroups, isRouteActive } from '@/components/layout/Navigation';

describe('Navigation Website CMS -> Pegatto Website', () => {
  it('registers Pegatto Website as second item under Website CMS with 7 grouped sub-items', () => {
    const groups = getMenuGroups();
    const cmsGroup = groups.find((group) => group.title === 'Website CMS');

    expect(cmsGroup).toBeDefined();
    expect(cmsGroup?.items).toHaveLength(2);
    expect(cmsGroup?.items[0]?.label).toBe('Foyertech Website');

    const pegattoItem = cmsGroup?.items[1];
    expect(pegattoItem?.label).toBe('Pegatto Website');
    expect(pegattoItem?.path).toBe('/website-cms/pegatto/pages');
    expect(pegattoItem?.subItems).toEqual([
      { label: 'Pages & Overviews', path: '/website-cms/pegatto/pages' },
      { label: 'Blog & Content', path: '/website-cms/pegatto/blog' },
      { label: 'Landing Pages & Demos', path: '/website-cms/pegatto/landing-pages' },
      { label: 'Media Library', path: '/website-cms/pegatto/media' },
      { label: 'Site Settings', path: '/website-cms/pegatto/site-settings' },
      { label: 'Engagement', path: '/website-cms/pegatto/engagement' },
      { label: 'Email & SMTP', path: '/website-cms/pegatto/email' },
    ]);
  });

  it('matches Pages & Overviews for pages, product-pages, and detail routes without matching site-settings or landing-pages', () => {
    expect(isRouteActive('/website-cms/pegatto/pages', '/website-cms/pegatto/pages')).toBe(true);
    expect(
      isRouteActive('/website-cms/pegatto/pages', '/website-cms/pegatto/pages/home-page'),
    ).toBe(true);
    expect(isRouteActive('/website-cms/pegatto/pages', '/website-cms/pegatto/product-pages')).toBe(
      true,
    );
    expect(
      isRouteActive('/website-cms/pegatto/pages', '/website-cms/pegatto/product-pages/education'),
    ).toBe(true);
    expect(isRouteActive('/website-cms/pegatto/pages', '/website-cms/pegatto/site-settings')).toBe(
      false,
    );
    expect(isRouteActive('/website-cms/pegatto/pages', '/website-cms/pegatto/landing-pages')).toBe(
      false,
    );
    expect(
      isRouteActive('/website-cms/pegatto/site-settings', '/website-cms/pegatto/site-settings'),
    ).toBe(true);
    expect(
      isRouteActive('/website-cms/pegatto/site-settings', '/website-cms/pegatto/pages'),
    ).toBe(false);
  });

  it('matches Blog & Content and Landing Pages & Demos deep routes', () => {
    expect(isRouteActive('/website-cms/pegatto/blog', '/website-cms/pegatto/blog')).toBe(true);
    expect(isRouteActive('/website-cms/pegatto/blog', '/website-cms/pegatto/blog/posts/new')).toBe(
      true,
    );
    expect(isRouteActive('/website-cms/pegatto/blog', '/website-cms/pegatto/blog/posts/12')).toBe(
      true,
    );
    expect(isRouteActive('/website-cms/pegatto/blog', '/website-cms/pegatto/media')).toBe(false);

    expect(
      isRouteActive('/website-cms/pegatto/landing-pages', '/website-cms/pegatto/landing-pages'),
    ).toBe(true);
    expect(
      isRouteActive(
        '/website-cms/pegatto/landing-pages',
        '/website-cms/pegatto/landing-pages/new',
      ),
    ).toBe(true);
    expect(
      isRouteActive('/website-cms/pegatto/landing-pages', '/website-cms/pegatto/landing-pages/5'),
    ).toBe(true);
    expect(
      isRouteActive('/website-cms/pegatto/landing-pages', '/website-cms/pegatto/blog'),
    ).toBe(false);
  });

  it('matches Engagement for engagement subpaths and direct deep-link aliases', () => {
    expect(
      isRouteActive('/website-cms/pegatto/engagement', '/website-cms/pegatto/engagement'),
    ).toBe(true);
    expect(
      isRouteActive('/website-cms/pegatto/engagement', '/website-cms/pegatto/engagement/tab'),
    ).toBe(true);
    expect(
      isRouteActive('/website-cms/pegatto/engagement', '/website-cms/pegatto/comments'),
    ).toBe(true);
    expect(
      isRouteActive('/website-cms/pegatto/engagement', '/website-cms/pegatto/comments/42'),
    ).toBe(true);
    expect(
      isRouteActive('/website-cms/pegatto/engagement', '/website-cms/pegatto/newsletter'),
    ).toBe(true);
    expect(
      isRouteActive('/website-cms/pegatto/engagement', '/website-cms/pegatto/assessments'),
    ).toBe(true);
    expect(
      isRouteActive('/website-cms/pegatto/engagement', '/website-cms/pegatto/assessments/9'),
    ).toBe(true);
    expect(
      isRouteActive('/website-cms/pegatto/engagement', '/website-cms/pegatto/email'),
    ).toBe(false);
  });

  it('matches Media Library and Email & SMTP routes and subpaths', () => {
    expect(isRouteActive('/website-cms/pegatto/media', '/website-cms/pegatto/media')).toBe(true);
    expect(isRouteActive('/website-cms/pegatto/media', '/website-cms/pegatto/media/10')).toBe(
      true,
    );
    expect(isRouteActive('/website-cms/pegatto/email', '/website-cms/pegatto/email')).toBe(true);
    expect(isRouteActive('/website-cms/pegatto/email', '/website-cms/pegatto/email/smtp')).toBe(
      true,
    );
  });
});
