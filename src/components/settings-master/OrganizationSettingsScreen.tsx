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

function organizationDefaults(tenant: string) {
  const foyer = tenant === TENANTS[0];
  return {
    name: tenant, alias: foyer ? 'FoyerTech' : tenant, type: 'Private Limited Company', industry: 'IT / Software Services',
    website: foyer ? 'https://www.foyertech.com' : '', email: foyer ? 'sales@foyertech.com' : '', phone: foyer ? '+91 44 4357 4455' : '',
    timezone: 'Asia/Kolkata', currency: 'INR', language: 'English',
    registered: foyer ? 'New No. 45, 3rd Floor, Kamakoti Nagar, Pallikaranai, Chennai – 600100, Tamil Nadu, India' : '',
    sameAddress: true, communication: '', logo: foyer ? 'default' : '', banner: 'default',
    CIN: foyer ? 'U72200TN2011PTC082345' : '', GSTIN: foyer ? '33AABCF1234K1Z8' : '', PAN: foyer ? 'AABCF1234K' : '', TAN: foyer ? 'CHEF12345A' : '',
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
  const { tenant, tenantId } = useSettingsTenant();
  const initialDefaults = organizationDefaults(tenant);
  const [value, setValue] = useState(initialDefaults);
  const [saved, setSaved] = useState(initialDefaults);
  const [orgId, setOrgId] = useState<number | null>(null);
  const [section, setSection] = useState('Organization Profile');
  const profile = section === 'Organization Profile';
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await platformConfigApi.getOrganizationSetting(tenantId ?? undefined);
        if (!active || !res || res.Error) return;
        setOrgId(res.id ?? null);
        const mapped = {
          name: res.Organization_Name || initialDefaults.name,
          alias: res.Short_Name || initialDefaults.alias,
          type: res.Organization_Type || initialDefaults.type,
          industry: res.Industry || initialDefaults.industry,
          website: res.Website ?? initialDefaults.website,
          email: res.Organization_Mail || initialDefaults.email,
          phone: res.Phone ?? initialDefaults.phone,
          timezone: res.Time_Zone || initialDefaults.timezone,
          currency: res.Currencies || initialDefaults.currency,
          language: res.Language || initialDefaults.language,
          registered: res.Registered_Address ?? initialDefaults.registered,
          sameAddress: res.Same_As_Registered !== undefined ? Boolean(res.Same_As_Registered) : initialDefaults.sameAddress,
          communication: res.Communication_Address_Text ?? initialDefaults.communication,
          logo: res.Logo_Data || initialDefaults.logo,
          banner: res.Banner_Data || initialDefaults.banner,
          CIN: res.CIN ?? initialDefaults.CIN,
          GSTIN: res.Organization_GST ?? initialDefaults.GSTIN,
          PAN: res.PAN ?? initialDefaults.PAN,
          TAN: res.TAN ?? initialDefaults.TAN,
          preferences: Array.isArray(res.Preferences_JSON) && res.Preferences_JSON.length > 0
            ? res.Preferences_JSON
            : initialDefaults.preferences,
        };
        setValue(mapped);
        setSaved(mapped);
      } catch (err) {
        console.warn('Failed to load OrganizationSettingCRUD:', err);
      }
    })();
    return () => { active = false; };
  }, [tenantId]);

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
      const res = await platformConfigApi.saveOrganizationSetting(payload);
      if (res?.id) setOrgId(res.id);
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
    return <SettingsField key={key} label={label} required={props.required}>
      <Input className="h-9 text-xs" {...props} value={value[key]} onChange={e => update(key, e.target.value)} />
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
    if (form.current?.reportValidity()) save('published');
  }
  const branding = <SettingsPanel title="Logo & Branding" icon={ImageIcon}>
    <div className="grid gap-4 sm:grid-cols-2">
      <BrandAsset value={value.logo} name={value.name} onChange={next => update('logo', next)} />
      <BrandAsset banner value={value.banner} name={value.name} onChange={next => update('banner', next)} />
    </div>
  </SettingsPanel>;
  const preferencePanel = <SettingsPanel title="Organization Preferences" icon={Settings}>
    {preferences.map(pref => <div key={pref} className="flex min-h-9 items-center justify-between gap-3 border-b pb-2 last:border-0">
      {pref}<ToggleSwitch checked={value.preferences.includes(pref)} ariaLabel={pref}
        onChange={on => update('preferences', on ? [...value.preferences, pref] : value.preferences.filter(p => p !== pref))} />
    </div>)}
  </SettingsPanel>;
  const timezone = <SettingsField label="Time Zone" required>
    <EditableComboSelect
      value={value.timezone}
      options={TIMEZONE_OPTIONS}
      onChange={next => update('timezone', next)}
      placeholder="Type or select time zone"
    />
  </SettingsField>;

  return <div className="space-y-5 pb-8">
    <SettingsMasterHeader breadcrumbs={['Organization Settings']} icon={Building2} title="Organization Settings"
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
      {section === 'Regional Settings' && <SettingsPanel title={section} icon={Globe} className="max-w-2xl">{timezone}
        {selectField('currency', 'Currency', ['INR', 'USD', 'GBP', 'EUR'])}{selectField('language', 'Language', ['English', 'Hindi', 'Tamil'])}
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
