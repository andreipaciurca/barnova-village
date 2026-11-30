-- Admin allow-list. Before this migration every signed-in user (anyone who requested a magic link)
-- could manage posts and settings. After it, only emails listed in public.admins can.
--
-- Provision BEFORE deploying the app version that calls is_admin():
--   insert into public.admins (email) values ('you@example.com');
-- Revoke:
--   delete from public.admins where email = 'you@example.com';

create table if not exists public.admins (
  email text primary key check (email = lower(email))
);
alter table public.admins enable row level security;
-- No policies on purpose: the table is invisible to anon/authenticated clients.

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "Authenticated users can manage posts" on public.posts;
create policy "Admins can manage posts"
  on public.posts for all
  to authenticated
  using ( public.is_admin() )
  with check ( public.is_admin() );

drop policy if exists "Authenticated users can manage site settings" on public.site_settings;
create policy "Admins can manage site settings"
  on public.site_settings for all
  to authenticated
  using ( public.is_admin() )
  with check ( public.is_admin() );
