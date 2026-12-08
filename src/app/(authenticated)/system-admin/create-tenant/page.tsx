
'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Building2, Layers, CheckCircle2, X, ChevronRight,
  ChevronLeft, GraduationCap, Users, Code2, Store,
  Home, CalendarDays, HardDrive, UserCog, Eye, EyeOff,
  FileText, ShieldCheck, Check, ClipboardList, Mail,
  Phone, MapPin, Globe, Lock, Sparkles
} from 'lucide-react';

import {
  Card, CardContent, CardHeader, CardTitle
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const STEPS = [
  'Basic Information',
  'Plan & Limits',
  'Access & Modules',
  'Review & Create',
];

const MODULES = [
  { name: 'Education', icon: GraduationCap },
  { name: 'CRM', icon: Users },
  { name: 'IT', icon: Code2 },
  { name: 'People (HRMS)', icon: UserCog },
  { name: 'Retail', icon: Store },
  { name: 'Real Estate', icon: Home },
];

const MODULE_FEATURES: Record<string, string[]> = {
  Education: [
    'Student Management',
    'Admissions',
    'Fees Management',
    'Attendance',
    'Assessment & Exams',
    'Parent / Student Portal',
    'Transport',
    'Hostel',
    'Library',
    'Inventory',
    'Integration (WhatsApp / SMS / Email)',
  ],
  CRM: [
    'Lead Management',
    'Contact Management',
    'Account Management',
    'Opportunity Management',
    'Sales Pipeline',
    'Task Management',
    'Email Integration',
    'Campaign Management',
    'Reports & Analytics',
  ],
  IT: [
    'Asset Management',
    'Incident Management',
    'Service Requests',
    'Change Management',
    'Problem Management',
    'Knowledge Base',
    'IT Monitoring',
    'Reports & Analytics',
  ],
  'People (HRMS)': [
    'Employee Management',
    'Attendance Management',
    'Leave Management',
    'Payroll Management',
    'Recruitment',
    'Performance Management',
    'Employee Self Service',
    'Reports & Analytics',
  ],
  Retail: [
    'Product Management',
    'Inventory Management',
    'Order Management',
    'Point of Sale',
    'Customer Management',
    'Supplier Management',
    'Purchase Management',
    'Sales Reports',
  ],
  'Real Estate': [
    'Property Management',
    'Lead Management',
    'Tenant Management',
    'Lease Management',
    'Property Listings',
    'Payment Tracking',
    'Maintenance Requests',
    'Reports & Analytics',
  ],
};

const INPUT =
  'w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100';

const LABEL = 'mb-1.5 block text-[11px] font-semibold text-slate-700';

type FormData = {
  tenantName: string;
  tenantId: string;
  domain: string;
  displayName: string;
  organizationType: string;
  industry: string;
  country: string;
  state: string;
  address: string;
  timezone: string;
  plan: string;
  billingCycle: string;
  startDate: string;
  renewalDate: string;
  users: string;
  storage: string;
  records: string;
  apiCalls: string;
  adminUser: string;
  role: string;
  password: string;
};

const INITIAL_FORM: FormData = {
  tenantName: 'Green Valley School',
  tenantId: 'TEN-1048',
  domain: 'greenvalley.edu.in',
  displayName: 'Green Valley School',
  organizationType: 'Education',
  industry: 'K-12 School',
  country: 'India',
  state: 'Tamil Nadu',
  address: 'No. 25, Velachery Main Road,\nChennai – 600042',
  timezone: '(GMT+05:30) India Standard Time',
  plan: 'Professional',
  billingCycle: 'Annual',
  startDate: '2026-04-01',
  renewalDate: '2027-03-31',
  users: '200',
  storage: '100',
  records: '50000',
  apiCalls: '100000',
  adminUser: 'principal@greenvalley.edu.in',
  role: 'Tenant Admin',
  password: 'Tenant@123',
};

function Field({
  label,
  value,
  onChange,
  required,
  type = 'text',
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  disabled?: boolean;
}) {
  return (
    <div className="min-w-0">
      <label className={LABEL}>
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      <input
        type={type}
        value={value}
        disabled={disabled}
        onChange={e => onChange(e.target.value)}
        className={`${INPUT} ${disabled ? 'bg-slate-100 text-slate-500' : ''}`}
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  required?: boolean;
}) {
  return (
    <div className="min-w-0">
      <label className={LABEL}>
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className={INPUT}
      >
        {options.map(option => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </div>
  );
}

function SummaryRow({ label, value, icon: Icon }: {
  label: string;
  value: string;
  icon?: any;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2.5 py-2.5">
      {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#6d19e8]" />}
      <span className="w-[38%] shrink-0 text-[11px] text-slate-600">{label}</span>
      <span className="text-[11px] font-semibold text-slate-800">:</span>
      <span className="min-w-0 flex-1 break-words text-[11px] font-medium text-slate-900">{value || '—'}</span>
    </div>
  );
}

export default function CreateTenantPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormData>(INITIAL_FORM);

  const [selectedModule, setSelectedModule] = useState('Education');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([
    'Student Management',
    'Admissions',
    'Fees Management',
    'Attendance',
    'Assessment & Exams',
    'Parent / Student Portal',
  ]);

  const [sendActivation, setSendActivation] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(false);

  const update = (key: keyof FormData, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setError('');
  };

  const updateModule = (moduleName: string) => {
    setSelectedModule(moduleName);
    setSelectedFeatures([]);
  };

  const toggleFeature = (feature: string) => {
    setSelectedFeatures(prev =>
      prev.includes(feature)
        ? prev.filter(item => item !== feature)
        : [...prev, feature]
    );
  };

  const features = useMemo(
    () => MODULE_FEATURES[selectedModule] || [],
    [selectedModule]
  );

  const dateFormat = (date: string) => {
    if (!date) return '—';
    return new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const validate = () => {
    if (step === 0) {
      if (!form.tenantName.trim() || !form.domain.trim() ||
          !form.organizationType || !form.industry || !form.state) {
        setError('Please complete all required Basic Information fields.');
        return false;
      }

      if (!/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(form.domain)) {
        setError('Please enter a valid domain name.');
        return false;
      }
    }

    if (step === 1) {
      if (
        Number(form.users) <= 0 ||
        Number(form.storage) <= 0 ||
        Number(form.records) <= 0 ||
        Number(form.apiCalls) <= 0
      ) {
        setError('Please enter valid usage limits greater than zero.');
        return false;
      }

      if (!form.startDate || !form.renewalDate ||
          new Date(form.renewalDate) <= new Date(form.startDate)) {
        setError('Renewal date must be after the start date.');
        return false;
      }
    }

    if (step === 2) {
      if (!selectedModule || !selectedFeatures.length) {
        setError('Select a module and at least one module feature.');
        return false;
      }

      if (!form.adminUser.trim() || !form.role || !form.password.trim()) {
        setError('Please complete the required administrator access details.');
        return false;
      }

      if (form.adminUser && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.adminUser)) {
        setError('Please enter a valid administrator email address.');
        return false;
      }
    }

    setError('');
    return true;
  };

  const nextStep = () => {
    if (validate()) {
      setStep(prev => Math.min(3, prev + 1));
    }
  };

  const previousStep = () => {
    setStep(prev => Math.max(0, prev - 1));
    setError('');
  };

  const createTenant = () => {
    if (!validate()) return;
    setCreated(true);
  };

  const reset = () => {
    setForm(INITIAL_FORM);
    setStep(0);
    setSelectedModule('Education');
    setSelectedFeatures([
      'Student Management',
      'Admissions',
      'Fees Management',
      'Attendance',
      'Assessment & Exams',
      'Parent / Student Portal',
    ]);
    setSendActivation(true);
    setCreated(false);
    setError('');
  };

  if (created) {
    return (
      <div className="flex min-h-[75vh] items-center justify-center bg-slate-50/60 p-5">
        <Card className="w-full max-w-lg">
          <CardContent className="p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h2 className="mt-5 text-xl font-bold text-slate-900">Tenant Created Successfully!</h2>
            <p className="mt-2 text-sm text-slate-500">
              {form.tenantName} has been created in this frontend preview.
            </p>
            <div className="my-5 rounded-xl bg-slate-50 p-4 text-left text-xs">
              <SummaryRow label="Tenant Name" value={form.tenantName} />
              <SummaryRow label="Tenant ID" value={form.tenantId} />
              <SummaryRow label="Plan" value={`${form.plan} (${form.billingCycle})`} />
              <SummaryRow label="Module" value={selectedModule} />
              <SummaryRow label="Admin User" value={form.adminUser} />
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" onClick={reset}>Create Another Tenant</Button>
              <Link href="/system-admin/tenant-management">
                <Button className="bg-[#6d19e8] hover:bg-[#5814bd]">Back to Tenant Management</Button>
              </Link>
            </div>
            <p className="mt-4 text-[10px] text-slate-400">
              Frontend demonstration only. No data has been saved to a backend.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-4 bg-slate-50/60 p-3 sm:p-5">

      {/* Header */}
      <div>
        <p className="text-xs font-medium text-slate-500">
          System Administration <ChevronRight className="inline h-3 w-3" />
          Platform Configuration <ChevronRight className="inline h-3 w-3" />
          Tenant Management <ChevronRight className="inline h-3 w-3" />
          <span className="font-semibold text-slate-900"> Create Tenant</span>
        </p>

        <p className="mt-1 text-xs text-slate-500">
          Create a new tenant with organization details, subscription plan, module access, and usage limits.
        </p>

        <div className="mt-3 flex items-center gap-3">
          <div className="rounded-lg bg-purple-100 p-2.5 text-[#6d19e8]">
            <Building2 className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Create Tenant</h1>
        </div>
      </div>

      {/* Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3">
        {STEPS.map((title, index) => (
          <React.Fragment key={title}>
            <button
              onClick={() => {
                if (index <= step) {
                  setStep(index);
                  setError('');
                } else if (index === step + 1) {
                  nextStep();
                }
              }}
              className="flex items-center gap-2"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold ${
                step === index
                  ? 'border-[#6d19e8] bg-[#6d19e8] text-white'
                  : index < step
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : 'border-slate-300 bg-white text-slate-500'
              }`}>
                {index < step ? <Check className="h-4 w-4" /> : index + 1}
              </span>
              <span className={`whitespace-nowrap text-[11px] font-semibold sm:text-xs ${
                step === index ? 'text-[#6d19e8]' : 'text-slate-700'
              }`}>
                {title}
              </span>
            </button>
            {index < 3 && <div className="hidden h-px min-w-5 flex-1 bg-slate-300 sm:block" />}
          </React.Fragment>
        ))}
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">

        <div className="space-y-4 xl:col-span-8">

          {/* Basic Information + Plan & Limits */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

            {/* Basic Information */}
            <Card className="border-slate-200 shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Building2 className="h-5 w-5 text-[#6d19e8]" />
                  Basic Information
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                <Field label="Tenant Name" required value={form.tenantName} onChange={v => update('tenantName', v)} />
                <Field label="Tenant ID (Auto)" value={form.tenantId} onChange={v => update('tenantId', v)} disabled />
                <Field label="Domain / Subdomain" required value={form.domain} onChange={v => update('domain', v)} />
                <Field label="Display Name" value={form.displayName} onChange={v => update('displayName', v)} />
                <SelectField label="Organization Type" required value={form.organizationType} onChange={v => update('organizationType', v)} options={['Education', 'Business', 'Government', 'Non-Profit', 'Other']} />
                <SelectField label="Industry" required value={form.industry} onChange={v => update('industry', v)} options={['K-12 School', 'Higher Education', 'IT Services', 'Retail', 'Healthcare', 'Real Estate', 'Other']} />
                <SelectField label="Country" value={form.country} onChange={v => update('country', v)} options={['India', 'United States', 'United Kingdom', 'Singapore', 'Other']} />
                <SelectField label="State" value={form.state} onChange={v => update('state', v)} options={['Tamil Nadu', 'Karnataka', 'Kerala', 'Andhra Pradesh', 'Telangana', 'Maharashtra', 'Other']} />

                <div className="sm:col-span-2">
                  <label className={LABEL}>Address</label>
                  <textarea
                    rows={2}
                    value={form.address}
                    onChange={e => update('address', e.target.value)}
                    className={INPUT}
                  />
                </div>

                <div className="sm:col-span-2">
                  <SelectField
                    label="Time Zone"
                    value={form.timezone}
                    onChange={v => update('timezone', v)}
                    options={[
                      '(GMT+05:30) India Standard Time',
                      '(GMT+00:00) UTC',
                      '(GMT-05:00) Eastern Time',
                      '(GMT+08:00) Singapore Time',
                    ]}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Plan and Limits */}
            <div className="space-y-4">
              <Card className="border-slate-200 shadow-none">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Layers className="h-5 w-5 text-[#6d19e8]" />
                    Plan & Limits
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <SelectField
                      label="Subscription Plan"
                      value={form.plan}
                      onChange={v => update('plan', v)}
                      options={['Starter', 'Professional', 'Enterprise', 'Custom']}
                    />

                    <div>
                      <label className={LABEL}>Billing Cycle *</label>
                      <div className="flex h-[36px] items-center gap-4 rounded-lg border border-slate-200 px-2">
                        {['Monthly', 'Annual'].map(cycle => (
                          <label key={cycle} className="flex cursor-pointer items-center gap-1.5 text-xs">
                            <input
                              type="radio"
                              name="billingCycle"
                              checked={form.billingCycle === cycle}
                              onChange={() => update('billingCycle', cycle)}
                              className="accent-[#6d19e8]"
                            />
                            {cycle}
                          </label>
                        ))}
                      </div>
                    </div>

                    <Field label="Start Date" type="date" value={form.startDate} onChange={v => update('startDate', v)} />
                    <Field label="Renewal Date" type="date" value={form.renewalDate} onChange={v => update('renewalDate', v)} />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-none">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Layers className="h-4 w-4 text-[#6d19e8]" />
                    Usage Limits
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Total Users" required type="number" value={form.users} onChange={v => update('users', v)} />
                  <Field label="Storage (GB)" required type="number" value={form.storage} onChange={v => update('storage', v)} />
                  <Field label="Leads / Records" required type="number" value={form.records} onChange={v => update('records', v)} />
                  <Field label="API Calls / Month" type="number" value={form.apiCalls} onChange={v => update('apiCalls', v)} />
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Access and Modules */}
          <Card className="border-slate-200 shadow-none">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Layers className="h-5 w-5 text-[#6d19e8]" />
                Access & Modules
              </CardTitle>
              <p className="text-[11px] text-slate-500">
                Select the products/modules to enable for this tenant.
              </p>
            </CardHeader>

            <CardContent className="space-y-3">

              {/* Module selection */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
                {MODULES.map(module => {
                  const Icon = module.icon;
                  const active = selectedModule === module.name;

                  return (
                    <button
                      key={module.name}
                      onClick={() => updateModule(module.name)}
                      className={`flex items-center justify-center gap-2 rounded-lg border px-2 py-3 text-[11px] font-semibold transition ${
                        active
                          ? 'border-purple-300 bg-purple-50 text-[#6d19e8]'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-purple-200'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{module.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Module features and Role Setup */}
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">

                <div className="rounded-lg border border-slate-200 p-3">
                  <h3 className="mb-3 flex items-center gap-2 text-xs font-bold text-slate-800">
                    <ClipboardList className="h-4 w-4 text-[#6d19e8]" />
                    Module Features
                    <Badge className="ml-auto border-0 bg-purple-100 text-purple-700">
                      {selectedFeatures.length} Selected
                    </Badge>
                  </h3>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-3">
                    {features.map(feature => (
                      <label
                        key={feature}
                        className="flex cursor-pointer items-start gap-2 text-[11px] text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={selectedFeatures.includes(feature)}
                          onChange={() => toggleFeature(feature)}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-[#6d19e8]"
                        />
                        <span>{feature}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 p-3">
                  <h3 className="mb-3 flex items-center gap-2 text-xs font-bold text-slate-800">
                    <ShieldCheck className="h-4 w-4 text-[#6d19e8]" />
                    Role & Access Setup
                  </h3>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Field
                        label="Admin User (Email)"
                        required
                        value={form.adminUser}
                        onChange={v => update('adminUser', v)}
                      />
                    </div>

                    <SelectField
                      label="Role"
                      value={form.role}
                      onChange={v => update('role', v)}
                      options={['Tenant Admin', 'Tenant Manager', 'Module Admin', 'User']}
                    />

                    <div>
                      <label className={LABEL}>Temporary Password *</label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={form.password}
                          onChange={e => update('password', e.target.value)}
                          className={`${INPUT} pr-9`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(v => !v)}
                          className="absolute right-2.5 top-2 text-slate-500"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <label className="mt-4 flex cursor-pointer items-center gap-2 text-[11px] text-slate-700">
                    <input
                      type="checkbox"
                      checked={sendActivation}
                      onChange={e => setSendActivation(e.target.checked)}
                      className="h-4 w-4 accent-[#6d19e8]"
                    />
                    Send activation link and credentials to this user
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Validation */}
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {error}
            </div>
          )}
        </div>

        {/* Tenant Summary */}
        <Card className="h-fit overflow-hidden border-slate-200 shadow-none xl:sticky xl:top-4 xl:col-span-4">
          <CardHeader className="border-b border-purple-100 bg-purple-50/80 pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <FileText className="h-5 w-5 text-[#6d19e8]" />
              Tenant Summary
            </CardTitle>
          </CardHeader>

          <CardContent className="divide-y divide-slate-100 px-4 py-2">
            <SummaryRow icon={Building2} label="Tenant Name" value={form.tenantName} />
            <SummaryRow icon={CalendarDays} label="Tenant ID" value={form.tenantId} />
            <SummaryRow icon={Globe} label="Domain" value={form.domain} />
            <SummaryRow icon={Building2} label="Industry" value={form.industry} />
            <SummaryRow icon={Layers} label="Plan" value={`${form.plan} (${form.billingCycle})`} />
            <SummaryRow icon={Users} label="Users Limit" value={form.users} />
            <SummaryRow icon={HardDrive} label="Storage Limit" value={`${form.storage} GB`} />
            <SummaryRow icon={Layers} label="Modules" value={selectedModule} />
            <SummaryRow icon={CalendarDays} label="Start Date" value={dateFormat(form.startDate)} />
            <SummaryRow icon={CalendarDays} label="Renewal Date" value={dateFormat(form.renewalDate)} />
          </CardContent>

          <div className="border-t border-slate-100 bg-slate-50/70 p-3">
            <p className="mb-2 text-[11px] font-semibold text-slate-600">Configuration Progress</p>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[#6d19e8] transition-all"
                style={{ width: `${((step + 1) / 4) * 100}%` }}
              />
            </div>
            <p className="mt-2 text-right text-[10px] text-slate-500">
              Step {step + 1} of 4
            </p>
          </div>
        </Card>
      </div>

      {/* Footer actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        <div>
          <Link href="/system-admin/tenant-management">
            <Button variant="outline" className="gap-2 border-purple-200 text-[#6d19e8]">
              <X className="h-4 w-4" /> Cancel
            </Button>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            disabled={step === 0}
            onClick={previousStep}
            className="gap-1.5 border-purple-200 text-[#6d19e8]"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </Button>

          {step < 3 ? (
            <Button
              onClick={nextStep}
              className="gap-2 bg-[#6d19e8] text-white hover:bg-[#5814bd]"
            >
              Next: {STEPS[step + 1]} <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={createTenant}
              className="gap-2 bg-[#6d19e8] text-white hover:bg-[#5814bd]"
            >
              <CheckCircle2 className="h-4 w-4" /> Create Tenant
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
