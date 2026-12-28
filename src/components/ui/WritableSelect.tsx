'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface WritableSelectOption {
  value: string;
  label: string;
}

interface WritableSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: (string | WritableSelectOption)[];
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  allowCustom?: boolean;
  disabled?: boolean;
  required?: boolean;
  pattern?: string;
  'aria-label'?: string;
}

/**
 * Writable dropdown (combobox) that lets users either pick from the dropdown list
 * or type/write a custom value directly.
 */
export function WritableSelect({
  id,
  value,
  onChange,
  options,
  placeholder = 'Select or type...',
  className,
  inputClassName,
  allowCustom = true,
  disabled = false,
  required,
  pattern,
  'aria-label': ariaLabel,
}: WritableSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const normalized = useMemo<WritableSelectOption[]>(
    () =>
      options.map((o) =>
        typeof o === 'string' ? { value: o, label: o } : o
      ),
    [options]
  );

  const selectedLabel = useMemo(() => {
    const found = normalized.find((o) => o.value === value);
    return found ? found.label : value;
  }, [normalized, value]);

  const [text, setText] = useState(selectedLabel);

  useEffect(() => {
    setText(selectedLabel);
  }, [selectedLabel]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = text.trim().toLowerCase();
    if (!q || q === selectedLabel.trim().toLowerCase()) return normalized;
    return normalized.filter(
      (o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q)
    );
  }, [normalized, text, selectedLabel]);

  const handleInputChange = (next: string) => {
    setText(next);
    setOpen(true);
    if (!next) {
      onChange('');
      return;
    }
    const exact = normalized.find(
      (o) => o.label.toLowerCase() === next.trim().toLowerCase() || o.value === next
    );
    if (exact) {
      onChange(exact.value);
    } else if (allowCustom) {
      onChange(next);
    }
  };

  const handleSelect = (opt: WritableSelectOption) => {
    setText(opt.label);
    onChange(opt.value);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        value={text}
        disabled={disabled}
        required={required}
        pattern={pattern}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onFocus={() => setOpen(true)}
        onChange={(e) => handleInputChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
          if (e.key === 'Enter' && open && filtered.length > 0) {
            e.preventDefault();
            handleSelect(filtered[0]);
          }
        }}
        className={cn(
          'h-9 w-full rounded-lg border border-border bg-background pl-3 pr-8 text-xs text-foreground focus:border-[#6222cc] focus:outline-none',
          inputClassName
        )}
      />
      <button
        type="button"
        tabIndex={-1}
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        aria-label="Toggle options"
      >
        <ChevronDown className="h-3.5 w-3.5" />
      </button>

      {open && !disabled && (
        <div className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-border bg-popover p-1 text-xs shadow-lg">
          {filtered.length === 0 ? (
            <div className="px-2.5 py-2 text-muted-foreground">
              {allowCustom && text.trim()
                ? `Using custom value: "${text.trim()}"`
                : 'No matching options'}
            </div>
          ) : (
            filtered.map((opt) => (
              <button
                key={`${opt.value}-${opt.label}`}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(opt);
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left hover:bg-muted',
                  opt.value === value && 'bg-purple-50 font-semibold text-[#6222cc] dark:bg-purple-950/40'
                )}
              >
                <span className="truncate">{opt.label}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
