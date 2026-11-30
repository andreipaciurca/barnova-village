import Image from 'next/image';
import { getNewsFeed } from '@/lib/news';
import { getAdministrationData } from '@/lib/administration';
import { getVillageStats } from '@/lib/stats';
import { getFeatureSettings } from '@/lib/public-data';
import { translations } from '@/lib/i18n';
import { Chrome } from '@/components/home/Chrome';
import './home.css';

// Prerendered and refreshed every 5 minutes; the admin toggle revalidates on demand.
export const revalidate = 300;

const CONTACT = {
  address: 'Str. Nicolae Titulescu nr. 10, Bârnova, jud. Iași',
  phone: '+40 232 294 120',
  email: 'contact@primariabarnova.ro',
};

function titleCase(name: string): string {
  return name.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

function formatDate(iso: string): { day: string; year: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { day: '', year: '' };
  return {
    day: d.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' }),
    year: String(d.getFullYear()),
  };
}

export default async function Home() {
  const [news, admin, stats, settings] = await Promise.all([
    getNewsFeed(),
    getAdministrationData(),
    getVillageStats(),
    getFeatureSettings(),
  ]);

  const isSarcastic = settings.sarcastic_mode === true;
  const base = translations.ro;
  const s = isSarcastic ? base.sarcastic : null;
  const t = {
    nav: { ...base.nav, ...s?.nav },
    hero: { ...base.hero, ...s?.hero },
    news: { ...base.news, ...s?.news },
    stats: { ...base.features.stats, ...s?.features.stats },
    services: [
      { ...base.features.digital, ...s?.features.digital },
      { ...base.features.administration, ...s?.features.administration },
      { ...base.features.tourism, ...s?.features.tourism },
      { ...base.features.transparency, ...s?.features.transparency },
    ],
    governance: { ...base.features.governance, ...s?.features.governance },
    archive: { ...base.archive, ...s?.archive },
    footer: base.footer,
  };

  const rail = [
    { id: 'acasa', label: t.nav.home },
    { id: 'cifre', label: 'Cifre' },
    { id: 'servicii', label: t.nav.services },
    { id: 'conducere', label: t.nav.admin },
    { id: 'anunturi', label: t.nav.rumors },
    { id: 'contact', label: t.nav.contact },
  ];

  const parties = new Map<string, string[]>();
  for (const member of admin.councilMembers) {
    parties.set(member.party, [...(parties.get(member.party) ?? []), titleCase(member.name)]);
  }

  const budget = [
    { label: t.stats.investments, value: stats.budget.investments },
    { label: t.stats.salaries, value: stats.budget.salaries },
    { label: t.stats.others, value: stats.budget.others },
  ];

  return (
    <div className="v">
      <div className="atmos" aria-hidden="true"><i /><i /><i /><u /></div>
      <div className="veil top" aria-hidden="true" />
      <div className="veil bottom" aria-hidden="true" />
      <Chrome rail={rail} isSarcastic={isSarcastic} />

      <main>
        <section id="acasa" className="hero">
          <figure className="photo" aria-hidden="true">
            <Image src="/hero.webp" alt="" width={948} height={602} priority sizes="(max-width: 44rem) 100vw, 50vw" />
          </figure>
          <div className="wrap">
            <p className="status">Portal neoficial al comunei, județul Iași</p>
            <h1><span>Comuna</span>Bârnova</h1>
            <p className="tagline">{t.hero.title}</p>
            <p className="summary">{t.hero.subtitle}</p>
            <ul className="links">
              <li><a href="#anunturi">{t.hero.cta_news}</a></li>
              <li><a href="#servicii">{t.hero.cta_services}</a></li>
              <li><a href="#conducere">{t.nav.admin}</a></li>
            </ul>
          </div>
        </section>

        <section id="cifre" className="stage">
          <div className="wrap">
            <h2>{t.stats.title}<small>{t.stats.subtitle}</small></h2>
            <dl className="figs">
              <div className="fig"><dt>{t.stats.population}</dt><dd>{stats.population.toLocaleString('ro-RO')}</dd></div>
              <div className="fig"><dt>{t.stats.area}</dt><dd>{stats.area.toLocaleString('ro-RO')}<small>km²</small></dd></div>
              <div className="fig"><dt>{t.stats.birth_rate}</dt><dd>{stats.birthRate.toLocaleString('ro-RO')}<small>‰</small></dd></div>
              <div className="fig"><dt>Populație activă (15–64 de ani)</dt><dd>{stats.demographics.activePopulation.toLocaleString('ro-RO')}<small>%</small></dd></div>
            </dl>
            <div className="budget">
              <h3>{t.stats.budget_title}</h3>
              <p>Repartizare orientativă, nu o execuție bugetară oficială.</p>
              {budget.map((row) => (
                <div className="bar" key={row.label} style={{ ['--w' as string]: `${row.value}%` }}>
                  <span>{row.label}</span><b>{row.value}%</b><i />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="servicii" className="stage">
          <div className="wrap">
            <h2>Servicii și informații</h2>
            <dl className="lanes">
              {t.services.map((service) => (
                <div className="lane" key={service.title}>
                  <dt>{service.title}</dt>
                  <dd>
                    {service.description}
                    <ul>{service.items.map((item: string) => <li key={item}>{item}</li>)}</ul>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="conducere" className="stage">
          <div className="wrap">
            <h2>{t.governance.title}<small>{t.governance.subtitle}</small></h2>
            <dl className="lead">
              <div><dt>{base.features.governance.mayor}</dt><dd>{titleCase(admin.mayor)}<small>PNL</small></dd></div>
              <div><dt>{base.features.governance.viceMayor}</dt><dd>{titleCase(admin.viceMayor)}<small>PNL</small></dd></div>
            </dl>
            <div className="council">
              <h3>{base.features.governance.council}</h3>
              <dl>
                {[...parties].map(([party, names]) => (
                  <div className="party" key={party}>
                    <dt>{party}</dt>
                    <dd>{names.map((name) => <span key={name}>{name}</span>)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section id="anunturi" className="stage">
          <div className="wrap">
            <h2>{t.news.title}<small>{t.news.subtitle}</small></h2>
            {news.length > 0 ? (
              <ol className="flow">
                {news.slice(0, 5).map((item) => {
                  const date = formatDate(item.pubDate);
                  const external = item.source === 'rss';
                  return (
                    <li className="node" key={item.link}>
                      {date.year && <span className="year" aria-hidden="true">{date.year}</span>}
                      <article className="item">
                        <div className="rh">
                          <h3>
                            <a href={item.link} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{item.title}</a>
                          </h3>
                          <p className="meta"><time dateTime={item.pubDate}>{date.day}</time></p>
                        </div>
                        {item.contentSnippet && <p>{item.contentSnippet}</p>}
                      </article>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="empty">Nu există anunțuri disponibile momentan. Le găsiți pe site-ul primăriei.</p>
            )}
            <p className="more"><a href="https://primariabarnova.ro" target="_blank" rel="noopener noreferrer">{t.news.view_all}</a></p>
          </div>
        </section>

        <section id="contact" className="stage finale">
          <div className="wrap">
            <h2>{base.footer.contact}</h2>
            <a className="mega" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            <p className="now-line">{CONTACT.address}. Telefon: <a href={`tel:${CONTACT.phone.replace(/\s/g, '')}`}>{CONTACT.phone}</a>.</p>
            <ul className="side">
              <li><a href="https://primariabarnova.ro" target="_blank" rel="noopener noreferrer">{t.archive.cta}</a></li>
              <li><a href="https://www.ghiseul.ro" target="_blank" rel="noopener noreferrer">{base.footer.payments}</a></li>
              <li><a href="https://www.facebook.com/primariabirnova" target="_blank" rel="noopener noreferrer">Facebook</a></li>
              <li><a href="https://data.gov.ro" target="_blank" rel="noopener noreferrer">{base.footer.data_gov}</a></li>
            </ul>
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <p>{base.footer.disclaimer}</p>
          <p>{base.footer.created_by} <a href="https://andreipaciurca.github.io">Andrei Alexandru Paciurca</a></p>
        </div>
      </footer>
    </div>
  );
}
