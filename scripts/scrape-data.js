const fs = require('fs');
const path = require('path');
const { safeGet } = require('./lib/http');
const { ALLOWED_SOURCE_HOSTS, cleanText } = require('./lib/leadership-parse');

const WP_API_URL = 'https://primariabarnova.ro/wp-json/wp/v2';
const MAX_PAGES = 2;

/** Keep only known fields; strip HTML from title/excerpt; reject malformed items. */
function sanitizePost(p) {
  if (!p || typeof p !== 'object') return null;
  const id = Number(p.id);
  const slug = typeof p.slug === 'string' && /^[a-z0-9%-]{1,200}$/i.test(p.slug) ? p.slug : null;
  const title = cleanText(p.title && p.title.rendered, 300);
  if (!Number.isInteger(id) || !slug || !title || Number.isNaN(Date.parse(p.date))) return null;
  return {
    id, slug, title, date: p.date,
    excerpt: cleanText(p.excerpt && p.excerpt.rendered, 1000),
    content: cleanText(p.content && p.content.rendered, 20000),
  };
}

async function main() {
  console.log('Fetching posts from Bârnova website...');
  let posts = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await safeGet(`${WP_API_URL}/posts?per_page=10&page=${page}`, ALLOWED_SOURCE_HOSTS);
    if (!Array.isArray(res.data)) throw new Error('Unexpected response shape (not an array)');
    posts = posts.concat(res.data);
    const total = parseInt(res.headers['x-wp-totalpages'], 10) || 1;
    if (page >= total) break;
  }
  const clean = posts.map(sanitizePost).filter(Boolean);
  if (clean.length === 0) throw new Error('No valid posts; keeping last good data/posts.json');

  const dir = path.join(__dirname, '../data');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'posts.json');
  const next = JSON.stringify(clean, null, 2) + '\n';
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === next) {
    console.log('No changes; posts.json untouched.');
    return;
  }
  fs.writeFileSync(`${file}.tmp`, next);
  fs.renameSync(`${file}.tmp`, file);
  console.log(`Saved ${clean.length} posts to ${file}`);
}

if (require.main === module) {
  main().catch((e) => { console.error('scrape-data FAILED:', e.message); process.exit(1); });
}
module.exports = { sanitizePost };
