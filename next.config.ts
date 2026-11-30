import type { NextConfig } from 'next'

const isDev = process.env.NODE_ENV !== 'production'

function origin(value: string | undefined): string | null {
  try {
    return value ? new URL(value).origin : null
  } catch {
    return null
  }
}

const supabase = origin(process.env.NEXT_PUBLIC_SUPABASE_URL)
const supabaseWs = supabase ? supabase.replace(/^http/, 'ws') : null

// Next.js emits inline bootstrap scripts, so script-src needs 'unsafe-inline' (no per-request nonce on a
// statically prerendered home page). next/font self-hosts Google fonts, so fonts stay on 'self'.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  `connect-src ${['\'self\'', supabase, supabaseWs, 'https://vitals.vercel-insights.com', 'https://va.vercel-scripts.com'].filter(Boolean).join(' ')}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        ],
      },
    ]
  },
}

export default nextConfig
