'use client';

import React from 'react';
import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const DUMMY_DOMAINS = new Set([
  'example.com', 'example.org', 'example.net', 'test.com', 'dummy.com',
  'fake.com', 'sample.com', 'invalid', 'localhost', 'localdomain', 'nomail.com',
  'mailinator.com', 'yopmail.com', 'tempmail.com', '10minutemail.com',
  'guerrillamail.com', 'sharklasers.com', 'trashmail.com', 'throwawaymail.com',
  'getnada.com', 'temp-mail.org', 'dispostable.com', 'maildrop.cc',
]);

const DUMMY_LOCALS = new Set([
  'test', 'dummy', 'fake', 'asdf', 'qwerty', 'sample', 'noreply', 'no-reply',
  'abc', '123', '1234', '12345', 'none', 'null', 'na',
]);

export function checkRecipientEmail(email: string): string | null {
  const addr = email.trim().toLowerCase();
  if (!addr || addr.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(addr)) {
    return 'Invalid email format';
  }
  const [local, domain] = addr.split('@');
  if (local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..') ||
      !/^[a-z0-9.!#$%&'*+/=?^_{}|~\x60-]+$/i.test(local) ||
      domain.split('.').some(part => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))) {
    return 'Invalid email format';
  }
  if (DUMMY_DOMAINS.has(domain) || domain.endsWith('.invalid') || domain.endsWith('.local') || domain.endsWith('.test')) {
    return `Dummy or disposable domain "${domain}" is not allowed`;
  }
  if (DUMMY_LOCALS.has(local)) {
    return `Placeholder address "${addr}" is not allowed`;
  }
  return null;
}

export function ManualEmailInput({ value, onChange, onAdd, disabled }: {
  value: string;
  onChange: (text: string) => void;
  onAdd: () => void;
  disabled: boolean;
}) {
  return <div className="flex items-center gap-2">
    <div className="relative min-w-0 flex-1">
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
      <Input type="search" autoComplete="off" aria-label="Search recipients or enter email"
        placeholder="Search or enter email" value={value} disabled={disabled}
        onChange={event => onChange(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            event.preventDefault();
            if (value.trim()) onAdd();
          }
        }}
        className="h-9 bg-white pl-9 text-sm focus-visible:border-[#6222cc] focus-visible:ring-purple-100" />
    </div>
    <Button type="button" variant="outline" disabled={disabled || !value.trim()} onClick={onAdd}
      className="h-9 shrink-0 border-purple-200 bg-white text-[#6222cc] hover:bg-purple-50 hover:text-[#521cb0]">
      <Plus aria-hidden /> Add
    </Button>
  </div>;
}
