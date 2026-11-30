/** Ask the server to refresh the public pages that show posts. Failure is non-fatal: ISR still catches up. */
export async function revalidatePublic(slugsOrIds: Array<string | null | undefined>): Promise<void> {
  const paths = slugsOrIds.filter((s): s is string => Boolean(s)).map((s) => `/posts/${encodeURIComponent(s)}`)
  try {
    await fetch('/api/revalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paths }),
    })
  } catch {
    /* best effort */
  }
}
