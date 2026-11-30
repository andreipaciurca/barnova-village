'use client'

import { revalidatePublic } from '@/lib/revalidate-client'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Loader2, Pencil, PlusCircle, Trash2 } from 'lucide-react'
import { getBrowserService } from '@/lib/supabase/services.client'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { AdminShell } from '@/components/ui/AdminShell'
import { Notice, LiveRegion } from '@/components/ui/Notice'
import { PostStatus } from '@/components/ui/PostStatus'
import { inputCls, labelCls } from '@/components/ui/form'

export const dynamic = 'force-dynamic'

const REFRESH_NOTE = 'Pagina publică s-a actualizat.'

function PostsContent() {
  const [posts, setPosts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState<string | null>(null)
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const router = useRouter()
  const params = useSearchParams()
  const service = getBrowserService()
  const saved = params.get('saved')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const s = await service.getAllPosts()
        if (!cancelled) setPosts(s)
      } catch {
        if (!cancelled) setLoadError('Nu s-au putut încărca postările. Reîncarcă pagina.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [service])

  const handleDelete = async (id: string, title: string) => {
    if (isDeleting) return
    if (!confirm(`Ștergi postarea „${title}”? Acțiunea nu poate fi anulată.`)) return
    setIsDeleting(id)
    setMessage(null)
    try {
      const target = posts.find((x) => x.id === id)
      const { error } = await service.deletePost(id)
      if (error) {
        setMessage({ kind: 'error', text: 'Eroare la ștergere: ' + error.message })
      } else {
        await revalidatePublic([target?.slug, id])
        setPosts((p) => p.filter((x) => x.id !== id))
        setMessage({ kind: 'success', text: `Postarea a fost ștearsă. ${REFRESH_NOTE}` })
        router.refresh()
      }
    } catch {
      setMessage({ kind: 'error', text: 'Eroare neașteptată la ștergere.' })
    } finally {
      setIsDeleting(null)
    }
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return posts.filter(
      (p) =>
        (statusFilter === 'all' || p.status === statusFilter) &&
        (!q || String(p.title ?? '').toLowerCase().includes(q) || String(p.slug ?? '').toLowerCase().includes(q)),
    )
  }, [posts, query, statusFilter])

  const th = 'px-4 py-3 text-left text-sm font-semibold text-muted-foreground'

  return (
    <AdminShell active="posts">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Postări & Știri</h1>
            <p className="text-muted-foreground">Gestionează tot conținutul publicat pe site.</p>
          </div>
          <Link
            href="/admin/posts/new"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground ring-offset-background hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <PlusCircle className="h-5 w-5" aria-hidden="true" />
            Adaugă Postare
          </Link>
        </header>

        <LiveRegion>
          {message ? (
            <Notice kind={message.kind} className="mb-6">{message.text}</Notice>
          ) : saved ? (
            <Notice kind="success" className="mb-6">
              {saved === 'updated' ? 'Postarea a fost actualizată.' : 'Postarea a fost creată.'} {REFRESH_NOTE}
            </Notice>
          ) : null}
          {loadError ? <Notice kind="error" className="mb-6">{loadError}</Notice> : null}
        </LiveRegion>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3" role="search">
          <div className="sm:col-span-2">
            <label htmlFor="post-search" className={labelCls}>Caută după titlu sau slug</label>
            <input
              id="post-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="post-filter" className={labelCls}>Status</label>
            <select id="post-filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputCls}>
              <option value="all">Toate</option>
              <option value="published">Publicat</option>
              <option value="draft">Draft</option>
              <option value="archived">Arhivat</option>
            </select>
          </div>
        </div>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <caption className="sr-only">Lista postărilor</caption>
              <thead className="border-b border-border bg-muted">
                <tr>
                  <th scope="col" className={th}>Titlu</th>
                  <th scope="col" className={th}>Slug</th>
                  <th scope="col" className={th}>Status</th>
                  <th scope="col" className={th}>Dată</th>
                  <th scope="col" className={`${th} text-right`}>Acțiuni</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                      <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" aria-hidden="true" />
                      Se încarcă...
                    </td>
                  </tr>
                ) : visible.length > 0 ? (
                  visible.map((post) => (
                    <tr key={post.id}>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{post.title}</div>
                        <div className="line-clamp-1 max-w-xs text-sm text-muted-foreground">{post.excerpt || 'Fără rezumat'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <code className="text-sm">/{post.slug}</code>
                      </td>
                      <td className="px-4 py-3"><PostStatus status={post.status} /></td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-muted-foreground">
                        {post.created_at ? new Date(post.created_at).toLocaleDateString('ro-RO') : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/posts/edit/${post.id}`}
                            aria-label={`Editează: ${post.title}`}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-input bg-background text-foreground ring-offset-background hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          >
                            <Pencil className="h-5 w-5" aria-hidden="true" />
                          </Link>
                          <Button
                            variant="outline"
                            size="icon"
                            className="text-destructive"
                            aria-label={`Șterge: ${post.title}`}
                            onClick={() => handleDelete(post.id, post.title)}
                            disabled={isDeleting !== null}
                          >
                            {isDeleting === post.id ? (
                              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Trash2 className="h-5 w-5" aria-hidden="true" />
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                      {posts.length === 0 ? 'Nu există postări încă.' : 'Nicio postare nu corespunde filtrelor.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AdminShell>
  )
}

export default function AdminPosts() {
  return (
    <Suspense fallback={null}>
      <PostsContent />
    </Suspense>
  )
}
