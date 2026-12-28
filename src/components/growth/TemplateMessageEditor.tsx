'use client';

import React, { useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Bold, Italic, Underline, Link2, List, ListOrdered } from 'lucide-react';
import { toast } from 'sonner';

function escapeText(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function emailParts(body: string) {
  if (!/<[a-z][\s\S]*>/i.test(body)) {
    return { message: body ? '<p>' + escapeText(body).replace(/\r?\n/g, '<br>') + '</p>' : '', banner: '', legacy: false };
  }
  const container = document.createElement('template');
  container.innerHTML = body;
  const root = container.content.firstElementChild;
  const message = root?.querySelector(':scope > [data-message]');
  if (!root?.matches('[data-campaign-email="1"]') || !message) {
    return { message: body, banner: '', legacy: true };
  }
  return { message: message.innerHTML, banner: root.querySelector(':scope > img')?.getAttribute('src') || '', legacy: false };
}

export function emailBody(message: string, banner: string, label: string, link: string) {
  const image = banner ? '<img alt="" style="width:100%;height:auto" src="' + escapeText(banner) + '">' : '';
  const button = label.trim() && link.trim() ? '<p><a style="display:inline-block;background:#6222cc;color:white;padding:12px 22px;border-radius:8px;text-decoration:none" href="' +
    escapeText(link) + '">' + escapeText(label.trim()) + '</a></p>' : '';
  return '<div data-campaign-email="1" style="max-width:600px;margin:auto;font:16px/1.5 Arial,sans-serif;color:#172033">' +
    image + '<div data-message="1">' + message + '</div>' + button + '</div>';
}

function fieldLabelForNode(node: Node, index: number, total: number): string {
  const el = node.parentElement;
  if (!el) return `Section ${index + 1}`;
  const tag = el.tagName.toLowerCase();
  if (tag === 'a' || tag === 'button') return 'Button Text';
  if (tag === 'h1') return 'Main Heading';
  if (tag === 'h2' || tag === 'h3' || tag === 'h4') return 'Subheading';
  if (index === 0) return 'Top Header';
  if (index === total - 1) return 'Footer / Signature';
  return `Body Text ${index}`;
}

// Keep existing email layouts intact. Only replace text nodes, never mount API HTML in the app.
export function ExistingEmail({ body, display, encode, onChange, singleBody = false }: {
  body: string; display: (s: string) => string; encode: (s: string) => string; onChange: (value: string) => void; singleBody?: boolean;
}) {
  const [layout] = useState(() => {
    const doc = new DOMParser().parseFromString(body, 'text/html');
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    const fields: Node[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.textContent?.trim() && !node.parentElement?.closest('script,style,noscript,svg,iframe')) fields.push(node);
    }
    const headingNode = fields.find(node => {
      const tag = node.parentElement?.tagName.toLowerCase();
      return tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4';
    }) ?? null;
    const bodyNodes = fields.filter((node, index) => {
      const tag = node.parentElement?.tagName.toLowerCase();
      if (tag === 'a' || tag === 'button' || tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') return false;
      return index > 0 && index < fields.length - 1;
    });
    return { doc, fields, headingNode, bodyNodes: bodyNodes.length ? bodyNodes : fields.slice(0, 1) };
  });
  if (singleBody) {
    const initialBody = layout.bodyNodes.map(node => display(node.textContent || '')).join('\n\n');
    return <div className="space-y-3">
      {layout.headingNode && (
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700 block">Heading</span>
          <input
            type="text"
            className="block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:outline-[#6222cc]"
            defaultValue={display(layout.headingNode.textContent || '')}
            onChange={event => {
              if (!layout.headingNode) return;
              layout.headingNode.textContent = encode(event.target.value);
              onChange((layout.doc.doctype ? '<!doctype html>' : '') + layout.doc.documentElement.outerHTML);
            }}
          />
        </label>
      )}
      <label className="block space-y-1">
        <span className="text-xs font-semibold text-slate-700 block">Body</span>
        <textarea
          rows={6}
          className="block w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-800 focus:outline-[#6222cc]"
          defaultValue={initialBody}
          onChange={event => {
            const [primary, ...rest] = layout.bodyNodes;
            if (!primary) return;
            primary.textContent = encode(event.target.value);
            for (const extra of rest) extra.textContent = '';
            onChange((layout.doc.doctype ? '<!doctype html>' : '') + layout.doc.documentElement.outerHTML);
          }}
        />
      </label>
    </div>;
  }
  return <div className="space-y-3">
    <p className="text-xs text-slate-600">Update any text below — your email design, images, and links stay intact.</p>
    {layout.fields.map((node, index) => (
      <label key={index} className="block space-y-1">
        <span className="text-xs font-semibold text-slate-700 block">
          {fieldLabelForNode(node, index, layout.fields.length)}
        </span>
        <textarea
          rows={2}
          className="block w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-800 focus:outline-[#6222cc]"
          defaultValue={display(node.textContent || '')}
          onChange={event => {
            node.textContent = encode(event.target.value);
            onChange((layout.doc.doctype ? '<!doctype html>' : '') + layout.doc.documentElement.outerHTML);
          }}
        />
      </label>
    ))}
  </div>;
}

export function TemplateMessageEditor({ initial, fields, onChange }: {
  initial: string; fields: string[]; onChange: (html: string) => void;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ link: { openOnClick: false, defaultProtocol: 'https' } })],
    content: initial,
    editorProps: { attributes: {
      role: 'textbox', 'aria-label': 'Write your message',
      class: 'min-h-44 p-4 outline-none text-sm leading-6 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_a]:underline [&_a]:text-[#6222cc]',
    } },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? '' : editor.getHTML()),
  });
  if (!editor) return <p>Loading editor...</p>;
  function link() {
    if (!editor) return;
    const href = window.prompt('Paste a website link. Leave blank to remove the link.', editor.getAttributes('link').href || '');
    if (href === null) return;
    const command = editor.chain().focus().extendMarkRange('link');
    if (!href.trim()) return command.unsetLink().run();
    if (!/^https?:\/\//i.test(href) || !URL.canParse(href)) return toast.error('Enter a full website link starting with https://');
    if (editor.state.selection.empty) return command.insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run();
    command.setLink({ href }).run();
  }
  const controls = [
    { name: 'Bold', icon: Bold, apply: () => editor.chain().focus().toggleBold().run() },
    { name: 'Italic', icon: Italic, apply: () => editor.chain().focus().toggleItalic().run() },
    { name: 'Underline', icon: Underline, apply: () => editor.chain().focus().toggleUnderline().run() },
    { name: 'Link', icon: Link2, apply: link },
    { name: 'Bullet list', icon: List, apply: () => editor.chain().focus().toggleBulletList().run() },
    { name: 'Numbered list', icon: ListOrdered, apply: () => editor.chain().focus().toggleOrderedList().run() },
  ];
  return <div className="rounded-xl border bg-white focus-within:border-[#6222cc] focus-within:ring-2 focus-within:ring-purple-100">
    <div className="flex flex-wrap items-center gap-1 border-b p-2">
      {controls.map(({ name, icon: Icon, apply }) => <button key={name} type="button" title={name} aria-label={name}
        className="rounded p-2 text-slate-600 hover:bg-purple-50 hover:text-[#6222cc] focus-visible:outline-[#6222cc]" onMouseDown={event => event.preventDefault()} onClick={apply}>
        <Icon size={16} />
      </button>)}
      <select aria-label="Personalize" className="ml-auto rounded-lg bg-purple-50 p-2 text-[#6222cc] focus-visible:outline-[#6222cc]" value=""
        onChange={event => editor.chain().focus().insertContent('[' + event.target.value + ']').run()}>
        <option disabled value="">Personalize</option>
        {fields.map(field => <option key={field}>{field}</option>)}
      </select>
    </div>
    <EditorContent editor={editor} />
  </div>;
}
