import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPublishedPost, getFeatureSettings } from '@/lib/public-data';
import { toPlainText } from '@/lib/news';
import { getCopy, navItems, postPath, siteUrl } from '@/lib/site';
import { SiteHeader } from '@/components/home/SiteHeader';
import { SiteFooter } from '@/components/home/SiteFooter';

// Freshness: a published, edited or archived post is reflected within a minute.
export const revalidate = 60;
// Opt into on-demand ISR for slugs that were not known at build time.
export async function generateStaticParams() {
  return [];
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: 'Anunț negăsit' };
  const description = toPlainText(post.excerpt || post.content).slice(0, 160);
  return {
    title: `${toPlainText(post.title)} | Comuna Bârnova`,
    description,
    alternates: { canonical: `${siteUrl()}${postPath(post)}` },
  };
}

export default async function PostPage({ params }: Params) {
  const { slug } = await params;
  const [post, settings] = await Promise.all([getPublishedPost(slug), getFeatureSettings()]);
  if (!post) notFound();

  const isSarcastic = settings.sarcastic_mode !== false;
  const date = new Date(post.published_at || post.created_at);
  const paragraphs = (post.content || post.excerpt || '').split(/\n{2,}/).map((p) => toPlainText(p)).filter(Boolean);

  return (
    <div className="site">
      <SiteHeader items={navItems(getCopy(isSarcastic))} isSarcastic={isSarcastic} />
      <main id="continut">
        <article className="post">
          <p className="crumbs"><Link href="/#anunturi">Toate anunțurile</Link></p>
          <h1>{toPlainText(post.title)}</h1>
          {!Number.isNaN(date.getTime()) && (
            <time dateTime={date.toISOString()}>{date.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' })}</time>
          )}
          <div className="body">{paragraphs.map((p, i) => <p key={i}>{p}</p>)}</div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
