import React from 'react';
import Link from 'next/link';
import { FileText, LayoutDashboard, LogOut, Settings, Users as UsersIcon } from 'lucide-react';
import { translations } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { ThemeToggle } from './ThemeToggle';

export type AdminSection = 'dashboard' | 'posts' | 'users' | 'settings';

const ITEMS: { key: AdminSection; href: string; icon: typeof Settings }[] = [
  { key: 'dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { key: 'posts', href: '/admin/posts', icon: FileText },
  { key: 'users', href: '/admin/users', icon: UsersIcon },
  { key: 'settings', href: '/admin/settings', icon: Settings },
];

/** Shared admin frame: skip link, navigation landmark, main landmark. No data fetching, usable from server and client pages. */
export function AdminShell({
  active,
  email,
  children,
}: {
  active: AdminSection;
  email?: string | null;
  children: React.ReactNode;
}) {
  const navT = translations.ro.admin.dashboard.sidebar;

  return (
    <div className="min-h-screen bg-background text-foreground lg:flex">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
      >
        Sari la conținut
      </a>

      <aside className="flex flex-col gap-4 border-b border-border bg-card p-4 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:gap-6 lg:border-b-0 lg:border-r lg:p-6">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-11 w-11 items-center justify-center rounded-md bg-primary text-xl font-bold text-primary-foreground"
          >
            B
          </div>
          <div>
            <p className="text-base font-bold leading-tight">Administrare</p>
            <p className="text-sm text-muted-foreground">Comuna Bârnova</p>
          </div>
        </div>

        <nav aria-label="Administrare" className="flex flex-wrap gap-1 lg:flex-1 lg:flex-col">
          {ITEMS.map(({ key, href, icon: Icon }) => (
            <Link
              key={key}
              href={href}
              aria-current={active === key ? 'page' : undefined}
              className={cn(
                'flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                active === key
                  ? 'bg-primary text-primary-foreground'
                  : 'text-foreground hover:bg-muted',
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {navT[key]}
            </Link>
          ))}
        </nav>

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4 lg:flex-col lg:items-stretch">
          {email ? <p className="truncate text-sm text-muted-foreground" title={email}>{email}</p> : null}
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-input bg-background px-4 text-sm font-semibold text-foreground ring-offset-background hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                {navT.logout}
              </button>
            </form>
          </div>
        </div>
      </aside>

      <main id="main" tabIndex={-1} className="min-w-0 flex-1 p-4 sm:p-6 lg:p-10 focus:outline-none">
        {children}
      </main>
    </div>
  );
}
