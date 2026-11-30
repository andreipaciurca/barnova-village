-- 1. Atomic settings patch: concurrent writers (home toggle, admin form) no longer overwrite each
--    other, because the merge happens inside one statement. SECURITY INVOKER keeps RLS in force.
create or replace function public.merge_settings(p_id text, p_patch jsonb)
returns void
language sql
security invoker
set search_path = public
as $$
  insert into public.site_settings (id, value, updated_at)
  values (p_id, p_patch, now())
  on conflict (id) do update
    set value = public.site_settings.value || excluded.value,
        updated_at = now();
$$;
revoke all on function public.merge_settings(text, jsonb) from public;
grant execute on function public.merge_settings(text, jsonb) to authenticated;

-- 2. Normalise legacy slugs, then validate the format constraint. Idempotent: rows that already
--    match are untouched. The id prefix keeps every rewritten slug unique.
update public.posts
set slug = coalesce(
      nullif(trim(both '-' from regexp_replace(lower(slug), '[^a-z0-9]+', '-', 'g')), ''),
      'anunt'
    ) || '-' || left(id::text, 8)
where slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$';

do $$
begin
  if exists (select 1 from pg_constraint where conname = 'posts_slug_format' and conrelid = 'public.posts'::regclass and not convalidated) then
    alter table public.posts validate constraint posts_slug_format;
  end if;
end $$;
