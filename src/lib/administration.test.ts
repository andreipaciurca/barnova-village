import { describe, it, expect } from 'vitest';
import { parseAdministrationData, abbreviateParty } from './administration';

describe('abbreviateParty', () => {
  it('maps full names and passes short ones', () => {
    expect(abbreviateParty('PARTIDUL NAȚIONAL LIBERAL')).toBe('PNL');
    expect(abbreviateParty('PSD')).toBe('PSD');
    expect(abbreviateParty(42)).toBeUndefined();
    expect(abbreviateParty('  ')).toBeUndefined();
  });
});

describe('parseAdministrationData', () => {
  it('survives hostile shapes', () => {
    for (const bad of [null, 5, 'x', [], { primar: 'x', consiliu_local: 'x' }, { consiliu_local: [null, 1, {}, { nume: 5 }] }]) {
      const d = parseAdministrationData(bad);
      expect(typeof d.mayor).toBe('string');
      expect(d.councilMembers.length).toBeGreaterThan(0);
    }
  });
  it('reads party and derives vice-mayor party from council', () => {
    const d = parseAdministrationData({
      primar: { nume: 'X Y', partid: 'PARTIDUL NAȚIONAL LIBERAL', bec_voturi: 10 },
      viceprimar: { nume: 'Rusu Constantin Lucian' },
      consiliu_local: [{ nume: 'RUSU CONSTANTIN-LUCIAN', partid: 'PNL' }],
      metadata: { ultima_actualizare_bec: '2026-01-01' },
    });
    expect(d.mayorParty).toBe('PNL');
    expect(d.viceMayorParty).toBe('PNL');
    expect(d.mayorVerified).toBe(true);
    expect(d.councilMembers[0]).toMatchObject({ name: 'RUSU CONSTANTIN-LUCIAN', isVerified: true });
  });
  it('handles absent party', () => {
    expect(parseAdministrationData({ primar: { nume: 'A B' } }).mayorParty).toBeUndefined();
  });
});
