'use client';

import React, { useEffect, useState } from 'react';
import { translations } from '@/lib/i18n';

/** Page h1. Renders the neutral title until mounted so server and client markup match. */
export function DynamicGreeting() {
  const t = translations.ro.admin.dashboard;
  const [greeting, setGreeting] = useState<string>(t.title);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) setGreeting(t.greeting_morning);
    else if (hour >= 12 && hour < 18) setGreeting(t.greeting_day);
    else setGreeting(t.greeting_evening);
  }, [t]);

  return <h1 className="mb-1 text-3xl font-bold tracking-tight">{greeting}</h1>;
}
