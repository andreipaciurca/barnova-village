'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, ExternalLink, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Notice } from '@/components/ui/Notice';
import { cn } from '@/lib/utils';
import { translations } from '@/lib/i18n';

interface HealthData {
  status: string;
  postsCount?: number;
  timestamp: string;
  version: string;
  uptime?: number;
  memoryUsage?: {
    rss: number;
    heapTotal: number;
    heapUsed: number;
    external: number;
  };
  services?: {
    vercel?: {
      connected: boolean;
      environment: string;
      logsUrl?: string | null;
    };
    supabase?: {
      status: string;
      logsUrl?: string;
    };
  };
  monitoring?: {
    vercelDashboard: string;
    supabaseDashboard: string;
  };
}

const USEFUL_LINKS = [
  { name: 'Data.gov.ro', url: 'https://data.gov.ro', description: 'Portalul de date deschise al României' },
  { name: 'Gov.ro', url: 'https://www.gov.ro', description: 'Guvernul României' },
  { name: 'ANAF', url: 'https://www.anaf.ro', description: 'Agenția Națională de Administrare Fiscală' },
  { name: 'Ghișeul.ro', url: 'https://www.ghiseul.ro', description: 'Plata online a taxelor și impozitelor' },
];

const formatMemory = (bytes: number) => (bytes / 1024 / 1024).toFixed(1) + ' MB';

const formatUptime = (seconds: number) => {
  const days = Math.floor(seconds / (3600 * 24));
  const hours = Math.floor((seconds % (3600 * 24)) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return `${days}z ${hours}o ${mins}m`;
};

function StatusBadge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-sm font-semibold',
        ok
          ? 'border-emerald-700 text-emerald-800 dark:border-emerald-400 dark:text-emerald-300'
          : 'border-destructive text-destructive',
      )}
    >
      {ok ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <XCircle className="h-4 w-4" aria-hidden="true" />}
      {label}
    </span>
  );
}

function ExternalA({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-border p-3 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span>{children}</span>
      <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="sr-only">(se deschide în fereastră nouă)</span>
    </a>
  );
}

export default function HealthPage() {
  const [data, setData] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);
  const t = translations.ro.health;

  useEffect(() => {
    let cancelled = false;
    async function fetchHealth() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch('/api/health', { cache: 'no-store' });
        if (!res.ok) throw new Error('Nu s-a putut comunica cu serverul de diagnoză.');
        const healthData = await res.json();
        if (!cancelled) setData(healthData);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Eroare necunoscută.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchHealth();
    return () => {
      cancelled = true;
    };
  }, [refreshCount]);

  const supabaseOk = data?.services?.supabase?.status === 'connected';
  const vercelOk = data?.services?.vercel?.connected === true;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
      >
        Sari la conținut
      </a>

      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4">
            {t.back}
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="outline" onClick={() => setRefreshCount((c) => c + 1)} disabled={loading} aria-busy={loading} className="gap-2">
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} aria-hidden="true" />
              {t.refresh}
            </Button>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8 focus:outline-none sm:px-6">
        <h1 className="mb-1 text-3xl font-bold tracking-tight">{t.title}</h1>
        <p className="mb-6 text-muted-foreground">
          {t.subtitle}
          {data?.version ? ` · v${data.version}` : ''}
        </p>

        <div aria-live="polite" className="mb-6">
          {loading && !data ? <p className="font-semibold text-muted-foreground">Se verifică serviciile...</p> : null}
          {error ? <Notice kind="error">{error}</Notice> : null}
        </div>

        <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card>
            <CardHeader><h2 className="text-sm font-semibold text-muted-foreground">Stare generală</h2></CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{data ? (data.status === 'UP' ? 'Funcționează' : 'Probleme') : '—'}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {data?.timestamp ? `Verificat la ${new Date(data.timestamp).toLocaleString('ro-RO')}` : ''}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><h2 className="text-sm font-semibold text-muted-foreground">Articole publicate</h2></CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{data?.postsCount !== undefined ? data.postsCount : '—'}</p>
              <p className="mt-1 text-sm text-muted-foreground">Din baza de date, în timp real.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><h2 className="text-sm font-semibold text-muted-foreground">{t.services.title}</h2></CardHeader>
            <CardContent>
              <ul className="space-y-3">
                <li className="flex items-center justify-between gap-3">
                  <span>
                    <span className="block font-semibold">Vercel</span>
                    <span className="block text-sm text-muted-foreground">{data?.services?.vercel?.environment || 'Local'}</span>
                  </span>
                  <StatusBadge ok={vercelOk} label={vercelOk ? t.services.connected : t.services.disconnected} />
                </li>
                <li className="flex items-center justify-between gap-3">
                  <span>
                    <span className="block font-semibold">Supabase</span>
                    <span className="block text-sm text-muted-foreground">PostgreSQL</span>
                  </span>
                  <StatusBadge ok={supabaseOk} label={supabaseOk ? t.services.connected : t.services.disconnected} />
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {data?.uptime !== undefined || data?.memoryUsage || data?.monitoring ? (
          <section aria-labelledby="diag" className="mb-8">
            <h2 id="diag" className="mb-3 text-xl font-bold">Diagnoză pentru administratori</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Card>
                <CardHeader><h3 className="text-sm font-semibold text-muted-foreground">{t.uptime}</h3></CardHeader>
                <CardContent><p className="text-3xl font-bold">{data?.uptime !== undefined ? formatUptime(data.uptime) : '—'}</p></CardContent>
              </Card>
              <Card>
                <CardHeader><h3 className="text-sm font-semibold text-muted-foreground">{t.memory}</h3></CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{data?.memoryUsage ? formatMemory(data.memoryUsage.rss) : '—'}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Heap: {data?.memoryUsage ? `${formatMemory(data.memoryUsage.heapUsed)} / ${formatMemory(data.memoryUsage.heapTotal)}` : '—'}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><h3 className="text-sm font-semibold text-muted-foreground">Instrumente de monitorizare</h3></CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {data?.monitoring?.vercelDashboard ? (
                      <li><ExternalA href={data.monitoring.vercelDashboard}><span className="font-semibold">Vercel</span> · implementări și log-uri</ExternalA></li>
                    ) : null}
                    {data?.monitoring?.supabaseDashboard ? (
                      <li><ExternalA href={data.monitoring.supabaseDashboard}><span className="font-semibold">Supabase</span> · autentificare și bază de date</ExternalA></li>
                    ) : null}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </section>
        ) : null}

        <div className="grid grid-cols-1 gap-6">
          <section aria-labelledby="links">
            <h2 id="links" className="mb-3 text-xl font-bold">Link-uri utile</h2>
            <ul className="space-y-3">
              {USEFUL_LINKS.map((link) => (
                <li key={link.name}>
                  <ExternalA href={link.url}>
                    <span className="block font-semibold">{link.name}</span>
                    <span className="block text-sm text-muted-foreground">{link.description}</span>
                  </ExternalA>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <p className="mt-8 text-sm text-muted-foreground">
          Datele sunt reîmprospătate la fiecare încărcare a paginii sau la apăsarea butonului „{t.refresh}”.
        </p>
      </main>
    </div>
  );
}
