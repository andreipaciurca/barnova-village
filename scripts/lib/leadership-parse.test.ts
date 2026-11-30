// @vitest-environment node
import { describe, it, expect } from 'vitest';
import * as P from './leadership-parse';

const leadershipHtml = `<div class="entry-content">
<p><strong>PRIMAR:</strong> BALAN MIHAI</p>
<p>VICEPRIMAR: Rusu Constantin Lucian</p>
<p><strong>SERVICIUL URBANISM</strong> tel 0232 <script>alert(1)</script></p>
</div>`;
const councilHtml = `<div class="entry-content">${[1, 2, 3, 4, 5, 6]
  .map((i) => `<p>${i}) NUME ${i}, consilier local, ales pe listele PNL; vot</p>`)
  .join('')}<p>1) NUME 1, consilier local, ales pe listele PNL;</p></div>`;

describe('isAllowedUrl', () => {
  it('accepts exact https host only', () => {
    expect(P.isAllowedUrl('https://primariabarnova.ro/x')).toBe(true);
    expect(P.isAllowedUrl('http://primariabarnova.ro/x')).toBe(false);
    expect(P.isAllowedUrl('https://primariabarnova.ro.evil.com/')).toBe(false);
    expect(P.isAllowedUrl('https://user@primariabarnova.ro/')).toBe(false);
    expect(P.isAllowedUrl('https://primariabarnova.ro:8443/')).toBe(false);
    expect(P.isAllowedUrl('javascript:alert(1)')).toBe(false);
  });
});

describe('parsers', () => {
  it('extracts leadership and strips tags', () => {
    const r = P.parseLeadershipPage(leadershipHtml);
    expect(r.primar).toBe('BALAN MIHAI');
    expect(r.viceprimar).toBe('Rusu Constantin Lucian');
    expect(JSON.stringify(r)).not.toContain('<');
  });
  it('dedupes councillors', () => {
    const c = P.parseCouncilPage(councilHtml);
    expect(c).toHaveLength(6);
    expect(c[0]).toEqual({ nume: 'NUME 1', partid: 'PNL' });
  });
  it('filters document links by host and type', () => {
    const html = `<a href="/wp-content/uploads/a.pdf">A</a><a href="https://evil.com/x.pdf">B</a>
      <a href="javascript:x.pdf">C</a><a href="https://drive.google.com/f">D</a><a href="/other">E</a>`;
    const d = P.parseDocLinks(html, 'https://primariabarnova.ro/p/');
    expect(d.map((x: { url: string }) => x.url)).toEqual([
      'https://primariabarnova.ro/wp-content/uploads/a.pdf',
      'https://drive.google.com/f',
    ]);
  });
});

describe('validateLeadership', () => {
  const good = { primar: { nume: 'BALAN MIHAI' }, consiliu_local: [1, 2, 3, 4, 5].map((i) => ({ nume: `N${i}` })) };
  it('accepts good data', () => expect(P.validateLeadership(good).ok).toBe(true));
  it('rejects missing mayor', () => expect(P.validateLeadership({ ...good, primar: { nume: null } }).ok).toBe(false));
  it('rejects < 5 councillors', () => expect(P.validateLeadership({ ...good, consiliu_local: good.consiliu_local.slice(0, 4) }).ok).toBe(false));
  it('rejects garbage', () => expect(P.validateLeadership(null).ok).toBe(false));
});

describe('mergeLeadership', () => {
  it('keeps BEC fields when mayor unchanged, drops them when changed', () => {
    const prev = { primar: { nume: 'A', partid: 'PNL', bec_voturi: 1 }, metadata: { x: 1 } };
    const same = P.mergeLeadership(prev, { primar: { nume: 'A' }, viceprimar: { nume: 'V' } });
    expect(same.primar.bec_voturi).toBe(1);
    expect(same.metadata).toEqual({ x: 1 });
    expect(P.mergeLeadership(prev, { primar: { nume: 'B' } }).primar).toEqual({ nume: 'B' });
  });
});
