import { NextResponse } from 'next/server';

export const PUBLIC_CACHE = 'public, s-maxage=3600, stale-while-revalidate=1800';

export function ok<T>(body: T, cache: string = PUBLIC_CACHE) {
  return NextResponse.json(body, {
    status: 200,
    headers: { 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' },
  });
}

/** Consistent error body: { error: string }. Never leaks internals; never cached. */
export function fail(status: number, message: string) {
  return NextResponse.json(
    { error: message },
    { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } },
  );
}
