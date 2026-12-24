'use client';

import React, { Children, isValidElement, useRef, useState } from 'react';
import { Combobox } from '@base-ui/react/combobox';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

type Choice = { value: string; label: string; disabled: boolean };

function labelText(nodes: React.ReactNode): string {
  return Children.toArray(nodes).map(node =>
    isValidElement<{ children?: React.ReactNode }>(node) ? labelText(node.props.children) : String(node)
  ).join('');
}

// Keep a native select for FormData, constraint validation and existing change handlers.
export function CustomerSelect({ children, className, id, ...props }: React.ComponentPropsWithoutRef<'select'>) {
  const select = useRef<HTMLSelectElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [current, setCurrent] = useState(props.defaultValue);
  const items: Choice[] = [];
  Children.forEach(children, node => {
    if (!isValidElement<React.ComponentProps<'option'>>(node)) return;
    const label = labelText(node.props.children);
    items.push({ value: String(node.props.value ?? label), label, disabled: !!node.props.disabled });
  });
  const chosen = items.find(item => item.value === String(props.value ?? current ?? '')) ?? items[0];
  return (
    <>
      <select {...props} ref={select} aria-hidden="true" tabIndex={-1} className="sr-only" style={{ minHeight: 0, width: 1, height: 1, pointerEvents: "none" }}
        onInvalid={event => {
          event.preventDefault();
          trigger.current?.focus();
          trigger.current?.click();
        }}>{children}</select>
      <Combobox.Root items={items} value={chosen ?? null} disabled={props.disabled}
        isItemEqualToValue={(a, b) => a.value === b.value}
        onValueChange={item => {
          if (!select.current || !item || item.disabled) return;
          setCurrent(item.value);
          select.current.value = item.value;
          select.current.dispatchEvent(new Event('change', { bubbles: true }));
        }}>
        <Combobox.Trigger id={id} ref={trigger} type="button" aria-label={props['aria-label']}
          className={cn(className, 'flex min-w-0 max-w-full items-center justify-between gap-2 text-left disabled:opacity-60')}>
          <span className="truncate">{chosen?.label || 'Select'}</span>
          <ChevronDown className="size-4 shrink-0 text-slate-500" />
        </Combobox.Trigger>
        <Combobox.Portal>
          <Combobox.Positioner sideOffset={4} className="z-[100001]">
            <Combobox.Popup className="flex max-h-[min(20rem,var(--available-height))] w-[max(13rem,var(--anchor-width))] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-xl border bg-popover p-1 text-sm text-popover-foreground shadow-lg">
              <Combobox.Input aria-label="Search options" placeholder="Type to search…" className="w-full shrink-0 border-b px-3 py-2 text-base outline-none sm:text-sm" />
              <Combobox.Empty className="empty:hidden p-3 text-muted-foreground">No matching options</Combobox.Empty>
              <Combobox.List className="min-h-0 overflow-y-auto">
                {(item: Choice, index: number) => (
                  <Combobox.Item key={item.value + ':' + index} value={item} disabled={item.disabled}
                    className="cursor-pointer rounded-md px-3 py-2.5 break-words data-[highlighted]:bg-accent data-[selected]:font-semibold data-[disabled]:opacity-50">
                    {item.label}
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </>
  );
}
