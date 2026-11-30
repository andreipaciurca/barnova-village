-- 0. Lista adminilor (trebuie să existe înaintea politicilor)
create table if not exists public.admins (
  email text primary key check (email = lower(email))
);
alter table public.admins enable row level security;
create or replace function public.is_admin()
returns boolean language sql security definer stable set search_path = public
as $$ select exists (select 1 from public.admins where email = lower(coalesce(auth.jwt() ->> 'email', ''))); $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;
-- Adaugă primul admin: insert into public.admins (email) values ('email@exemplu.ro');
-- 1. Tabelul pentru postări
create table if not exists public.posts (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text not null,
  slug text unique not null constraint posts_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  content text,
  excerpt text,
  author_id uuid references auth.users not null default auth.uid(),
  status text default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamp with time zone,
  image_url text
);

-- 2. Enable Row Level Security (RLS)
alter table public.posts enable row level security;

-- 3. Politici de Securitate
-- Oricine poate citi postările publicate
drop policy if exists "Anyone can view published posts" on public.posts;
create policy "Anyone can view published posts"
  on public.posts for select
  using ( status = 'published' );

-- Doar adminii (tabelul public.admins, vezi migrarea 20261130_admin_allowlist.sql) pot face orice altceva
drop policy if exists "Authenticated users can manage posts" on public.posts;
drop policy if exists "Admins can manage posts" on public.posts;
create policy "Admins can manage posts"
  on public.posts for all
  to authenticated
  using ( public.is_admin() )
  with check ( public.is_admin() );

-- 4. Funcție pentru actualizarea automată a 'updated_at'
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_updated_at on public.posts;
create trigger set_updated_at
before update on public.posts
for each row
execute function public.handle_updated_at();

-- 4b. Integritate postări: author_id nu poate fi falsificat, published_at se completează la publicare
create or replace function public.posts_enforce_integrity()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    -- clientul nu poate alege autorul; service_role (auth.uid() null) își păstrează valoarea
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

-- 5. Tabel pentru setările site-ului
create table if not exists public.site_settings (
  id text primary key,
  value jsonb not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.site_settings enable row level security;

-- Politici: Oricine poate citi setările, doar adminii le pot modifica
drop policy if exists "Anyone can view site settings" on public.site_settings;
create policy "Anyone can view site settings"
  on public.site_settings for select
  using ( true );

drop policy if exists "Authenticated users can manage site settings" on public.site_settings;
drop policy if exists "Admins can manage site settings" on public.site_settings;
create policy "Admins can manage site settings"
  on public.site_settings for all
  to authenticated
  using ( public.is_admin() )
  with check ( public.is_admin() );

-- Trigger pentru updated_at
drop trigger if exists set_site_settings_updated_at on public.site_settings;
create trigger set_site_settings_updated_at
before update on public.site_settings
for each row
execute function public.handle_updated_at();

-- Date inițiale pentru setări
insert into public.site_settings (id, value)
values 
  ('general', '{"site_name": "Bârnova Village", "site_description": "Portalul oficial al comunei Bârnova", "contact_email": "contact@primariabarnova.ro"}'::jsonb),
  ('features', '{"show_news": true, "show_weather": false, "show_stats": true, "sarcastic_mode": false}'::jsonb)
on conflict (id) do nothing;

-- Patch atomic pentru setări (vezi migrarea 20261202_atomic_settings_and_slugs.sql)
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
