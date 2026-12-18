import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FoyertechBlogPage from '@/app/(authenticated)/website-cms/foyertech/blog/page';
import FoyertechNewBlogPostPage from '@/app/(authenticated)/website-cms/foyertech/blog/posts/new/page';
import FoyertechEditBlogPostPage from '@/app/(authenticated)/website-cms/foyertech/blog/posts/[id]/page';

const { notFoundMock } = vi.hoisted(() => ({
  notFoundMock: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

vi.mock('next/navigation', () => ({
  notFound: notFoundMock,
}));

vi.mock('@/components/website-cms/foyertech/blog/FoyertechBlogHub', () => ({
  FoyertechBlogHub: () => (
    <div data-testid="foyertech-blog-hub">FoyertechBlogHub</div>
  ),
}));

vi.mock(
  '@/components/website-cms/foyertech/blog/FoyertechBlogPostEditorScreen',
  () => ({
    FoyertechBlogPostEditorScreen: ({
      mode,
      postId,
    }: {
      mode: 'create' | 'edit';
      postId?: number;
    }) => (
      <div
        data-testid="foyertech-blog-post-editor-screen"
        data-mode={mode}
        data-post-id={postId ?? ''}
      >
        Editor:{mode}:{postId ?? 'new'}
      </div>
    ),
  })
);

describe('Foyertech Blog App Router pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders FoyertechBlogHub at /website-cms/foyertech/blog', () => {
    render(<FoyertechBlogPage />);

    expect(screen.getByTestId('foyertech-blog-hub')).toBeTruthy();
  });

  it('renders FoyertechBlogPostEditorScreen in create mode at /website-cms/foyertech/blog/posts/new', () => {
    render(<FoyertechNewBlogPostPage />);

    const editor = screen.getByTestId('foyertech-blog-post-editor-screen');
    expect(editor.getAttribute('data-mode')).toBe('create');
    expect(editor.getAttribute('data-post-id')).toBe('');
  });

  it('renders FoyertechBlogPostEditorScreen in edit mode for a valid numeric post id', async () => {
    const element = await FoyertechEditBlogPostPage({
      params: Promise.resolve({ id: '12' }),
    });
    render(element);

    expect(notFoundMock).not.toHaveBeenCalled();
    const editor = screen.getByTestId('foyertech-blog-post-editor-screen');
    expect(editor.getAttribute('data-mode')).toBe('edit');
    expect(editor.getAttribute('data-post-id')).toBe('12');
  });

  it.each(['abc', '0', '-5', '12abc', '99999999999999999999'])(
    'invokes notFound() for invalid post id "%s"',
    async (invalidId) => {
      await expect(
        FoyertechEditBlogPostPage({
          params: Promise.resolve({ id: invalidId }),
        })
      ).rejects.toThrow('NEXT_NOT_FOUND');

      expect(notFoundMock).toHaveBeenCalledTimes(1);
    }
  );
});
