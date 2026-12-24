'use client';

import { TemplateRequiredMark } from './TemplateRequiredMark';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, Bold, Columns2, Copy,
  GripVertical, Heading, Image as ImageIcon, Minus, MousePointerClick, PanelBottom, PanelTop,
  Plus, Share2, Space, Text, Trash2, Upload, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { displayFields, storeFields, fieldNames } from './templateFields';
import { type Block, type Design, type Kind, kinds, block, id, fonts, imageSource, label } from './partnerEmailDesign';

const icons: Record<Kind, LucideIcon> = {
  header: PanelTop, logo: ImageIcon, heading: Heading, text: Text, image: ImageIcon, columns: Columns2,
  divider: Minus, spacer: Space, social: Share2, footer: PanelBottom, button: MousePointerClick,
};
const input = 'block w-full min-w-0 rounded-lg border border-slate-200 bg-white p-2 text-sm focus:outline-[#6222cc]';
const tool = 'inline-flex items-center justify-center rounded-md p-1.5 text-slate-600 hover:bg-purple-50 hover:text-[#6222cc] focus-visible:outline-[#6222cc] disabled:opacity-30 aria-pressed:bg-purple-100 aria-pressed:text-[#6222cc]';
const imageKind = (b: Block) => b.kind === 'image' || b.kind === 'logo';
const hasText = (b: Block) => !imageKind(b) && !['divider','spacer','social'].includes(b.kind);

export function Personalize({ insert }: { insert: (token: string) => void }) {
  return <select aria-label="Personalize" value="" onChange={e => insert(e.target.value)}
    className="max-w-full cursor-pointer rounded-md bg-purple-50 px-2 py-1.5 text-xs font-medium text-[#6222cc]">
    <option value="" disabled>Personalize</option>
    {Object.entries(fieldNames)
      .map(([key, name]) => <option key={key} value={key}>{name}</option>)}
  </select>;
}

export function insertField(target: HTMLTextAreaElement | HTMLInputElement | null, value: string, token: string) {
  const displayed = displayFields(value);
  const start = target?.selectionStart ?? displayed.length;
  const end = target?.selectionEnd ?? start;
  const text = displayFields(token);
  if (target) requestAnimationFrame(() => {
    target.focus();
    target.setSelectionRange(start + text.length, start + text.length);
  });
  return storeFields(displayed.slice(0, start) + text + displayed.slice(end));
}

function inlinePlaceholder(kind: Kind, isRight = false): string {
  if (kind === 'columns') return isRight ? 'Right column' : 'Left column';
  const map: Partial<Record<Kind, string>> = {
    header: 'Header banner (e.g. COMPANY NAME)',
    heading: 'Enter heading...',
    text: 'Write your email message...',
    button: 'Button label',
    footer: 'Footer / signature',
  };
  return map[kind] ?? 'Type here';
}

function Inline({ name, value, change, typography, placeholder = 'Type here' }: { typography: string; name: string; value: string; placeholder?: string; change: (value: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    function resize() {
      el.style.height = 'auto';
      el.style.height = el.scrollHeight + 'px';
    }
    resize();
    if (typeof ResizeObserver === 'undefined') return;
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width !== el.clientWidth) { width = el.clientWidth; resize(); }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [value, typography]);
  return <textarea rows={1} ref={ref} aria-label={name} value={displayFields(value)} placeholder={placeholder}
    onChange={e => change(storeFields(e.target.value))}
    className="block w-full resize-none overflow-hidden border-0 bg-transparent p-0 outline-none focus-visible:ring-1 focus-visible:ring-purple-300"
    style={{ font: 'inherit', color: 'inherit', textAlign: 'inherit' }} />;
}

type Patch = (changes: Partial<Block>) => void;

function Surface({ item: b, patch, mobile, replace }: { item: Block; patch: Patch; mobile: boolean; replace: () => void }) {
  const inline = (key: 'text' | 'right') => <Inline typography={[b.font,b.size,b.bold].join('-')} name={key === 'right' ? 'Right column' : label(b.kind) + ' inline text'}
    placeholder={inlinePlaceholder(b.kind, key === 'right')} value={b[key]} change={value => patch({ [key]: value })} />;
  const style: React.CSSProperties = {
    fontFamily: b.font, fontSize: b.size, fontWeight: b.bold ? 700 : 400, textAlign: b.align,
    lineHeight: 1.5, color: b.color, backgroundColor: b.background, padding: b.padding,
  };
  return <div style={style}>
    {imageKind(b) ? <button type="button" onClick={replace} aria-label={'Replace ' + b.kind}
      className="inline-block max-w-full cursor-pointer align-middle focus-visible:outline-[#6222cc]">
      {imageSource(b.src) ? <img src={b.src} alt={b.alt} style={{ width: b.width, maxWidth: '100%', borderRadius: b.radius }} />
        : <span className="inline-flex items-center gap-2 rounded-lg border border-dashed border-purple-300 bg-purple-50 px-4 py-3 text-sm text-[#6222cc]"><Upload size={16} />Choose {b.kind}</span>}
    </button> : b.kind === 'spacer' ? <div style={{ height: b.height }} />
      : b.kind === 'divider' ? <div style={{ height: b.height, background: b.accent }} />
      : b.kind === 'button' ? <div className="inline-block max-w-full px-6 py-3 align-middle"
          style={{ background: b.accent, borderRadius: b.radius, width: Math.max(110, displayFields(b.text).length * b.size * 0.6 + 55) }}>
          {inline('text')}
        </div>
      : b.kind === 'columns' ? <div className="grid min-w-0 grid-cols-2 gap-3">
          <div className="min-w-0 rounded-md border border-dashed border-purple-200/90 bg-white/50 p-2">{inline('text')}</div>
          <div className="min-w-0 rounded-md border border-dashed border-purple-200/90 bg-white/50 p-2">{inline('right')}</div>
        </div>
      : b.kind === 'social' ? b.links.map((l, index) => <span key={index} className="inline-block break-all px-2 py-1 underline">{l.label || 'Social link'}</span>)
      : inline('text')}
  </div>;
}

function Range({ title, value, max, min = 0, change }: {
  title: string; value: number; max: number; min?: number; change: (n: number) => void;
}) {
  return <label className="block">
    <span className="flex justify-between">{title}<span className="tabular-nums text-slate-500">{value} px</span></span>
    <input aria-label={title} className="mt-1 w-full accent-[#6222cc]" type="range" min={min} max={max} value={value}
      onChange={e => change(Number(e.target.value))} />
  </label>;
}

function Properties({ item: b, patch, replace, showBlocks }: { item: Block; patch: Patch; replace: () => void; showBlocks: () => void }) {
  const active = useRef<HTMLTextAreaElement | null>(null);
  const content = (key: 'text' | 'right', title: string) => <label className="block space-y-1">{title}<TemplateRequiredMark />
    <textarea aria-required="true" className={input} rows={b.kind === 'text' ? 4 : 2} value={displayFields(b[key])} name={key}
      onFocus={e => { active.current = e.currentTarget; }} onChange={e => patch({ [key]: storeFields(e.target.value) })} />
  </label>;
  const color = (key: 'color' | 'background' | 'accent', title: string) => <label className="flex items-center justify-between gap-2">
    {title}<span className="flex items-center gap-1 font-mono text-[11px] text-slate-500">{b[key]}
      <input aria-label={title} className="h-7 w-8 cursor-pointer" type="color" value={b[key]} onChange={e => patch({ [key]: e.target.value })} />
    </span>
  </label>;
  const range = (key: 'height' | 'width' | 'padding' | 'spacing' | 'radius' | 'size', title: string, max: number, min = 0) =>
    <Range title={title} value={b[key]} min={min} max={max} change={n => patch({ [key]: n })} />;
  return <div className="space-y-3 text-xs font-medium text-slate-700">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
      <div className="flex items-center gap-2">
        <button type="button" onClick={showBlocks} className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-purple-200 hover:bg-purple-50 hover:text-[#6222cc]">All blocks</button>
        <h3 className="text-sm font-semibold text-slate-900">{label(b.kind)} settings</h3>
      </div>
      {hasText(b) && <Personalize insert={token => {
        const key = active.current?.name === 'right' ? 'right' : 'text';
        patch({ [key]: insertField(active.current, b[key], token) });
      }} />}
    </div>
    {hasText(b) && content('text', b.kind === 'columns' ? 'Left column' : b.kind === 'button' ? 'Button text' : 'Content')}
    {b.kind === 'columns' && content('right','Right column')}
    {imageKind(b) && <>
      <button type="button" className="flex items-center gap-2 text-[#6222cc]" onClick={replace}><Upload size={15} />{b.src ? 'Replace image' : 'Upload image'}</button>
      <label className="block space-y-1">Image URL or upload<TemplateRequiredMark />
        <Input aria-required={!b.src} value={b.src.startsWith('data:') ? '' : b.src} placeholder={b.src.startsWith('data:') ? 'Uploaded image' : 'https://...'}
          onChange={e => patch({ src: e.target.value.trim() })} />
      </label>
      <label className="block space-y-1">Alternative text<Input value={b.alt} onChange={e => patch({ alt: e.target.value })} /></label>
      {range('width', 'Image width', 600, 20)}
    </>}
    {(imageKind(b) || b.kind === 'button') && <>
      <label className="block space-y-1">{imageKind(b) ? 'Image link (optional)' : 'Button destination'}{b.kind === 'button' && <TemplateRequiredMark />}
        <Input aria-required={b.kind === 'button'} value={b.url}
          placeholder="https://..."
          onChange={e => patch({ url: e.target.value.trim() })} />
      </label>
      {b.kind === 'button' && <button type="button" className="text-[#6222cc] underline" onClick={() => patch({ url: '{{register_url}}' })}>Use campaign registration link</button>}
      {range('radius','Corner radius',40)}
    </>}
    {b.kind === 'social' && <>
      <p>Link name and destination<TemplateRequiredMark /></p>
      {b.links.map((link,i) => <div key={i} className="space-y-1">
        <div className="flex items-center gap-1">
          <Input aria-required="true" aria-label={'Link name ' + (i+1)} value={link.label} onChange={e => patch({ links: b.links.map((l,j) => i === j ? { ...l, label: e.target.value } : l) })} />
          <button type="button" aria-label={'Remove link ' + (i+1)} onClick={() => patch({ links: b.links.filter((_,j) => i !== j) })}><X size={16} /></button>
        </div>
        <Input aria-required="true" aria-label={'Link destination ' + (i+1)} value={link.url} placeholder="https://..." onChange={e => patch({ links: b.links.map((l,j) => i === j ? { ...l, url: e.target.value.trim() } : l) })} />
      </div>)}
      <button type="button" className="text-[#6222cc]" onClick={() => patch({ links: [...b.links, { label: '', url: '' }] })}>+ Add social link</button>
    </>}
    {(hasText(b) || b.kind === 'social') && <>
      <label className="block space-y-1">Font family
        <select className={input} value={b.font} onChange={e => patch({ font: e.target.value as Block['font'] })}>
          {fonts.map(font => <option key={font}>{font}</option>)}
        </select>
      </label>
      {range('size','Font size',64,10)}
      {color('color','Text colour')}
    </>}
    {b.kind !== 'divider' && b.kind !== 'spacer' && <div className="flex items-center justify-between">
      Alignment
      <div className="flex gap-1">
        {(['left','center','right'] as const).map((align,i) => {
          const Icon = [AlignLeft,AlignCenter,AlignRight][i];
          return <button type="button" className={tool} aria-label={'Align ' + align} key={align} aria-pressed={b.align === align}
            onClick={() => patch({ align })}><Icon size={16} /></button>;
        })}
        {!imageKind(b) && <button type="button" className={tool} aria-label="Bold" aria-pressed={b.bold} onClick={() => patch({ bold: !b.bold })}><Bold size={16} /></button>}
      </div>
    </div>}
    {color('background','Background')}
    {(b.kind === 'button' || b.kind === 'divider') && color('accent', label(b.kind) + ' colour')}
    {(b.kind === 'divider' || b.kind === 'spacer') && range('height', b.kind === 'divider' ? 'Thickness' : 'Height',120,1)}
    {range('padding','Padding',80)}
    {range('spacing','Space below',80)}
  </div>;
}

export function BlockCanvas({ design, change, selectedId, select, mobile, setError, setReading }: {
  design: Design; change: (next: Design) => void; selectedId: string; select: (id: string) => void;
  mobile: boolean; setError: (message: string) => void; setReading: (busy: boolean) => void;
}) {
  const { blocks } = design;
  const index = blocks.findIndex(item => item.id === selectedId);
  const selected = blocks[index];
  const [adding, setAdding] = useState(false);
  const [over, setOver] = useState('');
  const drag = useRef('');
  const image = useRef<HTMLInputElement>(null);
  const imageId = useRef('');
  const elements = useRef(new Map<string, HTMLDivElement>());
  function choose(key: string) {
    select(key);
    setAdding(false);
  }
  function commit(next: Block[], focus: string) {
    change({ ...design, blocks: next });
    choose(focus);
    requestAnimationFrame(() => elements.current.get(focus)?.scrollIntoView?.({ block: 'nearest' }));
  }
  function patch(key: string, changes: Partial<Block>) {
    change({ ...design, blocks: blocks.map(b => b.id === key ? { ...b, ...changes } : b) });
  }
  function insert(b: Block) {
    const next = blocks.slice();
    next.splice(index < 0 ? next.length : index + 1, 0, b);
    commit(next, b.id);
  }
  function move(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || to >= blocks.length) return;
    const next = blocks.slice();
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    commit(next, moved.id);
  }
  function replace(key: string) {
    imageId.current = key;
    image.current?.click();
  }
  function upload(file?: File) {
    if (!file) return;
    if (!['image/png','image/jpeg','image/gif','image/webp'].includes(file.type) || file.size > 700000) {
      setError('Choose a PNG, JPEG, GIF or WebP image up to 700 KB.');
      return;
    }
    const reader = new FileReader();
    const key = imageId.current;
    setReading(true);
    reader.onerror = () => setError('Unable to read that image.');
    reader.onloadend = () => setReading(false);
    reader.onload = () => patch(key, { src: String(reader.result) });
    reader.readAsDataURL(file);
  }
  const library = useRef<HTMLElement>(null);
  const palette = adding || !selected;
  return <div className="grid min-w-0 items-start gap-5 @3xl:grid-cols-[minmax(0,1fr)_310px]">
    <input ref={image} aria-label="Upload block image" type="file" className="hidden" accept="image/png,image/jpeg,image/webp,image/gif"
      onChange={e => { upload(e.target.files?.[0]); e.target.value = ''; }} />
    <div className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-purple-100 bg-white px-3 py-2 shadow-2xs">
        <button type="button" className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6222cc] to-[#7c3aed] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-all hover:from-[#521cb0] hover:to-[#6d28d9]"
          onClick={() => { setAdding(true); library.current?.scrollIntoView?.({ block: 'nearest' }); }}><Plus size={15} />Add block</button>
        {selected && <div className="flex items-center gap-0.5">
          <span className="mr-1 text-xs text-slate-500">{label(selected.kind)} {index + 1}/{blocks.length}</span>
          <button type="button" className={tool} title="Move up" aria-label="Move up" disabled={!index} onClick={() => move(index,index-1)}><ArrowUp size={16}/></button>
          <button type="button" className={tool} title="Move down" aria-label="Move down" disabled={index === blocks.length-1} onClick={() => move(index,index+1)}><ArrowDown size={16}/></button>
          <button type="button" className={tool} title="Duplicate block" aria-label="Duplicate block" onClick={() => insert({ ...selected, id: id() })}><Copy size={16}/></button>
          <button type="button" className={tool} title="Delete block" aria-label="Delete block" onClick={() => {
            const next = blocks.filter(b => b.id !== selected.id);
            commit(next, (next[index] ?? next[index-1])?.id || '');
          }}><Trash2 size={16}/></button>
        </div>}
      </div>
      <div className="max-h-[65vh] overflow-auto rounded-2xl border border-purple-100 bg-gradient-to-b from-slate-100 via-purple-50/30 to-slate-100 px-2 py-5 @md:px-6">
        <div className={cn('mx-auto min-w-0 overflow-hidden bg-white shadow-md transition-all', mobile ? 'max-w-[375px] rounded-2xl ring-1 ring-purple-200' : 'max-w-[600px] rounded-xl ring-1 ring-slate-900/5')}>
          {!blocks.length && <p className="p-8 text-center text-sm text-slate-500">Choose a block to start your email.</p>}
          {blocks.map((b,i) => <div key={b.id} ref={el => { if (el) elements.current.set(b.id,el); else elements.current.delete(b.id); }}
            tabIndex={0} role="group" aria-label={label(b.kind) + ' block ' + (i+1)}
            className={cn('group relative cursor-pointer break-words outline-transparent hover:ring-1 hover:ring-inset hover:ring-purple-300',
              selectedId === b.id && 'z-[1] outline-2 outline-[#6222cc]', over === b.id && 'ring-4 ring-purple-400')}
            style={{ marginBottom: b.spacing }}
            onClick={() => choose(b.id)} onFocus={() => choose(b.id)}
            onDragOver={e => { if (drag.current) { e.preventDefault(); setOver(b.id); } }}
            onDrop={e => {
              e.preventDefault();
              move(blocks.findIndex(row => row.id === drag.current),i);
              setOver(''); drag.current = '';
            }}>
            <span draggable title="Drag to reorder" aria-hidden
              className="absolute left-0 top-0 z-10 cursor-grab rounded bg-white/90 p-0.5 text-slate-500 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
              onDragStart={e => { drag.current = b.id; e.dataTransfer.setData('application/x-partner-block',b.id); e.dataTransfer.effectAllowed = 'move'; }}
              onDragEnd={() => { drag.current = ''; setOver(''); }}><GripVertical size={15} /></span>
            <Surface item={b} mobile={mobile} patch={changes => patch(b.id, changes)} replace={() => replace(b.id)} />
          </div>)}
        </div>
      </div>
    </div>
    <aside ref={library} className="min-w-0 space-y-3 rounded-2xl border border-purple-100 bg-white p-4 shadow-sm @3xl:max-h-[71vh] @3xl:overflow-auto">
      {palette ? <>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Content blocks</h3>
          {selected && <button type="button" className={tool} aria-label="Close block library" onClick={() => setAdding(false)}><X size={16}/></button>}
        </div>
        <p className="text-xs text-slate-500">{selected ? 'Insert after the selected block.' : 'Choose a block to add it to the email.'}</p>
        {[
          { heading: 'Text & Actions', items: ['header', 'heading', 'text', 'button', 'columns'] as const },
          { heading: 'Media & Layout', items: ['logo', 'image', 'divider', 'spacer', 'social'] as const },
        ].map(group => (
          <div key={group.heading} className="space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{group.heading}</p>
            <div className="grid grid-cols-2 gap-2">
              {group.items.map(kind => {
                const Icon = icons[kind];
                return <button type="button" key={kind} aria-label={'Add ' + label(kind)} onClick={() => insert(block(kind,design.brand))}
                  className="group flex flex-col items-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50/50 px-2 py-2.5 text-xs font-semibold text-slate-700 transition-all hover:-translate-y-0.5 hover:border-purple-300 hover:bg-purple-50/70 hover:text-[#6222cc] hover:shadow-xs">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-100/70 text-[#6222cc] transition-colors group-hover:bg-[#6222cc] group-hover:text-white"><Icon size={15} /></span>{label(kind)}
                </button>;
              })}
            </div>
          </div>
        ))}
      </> : <Properties key={selected.id} item={selected} patch={changes => patch(selected.id, changes)} replace={() => replace(selected.id)} showBlocks={() => setAdding(true)} />}
    </aside>
  </div>;
}

