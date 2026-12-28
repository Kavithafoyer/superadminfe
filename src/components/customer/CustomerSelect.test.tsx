import React from 'react';
import { test, expect, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { CustomerSelect } from './CustomerSelect';

test('filters options and submits the selected ID', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  try {
    const changed = vi.fn();
    const { container } = render(<form><CustomerSelect name="plan" defaultValue="1"
      onChange={e => changed(e.target.value)}>
      <option value="1">Professional</option>
      <option value="2">Enterprise</option>
    </CustomerSelect></form>);
    fireEvent.click(screen.getByText('Professional', { selector: 'span' }));
    fireEvent.change(await screen.findByPlaceholderText(/Type to search/), { target: { value: 'enter' } });
    expect(screen.queryByRole('option', { name: 'Professional' })).toBeNull();
    fireEvent.click(await screen.findByRole('option', { name: 'Enterprise' }));
    expect(changed).toHaveBeenCalledWith('2');
    expect(new FormData(container.querySelector('form')!).get('plan')).toBe('2');
  } finally {
    cleanup();
    vi.unstubAllGlobals();
  }
});
