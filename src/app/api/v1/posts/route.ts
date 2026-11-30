import { getPosts } from '@/lib/wordpress';
import { getNewsFeed } from '@/lib/news';
import { ok, fail } from '../_response';

export async function GET() {
  try {
    const [posts, news] = await Promise.all([getPosts(), getNewsFeed()]);
    return ok({
      internal_posts: posts,
      external_news: news,
      total_count: posts.length + news.length,
    });
  } catch (error) {
    console.error('GET /api/v1/posts failed:', error);
    return fail(500, 'Failed to fetch posts');
  }
}
