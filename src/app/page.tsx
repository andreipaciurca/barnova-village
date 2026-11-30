import Image from 'next/image';
import { getNewsFeed } from '@/lib/news';
import { getAdministrationData } from '@/lib/administration';
import { getVillageStats } from '@/lib/stats';
import { getFeatureSettings } from '@/lib/public-data';
import { CONTACT, getCopy, navItems } from '@/lib/site';
import { SiteHeader } from '@/components/home/SiteHeader';
import { SiteFooter } from '@/components/home/SiteFooter';
import { VillageMap } from '@/components/home/VillageMap';

// Prerendered and refreshed every 5 minutes; the admin toggle revalidates on demand.
export const revalidate = 300;

function titleCase(name: string): string {
  return name.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default async function Home() {
  const [news, admin, stats, settings] = await Promise.all([
    getNewsFeed(),
    getAdministrationData(),
    getVillageStats(),
    getFeatureSettings(),
  ]);

  const isSarcastic = settings.sarcastic_mode === true;
  const t = getCopy(isSarcastic);

  const parties = new Map<string, string[]>();
  for (const member of admin.councilMembers) {
    parties.set(member.party, [...(parties.get(member.party) ?? []), titleCase(member.name)]);
  }


  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: 'Comuna Bârnova, portal neoficial',
        inLanguage: 'ro',
        description: 'Portal neoficial, creat independent. Nu este site-ul oficial al primăriei.',
      },
      {
        '@type': 'GovernmentOrganization',
        name: 'Primăria Comunei Bârnova',
        description: 'Autoritatea publică locală a comunei Bârnova, județul Iași. Acest portal este neoficial; site-ul oficial este primariabarnova.ro.',
        url: CONTACT.officialSite,
        telephone: CONTACT.phone,
        email: CONTACT.email,
        address: { '@type': 'PostalAddress', streetAddress: 'Str. Nicolae Titulescu nr. 10', addressLocality: 'Bârnova', addressRegion: 'Iași', addressCountry: 'RO' },
      },
    ],
  };

  const budget = [
    { label: t.stats.investments, value: stats.budget.investments },
    { label: t.stats.salaries, value: stats.budget.salaries },
    { label: t.stats.others, value: stats.budget.others },
  ];

  const quick = [
    { title: 'Plăți online', text: 'Taxe și impozite locale, prin Ghișeul.ro', href: 'https://www.ghiseul.ro', external: true },
    { title: 'Formulare și documente', text: 'Cereri tip și documente, pe site-ul primăriei', href: CONTACT.officialSite, external: true },
    { title: t.nav.rumors, text: 'Ultimele anunțuri de la primărie', href: '#anunturi', external: false },
    { title: t.nav.contact, text: 'Adresă, telefon și e-mail', href: '#contact', external: false },
  ];

  return (
    <div className="site">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <SiteHeader items={navItems(t)} isSarcastic={isSarcastic} />

      <main id="continut">
        <section className="hero" aria-labelledby="titlu">
          <div className="wrap">
            <div>
              <p className="kicker">Județul Iași</p>
              <h1 id="titlu">Comuna Bârnova</h1>
              <p className="tagline">{t.hero.title}</p>
              <p className="summary">{t.hero.subtitle}</p>
              <ul className="cta">
                <li><a className="button" href="#anunturi">{t.hero.cta_news}</a></li>
                <li><a className="button ghost" href="#servicii">{t.hero.cta_services}</a></li>
              </ul>
            </div>
            <figure className="photo">
              <Image src="/hero.webp" alt="Clădirea primăriei Bârnova, văzută printre copaci" width={800} height={508} priority sizes="(max-width: 52rem) 100vw, 40vw" />
              <figcaption>Sediul primăriei, în ilustrare stilizată.</figcaption>
            </figure>
          </div>
        </section>

        <section className="section" aria-labelledby="rapide">
          <div className="wrap">
            <h2 id="rapide">Ce doriți să faceți?</h2>
            <p className="lede">Cele mai căutate lucruri, la un click distanță.</p>
            <ul className="quick">
              {quick.map((q) => (
                <li key={q.title}>
                  <a href={q.href} {...(q.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                    <strong>{q.title}</strong>
                    <span>{q.text}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="anunturi" className="section" aria-labelledby="h-anunturi">
          <div className="wrap">
            <h2 id="h-anunturi">{t.news.title}</h2>
            <p className="lede">{t.news.subtitle}</p>
            {news.length > 0 ? (
              <ol className="news">
                {news.slice(0, 5).map((item) => (
                  <li key={item.link}>
                    <time dateTime={item.pubDate}>{formatDate(item.pubDate)}</time>
                    <div>
                      <h3>
                        <a href={item.link} {...(item.source === 'rss' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{item.title}</a>
                      </h3>
                      {item.contentSnippet && <p>{item.contentSnippet}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="empty">Nu există anunțuri disponibile momentan. Le găsiți pe site-ul primăriei.</p>
            )}
            <p className="more"><a href={CONTACT.officialSite} target="_blank" rel="noopener noreferrer">{t.news.view_all}</a></p>
          </div>
        </section>

        <section id="servicii" className="section" aria-labelledby="h-servicii">
          <div className="wrap">
            <h2 id="h-servicii">Servicii și informații</h2>
            <p className="lede">Ce găsiți și unde.</p>
            <dl className="services">
              {t.services.map((service) => (
                <div key={service.title}>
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

        <section id="comuna" className="section" aria-labelledby="h-comuna">
          <div className="wrap">
            <h2 id="h-comuna">Satele comunei și scurt istoric</h2>
            <p className="lede">Comuna Bârnova are șase sate, la sud de municipiul Iași.</p>
            <VillageMap />
            <div className="history">
              <h3>Pe scurt</h3>
              <ul>
                <li>În trecut, comuna se numea Buciumi. La sfârșitul secolului al XIX-lea avea 2.287 de locuitori, două mănăstiri, patru biserici și trei școli.</li>
                <li>Mănăstirea Bârnova a fost ctitorită de domnitorul Miron Barnovschi-Movilă. Biserica „Sfântul Gheorghe” datează din 1626–1629. În curtea mănăstirii crește un tei de aproximativ 660 de ani, ales „Arborele Anului” în 2011.</li>
                <li>După al Doilea Război Mondial, comuna a primit numele Bârnova, iar satul Bucium a fost inclus în Iași.</li>
                <li>În 1968, Bârnova a devenit comună suburbană a Iașului, cu componența de azi. Din 1989 este subordonată direct județului Iași.</li>
              </ul>
              <p className="note">Sursa: Wikipedia, articolele despre comuna și Mănăstirea Bârnova.</p>
            </div>
          </div>
        </section>

        <section id="conducere" className="section" aria-labelledby="h-conducere">
          <div className="wrap">
            <h2 id="h-conducere">{t.governance.title}</h2>
            <p className="lede">{t.governance.subtitle}</p>
            <dl className="lead">
              <div><dt>{t.base.features.governance.mayor}</dt><dd>{titleCase(admin.mayor)}{admin.mayorParty && <small>{admin.mayorParty}</small>}</dd></div>
              <div><dt>{t.base.features.governance.viceMayor}</dt><dd>{titleCase(admin.viceMayor)}{admin.viceMayorParty && <small>{admin.viceMayorParty}</small>}</dd></div>
            </dl>
            <div className="council">
              <h3>{t.base.features.governance.council}</h3>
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

        <section id="cifre" className="section" aria-labelledby="h-cifre">
          <div className="wrap">
            <h2 id="h-cifre">{t.stats.title}</h2>
            <p className="lede">{t.stats.subtitle}</p>
            <dl className="figs">
              <div className="fig"><dt>{t.stats.population}</dt><dd>{stats.population.toLocaleString('ro-RO')}</dd></div>
              <div className="fig"><dt>{t.stats.area}</dt><dd>{stats.area.toLocaleString('ro-RO')}<small>km²</small></dd></div>
              <div className="fig"><dt>{t.stats.birth_rate}</dt><dd>{stats.birthRate.toLocaleString('ro-RO')}<small>‰</small></dd></div>
              <div className="fig"><dt>Populație activă (15–64 de ani)</dt><dd>{stats.demographics.activePopulation.toLocaleString('ro-RO')}<small>%</small></dd></div>
            </dl>
            <div className="budget">
              <h3>{t.stats.budget_title}</h3>
              <p className="note">Repartizare orientativă, nu o execuție bugetară oficială.</p>
              {budget.map((row) => (
                <div className="bar" key={row.label} style={{ ['--w' as string]: `${row.value}%` }}>
                  <span>{row.label}</span><b>{row.value}%</b><i />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="contact" className="section" aria-labelledby="h-contact">
          <div className="wrap">
            <h2 id="h-contact">{t.base.footer.contact}</h2>
            <p className="lede">Pentru programul de lucru și audiențe, consultați site-ul oficial al primăriei.</p>
            <dl className="contact">
              <div><dt>Adresă</dt><dd>{CONTACT.address}</dd></div>
              <div><dt>Telefon</dt><dd><a href={`tel:${CONTACT.phone.replace(/\s/g, '')}`}>{CONTACT.phone}</a></dd></div>
              <div><dt>E-mail</dt><dd><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></dd></div>
              <div><dt>Site oficial</dt><dd><a href={CONTACT.officialSite} target="_blank" rel="noopener noreferrer">primariabarnova.ro</a></dd></div>
            </dl>
            <ul className="links">
              <li><a href="https://www.ghiseul.ro" target="_blank" rel="noopener noreferrer">{t.base.footer.payments}</a></li>
              <li><a href="https://www.facebook.com/primariabirnova" target="_blank" rel="noopener noreferrer">Facebook</a></li>
              <li><a href="https://data.gov.ro" target="_blank" rel="noopener noreferrer">{t.base.footer.data_gov}</a></li>
            </ul>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
