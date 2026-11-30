import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getServerService } from '@/lib/supabase/services.server';
import { isAdmin } from '@/lib/admin';

const POST_PATH = /^\/posts\/[^/]{1,200}$/;

/** Admin-only: refresh the home page, sitemap and the given post pages right after a change. */
export async function POST(request: Request) {
  const service = await getServerService();
  if (!(await service.getUser())) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!(await isAdmin(service.client))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  let paths: unknown = [];
  try {
    ({ paths = [] } = await request.json());
  } catch {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }
  if (!Array.isArray(paths) || paths.length > 10 || !paths.every((p) => typeof p === 'string' && POST_PATH.test(p))) {
    return NextResponse.json({ error: 'Invalid paths' }, { status: 400 });
  }

  revalidatePath('/');
  revalidatePath('/sitemap.xml');
  for (const path of paths as string[]) revalidatePath(path);
  return NextResponse.json({ revalidated: true });
}
