import { getServerService } from '@/lib/supabase/services.server'
import { cache } from 'react';

const WP_URL = 'https://primariabarnova.ro/wp-json/wp/v2';
const WP_TIMEOUT_MS = 8000;

const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '');
const rendered = (v: unknown, max: number): { rendered: string } => ({
  rendered: str(v && typeof v === 'object' ? (v as { rendered?: unknown }).rendered : '', max),
});

/** Whitelist fields from the untrusted WordPress payload; drop malformed items. */
export function normalizeWpPosts(raw: unknown): Post[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item): Post[] => {
    if (!item || typeof item !== 'object') return [];
    const p = item as Record<string, unknown>;
    const id = typeof p.id === 'number' || typeof p.id === 'string' ? p.id : null;
    const slug = typeof p.slug === 'string' && /^[a-zA-Z0-9%_-]{1,200}$/.test(p.slug) ? p.slug : null;
    const title = rendered(p.title, 500);
    const date = str(p.date, 40);
    if (id === null || !slug || !title.rendered || Number.isNaN(Date.parse(date))) return [];
    return [{ id, slug, date, title, content: rendered(p.content, 100_000), excerpt: rendered(p.excerpt, 5_000) }];
  });
}

export interface Post {
  id: string | number;
  date: string;
  title: {
    rendered: string;
  };
  content: {
    rendered: string;
  };
  excerpt: {
    rendered: string;
  };
  slug: string;
}

const MOCK_POSTS: Post[] = [
  {
    id: 1,
    date: new Date().toISOString(),
    title: { rendered: 'Bine ați venit pe noul site al Comunei Bârnova' },
    content: { rendered: 'Aceasta este o platformă modernizată pentru anul 2026.' },
    excerpt: { rendered: 'Descoperiți noile funcționalități și designul modernizat al comunei noastre.' },
    slug: 'welcome-to-barnova',
  },
  {
    id: 2,
    date: new Date().toISOString(),
    title: { rendered: 'Evenimente Culturale în Weekend' },
    content: { rendered: 'Vă invităm la festivalul de tradiții locale din acest weekend.' },
    excerpt: { rendered: 'Festivalul de tradiții locale aduce împreună comunitatea noastră.' },
    slug: 'cultural-events',
  },
  {
    id: 3,
    date: new Date().toISOString(),
    title: { rendered: 'Modernizare Infrastructură Rutieră' },
    content: { rendered: 'Lucrările de asfaltare continuă pe străzile principale.' },
    excerpt: { rendered: 'Proiectul de modernizare a infrastructurii rutiere avansează conform planului.' },
    slug: 'road-infrastructure',
  },
];

export const getPosts = cache(async function (): Promise<Post[]> {
  try {
    // Încearcă să preia din Supabase prima dată folosind noul serviciu (DI)
    const service = await getServerService()
    const supabasePosts = await service.getAllPosts()
    const publishedPosts = supabasePosts.filter(p => p.status === 'published')

    if (publishedPosts.length > 0) {
      return publishedPosts.slice(0, 6).map(p => ({
        id: p.id,
        date: p.published_at || p.created_at,
        title: { rendered: p.title },
        content: { rendered: p.content },
        excerpt: { rendered: p.excerpt || '' },
        slug: p.slug
      }))
    }

    // Fallback la WordPress dacă nu sunt postări în Supabase
    const res = await fetch(`${WP_URL}/posts?per_page=6`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(WP_TIMEOUT_MS),
    });

    if (!res.ok) {
      return MOCK_POSTS;
    }

    const wpPosts = normalizeWpPosts(await res.json());
    return wpPosts.length > 0 ? wpPosts : MOCK_POSTS;
  } catch (error) {
    console.error('Error in getPosts:', error);
    return MOCK_POSTS;
  }
});
