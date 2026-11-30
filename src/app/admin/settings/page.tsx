import { getServerService } from '@/lib/supabase/services.server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { translations } from '@/lib/i18n'
import { Card } from '@/components/ui/Card'
import { AdminShell } from '@/components/ui/AdminShell'
import { Notice } from '@/components/ui/Notice'
import { SubmitButton } from '@/components/ui/SubmitButton'
import { hintCls, inputCls, labelCls } from '@/components/ui/form'
import { isAdmin } from '@/lib/admin'

export const dynamic = 'force-dynamic'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function requireAdmin() {
  const service = await getServerService()
  const user = await service.getUser()
  if (!user) redirect('/admin/login')
  if (!(await isAdmin(service.client))) redirect('/admin/login?error=forbidden')
  return { service, user }
}

async function updateGeneralAction(formData: FormData) {
  'use server'
  const { service } = await requireAdmin()
  const site_name = String(formData.get('site_name') ?? '').trim()
  const site_description = String(formData.get('site_description') ?? '').trim()
  const contact_email = String(formData.get('contact_email') ?? '').trim()

  if (!site_name || !site_description || !EMAIL_RE.test(contact_email)) {
    redirect('/admin/settings?error=invalid')
  }

  const result = await service.updateSettings('general', { site_name, site_description, contact_email })
  if (result.error) redirect('/admin/settings?error=save')

  revalidatePath('/admin/settings')
  revalidatePath('/')
  redirect('/admin/settings?success=general')
}

async function updateFeaturesAction(formData: FormData) {
  'use server'
  const { service } = await requireAdmin()
  const result = await service.updateSettings('features', {
    show_news: formData.get('show_news') === 'on',
    show_stats: formData.get('show_stats') === 'on',
    show_weather: formData.get('show_weather') === 'on',
    sarcastic_mode: formData.get('sarcastic_mode') === 'on',
  })
  if (result.error) redirect('/admin/settings?error=save')

  revalidatePath('/admin/settings')
  revalidatePath('/')
  redirect('/admin/settings?success=features')
}

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>
}) {
  const params = await searchParams
  const t = translations.ro.admin.settings

  const { service, user } = await requireAdmin()
  const generalSettings = await service.getSettings('general')
  const featureSettings = await service.getSettings('features')

  const checkbox = 'h-6 w-6 shrink-0 accent-[var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
  const toggleRow = 'flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-md border border-border p-3 hover:bg-muted'

  return (
    <AdminShell active="settings" email={user.email}>
      <div className="mx-auto max-w-5xl">
        <header className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">{t.title}</h1>
          <p className="text-muted-foreground">{t.subtitle}</p>
        </header>

        <div className="mb-6" aria-live="polite">
          {params.success ? <Notice kind="success">{t.success} Pagina publică se actualizează în cel mult 60 de secunde.</Notice> : null}
          {params.error ? (
            <Notice kind="error">
              {params.error === 'invalid' ? 'Date invalide: completează toate câmpurile și un email valid.' : t.error}
            </Notice>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <Card className="p-5">
            <h2 className="mb-5 text-xl font-bold">{t.general.title}</h2>
            <form action={updateGeneralAction} className="space-y-5">
              <div>
                <label htmlFor="site_name" className={labelCls}>{t.general.site_name}</label>
                <input id="site_name" name="site_name" type="text" defaultValue={generalSettings.site_name} className={inputCls} required maxLength={120} />
              </div>
              <div>
                <label htmlFor="site_description" className={labelCls}>{t.general.site_description}</label>
                <textarea id="site_description" name="site_description" defaultValue={generalSettings.site_description} rows={3} className={`${inputCls} resize-y`} required maxLength={500} />
              </div>
              <div>
                <label htmlFor="contact_email" className={labelCls}>{t.general.contact_email}</label>
                <input id="contact_email" name="contact_email" type="email" defaultValue={generalSettings.contact_email} className={inputCls} required aria-describedby="contact-hint" />
                <p id="contact-hint" className={hintCls}>Adresa publică de contact afișată pe site.</p>
              </div>
              <SubmitButton className="w-full">{t.save}</SubmitButton>
            </form>
          </Card>

          <Card className="p-5">
            <h2 className="mb-5 text-xl font-bold">{t.features.title}</h2>
            <form action={updateFeaturesAction} className="space-y-5">
              <fieldset className="space-y-3">
                <legend className="sr-only">{t.features.title}</legend>
                <label className={toggleRow}>
                  <span className="font-semibold">{t.features.show_news}</span>
                  <input name="show_news" type="checkbox" defaultChecked={featureSettings.show_news} className={checkbox} />
                </label>
                <label className={toggleRow}>
                  <span className="font-semibold">{t.features.show_stats}</span>
                  <input name="show_stats" type="checkbox" defaultChecked={featureSettings.show_stats} className={checkbox} />
                </label>
                <label className={toggleRow}>
                  <span className="font-semibold">{t.features.show_weather}</span>
                  <input name="show_weather" type="checkbox" defaultChecked={featureSettings.show_weather} className={checkbox} />
                </label>
                <label className={toggleRow}>
                  <span className="font-semibold">{t.features.sarcastic_mode}</span>
                  <input name="sarcastic_mode" type="checkbox" defaultChecked={featureSettings.sarcastic_mode} className={checkbox} />
                </label>
              </fieldset>
              <SubmitButton className="w-full">{t.save}</SubmitButton>
            </form>
          </Card>
        </div>
      </div>
    </AdminShell>
  )
}
