const fs = require('fs');
const path = require('path');
const { safeGet } = require('./lib/http');
const P = require('./lib/leadership-parse');

const BASE = 'https://primariabarnova.ro';
const OUT = path.join(__dirname, '../public/data/leadership.json');

function readExisting() {
  try { return JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch { return {}; }
}

async function main() {
  console.log('Scraping Bârnova Town Hall leadership...');
  const hosts = P.ALLOWED_SOURCE_HOSTS;
  const dep = P.parseLeadershipPage((await safeGet(`${BASE}/contact/departamente-primarie/`, hosts)).data);
  const council = P.parseCouncilPage((await safeGet(`${BASE}/consiliul-local-2/comisii-de-specialitate/`, hosts)).data);
  const docs = [];
  for (const url of [
    `${BASE}/primaria-comunei-birnova/administratie/state-de-functii-personal-angajat/`,
    `${BASE}/primaria-comunei-birnova/administratie/organigrama/`,
  ]) {
    for (const d of P.parseDocLinks((await safeGet(url, hosts)).data, url)) {
      if (!docs.some((x) => x.url === d.url)) docs.push(d);
    }
  }

  const scraped = {
    primar: { nume: dep.primar },
    viceprimar: { nume: dep.viceprimar },
    secretar: { nume: dep.secretar },
    administrator_public: { nume: dep.administrator_public },
    consiliu_local: council,
    servicii_si_departamente: dep.servicii_si_departamente,
    documente_personal: docs,
  };
  const v = P.validateLeadership(scraped);
  if (!v.ok) throw new Error(`Parsed data rejected, keeping last good file: ${v.errors.join('; ')}`);

  const existing = readExisting();
  const merged = P.mergeLeadership(existing, scraped);
  if (P.stable(merged) === P.stable(existing)) {
    console.log('No changes; leadership.json untouched.');
    return;
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const tmp = `${OUT}.tmp`;
  fs.writeFileSync(tmp, P.stable(merged) + '\n');
  fs.renameSync(tmp, OUT);
  console.log(`Updated leadership.json: mayor=${merged.primar.nume}, councillors=${council.length}, departments=${dep.servicii_si_departamente.length}, docs=${docs.length}`);
}

main().catch((e) => { console.error('scrape-leadership FAILED:', e.message); process.exit(1); });
