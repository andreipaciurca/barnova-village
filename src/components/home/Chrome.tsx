'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { Moon, Sun, Laugh } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export interface RailItem {
  id: string;
  label: string;
}

interface ChromeProps {
  rail: RailItem[];
  isSarcastic: boolean;
}

/** Everything interactive on the home page: brand (5 clicks opens admin), rail, theme orb, admin-only mode toggle. */
export function Chrome({ rail, isSarcastic }: ChromeProps) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [active, setActive] = useState(0);
  const clicks = useRef(0);
  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMounted(true);
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => setIsAdmin(Boolean(data.session))).catch(() => undefined);
  }, []);

  // Rail: the last section whose top has passed 40% of the viewport height is active.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      let current = 0;
      rail.forEach((item, i) => {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= line) current = i;
      });
      setActive(current);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [rail]);

  // Light that follows the pointer.
  useEffect(() => {
    let frame = 0;
    const root = document.documentElement;
    const move = (event: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        root.style.setProperty('--px', `${event.clientX}px`);
        root.style.setProperty('--py', `${event.clientY}px`);
      });
    };
    document.addEventListener('pointermove', move, { passive: true });
    return () => document.removeEventListener('pointermove', move);
  }, []);

  const onBrand = async () => {
    clicks.current += 1;
    if (clickTimer.current) clearTimeout(clickTimer.current);
    clickTimer.current = setTimeout(() => { clicks.current = 0; }, 3000);
    if (clicks.current < 5) return;
    clicks.current = 0;
    const { data } = await createClient().auth.getSession();
    router.push(data.session ? '/admin/dashboard' : '/admin/login');
  };

  const toggleTheme = (event: React.MouseEvent) => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    const apply = () => {
      document.documentElement.classList.toggle('dark', next === 'dark');
      setTheme(next);
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (!doc.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply();
      return;
    }
    const { clientX: x, clientY: y } = event;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    doc.startViewTransition(apply).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 600, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    }).catch(() => undefined);
  };

  const toggleMode = async () => {
    const response = await fetch('/api/v1/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'sarcastic_mode', value: !isSarcastic }),
    });
    if (response.ok) router.refresh();
  };

  return (
    <>
      <button type="button" className="brand" onClick={onBrand} aria-label="Comuna Bârnova">
        <b aria-hidden="true">B</b>
        <span>Bârnova</span>
      </button>

      <nav className="rail" aria-label="Secțiuni">
        {rail.map((item, i) => (
          <a key={item.id} href={`#${item.id}`} className={i === active ? 'on' : undefined} aria-current={i === active ? 'location' : undefined}>
            <span>{item.label}</span>
            <b />
          </a>
        ))}
      </nav>

      <div className="tools">
        {isAdmin && (
          <button type="button" onClick={toggleMode} aria-label={isSarcastic ? 'Dezactivează modul sarcastic' : 'Activează modul sarcastic'} aria-pressed={isSarcastic}>
            <Laugh size={18} />
          </button>
        )}
        <button type="button" className="orb" onClick={toggleTheme} aria-label="Schimbă tema">
          {mounted && resolvedTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </>
  );
}
