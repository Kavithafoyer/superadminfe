'use client';

import { CustomerSelect } from '@/components/customer/CustomerSelect';
import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  Building2,
  Mail,
  Phone,
  DollarSign,
  ShieldCheck,
  Palette,
  Sliders,
  Check,
  ArrowLeft,
  Save,
  Globe,
  FileText,
  UserCheck,
  CreditCard,
  MapPin,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Textarea } from '@/components/ui/textarea';
import {
  useCreateAccountMutation,
  useGetAccountByIdQuery,
  useGetAccountLookupsQuery,
  useUpdateAccountMutation,
} from '@/service/api/superAdminService';
import { useGetSLAPoliciesWithoutPaginationQuery } from '@/service/api/slaEscalationsApi';
import { useGetLeadOwnersDropdownQuery } from '@/service/api/leadsApi';

export interface CustomerFormData {
  customerId: string;
  name: string;
  industry: string;
  accountType: string;
  contactPerson: string;
  email: string;
  phone: string;
  hqAddress: string;
  country: string;
  accountOwner: string;
  slaTier: string;
  slackConnect: boolean;
  currency: string;
  paymentTerms: string;
  creditLimit: string;
  taxId: string;
  customerColor: string;
  customerTag: string;
  status: 'Active' | 'Expiring' | 'Prospect';
  msaRef: string;
  ndaSigned: boolean;
  autoInvoice: boolean;
  notes: string;
}

const PRESET_COLORS = ['#5046e5', '#2563eb', '#0d9488', '#16a34a', '#d97706', '#9333ea', '#e11d48'];

const EMPTY_CUSTOMER_FORM: CustomerFormData = {
  customerId: '',
  name: '',
  industry: '',
  accountType: '',
  contactPerson: '',
  email: '',
  phone: '',
  hqAddress: '',
  country: '',
  accountOwner: '',
  slaTier: '',
  slackConnect: false,
  currency: '',
  paymentTerms: '',
  creditLimit: '',
  taxId: '',
  customerColor: '#6222cc',
  customerTag: '',
  status: 'Active',
  msaRef: '',
  ndaSigned: false,
  autoInvoice: true,
  notes: '',
};

export function CustomerCreateScreen({
  mode = 'create',
  customerId,
}: {
  mode?: 'create' | 'edit';
  customerId?: string;
}) {
  const router = useRouter();
  const { data: lookups } = useGetAccountLookupsQuery();
  const { data: slaPolicies = [] } = useGetSLAPoliciesWithoutPaginationQuery();
  const { data: accountOwners = [] } = useGetLeadOwnersDropdownQuery();

  const currentAccountOwner = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const uid = localStorage.getItem('UserId') || localStorage.getItem('userId');
    if (uid) {
      const matched = accountOwners.find((o) => String(o.id) === String(uid));
      if (matched?.label) return matched.label;
    }
    try {
      const raw = localStorage.getItem('userData');
      if (raw) {
        const u = JSON.parse(raw);
        const full = [u?.first_name, u?.last_name].filter(Boolean).join(' ').trim();
        if (full) return full;
        if (u?.name || u?.username || u?.email) return String(u.name || u.username || u.email);
      }
    } catch {
      // ignore invalid JSON
    }
    return localStorage.getItem('username') || localStorage.getItem('UserName') || '';
  }, [accountOwners]);
  const { data: existingAccount } = useGetAccountByIdQuery(customerId ?? '', {
    skip: mode !== 'edit' || !customerId,
  });
  const [createAccount, { isLoading: creating }] = useCreateAccountMutation();
  const [updateAccount, { isLoading: updating }] = useUpdateAccountMutation();

  const [formData, setFormData] = useState<CustomerFormData>(EMPTY_CUSTOMER_FORM);

  useEffect(() => {
    if (mode === 'edit' && existingAccount) {
      const acc = existingAccount as any;
      setFormData((prev) => ({
        ...prev,
        customerId: acc.Account_Id || customerId || '',
        name: acc.Account_Name || '',
        industry: acc.Industry || '',
        accountType: acc.Account_Classification || '',
        contactPerson: acc.Contact_Name || acc.Customer_Name || '',
        email: acc.Email || '',
        phone: acc.Phone || acc.Mobile_Number || '',
        hqAddress: acc.Billing_Address || acc.Address || '',
        country: acc.Country || '',
        accountOwner: acc.Account_Owner || '',
        slaTier: acc.SLA_Tier || '',
        currency: acc.Currency || '',
        paymentTerms: acc.Payment_Terms || '',
        creditLimit: acc.Credit_Limit ? String(acc.Credit_Limit) : '',
        taxId: acc.GST_Number || acc.Tax_Id || '',
        customerTag: acc.Tag || '',
        status: (acc.Status as CustomerFormData['status']) || 'Active',
        notes: acc.Description || acc.Notes || '',
      }));
    }
  }, [mode, existingAccount, customerId]);

  useEffect(() => {
    if (mode === 'create' && lookups) {
      setFormData((prev) => ({
        ...prev,
        industry: prev.industry || lookups.industries[0] || '',
        accountType: prev.accountType || lookups.account_classifications[0] || '',
        country: prev.country || lookups.countries[0] || '',
        currency: prev.currency || lookups.currencies[0] || '',
        paymentTerms: prev.paymentTerms || lookups.payment_terms[0] || '',
        slaTier: prev.slaTier || slaPolicies[0]?.Policy_Name || '',
        accountOwner: prev.accountOwner || currentAccountOwner,
        status: (prev.status || lookups.statuses[0] || 'Active') as CustomerFormData['status'],
      }));
    }
  }, [mode, lookups]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Please fill in Company Name.');
      return;
    }
    const payload: Record<string, unknown> = {
      Account_Name: formData.name.trim(),
      Industry: formData.industry,
      Account_Classification: formData.accountType,
      Contact_Name: formData.contactPerson.trim(),
      Email: formData.email.trim(),
      Phone: formData.phone.trim(),
      Billing_Address: formData.hqAddress.trim(),
      Country: formData.country.trim(),
      Account_Owner: formData.accountOwner.trim() || currentAccountOwner,
      SLA_Tier: formData.slaTier,
      SLA_Policy_Id:
        slaPolicies.find((p) => p.Policy_Name === formData.slaTier)?.id ?? null,
      Currency: formData.currency,
      Payment_Terms: formData.paymentTerms,
      GST_Number: formData.taxId.trim(),
      Status: mode === 'create' ? 'Active' : (formData.status || 'Active'),
      Description: formData.notes.trim(),
    };
    try {
      if (mode === 'edit' && customerId) {
        await updateAccount({ id: Number(customerId) || customerId, ...payload } as any).unwrap();
        toast.success(`Customer "${formData.name}" updated successfully!`);
      } else {
        await createAccount(payload as any).unwrap();
        toast.success(`Customer "${formData.name}" created successfully!`);
      }
      router.push('/customer/master');
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.detail || 'Failed to save customer.');
    }
  };

  return (
    <div className="w-full space-y-6 pb-14 font-sans text-slate-800 antialiased">
      {/* 1. BREADCRUMBS & TOP BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/90 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
            <span
              className="hover:text-slate-800 cursor-pointer"
              onClick={() => router.push('/customer/master')}
            >
              Customer Management
            </span>
            <span className="text-slate-400">&gt;</span>
            <span
              className="hover:text-slate-800 cursor-pointer"
              onClick={() => router.push('/customer/master')}
            >
              Customer Master
            </span>
            <span className="text-slate-400">&gt;</span>
            <span className="text-slate-800 font-semibold">
              {mode === 'create' ? 'Create Customer' : `Edit ${formData.customerId}`}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {mode === 'create' ? 'Create Customer Account' : `Edit Customer: ${formData.name}`}
          </h1>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.push('/customer/master')}
            className="h-9 px-4 text-xs font-semibold border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            className="h-9 px-5 bg-[#5046e5] hover:bg-[#4338ca] text-white text-xs font-semibold shadow-xs flex items-center gap-1.5"
          >
            <Save className="h-4 w-4" />
            {mode === 'create' ? 'Save Customer' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* CARD 1: CUSTOMER ACCOUNT PROFILE */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 font-bold text-slate-900 text-sm border-b border-slate-100 pb-3">
            <span className="p-1.5 rounded-lg bg-indigo-50 text-[#5046e5]">
              <Building2 className="h-4 w-4" />
            </span>
            <span>1. Customer Account Profile</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">
                Customer ID <span className="text-rose-500">*</span>
              </label>
              <Input
                placeholder="e.g. CUST-8812"
                value={formData.customerId}
                onChange={(e) => setFormData({ ...formData, customerId: e.target.value })}
                className="h-9 text-xs uppercase font-medium"
                required
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="font-semibold text-slate-700">
                Company Legal Name <span className="text-rose-500">*</span>
              </label>
              <Input
                placeholder="e.g. Euro Textiles Pvt Ltd"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">Industry / Domain</label>
              <CustomerSelect
                value={formData.industry}
                onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#5046e5]"
              >
                <option value="">Select Industry</option>
                {(lookups?.industries ?? []).map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </CustomerSelect>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">Account Classification</label>
              <CustomerSelect
                value={formData.accountType}
                onChange={(e) => setFormData({ ...formData, accountType: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#5046e5]"
              >
                <option value="">Select Classification</option>
                {(lookups?.account_classifications ?? []).map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </CustomerSelect>
            </div>
          </div>
        </div>

        {/* CARD 2: PRIMARY CONTACT & HEADQUARTERS */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 font-bold text-slate-900 text-sm border-b border-slate-100 pb-3">
            <span className="p-1.5 rounded-lg bg-indigo-50 text-[#5046e5]">
              <Users className="h-4 w-4" />
            </span>
            <span>2. Primary Contact &amp; Headquarters</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="space-y-1.5 md:col-span-2">
              <label className="font-semibold text-slate-700">
                Primary Contact Person <span className="text-rose-500">*</span>
              </label>
              <Input
                placeholder="e.g. Vikram Patel – Managing Director"
                value={formData.contactPerson}
                onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">
                Official Email <span className="text-rose-500">*</span>
              </label>
              <Input
                type="email"
                placeholder="vikram@eurotextiles.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">Contact Phone</label>
              <Input
                placeholder="+91 98765 43210"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5 md:col-span-3">
              <label className="font-semibold text-slate-700">Headquarters Address</label>
              <Input
                placeholder="Street address, Industrial area, City, Postal Code"
                value={formData.hqAddress}
                onChange={(e) => setFormData({ ...formData, hqAddress: e.target.value })}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">Country</label>
              <CustomerSelect
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#5046e5]"
              >
                <option value="">Select Country</option>
                {(lookups?.countries ?? []).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </CustomerSelect>
            </div>
          </div>
        </div>

        {/* CARD 3: ACCOUNT MANAGEMENT & SLA */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 font-bold text-slate-900 text-sm border-b border-slate-100 pb-3">
            <span className="p-1.5 rounded-lg bg-indigo-50 text-[#5046e5]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <span>3. Account Management &amp; Support SLA</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">Assigned Account Owner</label>
              <SearchableSelect
                value={formData.accountOwner || currentAccountOwner || ''}
                options={(() => {
                  const opts = accountOwners.map((o) => ({ value: o.label, label: o.label }));
                  const currentVal = formData.accountOwner || currentAccountOwner;
                  if (currentVal && !opts.some((o) => o.value === currentVal)) {
                    opts.unshift({ value: currentVal, label: currentVal });
                  }
                  return opts;
                })()}
                onChange={(owner) => setFormData({ ...formData, accountOwner: owner })}
                placeholder="Select Account Owner"
                triggerClassName="flex items-center justify-between w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg font-medium text-slate-800 outline-none focus:ring-1 focus:ring-[#5046e5]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">Support SLA Tier</label>
              <CustomerSelect
                value={formData.slaTier}
                onChange={(e) => setFormData({ ...formData, slaTier: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#5046e5]"
              >
                <option value="">Select SLA Policy</option>
                {formData.slaTier &&
                  !slaPolicies.some((p) => p.Policy_Name === formData.slaTier) && (
                    <option value={formData.slaTier}>{formData.slaTier}</option>
                  )}
                {slaPolicies.map((policy) => (
                  <option key={policy.id} value={policy.Policy_Name}>
                    {policy.Policy_Name} ({policy.Priority} · {policy.Response_Time} {policy.Response_Unit} / {policy.Resolution_Time} {policy.Resolution_Unit})
                  </option>
                ))}
              </CustomerSelect>
            </div>
          </div>
        </div>

        {/* CARD 4: COMMERCIAL & PAYMENT TERMS */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 font-bold text-slate-900 text-sm border-b border-slate-100 pb-3">
            <span className="p-1.5 rounded-lg bg-indigo-50 text-[#5046e5]">
              <DollarSign className="h-4 w-4" />
            </span>
            <span>4. Commercial &amp; Payment Terms</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">Billing Currency</label>
              <CustomerSelect
                value={formData.currency}
                onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#5046e5]"
              >
                <option value="">Select Currency</option>
                {(lookups?.currencies ?? []).map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </CustomerSelect>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">Payment Terms</label>
              <CustomerSelect
                value={formData.paymentTerms}
                onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#5046e5]"
              >
                <option value="">Select Payment Terms</option>
                {(lookups?.payment_terms ?? []).map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))}
              </CustomerSelect>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">Approved Credit Limit</label>
              <Input
                value={formData.creditLimit}
                onChange={(e) => setFormData({ ...formData, creditLimit: e.target.value })}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">Tax ID / GST Number</label>
              <Input
                placeholder="e.g. 24AAACE1234F1Z5"
                value={formData.taxId}
                onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                className="h-9 text-xs font-mono uppercase"
              />
            </div>
          </div>
        </div>

        {/* CARD 5: CUSTOMER COLOR & TAG */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 font-bold text-slate-900 text-sm border-b border-slate-100 pb-3">
            <span className="p-1.5 rounded-lg bg-indigo-50 text-[#5046e5]">
              <Palette className="h-4 w-4" />
            </span>
            <span>5. Customer Color &amp; Tag</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs items-center">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 block">Account Badge Color</label>
              <div className="flex items-center gap-2">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setFormData({ ...formData, customerColor: c })}
                    style={{ backgroundColor: c }}
                    className={cn(
                      'h-7 w-7 rounded-full border-2 transition-all cursor-pointer flex items-center justify-center',
                      formData.customerColor === c
                        ? 'border-slate-900 scale-110 shadow-xs'
                        : 'border-white hover:scale-105'
                    )}
                  >
                    {formData.customerColor === c && <Check className="h-3 w-3 text-white" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">Account Classification Tag</label>
              <Input
                placeholder="e.g. Tier 1 Strategic"
                value={formData.customerTag}
                onChange={(e) => setFormData({ ...formData, customerTag: e.target.value })}
                className="h-9 text-xs"
              />
            </div>

            {mode === 'edit' && (
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 block">Account Relationship Status</label>
                <CustomerSelect
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#5046e5]"
                >
                  {(lookups?.statuses ?? []).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </CustomerSelect>
              </div>
            )}
          </div>
        </div>

        {/* CARD 6: CONTRACTS & GOVERNANCE */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 font-bold text-slate-900 text-sm border-b border-slate-100 pb-3">
            <span className="p-1.5 rounded-lg bg-indigo-50 text-[#5046e5]">
              <Sliders className="h-4 w-4" />
            </span>
            <span>6. Contracts &amp; Governance Agreements</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">Master Service Agreement Ref</label>
              <Input
                placeholder="e.g. MSA-2025-ET-09"
                value={formData.msaRef}
                onChange={(e) => setFormData({ ...formData, msaRef: e.target.value })}
                className="h-9 text-xs font-mono"
              />
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-between">
              <div>
                <span className="font-semibold text-slate-800 block">Mutual NDA Signed</span>
                <span className="text-[11px] text-slate-400">Legal confidentiality</span>
              </div>
              <input
                type="checkbox"
                checked={formData.ndaSigned}
                onChange={(e) => setFormData({ ...formData, ndaSigned: e.target.checked })}
                className="rounded border-slate-300 text-[#5046e5] focus:ring-[#5046e5] h-4 w-4"
              />
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-between">
              <div>
                <span className="font-semibold text-slate-800 block">Automated Monthly Invoicing</span>
                <span className="text-[11px] text-slate-400">PDF sent to billing contact</span>
              </div>
              <input
                type="checkbox"
                checked={formData.autoInvoice}
                onChange={(e) => setFormData({ ...formData, autoInvoice: e.target.checked })}
                className="rounded border-slate-300 text-[#5046e5] focus:ring-[#5046e5] h-4 w-4"
              />
            </div>

            <div className="sm:col-span-3 space-y-1.5">
              <label className="font-semibold text-slate-700">Account Internal Notes</label>
              <Textarea
                placeholder="Enter client history, special SLA carve-outs, or commercial commitments..."
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="text-xs"
              />
            </div>
          </div>
        </div>

        {/* FOOTER ACTIONS */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push('/customer/master')}
            className="h-9 px-4 text-xs font-semibold"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="h-9 px-5 bg-[#5046e5] hover:bg-[#4338ca] text-white text-xs font-semibold shadow-xs flex items-center gap-1.5"
          >
            <Save className="h-4 w-4" />
            {mode === 'create' ? 'Save Customer' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  );
}
