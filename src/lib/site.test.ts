import { describe, it, expect } from 'vitest'
import { postPath } from './site'

describe('postPath', () => {
  it('uses the slug, encoded', () => {
    expect(postPath({ slug: 'ședință-consiliu', id: '1' })).toBe('/posts/%C8%99edin%C8%9B%C4%83-consiliu')
  })
  it('cannot be turned into another path', () => {
    expect(postPath({ slug: '../admin?x=#', id: '1' })).toBe('/posts/..%2Fadmin%3Fx%3D%23')
    expect(postPath({ slug: 'a/b', id: '1' })).toBe('/posts/a%2Fb')
  })
  it('falls back to the id', () => {
    expect(postPath({ slug: null, id: 'abc' })).toBe('/posts/abc')
    expect(postPath({ slug: '', id: 'abc' })).toBe('/posts/abc')
  })
})

describe('postPath edge cases', () => {
  it('uses the id for empty or dot-only slugs', () => {
    expect(postPath({ slug: '..', id: 'abc' })).toBe('/posts/abc');
    expect(postPath({ slug: '', id: 'abc' })).toBe('/posts/abc');
  });
});
