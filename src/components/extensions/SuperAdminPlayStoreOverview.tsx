'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Info,
  Puzzle,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  ExtensionReviewListResponse,
  ExtensionScreenshotItem,
  listExtensionReviews,
} from '@/service/api/extensionService';
import { Badge } from '@/components/ui/badge';

export interface PlayStoreOverviewData {
  Extension_Id?: string;
  Project_Code: string;
  Component_Key: string;
  Component_Name: string;
  Category?: string | null;
  Route_Path?: string | null;
  Description?: string | null;
  Publisher_Name?: string | null;
  Icon_Url?: string | null;
  Hero_Banner_Url?: string | null;
  Tagline?: string | null;
  Overview_Content?: string | null;
  Feature_Tags?: string[] | null;
  Whats_New?: string[] | null;
  Screenshots?: ExtensionScreenshotItem[] | null;
  Version?: string | null;
  Verified_Badge_Text?: string | null;
  Support_Email?: string | null;
  Support_Url?: string | null;
  Module_Requirements?: string[] | null;
  Data_Safety_Items?: string[] | null;
  Monthly_Price: number;
  Annual_Price: number;
  Annual_Free_Months?: number;
  Currency_Code?: string;
  Tax_Percentage?: number;
  Has_Offer?: boolean;
  Offer_Title?: string | null;
}

function isVideoMediaUrl(url?: string | null) {
  return Boolean(url && /\.(mp4|webm|mov|m4v|ogg)(\?|$)/i.test(url));
}

function symFor(code?: string) {
  if (code === 'USD') return '$';
  if (code === 'EUR') return '€';
  return '₹';
}

export function SuperAdminPlayStoreOverview({ data }: { data: PlayStoreOverviewData }) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [reviewData, setReviewData] = useState<ExtensionReviewListResponse | null>(null);

  useEffect(() => {
    if (!data.Component_Key) return;
    listExtensionReviews({
      Project_Code: data.Project_Code,
      Component_Key: data.Component_Key,
    })
      .then((res) => setReviewData(res))
      .catch(() => setReviewData(null));
  }, [data.Project_Code, data.Component_Key]);

  const sym = symFor(data.Currency_Code);
  const publisher = data.Publisher_Name || 'Foyer CRM Core';
  const tagline =
    data.Tagline || data.Description || `${data.Component_Name || 'Extension'} module for ${data.Project_Code}.`;
  const about =
    data.Overview_Content ||
    data.Description ||
    `${data.Component_Name || 'Extension'} enterprise workspace powered by Foyer CRM Core.`;
  const featureTags =
    data.Feature_Tags && data.Feature_Tags.length > 0
      ? data.Feature_Tags
      : [data.Category || 'Enterprise CRM', 'Multi-Tenant', 'RBAC'];
  const whatsNew =
    data.Whats_New && data.Whats_New.length > 0
      ? data.Whats_New
      : [
        'Synced with SuperAdmin catalog & billing',
        'Instant tenant activation upon payment confirmation',
      ];
  const requirements =
    data.Module_Requirements && data.Module_Requirements.length > 0
      ? data.Module_Requirements
      : [
        `Project Code: ${data.Project_Code}`,
        `Component Key: ${data.Component_Key}`,
        `Tax (GST): ${data.Tax_Percentage ?? 18}%`,
        `Free Months: ${data.Annual_Free_Months ?? 0}`,
      ];
  const dataSafety =
    data.Data_Safety_Items && data.Data_Safety_Items.length > 0
      ? data.Data_Safety_Items
      : [
        'No cross-tenant data sharing',
        'Encrypted in transit via HTTPS/Bearer token',
        'SuperAdmin billing & audit trail enabled',
      ];
  const screenshots = (data.Screenshots || []).filter((s) => Boolean(s?.image_url?.trim()));

  const avgRating = reviewData?.Rating_Summary?.average_rating ?? 0;
  const totalReviews = reviewData?.Rating_Summary?.total_reviews ?? 0;
  const breakdown = reviewData?.Rating_Summary?.breakdown ?? { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
      {/* Play Store Dark Hero */}
      <div className="relative bg-[#202124] text-white overflow-hidden">
        {data.Hero_Banner_Url && (
          <div className="hidden md:block absolute right-0 top-0 bottom-0 w-[52%] pointer-events-none opacity-55">
            {isVideoMediaUrl(data.Hero_Banner_Url) ? (
              <video
                src={data.Hero_Banner_Url}
                autoPlay
                muted
                loop
                playsInline
                className="h-full w-full object-cover"
              />
            ) : (
              <img
                src={data.Hero_Banner_Url}
                alt={data.Component_Name}
                className="h-full w-full object-cover"
              />
            )}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, #202124 0%, rgba(32,33,36,0.85) 35%, rgba(32,33,36,0.25) 100%)',
              }}
            />
          </div>
        )}

        <div className="relative p-6 sm:p-8 space-y-5">
          <div className="space-y-1 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              {data.Component_Name || 'Untitled Extension'}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#5bb974]">{publisher}</span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-400">
                {data.Project_Code} • {data.Extension_Id || data.Component_Key}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <div className="h-14 w-14 rounded-xl bg-[#6222cc] flex items-center justify-center shrink-0 overflow-hidden border border-white/15">
              {data.Icon_Url ? (
                isVideoMediaUrl(data.Icon_Url) ? (
                  <video
                    src={data.Icon_Url}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img src={data.Icon_Url} alt={data.Component_Name} className="h-full w-full object-cover" />
                )
              ) : (
                <Puzzle className="h-7 w-7 text-white" />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs">
              <div>
                <div className="flex items-center gap-1 font-semibold text-sm">
                  <span>{avgRating > 0 ? avgRating.toFixed(1) : 'New'}</span>
                  <Star className="h-3.5 w-3.5 fill-white text-white" />
                </div>
                <div className="text-slate-400">{totalReviews} reviews</div>
              </div>
              <div className="h-6 w-px bg-white/20" />
              <div>
                <div className="font-semibold text-sm">
                  {sym}{Number(data.Monthly_Price || 0).toLocaleString('en-IN')}/mo
                </div>
                <div className="text-slate-400">Monthly</div>
              </div>
              <div className="h-6 w-px bg-white/20" />
              <div>
                <div className="font-semibold text-sm">
                  {sym}{Number(data.Annual_Price || 0).toLocaleString('en-IN')}/yr
                </div>
                <div className="text-slate-400">Annual</div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center h-9 px-6 rounded-lg text-xs font-semibold bg-[#01875f] text-white">
              Buy Annual ({sym}{Number(data.Annual_Price || 0).toLocaleString('en-IN')})
            </span>
            <span className="inline-flex items-center h-9 px-4 rounded-lg text-xs font-semibold text-[#5bb974] border border-white/15">
              Buy Monthly ({sym}{Number(data.Monthly_Price || 0).toLocaleString('en-IN')})
            </span>
          </div>

          <p className="text-xs text-slate-300 max-w-2xl">{tagline}</p>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Info className="h-3.5 w-3.5" />
            <span>Preview of how this extension appears to tenants in the Play Store Overview.</span>
          </div>
        </div>
      </div>

      {/* Play Store Body */}
      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-50/40">
        <div className="lg:col-span-8 space-y-5">
          {/* Screenshots */}
          <div className="rounded-xl border border-sky-200/80 bg-gradient-to-br from-sky-50/50 via-white to-indigo-50/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Screenshots ({screenshots.length})
              </h3>
              {screenshots.length > 0 && (
                <div className="flex gap-1.5">
                  <button aria-label="Previous page"
                    type="button"
                    onClick={() => scrollRef.current?.scrollBy({ left: -320, behavior: 'smooth' })}
                    className="h-7 w-7 rounded-full border flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button aria-label="Next page"
                    type="button"
                    onClick={() => scrollRef.current?.scrollBy({ left: 320, behavior: 'smooth' })}
                    className="h-7 w-7 rounded-full border flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            {screenshots.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                No custom screenshots uploaded yet. Upload screenshots in &ldquo;Play Store Overview Content &amp; Media&rdquo; to preview them here.
              </div>
            ) : (
              <div ref={scrollRef} className="flex gap-3 overflow-x-auto pb-2">
                {screenshots.map((sc, idx) => (
                  <div
                    key={idx}
                    className="relative shrink-0 w-72 h-44 rounded-xl border border-slate-200 overflow-hidden bg-slate-900"
                  >
                    {isVideoMediaUrl(sc.image_url) ? (
                      <video
                        src={sc.image_url}
                        controls
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <img
                        src={sc.image_url}
                        alt={sc.title || `Screenshot ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 py-2 text-white">
                      <div className="text-xs font-semibold truncate">{sc.title || `Preview ${idx + 1}`}</div>
                      {sc.caption && <div className="text-[10px] text-slate-300 truncate">{sc.caption}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* About */}
          <div className="rounded-xl border border-purple-200/80 bg-gradient-to-br from-purple-50/50 via-white to-indigo-50/40 p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900">About this extension</h3>
            <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{about}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {featureTags.map((tag, i) => (
                <Badge
                  key={i}
                  className="rounded-full text-[11px] bg-[#e9dfff] text-[#34205e] border-purple-200 hover:bg-[#e9dfff]"
                >
                  {tag}
                </Badge>
              ))}
            </div>
          </div>

          {/* Plans */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <FileText className="h-3.5 w-3.5 text-blue-600" />
                <span>Monthly Plan</span>
              </div>
              <div className="text-sm font-extrabold">
                {sym}{Number(data.Monthly_Price || 0).toLocaleString('en-IN')}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <Sparkles className="h-3.5 w-3.5 text-[#01875f]" />
                <span>Annual Plan</span>
              </div>
              <div className="text-sm font-extrabold text-[#01875f]">
                {sym}{Number(data.Annual_Price || 0).toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {/* Ratings Summary */}
          <div className="rounded-xl border border-amber-200/80 bg-gradient-to-br from-amber-50/50 via-white to-orange-50/40 p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Ratings &amp; Reviews ({totalReviews})</h3>
            <div className="flex items-center gap-6">
              <div>
                <div className="text-3xl font-semibold">{avgRating.toFixed(1)}</div>
                <div className="flex gap-0.5 mt-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`h-3 w-3 ${s <= Math.round(avgRating) ? 'fill-[#01875f] text-[#01875f]' : 'text-slate-300'
                        }`}
                    />
                  ))}
                </div>
              </div>
              <div className="flex-1 space-y-1 max-w-xs">
                {(['5', '4', '3', '2', '1'] as const).map((k) => {
                  const cnt = breakdown[k] || 0;
                  const pct = totalReviews > 0 ? Math.round((cnt / totalReviews) * 100) : 0;
                  return (
                    <div key={k} className="flex items-center gap-2 text-[11px]">
                      <span className="w-3">{k}</span>
                      <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div className="h-full bg-[#01875f]" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-5 text-right text-slate-400">{cnt}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Data safety */}
          <div className="rounded-xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/50 via-white to-teal-50/40 p-4 space-y-2">
            <h3 className="text-sm font-bold text-slate-900">Data safety</h3>
            <div className="space-y-2 text-xs text-slate-600">
              {dataSafety.map((item, i) => (
                <div key={i} className="flex items-start gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#01875f] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* What's new */}
          <div className="rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/50 via-white to-purple-50/40 p-4 space-y-2">
            <h3 className="text-sm font-bold text-slate-900">What&apos;s new</h3>
            <ul className="space-y-1 text-xs text-slate-600">
              {whatsNew.map((w, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#6222cc] shrink-0 mt-0.5" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border p-4 flex items-start gap-2.5 text-xs">
            <ShieldCheck className="h-4 w-4 text-[#01875f] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-900">
                {data.Verified_Badge_Text || `Verified for ${data.Project_Code}`}
              </div>
              <div className="text-slate-500 mt-0.5">
                Version {data.Version || 'v1.0.0'} • {data.Route_Path || `/${data.Component_Key}`}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#202124] text-white p-4 space-y-2.5 text-xs">
            <div className="font-bold text-[#5bb974]">Module Specifications</div>
            <div className="flex justify-between text-slate-300">
              <span>Key:</span>
              <span className="font-mono text-white">{data.Component_Key}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Version:</span>
              <span className="font-mono text-white">{data.Version || 'v1.0.0'}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Tax (GST):</span>
              <span>{data.Tax_Percentage ?? 18}%</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Free Months:</span>
              <span>{data.Annual_Free_Months ?? 0}</span>
            </div>
            <div className="border-t border-white/10 pt-2.5 space-y-1">
              <div className="font-semibold text-slate-200 text-[11px]">Requirements</div>
              <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-400">
                {requirements.map((req, idx) => (
                  <li key={idx}>{req}</li>
                ))}
              </ul>
            </div>
            {(data.Support_Email || data.Support_Url) && (
              <div className="border-t border-white/10 pt-2.5 space-y-1 text-[11px] text-slate-400">
                <div className="font-semibold text-slate-200">Extension Support</div>
                {data.Support_Email && <div>Email: {data.Support_Email}</div>}
                {data.Support_Url && <div className="truncate">Docs: {data.Support_Url}</div>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
