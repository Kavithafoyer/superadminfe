'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { CmsFieldDef } from '@/service/api/foyertechCmsApi';
import { createDefaultArrayItem, getCharCountState } from './schemaHelpers';

export interface SharedMediaFieldRenderProps<TMediaRef> {
  field: CmsFieldDef;
  mediaId: number | null;
  media: TMediaRef | null;
  error?: string;
  onChange: (id: number | null, ref?: TMediaRef) => void;
}

export interface SharedFieldRendererProps<TMediaRef> {
  field: CmsFieldDef;
  path: string;
  value: unknown;
  mediaMap: Record<string, TMediaRef>;
  errors: Record<string, string[]>;
  onChange: (nextValue: unknown) => void;
  onMediaResolved: (media: TMediaRef) => void;
  renderMediaField: (props: SharedMediaFieldRenderProps<TMediaRef>) => React.ReactNode;
}

const HEX_6_REGEX = /^#[0-9a-fA-F]{6}$/;
const HEX_FALLBACK = '#6222cc';

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFullWidthField(field: CmsFieldDef): boolean {
  return (
    field.type === 'textarea' ||
    field.type === 'media' ||
    field.type === 'group' ||
    field.type === 'array'
  );
}

function toFieldId(path: string): string {
  return `cms-field-${path.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
}

function getFieldHelpText(field: CmsFieldDef): string | undefined {
  return field.description ?? field.hint;
}

function getSmartItemTitle(
  item: Record<string, unknown>,
  fields: CmsFieldDef[],
  index: number,
  itemLabel?: string,
): string {
  for (const child of fields) {
    const val = item[child.name];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  for (const val of Object.values(item)) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return `${itemLabel ?? 'Item'} #${index + 1}`;
}

function CharCounter({ length, maxLength }: { length: number; maxLength: number }) {
  const state = getCharCountState(length, maxLength);
  const colorClass =
    state === 'over'
      ? 'text-destructive font-semibold'
      : state === 'warn'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-muted-foreground';

  return (
    <span className={`font-mono text-xs ${colorClass}`}>
      {length} / {maxLength}
    </span>
  );
}

function FieldErrorMessages({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null;
  return (
    <div role="alert" className="space-y-0.5">
      {messages.map((message, index) => (
        <p key={index} className="text-destructive text-xs">
          {message}
        </p>
      ))}
    </div>
  );
}

function FieldLabelRow({
  htmlFor,
  field,
  charLength,
}: {
  htmlFor?: string;
  field: CmsFieldDef;
  charLength?: number;
}) {
  const helpText = getFieldHelpText(field);

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={htmlFor} className="text-foreground">
          <span>{field.label}</span>
          {field.required ? (
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          ) : null}
        </Label>
        {charLength !== undefined && field.maxLength !== undefined ? (
          <CharCounter length={charLength} maxLength={field.maxLength} />
        ) : null}
      </div>
      {helpText ? (
        <p className="text-xs text-muted-foreground">{helpText}</p>
      ) : null}
    </div>
  );
}

function ArrayFieldRenderer<TMediaRef>({
  field,
  path,
  value,
  mediaMap,
  errors,
  onChange,
  onMediaResolved,
  renderMediaField,
  fieldErrors,
}: SharedFieldRendererProps<TMediaRef> & { fieldErrors: string[] }) {
  const [collapsedByIndex, setCollapsedByIndex] = useState<Record<number, boolean>>({});
  const items: Record<string, unknown>[] = Array.isArray(value)
    ? value.map((item) => (isPlainRecord(item) ? item : {}))
    : [];
  const itemFields = field.fields ?? [];
  const atMaxRows = field.maxRows !== undefined && items.length >= field.maxRows;
  const belowMinRows = field.minRows !== undefined && items.length < field.minRows;
  const helpText = getFieldHelpText(field);
  const addItemLabel = field.itemLabel ?? field.label;

  function handleAdd() {
    if (atMaxRows) return;
    const nextItem = createDefaultArrayItem(itemFields);
    onChange([...items, nextItem]);
  }

  function handleMove(fromIndex: number, toIndex: number) {
    if (toIndex < 0 || toIndex >= items.length) return;
    const nextItems = [...items];
    const [moved] = nextItems.splice(fromIndex, 1);
    nextItems.splice(toIndex, 0, moved);
    setCollapsedByIndex((prev) => {
      const next = { ...prev };
      const fromCollapsed = Boolean(prev[fromIndex]);
      const toCollapsed = Boolean(prev[toIndex]);
      next[fromIndex] = toCollapsed;
      next[toIndex] = fromCollapsed;
      return next;
    });
    onChange(nextItems);
  }

  function handleRemove(index: number) {
    const nextItems = items.filter((_, i) => i !== index);
    setCollapsedByIndex((prev) => {
      const next: Record<number, boolean> = {};
      for (const [keyStr, isCollapsed] of Object.entries(prev)) {
        const idx = Number(keyStr);
        if (idx < index) {
          next[idx] = isCollapsed;
        } else if (idx > index) {
          next[idx - 1] = isCollapsed;
        }
      }
      return next;
    });
    onChange(nextItems);
  }

  function handleToggleCollapse(index: number) {
    setCollapsedByIndex((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  }

  function handleChildChange(index: number, childName: string, nextChildValue: unknown) {
    const nextItems = items.map((item, i) =>
      i === index ? { ...item, [childName]: nextChildValue } : item,
    );
    onChange(nextItems);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-foreground">
              {field.label}
              {field.required ? (
                <span className="ml-1 text-destructive" aria-hidden="true">
                  *
                </span>
              ) : null}
            </span>
            <Badge variant="outline" className="font-mono text-xs">
              {field.maxRows !== undefined
                ? `${items.length} / ${field.maxRows}`
                : `${items.length}`}
            </Badge>
          </div>
          {helpText ? (
            <p className="text-xs text-muted-foreground">{helpText}</p>
          ) : null}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={atMaxRows}
          onClick={handleAdd}
          className="border-border text-foreground"
        >
          {`+ Add ${addItemLabel}`}
        </Button>
      </div>

      {belowMinRows ? (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Minimum {field.minRows} {field.minRows === 1 ? 'item' : 'items'} required.
        </p>
      ) : null}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/40 p-4 text-center text-xs text-muted-foreground">
          No {field.label.toLowerCase()} items yet. Click &ldquo;+ Add {addItemLabel}&rdquo; to
          create one.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, index) => {
            const isCollapsed = Boolean(collapsedByIndex[index]);
            const previewTitle = getSmartItemTitle(
              item,
              itemFields,
              index,
              field.itemLabel,
            );

            return (
              <Card
                key={index}
                className="gap-0 border border-border bg-card p-0 ring-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={
                        isCollapsed ? `Expand item ${index + 1}` : `Collapse item ${index + 1}`
                      }
                      aria-expanded={!isCollapsed}
                      onClick={() => handleToggleCollapse(index)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      {isCollapsed ? (
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </Button>
                    <Badge variant="secondary" className="font-mono text-xs">
                      #{index + 1}
                    </Badge>
                    <span className="truncate text-sm font-medium text-foreground">
                      {previewTitle}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      disabled={index === 0}
                      aria-label={`Move item ${index + 1} up`}
                      title="Move up (↑)"
                      onClick={() => handleMove(index, index - 1)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      disabled={index === items.length - 1}
                      aria-label={`Move item ${index + 1} down`}
                      title="Move down (↓)"
                      onClick={() => handleMove(index, index + 1)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Remove item ${index + 1}`}
                      title="Remove item"
                      onClick={() => handleRemove(index)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {!isCollapsed ? (
                  <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
                    {itemFields.map((child) => (
                      <div
                        key={child.name}
                        className={isFullWidthField(child) ? 'md:col-span-2' : undefined}
                      >
                        <SharedFieldRenderer
                          field={child}
                          path={`${path}[${index}].${child.name}`}
                          value={item[child.name]}
                          mediaMap={mediaMap}
                          errors={errors}
                          onChange={(nextChildVal) =>
                            handleChildChange(index, child.name, nextChildVal)
                          }
                          onMediaResolved={onMediaResolved}
                          renderMediaField={renderMediaField}
                        />
                      </div>
                    ))}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}

      <FieldErrorMessages messages={fieldErrors} />
    </div>
  );
}

/** Site-agnostic recursive schema-driven field renderer supporting all 9 CMS field types. */
export function SharedFieldRenderer<TMediaRef>({
  field,
  path,
  value,
  mediaMap,
  errors,
  onChange,
  onMediaResolved,
  renderMediaField,
}: SharedFieldRendererProps<TMediaRef>) {
  const inputId = toFieldId(path);
  const fieldErrors = errors[path] ?? [];
  const hasError = fieldErrors.length > 0;

  switch (field.type) {
    case 'text': {
      const strVal = typeof value === 'string' ? value : value == null ? '' : String(value);
      return (
        <div className="space-y-2">
          <FieldLabelRow htmlFor={inputId} field={field} charLength={strVal.length} />
          <Input
            id={inputId}
            type="text"
            value={strVal}
            aria-invalid={hasError || undefined}
            onChange={(e) => onChange(e.target.value)}
          />
          <FieldErrorMessages messages={fieldErrors} />
        </div>
      );
    }

    case 'textarea': {
      const strVal = typeof value === 'string' ? value : value == null ? '' : String(value);
      return (
        <div className="space-y-2">
          <FieldLabelRow htmlFor={inputId} field={field} charLength={strVal.length} />
          <Textarea
            id={inputId}
            rows={field.rows}
            value={strVal}
            aria-invalid={hasError || undefined}
            onChange={(e) => onChange(e.target.value)}
          />
          <FieldErrorMessages messages={fieldErrors} />
        </div>
      );
    }

    case 'number': {
      const numStr =
        typeof value === 'number' && !Number.isNaN(value)
          ? String(value)
          : typeof value === 'string'
            ? value
            : '';

      return (
        <div className="space-y-2">
          <FieldLabelRow htmlFor={inputId} field={field} />
          <Input
            id={inputId}
            type="number"
            min={field.min}
            max={field.max}
            value={numStr}
            aria-invalid={hasError || undefined}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === '') {
                onChange(null);
              } else {
                const parsed = Number(raw);
                onChange(Number.isNaN(parsed) ? null : parsed);
              }
            }}
          />
          <FieldErrorMessages messages={fieldErrors} />
        </div>
      );
    }

    case 'checkbox': {
      const helpText = getFieldHelpText(field);
      return (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 pt-1">
            <Checkbox
              id={inputId}
              checked={Boolean(value)}
              aria-invalid={hasError || undefined}
              onCheckedChange={(checked) => onChange(Boolean(checked))}
            />
            <Label htmlFor={inputId} className="cursor-pointer text-foreground">
              <span>{field.label}</span>
              {field.required ? (
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              ) : null}
            </Label>
          </div>
          {helpText ? (
            <p className="text-xs text-muted-foreground">{helpText}</p>
          ) : null}
          <FieldErrorMessages messages={fieldErrors} />
        </div>
      );
    }

    case 'select': {
      const options = field.options ?? [];
      const selectedVal = typeof value === 'string' ? value : '';
      return (
        <div className="space-y-2">
          <FieldLabelRow htmlFor={inputId} field={field} />
          <Select
            value={selectedVal}
            items={options}
            onValueChange={(val) => onChange(val ?? '')}
          >
            <SelectTrigger id={inputId} aria-invalid={hasError || undefined}>
              <SelectValue placeholder={`Select ${field.label.toLowerCase()}...`} />
            </SelectTrigger>
            <SelectContent>
              {options.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldErrorMessages messages={fieldErrors} />
        </div>
      );
    }

    case 'hex_color': {
      const strVal = typeof value === 'string' ? value : '';
      const swatchValue = HEX_6_REGEX.test(strVal) ? strVal : HEX_FALLBACK;

      return (
        <div className="space-y-2">
          <FieldLabelRow htmlFor={inputId} field={field} />
          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label={`${field.label} color picker`}
              value={swatchValue}
              onChange={(e) => onChange(e.target.value)}
              className="h-8 w-10 shrink-0 cursor-pointer rounded-md border border-border bg-card p-0.5"
            />
            <Input
              id={inputId}
              type="text"
              value={strVal}
              placeholder="#38BDF8"
              maxLength={7}
              aria-invalid={hasError || undefined}
              onChange={(e) => onChange(e.target.value)}
              className="mb-0 font-mono"
            />
          </div>
          <FieldErrorMessages messages={fieldErrors} />
        </div>
      );
    }

    case 'media': {
      const mediaId = typeof value === 'number' ? value : null;
      const resolvedMedia = mediaId !== null ? mediaMap[String(mediaId)] ?? null : null;

      return (
        <>
          {renderMediaField({
            field,
            mediaId,
            media: resolvedMedia,
            error: fieldErrors.length > 0 ? fieldErrors.join(' ') : undefined,
            onChange: (id, ref) => {
              if (ref) {
                onMediaResolved(ref);
              }
              onChange(id);
            },
          })}
        </>
      );
    }

    case 'group': {
      const groupVal = isPlainRecord(value) ? value : {};
      const childFields = field.fields ?? [];
      const helpText = getFieldHelpText(field);

      return (
        <div className="space-y-2">
          <div className="space-y-4 rounded-xl border border-border bg-card p-4">
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-foreground">
                {field.label}
                {field.required ? (
                  <span className="ml-1 text-destructive" aria-hidden="true">
                    *
                  </span>
                ) : null}
              </h4>
              {helpText ? (
                <p className="text-xs text-muted-foreground">{helpText}</p>
              ) : null}
              {field.callout_triplet ? (
                <p className="rounded-md border border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
                  Fill all 3 callout fields or leave all 3 blank to hide.
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {childFields.map((child) => (
                <div
                  key={child.name}
                  className={isFullWidthField(child) ? 'md:col-span-2' : undefined}
                >
                  <SharedFieldRenderer
                    field={child}
                    path={`${path}.${child.name}`}
                    value={groupVal[child.name]}
                    mediaMap={mediaMap}
                    errors={errors}
                    onChange={(nextChildVal) =>
                      onChange({
                        ...groupVal,
                        [child.name]: nextChildVal,
                      })
                    }
                    onMediaResolved={onMediaResolved}
                    renderMediaField={renderMediaField}
                  />
                </div>
              ))}
            </div>
          </div>
          <FieldErrorMessages messages={fieldErrors} />
        </div>
      );
    }

    case 'array': {
      return (
        <ArrayFieldRenderer
          field={field}
          path={path}
          value={value}
          mediaMap={mediaMap}
          errors={errors}
          onChange={onChange}
          onMediaResolved={onMediaResolved}
          renderMediaField={renderMediaField}
          fieldErrors={fieldErrors}
        />
      );
    }

    default: {
      return null;
    }
  }
}
