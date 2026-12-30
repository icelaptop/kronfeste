-- Kronfeste: Datenbank für Supabase. Einmal komplett im SQL Editor ausführen.
-- Bitte in einem EIGENEN Projekt anlegen, nicht in dem der Zeiterfassung.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists kf;
revoke all on schema kf from public, anon, authenticated;

create table if not exists kf.spieler(
  id bigint generated always as identity primary key,
  nick text not null, pw text not null,
  rekord int not null default 0, rekord_am timestamptz,
  gebiete int not null default 0,
  stand jsonb, fehlversuche int not null default 0, gesperrt_bis timestamptz,
  erstellt timestamptz not null default now(), zuletzt timestamptz not null default now());
create unique index if not exists spieler_nick_einmalig on kf.spieler(lower(nick));
create index if not exists spieler_rang on kf.spieler(rekord desc, rekord_am);
create table if not exists kf.sitzung(
  hash bytea primary key, spieler bigint not null references kf.spieler on delete cascade,
  bis timestamptz not null);
create index if not exists sitzung_spieler on kf.sitzung(spieler);
create table if not exists kf.lauf(
  id uuid primary key default gen_random_uuid(),
  spieler bigint not null unique references kf.spieler on delete cascade,
  start timestamptz not null default now());
alter table kf.spieler enable row level security;
alter table kf.sitzung enable row level security;
alter table kf.lauf enable row level security;

create or replace function kf.neue_sitzung(p bigint) returns text language plpgsql set search_path='' as $$
declare t text := encode(extensions.gen_random_bytes(32),'hex');
begin
  delete from kf.sitzung where bis < now();
  insert into kf.sitzung values(extensions.digest(t,'sha256'), p, now()+interval '90 days');
  return t;
end $$;
create or replace function kf.wer(t text) returns bigint language sql stable set search_path='' as $$
  select spieler from kf.sitzung where hash = extensions.digest(coalesce(t,''),'sha256') and bis > now() $$;

create or replace function public.kf_registrieren(p_nick text, p_pw text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint;
begin
  if p_nick is null or p_nick !~ '^[A-Za-z0-9ÄÖÜäöüß_-]{3,16}$' then return json_build_object('fehler','nick'); end if;
  if lower(p_nick) ~ '(admin|moderator|kronfeste|hitler|nazi|fuck|hure|fotze|nigg|wichs)' then return json_build_object('fehler','verboten'); end if;
  if p_pw is null or length(p_pw) < 8 or octet_length(p_pw) > 72 then return json_build_object('fehler','passwort'); end if;
  if (select count(*) from kf.spieler where erstellt > now()-interval '1 hour') >= 100 then return json_build_object('fehler','voll'); end if;
  insert into kf.spieler(nick,pw) values(p_nick, extensions.crypt(p_pw, extensions.gen_salt('bf',10)))
    on conflict do nothing returning id into i;
  if i is null then return json_build_object('fehler','vergeben'); end if;
  return json_build_object('token',kf.neue_sitzung(i),'nick',p_nick);
end $$;

create or replace function public.kf_anmelden(p_nick text, p_pw text) returns json
language plpgsql security definer set search_path='' as $$
declare s kf.spieler;
begin
  select * into s from kf.spieler where lower(nick)=lower(p_nick) for update;
  if s.id is null then return json_build_object('fehler','falsch'); end if;
  if s.gesperrt_bis > now() then return json_build_object('fehler','gesperrt'); end if;
  if s.pw <> extensions.crypt(coalesce(p_pw,''), s.pw) then
    update kf.spieler set fehlversuche = case when s.fehlversuche >= 9 then 0 else s.fehlversuche+1 end,
      gesperrt_bis = case when s.fehlversuche >= 9 then now()+interval '15 minutes' end where id=s.id;
    return json_build_object('fehler','falsch');
  end if;
  update kf.spieler set fehlversuche=0, gesperrt_bis=null, zuletzt=now() where id=s.id;
  return json_build_object('token',kf.neue_sitzung(s.id),'nick',s.nick);
end $$;

create or replace function public.kf_abmelden(p_token text) returns json
language plpgsql security definer set search_path='' as $$
begin delete from kf.sitzung where hash=extensions.digest(coalesce(p_token,''),'sha256'); return json_build_object('ok',true); end $$;

create or replace function public.kf_laden(p_token text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token);
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  update kf.sitzung set bis=now()+interval '90 days' where hash=extensions.digest(p_token,'sha256');
  return (select json_build_object('stand',stand) from kf.spieler where id=i);
end $$;

-- Die Gebiete zählen höchstens so schnell, wie man sie wirklich erobern kann (50 Sekunden je Gebiet).
create or replace function public.kf_speichern(p_token text, p_stand jsonb) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); l int;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_stand is null or jsonb_typeof(p_stand)<>'object' or length(p_stand::text) > 40000
     or coalesce(p_stand->>'L','') !~ '^[0-9]{1,5}$' then return json_build_object('fehler','stand'); end if;
  l := (p_stand->>'L')::int - 1;
  update kf.spieler set stand=p_stand, zuletzt=now(),
    gebiete=greatest(gebiete, least(l, floor(extract(epoch from now()-erstellt)/50)::int)) where id=i;
  return json_build_object('ok',true);
end $$;

create or replace function public.kf_start(p_token text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); u uuid := gen_random_uuid();
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  insert into kf.lauf(id,spieler) values(u,i) on conflict(spieler) do update set id=u, start=now();
  return json_build_object('lauf',u);
end $$;

-- Ein Rekord darf nie länger sein als die Zeit, die seit dem Start wirklich vergangen ist.
create or replace function public.kf_ende(p_token text, p_lauf uuid, p_sek int) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); b timestamptz; neu boolean; r int;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  delete from kf.lauf where id=p_lauf and spieler=i returning start into b;
  if b is null or p_sek is null or p_sek < 1 or p_sek > 3600 or p_sek > extract(epoch from now()-b)+3
    then return json_build_object('fehler','lauf'); end if;
  update kf.spieler set rekord=p_sek, rekord_am=now() where id=i and rekord < p_sek; neu := found;
  select 1+count(*) into r from kf.spieler a, kf.spieler m where m.id=i and a.id<>i
    and (a.rekord>m.rekord or (a.rekord=m.rekord and a.rekord_am<m.rekord_am));
  return json_build_object('neu',neu,'platz',r);
end $$;

create or replace function public.kf_rangliste(p_token text default null) returns json
language sql stable security definer set search_path='' as $$
  with r as (select id,nick,rekord,gebiete,row_number() over(order by rekord desc, rekord_am nulls last, gebiete desc, id) platz
             from kf.spieler where rekord>0 or gebiete>0)
  select json_build_object('liste',coalesce(json_agg(json_build_object('platz',platz,'nick',nick,'rekord',rekord,'gebiete',gebiete,'ich',ich) order by platz),'[]'::json))
  from (select r.*, r.id is not distinct from kf.wer(p_token) ich from r) q where platz<=100 or ich $$;

create or replace function public.kf_loeschen(p_token text, p_pw text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); s kf.spieler;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  select * into s from kf.spieler where id=i for update;
  if s.gesperrt_bis > now() then return json_build_object('fehler','gesperrt'); end if;
  if s.pw <> extensions.crypt(coalesce(p_pw,''),s.pw) then
    update kf.spieler set fehlversuche = case when s.fehlversuche >= 9 then 0 else s.fehlversuche+1 end,
      gesperrt_bis = case when s.fehlversuche >= 9 then now()+interval '15 minutes' end where id=i;
    return json_build_object('fehler','falsch'); end if;
  delete from kf.spieler where id=i; return json_build_object('ok',true);
end $$;

do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'kf\_%' loop
    execute 'revoke all on function '||f||' from public'; execute 'grant execute on function '||f||' to anon, authenticated';
  end loop;
end $$;
notify pgrst, 'reload schema';
