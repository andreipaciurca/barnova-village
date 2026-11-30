import { translations } from '@/lib/i18n';

export const CONTACT = {
  address: 'Str. Nicolae Titulescu nr. 10, Bârnova, jud. Iași',
  phone: '+40 232 294 120',
  email: 'contact@primariabarnova.ro',
  officialSite: 'https://primariabarnova.ro',
};

export function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || 'https://barnova.vercel.app';
}

/** Translations with the optional sarcastic overlay applied. */
export function getCopy(isSarcastic: boolean) {
  const base = translations.ro;
  const s = isSarcastic ? base.sarcastic : null;
  return {
    base,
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
  };
}

export function navItems(copy: ReturnType<typeof getCopy>) {
  return [
    { id: 'servicii', label: copy.nav.services },
    { id: 'anunturi', label: copy.nav.rumors },
    { id: 'comuna', label: 'Sate și istorie' },
    { id: 'conducere', label: copy.nav.admin },
    { id: 'cifre', label: 'Bârnova în cifre' },
    { id: 'contact', label: copy.nav.contact },
  ];
}

/** URL of an internal post. The slug is encoded so it can never change the path. */
export function postPath(post: { slug?: string | null; id: string }): string {
  const slug = post.slug;
  // Empty or dot-only slugs would be normalised away by browsers; use the id for those rows.
  const usable = slug && !/^\.+$/.test(slug) ? slug : post.id;
  return `/posts/${encodeURIComponent(usable)}`;
}
