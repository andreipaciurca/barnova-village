import Link from 'next/link';
import type { NewsItem } from '@/lib/news';

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Posts written here open on this site. Items taken from the official site open on the official site. */
export function NewsList({ items }: { items: NewsItem[] }) {
  return (
    <ol className="news">
      {items.map((item) => {
        const imported = item.source === 'rss';
        return (
          <li key={item.link}>
            <time dateTime={item.pubDate}>{formatDate(item.pubDate)}</time>
            <div>
              <h3>
                {imported ? (
                  <a href={item.link} target="_blank" rel="noopener noreferrer">{item.title}</a>
                ) : (
                  <Link href={item.link}>{item.title}</Link>
                )}
              </h3>
              {item.contentSnippet && <p>{item.contentSnippet}</p>}
              {imported && <p className="src">Preluat de pe primariabarnova.ro. Se deschide site-ul oficial.</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
