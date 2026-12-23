-- ============================================================
-- Natal dos Mais Mais (pasta /natal)
-- Cole tudo no SQL Editor do Supabase e clique em Run. Uma vez só.
-- Pode rodar de novo sem perder nada.
--
-- As tabelas ficam trancadas: ninguém lê nem escreve direto nelas.
-- Tudo passa pelas funções mm_*, que exigem a palavra do grupo.
--
-- Esqueceu a palavra do grupo? Rode:  delete from public.mm_config;
-- e abra o site para criar outra (fotos e mensagens continuam lá).
-- ============================================================
create sequence if not exists public.mm_rev;

create table if not exists public.mm_config (
  id boolean primary key default true check (id),
  palavra text not null,
  dono text not null
);
create table if not exists public.mm_midia (
  id uuid primary key default gen_random_uuid(),
  dados text not null
);
create table if not exists public.mm_enfeites (
  id uuid primary key default gen_random_uuid(),
  chave text not null unique,
  nome text not null check (char_length(nome) between 1 and 40),
  mensagem text not null check (char_length(mensagem) between 1 and 400),
  foto uuid not null references public.mm_midia(id),
  criado timestamptz not null default now(),
  apagado boolean not null default false,
  rev bigint not null
);
create table if not exists public.mm_mensagens (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null references public.mm_enfeites(id),
  tipo text not null check (tipo in ('texto','foto','audio')),
  texto text not null default '' check (char_length(texto) <= 1000),
  midia uuid references public.mm_midia(id),
  segundos int not null default 0,
  criado timestamptz not null default now(),
  apagado boolean not null default false,
  rev bigint not null
);
create index if not exists mm_enfeites_rev on public.mm_enfeites(rev);
create index if not exists mm_mensagens_rev on public.mm_mensagens(rev);
create index if not exists mm_mensagens_autor on public.mm_mensagens(autor, criado);

alter table public.mm_config enable row level security;
alter table public.mm_midia enable row level security;
alter table public.mm_enfeites enable row level security;
alter table public.mm_mensagens enable row level security;
revoke all on public.mm_config, public.mm_midia, public.mm_enfeites, public.mm_mensagens from public, anon, authenticated;
revoke all on sequence public.mm_rev from public, anon, authenticated;

-- ---------- funções internas ----------
create or replace function public.mm_hash(t text) returns text
language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(t, 'UTF8')), 'hex')
$$;

create or replace function public.mm_confere(p_palavra text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.mm_config where palavra = public.mm_hash(lower(trim(p_palavra)))) then
    raise exception 'palavra_errada';
  end if;
end $$;

-- A trava faz as revisões serem gravadas em ordem, para ninguém perder novidade.
create or replace function public.mm_proxima() returns bigint
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(25122512);
  return nextval('public.mm_rev');
end $$;

create or replace function public.mm_guarda(p_dados text, p_tipo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if p_dados is null
     or length(p_dados) > (case p_tipo when 'audio' then 2000000 else 900000 end)
     or left(p_dados, 80) !~ (case p_tipo when 'audio'
          then '^data:audio/(mp4|webm|ogg|aac|mpeg)(;codecs=[a-zA-Z0-9.]+)?;base64,'
          else '^data:image/(jpeg|png|webp);base64,' end) then
    raise exception 'arquivo_invalido';
  end if;
  insert into public.mm_midia(dados) values (p_dados) returning id into v;
  return v;
end $$;

-- ---------- funções que o site chama ----------
create or replace function public.mm_estado() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('criado', exists (select 1 from public.mm_config))
$$;

create or replace function public.mm_criar(p_palavra text, p_chave text) returns json
language plpgsql security definer set search_path = '' as $$
begin
  if char_length(trim(p_palavra)) < 6 or char_length(p_chave) < 20 then raise exception 'palavra_curta'; end if;
  insert into public.mm_config(palavra, dono)
    values (public.mm_hash(lower(trim(p_palavra))), public.mm_hash(p_chave)) on conflict do nothing;
  if not found then raise exception 'ja_criado'; end if;
  return json_build_object('ok', true);
end $$;

create or replace function public.mm_novidades(p_palavra text, p_chave text, p_desde bigint) returns json
language plpgsql stable security definer set search_path = '' as $$
declare v_eu uuid; v_enf json; v_msg json; v_qtd int; v_ult bigint; v_enf_ult bigint;
begin
  perform public.mm_confere(p_palavra);
  select id into v_eu from public.mm_enfeites where chave = public.mm_hash(p_chave) and not apagado;
  select coalesce(json_agg(json_build_object('id', id, 'nome', nome, 'mensagem', mensagem, 'foto', foto,
      'criado', criado, 'apagado', apagado) order by criado), '[]'::json), max(rev)
    into v_enf, v_enf_ult from public.mm_enfeites where rev > p_desde;
  select coalesce(json_agg(json_build_object('id', m.id, 'autor', m.autor, 'tipo', m.tipo,
      'texto', case when m.apagado then '' else m.texto end, 'midia', case when m.apagado then null else m.midia end,
      'segundos', m.segundos, 'criado', m.criado, 'apagado', m.apagado) order by m.rev), '[]'::json), count(*), max(m.rev)
    into v_msg, v_qtd, v_ult
    from (select * from public.mm_mensagens where rev > p_desde order by rev limit 500) m;
  return json_build_object('eu', v_eu,
    'dono', exists (select 1 from public.mm_config where dono = public.mm_hash(p_chave)),
    'enfeites', v_enf, 'mensagens', v_msg, 'mais', v_qtd = 500,
    'rev', case when v_qtd = 500 then v_ult else greatest(p_desde, coalesce(v_ult, 0), coalesce(v_enf_ult, 0)) end);
end $$;

create or replace function public.mm_ver(p_palavra text, p_id uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.mm_confere(p_palavra);
  return (select dados from public.mm_midia where id = p_id);
end $$;

-- Cria a bolinha da pessoa, ou atualiza a que ela já tem. Sem foto nova, mantém a atual.
create or replace function public.mm_enfeitar(p_palavra text, p_chave text, p_nome text, p_mensagem text, p_foto text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_velha uuid; v_foto uuid; v_rev bigint;
begin
  perform public.mm_confere(p_palavra);
  if char_length(coalesce(p_chave, '')) < 20 then raise exception 'chave_invalida'; end if;
  v_rev := public.mm_proxima();
  select id, foto into v_id, v_velha from public.mm_enfeites where chave = public.mm_hash(p_chave);
  if v_id is null and (select count(*) from public.mm_enfeites where not apagado) >= 120 then raise exception 'arvore_cheia'; end if;
  if p_foto is null and v_id is not null then v_foto := v_velha; else v_foto := public.mm_guarda(p_foto, 'foto'); end if;
  if v_id is null then
    insert into public.mm_enfeites(chave, nome, mensagem, foto, rev)
      values (public.mm_hash(p_chave), trim(p_nome), trim(p_mensagem), v_foto, v_rev) returning id into v_id;
  else
    update public.mm_enfeites set nome = trim(p_nome), mensagem = trim(p_mensagem), foto = v_foto, apagado = false, rev = v_rev where id = v_id;
    if v_foto <> v_velha then delete from public.mm_midia where id = v_velha; end if;
  end if;
  return json_build_object('id', v_id);
end $$;

create or replace function public.mm_enviar(p_palavra text, p_chave text, p_tipo text, p_texto text, p_midia text, p_segundos int) returns json
language plpgsql security definer set search_path = '' as $$
declare v_autor uuid; v_id uuid; v_midia uuid; v_rev bigint;
begin
  perform public.mm_confere(p_palavra);
  select id into v_autor from public.mm_enfeites where chave = public.mm_hash(p_chave) and not apagado;
  if v_autor is null then raise exception 'sem_bolinha'; end if;
  if (select count(*) from public.mm_mensagens where autor = v_autor and criado > now() - interval '1 minute') >= 20 then
    raise exception 'devagar';
  end if;
  if p_tipo = 'texto' then
    if trim(coalesce(p_texto, '')) = '' then raise exception 'vazia'; end if;
  else
    v_midia := public.mm_guarda(p_midia, p_tipo);
  end if;
  v_rev := public.mm_proxima();
  insert into public.mm_mensagens(autor, tipo, texto, midia, segundos, rev)
    values (v_autor, p_tipo, trim(coalesce(p_texto, '')), v_midia, least(greatest(coalesce(p_segundos, 0), 0), 600), v_rev)
    returning id into v_id;
  return json_build_object('id', v_id);
end $$;

-- Cada um apaga o que é seu; quem criou a palavra do grupo apaga qualquer coisa.
create or replace function public.mm_apagar(p_palavra text, p_chave text, p_oque text, p_id uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare v_chave text := public.mm_hash(p_chave); v_dono boolean; v_midia uuid; v_rev bigint;
begin
  perform public.mm_confere(p_palavra);
  select exists (select 1 from public.mm_config where dono = v_chave) into v_dono;
  v_rev := public.mm_proxima();
  if p_oque = 'enfeite' then
    update public.mm_enfeites set apagado = true, rev = v_rev where id = p_id and (v_dono or chave = v_chave);
    if not found then raise exception 'nao_pode'; end if;
  else
    select m.midia into v_midia from public.mm_mensagens m join public.mm_enfeites e on e.id = m.autor
      where m.id = p_id and (v_dono or e.chave = v_chave) and not m.apagado;
    if not found then raise exception 'nao_pode'; end if;
    update public.mm_mensagens set apagado = true, texto = '', midia = null, rev = v_rev where id = p_id;
    delete from public.mm_midia where id = v_midia;
  end if;
  return json_build_object('ok', true);
end $$;

revoke all on function public.mm_hash(text), public.mm_confere(text), public.mm_proxima(), public.mm_guarda(text, text) from public, anon, authenticated;
revoke all on function public.mm_estado(), public.mm_criar(text, text), public.mm_novidades(text, text, bigint), public.mm_ver(text, uuid),
  public.mm_enfeitar(text, text, text, text, text), public.mm_enviar(text, text, text, text, text, int), public.mm_apagar(text, text, text, uuid) from public;
grant execute on function public.mm_estado(), public.mm_criar(text, text), public.mm_novidades(text, text, bigint), public.mm_ver(text, uuid),
  public.mm_enfeitar(text, text, text, text, text), public.mm_enviar(text, text, text, text, text, int), public.mm_apagar(text, text, text, uuid) to anon, authenticated;

notify pgrst, 'reload schema';
