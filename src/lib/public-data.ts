import { createClient } from '@supabase/supabase-js';

/**
 * Cookie-free reads of public data. Using this instead of the cookie-bound server client is what
 * lets the home page be prerendered and revalidated instead of rendered on every request.
 */
function publicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export interface PublicPost {
  id: string;
  slug?: string | null;
  title: string;
  excerpt?: string | null;
  content?: string | null;
  status: string;
  published_at?: string | null;
  created_at: string;
}

export async function getPublishedPosts(limit = 6): Promise<PublicPost[]> {
  const client = publicClient();
  if (!client) return [];
  const { data } = await client
    .from('posts')
    .select('*')
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(limit);
  return (data as PublicPost[] | null) ?? [];
}

export async function getFeatureSettings(): Promise<Record<string, unknown>> {
  const client = publicClient();
  if (!client) return {};
  const { data } = await client.from('site_settings').select('value').eq('id', 'features').maybeSingle();
  return (data?.value as Record<string, unknown> | undefined) ?? {};
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A published post by slug, or by id for rows that have no usable slug. */
export async function getPublishedPost(slugOrId: string): Promise<PublicPost | null> {
  const client = publicClient();
  if (!client) return null;
  const bySlug = await client.from('posts').select('*').eq('status', 'published').eq('slug', slugOrId).maybeSingle();
  if (bySlug.data) return bySlug.data as PublicPost;
  if (!UUID.test(slugOrId)) return null;
  const byId = await client.from('posts').select('*').eq('status', 'published').eq('id', slugOrId).maybeSingle();
  return (byId.data as PublicPost | null) ?? null;
}
