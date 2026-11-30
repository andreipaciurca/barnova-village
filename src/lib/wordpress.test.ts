import { describe, it, expect, vi } from 'vitest';
vi.mock('@/lib/supabase/services.server', () => ({ getServerService: vi.fn() }));
import { normalizeWpPosts } from './wordpress';

describe('normalizeWpPosts', () => {
  const ok = { id: 1, slug: 'a-b', date: '2026-01-01T00:00:00', title: { rendered: 'T' }, content: { rendered: 'C' }, excerpt: { rendered: 'E' }, evil: 1 };
  it('whitelists fields', () => {
    const [p] = normalizeWpPosts([ok]);
    expect(p).toEqual({ id: 1, slug: 'a-b', date: ok.date, title: { rendered: 'T' }, content: { rendered: 'C' }, excerpt: { rendered: 'E' } });
  });
  it('drops malformed', () => {
    expect(normalizeWpPosts('x')).toEqual([]);
    expect(normalizeWpPosts([null, { ...ok, slug: '../x' }, { ...ok, date: 'nope' }, { ...ok, title: {} }])).toEqual([]);
  });
});
