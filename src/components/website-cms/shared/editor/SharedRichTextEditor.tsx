'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { Table } from '@tiptap/extension-table';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TableRow from '@tiptap/extension-table-row';
import Underline from '@tiptap/extension-underline';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  Check,
  ChevronDown,
  Code,
  Columns,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  Rows,
  Strikethrough,
  Table as TableIcon,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import './shared-editor.css';

export interface RichTextMediaSelection {
  url: string;
  alt?: string;
  filename?: string;
}

export interface SharedRichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  error?: string;
  label?: string;
  disabled?: boolean;
  containerSlot?: string;
  proseClassName?: string;
  renderMediaPicker?: (props: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelect: (media: RichTextMediaSelection) => void;
  }) => React.ReactNode;
}

interface EditorToolbarState {
  blockLabel: string;
  headingLevel: 0 | 1 | 2 | 3 | 4;
  isBold: boolean;
  isItalic: boolean;
  isUnderline: boolean;
  isStrike: boolean;
  isCode: boolean;
  isBulletList: boolean;
  isOrderedList: boolean;
  isBlockquote: boolean;
  isLink: boolean;
  isInTable: boolean;
  canUndo: boolean;
  canRedo: boolean;
}

const DEFAULT_TOOLBAR_STATE: EditorToolbarState = {
  blockLabel: 'Paragraph',
  headingLevel: 0,
  isBold: false,
  isItalic: false,
  isUnderline: false,
  isStrike: false,
  isCode: false,
  isBulletList: false,
  isOrderedList: false,
  isBlockquote: false,
  isLink: false,
  isInTable: false,
  canUndo: false,
  canRedo: false,
};

const HEADING_OPTIONS: ReadonlyArray<{
  level: 0 | 1 | 2 | 3 | 4;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { level: 0, label: 'Paragraph', shortLabel: 'Paragraph', icon: Pilcrow },
  { level: 1, label: 'Heading 1', shortLabel: 'H1', icon: Heading1 },
  { level: 2, label: 'Heading 2', shortLabel: 'H2', icon: Heading2 },
  { level: 3, label: 'Heading 3', shortLabel: 'H3', icon: Heading3 },
  { level: 4, label: 'Heading 4', shortLabel: 'H4', icon: Heading4 },
];

function normalizeEditorHtml(html: string): string {
  return html === '<p></p>' ? '' : html;
}

function isSafeHref(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  return !/^(javascript|data|vbscript):/i.test(trimmed);
}

interface ToolbarToggleButtonProps {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function ToolbarToggleButton({
  label,
  active = false,
  disabled = false,
  onClick,
  children,
}: ToolbarToggleButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'text-muted-foreground hover:text-foreground',
        active && 'bg-accent text-accent-foreground ring-1 ring-border',
      )}
    >
      {children}
    </Button>
  );
}

/** Site-agnostic TipTap rich-text editor with tables, links, and delegated media picker image insertion. */
export function SharedRichTextEditor({
  value,
  onChange,
  placeholder = 'Write your blog post content...',
  error,
  label,
  disabled = false,
  containerSlot = 'shared-editor-container',
  proseClassName = 'shared-prose',
  renderMediaPicker,
}: SharedRichTextEditorProps) {
  const linkUrlInputId = useId();
  const linkNewTabId = useId();
  const errorId = useId();

  const lastEmittedHtmlRef = useRef<string>(value || '');
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkOpenInNewTab, setLinkOpenInNewTab] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [imageModalOpen, setImageModalOpen] = useState(false);

  const extensions = useMemo(
    () => [
      // StarterKit v3 bundles Link and Underline; disable them here so explicit configs stay single-registered.
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
        link: false,
        underline: false,
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
        },
      }),
      Image.configure({
        inline: false,
        allowBase64: false,
      }),
      Table.configure({
        resizable: false,
      }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({
        placeholder,
      }),
    ],
    [placeholder],
  );

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions,
    content: value || '',
    editorProps: {
      attributes: {
        'aria-label': label || 'Rich text content',
        ...(error ? { 'aria-invalid': 'true', 'aria-describedby': errorId } : {}),
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      const normalized = normalizeEditorHtml(currentEditor.getHTML());
      lastEmittedHtmlRef.current = normalized;
      onChangeRef.current(normalized);
    },
  });

  useEffect(() => {
    if (!editor) return;
    // Pass emitUpdate=false so syncing editable prop never fires onUpdate("") and overwrites async parent state.
    editor.setEditable(!disabled, false);
  }, [editor, disabled]);

  useEffect(() => {
    if (!editor) return;
    const attributes: Record<string, string> = {
      'aria-label': label || 'Rich text content',
    };
    if (error) {
      attributes['aria-invalid'] = 'true';
      attributes['aria-describedby'] = errorId;
    }
    editor.setOptions({
      editorProps: {
        attributes,
      },
    });
  }, [editor, label, error, errorId]);

  useEffect(() => {
    if (!editor) return;
    const incoming = value || '';
    if (incoming === lastEmittedHtmlRef.current) return;
    const currentNormalized = normalizeEditorHtml(editor.getHTML());
    lastEmittedHtmlRef.current = incoming;
    if (incoming !== currentNormalized) {
      editor.commands.setContent(incoming, { emitUpdate: false });
    }
  }, [editor, value]);

  const toolbarState = useEditorState({
    editor,
    selector: ({ editor: current }): EditorToolbarState => {
      if (!current) return DEFAULT_TOOLBAR_STATE;
      let headingLevel: 0 | 1 | 2 | 3 | 4 = 0;
      let blockLabel = 'Paragraph';
      for (const level of [1, 2, 3, 4] as const) {
        if (current.isActive('heading', { level })) {
          headingLevel = level;
          blockLabel = `H${level}`;
          break;
        }
      }
      return {
        blockLabel,
        headingLevel,
        isBold: current.isActive('bold'),
        isItalic: current.isActive('italic'),
        isUnderline: current.isActive('underline'),
        isStrike: current.isActive('strike'),
        isCode: current.isActive('code'),
        isBulletList: current.isActive('bulletList'),
        isOrderedList: current.isActive('orderedList'),
        isBlockquote: current.isActive('blockquote'),
        isLink: current.isActive('link'),
        isInTable: current.isActive('table'),
        canUndo: current.can().chain().focus().undo().run(),
        canRedo: current.can().chain().focus().redo().run(),
      };
    },
  });

  const activeState = toolbarState ?? DEFAULT_TOOLBAR_STATE;
  const controlsDisabled = disabled || !editor;

  function handleSelectBlock(level: 0 | 1 | 2 | 3 | 4) {
    if (!editor) return;
    if (level === 0) {
      editor.chain().focus().setParagraph().run();
      return;
    }
    editor.chain().focus().toggleHeading({ level }).run();
  }

  function handleLinkPopoverChange(nextOpen: boolean) {
    setLinkPopoverOpen(nextOpen);
    if (nextOpen && editor) {
      const attrs = editor.getAttributes('link');
      setLinkUrl(typeof attrs.href === 'string' ? attrs.href : '');
      setLinkOpenInNewTab(attrs.target === '_blank');
      setLinkError(null);
    } else if (!nextOpen) {
      setLinkError(null);
    }
  }

  function handleApplyLink() {
    if (!editor) return;
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      setLinkError('Enter a URL or click Remove Link.');
      return;
    }
    if (!isSafeHref(trimmed)) {
      setLinkError('Unsupported URL scheme.');
      return;
    }

    const linkAttrs = {
      href: trimmed,
      target: linkOpenInNewTab ? '_blank' : null,
      rel: linkOpenInNewTab ? 'noopener noreferrer' : null,
    };

    if (!editor.isActive('link') && editor.state.selection.empty) {
      editor
        .chain()
        .focus()
        .insertContent({
          type: 'text',
          text: trimmed,
          marks: [{ type: 'link', attrs: linkAttrs }],
        })
        .run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink(linkAttrs).run();
    }
    setLinkPopoverOpen(false);
  }

  function handleRemoveLink() {
    if (!editor) return;
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    setLinkPopoverOpen(false);
  }

  function handleSelectMediaImage(media: RichTextMediaSelection) {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .setImage({
        src: media.url,
        alt: media.alt || media.filename,
      })
      .run();
    setImageModalOpen(false);
  }

  return (
    <div className="space-y-1.5">
      {label ? <Label className="text-foreground">{label}</Label> : null}

      <div
        data-slot={containerSlot}
        className={cn(
          'overflow-hidden rounded-lg border bg-card text-foreground transition-colors focus-within:border-ring',
          error ? 'border-destructive' : 'border-border',
          disabled && 'opacity-70',
        )}
      >
        <div
          role="toolbar"
          aria-label="Formatting toolbar"
          className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 px-2 py-1.5"
        >
          <DropdownMenu>
            <DropdownMenuTrigger
              disabled={controlsDisabled}
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Text block"
                  title="Text block"
                  disabled={controlsDisabled}
                  className="h-7 gap-1 px-2 text-xs font-medium text-foreground"
                >
                  <span>{activeState.blockLabel}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </Button>
              }
            />
            <DropdownMenuContent align="start" className="min-w-40">
              {HEADING_OPTIONS.map((option) => {
                const Icon = option.icon;
                const isSelected = activeState.headingLevel === option.level;
                return (
                  <DropdownMenuItem
                    key={option.label}
                    onClick={() => handleSelectBlock(option.level)}
                  >
                    <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    <span className="flex-1">{option.label}</span>
                    {isSelected ? (
                      <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    ) : null}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>

          <Separator orientation="vertical" className="mx-0.5 h-5" />

          <ToolbarToggleButton
            label="Bold"
            active={activeState.isBold}
            disabled={controlsDisabled}
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            <Bold className="h-4 w-4" aria-hidden="true" />
          </ToolbarToggleButton>

          <ToolbarToggleButton
            label="Italic"
            active={activeState.isItalic}
            disabled={controlsDisabled}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            <Italic className="h-4 w-4" aria-hidden="true" />
          </ToolbarToggleButton>

          <ToolbarToggleButton
            label="Underline"
            active={activeState.isUnderline}
            disabled={controlsDisabled}
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
          >
            <UnderlineIcon className="h-4 w-4" aria-hidden="true" />
          </ToolbarToggleButton>

          <ToolbarToggleButton
            label="Strikethrough"
            active={activeState.isStrike}
            disabled={controlsDisabled}
            onClick={() => editor?.chain().focus().toggleStrike().run()}
          >
            <Strikethrough className="h-4 w-4" aria-hidden="true" />
          </ToolbarToggleButton>

          <ToolbarToggleButton
            label="Inline Code"
            active={activeState.isCode}
            disabled={controlsDisabled}
            onClick={() => editor?.chain().focus().toggleCode().run()}
          >
            <Code className="h-4 w-4" aria-hidden="true" />
          </ToolbarToggleButton>

          <Separator orientation="vertical" className="mx-0.5 h-5" />

          <ToolbarToggleButton
            label="Bullet List"
            active={activeState.isBulletList}
            disabled={controlsDisabled}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
          >
            <List className="h-4 w-4" aria-hidden="true" />
          </ToolbarToggleButton>

          <ToolbarToggleButton
            label="Ordered List"
            active={activeState.isOrderedList}
            disabled={controlsDisabled}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered className="h-4 w-4" aria-hidden="true" />
          </ToolbarToggleButton>

          <ToolbarToggleButton
            label="Blockquote"
            active={activeState.isBlockquote}
            disabled={controlsDisabled}
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          >
            <Quote className="h-4 w-4" aria-hidden="true" />
          </ToolbarToggleButton>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Horizontal Rule"
            title="Horizontal Rule"
            disabled={controlsDisabled}
            onClick={() => editor?.chain().focus().setHorizontalRule().run()}
            className="text-muted-foreground hover:text-foreground"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </Button>

          <Separator orientation="vertical" className="mx-0.5 h-5" />

          <Popover open={linkPopoverOpen} onOpenChange={handleLinkPopoverChange}>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Insert or edit link"
                  title="Insert or edit link"
                  aria-pressed={activeState.isLink}
                  disabled={controlsDisabled}
                  className={cn(
                    'text-muted-foreground hover:text-foreground',
                    activeState.isLink && 'bg-accent text-accent-foreground ring-1 ring-border',
                  )}
                >
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              }
            />
            <PopoverContent
              align="start"
              className="w-80 border border-border bg-popover p-3 text-popover-foreground"
            >
              <div
                className="space-y-3"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    handleApplyLink();
                  }
                }}
              >
                <div className="space-y-1.5">
                  <Label htmlFor={linkUrlInputId} className="text-xs font-medium text-foreground">
                    Link URL
                  </Label>
                  <Input
                    id={linkUrlInputId}
                    value={linkUrl}
                    onChange={(event) => {
                      setLinkUrl(event.target.value);
                      if (linkError) setLinkError(null);
                    }}
                    placeholder="https://example.com or /blog/slug"
                    className="mb-0 h-8 border-border bg-background text-xs text-foreground"
                  />
                  {linkError ? (
                    <p role="alert" className="text-xs text-destructive">
                      {linkError}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    id={linkNewTabId}
                    type="checkbox"
                    checked={linkOpenInNewTab}
                    onChange={(event) => setLinkOpenInNewTab(event.target.checked)}
                    className="h-4 w-4 rounded border border-input bg-background accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <Label htmlFor={linkNewTabId} className="cursor-pointer text-xs text-foreground">
                    Open in new tab
                  </Label>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  {activeState.isLink ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={handleRemoveLink}
                      className="text-destructive hover:text-destructive"
                    >
                      <Unlink className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove Link
                    </Button>
                  ) : (
                    <span />
                  )}
                  <Button
                    type="button"
                    size="xs"
                    onClick={handleApplyLink}
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    Apply
                  </Button>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <DropdownMenu>
            <DropdownMenuTrigger
              disabled={controlsDisabled}
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Table"
                  title="Table"
                  aria-pressed={activeState.isInTable}
                  disabled={controlsDisabled}
                  className={cn(
                    'h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground',
                    activeState.isInTable && 'bg-accent text-accent-foreground ring-1 ring-border',
                  )}
                >
                  <TableIcon className="h-4 w-4" aria-hidden="true" />
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                </Button>
              }
            />
            <DropdownMenuContent align="start" className="min-w-44">
              <DropdownMenuItem
                onClick={() =>
                  editor
                    ?.chain()
                    .focus()
                    .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                    .run()
                }
              >
                <TableIcon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                Insert 3×3 Table
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={!activeState.isInTable}
                onClick={() => editor?.chain().focus().addRowAfter().run()}
              >
                <Rows className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                Add Row
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!activeState.isInTable}
                onClick={() => editor?.chain().focus().deleteRow().run()}
              >
                <Rows className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                Delete Row
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!activeState.isInTable}
                onClick={() => editor?.chain().focus().addColumnAfter().run()}
              >
                <Columns className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                Add Column
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!activeState.isInTable}
                onClick={() => editor?.chain().focus().deleteColumn().run()}
              >
                <Columns className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                Delete Column
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!activeState.isInTable}
                onClick={() => editor?.chain().focus().toggleHeaderRow().run()}
              >
                <TableIcon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                Toggle Header Row
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={!activeState.isInTable}
                onClick={() => editor?.chain().focus().deleteTable().run()}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete Table
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Insert Image"
            title="Insert Image"
            disabled={controlsDisabled || !renderMediaPicker}
            onClick={() => {
              if (renderMediaPicker) setImageModalOpen(true);
            }}
            className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Image</span>
          </Button>

          <Separator orientation="vertical" className="mx-0.5 h-5" />

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Undo"
            title="Undo"
            disabled={controlsDisabled || !activeState.canUndo}
            onClick={() => editor?.chain().focus().undo().run()}
            className="text-muted-foreground hover:text-foreground"
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Redo"
            title="Redo"
            disabled={controlsDisabled || !activeState.canRedo}
            onClick={() => editor?.chain().focus().redo().run()}
            className="text-muted-foreground hover:text-foreground"
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div className={cn(proseClassName, 'bg-background px-4 py-3 text-foreground')}>
          <EditorContent editor={editor} />
        </div>
      </div>

      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}

      {renderMediaPicker
        ? renderMediaPicker({
            open: imageModalOpen,
            onOpenChange: setImageModalOpen,
            onSelect: handleSelectMediaImage,
          })
        : null}
    </div>
  );
}
