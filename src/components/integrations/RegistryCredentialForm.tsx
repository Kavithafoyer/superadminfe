import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { IntegrationCredentialRecord, IntegrationProviderRecord } from '@/service/api/integrationManagementApi';
import { credentialCategory, resolveProviderSchema, type ProviderCredentialField } from './providerCredentialSchemas';

interface Props {
  providers: IntegrationProviderRecord[];
  categories: Map<number, string>;
  initialProviderId?: number;
  credential: IntegrationCredentialRecord | null;
  protocols: string[];
  busy: boolean;
  loading: boolean;
  onCancel: () => void;
  onSave: (payload: Partial<IntegrationCredentialRecord>, connect: boolean) => Promise<void>;
}

const selectStyle = 'h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs disabled:bg-slate-50';
const labelStyle = 'text-xs font-semibold';
const helpStyle = 'text-xs leading-relaxed text-slate-500';
const masked = (value: string) => /^\*|^•/.test(value);
const hints: Record<string, string> = {
  phone_id: 'Find the numeric phone number ID in WhatsApp Manager.',
  graph_version: 'Use the Graph API version configured for your Meta app.',
  smtp_port: 'Common settings are port 587 for TLS and 465 for SSL.',
  sender_email: 'Use an address authorized by your mail provider.',
  redirect_uri: 'Enter the exact callback URL registered with your OAuth application.',
  template_id: 'Use the approved template ID for this sender.',
  sender_id: 'Enter the sender ID registered with your SMS provider.',
  webhook_secret: 'Used to verify incoming webhook signatures.',
};

function storedValue(field: ProviderCredentialField, record: Props['credential'], providerKey: string) {
  if (!record) return '';
  if (providerKey === 'linkedin' && field.key === 'client_id') {
    return record.App_Id || record.Api_Key || '';
  }
  if (providerKey === 'whatsapp' && field.key === 'waba_id') {
    return record.Waba_Id || String(record.Extra_Config?.waba_id ?? '');
  }
  const target = field.target;
  const value = target.startsWith('extra:')
    ? record.Extra_Config?.[target.slice(6)]
    : record[target as keyof IntegrationCredentialRecord];
  return String(value ?? '');
}

export function RegistryCredentialForm(props: Props) {
  const { credential, providers, categories, busy, loading, onCancel } = props;
  const [id, setId] = useState(String(credential?.Integration_Id ?? props.initialProviderId ?? ''));
  const provider = providers.find(item => String(item.id) === id);
  const schema = provider && resolveProviderSchema(provider.Provider_Name, provider.Provider_Code, provider.Protocol);
  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="credential-integration" className={labelStyle}>Integration *</Label>
        <select id="credential-integration" required className={selectStyle} value={id}
          disabled={!!credential || busy || loading} onChange={event => setId(event.target.value)}>
          <option value="">{loading ? 'Loading integrations…' : 'Select a registered integration'}</option>
          {providers.map(item => <option key={item.id} value={item.id}>{item.Provider_Name}</option>)}
        </select>
      </div>
      {provider && schema ? (
        <CredentialFields key={id} {...props} provider={provider} schema={schema}
          category={categories.get(provider.Category_Id ?? 0) ||
            ('Category_Name' in provider && String(provider.Category_Name || '')) || credentialCategory(schema.key)} />
      ) : (
        <>
          <p className={helpStyle}>
            {provider ? 'No supported credential schema was found for this integration.'
              : !loading && (!providers.length || id) ? 'This integration is unavailable. Check registry access.'
              : 'Select an integration to see the credentials it requires.'}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
        </>
      )}
    </div>
  );
}

function CredentialFields({ provider, schema, category, credential, protocols, busy, onCancel, onSave }:
  Props & { provider: IntegrationProviderRecord; schema: NonNullable<ReturnType<typeof resolveProviderSchema>>; category: string }) {
  const extra = credential?.Extra_Config ?? {};
  const methods = schema.authMethods;
  const custom = schema.key === 'custom';
  const linkedIn = schema.key === 'linkedin';
  const savedMethod = String(extra.auth_method ?? '');
  const inferred = extra.smtp_host ? 'SMTP Authentication'
    : extra.redirect_uri || provider.Protocol === 'OAuth2' ? 'OAuth 2.0'
    : provider.Protocol === 'SMTP' ? 'SMTP Authentication' : '';
  const initial = [savedMethod, inferred].find(method => methods.includes(method)) ?? methods[0];
  const [auth, setAuth] = useState(initial);
  const [error, setError] = useState('');
  const fields = schema.fieldsByAuth[auth];
  const protocol = auth === 'SMTP Authentication' ? 'SMTP' : auth === 'OAuth 2.0' ? 'OAuth2' : 'REST API';
  const original = auth === initial ? credential : null;
  const connectEnabled = provider.Is_Active && provider.Status !== 'Disabled' && (!credential || credential.Is_Active);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const connect = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('name') === 'connect';
    const config: Record<string, unknown> = {
      auth_method: auth,
      account_label: String(form.get('account_label') || '').trim() || 'Default',
    };
    if (custom) config.protocol = form.get('protocol');
    const payload: Partial<IntegrationCredentialRecord> = { Integration_Id: provider.id, Extra_Config: config };
    for (const field of fields) {
      const value = String(form.get(field.key) ?? '').trim();
      const previous = storedValue(field, original, schema.key);
      const unchanged = !value || masked(value);
      if ((field.required || (connect && field.key === 'access_token')) && unchanged && !previous) {
        setError(`${field.label.replace(' (optional)', '')} is required.`);
        return;
      }
      if (masked(value) || (unchanged && (field.secret || masked(previous) || !previous))) continue;
      if (field.target.startsWith('extra:')) {
        if (value !== previous) config[field.target.slice(6)] = value;
      } else if (value !== previous) {
        Object.assign(payload, { [field.target]: value || null });
      }
    }
    setError('');
    await onSave(payload, connect);
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <fieldset disabled={busy} className="space-y-3">
        <div className="rounded-md bg-slate-50 border border-slate-200 px-3 py-2 text-xs">
          <strong className="text-slate-900">{schema.label}</strong>
          <p className="mt-1 text-slate-600">Category · {category}</p>
        </div>
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2">
          <div className="space-y-1.5">
            <Label htmlFor="credential-protocol" className={labelStyle}>Protocol</Label>
            {custom ? (
              <select id="credential-protocol" name="protocol" className={selectStyle}
                defaultValue={String(extra.protocol || provider.Protocol || protocols[0])}>
                {protocols.map(item => <option key={item}>{item}</option>)}
              </select>
            ) : <Input id="credential-protocol" className="h-9 text-xs bg-slate-50" readOnly value={protocol} />}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="credential-auth" className={labelStyle}>Authentication</Label>
            {methods.length > 1 ? (
              <select id="credential-auth" className={selectStyle} value={auth}
                onChange={event => { setAuth(event.target.value); setError(''); }}>
                {methods.map(method => <option key={method}>{method}</option>)}
              </select>
            ) : <Input id="credential-auth" className="h-9 text-xs bg-slate-50" readOnly value={auth} />}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="credential-label" className={labelStyle}>Account label</Label>
          <Input id="credential-label" name="account_label" defaultValue={String(extra.account_label || 'Default')} className="h-9 text-xs" />
        </div>
        <div key={auth} className="space-y-3">
          {fields.map(field => {
            const saved = storedValue(field, original, schema.key);
            const hidden = field.secret || masked(saved);
            const id = 'credential-' + field.key;
            const required = !!field.required && !(hidden && saved);
            const hint = hidden && saved ? 'Leave blank to keep the stored value.' : hints[field.key];
            return (
              <div key={field.key} className="space-y-1.5">
                <Label htmlFor={id} className={labelStyle}>{field.label}{field.required && ' *'}</Label>
                {field.type === 'select' ? (
                  <select id={id} name={field.key} className={selectStyle} required={required} defaultValue={saved}>
                    <option value="">Select {field.label}</option>
                    {field.options?.map(option => <option key={option}>{option}</option>)}
                  </select>
                ) : (
                  <Input id={id} name={field.key} type={field.secret ? 'password' : field.type || 'text'}
                    autoComplete={field.secret ? 'new-password' : 'off'} required={required}
                    defaultValue={hidden ? '' : saved}
                    placeholder={hidden && saved ? '••••••••' : field.placeholder}
                    inputMode={field.key === 'phone_id' || field.key === 'waba_id' ? 'numeric' : undefined}
                    min={field.key === 'smtp_port' ? 1 : undefined} max={field.key === 'smtp_port' ? 65535 : undefined}
                    aria-describedby={hint ? id + '-hint' : undefined} className="h-9 text-xs" />
                )}
                {hint && <p id={id + '-hint'} className={helpStyle}>{hint}</p>}
              </div>
            );
          })}
        </div>
        {linkedIn && <p className={helpStyle}>Connect Account saves your LinkedIn OAuth token and tests the integration’s active account. Use Save to configure it without testing.</p>}
        {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-100">
          <Button type="button" variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
          <Button type="submit" size="sm" variant={linkedIn ? 'outline' : 'default'}
            className={linkedIn ? '' : 'bg-[#6222cc] hover:bg-[#521bb0] text-white'}>Save</Button>
          {linkedIn && <Button type="submit" name="connect" size="sm" disabled={!connectEnabled}
            className="bg-[#6222cc] hover:bg-[#521bb0] text-white">Connect Account</Button>}
        </div>
      </fieldset>
    </form>
  );
}
