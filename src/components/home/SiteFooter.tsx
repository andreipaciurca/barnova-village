import { CONTACT } from '@/lib/site';
import { translations } from '@/lib/i18n';

export function SiteFooter() {
  const f = translations.ro.footer;
  return (
    <footer className="foot">
      <div className="wrap">
        <p><strong>Comuna Bârnova, județul Iași.</strong> {f.disclaimer}</p>
        <p>Informații oficiale: <a href={CONTACT.officialSite} target="_blank" rel="noopener noreferrer">primariabarnova.ro</a>. Date deschise: <a href="https://data.gov.ro" target="_blank" rel="noopener noreferrer">data.gov.ro</a>.</p>
        <p>{f.created_by} <a href="https://andreipaciurca.github.io">Andrei Alexandru Paciurca</a>.</p>
      </div>
    </footer>
  );
}
