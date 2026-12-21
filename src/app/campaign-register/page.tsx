'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Building2, Calendar, CheckCircle2, Globe, Loader2, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { getTenantName, normalizeApiUrl } from '@/service/tenant';

interface PublicCampaignInfo {
  Campaign_ID: string;
  Campaign_Name: string;
  Product: string;
  Objective: string;
  Start_Date: string | null;
  End_Date: string | null;
  Status: string;
  is_open: boolean;
}

function CampaignRegisterForm() {
  const params = useSearchParams();
  const recruitment = params.get('recruitment');
  const campaignId = recruitment || params.get('campaign') || '';
  const tenant = params.get('tenant') || getTenantName() || 'pegatto_superadmin';
  const apiBase = `${normalizeApiUrl()}/${tenant}/superadmin`;

  const infoEndpoint = recruitment ? 'PartnerRecruitmentRegister' : 'CampaignPublicInfo';
  const [campaign, setCampaign] = useState<PublicCampaignInfo | null>(null);
  const [loadingCampaign, setLoadingCampaign] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [notes, setNotes] = useState('');
  const [website, setWebsite] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let active = true;
    if (!campaignId) {
      setLoadError('Missing campaign code in registration link.');
      setLoadingCampaign(false);
      return;
    }
    fetch(`${apiBase}/${infoEndpoint}/?Campaign_ID=${encodeURIComponent(campaignId)}`)
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body?.Error || 'Campaign not found.');
        if (active) setCampaign(body);
      })
      .catch((err) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Unable to load campaign.');
      })
      .finally(() => {
        if (active) setLoadingCampaign(false);
      });
    return () => { active = false; };
  }, [apiBase, campaignId, infoEndpoint]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await fetch(`${apiBase}/${recruitment ? 'PartnerRecruitmentRegister' : 'CampaignRegister'}/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          Campaign_ID: campaignId,
          LeadFirstName: name.trim(),
          CompanyName: company.trim(),
          EmailId: email.trim(),
          Mobile_No: phone.trim(),
          City: city.trim(),
          ...(!recruitment && { Notes: notes.trim() }),
          website,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.Error || 'Registration failed.');
      setSuccessMsg(body?.message || 'Registration submitted successfully.');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc] flex flex-col justify-between">
      {/* Corporate Top Bar */}
      <header className="w-full bg-white border-b border-slate-200/90">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#5046e5] to-[#6222cc] text-white flex items-center justify-center font-bold text-sm shadow-xs">
              P
            </div>
            <div>
              <span className="text-sm font-bold text-slate-900">Pegatto</span>
              <span className="text-xs text-slate-300 mx-2">|</span>
              <span className="text-xs font-medium text-slate-600">
                {recruitment ? 'Partner Onboarding Portal' : 'Campaign Registration'}
              </span>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-100 px-3 py-1 text-[11px] font-semibold text-[#5046e5]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Official Registration
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl bg-white border border-indigo-100 shadow-[0_14px_40px_-14px_rgba(80,70,229,0.14)] overflow-hidden">
          {/* Left Tinted Corporate Summary Panel */}
          <div className="lg:col-span-5 bg-gradient-to-br from-[#f5f3ff] via-[#eef2ff]/70 to-white border-b lg:border-b-0 lg:border-r border-indigo-100 p-7 sm:p-8 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-indigo-200/80 px-3 py-1 text-[11px] font-semibold text-[#5046e5] shadow-2xs">
                <Sparkles className="h-3 w-3" />
                {recruitment ? 'Partner Program' : 'Campaign Registration'}
              </div>

              {loadingCampaign ? (
                <p className="text-sm text-slate-500">Loading campaign details...</p>
              ) : campaign ? (
                <div className="space-y-2.5">
                  <h1 className="text-xl sm:text-2xl font-bold leading-snug tracking-tight text-slate-900">
                    {campaign.Campaign_Name}
                  </h1>
                  {(campaign.Product || campaign.Objective) && (
                    <p className="text-xs leading-relaxed text-slate-600">
                      {campaign.Product ? `${campaign.Product} • ` : ''}{campaign.Objective}
                    </p>
                  )}
                  {(campaign.Start_Date || campaign.End_Date) && (
                    <div className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-indigo-100 px-2.5 py-1.5 text-[11px] text-slate-700 mt-1 shadow-2xs">
                      <Calendar className="h-3.5 w-3.5 text-[#5046e5] shrink-0" />
                      <span>{[campaign.Start_Date, campaign.End_Date].filter(Boolean).join(' – ')}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                    {recruitment ? 'Partner Registration' : 'Campaign Registration'}
                  </h1>
                  <p className="text-xs text-slate-600">
                    Complete the form to register your organization with Pegatto.
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-3 border-t border-indigo-100 pt-5 text-xs text-slate-700">
              <div className="flex items-center gap-2.5">
                <span className="h-7 w-7 rounded-lg bg-indigo-100 text-[#5046e5] flex items-center justify-center shrink-0">
                  <Users className="h-3.5 w-3.5" />
                </span>
                <span>Direct review by the Pegatto Partner &amp; Growth team</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="h-7 w-7 rounded-lg bg-purple-100 text-[#6222cc] flex items-center justify-center shrink-0">
                  <Globe className="h-3.5 w-3.5" />
                </span>
                <span>Access to Pegatto product ecosystem &amp; regional support</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="h-7 w-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-3.5 w-3.5" />
                </span>
                <span>Verified onboarding &amp; confidential data handling</span>
              </div>
            </div>
          </div>

          {/* Right Clean White Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center bg-white">
            {loadingCampaign ? (
              <div className="flex items-center justify-center py-12 text-slate-500 gap-2 text-sm">
                <Loader2 className="h-4 w-4 animate-spin text-[#5046e5]" /> Loading registration form...
              </div>
            ) : loadError ? (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
                {loadError}
              </div>
            ) : campaign && !campaign.is_open ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
                Registration for this campaign is currently closed.
              </div>
            ) : successMsg ? (
              <div className="text-center py-10 space-y-3">
                <div className="h-12 w-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-7 w-7 text-emerald-600" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">Registration Submitted</h2>
                <p className="text-sm text-slate-600 max-w-sm mx-auto">{successMsg}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-[#5046e5]" />
                    <span>Organization &amp; Contact Details</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">Fields marked with * are required.</p>
                </div>
                <input
                  type="text"
                  name="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  className="hidden"
                  aria-hidden="true"
                />
                {submitError && (
                  <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
                    {submitError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-semibold text-slate-700 block">Full Name *</label>
                    <Input required maxLength={50} value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your full name" className="h-10 text-sm border-slate-200 focus-visible:ring-[#5046e5]" />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-semibold text-slate-700 block">Company / Organization *</label>
                    <Input required maxLength={100} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Enter company name" className="h-10 text-sm border-slate-200 focus-visible:ring-[#5046e5]" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 block">Work Email *</label>
                    <Input required type="email" maxLength={100} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" className="h-10 text-sm border-slate-200 focus-visible:ring-[#5046e5]" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 block">Phone Number *</label>
                    <Input required maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" className="h-10 text-sm border-slate-200 focus-visible:ring-[#5046e5]" />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-semibold text-slate-700 block">City / Location</label>
                    <Input maxLength={50} value={city} onChange={(e) => setCity(e.target.value)} placeholder="City (optional)" className="h-10 text-sm border-slate-200 focus-visible:ring-[#5046e5]" />
                  </div>
                </div>
                {!recruitment && (<div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">Notes / Requirements</label>
                  <Textarea rows={3} maxLength={250} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Tell us what you are looking for..." className="text-sm border-slate-200 focus-visible:ring-[#5046e5]" />
                </div>)}
                <Button type="submit" disabled={submitting} className="w-full h-10 bg-gradient-to-r from-[#5046e5] to-[#6222cc] hover:from-[#4338ca] hover:to-[#521cb0] text-white font-semibold rounded-lg shadow-xs">
                  {submitting ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Submitting...</> : 'Complete Registration'}
                </Button>
                <p className="text-[11px] text-center text-slate-400 pt-1">
                  Submitted information is confidential and processed securely by Pegatto.
                </p>
              </form>
            )}
          </div>
        </div>
      </main>

      <footer className="w-full py-3.5 text-center text-[11px] text-slate-500 border-t border-slate-200/90 bg-white">
        Pegatto Enterprise Platform • Official Registration Portal
      </footer>
    </div>
  );
}

export default function CampaignRegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading...</div>}>
      <CampaignRegisterForm />
    </Suspense>
  );
}
