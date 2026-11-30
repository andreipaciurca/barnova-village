-- Posts integrity (idempotent; schema.sql contains the same for fresh installs).
-- 1. slug format, 2. author_id cannot be spoofed by clients, 3. published_at set on publish.
-- The slug constraint is NOT VALID so legacy rows with odd slugs do not block the migration;
-- new/updated rows are checked. Fix legacy rows, then: alter table public.posts validate constraint posts_slug_format;

-- Backfill (runs first, before the slug constraint and trigger exist) published rows lacking a date.
update public.posts set published_at = coalesce(published_at, created_at) where status = 'published' and published_at is null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'posts_slug_format' and conrelid = 'public.posts'::regclass) then
    alter table public.posts
      add constraint posts_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$') not valid;
  end if;
end $$;

alter table public.posts alter column author_id set default auth.uid();

create or replace function public.posts_enforce_integrity()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      new.author_id := auth.uid();
    end if;
  else
    new.author_id := old.author_id;
    new.created_at := old.created_at;
  end if;
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists posts_enforce_integrity on public.posts;
create trigger posts_enforce_integrity
before insert or update on public.posts
for each row
execute function public.posts_enforce_integrity();


-- Anon sees only published posts (re-asserted idempotently).
drop policy if exists "Anyone can view published posts" on public.posts;
create policy "Anyone can view published posts"
  on public.posts for select
  using ( status = 'published' );
