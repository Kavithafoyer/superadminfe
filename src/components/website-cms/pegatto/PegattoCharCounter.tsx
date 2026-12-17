'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface PegattoCharCounterProps {
  current: number;
  max: number;
  className?: string;
}

/** Displays a live `current / max` character counter with warning (>= 85%) and error (> 100%) states. */
export function PegattoCharCounter({
  current,
  max,
  className,
}: PegattoCharCounterProps) {
  const isOver = current > max;
  const isWarning = !isOver && max > 0 && current >= 0.85 * max;

  return (
    <span
      className={cn(
        'font-mono text-xs tabular-nums',
        isOver
          ? 'font-medium text-destructive'
          : isWarning
            ? 'text-amber-600 dark:text-amber-400'
            : 'text-muted-foreground',
        className,
      )}
    >
      {current} / {max}
    </span>
  );
}
