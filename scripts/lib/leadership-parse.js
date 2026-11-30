'use strict';
/**
 * Pure parsing/validation helpers for the leadership scrapers. No network, no fs.
 */
const cheerio = require('cheerio');

const ALLOWED_SOURCE_HOSTS = ['primariabarnova.ro', 'www.primariabarnova.ro'];
const ALLOWED_DOC_HOSTS = [...ALLOWED_SOURCE_HOSTS, 'drive.google.com'];
const MIN_COUNCILLORS = 5;
const MAX_FIELD = 300;

/** True for https URLs whose host is exactly in the allowlist (no userinfo, no custom port). */
function isAllowedUrl(url, hosts = ALLOWED_SOURCE_HOSTS) {
  try {
    const u = new URL(url);
    return (
      u.protocol === 'https:' &&
      !u.username && !u.password &&
      (u.port === '' || u.port === '443') &&
      hosts.includes(u.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

/** Strip tags/control chars, collapse whitespace, cap length. Output is plain text. */
function cleanText(value, max = MAX_FIELD) {
  if (typeof value !== 'string') return '';
  const noTags = value.replace(/<[^>]*>/g, ' ').replace(/[<>]/g, '');
  // eslint-disable-next-line no-control-regex
  return noTags.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function extract(text, regex) {
  const m = text.match(regex);
  const v = m ? cleanText(m[1]) : '';
  return v || null;
}

function parseLeadershipPage(html) {
  const $ = cheerio.load(html);
  const text = $('.entry-content').text();
  const servicii = [];
  const reserved = ['PRIMAR', 'VICEPRIMAR', 'SECRETAR', 'ADMINISTRATOR PUBLIC'];
  const seen = new Set();
  $('.entry-content p strong, .entry-content p b').each((_, el) => {
    const title = cleanText($(el).text()).replace(/:$/, '');
    if (title.length > 3 && title === title.toUpperCase() && !reserved.includes(title) && !seen.has(title)) {
      seen.add(title);
      servicii.push({ nume: title, info: cleanText($(el).parent().text().replace($(el).text(), ''), 1000) });
    }
  });
  return {
    primar: extract(text, /PRIMAR:\s*([^\n\r]+)/i),
    viceprimar: extract(text, /VICEPRIMAR:\s*([^\n\r]+)/i),
    secretar: extract(text, /SECRETAR\s+([^\n\r]+)/i),
    administrator_public: extract(text, /ADMINISTRATOR PUBLIC\s+Persoana de contact:\s*([^\n\r]+)/i),
    servicii_si_departamente: servicii,
  };
}

function parseCouncilPage(html) {
  const $ = cheerio.load(html);
  const map = new Map();
  $('.entry-content p').each((_, el) => {
    const text = $(el).text().trim();
    const m = text.match(/\d+\)\s*([^,]+),\s*consilier local/i);
    if (!m) return;
    const nume = cleanText(m[1]);
    if (!nume || map.has(nume)) return;
    const p = text.match(/ales pe listele\s+([^;.]+)/i);
    map.set(nume, { nume, partid: (p && cleanText(p[1])) || 'N/A' });
  });
  return Array.from(map.values());
}

function parseDocLinks(html, baseUrl) {
  const $ = cheerio.load(html);
  const out = [];
  $('a').each((_, el) => {
    const raw = $(el).attr('href');
    if (!raw) return;
    let abs;
    try { abs = new URL(raw, baseUrl).toString(); } catch { return; }
    if (!isAllowedUrl(abs, ALLOWED_DOC_HOSTS)) return;
    const l = abs.toLowerCase();
    if (!(l.split(/[?#]/)[0].endsWith('.pdf') || l.includes('drive.google.com') || l.includes('/wp-content/uploads/'))) return;
    if (out.some((d) => d.url === abs)) return;
    out.push({ titlu: cleanText($(el).text(), 200) || 'Document fara titlu', url: abs });
  });
  return out;
}

/** Returns { ok, errors } for a scraped leadership object. */
function validateLeadership(data) {
  const errors = [];
  if (!data || typeof data !== 'object') return { ok: false, errors: ['not an object'] };
  const mayor = data.primar && data.primar.nume;
  if (typeof mayor !== 'string' || mayor.trim().length < 3) errors.push('missing mayor');
  const c = data.consiliu_local;
  if (!Array.isArray(c) || c.length < MIN_COUNCILLORS) {
    errors.push(`expected >= ${MIN_COUNCILLORS} councillors, got ${Array.isArray(c) ? c.length : 'none'}`);
  } else if (c.some((m) => !m || typeof m.nume !== 'string' || !m.nume.trim())) {
    errors.push('councillor without name');
  }
  return { ok: errors.length === 0, errors };
}

/**
 * Merge freshly scraped data over the existing file, preserving BEC-verified fields
 * (party, votes) as long as the mayor name is unchanged.
 */
function mergeLeadership(existing, scraped) {
  const prev = existing && typeof existing === 'object' ? existing : {};
  const out = { ...prev, ...scraped };
  const sameMayor = prev.primar && prev.primar.nume === scraped.primar.nume;
  out.primar = sameMayor ? { ...prev.primar } : { nume: scraped.primar.nume };
  for (const k of ['viceprimar', 'secretar', 'administrator_public']) {
    out[k] = scraped[k] && scraped[k].nume ? scraped[k] : prev[k] || scraped[k];
  }
  return out;
}

const stable = (o) => JSON.stringify(o, null, 2);

module.exports = {
  ALLOWED_SOURCE_HOSTS, ALLOWED_DOC_HOSTS, MIN_COUNCILLORS,
  isAllowedUrl, cleanText, parseLeadershipPage, parseCouncilPage, parseDocLinks,
  validateLeadership, mergeLeadership, stable,
};
