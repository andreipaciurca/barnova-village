import { getServerService } from '@/lib/supabase/services.server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { revalidatePath } from 'next/cache'
import { translations } from '@/lib/i18n'
import { Card } from '@/components/ui/Card'
import { AdminShell } from '@/components/ui/AdminShell'
import { Notice } from '@/components/ui/Notice'
import { SubmitButton } from '@/components/ui/SubmitButton'
import { hintCls, inputCls, labelCls } from '@/components/ui/form'
import { isAdmin } from '@/lib/admin'

export const dynamic = 'force-dynamic'

async function updateProfileAction(formData: FormData) {
  'use server'
  const service = await getServerService()
  const user = await service.getUser()
  if (!user) redirect('/admin/login')
  if (!(await isAdmin(service.client))) redirect('/admin/login?error=forbidden')

  const full_name = String(formData.get('full_name') ?? '').trim().slice(0, 120)
  const { error } = await service.client.auth.updateUser({ data: { full_name } })
  if (error) redirect('/admin/users?error=true')

  revalidatePath('/admin/users')
  redirect('/admin/users?success=true')
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>
}) {
  const params = await searchParams
  const t = translations.ro.admin.users

  const service = await getServerService()
  const user = await service.getUser()
  if (!user) redirect('/admin/login')
  // Only members of the admins table may see this page. Never label a non-admin as administrator.
  if (!(await isAdmin(service.client))) redirect('/admin/login?error=forbidden')

  const lastLogin = user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString('ro-RO') : '—'
  const displayName = user.user_metadata?.full_name || user.email?.split('@')[0]

  const row = 'flex flex-col gap-1 border-b border-border py-3 last:border-b-0 sm:flex-row sm:justify-between'

  return (
    <AdminShell active="users" email={user.email}>
      <div className="mx-auto max-w-4xl">
        <header className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">{t.title}</h1>
          <p className="text-muted-foreground">{t.subtitle}</p>
        </header>

        <div className="mb-6" aria-live="polite">
          {params.success ? <Notice kind="success">Profil actualizat cu succes.</Notice> : null}
          {params.error ? <Notice kind="error">Profilul nu a putut fi actualizat. Încearcă din nou.</Notice> : null}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h2 className="mb-2 text-xl font-bold">{t.current_user}</h2>
            <dl>
              <div className={row}><dt className="text-muted-foreground">Nume</dt><dd className="font-semibold">{displayName}</dd></div>
              <div className={row}><dt className="text-muted-foreground">{t.email}</dt><dd className="break-all font-semibold">{user.email}</dd></div>
              <div className={row}><dt className="text-muted-foreground">{t.role}</dt><dd className="font-semibold">{translations.ro.admin.dashboard.sidebar.admin_tag}</dd></div>
              <div className={row}><dt className="text-muted-foreground">{t.last_login}</dt><dd className="font-semibold">{lastLogin}</dd></div>
            </dl>
            <p className={hintCls}>Lista completă de administratori se gestionează în tabelul <code>admins</code> din Supabase.</p>
          </Card>

          <Card className="p-5">
            <h2 className="mb-5 text-xl font-bold">Editează profil</h2>
            <form action={updateProfileAction} className="space-y-5">
              <div>
                <label htmlFor="full_name" className={labelCls}>Nume complet</label>
                <input id="full_name" name="full_name" type="text" defaultValue={user.user_metadata?.full_name || ''} maxLength={120} autoComplete="name" className={inputCls} />
              </div>
              <div>
                <label htmlFor="email" className={labelCls}>{t.email}</label>
                <input id="email" type="email" value={user.email ?? ''} readOnly aria-describedby="email-hint" className={`${inputCls} bg-muted`} />
                <p id="email-hint" className={hintCls}>Emailul nu poate fi modificat din această pagină.</p>
              </div>
              <SubmitButton className="w-full">Salvează profilul</SubmitButton>
            </form>
          </Card>
        </div>

        <div className="mt-6">
          <Link href="/admin/dashboard" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4">{t.back}</Link>
        </div>
      </div>
    </AdminShell>
  )
}
