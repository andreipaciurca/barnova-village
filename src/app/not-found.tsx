import Link from 'next/link';
import { SiteHeader } from '@/components/home/SiteHeader';
import { SiteFooter } from '@/components/home/SiteFooter';
import { getCopy, navItems } from '@/lib/site';

export default function NotFound() {
  return (
    <div className="site">
      <SiteHeader items={navItems(getCopy(false))} isSarcastic={false} />
      <main id="continut" className="lost">
        <p className="code">Eroare 404</p>
        <h1>Pagina nu a fost găsită</h1>
        <p>Adresa poate fi greșită sau anunțul a fost retras. Porniți de la pagina principală.</p>
        <p><Link className="button" href="/">Înapoi la pagina principală</Link></p>
      </main>
      <SiteFooter />
    </div>
  );
}
