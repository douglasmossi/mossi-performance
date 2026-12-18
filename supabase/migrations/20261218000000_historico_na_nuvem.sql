-- Mossi Performance 1.6: histórico na nuvem.
-- Princípios: só o dono lê e escreve (RLS), nada é apagado de verdade pelo app
-- (exclusão vira "lápide"), toda versão anterior de um registro fica arquivada
-- e o app envia cópias completas (backups) que não podem ser alteradas.

-- Sessões de musculação (cada item de history no app)
create table public.workout_sessions (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (id ~ '^[a-z0-9]{1,64}$'),
  letter text check (letter in ('A', 'B', 'C')),
  session_date timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 200000),
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Sessões de mobilidade (cada item de mobility.history no app)
create table public.mobility_sessions (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (id ~ '^[a-z0-9]{1,64}$'),
  session_date timestamptz,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 200000),
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Fichas, exercícios cadastrados, cópias de fichas e rotinas de mobilidade (uma linha por usuário)
create table public.app_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 1000000),
  updated_at timestamptz not null default now()
);

-- Cópias completas do app (como o "Exportar backup JSON"), só inclusão
create table public.backups (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  app_version text check (char_length(app_version) <= 40),
  reason text check (char_length(reason) <= 40),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 5000000)
);
create index backups_user_created_idx on public.backups (user_id, created_at desc);

-- Versões anteriores de qualquer registro alterado (preenchida por gatilho)
create table public.record_versions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  table_name text not null,
  record_id text not null,
  data jsonb not null,
  deleted boolean not null default false,
  valid_until timestamptz not null default now()
);
create index record_versions_lookup_idx on public.record_versions (user_id, table_name, record_id);

-- Gatilho: antes de alterar um registro, guarda a versão anterior e atualiza updated_at
create or replace function public.keep_previous_version()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if old.data is distinct from new.data
     or (to_jsonb(old) ? 'deleted' and (to_jsonb(old) ->> 'deleted') is distinct from (to_jsonb(new) ->> 'deleted')) then
    insert into public.record_versions (user_id, table_name, record_id, data, deleted)
    values (
      old.user_id,
      tg_table_name,
      coalesce(to_jsonb(old) ->> 'id', old.user_id::text),
      old.data,
      coalesce((to_jsonb(old) ->> 'deleted')::boolean, false)
    );
  end if;
  new.user_id := old.user_id;
  new.updated_at := now();
  return new;
end;
$$;

create trigger workout_sessions_keep_version before update on public.workout_sessions
  for each row execute function public.keep_previous_version();
create trigger mobility_sessions_keep_version before update on public.mobility_sessions
  for each row execute function public.keep_previous_version();
create trigger app_settings_keep_version before update on public.app_settings
  for each row execute function public.keep_previous_version();

-- Segurança: RLS em tudo, só o dono; sem exclusão pelo app; nada para visitantes sem login
alter table public.workout_sessions enable row level security;
alter table public.mobility_sessions enable row level security;
alter table public.app_settings enable row level security;
alter table public.backups enable row level security;
alter table public.record_versions enable row level security;

revoke all on public.workout_sessions, public.mobility_sessions, public.app_settings,
  public.backups, public.record_versions from anon, authenticated;
grant select, insert, update on public.workout_sessions, public.mobility_sessions, public.app_settings to authenticated;
grant select, insert on public.backups, public.record_versions to authenticated;

create policy "dono lê" on public.workout_sessions for select to authenticated using ((select auth.uid()) = user_id);
create policy "dono inclui" on public.workout_sessions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "dono altera" on public.workout_sessions for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "dono lê" on public.mobility_sessions for select to authenticated using ((select auth.uid()) = user_id);
create policy "dono inclui" on public.mobility_sessions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "dono altera" on public.mobility_sessions for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "dono lê" on public.app_settings for select to authenticated using ((select auth.uid()) = user_id);
create policy "dono inclui" on public.app_settings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "dono altera" on public.app_settings for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "dono lê" on public.backups for select to authenticated using ((select auth.uid()) = user_id);
create policy "dono inclui" on public.backups for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "dono lê" on public.record_versions for select to authenticated using ((select auth.uid()) = user_id);
create policy "dono inclui" on public.record_versions for insert to authenticated with check ((select auth.uid()) = user_id);

-- App de um único dono: depois que a primeira conta existe, ninguém mais consegue se cadastrar
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.only_one_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from auth.users) then
    raise exception 'Cadastro fechado: este app tem um único dono.';
  end if;
  return new;
end;
$$;
revoke all on function private.only_one_account() from public, anon, authenticated;

create trigger only_one_account before insert on auth.users
  for each row execute function private.only_one_account();
