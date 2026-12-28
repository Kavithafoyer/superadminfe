import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { baseApi } from '@/service/baseApi';
import { ThirdPartyConnectorsScreen } from './ThirdPartyConnectorsScreen';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  localStorage.removeItem('tenant');
});

test('LinkedIn settings recover from load errors, save metadata without secrets and verify', async () => {
  const store = configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: getDefault => getDefault().concat(baseApi.middleware),
  });
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://qa.invalid');
  localStorage.setItem('tenant', 'demo');
  vi.stubGlobal('Request', class extends Request {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(input, { ...init, signal: undefined });
    }
  });
  let fail = true;
  let saved = { client_id: 'demo', account_email: 'qa@example.com', has_token: true, scopes: [] };
  let body: Record<string, unknown> = {};
  vi.stubGlobal('fetch', async (req: Request) => {
    if (req.url.includes('LinkedInTest/')) return Response.json({ name: 'QA Member' });
    if (!req.url.includes('LinkedInConfig/')) return Response.json([]);
    if (fail) return Response.json({ Error: 'Unavailable' }, { status: 500 });
    if (req.method === 'POST') {
      body = await req.json();
      saved = { ...saved, ...body };
    }
    return Response.json(saved);
  });
  render(<Provider store={store}><ThirdPartyConnectorsScreen /></Provider>);
  fireEvent.click(screen.getByText('Configure LinkedIn'));

  const retry = await screen.findByText('Retry');
  fail = false;
  fireEvent.click(retry);
  await screen.findByDisplayValue('demo');
  const edit = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  edit(/LinkedIn Organization ID/, '123');
  edit(/LinkedIn Member ID/, 'abc');
  edit(/Scopes/, 'read, write');
  edit(/Account Email/, '');
  edit(/Access Token Expiry/, '2027-03-01T14:00');
  edit(/Refresh Token Expiry/, '2028-03-01T14:00');
  expect(screen.getByText('Test Connection').matches(':disabled')).toBe(true);
  fireEvent.click(screen.getByText('Save LinkedIn Configuration'));
  await waitFor(() => expect(body).toEqual({
    linkedin_organization_id: '123', linkedin_member_id: 'abc', scopes: ['read','write'],
    client_id: 'demo', account_email: '',
    access_token_expires_at: new Date('2027-03-01T14:00').toISOString(),
    refresh_token_expires_at: new Date('2028-03-01T14:00').toISOString(),
  }));
  await waitFor(() => expect(screen.getByText('Test Connection').matches(':disabled')).toBe(false));
  fireEvent.click(screen.getByText('Test Connection'));
  await screen.findByText('QA Member');
  cleanup();
  store.dispatch(baseApi.util.resetApiState());
});

