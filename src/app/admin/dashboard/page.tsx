import { getServerService } from '@/lib/supabase/services.server'
import { redirect } from 'next/navigation'
import { ExternalLink, Pencil, PlusCircle, Globe } from 'lucide-react'
import Link from 'next/link'
import { translations } from '@/lib/i18n'
import { Card } from '@/components/ui/Card'
import { AdminShell } from '@/components/ui/AdminShell'
import { PostStatus } from '@/components/ui/PostStatus'
import { DynamicGreeting } from '@/components/ui/DynamicGreeting'
import { HealthMetrics } from '@/components/ui/HealthMetrics'
import { isAdmin } from '@/lib/admin'

export const dynamic = 'force-dynamic'

const linkBtn =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-semibold ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

export default async function AdminDashboard() {
  const t = translations.ro.admin.dashboard

  const service = await getServerService()
  const user = await service.getUser()

  if (!user) redirect('/admin/login')
  if (!(await isAdmin(service.client))) redirect('/admin/login?error=forbidden')

  const posts = await service.getAllPosts()
  const th = 'px-4 py-3 text-left text-sm font-semibold text-muted-foreground'

  return (
    <AdminShell active="dashboard" email={user.email}>
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <DynamicGreeting />
            <p className="text-muted-foreground">{t.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/" className={`${linkBtn} border border-input bg-background text-foreground hover:bg-muted`}>
              <Globe className="h-5 w-5" aria-hidden="true" />
              {t.view_site}
            </Link>
            <Link href="/admin/posts/new" className={`${linkBtn} bg-primary text-primary-foreground hover:bg-primary/90`}>
              <PlusCircle className="h-5 w-5" aria-hidden="true" />
              {t.new_post}
            </Link>
          </div>
        </header>

        <HealthMetrics />

        <section aria-labelledby="monitoring" className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <h2 id="monitoring" className="mb-4 text-xl font-bold">Monitorizare și log-uri</h2>
            <ul className="space-y-3">
              {[
                { href: 'https://vercel.com/dashboard', name: 'Vercel', desc: 'Funcții serverless și implementări' },
                { href: 'https://supabase.com/dashboard', name: 'Supabase', desc: 'Bază de date și autentificare' },
              ].map((l) => (
                <li key={l.name}>
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-11 items-center justify-between gap-4 rounded-md border border-border p-3 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>
                      <span className="block font-semibold">{l.name} <span className="sr-only">(se deschide în fereastră nouă)</span></span>
                      <span className="block text-sm text-muted-foreground">{l.desc}</span>
                    </span>
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <h2 className="mb-2 text-xl font-bold">Endpoint sănătate</h2>
            <p className="mb-4 text-muted-foreground">
              Sistemul verifică automat conexiunea cu baza de date și starea serverului.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/health" className={`${linkBtn} border border-input bg-background text-foreground hover:bg-muted`}>
                Pagina de stare
              </Link>
              <a
                href="/api/health"
                target="_blank"
                rel="noopener noreferrer"
                className={`${linkBtn} border border-input bg-background text-foreground hover:bg-muted`}
              >
                Stare JSON
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">(se deschide în fereastră nouă)</span>
              </a>
            </div>
          </Card>
        </section>

        <section aria-labelledby="recent">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-border p-5">
              <h2 id="recent" className="text-xl font-bold">{t.recent_posts.title}</h2>
              <Link
                href="/admin/posts"
                className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4"
              >
                {t.recent_posts.view_all}
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <caption className="sr-only">{t.recent_posts.title}</caption>
                <thead className="bg-muted">
                  <tr>
                    <th scope="col" className={th}>Titlu</th>
                    <th scope="col" className={th}>Status</th>
                    <th scope="col" className={th}>Dată</th>
                    <th scope="col" className={`${th} text-right`}>Acțiuni</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {posts.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">{t.recent_posts.empty}</td>
                    </tr>
                  ) : (
                    posts.slice(0, 5).map((post: any) => (
                      <tr key={post.id}>
                        <td className="px-4 py-3 font-semibold">{post.title}</td>
                        <td className="px-4 py-3"><PostStatus status={post.status} /></td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-muted-foreground">
                          {post.created_at ? new Date(post.created_at).toLocaleDateString('ro-RO') : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/admin/posts/edit/${post.id}`}
                            aria-label={`Editează: ${post.title}`}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-input bg-background hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Pencil className="h-5 w-5" aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </section>
      </div>
    </AdminShell>
  )
}
