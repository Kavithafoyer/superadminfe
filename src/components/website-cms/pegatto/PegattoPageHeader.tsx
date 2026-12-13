'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export interface PegattoBreadcrumbItem {
  label: string;
  href?: string;
}

export interface PegattoPageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs: PegattoBreadcrumbItem[];
  badge?: string;
  actions?: React.ReactNode;
}

/** Shared Pegatto CMS header with semantic breadcrumbs, title, optional badge, and action slot. */
export function PegattoPageHeader({
  title,
  description,
  breadcrumbs,
  badge,
  actions,
}: PegattoPageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-2">
        {breadcrumbs.length > 0 ? (
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <li
                    key={`${crumb.label}-${index}`}
                    className="inline-flex items-center gap-1.5"
                  >
                    {index > 0 ? (
                      <ChevronRight
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-muted-foreground/70"
                      />
                    ) : null}
                    {crumb.href && !isLast ? (
                      <Link
                        href={crumb.href}
                        className="transition-colors hover:text-foreground"
                      >
                        {crumb.label}
                      </Link>
                    ) : crumb.href ? (
                      <Link
                        href={crumb.href}
                        aria-current={isLast ? 'page' : undefined}
                        className="font-medium text-foreground transition-colors hover:text-primary"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        aria-current={isLast ? 'page' : undefined}
                        className={isLast ? 'font-medium text-foreground' : undefined}
                      >
                        {crumb.label}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : null}

        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          {badge ? (
            <Badge variant="secondary" className="font-mono text-xs">
              {badge}
            </Badge>
          ) : null}
        </div>

        {description ? (
          <p className="max-w-3xl text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>

      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}
