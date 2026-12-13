-- Execute no editor SQL do Supabase após criar o projeto.
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('task','mind','note','meeting','focus')),
  title text not null check (char_length(title) between 1 and 300),
  body text not null default '',
  status text not null default 'open' check (status in ('open','done')),
  priority text not null default 'normal' check (priority in ('low','normal','high')),
  due_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists items_user_kind_due_idx on public.items(user_id, kind, due_at);
alter table public.items enable row level security;
drop policy if exists "read own items" on public.items;
create policy "read own items" on public.items for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "insert own items" on public.items;
create policy "insert own items" on public.items for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "update own items" on public.items;
create policy "update own items" on public.items for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "delete own items" on public.items;
create policy "delete own items" on public.items for delete to authenticated using (user_id = (select auth.uid()));
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists items_updated_at on public.items;
create trigger items_updated_at before update on public.items for each row execute function public.set_updated_at();

-- ============================================================
-- BASE Links (pasta /links): seus links sincronizados entre
-- computador, celular e tablet. Pode rodar este bloco sozinho.
-- ============================================================
create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  url text not null check (url ~* '^https?://' and char_length(url) <= 4000),
  category text not null default 'Outros' check (char_length(category) between 1 and 60),
  keywords text not null default '',
  image text not null default '',
  favorite boolean not null default false,
  needs_review boolean not null default false,
  position integer not null default 0,
  click_count integer not null default 0,
  last_opened_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists links_user_position_idx on public.links(user_id, position);
alter table public.links enable row level security;
drop policy if exists "read own links" on public.links;
create policy "read own links" on public.links for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "insert own links" on public.links;
create policy "insert own links" on public.links for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "update own links" on public.links;
create policy "update own links" on public.links for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "delete own links" on public.links;
create policy "delete own links" on public.links for delete to authenticated using (user_id = (select auth.uid()));
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists links_updated_at on public.links;
create trigger links_updated_at before update on public.links for each row execute function public.set_updated_at();

-- Conta um clique sem conflito entre aparelhos (usado em "Mais usados").
create or replace function public.open_link(link_id uuid) returns void
language sql security invoker set search_path = public as $$
  update public.links set click_count = click_count + 1, last_opened_at = now()
  where id = link_id and user_id = (select auth.uid());
$$;
grant execute on function public.open_link(uuid) to authenticated;

-- Tempo real: uma mudança feita num aparelho aparece nos outros na hora.
do $$ begin
  alter publication supabase_realtime add table public.links;
exception when duplicate_object then null; when undefined_object then null;
end $$;
