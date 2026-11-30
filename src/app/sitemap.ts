import type { MetadataRoute } from 'next'
import { getPublishedPosts } from '@/lib/public-data'
import { postPath, siteUrl } from '@/lib/site'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl().replace(/\/$/, '')
  const posts = await getPublishedPosts(500).catch(() => [])
  return [
    { url: `${base}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/stiri`, changeFrequency: 'daily', priority: 0.8 },
    ...posts.map((post) => ({
      url: `${base}${postPath(post)}`,
      lastModified: post.published_at || post.created_at,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ]
}
