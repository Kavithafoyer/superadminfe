'use client';

import React, { useState } from 'react';
import { Eye, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  type CampaignTemplate,
  type TemplateChannel,
  type TemplateModule,
  useCampaignTemplatesAllQuery,
} from '@/service/api/campaignApi';
import { TemplateSidePanel } from './CampaignTemplatesPanel';

export function normalizeTemplateChannel(channel: string): TemplateChannel | null {
  const key = channel.trim().toLowerCase();
  const map: Record<string, TemplateChannel> = {
    email: 'Email',
    mail: 'Email',
    whatsapp: 'WhatsApp',
    instagram: 'Instagram',
    facebook: 'Facebook',
    linkedin: 'LinkedIn',
    youtube: 'YouTube',
  };
  return map[key] ?? null;
}

export function ChannelTemplateSelectors({
  module,
  channels,
  mappings,
  disabled,
  onChange,
  onOverlayChange,
}: {
  module: TemplateModule;
  channels: string[];
  mappings: Record<string, number>;
  disabled?: boolean;
  onChange: (next: Record<string, number>) => void;
  onOverlayChange?: (overlay: React.ReactNode | null) => void;
}) {
  const [inlineOverlay, setInlineOverlay] = useState<{
    mode: 'create' | 'preview';
    channel: TemplateChannel;
    template?: CampaignTemplate | null;
  } | null>(null);

  const templatesQuery = useCampaignTemplatesAllQuery(
    { module, status: 'Active' },
    { refetchOnMountOrArgChange: true }
  );
  const allTemplates = templatesQuery.currentData ?? [];

  const activeChannels = Array.from(
    new Set(channels.map(normalizeTemplateChannel).filter((c): c is TemplateChannel => c !== null && c !== 'WhatsApp'))
  );

  if (!activeChannels.length) return null;

  function openOverlay(next: typeof inlineOverlay) {
    setInlineOverlay(next);
    if (onOverlayChange) {
      onOverlayChange(
        next ? (
          <TemplateSidePanel
            key={`${next.mode}-${next.channel}-${next.template?.id ?? 'new'}`}
            module={module}
            mode={next.mode}
            template={next.template}
            defaultChannel={next.channel}
            lockChannel
            onClose={() => {
              setInlineOverlay(null);
              onOverlayChange(null);
            }}
            onSaved={(saved) => {
              if (saved.Status === 'Active') onChange({ ...mappings, [next.channel]: saved.id });
            }}
          />
        ) : null
      );
    }
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-purple-100 bg-purple-50/30 p-3">
      <div className="text-[11px] font-bold text-slate-700">Channel Templates (Active)</div>
      {activeChannels.map((ch) => {
        const options = allTemplates.filter((t) => t.Channel === ch && t.Status === 'Active');
        const selectedId = mappings[ch] ?? '';
        const selectedTpl = options.find((t) => t.id === Number(selectedId)) ?? null;
        return (
          <div key={ch} className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-700">{ch} Template</label>
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                disabled={disabled}
                value={selectedId}
                onChange={(e) => {
                  const val = e.target.value ? Number(e.target.value) : 0;
                  const next = { ...mappings };
                  if (val) next[ch] = val;
                  else delete next[ch];
                  onChange(next);
                }}
                className="h-8 flex-1 min-w-[160px] rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:ring-1 focus:ring-[#6222cc]"
              >
                <option value="">Select {ch} Template</option>
                {options.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.Template_Name} ({t.Template_Id})
                  </option>
                ))}
              </select>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!selectedTpl}
                onClick={() => selectedTpl && openOverlay({ mode: 'preview', channel: ch, template: selectedTpl })}
                className="h-8 text-[11px] border-purple-200 text-[#6222cc] gap-1"
              >
                <Eye className="h-3 w-3" /> Preview
              </Button>
              {!disabled && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => openOverlay({ mode: 'create', channel: ch, template: null })}
                  className="h-8 text-[11px] border-purple-200 text-[#6222cc] gap-1"
                >
                  <Plus className="h-3 w-3" /> Create
                </Button>
              )}
            </div>
          </div>
        );
      })}
      {!onOverlayChange && inlineOverlay && (
        <div className="pt-2">
          <TemplateSidePanel
            key={`${inlineOverlay.mode}-${inlineOverlay.channel}-${inlineOverlay.template?.id ?? 'new'}`}
            module={module}
            mode={inlineOverlay.mode}
            template={inlineOverlay.template}
            defaultChannel={inlineOverlay.channel}
            lockChannel
            onClose={() => setInlineOverlay(null)}
            onSaved={(saved) => {
              if (saved.Status === 'Active') onChange({ ...mappings, [inlineOverlay.channel]: saved.id });
            }}
          />
        </div>
      )}
    </div>
  );
}
