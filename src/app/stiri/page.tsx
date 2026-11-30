import type { Metadata } from 'next';
import { getNewsFeed, ALL_NEWS_LIMIT } from '@/lib/news';
import { getFeatureSettings } from '@/lib/public-data';
import { CONTACT, getCopy, navItems } from '@/lib/site';
import { SiteHeader } from '@/components/home/SiteHeader';
import { SiteFooter } from '@/components/home/SiteFooter';
import { NewsList } from '@/components/home/NewsList';

export const revalidate = 300;
export const metadata: Metadata = {
  title: 'Toate știrile',
  description: 'Anunțuri și știri din comuna Bârnova: cele scrise aici și cele preluate de pe site-ul oficial al primăriei.',
  alternates: { canonical: '/stiri' },
};

export default async function AllNews() {
  const [news, settings] = await Promise.all([getNewsFeed(ALL_NEWS_LIMIT), getFeatureSettings()]);
  const isSarcastic = settings.sarcastic_mode !== false;
  const t = getCopy(isSarcastic);

  return (
    <div className="site">
      <SiteHeader items={navItems(t)} isSarcastic={isSarcastic} />
      <main id="continut">
        <section className="section" aria-labelledby="titlu">
          <div className="wrap">
            <h1 id="titlu">Toate știrile</h1>
            <p className="lede">Știrile scrise pe acest portal se deschid aici. Cele preluate de pe site-ul primăriei se deschid pe site-ul oficial.</p>
            {news.length > 0 ? (
              <NewsList items={news} />
            ) : (
              <p className="empty">Nu există știri disponibile momentan. Le găsiți pe site-ul primăriei.</p>
            )}
            <p className="more"><a href={CONTACT.officialSite} target="_blank" rel="noopener noreferrer">Site-ul oficial al primăriei</a></p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
