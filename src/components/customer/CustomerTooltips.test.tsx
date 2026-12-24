import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import CustomerTooltips from './CustomerTooltips';

afterEach(cleanup);

test('shows the action on icon hover and dismisses on click', async () => {
  render(<CustomerTooltips><button aria-label="Edit customer"><svg data-testid="icon" /></button></CustomerTooltips>);
  fireEvent.pointerOver(screen.getByTestId('icon'));
  expect((await screen.findByRole('tooltip')).textContent).toBe('Edit customer');
  fireEvent.click(screen.getByRole('button'));
  expect(screen.queryByRole('tooltip')).toBeNull();
});

test('keyboard focus explains a metric and Escape dismisses the tooltip', async () => {
  render(<CustomerTooltips><span tabIndex={0} data-customer-tip="Annual recurring revenue">ARR</span></CustomerTooltips>);
  fireEvent.focus(screen.getByText('ARR'));
  expect((await screen.findByRole('tooltip')).textContent).toBe('Annual recurring revenue');
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.queryByRole('tooltip')).toBeNull();
});

test('shows the full text of a clipped customer name', async () => {
  render(<CustomerTooltips><span className="truncate">Example customer</span></CustomerTooltips>);
  const name = screen.getByText('Example customer');
  Object.defineProperty(name, 'scrollWidth', { value: 200 });
  fireEvent.pointerOver(name);
  expect((await screen.findByRole('tooltip')).textContent).toBe('Example customer');
  fireEvent.pointerOut(name);
  expect(screen.queryByRole('tooltip')).toBeNull();
});

test('shows all entries when hovering a nested more badge', async () => {
  const plans = ['Basic', 'Enterprise', 'Retail', 'Education', 'CRM', 'HR'];
  render(<CustomerTooltips><table><tbody><tr>
    <td data-customer-tip={plans.join('\n')}>Basic, Enterprise <span>+4 more</span></td>
  </tr></tbody></table></CustomerTooltips>);
  fireEvent.pointerOver(screen.getByText('+4 more'));
  expect((await screen.findByRole('tooltip')).textContent).toBe(plans.join('\n'));
});
