'use client'

import { useState, Suspense } from 'react'
import Link from 'next/link'
import { getBrowserService } from '@/lib/supabase/services.client'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Notice } from '@/components/ui/Notice'
import { inputCls, labelCls } from '@/components/ui/form'
import { Loader2, ArrowRight } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { translations } from '@/lib/i18n'
import { ThemeToggle } from '@/components/ui/ThemeToggle'

export const dynamic = 'force-dynamic'

function LoginContent() {
  const [email, setEmail] = useState('')
  const params = useSearchParams()
  const callbackError = params.get('error')
  const [error, setError] = useState<string | null>(
    callbackError === 'forbidden'
      ? 'Acest cont nu are drept de administrare.'
      : callbackError
        ? 'Autentificarea a eșuat. Cereți un link nou.'
        : null,
  )
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const authService = getBrowserService()

  const t = translations.ro.admin.login

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    setError(null)

    try {
      const { error } = await authService.signInWithOtp(email.trim())
      if (error) setError(error.message)
      else setSuccess(true)
    } catch {
      setError('Nu s-a putut trimite linkul. Verifică conexiunea și încearcă din nou.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main id="main" className="relative flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-md p-6 sm:p-8">
        <h1 className="mb-1 text-2xl font-bold tracking-tight">{t.title}</h1>
        <p className="mb-6 text-muted-foreground">{t.subtitle}</p>

        <div aria-live="polite">
          {error ? <Notice kind="error" className="mb-5">{error}</Notice> : null}
          {success ? (
            <div className="space-y-4">
              <Notice kind="success">
                {t.success_title} {t.success_msg} {email}. Dă click pe link pentru a intra în panou.
              </Notice>
              <Button variant="outline" className="w-full" onClick={() => setSuccess(false)}>
                {t.success_cta}
              </Button>
            </div>
          ) : null}
        </div>

        {!success ? (
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label htmlFor="email" className={labelCls}>{t.label_email}</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
                placeholder={t.placeholder}
                autoComplete="email"
                required
              />
            </div>
            <Button type="submit" size="lg" className="w-full gap-2" disabled={loading} aria-busy={loading}>
              {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : null}
              {t.btn_send}
              {!loading ? <ArrowRight className="h-5 w-5" aria-hidden="true" /> : null}
            </Button>
          </form>
        ) : null}

        <div className="mt-6 border-t border-border pt-4">
          <Link href="/" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4">
            {t.back_to_site}
          </Link>
        </div>
      </Card>
    </main>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-background p-4">
          <p role="status" className="flex items-center gap-3 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Se încarcă...
          </p>
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  )
}
