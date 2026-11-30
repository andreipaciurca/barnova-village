import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Status message. Errors use role=alert, success uses role=status (both announced by screen readers). */
export function Notice({
  kind,
  children,
  className,
}: {
  kind: 'success' | 'error' | 'info';
  children: React.ReactNode;
  className?: string;
}) {
  const Icon = kind === 'error' ? AlertCircle : CheckCircle2;
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-md border-2 p-4 text-sm font-medium',
        kind === 'error' && 'border-destructive text-destructive bg-background',
        kind === 'success' && 'border-emerald-700 text-emerald-800 dark:border-emerald-400 dark:text-emerald-300 bg-background',
        kind === 'info' && 'border-border text-foreground bg-muted',
        className,
      )}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}

/** Always-mounted live region so later messages are announced. */
export function LiveRegion({ children }: { children?: React.ReactNode }) {
  return (
    <div aria-live="polite" aria-atomic="true">
      {children}
    </div>
  );
}
