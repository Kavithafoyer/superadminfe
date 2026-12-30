import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { baseApi } from '@/service/baseApi';
import { IntegrationRegistryScreen } from './IntegrationRegistryScreen';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IntegrationCredentialRecord, IntegrationProviderRecord } from '@/service/api/integrationManagementApi';
import { RegistryCredentialForm } from './RegistryCredentialForm';
import { PROVIDER_CREDENTIAL_SCHEMAS, resolveProviderSchema } from './providerCredentialSchemas';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  localStorage.removeItem('tenant');
});

const providers = ['WhatsApp Cloud', 'Email SMTP', 'LinkedIn', 'Gmail', 'Custom API', 'Stripe', 'MSG91', 'Other'].map(
  (name, index) => ({
    Provider_Name: name, Provider_Code: name.toLowerCase().replaceAll(' ', '_'), id: index + 1,
    Category_Id: 5, Protocol: 'REST API', Is_Active: true,
  } as IntegrationProviderRecord),
);

function show(record?: Partial<IntegrationCredentialRecord>) {
  const save = vi.fn().mockResolvedValue(undefined);
  render(<RegistryCredentialForm providers={providers} categories={new Map([[5, 'Communication']])}
    credential={record as IntegrationCredentialRecord || null}
    protocols={['REST API', 'GraphQL']} loading={false} busy={false} onCancel={vi.fn()} onSave={save} />);
  return save;
}
const field = (name: RegExp) => screen.getByLabelText(name) as HTMLInputElement;
const enter = (name: RegExp, value: string) => fireEvent.change(field(name), { target: { value } });
const choose = (id: number) => enter(/^Integration/, String(id));

describe('Registry credentials', () => {
  it('matches each configured provider and avoids a generic fallback', () => {
    for (const schema of PROVIDER_CREDENTIAL_SCHEMAS) {
      expect(resolveProviderSchema(schema.label)?.key).toBe(schema.key);
    }
    expect(resolveProviderSchema('Business services')).toBeUndefined();
    expect(resolveProviderSchema('Mail relay', 'relay', 'SMTP')?.key).toBe('smtp');
    expect(resolveProviderSchema('Social', 'linkedin_api')?.key).toBe('linkedin');
  });

  it('requires a registered integration before showing any fields', () => {
    show();
    expect(screen.queryByText('Save')).toBeNull();
    expect(screen.queryByLabelText(/Authentication/)).toBeNull();
    choose(8);
    expect(screen.queryByText('Save')).toBeNull();
    choose(5);
    expect(field(/Protocol/).tagName).toBe('SELECT');
    expect(field(/Authentication/).tagName).toBe('SELECT');
  });

  it('clears stale values on switch and submits only the chosen SMTP fields', () => {
    const save = show();
    choose(1);
    expect(field(/Phone Number ID/).required).toBe(true);
    expect(field(/Business Account ID/)).toBeTruthy();
    expect(field(/Graph API Version/)).toBeTruthy();
    expect(field(/Access Token/).type).toBe('password');
    enter(/Access Token/, 'unused-token');
    expect(screen.queryByLabelText(/SMTP Host/)).toBeNull();
    choose(2);
    expect(field(/Protocol/).value).toBe('SMTP');
    expect(field(/Authentication/).readOnly).toBe(true);
    expect(field(/Protocol/).readOnly).toBe(true);
    expect(screen.queryByLabelText(/Client ID/)).toBeNull();
    expect(field(/Sender Email/).type).toBe('email');
    expect(field(/SMTP Port/).type).toBe('number');
    enter(/SMTP Host/, 'mail.invalid');
    enter(/SMTP Port/, '587');
    enter(/Username/, 'mailbox');
    enter(/Password/, 'fixture');
    enter(/Encryption/, 'TLS');
    fireEvent.click(screen.getByText('Save'));
    expect(save).toHaveBeenCalledWith({
      Integration_Id: 2, App_Id: 'mailbox', Api_Secret: 'fixture',
      Extra_Config: { account_label: 'Default', auth_method: 'SMTP Authentication',
        smtp_host: 'mail.invalid', smtp_port: '587', encryption: 'TLS' },
    }, false);
  });

  it('changes only supported authentication methods and never carries passwords into OAuth', () => {
    show();
    choose(4);
    enter(/Password/, 'fixture');
    enter(/Authentication/, 'OAuth 2.0');
    expect(field(/Client Secret/).value).toBe('');
    expect(field(/Protocol/).value).toBe('OAuth2');
    expect(screen.queryByLabelText(/Username/)).toBeNull();
    expect(screen.queryByLabelText(/SMTP Host/)).toBeNull();
    choose(6);
    expect(field(/Publishable Key/)).toBeTruthy();
    expect(field(/Secret Key/).type).toBe('password');
    choose(7);
    expect(field(/Auth Key/).type).toBe('password');
    expect(field(/Sender ID/)).toBeTruthy();
    expect(field(/DLT Template ID/)).toBeTruthy();
  });

  it('loads the stored method and omits blank or masked secrets from edits', () => {
    const save = show({ id: 1, Integration_Id: 4, App_Id: 'app', Api_Secret: '******1234', Access_Token: '*****5678',
      Extra_Config: { auth_method: 'OAuth 2.0', redirect_uri: 'https://app.invalid/callback', account_label: 'Sales' } });
    expect(field(/^Integration/).disabled).toBe(true);
    expect(field(/Authentication/).value).toBe('OAuth 2.0');
    expect(field(/Redirect URI/).value).toBe('https://app.invalid/callback');
    expect(field(/Client Secret/).value).toBe('');
    enter(/Client Secret/, '******1234');
    enter(/Client ID/, 'replacement');
    fireEvent.click(screen.getByText('Save'));
    expect(save).toHaveBeenCalledWith({ Integration_Id: 4, App_Id: 'replacement',
      Extra_Config: { auth_method: 'OAuth 2.0', account_label: 'Sales' } }, false);
  });

  it('requests LinkedIn verification only when a token is available', () => {
    const save = show();
    choose(3);
    expect(screen.queryByLabelText(/Username|Password/)).toBeNull();
    enter(/Client ID/, 'app');
    enter(/Client Secret/, 'secret');
    expect(field(/Redirect URI/).type).toBe('url');
    fireEvent.click(screen.getByText('Connect Account'));
    expect(save).not.toHaveBeenCalled();
    enter(/Access Token/, 'token');
    fireEvent.click(screen.getByText('Connect Account'));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ Integration_Id: 3, Access_Token: 'token' }), true);
  });

  it('saves a LinkedIn account through the registry before testing its provider', async () => {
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
    const calls: unknown[] = [];
    vi.stubGlobal('fetch', async (request: Request) => {
      if (request.url.includes('IntegrationProviderlistwithoutpaginaton/')) return Response.json(providers);
      if (request.method === 'POST') {
        calls.push([new URL(request.url).pathname.split('/').at(-2), await request.json()]);
        return Response.json({ id: 88, success: true });
      }
      return Response.json([]);
    });
    render(<Provider store={store}><IntegrationRegistryScreen /></Provider>);
    fireEvent.click(screen.getByText('Credentials'));
    fireEvent.click(screen.getByText('Add Credential'));
    await screen.findByRole('option', { name: 'LinkedIn' });
    choose(3);
    enter(/Client ID/, 'app');
    enter(/Client Secret/, 'secret');
    enter(/Access Token/, 'token');
    fireEvent.click(screen.getByText('Connect Account'));
    await waitFor(() => expect(calls).toEqual([
      ['IntegrationCredentialCRUD', expect.objectContaining({ Integration_Id: 3, App_Id: 'app', Access_Token: 'token' })],
      ['IntegrationProviderTestConnection', { id: 3 }],
    ]));
  });
});
