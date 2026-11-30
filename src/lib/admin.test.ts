import { describe, it, expect } from 'vitest'
import { isAdmin, safeNextPath } from './admin'

const client = (result: unknown) => ({ rpc: () => Promise.resolve(result as { data: unknown; error: unknown }) })

describe('isAdmin', () => {
  it('is true only for data === true without error', async () => {
    expect(await isAdmin(client({ data: true, error: null }))).toBe(true)
    expect(await isAdmin(client({ data: false, error: null }))).toBe(false)
    expect(await isAdmin(client({ data: 'true', error: null }))).toBe(false)
    expect(await isAdmin(client({ data: true, error: { message: 'x' } }))).toBe(false)
  })
  it('is false for missing client or throwing rpc', async () => {
    expect(await isAdmin(null)).toBe(false)
    expect(await isAdmin(undefined)).toBe(false)
    expect(await isAdmin({ rpc: () => { throw new Error('boom') } })).toBe(false)
    expect(await isAdmin({ rpc: () => Promise.reject(new Error('boom')) })).toBe(false)
  })
})

describe('safeNextPath', () => {
  it('keeps same-origin paths', () => {
    expect(safeNextPath('/admin/posts?x=1')).toBe('/admin/posts?x=1')
  })
  it('rejects unsafe values', () => {
    for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', 'admin', '', null, undefined, '/a\nb', '/a\u0000b']) {
      expect(safeNextPath(bad)).toBe('/admin/dashboard')
    }
    expect(safeNextPath('//x', '/home')).toBe('/home')
  })
})
