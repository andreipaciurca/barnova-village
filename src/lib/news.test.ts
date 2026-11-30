import { describe, it, expect } from 'vitest';
import { toPlainText, safeLink } from './news';

describe('toPlainText', () => {
  it('strips tags and decodes entities, never returns markup', () => {
    expect(toPlainText('<b>Anun&#539;</b> &amp; <script>alert(1)</script>')).toBe('Anunț & alert(1)');
    expect(toPlainText('a&nbsp;&nbsp;b')).toBe('a b');
  });
  it('handles empty input', () => {
    expect(toPlainText(undefined)).toBe('');
    expect(toPlainText(null)).toBe('');
  });
});

describe('safeLink', () => {
  it('allows only http(s)', () => {
    expect(safeLink('https://primariabarnova.ro/x')).toBe('https://primariabarnova.ro/x');
    expect(safeLink('javascript:alert(1)')).toBeNull();
    expect(safeLink('data:text/html,hi')).toBeNull();
    expect(safeLink('not a url')).toBeNull();
    expect(safeLink(undefined)).toBeNull();
  });
});
