'use client';

import layout from "./CustomerLayout.module.css";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const actions: Record<string, string> = {
  Refresh: 'Reload the latest data',
  Export: 'Export the current records',
  'Export CSV': 'Download records as a CSV file',
  'Upload Document': 'Attach a document to a customer account',
  'Download Reports': 'Download reports for this customer',
  Filter: 'Filter the displayed records',
  Filters: 'Choose which records to display',
  Reset: 'Restore the default filters',
  Apply: 'Apply the selected filters',
  Previous: 'Go to the previous page',
  Next: 'Go to the next page',
  'Request Additional Licenses': 'Add user seats to a subscription',
  'Request Additional Storage': 'Request more cloud storage for a customer',
  'Schedule Renewal': 'Set a renewal date for a subscription',
  'Request Addon Subscription': 'Request an add-on for an existing subscription',
  'Submit Cancellation': 'Start a plan cancellation request',
  'Add Customer': 'Create a customer account',
  'Back to Customer List': 'Return to Customer Master',
  'Manage User Licenses': 'Review or change the number of licensed users',
  'Change Plan': 'Choose a different subscription plan',
  'SLA & Governance': 'Service level agreement and account policies',
};

function getHint(target: EventTarget | null) {
  if (!(target instanceof Element) || target.closest('[data-slot="tooltip-trigger"]')) return;
  const clipped = target.closest<HTMLElement>('.truncate, [class*="line-clamp-"]');
  if (clipped && !clipped.closest("[data-customer-tip]") && !clipped.title && (clipped.scrollWidth > clipped.clientWidth || clipped.scrollHeight > clipped.clientHeight)) {
    return { anchor: clipped, text: clipped.textContent?.trim() };
  }
  const anchor = target.closest<HTMLElement>('[data-customer-tip], button, a[href], [role="button"]');
  if (!anchor) return;
  const label = anchor.textContent?.trim() || '';
  const text = anchor.dataset.customerTip || anchor.getAttribute('aria-label') ||
    (Object.prototype.hasOwnProperty.call(actions, label) ? actions[label] : undefined);
  if (text && !anchor.title) return { anchor, text };
}

export default function CustomerTooltips({ children }: { children: ReactNode }) {
  const [hint, setHint] = useState<ReturnType<typeof getHint>>();
  const popup = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function hide() {
    clearTimeout(timer.current);
    setHint(undefined);
  }

  function show(target: EventTarget | null, delay: number) {
    const next = getHint(target);
    if (next && next.anchor === hint?.anchor) return;
    hide();
    if (next?.text) timer.current = setTimeout(() => {
      if (next.anchor.isConnected) setHint(next);
    }, delay);
  }

  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') hide(); };
    window.addEventListener('keydown', escape);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener('keydown', escape);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, []);

  useLayoutEffect(() => {
    const tip = popup.current;
    if (!hint || !tip) return;
    const rect = hint.anchor.getBoundingClientRect();
    const left = rect.left + (rect.width - tip.offsetWidth) / 2;
    tip.style.left = Math.max(8, Math.min(left, window.innerWidth - tip.offsetWidth - 8)) + 'px';
    const above = rect.top - tip.offsetHeight - 8;
    tip.style.top = (above >= 8 ? above : rect.bottom + 8) + 'px';
  }, [hint]);

  return (
    <div className={layout.scope}
      onPointerOver={event => { if (event.pointerType !== 'touch') show(event.target, 350); }}
      onPointerOut={event => {
        if (getHint(event.target)?.anchor !== getHint(event.relatedTarget)?.anchor) hide();
      }}
      onFocus={event => show(event.target, 0)}
      onBlur={hide} onClickCapture={hide}>
      {children}
      {hint && createPortal(
        <div ref={popup} role="tooltip" className="pointer-events-none fixed z-[100000] max-w-[min(20rem,90vw)] whitespace-pre-line break-words rounded-md bg-slate-900 px-3 py-1.5 text-xs leading-5 text-white shadow-lg print:hidden">
          {hint.text}
        </div>, document.body
      )}
    </div>
  );
}
