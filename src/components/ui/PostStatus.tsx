import { cn } from '@/lib/utils';

const LABELS: Record<string, string> = { published: 'Publicat', draft: 'Draft', archived: 'Arhivat' };

export function PostStatus({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'inline-block rounded-md border px-2 py-1 text-xs font-semibold',
        status === 'published' && 'border-emerald-700 text-emerald-800 dark:border-emerald-400 dark:text-emerald-300',
        status === 'draft' && 'border-amber-700 text-amber-800 dark:border-amber-400 dark:text-amber-300',
        status !== 'published' && status !== 'draft' && 'border-border text-muted-foreground',
      )}
    >
      {LABELS[status] ?? status}
    </span>
  );
}
