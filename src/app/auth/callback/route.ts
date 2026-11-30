import { createClient } from '@/lib/supabase/server'
import { isAdmin, safeNextPath } from '@/lib/admin'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = safeNextPath(searchParams.get('next'))

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      if (!(await isAdmin(supabase))) {
        await supabase.auth.signOut()
        return NextResponse.redirect(`${origin}/admin/login?error=forbidden`)
      }
      // Always redirect to the request's own origin; forwarded headers are not trusted.
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  return NextResponse.redirect(`${origin}/admin/login?error=auth-failed`)
}
