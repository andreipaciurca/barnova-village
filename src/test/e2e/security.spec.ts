import { test, expect } from '@playwright/test'

test('/todos is 404', async ({ request }) => {
  expect((await request.get('/todos')).status()).toBe(404)
})

test('/api/health JSON exposes no memoryUsage', async ({ request }) => {
  const response = await request.get('/api/health')
  const body = await response.json()
  expect(body).not.toHaveProperty('memoryUsage')
  expect(JSON.stringify(body)).not.toContain('memoryUsage')
})

test('unknown post returns HTTP 404', async ({ request }) => {
  expect((await request.get('/posts/does-not-exist')).status()).toBe(404)
})

test('security headers are present', async ({ request }) => {
  const response = await request.get('/')
  const h = response.headers()
  expect(h['x-content-type-options']).toBe('nosniff')
  expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin')
  expect(h['x-frame-options']).toBe('DENY')
  expect(h['permissions-policy']).toContain('camera=()')
  expect(h['strict-transport-security']).toContain('max-age=')
  expect(h['content-security-policy']).toContain("default-src 'self'")
  expect(h['x-powered-by']).toBeUndefined()
})

test('anonymous /admin/dashboard redirects to login', async ({ page }) => {
  await page.goto('/admin/dashboard')
  await expect(page).toHaveURL(/\/admin\/login/)
})

test('robots.txt and sitemap.xml are served', async ({ request }) => {
  const robots = await request.get('/robots.txt')
  expect(robots.status()).toBe(200)
  expect(await robots.text()).toContain('Sitemap:')
  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.status()).toBe(200)
  expect(await sitemap.text()).toContain('<urlset')
})

test('revalidate API rejects anonymous callers', async ({ request }) => {
  const response = await request.post('/api/revalidate', { data: { paths: [] } })
  expect(response.status()).toBe(401)
})
