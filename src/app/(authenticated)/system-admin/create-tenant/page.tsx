'use client';

import React, { useState } from 'react';
import {
  Building2, Layers, ShieldCheck, CheckCircle2, X, ChevronLeft, ChevronRight,
  Eye, EyeOff,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  PageHeader, TenantSelector, SectionTitle, FeedbackBanner,
} from '@/components/system-admin/SystemAdminPrimitives';

const STEPS = [
  { id: 1, label: 'Basic Information' },
  { id: 2, label: 'Plan & Limits' },
  { id: 3, label: 'Access & Modules' },
  { id: 4, label: 'Review & Create' },
];

const PRODUCTS = ['Education', 'CRM', 'IT', 'People (HRMS)', 'Retail', 'Real Estate'];

const FEATURES = [
  'Student Management', 'Admissions', 'Fees Management',
  'Attendance', 'Assessment & Exams', 'Parent / Student Portal',
  'Transport', 'Hostel', 'Library',
  'Inventory', 'Integration (WhatsApp / SMS / Email)',
];

export default function CreateTenantPage() {
  const [step, setStep] = useState(1);
  const [tenantName, setTenantName] = useState('Green Valley School');
  const [domain, setDomain] = useState('greenvalley.edu.in');
  const [industry, setIndustry] = useState('K-12 School');
  const [plan, setPlan] = useState('Professional');
  const [billingCycle, setBillingCycle] = useState<'Monthly' | 'Annual'>('Annual');
  const [usersLimit, setUsersLimit] = useState('200');
  const [storageLimit, setStorageLimit] = useState('100');
  const [selectedProduct, setSelectedProduct] = useState('Education');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(FEATURES.slice(0, 6));
  const [showPwd, setShowPwd] = useState(false);
  const [message, setMessage] = useState('');

  const toggleFeature = (feat: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(feat) ? prev.filter((f) => f !== feat) : [...prev, feat]
    );
  };

  return (
    <div className="min-h-screen space-y-5 bg-slate-50/70 p-4 sm:p-5 lg:p-6">
      <PageHeader
        breadcrumbs={['System Administration', 'Platform Configuration', 'Tenant Management', 'Create Tenant']}
        title="Create Tenant"
        subtitle="Create a new tenant with organization details, subscription plan, module access, and usage limits."
        icon={Building2}
        actions={<TenantSelector />}
      />

      <FeedbackBanner message={message} onClose={() => setMessage('')} />

      {/* 4-Step Stepper */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
        {STEPS.map((s, idx) => {
          const active = step === s.id;
          const completed = step > s.id;
          return (
            <React.Fragment key={s.id}>
              <button
                onClick={() => setStep(s.id)}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#6d19e8] text-white shadow-sm'
                    : completed
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                    active
                      ? 'bg-white text-[#6d19e8]'
                      : completed
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {completed ? '✓' : s.id}
                </span>
                {s.label}
              </button>
              {idx < STEPS.length - 1 && <div className="h-px flex-1 bg-slate-200 min-w-[24px]" />}
            </React.Fragment>
          );
        })}
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-9 space-y-4">
          {step === 4 ? (
            <Card className="border-slate-200 shadow-sm">
              <SectionTitle title="Review & Create Tenant" icon={CheckCircle2} />
              <CardContent className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg bg-slate-50 p-4">
                  <div><span className="text-slate-500">Tenant Name:</span> <strong className="text-slate-900">{tenantName}</strong></div>
                  <div><span className="text-slate-500">Domain:</span> <strong className="text-slate-900">{domain}</strong></div>
                  <div><span className="text-slate-500">Industry:</span> <strong className="text-slate-900">{industry}</strong></div>
                  <div><span className="text-slate-500">Subscription Plan:</span> <strong className="text-slate-900">{plan} ({billingCycle})</strong></div>
                  <div><span className="text-slate-500">Product Module:</span> <strong className="text-slate-900">{selectedProduct}</strong></div>
                  <div><span className="text-slate-500">Enabled Features:</span> <strong className="text-slate-900">{selectedFeatures.length} selected</strong></div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Basic Information */}
                <Card className="border-slate-200 shadow-sm">
                  <SectionTitle title="Basic Information" icon={Building2} />
                  <CardContent className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="font-medium text-slate-700">Tenant Name *</label>
                      <Input value={tenantName} onChange={(e) => setTenantName(e.target.value)} className="mt-1 h-8 text-xs" />
                    </div>
                    <div>
                      <label className="font-medium text-slate-700">Tenant ID (Auto)</label>
                      <Input defaultValue="TEN-1048" readOnly className="mt-1 h-8 text-xs bg-slate-100" />
                    </div>
                    <div>
                      <label className="font-medium text-slate-700">Domain / Subdomain *</label>
                      <div className="relative mt-1">
                        <Input value={domain} onChange={(e) => setDomain(e.target.value)} className="h-8 text-xs pr-7" />
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 absolute right-2 top-2" />
                      </div>
                    </div>
                    <div>
                      <label className="font-medium text-slate-700">Display Name</label>
                      <Input defaultValue="Green Valley School" className="mt-1 h-8 text-xs" />
                    </div>
                    <div>
                      <label className="font-medium text-slate-700">Organization Type *</label>
                      <select className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs">
                        <option>Education</option>
                        <option>Enterprise</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-medium text-slate-700">Industry *</label>
                      <select value={industry} onChange={(e) => setIndustry(e.target.value)} className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs">
                        <option>K-12 School</option>
                        <option>Higher Education</option>
                        <option>IT Services</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-medium text-slate-700">Country *</label>
                      <select className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs">
                        <option>India</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-medium text-slate-700">State *</label>
                      <select className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs">
                        <option>Tamil Nadu</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-medium text-slate-700">Address</label>
                      <textarea
                        defaultValue="No. 25, Velachery Main Road, Chennai - 600042"
                        className="mt-1 w-full rounded-md border border-slate-200 p-2 text-xs h-16"
                      />
                    </div>
                    <div>
                      <label className="font-medium text-slate-700">Time Zone *</label>
                      <select className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs">
                        <option>(GMT+05:30) India Standard Time</option>
                      </select>
                    </div>
                  </CardContent>
                </Card>

                {/* Plan & Limits */}
                <Card className="border-slate-200 shadow-sm">
                  <SectionTitle title="Plan & Limits" icon={Layers} />
                  <CardContent className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-medium text-slate-700">Subscription Plan *</label>
                        <select value={plan} onChange={(e) => setPlan(e.target.value)} className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs">
                          <option>Professional</option>
                          <option>Standard</option>
                          <option>Enterprise</option>
                        </select>
                      </div>
                      <div>
                        <label className="font-medium text-slate-700">Billing Cycle *</label>
                        <div className="flex items-center gap-4 mt-2">
                          {(['Monthly', 'Annual'] as const).map((cycle) => (
                            <label key={cycle} className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="radio"
                                checked={billingCycle === cycle}
                                onChange={() => setBillingCycle(cycle)}
                                className="accent-[#6d19e8]"
                              />
                              {cycle}
                            </label>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="font-medium text-slate-700">Start Date *</label>
                        <Input defaultValue="01 Apr 2026" className="mt-1 h-8 text-xs" />
                      </div>
                      <div>
                        <label className="font-medium text-slate-700">Renewal Date</label>
                        <Input defaultValue="31 Mar 2027" className="mt-1 h-8 text-xs" />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100">
                      <div className="font-semibold text-slate-800 mb-2">Usage Limits</div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-slate-600">Total Users *</label>
                          <Input type="number" value={usersLimit} onChange={(e) => setUsersLimit(e.target.value)} className="mt-1 h-8 text-xs" />
                        </div>
                        <div>
                          <label className="text-slate-600">Storage (GB) *</label>
                          <Input type="number" value={storageLimit} onChange={(e) => setStorageLimit(e.target.value)} className="mt-1 h-8 text-xs" />
                        </div>
                        <div>
                          <label className="text-slate-600">Leads / Records *</label>
                          <Input defaultValue="50,000" className="mt-1 h-8 text-xs" />
                        </div>
                        <div>
                          <label className="text-slate-600">API Calls / Month</label>
                          <Input defaultValue="100,000" className="mt-1 h-8 text-xs" />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Access & Modules */}
              <Card className="border-slate-200 shadow-sm">
                <SectionTitle title="Access & Modules" icon={ShieldCheck} />
                <CardContent className="space-y-4 text-xs">
                  <p className="text-slate-500 -mt-2">Select the products/modules to enable for this tenant.</p>
                  <div className="flex flex-wrap gap-2">
                    {PRODUCTS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setSelectedProduct(p)}
                        className={`rounded-lg px-4 py-2 font-semibold border transition-all cursor-pointer ${
                          selectedProduct === p
                            ? 'bg-purple-50 border-[#6d19e8] text-[#6d19e8] shadow-xs'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-slate-100">
                    <div className="md:col-span-7">
                      <div className="font-semibold text-slate-800 mb-2">Module Features</div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {FEATURES.map((f) => (
                          <label key={f} className="flex items-center gap-1.5 text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedFeatures.includes(f)}
                              onChange={() => toggleFeature(f)}
                              className="accent-[#6d19e8]"
                            />
                            {f}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="md:col-span-5 space-y-2.5 md:border-l border-slate-100 md:pl-4">
                      <div className="font-semibold text-slate-800">Role &amp; Access Setup</div>
                      <div>
                        <label className="text-slate-600">Admin User (Name) *</label>
                        <Input defaultValue="principal@greenvalley.edu.in" className="mt-1 h-8 text-xs" />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-slate-600">Role *</label>
                          <select className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs">
                            <option>Tenant Admin</option>
                            <option>Super Admin</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-slate-600">Temp Password *</label>
                          <div className="relative mt-1">
                            <Input type={showPwd ? 'text' : 'password'} defaultValue="password123" className="h-8 text-xs pr-7" />
                            <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-2 top-2 text-slate-400 cursor-pointer">
                              {showPwd ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            </button>
                          </div>
                        </div>
                      </div>
                      <label className="flex items-center gap-1.5 text-slate-600 cursor-pointer pt-1">
                        <input type="checkbox" defaultChecked className="accent-[#6d19e8]" />
                        Send activation link and credentials to this user
                      </label>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-between pt-1">
            <Button variant="outline" onClick={() => { setStep(1); setMessage('Reset tenant creation form.'); }} className="text-xs border-purple-200 text-[#6d19e8]">
              <X className="h-3.5 w-3.5 mr-1" /> Cancel
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="outline" disabled={step === 1} onClick={() => setStep(Math.max(1, step - 1))} className="text-xs">
                <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Previous
              </Button>
              {step < 4 ? (
                <Button onClick={() => setStep(step + 1)} className="bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs">
                  Next: {STEPS[step].label} <ChevronRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              ) : (
                <Button onClick={() => setMessage(`Tenant "${tenantName}" (TEN-1048) created and activation email sent.`)} className="bg-[#6d19e8] hover:bg-[#5814bd] text-white text-xs">
                  Create Tenant
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Tenant Summary */}
        <div className="lg:col-span-3">
          <Card className="border-purple-100 bg-gradient-to-b from-purple-50/50 to-white shadow-sm">
            <SectionTitle title="Tenant Summary" icon={Building2} />
            <CardContent className="space-y-2.5 text-xs">
              {[
                ['Tenant Name', tenantName],
                ['Tenant ID', 'TEN-1048'],
                ['Domain', domain],
                ['Industry', industry],
                ['Plan', `${plan} (${billingCycle})`],
                ['Users Limit', usersLimit],
                ['Storage Limit', `${storageLimit} GB`],
                ['Modules', selectedProduct],
                ['Start Date', '01 Apr 2026'],
                ['Renewal Date', '31 Mar 2027'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2 border-b last:border-0 border-purple-100 pb-1.5">
                  <span className="text-slate-500">{k}</span>
                  <span className="font-semibold text-slate-900 text-right">: {v}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
