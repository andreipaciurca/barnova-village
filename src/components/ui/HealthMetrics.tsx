'use client';

import React, { useEffect, useState } from 'react';
import { translations } from '@/lib/i18n';
import { Activity, FileText } from 'lucide-react';
import { Card } from './Card';

interface HealthSummary {
  status?: string;
  postsCount?: number;
}

export function HealthMetrics() {
  const [data, setData] = useState<HealthSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const t = translations.ro.admin.dashboard.stats;

  useEffect(() => {
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      })
      .then(setData)
      .catch(() => setFailed(true));
  }, []);

  const up = data?.status === 'UP';

  return (
    <section aria-label="Stare sistem" className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Card className="p-5">
        <div className="flex items-center gap-4">
          <FileText className="h-6 w-6 text-primary" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-muted-foreground">{t.active_posts}</p>
            <p className="text-3xl font-bold">{data?.postsCount ?? (failed ? '—' : '…')}</p>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-center gap-4">
          <Activity className="h-6 w-6 text-primary" aria-hidden="true" />
          <div aria-live="polite">
            <p className="text-sm font-semibold text-muted-foreground">{t.system_health}</p>
            <p className="text-3xl font-bold">{data ? (up ? t.status_active : t.status_inactive) : failed ? t.status_inactive : '…'}</p>
          </div>
        </div>
      </Card>
    </section>
  );
}
