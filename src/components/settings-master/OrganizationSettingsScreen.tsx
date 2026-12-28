'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import Link from 'next/link';
import { Building2, ChevronDown, FileText, Globe, ImageIcon, Info, Link2, MapPin, Palette, Pencil, Settings, SlidersHorizontal, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { ToggleSwitch } from '@/components/integrations/IntegrationShared';
import { SettingsMasterFooter, SettingsMasterHeader } from './SettingsMasterShared';
import { SettingsField, SettingsPanel, tabStyle } from './SettingsControls';
import { TENANTS, useSettingsTenant } from './SettingsTenant';
import { platformConfigApi } from '@/service/api/platformConfigApi';

const sections = [
  { title: 'Organization Profile', icon: Building2 }, { title: 'Business & Compliance', icon: FileText },
  { title: 'Regional Settings', icon: Globe }, { title: 'Operational Settings', icon: SlidersHorizontal },
  { title: 'Branding & Theme', icon: Palette }, /* { title: 'Integrations', icon: Link2 }, */
];
const preferences = ['Multi-tenant (SaaS) Mode', 'Enable Partner Ecosystem', 'Enable Add-on Marketplace', 'Enable Online Payments', 'Enable Notifications & Announcements'];
const identifiers = ['CIN', 'GSTIN', 'PAN', 'TAN'] as const;
const IDENTIFIER_LENGTHS: Record<typeof identifiers[number], number> = {
  CIN: 21,
  GSTIN: 15,
  PAN: 10,
  TAN: 10,
};

function organizationDefaults(tenant: string) {
  return {
    name: tenant || '',
    alias: tenant || '',
    type: 'Private Limited Company',
    industry: 'IT / Software Services',
    website: '',
    email: '',
    phone: '',
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    language: 'English',
    registered: '',
    sameAddress: true,
    communication: '',
    logo: '',
    banner: '',
    CIN: '',
    GSTIN: '',
    PAN: '',
    TAN: '',
    preferences: [...preferences],
  };
}

function BrandAsset({ banner, value, name, onChange }: {
  banner?: boolean; value: string; name: string; onChange: (value: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const label = banner ? 'Portal / Banner' : 'Organization Logo';
  async function upload(file?: File) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'].includes(file.type) || file.size > 1024 * 1024) {
      toast.error('Choose a PNG, SVG, JPEG or WebP image up to 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result));
    reader.onerror = () => toast.error('Could not read this image.');
    reader.readAsDataURL(file);
  }
  return <div className="min-w-0 space-y-2">
    <h3 className="font-semibold">{label}{banner && ' (Optional)'}</h3>
    <input type="file" hidden ref={input} accept="image/png,image/svg+xml,image/jpeg,image/webp" onChange={e => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <div className="flex justify-end gap-2 px-2 py-1.5 text-[#6222cc]">
        <button type="button" aria-label={`Upload ${label}`} onClick={() => input.current?.click()}><Pencil className="size-4" /></button>
        <button type="button" disabled={!value} aria-label={`Remove ${label}`} onClick={() => onChange('')} className="disabled:opacity-30"><Trash2 className="size-4" /></button>
      </div>
      {!value ? <button type="button" onClick={() => input.current?.click()} className="flex h-24 w-full items-center justify-center gap-2 bg-muted/50"><Upload className="size-4" />Upload image</button>
        : value !== 'default' ? <img src={value} alt={label} className="h-24 w-full object-contain" />
        : banner ? <div className="flex h-24 flex-col items-center justify-center gap-1 bg-gradient-to-br from-[#210945] via-[#4c2385] to-[#281246] text-white">
          <span className="flex items-center gap-2 text-xl tracking-widest"><img src="/pegatto_logo.png" alt="" className="size-7 object-contain" />Pegatto</span>
          <span className="text-[10px]">Business Process Automation Suite</span>
        </div> : <div className="flex h-24 items-center justify-center gap-2 bg-white px-3 font-semibold leading-tight text-[#102956]">
          <span className="border-l-4 border-orange-500 pl-2 text-lg">{name.replace(/ Pvt\. Ltd\.$/, '')}</span>
        </div>}
    </div>
    <p className="text-[10px] text-muted-foreground">Recommended {banner ? '1200 × 300' : '300 × 100'} px</p>
  </div>;
}

const TIMEZONE_OPTIONS = [
  'Asia/Kolkata',
  'UTC',
  'Europe/London',
  'America/New_York',
  'America/Los_Angeles',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

function EditableComboSelect({
  value,
  options,
  onChange,
  placeholder,
}: {
  value: string;
  options: string[];
  onChange: (next: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [filterMode, setFilterMode] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setFilterMode(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = filterMode && value.trim()
    ? options.filter((opt) => opt.toLowerCase().includes(value.toLowerCase()))
    : options;
  const displayOptions = filtered.length > 0 ? filtered : options;

  return (
    <div ref={containerRef} className="relative min-w-0">
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onFocus={() => {
          setOpen(true);
          setFilterMode(false);
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setFilterMode(true);
        }}
        className="h-9 w-full rounded-md border border-input bg-background pl-3 pr-8 text-xs focus:border-[#6222cc] focus:outline-none"
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label="Toggle options"
        onClick={() => {
          setOpen((prev) => !prev);
          setFilterMode(false);
        }}
        className="absolute right-0 top-0 flex h-9 w-8 items-center justify-center text-muted-foreground hover:text-foreground"
      >
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul
          role="listbox"
          className="absolute z-50 mt-1 max-h-48 w-full overflow-auto rounded-md border border-border bg-card py-1 text-xs shadow-lg"
        >
          {displayOptions.map((opt) => (
            <li
              key={opt}
              role="option"
              aria-selected={opt === value}
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(opt);
                setOpen(false);
                setFilterMode(false);
              }}
              className={`cursor-pointer px-3 py-1.5 hover:bg-muted ${
                opt === value ? 'bg-[#6222cc]/10 font-semibold text-[#6222cc]' : ''
              }`}
            >
              {opt}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function OrganizationSettingsScreen() {
  const { tenant, tenantId, tenantDb, tenantUrl } = useSettingsTenant();
  const isSingleTenant = Boolean(tenantId);
  const [fromOverview, setFromOverview] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setFromOverview(new URLSearchParams(window.location.search).get('from') === 'overview');
    }
  }, []);
  const initialDefaults = organizationDefaults(tenant);
  const [value, setValue] = useState(initialDefaults);
  const [saved, setSaved] = useState(initialDefaults);
  const [orgId, setOrgId] = useState<number | null>(null);
  const [addressId, setAddressId] = useState<number | null>(null);
  const [section, setSection] = useState('Organization Profile');
  const profile = section === 'Organization Profile';
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let active = true;
    setOrgId(null);
    setAddressId(null);
    const freshDefaults = organizationDefaults(tenant);
    setValue(freshDefaults);
    setSaved(freshDefaults);
    (async () => {
      try {
        const raw = await platformConfigApi.getOrganizationSetting(tenantId ?? undefined, tenantDb);
        const res = raw?.data || (Array.isArray(raw) ? raw[0] : raw);
        if (!active || !res || res.Error) return;
        setOrgId(res.id ?? null);
        if (typeof res.Organization_Address === 'object' && res.Organization_Address?.id) {
          setAddressId(Number(res.Organization_Address.id));
        }
        const rawLogoUrl = res.Logo_Data || res.Organization_Logo || '';
        const tenantBase = (process.env.NEXT_PUBLIC_TENANT_API_URL || 'https://127.0.0.1:8001').replace(/\/+$/, '');
        const logoUrl =
          typeof rawLogoUrl === 'string' && rawLogoUrl.startsWith('/media/') && tenantDb
            ? `${tenantBase}${rawLogoUrl}`
            : rawLogoUrl;
        const addrObj =
          typeof res.Organization_Address === 'object' && res.Organization_Address !== null
            ? res.Organization_Address
            : null;
        const streetVal = String(addrObj?.Building_Street || addrObj?.Street || '').trim();
        const addrText =
          res.Registered_Address ||
          (addrObj
            ? streetVal.includes(',')
              ? streetVal
              : [
                  streetVal,
                  addrObj.Building_Area,
                  addrObj.Building_City || addrObj.City,
                  addrObj.Building_State || addrObj.State,
                  addrObj.Building_Country || addrObj.Country,
                  addrObj.Zip_Code || addrObj.Pincode,
                ]
                  .filter(Boolean)
                  .join(', ')
            : '') ||
          '';
        const contactNum =
          typeof res.Organization_Contact_Number === 'object' && res.Organization_Contact_Number !== null
            ? res.Organization_Contact_Number.Org_Contact_NO_1 ||
              res.Organization_Contact_Number.Org_Contact_NO_2 ||
              ''
            : '';
        const mapped = {
          name: res.Organization_Name || freshDefaults.name,
          alias: res.Short_Name || res.Organization_Name || freshDefaults.alias,
          type: res.Organization_Type || freshDefaults.type,
          industry: res.Industry || freshDefaults.industry,
          website: res.Organization_Website ?? res.Website ?? freshDefaults.website,
          email: res.Organization_Mail || freshDefaults.email,
          phone: res.Phone ?? res.Organization_Phone ?? (contactNum || freshDefaults.phone),
          timezone: res.Default_Time_Zone || res.Time_Zone || freshDefaults.timezone,
          currency: res.Currencies || freshDefaults.currency,
          language: res.Language || freshDefaults.language,
          registered: addrText || freshDefaults.registered,
          sameAddress: res.Same_As_Registered !== undefined ? Boolean(res.Same_As_Registered) : freshDefaults.sameAddress,
          communication: res.Communication_Address_Text ?? freshDefaults.communication,
          logo: logoUrl || freshDefaults.logo,
          banner: res.Banner_Data || freshDefaults.banner,
          CIN: res.CIN ?? freshDefaults.CIN,
          GSTIN: res.Organization_GST ?? freshDefaults.GSTIN,
          PAN: res.PAN ?? freshDefaults.PAN,
          TAN: res.TAN ?? freshDefaults.TAN,
          preferences: Array.isArray(res.Preferences_JSON) && res.Preferences_JSON.length > 0
            ? res.Preferences_JSON
            : freshDefaults.preferences,
        };
        setValue(mapped);
        setSaved(mapped);
      } catch (err) {
        console.warn('Failed to load OrganizationSettingCRUD:', err);
      }
    })();
    return () => { active = false; };
  }, [tenantId, tenantDb, tenant]);

  function update<K extends keyof typeof value>(field: K, next: (typeof value)[K]) {
    setValue((current) => ({ ...current, [field]: next }));
  }

  function reset() {
    setValue(saved);
    toast.info('Unsaved changes discarded.');
  }

  async function save(mode: 'draft' | 'published') {
    try {
      const payload = {
        ...(orgId ? { id: orgId } : {}),
        ...(addressId ? { Organization_Address_Id: addressId } : {}),
        Tenant_Id: tenantId,
        Organization_Name: value.name,
        Short_Name: value.alias,
        Organization_Type: value.type,
        Industry: value.industry,
        Website: value.website,
        Organization_Mail: value.email,
        Phone: value.phone,
        Time_Zone: value.timezone,
        Language: value.language,
        Currencies: value.currency,
        Registered_Address: value.registered,
        Communication_Address_Text: value.sameAddress ? value.registered : value.communication,
        Same_As_Registered: value.sameAddress,
        Logo_Data: value.logo,
        Banner_Data: value.banner,
        CIN: value.CIN,
        Organization_GST: value.GSTIN,
        PAN: value.PAN,
        TAN: value.TAN,
        Preferences_JSON: value.preferences,
        Config_JSON: value,
        Status: mode,
      };
      const res = await platformConfigApi.saveOrganizationSetting(payload, tenantDb);
      const savedObj = res?.data || res;
      if (savedObj?.id) setOrgId(savedObj.id);
      setSaved(value);
      toast.success(
        mode === 'draft'
          ? 'Draft saved to Userorganizationmaster.'
          : 'Organization settings saved to Userorganizationmaster.'
      );
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save organization settings.');
    }
  }

  function textField(key: 'name' | 'alias' | 'website' | 'email' | 'phone' | typeof identifiers[number], label: string, props: ComponentProps<'input'> = {}) {
    const exactLen = (IDENTIFIER_LENGTHS as Record<string, number>)[key];
    return <SettingsField key={key} label={label} required={props.required}>
      <Input
        className="h-9 text-xs"
        maxLength={exactLen || props.maxLength}
        {...props}
        value={value[key]}
        onChange={e => update(key, exactLen ? e.target.value.toUpperCase() : e.target.value)}
      />
      {exactLen && (
        <p className="mt-0.5 text-[10px] text-muted-foreground">
          Must be exactly {exactLen} characters ({(value[key] || '').trim().length}/{exactLen})
        </p>
      )}
    </SettingsField>;
  }
  function selectField(key: 'type' | 'industry' | 'timezone' | 'language' | 'currency', label: string, options: string[]) {
    return <SettingsField label={label} required>
      <EditableComboSelect value={value[key]} options={options} onChange={next => update(key, next)} placeholder={`Type or select ${label.toLowerCase()}`} />
    </SettingsField>;
  }
  function publish() {
    const name = (value.name || '').trim();
    const alias = (value.alias || '').trim();
    const email = (value.email || '').trim();
    const website = (value.website || '').trim();

    if (!name) {
      setSection('Organization Profile');
      toast.error('Organization Name is required.');
      return;
    }
    if (!alias) {
      setSection('Organization Profile');
      toast.error('Short Name / Alias is required.');
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSection('Organization Profile');
      toast.error('Please enter a valid Official Email address.');
      return;
    }
    if (website) {
      const normalizedUrl = /^https?:\/\//i.test(website) ? website : `https://${website}`;
      if (!URL.canParse(normalizedUrl)) {
        setSection('Organization Profile');
        toast.error('Please enter a valid Website URL (e.g. https://www.foyertech.com).');
        return;
      }
    }
    for (const idKey of identifiers) {
      const val = (value[idKey] || '').trim();
      const expectedLen = IDENTIFIER_LENGTHS[idKey];
      if (val && val.length !== expectedLen) {
        setSection('Business & Compliance');
        toast.error(`${idKey} must be exactly ${expectedLen} characters (currently ${val.length}).`);
        return;
      }
    }
    if (form.current?.reportValidity()) save('published');
  }
  const branding = <SettingsPanel title="Logo & Branding" icon={ImageIcon}>
    <div className="grid gap-4 sm:grid-cols-2">
      <BrandAsset value={value.logo} name={value.name} onChange={next => update('logo', next)} />
      <BrandAsset banner value={value.banner} name={value.name} onChange={next => update('banner', next)} />
    </div>
  </SettingsPanel>;
  const visiblePreferences = isSingleTenant
    ? preferences.filter(p => p !== 'Multi-tenant (SaaS) Mode')
    : preferences;
  const preferencePanel = <SettingsPanel title="Organization Preferences" icon={Settings}>
    {visiblePreferences.map(pref => <div key={pref} className="flex min-h-9 items-center justify-between gap-3 border-b pb-2 last:border-0">
      {pref}<ToggleSwitch checked={value.preferences.includes(pref)} ariaLabel={pref}
        onChange={on => update('preferences', on ? [...value.preferences, pref] : value.preferences.filter(p => p !== pref))} />
    </div>)}
  </SettingsPanel>;
  const timezone = <SettingsField label="Time Zone">
    <Input className="h-9 bg-muted/50 text-xs" value={value.timezone} readOnly disabled />
    <p className="mt-0.5 text-[10px] text-muted-foreground">
      It is edited in{' '}
      <Link href="/general-settings" className="font-medium text-[#6222cc] underline">
        General Settings
      </Link>.
    </p>
  </SettingsField>;
  const tenantUrlField = <SettingsField label="Tenant URL">
    <Input className="h-9 bg-muted/50 text-xs" value={tenantUrl || '—'} readOnly disabled />
  </SettingsField>;

  return <div className="space-y-5 pb-8">
    <SettingsMasterHeader hideGlobalTenant rootBreadcrumb="Platform Configuration" breadcrumbs={fromOverview ? ['Platform Overview', 'Organization Settings'] : ['Organization Settings']} icon={Building2} title="Organization Settings"
      subtitle="Manage your organization profile, branding, business details, regional and operational preferences." />
    <nav aria-label="Organization settings sections" className="flex gap-1 overflow-x-auto pb-1">
      {sections.map(({ title, icon: Icon }) => <button type="button" key={title} aria-pressed={title === section} className={tabStyle(title === section)} onClick={() => setSection(title)}>
        <Icon className="size-4 shrink-0" />{title}
      </button>)}
    </nav>
    <form ref={form} onSubmit={e => { e.preventDefault(); publish(); }}>
      {profile && <div className="grid items-stretch gap-4 xl:grid-cols-[1.05fr_1.2fr_0.9fr]">
        <SettingsPanel title="Organization Profile" icon={Building2}>
          {textField('name', 'Organization Name', { required: true })}
          {textField('alias', 'Short Name / Alias', { required: true })}
          {selectField('type', 'Organization Type', ['Private Limited Company', 'Public Limited Company', 'Partnership', 'Sole Proprietorship'])}
          {selectField('industry', 'Industry', ['IT / Software Services', 'Manufacturing', 'Financial Services', 'Retail', 'Other'])}
          {textField('website', 'Website')}{textField('email', 'Official Email', { type: 'email' })}{textField('phone', 'Phone', { type: 'tel' })}
          {timezone}
          {tenantUrlField}
        </SettingsPanel>
        <div className="min-w-0 space-y-4">
          {branding}
          <SettingsPanel title="Registered Address" icon={MapPin}><Textarea aria-label="Registered address" value={value.registered} onChange={e => update('registered', e.target.value)} /></SettingsPanel>
          <SettingsPanel title="Communication Address" icon={MapPin} actions={<label className="flex items-center gap-2 text-xs"><Checkbox checked={value.sameAddress} onCheckedChange={next => update('sameAddress', next)} />Same as registered address</label>}>
            <Textarea aria-label="Communication address" disabled={value.sameAddress} value={value.sameAddress ? value.registered : value.communication} onChange={e => update('communication', e.target.value)} />
          </SettingsPanel>
        </div>
        <div className="min-w-0 space-y-4">
          <SettingsPanel title="Quick Details" icon={Info}>
            <dl className="divide-y">{identifiers.map(key => <div key={key} className="flex flex-wrap justify-between gap-2 py-2"><dt className="font-semibold">{key}</dt><dd>{value[key] || '—'}</dd></div>)}</dl>
          </SettingsPanel>
          {preferencePanel}
        </div>
      </div>}
      {section === 'Business & Compliance' && <SettingsPanel title={section} icon={FileText} className="max-w-2xl">{identifiers.map(key => textField(key, key))}</SettingsPanel>}
      {section === 'Regional Settings' && <SettingsPanel title={section} icon={Globe} className="max-w-2xl">
        <p className="text-xs text-muted-foreground">
          Regional defaults are view-only here. Edit them in{' '}
          <Link href="/general-settings" className="font-semibold text-[#6222cc] underline">
            General Settings
          </Link>.
        </p>
        {timezone}
        <SettingsField label="Currency">
          <Input className="h-9 bg-muted/50 text-xs" value={value.currency} readOnly disabled />
        </SettingsField>
        <SettingsField label="Language">
          <Input className="h-9 bg-muted/50 text-xs" value={value.language} readOnly disabled />
        </SettingsField>
      </SettingsPanel>}
      {section === 'Operational Settings' && <div className="max-w-2xl">{preferencePanel}</div>}
      {section === 'Branding & Theme' && <div className="max-w-2xl">{branding}</div>}
      {/* {section === 'Integrations' && <SettingsPanel title="Integrations" icon={Link2} className="max-w-2xl">
        <Link href="/integrations/registry" className="font-semibold text-[#6222cc] underline">Open integration registry</Link>
      </SettingsPanel>} */}
    </form>
    <SettingsMasterFooter primaryLabel="Save & Publish" onCancel={reset} onSaveDraft={() => save('draft')} onPrimary={publish} />
  </div>;
}
