/** Single source of truth for admin rights: the `admins` table, read through the `is_admin()` SQL function. */
interface RpcClient {
  rpc: (fn: string) => PromiseLike<{ data: unknown; error: unknown }>;
}

export async function isAdmin(client: RpcClient | null | undefined): Promise<boolean> {
  if (!client || typeof client.rpc !== 'function') return false;
  try {
    const { data, error } = await client.rpc('is_admin');
    return !error && data === true;
  } catch {
    return false;
  }
}

/** Only same-origin relative paths such as `/admin/dashboard`. Rejects `//host`, `/\host` and absolute URLs. */
export function safeNextPath(next: string | null | undefined, fallback = '/admin/dashboard'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\') || /[\u0000-\u001f]/.test(next)) {
    return fallback;
  }
  return next;
}
