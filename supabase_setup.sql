-- =========================================================
-- Настройка таблицы и функций для Портфолио в Supabase
-- Проект: cpdkkzkizftmuceydyqp
-- =========================================================

-- 1. Создаём таблицу для хранения данных портфолио
create table if not exists public.portfolio_config (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Включаем защиту строк (Row Level Security)
alter table public.portfolio_config enable row level security;

-- 3. Разрешаем всем посетителям сайта читать данные (SELECT)
drop policy if exists "Public read portfolio_config" on public.portfolio_config;
create policy "Public read portfolio_config"
  on public.portfolio_config
  for select
  using (true);

grant select on public.portfolio_config to anon, authenticated;

-- 4. Функция проверки пароля администратора (по умолчанию 808)
create or replace function public.verify_portfolio_admin(p_code text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_expected text;
begin
  select coalesce(data->'settings'->>'adminPassword', '808')
    into v_expected
    from public.portfolio_config
   where id = 'main';

  if v_expected is null or v_expected = '' then
    v_expected := '808';
  end if;

  return coalesce(p_code, '') = v_expected;
end;
$$;

-- 5. Функция безопасного сохранения данных портфолио (INSERT / UPDATE)
create or replace function public.save_portfolio_config(p_code text, p_data jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.verify_portfolio_admin(p_code) then
    raise exception 'Invalid admin password' using errcode = '28000';
  end if;

  insert into public.portfolio_config (id, data, updated_at)
  values ('main', p_data, now())
  on conflict (id) do update
    set data = excluded.data,
        updated_at = now();

  return jsonb_build_object(
    'ok', true,
    'updated_at', now()
  );
end;
$$;

grant execute on function public.verify_portfolio_admin(text) to anon, authenticated;
grant execute on function public.save_portfolio_config(text, jsonb) to anon, authenticated;
