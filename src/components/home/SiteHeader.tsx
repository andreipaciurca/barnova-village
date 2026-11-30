'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { Menu, Moon, Sun, Laugh, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export interface NavItem { id: string; label: string }

interface Props {
  items: NavItem[];
  isSarcastic: boolean;
}

/** Notice bar, sticky header with visible navigation, theme switch, and the admin-only mode toggle. */
export function SiteHeader({ items, isSarcastic }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const onHome = pathname === '/';
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const clicks = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMounted(true);
    const supabase = createClient();
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!data.session) return;
        // Same check the server uses: the admins table, via is_admin().
        const { data: ok } = await (supabase as any).rpc('is_admin');
        setAdmin(ok === true);
      } catch { /* not signed in */ }
    })();
  }, []);

  // Mark the section being read. Purely informational: nothing on the page changes with scroll.
  useEffect(() => {
    if (!onHome) { setActive(null); return; }
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.35;
      let current: string | null = null;
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= line) current = item.id;
      }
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
  }, [items, onHome]);

  const onBrand = async (event: React.MouseEvent) => {
    clicks.current += 1;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { clicks.current = 0; }, 3000);
    if (clicks.current >= 5) {
      event.preventDefault();
      clicks.current = 0;
      const { data } = await createClient().auth.getSession();
      router.push(data.session ? '/admin/dashboard' : '/admin/login');
    }
  };

  // Escape closes the mobile menu and returns focus to its button.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); menuBtn.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const toggleTheme = () => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');

  const toggleMode = async () => {
    const response = await fetch('/api/v1/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'sarcastic_mode', value: !isSarcastic }),
    });
    if (response.ok) router.refresh();
  };

  const dark = mounted && resolvedTheme === 'dark';

  return (
    <>
      <a className="skip" href="#continut">Sari la conținut</a>
      <div className="notice" role="region" aria-label="Portal neoficial">
        <div className="wrap">
          Portal neoficial, creat independent. Site-ul oficial al primăriei este{' '}
          <a href="https://primariabarnova.ro" target="_blank" rel="noopener noreferrer">primariabarnova.ro</a>.
        </div>
      </div>
      <header className="head">
        <div className="wrap">
          <Link href="/" className="brand" onClick={onBrand} aria-label="Comuna Bârnova, pagina principală">
            <b aria-hidden="true">B</b>
            <span>Comuna Bârnova<small>Județul Iași</small></span>
          </Link>
          <nav className={open ? 'nav open' : 'nav'} aria-label="Principal" id="meniu">
            {items.map((item) => (
              <a key={item.id} href={`/#${item.id}`} aria-current={active === item.id ? 'location' : undefined} onClick={() => setOpen(false)}>
                {item.label}
              </a>
            ))}
          </nav>
          <div className="tools">
            {admin && (
              <button type="button" className="btn-icon" onClick={toggleMode} aria-pressed={isSarcastic} aria-label="Mod sarcastic" title="Mod sarcastic">
                <Laugh size={20} />
              </button>
            )}
            <button type="button" className="btn-icon" onClick={toggleTheme} aria-label={dark ? 'Folosește tema luminoasă' : 'Folosește tema întunecată'}>
              {dark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button type="button" ref={menuBtn} className="btn-icon menu-btn" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="meniu" aria-label={open ? 'Închide meniul' : 'Deschide meniul'}>
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
