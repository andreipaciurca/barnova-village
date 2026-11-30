'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Loader2, Save } from 'lucide-react'
import { getBrowserService } from '@/lib/supabase/services.client'
import { Button } from './Button'
import { Card } from './Card'
import { Notice, LiveRegion } from './Notice'
import { AdminShell } from './AdminShell'
import { revalidatePublic } from '@/lib/revalidate-client'
import { hintCls, inputCls, isValidSlug, labelCls, slugify } from './form'

interface Props {
  /** Present when editing an existing post. */
  id?: string
}

export function PostForm({ id }: Props) {
  const editing = Boolean(id)
  const router = useRouter()
  const service = getBrowserService()

  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(editing)
  const [content, setContent] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [status, setStatus] = useState('draft')
  const [post, setPost] = useState<any>(null)
  const [fetching, setFetching] = useState(editing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [slugError, setSlugError] = useState<string | null>(null)
  const submitting = useRef(false)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    ;(async () => {
      try {
        const data = await service.getPostById(id)
        if (cancelled) return
        if (!data) {
          setError('Postarea nu a fost găsită.')
        } else {
          setPost(data)
          setTitle(data.title || '')
          setSlug(data.slug || '')
          setContent(data.content || '')
          setExcerpt(data.excerpt || '')
          setStatus(data.status || 'draft')
        }
      } catch {
        if (!cancelled) setError('Eroare la preluarea postării. Verifică conexiunea și reîncarcă pagina.')
      } finally {
        if (!cancelled) setFetching(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [id, service])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting.current) return
    submitting.current = true
    setSaving(true)
    setError(null)
    setSlugError(null)

    try {
      const cleanSlug = slug.trim()
      if (!isValidSlug(cleanSlug)) {
        setSlugError('Folosește doar litere mici a-z, cifre și cratime (ex: anunt-important).')
        return
      }

      const user = await service.getUser()
      if (!user) {
        setError('Sesiunea a expirat. Autentifică-te din nou.')
        return
      }

      const { data: clash, error: clashErr } = await service.client
        .from('posts')
        .select('id')
        .eq('slug', cleanSlug)
        .limit(1)
      if (clashErr) {
        setError('Nu s-a putut verifica slug-ul: ' + clashErr.message)
        return
      }
      if (clash && clash.length > 0 && clash[0].id !== id) {
        setSlugError('Acest slug este deja folosit de altă postare. Alege altul.')
        return
      }

      const now = new Date().toISOString()
      const row: Record<string, unknown> = {
        title: title.trim(),
        slug: cleanSlug,
        content,
        excerpt,
        status,
        author_id: post?.author_id || user.id,
        published_at: status === 'published' ? post?.published_at || now : null,
      }
      if (id) {
        row.id = id
        row.updated_at = now
      }

      const { error: saveErr } = await service.upsertPost(row)
      if (saveErr) {
        if ((saveErr as any).code === '23505') setSlugError('Acest slug este deja folosit. Alege altul.')
        else setError('Eroare la salvare: ' + saveErr.message)
        return
      }

      await revalidatePublic([post?.slug, cleanSlug, id])
      router.push(`/admin/posts?saved=${editing ? 'updated' : 'created'}`)
      router.refresh()
    } catch (err) {
      setError('Eroare neașteptată la salvare: ' + (err instanceof Error ? err.message : 'necunoscută'))
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  const heading = editing ? 'Editează Postarea' : 'Adaugă Postare'

  if (fetching) {
    return (
      <AdminShell active="posts">
        <p role="status" className="flex items-center gap-3 font-semibold text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Se încarcă postarea...
        </p>
      </AdminShell>
    )
  }

  if (editing && !post) {
    return (
      <AdminShell active="posts">
        <h1 className="mb-4 text-3xl font-bold tracking-tight">Postare indisponibilă</h1>
        <Notice kind="error">{error ?? 'Postarea nu a fost găsită.'}</Notice>
        <Link
          href="/admin/posts"
          className="mt-6 inline-flex min-h-11 items-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          Înapoi la postări
        </Link>
      </AdminShell>
    )
  }

  return (
    <AdminShell active="posts">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6">
          <Link href="/admin/posts" className="mb-3 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4">
            Înapoi la postări
          </Link>
          <h1 className="text-3xl font-bold tracking-tight">{heading}</h1>
        </header>

        <LiveRegion>{error ? <Notice kind="error" className="mb-6">{error}</Notice> : null}</LiveRegion>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="space-y-5 p-5 lg:col-span-2">
            <div>
              <label htmlFor="post-title" className={labelCls}>Titlu</label>
              <input
                id="post-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value)
                  if (!slugTouched) setSlug(slugify(e.target.value))
                }}
                className={inputCls}
                required
                maxLength={200}
              />
            </div>

            <div>
              <label htmlFor="post-slug" className={labelCls}>Slug (adresa paginii)</label>
              <input
                id="post-slug"
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true)
                  setSlug(e.target.value.toLowerCase())
                  setSlugError(null)
                }}
                className={`${inputCls} font-mono`}
                required
                maxLength={120}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                aria-invalid={slugError ? true : undefined}
                aria-describedby="post-slug-hint post-slug-error"
                autoCapitalize="none"
                spellCheck={false}
              />
              <p id="post-slug-hint" className={hintCls}>
                Doar litere mici a-z, cifre și cratime.{editing ? ' Schimbarea slug-ului strică linkurile existente.' : ''}
              </p>
              <div id="post-slug-error" aria-live="polite">
                {slugError ? <p className="mt-1 text-sm font-semibold text-destructive">{slugError}</p> : null}
              </div>
            </div>

            <div>
              <label htmlFor="post-content" className={labelCls}>Conținut</label>
              <textarea
                id="post-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className={`${inputCls} min-h-[24rem] resize-y`}
                required
              />
            </div>
          </Card>

          <div>
            <Card className="space-y-5 p-5">
              <div>
                <label htmlFor="post-status" className={labelCls}>Status</label>
                <select id="post-status" value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
                  <option value="draft">Draft (privat)</option>
                  <option value="published">Publicat</option>
                  <option value="archived">Arhivat</option>
                </select>
              </div>

              <div>
                <label htmlFor="post-excerpt" className={labelCls}>Rezumat</label>
                <textarea
                  id="post-excerpt"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  className={`${inputCls} h-32 resize-y`}
                  maxLength={500}
                />
                <p className={hintCls}>Apare pe cardul din lista de noutăți.</p>
              </div>

              <p className={hintCls}>
                Pagina publică se actualizează imediat după salvare.
              </p>

              <Button type="submit" size="lg" className="w-full gap-2" disabled={saving} aria-busy={saving}>
                {saving ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Save className="h-5 w-5" aria-hidden="true" />}
                {saving ? 'Se salvează...' : editing ? 'Actualizează' : 'Salvează'}
              </Button>
            </Card>
          </div>
        </form>
      </div>
    </AdminShell>
  )
}
