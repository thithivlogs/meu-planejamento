-- ============================================================
-- Virada do Time de Trade, São Luís e Belém (pasta /virada)
-- Cole tudo no SQL Editor do Supabase e clique em Run. Uma vez só.
-- Pode rodar de novo sem perder nada. Não mexe em nada do site de Natal.
--
-- As tabelas ficam trancadas: ninguém lê nem escreve direto nelas.
-- Tudo passa pelas funções vr_*, que exigem a palavra do grupo.
--
-- Esqueceu a palavra do grupo? Rode:  delete from public.vr_config;
-- e abra o site para criar outra (fotos e mensagens continuam lá).
-- ============================================================
create sequence if not exists public.vr_rev;

create table if not exists public.vr_config (
  id boolean primary key default true check (id),
  palavra text not null,
  dono text not null
);
create table if not exists public.vr_midia (
  id uuid primary key default gen_random_uuid(),
  dados text not null
);
create table if not exists public.vr_lanternas (
  id uuid primary key default gen_random_uuid(),
  chave text not null unique,
  nome text not null check (char_length(nome) between 1 and 40),
  mensagem text not null check (char_length(mensagem) between 1 and 400),
  cidade text not null check (cidade in ('sl','be')),
  conquista text not null default '' check (char_length(conquista) <= 300),
  foto uuid not null references public.vr_midia(id),
  criado timestamptz not null default now(),
  apagado boolean not null default false,
  rev bigint not null
);
create table if not exists public.vr_mensagens (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null references public.vr_lanternas(id),
  tipo text not null check (tipo in ('texto','foto','audio')),
  texto text not null default '' check (char_length(texto) <= 1000),
  midia uuid references public.vr_midia(id),
  segundos int not null default 0,
  criado timestamptz not null default now(),
  apagado boolean not null default false,
  rev bigint not null
);
alter table public.vr_mensagens add column if not exists missao text check (char_length(missao) <= 300);
alter table public.vr_mensagens add column if not exists presente smallint;
-- Momento da viagem por 2026: 1 é janeiro, 12 é dezembro.
alter table public.vr_mensagens add column if not exists mes smallint check (mes between 1 and 12);

-- Carta para o futuro: uma por pessoa, só o dono lê e só a partir de dezembro de 2027.
create table if not exists public.vr_cartas (
  autor uuid primary key references public.vr_lanternas(id),
  texto text not null check (char_length(texto) between 1 and 2000),
  criado timestamptz not null default now()
);

-- Avisos no celular: quem ativou, o que aconteceu e a chave que assina o envio.
create table if not exists public.vr_avisos (
  id bigint generated always as identity primary key,
  autor uuid not null references public.vr_lanternas(id),
  tipo text not null,
  texto text not null default '',
  ref uuid,
  criado timestamptz not null default now()
);
create table if not exists public.vr_inscritos (
  endereco text primary key,
  chave text not null,
  pedido bigint,
  criado timestamptz not null default now()
);
create table if not exists public.vr_vapid (
  id boolean primary key default true check (id),
  privada numeric not null,
  publica text not null
);
create table if not exists public.vr_passes (
  destino text primary key,
  passe text not null,
  ate timestamptz not null
);
create index if not exists vr_lanternas_rev on public.vr_lanternas(rev);
create index if not exists vr_mensagens_rev on public.vr_mensagens(rev);
create index if not exists vr_mensagens_autor on public.vr_mensagens(autor, criado);

alter table public.vr_cartas enable row level security;
alter table public.vr_config enable row level security;
alter table public.vr_midia enable row level security;
alter table public.vr_lanternas enable row level security;
alter table public.vr_mensagens enable row level security;
alter table public.vr_avisos enable row level security;
alter table public.vr_inscritos enable row level security;
alter table public.vr_vapid enable row level security;
alter table public.vr_passes enable row level security;
revoke all on public.vr_cartas, public.vr_config, public.vr_midia, public.vr_lanternas, public.vr_mensagens,
  public.vr_avisos, public.vr_inscritos, public.vr_vapid, public.vr_passes from public, anon, authenticated;
revoke all on sequence public.vr_rev from public, anon, authenticated;

-- ---------- funções internas ----------
create or replace function public.vr_hash(t text) returns text
language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(t, 'UTF8')), 'hex')
$$;

create or replace function public.vr_confere(p_palavra text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.vr_config where palavra = public.vr_hash(lower(trim(p_palavra)))) then
    raise exception 'palavra_errada';
  end if;
end $$;

-- A trava faz as revisões serem gravadas em ordem, para ninguém perder novidade.
create or replace function public.vr_proxima() returns bigint
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(31122627);
  return nextval('public.vr_rev');
end $$;

create or replace function public.vr_guarda(p_dados text, p_tipo text) returns uuid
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
  insert into public.vr_midia(dados) values (p_dados) returning id into v;
  return v;
end $$;

-- ---------- avisos no celular (Web Push) ----------
-- O banco assina e envia sozinho, sem servidor extra. O envio usa a extensão pg_net.
do $$ begin
  create extension if not exists pg_net;
exception when others then raise notice 'pg_net indisponível: o site funciona, mas sem avisos no celular (%)', sqlerrm;
end $$;

create or replace function public.vr_num(b bytea) returns numeric
language plpgsql immutable set search_path = '' as $$
declare r numeric := 0;
begin
  for i in 0..length(b) - 1 loop r := r * 256 + get_byte(b, i); end loop;
  return r;
end $$;

create or replace function public.vr_b32(n numeric) returns bytea
language plpgsql immutable set search_path = '' as $$
declare b bytea := decode(repeat('00', 32), 'hex'); r numeric := n;
begin
  for i in reverse 31..0 loop b := set_byte(b, i, (r % 256)::int); r := div(r, 256); end loop;
  return b;
end $$;

create or replace function public.vr_b64(b bytea) returns text
language sql immutable set search_path = '' as $$
  select translate(encode(b, 'base64'), E'+/=\n', '-_')
$$;

create or replace function public.vr_inverso(a numeric, m numeric) returns numeric
language plpgsql immutable set search_path = '' as $$
declare r0 numeric := m; r1 numeric := ((a % m) + m) % m; t0 numeric := 0; t1 numeric := 1; q numeric; x numeric;
begin
  while r1 <> 0 loop
    q := div(r0, r1); x := r0 - q * r1; r0 := r1; r1 := x; x := t0 - q * t1; t0 := t1; t1 := x;
  end loop;
  return ((t0 % m) + m) % m;
end $$;

-- Multiplica o ponto base da curva P-256 por k.
create or replace function public.vr_ponto(k numeric) returns numeric[]
language plpgsql immutable set search_path = '' as $$
declare
  p constant numeric := 115792089210356248762697446949407573530086143415290314195533631308867097853951;
  gx constant numeric := 48439561293906451759052585252797914202762949526041747995844080717082404635286;
  gy constant numeric := 36134250956749795798585127919587881956611106672985015071877198253568414405109;
  b bytea := public.vr_b32(k); x numeric; y numeric; z numeric := 0;
  d numeric; g numeric; e numeric; a numeric; h numeric; r numeric; h2 numeric; h3 numeric; v numeric; x3 numeric;
begin
  for i in 0..31 loop
    for j in reverse 7..0 loop
      if z <> 0 then
        d := z * z % p; g := y * y % p; e := x * g % p; a := 3 * (x - d) * (x + d) % p;
        x3 := (a * a - 8 * e) % p; z := ((y + z) * (y + z) - g - d) % p;
        y := (a * (4 * e - x3) - 8 * g * g) % p; x := x3;
      end if;
      if get_bit(b, i * 8 + j) = 1 then
        if z = 0 then x := gx; y := gy; z := 1;
        else
          d := z * z % p; h := (gx * d - x) % p; r := (gy * d % p * z - y) % p;
          h2 := h * h % p; h3 := h2 * h % p; v := x * h2 % p;
          x3 := (r * r - h3 - 2 * v) % p; y := (r * (v - x3) - y * h3) % p; x := x3; z := z * h % p;
        end if;
      end if;
    end loop;
  end loop;
  a := public.vr_inverso(z, p); h := a * a % p;
  return array[((x * h % p) + p) % p, ((y * h % p * a % p) + p) % p];
end $$;

create or replace function public.vr_sorteio() returns numeric
language sql volatile set search_path = '' as $$
  select public.vr_num(sha256(uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid())))
    % 115792089210356248762697446949407573529996955224135760342422259061068512044368 + 1
$$;

do $$ declare v_k numeric; v_p numeric[]; begin
  if not exists (select 1 from public.vr_vapid) then
    v_k := public.vr_sorteio(); v_p := public.vr_ponto(v_k);
    insert into public.vr_vapid(privada, publica)
      values (v_k, public.vr_b64(decode('04', 'hex') || public.vr_b32(v_p[1]) || public.vr_b32(v_p[2])));
  end if;
end $$;

-- Passe assinado (ES256) que os serviços do Google, da Apple e da Mozilla exigem. Vale 12 horas.
create or replace function public.vr_passe(p_destino text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  n constant numeric := 115792089210356248762697446949407573529996955224135760342422259061068512044369;
  v text; v_k numeric; v_r numeric; v_s numeric; v_d numeric;
begin
  select passe into v from public.vr_passes where destino = p_destino and ate > now() + interval '1 hour';
  if v is not null then return v; end if;
  select privada into v_d from public.vr_vapid;
  v := public.vr_b64(convert_to('{"typ":"JWT","alg":"ES256"}', 'UTF8')) || '.' || public.vr_b64(convert_to(
    json_build_object('aud', p_destino, 'exp', extract(epoch from now() + interval '12 hours')::bigint, 'sub', 'https://thithivlogs.github.io')::text, 'UTF8'));
  v_k := public.vr_sorteio();
  v_r := (public.vr_ponto(v_k))[1] % n;
  v_s := public.vr_inverso(v_k, n) * ((public.vr_num(sha256(convert_to(v, 'UTF8'))) + v_r * v_d) % n) % n;
  v := v || '.' || public.vr_b64(public.vr_b32(v_r) || public.vr_b32(v_s));
  insert into public.vr_passes(destino, passe, ate) values (p_destino, v, now() + interval '12 hours')
    on conflict (destino) do update set passe = excluded.passe, ate = excluded.ate;
  return v;
end $$;

-- Registra o acontecimento e acorda os celulares inscritos. Se o envio falhar, a mensagem é salva do mesmo jeito.
create or replace function public.vr_avisa(p_autor uuid, p_tipo text, p_texto text, p_ref uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v record; v_pub text; v_pedido bigint;
begin
  insert into public.vr_avisos(autor, tipo, texto, ref) values (p_autor, p_tipo, left(coalesce(p_texto, ''), 160), p_ref);
  delete from public.vr_avisos where criado < now() - interval '3 days';
  begin
    begin
      delete from public.vr_inscritos i using net._http_response r where r.id = i.pedido and r.status_code in (404, 410);
    exception when others then null; end;
    select publica into v_pub from public.vr_vapid;
    for v in select endereco from public.vr_inscritos where chave <> (select chave from public.vr_lanternas where id = p_autor) loop
      v_pedido := net.http_post(url := v.endereco, body := null::jsonb, headers := jsonb_build_object(
        'Content-Type', 'application/json', 'TTL', '86400', 'Urgency', 'high',
        'Authorization', 'vapid t=' || public.vr_passe(substring(v.endereco from '^https://[^/]+')) || ', k=' || v_pub));
      update public.vr_inscritos set pedido = v_pedido where endereco = v.endereco;
    end loop;
  exception when others then raise warning 'aviso não enviado: %', sqlerrm;
  end;
end $$;

-- ---------- funções que o site chama ----------
create or replace function public.vr_push(p_palavra text) returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.vr_confere(p_palavra);
  return json_build_object('chave', case when exists (select 1 from pg_catalog.pg_extension where extname = 'pg_net') then (select publica from public.vr_vapid) end,
    'ultimo', (select coalesce(max(id), 0) from public.vr_avisos));
end $$;

create or replace function public.vr_inscrever(p_palavra text, p_chave text, p_endereco text, p_liga boolean) returns json
language plpgsql security definer set search_path = '' as $$
declare v_chave text := public.vr_hash(p_chave);
begin
  perform public.vr_confere(p_palavra);
  if not p_liga then delete from public.vr_inscritos where endereco = p_endereco and chave = v_chave; return json_build_object('ok', true); end if;
  if char_length(coalesce(p_chave, '')) < 20 or char_length(p_endereco) > 1000 or p_endereco !~
    '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)+google\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com)/' then
    raise exception 'endereco_invalido';
  end if;
  insert into public.vr_inscritos(endereco, chave) values (p_endereco, v_chave)
    on conflict (endereco) do update set chave = excluded.chave, criado = now();
  delete from public.vr_inscritos where endereco in (select endereco from public.vr_inscritos where chave = v_chave order by criado desc offset 5);
  delete from public.vr_inscritos where endereco in (select endereco from public.vr_inscritos order by criado desc offset 300);
  return json_build_object('ok', true);
end $$;

create or replace function public.vr_ver_avisos(p_palavra text, p_chave text, p_desde bigint) returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.vr_confere(p_palavra);
  return json_build_object('ultimo', (select coalesce(max(id), p_desde) from public.vr_avisos), 'avisos', (
    select coalesce(json_agg(json_build_object('id', a.id, 'nome', a.nome, 'tipo', a.tipo, 'texto', a.texto) order by a.id), '[]'::json) from (
      select v.id, e.nome, v.tipo, v.texto from public.vr_avisos v
        join public.vr_lanternas e on e.id = v.autor left join public.vr_mensagens m on m.id = v.ref
        where v.id > p_desde and e.chave <> public.vr_hash(p_chave) and not e.apagado and not coalesce(m.apagado, false)
        order by v.id desc limit 8) a));
end $$;

create or replace function public.vr_estado() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('criado', exists (select 1 from public.vr_config))
$$;

create or replace function public.vr_criar(p_palavra text, p_chave text) returns json
language plpgsql security definer set search_path = '' as $$
begin
  if char_length(trim(p_palavra)) < 6 or char_length(p_chave) < 20 then raise exception 'palavra_curta'; end if;
  insert into public.vr_config(palavra, dono)
    values (public.vr_hash(lower(trim(p_palavra))), public.vr_hash(p_chave)) on conflict do nothing;
  if not found then raise exception 'ja_criado'; end if;
  return json_build_object('ok', true);
end $$;

create or replace function public.vr_novidades(p_palavra text, p_chave text, p_desde bigint) returns json
language plpgsql stable security definer set search_path = '' as $$
declare v_eu uuid; v_enf json; v_msg json; v_qtd int; v_ult bigint; v_enf_ult bigint;
begin
  perform public.vr_confere(p_palavra);
  select id into v_eu from public.vr_lanternas where chave = public.vr_hash(p_chave) and not apagado;
  select coalesce(json_agg(json_build_object('id', id, 'nome', nome, 'mensagem', mensagem, 'cidade', cidade, 'conquista', conquista, 'foto', foto,
      'criado', criado, 'apagado', apagado) order by criado), '[]'::json), max(rev)
    into v_enf, v_enf_ult from public.vr_lanternas where rev > p_desde;
  select coalesce(json_agg(json_build_object('id', m.id, 'autor', m.autor, 'tipo', m.tipo,
      'texto', case when m.apagado then '' else m.texto end, 'midia', case when m.apagado then null else m.midia end,
      'missao', case when m.apagado then null else m.missao end, 'presente', m.presente, 'mes', m.mes,
      'segundos', m.segundos, 'criado', m.criado, 'apagado', m.apagado) order by m.rev), '[]'::json), count(*), max(m.rev)
    into v_msg, v_qtd, v_ult
    from (select * from public.vr_mensagens where rev > p_desde order by rev limit 500) m;
  return json_build_object('eu', v_eu,
    'dono', exists (select 1 from public.vr_config where dono = public.vr_hash(p_chave)),
    'lanternas', v_enf, 'mensagens', v_msg, 'mais', v_qtd = 500,
    'rev', case when v_qtd = 500 then v_ult else greatest(p_desde, coalesce(v_ult, 0), coalesce(v_enf_ult, 0)) end);
end $$;

create or replace function public.vr_ver(p_palavra text, p_id uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.vr_confere(p_palavra);
  return (select dados from public.vr_midia where id = p_id);
end $$;

-- Solta a lanterna da pessoa, ou atualiza a que ela já tem. Sem foto nova, mantém a atual.
create or replace function public.vr_soltar(p_palavra text, p_chave text, p_nome text, p_cidade text, p_conquista text, p_mensagem text, p_foto text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_velha uuid; v_foto uuid; v_rev bigint; v_nova boolean;
begin
  perform public.vr_confere(p_palavra);
  if char_length(coalesce(p_chave, '')) < 20 then raise exception 'chave_invalida'; end if;
  v_rev := public.vr_proxima();
  select id, foto, apagado into v_id, v_velha, v_nova from public.vr_lanternas where chave = public.vr_hash(p_chave);
  if v_id is null and (select count(*) from public.vr_lanternas where not apagado) >= 120 then raise exception 'rio_cheio'; end if;
  if p_foto is null and v_id is not null then v_foto := v_velha; else v_foto := public.vr_guarda(p_foto, 'foto'); end if;
  if v_id is null then
    insert into public.vr_lanternas(chave, nome, cidade, conquista, mensagem, foto, rev)
      values (public.vr_hash(p_chave), trim(p_nome), p_cidade, trim(coalesce(p_conquista, '')), trim(p_mensagem), v_foto, v_rev) returning id into v_id;
  else
    update public.vr_lanternas set nome = trim(p_nome), cidade = p_cidade, conquista = trim(coalesce(p_conquista, '')), mensagem = trim(p_mensagem), foto = v_foto, apagado = false, rev = v_rev where id = v_id;
    if v_foto <> v_velha then delete from public.vr_midia where id = v_velha; end if;
  end if;
  if coalesce(v_nova, true) then perform public.vr_avisa(v_id, 'lanterna', trim(p_mensagem), null); end if;
  return json_build_object('id', v_id);
end $$;

create or replace function public.vr_grava(p_palavra text, p_chave text, p_tipo text, p_texto text, p_midia text, p_segundos int, p_missao text, p_presente int, p_mes int) returns json
language plpgsql security definer set search_path = '' as $$
declare v_autor uuid; v_id uuid; v_midia uuid; v_rev bigint;
begin
  perform public.vr_confere(p_palavra);
  select id into v_autor from public.vr_lanternas where chave = public.vr_hash(p_chave) and not apagado;
  if v_autor is null then raise exception 'sem_lanterna'; end if;
  if (select count(*) from public.vr_mensagens where autor = v_autor and criado > now() - interval '1 minute') >= 20 then
    raise exception 'devagar';
  end if;
  if p_tipo = 'texto' then
    if trim(coalesce(p_texto, '')) = '' then raise exception 'vazia'; end if;
  else
    v_midia := public.vr_guarda(p_midia, p_tipo);
  end if;
  v_rev := public.vr_proxima();
  insert into public.vr_mensagens(autor, tipo, texto, midia, segundos, missao, presente, mes, rev)
    values (v_autor, p_tipo, trim(coalesce(p_texto, '')), v_midia, least(greatest(coalesce(p_segundos, 0), 0), 600), nullif(trim(p_missao), ''), p_presente, p_mes, v_rev)
    returning id into v_id;
  if p_mes is not null then perform public.vr_avisa(v_autor, 'momento', (array['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'])[p_mes] || coalesce(': ' || nullif(trim(p_texto), ''), ''), v_id);
  elsif nullif(trim(p_missao), '') is not null then perform public.vr_avisa(v_autor, 'missao', p_missao, v_id);
  else perform public.vr_avisa(v_autor, p_tipo, p_texto, v_id); end if;
  return json_build_object('id', v_id);
end $$;

create or replace function public.vr_enviar(p_palavra text, p_chave text, p_tipo text, p_texto text, p_midia text, p_segundos int) returns json
language sql security definer set search_path = '' as $$
  select public.vr_grava(p_palavra, p_chave, p_tipo, p_texto, p_midia, p_segundos, null, null, null)
$$;

-- Resposta a uma missão das garrafas.
create or replace function public.vr_missao(p_palavra text, p_chave text, p_tipo text, p_texto text, p_midia text, p_segundos int, p_missao text, p_presente int) returns json
language sql security definer set search_path = '' as $$
  select public.vr_grava(p_palavra, p_chave, p_tipo, p_texto, p_midia, p_segundos, p_missao, p_presente, null)
$$;

-- Foto de um mês de 2026.
create or replace function public.vr_momento(p_palavra text, p_chave text, p_mes int, p_texto text, p_midia text) returns json
language sql security definer set search_path = '' as $$
  select public.vr_grava(p_palavra, p_chave, 'foto', p_texto, p_midia, 0, null, null, greatest(1, least(12, coalesce(p_mes, 1))))
$$;

-- Cada um apaga o que é seu; quem criou a palavra do grupo apaga qualquer coisa.
-- Guarda a carta (quando vem texto) e diz se ela existe. O texto só volta quando a data chega.
create or replace function public.vr_carta(p_palavra text, p_chave text, p_texto text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_autor uuid; v_carta public.vr_cartas; v_abre timestamptz := '2027-12-01 00:00:00-03';
begin
  perform public.vr_confere(p_palavra);
  select id into v_autor from public.vr_lanternas where chave = public.vr_hash(p_chave) and not apagado;
  if v_autor is null then raise exception 'sem_lanterna'; end if;
  if nullif(trim(p_texto), '') is not null and now() < v_abre then
    insert into public.vr_cartas(autor, texto) values (v_autor, trim(p_texto))
      on conflict (autor) do update set texto = excluded.texto, criado = now();
  end if;
  select * into v_carta from public.vr_cartas where autor = v_autor;
  return json_build_object('tem', v_carta.autor is not null, 'texto', case when now() >= v_abre then v_carta.texto end);
end $$;

create or replace function public.vr_apagar(p_palavra text, p_chave text, p_oque text, p_id uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare v_chave text := public.vr_hash(p_chave); v_dono boolean; v_midia uuid; v_rev bigint;
begin
  perform public.vr_confere(p_palavra);
  select exists (select 1 from public.vr_config where dono = v_chave) into v_dono;
  v_rev := public.vr_proxima();
  if p_oque = 'lanterna' then
    update public.vr_lanternas set apagado = true, rev = v_rev where id = p_id and (v_dono or chave = v_chave);
    if not found then raise exception 'nao_pode'; end if;
  else
    select m.midia into v_midia from public.vr_mensagens m join public.vr_lanternas e on e.id = m.autor
      where m.id = p_id and (v_dono or e.chave = v_chave) and not m.apagado;
    if not found then raise exception 'nao_pode'; end if;
    update public.vr_mensagens set apagado = true, texto = '', midia = null, rev = v_rev where id = p_id;
    delete from public.vr_midia where id = v_midia;
  end if;
  return json_build_object('ok', true);
end $$;

revoke all on function public.vr_hash(text), public.vr_confere(text), public.vr_proxima(), public.vr_guarda(text, text),
  public.vr_num(bytea), public.vr_b32(numeric), public.vr_b64(bytea), public.vr_inverso(numeric, numeric), public.vr_ponto(numeric), public.vr_sorteio(), public.vr_passe(text),
  public.vr_avisa(uuid, text, text, uuid), public.vr_grava(text, text, text, text, text, int, text, int, int) from public, anon, authenticated;
revoke all on function public.vr_estado(), public.vr_criar(text, text), public.vr_novidades(text, text, bigint), public.vr_ver(text, uuid),
  public.vr_soltar(text, text, text, text, text, text, text), public.vr_enviar(text, text, text, text, text, int), public.vr_apagar(text, text, text, uuid),
  public.vr_missao(text, text, text, text, text, int, text, int), public.vr_momento(text, text, int, text, text), public.vr_carta(text, text, text), public.vr_push(text), public.vr_inscrever(text, text, text, boolean), public.vr_ver_avisos(text, text, bigint) from public;
grant execute on function public.vr_estado(), public.vr_criar(text, text), public.vr_novidades(text, text, bigint), public.vr_ver(text, uuid),
  public.vr_soltar(text, text, text, text, text, text, text), public.vr_enviar(text, text, text, text, text, int), public.vr_apagar(text, text, text, uuid),
  public.vr_missao(text, text, text, text, text, int, text, int), public.vr_momento(text, text, int, text, text), public.vr_carta(text, text, text), public.vr_push(text), public.vr_inscrever(text, text, text, boolean), public.vr_ver_avisos(text, text, bigint) to anon, authenticated;

notify pgrst, 'reload schema';
