import Parser from 'rss-parser';
import { cache } from 'react';
import { getPublishedPosts } from '@/lib/public-data';
import { postPath } from '@/lib/site';

export type NewsItem = {
  title: string;
  link: string;
  pubDate: string;
  contentSnippet?: string;
  source: 'supabase' | 'rss';
};

const parser = new Parser({ timeout: 4000 });
const RSS_FEED_URL = 'https://primariabarnova.ro/feed/';
const LIMIT = 6;
export const ALL_NEWS_LIMIT = 60;

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—' };

function safeCodePoint(code: number): string {
  return Number.isInteger(code) && code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : '';
}

/** Feed text is untrusted: strip tags, decode entities, render as plain text (never as HTML). */
export function toPlainText(input: string | undefined | null): string {
  if (!input) return '';
  return input
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => safeCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => safeCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
}

/** Only http(s) links from the feed are allowed. */
export function safeLink(href: string | undefined): string | null {
  if (!href) return null;
  try {
    const url = new URL(href);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function snippet(text: string, max = 150): string {
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

export const getNewsFeed = cache(async function (limit: number = LIMIT): Promise<NewsItem[]> {
  let internal: NewsItem[] = [];
  try {
    internal = (await getPublishedPosts(limit)).map((p) => ({
      title: toPlainText(p.title),
      link: postPath(p),
      pubDate: p.published_at || p.created_at,
      contentSnippet: snippet(toPlainText(p.excerpt || p.content)),
      source: 'supabase' as const,
    }));
  } catch (error) {
    console.error('Error reading internal posts:', error);
  }
  if (internal.length >= limit) return internal.slice(0, limit);

  try {
    const feed = await parser.parseURL(RSS_FEED_URL);
    const combined = [...internal];
    for (const item of feed.items) {
      const link = safeLink(item.link);
      const title = toPlainText(item.title);
      if (!link || !title || combined.some((n) => n.title === title)) continue;
      combined.push({
        title,
        link,
        pubDate: item.pubDate || '',
        contentSnippet: snippet(toPlainText(item.contentSnippet || item.content)),
        source: 'rss',
      });
    }
    // Newest first across both sources.
    return combined.sort((a, b) => Date.parse(b.pubDate || '') - Date.parse(a.pubDate || '')).slice(0, limit);
  } catch (error) {
    console.error('Error fetching RSS feed:', error);
    return internal;
  }
});
