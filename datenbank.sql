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

create or replace function public.kf_ende(p_token text, p_lauf uuid, p_sek int) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); b timestamptz; neu boolean; r int;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  delete from kf.lauf where id=p_lauf and spieler=i returning start into b;
  if b is null or p_sek is null or p_sek < 1 or p_sek > 400 or p_sek > extract(epoch from now()-b)+3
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

-- Schutz vor Massenanmeldungen, Passwortraten und Datenmüll
create table if not exists kf.geheim(id int primary key default 1 check(id=1), wert bytea not null);
insert into kf.geheim(wert) values(extensions.gen_random_bytes(32)) on conflict do nothing;
create table if not exists kf.versuch(art text not null, wer bytea not null, zeit timestamptz not null default now());
create index if not exists versuch_suche on kf.versuch(art, wer, zeit);
create index if not exists versuch_zeit on kf.versuch(zeit);
alter table kf.geheim enable row level security;
alter table kf.versuch enable row level security;

create or replace function kf.absender() returns bytea language plpgsql stable set search_path='' as $$
declare h json; a text;
begin
  h := nullif(current_setting('request.headers', true),'')::json;
  a := coalesce(h->>'cf-connecting-ip', trim(split_part(h->>'x-forwarded-for',',',1)));
  if a is null or a='' then return null; end if;
  return extensions.hmac(convert_to(a,'UTF8'), (select wert from kf.geheim), 'sha256');
end $$;
create or replace function kf.zu_oft(p_art text, p_max int) returns boolean language sql stable set search_path='' as $$
  select count(*) >= p_max from kf.versuch where art=p_art and wer=kf.absender() and zeit > now()-interval '1 hour' $$;
create or replace function kf.merken(p_art text) returns void language plpgsql set search_path='' as $$
declare a bytea := kf.absender();
begin
  delete from kf.versuch where zeit < now()-interval '1 hour';
  if a is not null then insert into kf.versuch(art,wer) values(p_art,a); end if;
end $$;

create or replace function kf.neue_sitzung(p bigint) returns text language plpgsql set search_path='' as $$
declare t text := encode(extensions.gen_random_bytes(32),'hex');
begin
  delete from kf.sitzung where bis < now();
  delete from kf.sitzung where spieler=p and hash not in (select hash from kf.sitzung where spieler=p order by bis desc limit 9);
  insert into kf.sitzung values(extensions.digest(t,'sha256'), p, now()+interval '90 days');
  return t;
end $$;

create or replace function public.kf_registrieren(p_nick text, p_pw text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint;
begin
  if p_nick is null or length(p_nick) > 16 or p_nick !~ '^[A-Za-z0-9ÄÖÜäöüß_-]{3,16}$' then return json_build_object('fehler','nick'); end if;
  if lower(p_nick) ~ '(admin|moderator|kronfeste|hitler|nazi|fuck|hure|fotze|nigg|wichs)' then return json_build_object('fehler','verboten'); end if;
  if p_pw is null or length(p_pw) < 8 or octet_length(p_pw) > 72 or lower(p_pw)=lower(p_nick) then return json_build_object('fehler','passwort'); end if;
  if kf.zu_oft('neu',10) or (select count(*) from kf.spieler where erstellt > now()-interval '1 hour') >= 300
     or (select count(*) from kf.spieler) >= 20000 then return json_build_object('fehler','voll'); end if;
  if exists(select 1 from kf.spieler where lower(nick)=lower(p_nick)) then return json_build_object('fehler','vergeben'); end if;
  insert into kf.spieler(nick,pw) values(p_nick, extensions.crypt(p_pw, extensions.gen_salt('bf',10)))
    on conflict do nothing returning id into i;
  if i is null then return json_build_object('fehler','vergeben'); end if;
  perform kf.merken('neu');
  return json_build_object('token',kf.neue_sitzung(i),'nick',p_nick);
end $$;

create or replace function public.kf_anmelden(p_nick text, p_pw text) returns json
language plpgsql security definer set search_path='' as $$
declare s kf.spieler;
begin
  if length(p_nick) > 16 or octet_length(p_pw) > 72 then return json_build_object('fehler','falsch'); end if;
  if kf.zu_oft('falsch',30) then return json_build_object('fehler','gesperrt'); end if;
  select * into s from kf.spieler where lower(nick)=lower(p_nick) for update;
  if s.id is null then perform kf.merken('falsch'); return json_build_object('fehler','falsch'); end if;
  if s.gesperrt_bis > now() then return json_build_object('fehler','gesperrt'); end if;
  if s.pw <> extensions.crypt(coalesce(p_pw,''), s.pw) then
    perform kf.merken('falsch');
    update kf.spieler set fehlversuche = case when s.fehlversuche >= 9 then 0 else s.fehlversuche+1 end,
      gesperrt_bis = case when s.fehlversuche >= 9 then now()+interval '15 minutes' end where id=s.id;
    return json_build_object('fehler','falsch');
  end if;
  update kf.spieler set fehlversuche=0, gesperrt_bis=null, zuletzt=now() where id=s.id;
  return json_build_object('token',kf.neue_sitzung(s.id),'nick',s.nick);
end $$;

create or replace function public.kf_speichern(p_token text, p_stand jsonb) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); l int;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_stand is null or jsonb_typeof(p_stand)<>'object' or length(p_stand::text) > 12000
     or coalesce(p_stand->>'L','') !~ '^[0-9]{1,4}$' then return json_build_object('fehler','stand'); end if;
  delete from kf.versuch where zeit < now()-interval '1 hour';
  l := (p_stand->>'L')::int - 1;
  update kf.spieler set stand=p_stand, zuletzt=now(),
    gebiete=greatest(gebiete, least(l, floor(extract(epoch from now()-erstellt)/50)::int)) where id=i;
  return json_build_object('ok',true);
end $$;

-- Neue Funktionen sind ab jetzt nicht mehr automatisch öffentlich aufrufbar
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
revoke execute on all functions in schema kf from public, anon, authenticated;
notify pgrst, 'reload schema';

-- Prüfung der Rekorde und Gebiete
alter table kf.spieler add column if not exists geb_am timestamptz not null default now();
alter table kf.spieler add column if not exists auffaellig text not null default '';
alter table kf.lauf add column if not exists pulse int not null default 0;
alter table kf.lauf add column if not exists sek int not null default 0;
alter table kf.lauf add column if not exists kills int not null default 0;
alter table kf.lauf add column if not exists ungueltig boolean not null default false;

create or replace function kf.markieren(p bigint, grund text) returns void language sql set search_path='' as $$
  update kf.spieler set auffaellig = trim(auffaellig||' '||grund) where id=p and position(grund in auffaellig)=0 $$;
create or replace function kf.stufe(s jsonb, k text) returns int language sql immutable set search_path='' as $$
  select case when coalesce(s->'b'->>k,'') ~ '^[0-9]{1,3}$' then greatest(1,(s->'b'->>k)::int) else 1 end $$;
create or replace function kf.summe(s jsonb) returns int language sql immutable set search_path='' as $$
  select kf.stufe(s,'burg')+kf.stufe(s,'kas')+kf.stufe(s,'schm')+kf.stufe(s,'sch')+kf.stufe(s,'mine')+kf.stufe(s,'held') $$;
create or replace function kf.baukosten(s jsonb) returns numeric language sql immutable set search_path='' as $$
  select (select coalesce(sum(120*power(i,1.7)),0) from generate_series(1,kf.stufe(s,'burg')-1) i)
       + (select coalesce(sum(45*power(i,1.35)),0) from unnest(array['kas','schm','sch','mine','held']) k, generate_series(1,kf.stufe(s,k)-1) i) $$;

create or replace function public.kf_speichern(p_token text, p_stand jsonb) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); l int; a kf.spieler; plus int; al int;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_stand is null or jsonb_typeof(p_stand)<>'object' or length(p_stand::text) > 12000
     or coalesce(p_stand->>'L','') !~ '^[0-9]{1,4}$' then return json_build_object('fehler','stand'); end if;
  delete from kf.versuch where zeit < now()-interval '1 hour';
  select * into a from kf.spieler where id=i for update;
  l := (p_stand->>'L')::int;
  if a.stand is not null then
    al := (a.stand->>'L')::int;
    if l < al or (l = al and kf.summe(p_stand) < kf.summe(a.stand)) then return json_build_object('fehler','veraltet'); end if;
  end if;
  plus := greatest(0, least(l-1-a.gebiete, floor(extract(epoch from now()-a.geb_am)/50)::int, 5));
  update kf.spieler set stand=p_stand, zuletzt=now(), gebiete=gebiete+plus,
    geb_am=case when plus>0 then now() else geb_am end where id=i;
  if l-1-a.gebiete-plus > 15 then perform kf.markieren(i,'gebiete'); end if;
  return json_build_object('ok',true);
end $$;

create or replace function public.kf_start(p_token text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); u uuid := gen_random_uuid();
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  insert into kf.lauf(id,spieler) values(u,i) on conflict(spieler) do update
    set id=u, start=now(), pulse=0, sek=0, kills=0, ungueltig=false;
  return json_build_object('lauf',u);
end $$;

create or replace function public.kf_puls(p_token text, p_lauf uuid, p_sek int, p_kills int, p_n int) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); r kf.lauf;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  select * into r from kf.lauf where id=p_lauf and spieler=i for update;
  if r.id is null then return json_build_object('fehler','lauf'); end if;
  if p_sek is null or p_kills is null or p_n is null or p_n < 1 or p_sek <= r.sek or p_kills < r.kills
     or p_sek > extract(epoch from now()-r.start)+3 or p_kills-r.kills > 25*(p_sek-r.sek)+60 then
    update kf.lauf set ungueltig=true where id=r.id;
  else
    update kf.lauf set pulse=pulse+1, sek=p_sek, kills=p_kills where id=r.id;
  end if;
  return json_build_object('ok',true);
end $$;

drop function if exists public.kf_ende(text,uuid,int);
create or replace function public.kf_ende(p_token text, p_lauf uuid, p_sek int, p_kills int) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); r kf.lauf; a kf.spieler; neu boolean; platz int; k numeric; soll int;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  delete from kf.lauf where id=p_lauf and spieler=i returning * into r;
  if r.id is null or p_sek is null or p_kills is null or p_sek < 1 or p_sek > 400 then return json_build_object('fehler','lauf'); end if;
  select * into a from kf.spieler where id=i for update;
  k := (kf.stufe(a.stand,'kas')+kf.stufe(a.stand,'schm')+kf.stufe(a.stand,'sch')+kf.stufe(a.stand,'held'))/4.0;
  if kf.baukosten(a.stand) > 3000 + (8+3*a.gebiete)*extract(epoch from now()-a.erstellt) then
    perform kf.markieren(i,'burg'); k := 1; end if;
  soll := floor((p_sek-1)/15);
  if r.ungueltig or p_sek < r.sek or p_kills < r.kills or p_kills-r.kills > 25*(p_sek-r.sek)+60
     or p_sek > extract(epoch from now()-r.start)+3 or p_sek > 230+25*ln(k) or (soll >= 2 and r.pulse = 0) then
    perform kf.markieren(i,'rekord'); return json_build_object('fehler','lauf'); end if;
  if p_sek > 190+22*ln(k) then perform kf.markieren(i,'hoch'); end if;
  if r.pulse < 0.6*soll then perform kf.markieren(i,'luecken'); end if;
  if p_sek > 60 and p_kills < 3*p_sek then perform kf.markieren(i,'wenigkills'); end if;
  update kf.spieler set rekord=p_sek, rekord_am=now() where id=i and rekord < p_sek; neu := found;
  select 1+count(*) into platz from kf.spieler x, kf.spieler m where m.id=i and x.id<>i
    and (x.rekord>m.rekord or (x.rekord=m.rekord and x.rekord_am<m.rekord_am));
  return json_build_object('neu',neu,'platz',platz);
end $$;

create or replace function public.kf_passwort(p_token text, p_alt text, p_neu text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); s kf.spieler;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  select * into s from kf.spieler where id=i for update;
  if p_neu is null or length(p_neu) < 8 or octet_length(p_neu) > 72 or lower(p_neu)=lower(s.nick) then return json_build_object('fehler','passwort'); end if;
  if s.gesperrt_bis > now() then return json_build_object('fehler','gesperrt'); end if;
  if s.pw <> extensions.crypt(left(coalesce(p_alt,''),72), s.pw) then
    update kf.spieler set fehlversuche = case when s.fehlversuche >= 9 then 0 else s.fehlversuche+1 end,
      gesperrt_bis = case when s.fehlversuche >= 9 then now()+interval '15 minutes' end where id=i;
    return json_build_object('fehler','falsch'); end if;
  update kf.spieler set pw=extensions.crypt(p_neu, extensions.gen_salt('bf',10)), fehlversuche=0 where id=i;
  delete from kf.sitzung where spieler=i and hash<>extensions.digest(p_token,'sha256');
  return json_build_object('ok',true);
end $$;

-- Nur für den Betreiber im SQL Editor: select * from kf.pruefliste;  select kf.rekord_entfernen('Nickname');
create or replace view kf.pruefliste with (security_invoker=true) as
  select nick, rekord, gebiete, auffaellig, erstellt, zuletzt from kf.spieler where auffaellig<>'' order by rekord desc;
create or replace function kf.rekord_entfernen(p_nick text) returns text language sql set search_path='' as $$
  update kf.spieler set rekord=0, rekord_am=null, auffaellig='' where lower(nick)=lower(p_nick) returning 'Rekord entfernt: '||nick $$;

revoke all on all tables in schema kf from public, anon, authenticated;
revoke execute on all functions in schema kf from public, anon, authenticated;
revoke execute on function public.kf_puls(text,uuid,int,int,int), public.kf_ende(text,uuid,int,int), public.kf_passwort(text,text,text) from public;
grant execute on function public.kf_puls(text,uuid,int,int,int), public.kf_ende(text,uuid,int,int), public.kf_passwort(text,text,text) to anon, authenticated;
notify pgrst, 'reload schema';

-- Wochenwertung und Wiederherstellungscode
create table if not exists kf.woche(
  spieler bigint not null references kf.spieler on delete cascade, montag date not null,
  rekord int not null, am timestamptz not null default now(), primary key(spieler, montag));
create index if not exists woche_rang on kf.woche(montag, rekord desc, am);
alter table kf.woche enable row level security;
alter table kf.spieler add column if not exists code bytea;
create or replace function kf.montag(t timestamptz) returns date language sql stable set search_path='' as $$
  select date_trunc('week', t at time zone 'Europe/Vienna')::date $$;
insert into kf.woche(spieler,montag,rekord,am)
  select id, kf.montag(rekord_am), rekord, rekord_am from kf.spieler where rekord>0 and rekord_am is not null and kf.montag(rekord_am)=kf.montag(now()) on conflict do nothing;

create or replace function kf.neuer_code(p bigint) returns text language plpgsql set search_path='' as $$
declare z text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea := extensions.gen_random_bytes(20); c text := ''; j int;
begin
  for j in 0..19 loop c := c || substr(z, 1 + get_byte(b,j) % 32, 1); end loop;
  update kf.spieler set code=extensions.digest(c,'sha256') where id=p;
  return substr(c,1,5)||'-'||substr(c,6,5)||'-'||substr(c,11,5)||'-'||substr(c,16,5);
end $$;

create or replace function public.kf_registrieren(p_nick text, p_pw text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint;
begin
  if p_nick is null or length(p_nick) > 16 or p_nick !~ '^[A-Za-z0-9ÄÖÜäöüß_-]{3,16}$' then return json_build_object('fehler','nick'); end if;
  if lower(p_nick) ~ '(admin|moderator|kronfeste|hitler|nazi|fuck|hure|fotze|nigg|wichs)' then return json_build_object('fehler','verboten'); end if;
  if p_pw is null or length(p_pw) < 8 or octet_length(p_pw) > 72 or lower(p_pw)=lower(p_nick) then return json_build_object('fehler','passwort'); end if;
  if kf.zu_oft('neu',10) or (select count(*) from kf.spieler where erstellt > now()-interval '1 hour') >= 300
     or (select count(*) from kf.spieler) >= 20000 then return json_build_object('fehler','voll'); end if;
  if exists(select 1 from kf.spieler where lower(nick)=lower(p_nick)) then return json_build_object('fehler','vergeben'); end if;
  insert into kf.spieler(nick,pw) values(p_nick, extensions.crypt(p_pw, extensions.gen_salt('bf',10)))
    on conflict do nothing returning id into i;
  if i is null then return json_build_object('fehler','vergeben'); end if;
  perform kf.merken('neu');
  return json_build_object('token',kf.neue_sitzung(i),'nick',p_nick,'code',kf.neuer_code(i));
end $$;

create or replace function public.kf_code(p_token text, p_pw text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); s kf.spieler;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  select * into s from kf.spieler where id=i for update;
  if s.gesperrt_bis > now() then return json_build_object('fehler','gesperrt'); end if;
  if s.pw <> extensions.crypt(left(coalesce(p_pw,''),72), s.pw) then
    update kf.spieler set fehlversuche = case when s.fehlversuche >= 9 then 0 else s.fehlversuche+1 end,
      gesperrt_bis = case when s.fehlversuche >= 9 then now()+interval '15 minutes' end where id=i;
    return json_build_object('fehler','falsch'); end if;
  return json_build_object('code',kf.neuer_code(i));
end $$;

create or replace function public.kf_zuruecksetzen(p_nick text, p_code text, p_neu text) returns json
language plpgsql security definer set search_path='' as $$
declare s kf.spieler; c text;
begin
  if length(coalesce(p_nick,'')) > 16 or length(coalesce(p_code,'')) > 40 then return json_build_object('fehler','code'); end if;
  if kf.zu_oft('falsch',30) then return json_build_object('fehler','gesperrt'); end if;
  if p_neu is null or length(p_neu) < 8 or octet_length(p_neu) > 72 or lower(p_neu)=lower(p_nick) then return json_build_object('fehler','passwort'); end if;
  c := regexp_replace(upper(coalesce(p_code,'')),'[^A-Z0-9]','','g');
  select * into s from kf.spieler where lower(nick)=lower(p_nick) for update;
  if s.id is null or s.code is null or length(c)<>20 or s.code <> extensions.digest(c,'sha256') then
    perform kf.merken('falsch'); return json_build_object('fehler','code'); end if;
  update kf.spieler set pw=extensions.crypt(p_neu, extensions.gen_salt('bf',10)), fehlversuche=0, gesperrt_bis=null, zuletzt=now() where id=s.id;
  delete from kf.sitzung where spieler=s.id;
  return json_build_object('token',kf.neue_sitzung(s.id),'nick',s.nick,'code',kf.neuer_code(s.id));
end $$;

create or replace function public.kf_ende(p_token text, p_lauf uuid, p_sek int, p_kills int) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); r kf.lauf; a kf.spieler; neu boolean; platz int; wplatz int; k numeric; soll int; mo date := kf.montag(now());
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  delete from kf.lauf where id=p_lauf and spieler=i returning * into r;
  if r.id is null or p_sek is null or p_kills is null or p_sek < 1 or p_sek > 400 then return json_build_object('fehler','lauf'); end if;
  select * into a from kf.spieler where id=i for update;
  k := (kf.stufe(a.stand,'kas')+kf.stufe(a.stand,'schm')+kf.stufe(a.stand,'sch')+kf.stufe(a.stand,'held'))/4.0;
  if kf.baukosten(a.stand) > 3000 + (8+3*a.gebiete)*extract(epoch from now()-a.erstellt) then
    perform kf.markieren(i,'burg'); k := 1; end if;
  soll := floor((p_sek-1)/15);
  if r.ungueltig or p_sek < r.sek or p_kills < r.kills or p_kills-r.kills > 25*(p_sek-r.sek)+60
     or p_sek > extract(epoch from now()-r.start)+3 or p_sek > 230+25*ln(k) or (soll >= 2 and r.pulse = 0) then
    perform kf.markieren(i,'rekord'); return json_build_object('fehler','lauf'); end if;
  if p_sek > 190+22*ln(k) then perform kf.markieren(i,'hoch'); end if;
  if r.pulse < 0.6*soll then perform kf.markieren(i,'luecken'); end if;
  if p_sek > 60 and p_kills < 3*p_sek then perform kf.markieren(i,'wenigkills'); end if;
  update kf.spieler set rekord=p_sek, rekord_am=now() where id=i and rekord < p_sek; neu := found;
  delete from kf.woche where montag < mo-56;
  insert into kf.woche as w(spieler,montag,rekord) values(i,mo,p_sek)
    on conflict(spieler,montag) do update set rekord=excluded.rekord, am=now() where w.rekord < excluded.rekord;
  select 1+count(*) into platz from kf.spieler x, kf.spieler m where m.id=i and x.id<>i
    and (x.rekord>m.rekord or (x.rekord=m.rekord and x.rekord_am<m.rekord_am));
  select 1+count(*) into wplatz from kf.woche x, kf.woche m where m.spieler=i and m.montag=mo and x.montag=mo and x.spieler<>i
    and (x.rekord>m.rekord or (x.rekord=m.rekord and x.am<m.am));
  return json_build_object('neu',neu,'platz',platz,'woche',wplatz);
end $$;

drop function if exists public.kf_rangliste(text);
create or replace function public.kf_rangliste(p_token text default null, p_art text default 'gesamt') returns json
language sql stable security definer set search_path='' as $$
  with r as (
    select id,nick,rekord,gebiete,row_number() over(order by rekord desc, rekord_am nulls last, gebiete desc, id) platz
      from kf.spieler where p_art is distinct from 'woche' and (rekord>0 or gebiete>0)
    union all
    select s.id,s.nick,w.rekord,s.gebiete,row_number() over(order by w.rekord desc, w.am, s.id)
      from kf.woche w join kf.spieler s on s.id=w.spieler where p_art='woche' and w.montag=kf.montag(now()))
  select json_build_object('liste',coalesce(json_agg(json_build_object('platz',platz,'nick',nick,'rekord',rekord,'gebiete',gebiete,'ich',ich) order by platz),'[]'::json))
  from (select r.*, r.id is not distinct from kf.wer(p_token) ich from r) q where platz<=100 or ich $$;

create or replace function kf.rekord_entfernen(p_nick text) returns text language sql set search_path='' as $$
  delete from kf.woche where spieler=(select id from kf.spieler where lower(nick)=lower(p_nick));
  update kf.spieler set rekord=0, rekord_am=null, auffaellig='' where lower(nick)=lower(p_nick) returning 'Rekord entfernt: '||nick $$;

revoke all on all tables in schema kf from public, anon, authenticated;
revoke execute on all functions in schema kf from public, anon, authenticated;
revoke execute on function public.kf_code(text,text), public.kf_zuruecksetzen(text,text,text), public.kf_rangliste(text,text) from public;
grant execute on function public.kf_code(text,text), public.kf_zuruecksetzen(text,text,text), public.kf_rangliste(text,text) to anon, authenticated;
notify pgrst, 'reload schema';

-- Automatisch aufräumen: Missbrauchsschutz nach einer Stunde, ungenutzte Konten nach 24 Monaten
create or replace function kf.aufraeumen() returns void language sql set search_path='' as $$
  delete from kf.versuch where zeit < now()-interval '1 hour';
  delete from kf.sitzung where bis < now();
  delete from kf.spieler where zuletzt < now()-interval '24 months' $$;
revoke execute on function kf.aufraeumen() from public, anon, authenticated;
do $$ begin
  if exists(select 1 from pg_available_extensions where name='pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('kronfeste-aufraeumen','*/10 * * * *','select kf.aufraeumen()');
  end if;
end $$;

-- Gastspielstände übernehmen und Rekorde strenger prüfen
alter table kf.spieler add column if not exists uebernommen boolean not null default false;
alter table kf.spieler add column if not exists geb_tag date;
alter table kf.spieler add column if not exists geb_heute int not null default 0;
alter table kf.lauf add column if not exists letzter timestamptz not null default now();

create or replace function public.kf_speichern(p_token text, p_stand jsonb) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); l int; a kf.spieler; plus int; al int; tag date := (now() at time zone 'Europe/Vienna')::date; heute int; ueb boolean;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_stand is null or jsonb_typeof(p_stand)<>'object' or length(p_stand::text) > 12000
     or coalesce(p_stand->>'L','') !~ '^[0-9]{1,4}$' then return json_build_object('fehler','stand'); end if;
  delete from kf.versuch where zeit < now()-interval '1 hour';
  select * into a from kf.spieler where id=i for update;
  l := (p_stand->>'L')::int;
  if a.stand is not null then
    al := (a.stand->>'L')::int;
    if l < al or (l = al and kf.summe(p_stand) < kf.summe(a.stand)) then return json_build_object('fehler','veraltet'); end if;
  end if;
  ueb := a.uebernommen or (a.stand is null and (l > 1 or kf.summe(p_stand) > 6));
  heute := case when a.geb_tag = tag then a.geb_heute else 0 end;
  plus := greatest(0, least(l-1-a.gebiete, floor(extract(epoch from now()-a.geb_am)/50)::int, 5, 60-heute));
  update kf.spieler set stand=p_stand, zuletzt=now(), gebiete=gebiete+plus, uebernommen=ueb, geb_tag=tag, geb_heute=heute+plus,
    geb_am=case when plus>0 then now() else geb_am end where id=i;
  if l-1-a.gebiete-plus > 15 and not ueb then perform kf.markieren(i,'gebiete'); end if;
  return json_build_object('ok',true);
end $$;

create or replace function public.kf_start(p_token text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); u uuid := gen_random_uuid();
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  insert into kf.lauf(id,spieler) values(u,i) on conflict(spieler) do update
    set id=u, start=now(), letzter=now(), pulse=0, sek=0, kills=0, ungueltig=false;
  return json_build_object('lauf',u);
end $$;

create or replace function public.kf_puls(p_token text, p_lauf uuid, p_sek int, p_kills int, p_n int) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); r kf.lauf; echt boolean;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  select * into r from kf.lauf where id=p_lauf and spieler=i for update;
  if r.id is null then return json_build_object('fehler','lauf'); end if;
  if p_sek is null or p_kills is null or p_n is null or p_n < 1 or p_sek <= r.sek or p_kills < r.kills
     or p_sek > extract(epoch from now()-r.start)+3 or p_kills-r.kills > 25*(p_sek-r.sek)+60 then
    update kf.lauf set ungueltig=true where id=r.id;
  else
    echt := now()-r.letzter >= interval '9 seconds';
    update kf.lauf set pulse=pulse+case when echt then 1 else 0 end, letzter=case when echt then now() else letzter end,
      sek=p_sek, kills=p_kills where id=r.id;
  end if;
  return json_build_object('ok',true);
end $$;

create or replace function public.kf_ende(p_token text, p_lauf uuid, p_sek int, p_kills int) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); r kf.lauf; a kf.spieler; neu boolean; platz int; wplatz int; k numeric; soll int; mo date := kf.montag(now());
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  delete from kf.lauf where id=p_lauf and spieler=i returning * into r;
  if r.id is null or p_sek is null or p_kills is null or p_sek < 1 then return json_build_object('fehler','lauf'); end if;
  select * into a from kf.spieler where id=i for update;
  k := (kf.stufe(a.stand,'kas')+kf.stufe(a.stand,'schm')+kf.stufe(a.stand,'sch')+kf.stufe(a.stand,'held'))/4.0;
  if kf.baukosten(a.stand) > 3000 + (8+3*a.gebiete)*extract(epoch from now()-a.erstellt) then
    k := 1; if not a.uebernommen then perform kf.markieren(i,'burg'); end if; end if;
  soll := floor((p_sek-1)/15);
  if r.ungueltig or p_sek < r.sek or p_kills < r.kills or p_kills-r.kills > 25*(p_sek-r.sek)+60
     or p_sek > extract(epoch from now()-r.start)+3 or p_sek > least(300, 230+25*ln(k)) or (soll >= 2 and r.pulse < 0.4*soll) then
    perform kf.markieren(i,'rekord'); return json_build_object('fehler','lauf'); end if;
  if p_sek > 190+22*ln(k) then perform kf.markieren(i,'hoch'); end if;
  if r.pulse < 0.7*soll then perform kf.markieren(i,'luecken'); end if;
  if p_sek > 60 and p_kills < 3*p_sek then perform kf.markieren(i,'wenigkills'); end if;
  if p_sek > 60 and extract(epoch from now()-r.start) > 4*p_sek+300 then perform kf.markieren(i,'langsam'); end if;
  update kf.spieler set rekord=p_sek, rekord_am=now() where id=i and rekord < p_sek; neu := found;
  delete from kf.woche where montag < mo-56;
  insert into kf.woche as w(spieler,montag,rekord) values(i,mo,p_sek)
    on conflict(spieler,montag) do update set rekord=excluded.rekord, am=now() where w.rekord < excluded.rekord;
  select 1+count(*) into platz from kf.spieler x, kf.spieler m where m.id=i and x.id<>i
    and (x.rekord>m.rekord or (x.rekord=m.rekord and x.rekord_am<m.rekord_am));
  select 1+count(*) into wplatz from kf.woche x, kf.woche m where m.spieler=i and m.montag=mo and x.montag=mo and x.spieler<>i
    and (x.rekord>m.rekord or (x.rekord=m.rekord and x.am<m.am));
  return json_build_object('neu',neu,'platz',platz,'woche',wplatz);
end $$;
notify pgrst, 'reload schema';

-- Sterne im Highscore und tägliche Sicherung
alter table kf.spieler add column if not exists sterne int not null default 0;
create or replace function kf.sterne(s jsonb, g int) returns int language sql immutable set search_path='' as $$
  select coalesce(sum(case when s->'st'->>(l::text) ~ '^[0-7]$' then greatest(1, ((s->'st'->>(l::text))::int & 1) + ((s->'st'->>(l::text))::int >> 1 & 1) + ((s->'st'->>(l::text))::int >> 2 & 1)) else 1 end),0)::int
  from generate_series(1, least(g, 9999)) l $$;

create or replace function public.kf_speichern(p_token text, p_stand jsonb) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); l int; a kf.spieler; plus int; al int; tag date := (now() at time zone 'Europe/Vienna')::date; heute int; ueb boolean;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_stand is null or jsonb_typeof(p_stand)<>'object' or length(p_stand::text) > 12000
     or coalesce(p_stand->>'L','') !~ '^[0-9]{1,4}$' then return json_build_object('fehler','stand'); end if;
  delete from kf.versuch where zeit < now()-interval '1 hour';
  select * into a from kf.spieler where id=i for update;
  l := (p_stand->>'L')::int;
  if a.stand is not null then
    al := (a.stand->>'L')::int;
    if l < al or (l = al and kf.summe(p_stand) < kf.summe(a.stand)) then return json_build_object('fehler','veraltet'); end if;
  end if;
  ueb := a.uebernommen or (a.stand is null and (l > 1 or kf.summe(p_stand) > 6));
  heute := case when a.geb_tag = tag then a.geb_heute else 0 end;
  plus := greatest(0, least(l-1-a.gebiete, floor(extract(epoch from now()-a.geb_am)/50)::int, 5, 60-heute));
  update kf.spieler set stand=p_stand, zuletzt=now(), gebiete=gebiete+plus, sterne=kf.sterne(p_stand, a.gebiete+plus), uebernommen=ueb, geb_tag=tag, geb_heute=heute+plus,
    geb_am=case when plus>0 then now() else geb_am end where id=i;
  if l-1-a.gebiete-plus > 15 and not ueb then perform kf.markieren(i,'gebiete'); end if;
  return json_build_object('ok',true);
end $$;
update kf.spieler set sterne=kf.sterne(stand, gebiete) where stand is not null;

create or replace function public.kf_rangliste(p_token text default null, p_art text default 'gesamt') returns json
language sql stable security definer set search_path='' as $$
  with r as (
    select id,nick,rekord,gebiete,sterne,row_number() over(order by rekord desc, rekord_am nulls last, gebiete desc, sterne desc, id) platz
      from kf.spieler where p_art is distinct from 'woche' and (rekord>0 or gebiete>0)
    union all
    select s.id,s.nick,w.rekord,s.gebiete,s.sterne,row_number() over(order by w.rekord desc, w.am, s.id)
      from kf.woche w join kf.spieler s on s.id=w.spieler where p_art='woche' and w.montag=kf.montag(now()))
  select json_build_object('liste',coalesce(json_agg(json_build_object('platz',platz,'nick',nick,'rekord',rekord,'gebiete',gebiete,'sterne',sterne,'ich',ich) order by platz),'[]'::json))
  from (select r.*, r.id is not distinct from kf.wer(p_token) ich from r) q where platz<=100 or ich $$;

create table if not exists kf.sicherung(tag date primary key, am timestamptz not null default now(), spieler int not null, daten jsonb not null);
alter table kf.sicherung enable row level security;
create or replace function kf.sichern() returns text language plpgsql set search_path='' as $$
declare n int; t date := (now() at time zone 'Europe/Vienna')::date;
begin
  select count(*) into n from kf.spieler;
  insert into kf.sicherung(tag,spieler,daten) values(t, n, jsonb_build_object(
      'spieler',(select coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) from kf.spieler s),
      'woche',(select coalesce(jsonb_agg(to_jsonb(w)),'[]'::jsonb) from kf.woche w)))
    on conflict(tag) do update set am=now(), spieler=excluded.spieler, daten=excluded.daten;
  delete from kf.sicherung where tag <= t - case when n > 3000 then 3 else 14 end;
  return n||' Spieler gesichert am '||t;
end $$;
-- Nur für den Betreiber. Ohne Nickname kommen fehlende Konten zurück, vorhandene bleiben unberührt.
-- Mit Nickname wird genau dieses Konto auf den gesicherten Stand gesetzt.
create or replace function kf.wiederherstellen(p_tag date, p_nick text default null) returns text language plpgsql set search_path='' as $$
declare d jsonb; n int := 0; r kf.spieler;
begin
  select daten into d from kf.sicherung where tag=p_tag;
  if d is null then return 'Keine Sicherung vom '||p_tag; end if;
  for r in select x.* from jsonb_populate_recordset(null::kf.spieler, d->'spieler') x where p_nick is null or lower(x.nick)=lower(p_nick) loop
    if p_nick is not null then delete from kf.spieler where id=r.id; end if;
    insert into kf.spieler overriding system value select r.* on conflict do nothing;
    if found then n := n+1;
      insert into kf.woche select w.* from jsonb_populate_recordset(null::kf.woche, d->'woche') w where w.spieler=r.id on conflict do nothing;
    end if;
  end loop;
  return n||' Konten wiederhergestellt';
end $$;
revoke all on all tables in schema kf from public, anon, authenticated;
revoke execute on all functions in schema kf from public, anon, authenticated;
do $$ begin
  if exists(select 1 from pg_extension where extname='pg_cron') then
    perform cron.schedule('kronfeste-sichern','20 3 * * *','select kf.sichern()');
  end if;
end $$;
notify pgrst, 'reload schema';

-- Fehlermeldungen, sowie Härtung der Sicherung
create table if not exists kf.meldung(
  id bigint generated always as identity primary key, am timestamptz not null default now(),
  spieler bigint references kf.spieler on delete cascade, text text not null, info text not null default '', erledigt boolean not null default false);
create index if not exists meldung_zeit on kf.meldung(am);
create index if not exists meldung_spieler on kf.meldung(spieler);
alter table kf.meldung enable row level security;
create or replace function public.kf_melden(p_token text, p_text text, p_info text) returns json
language plpgsql security definer set search_path='' as $$
declare t text;
begin
  if length(coalesce(p_text,'')) > 1000 or length(coalesce(p_info,'')) > 800 then return json_build_object('fehler','text'); end if;
  t := trim(regexp_replace(coalesce(p_text,''),'[\x01-\x09\x0b-\x1f\x7f]',' ','g'));
  if length(t) < 10 then return json_build_object('fehler','text'); end if;
  if kf.zu_oft('meldung',5) or (select count(*) from kf.meldung where am > now()-interval '1 day') >= 200
     or (select count(*) from kf.meldung) >= 5000 then return json_build_object('fehler','oft'); end if;
  perform kf.merken('meldung');
  insert into kf.meldung(spieler,text,info) values(kf.wer(p_token), t, regexp_replace(coalesce(p_info,''),'[\x01-\x1f\x7f]',' ','g'));
  return json_build_object('ok',true);
end $$;
revoke execute on function public.kf_melden(text,text,text) from public;
grant execute on function public.kf_melden(text,text,text) to anon, authenticated;

-- Selbst gelöschte Konten merken (nur die interne Nummer), damit keine Sicherung sie zurückbringt
create table if not exists kf.geloescht(id bigint primary key, am timestamptz not null default now());
alter table kf.geloescht enable row level security;
create or replace function public.kf_loeschen(p_token text, p_pw text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); s kf.spieler;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  select * into s from kf.spieler where id=i for update;
  if s.gesperrt_bis > now() then return json_build_object('fehler','gesperrt'); end if;
  if s.pw <> extensions.crypt(left(coalesce(p_pw,''),72),s.pw) then
    update kf.spieler set fehlversuche = case when s.fehlversuche >= 9 then 0 else s.fehlversuche+1 end,
      gesperrt_bis = case when s.fehlversuche >= 9 then now()+interval '15 minutes' end where id=i;
    return json_build_object('fehler','falsch'); end if;
  insert into kf.geloescht(id) values(i) on conflict do nothing;
  delete from kf.spieler where id=i; return json_build_object('ok',true);
end $$;
create or replace function kf.aufraeumen() returns void language sql set search_path='' as $$
  delete from kf.versuch where zeit < now()-interval '1 hour';
  delete from kf.sitzung where bis < now();
  delete from kf.meldung where am < now()-interval '6 months';
  delete from kf.geloescht where am < now()-interval '30 days';
  insert into kf.geloescht(id) select id from kf.spieler where zuletzt < now()-interval '24 months' on conflict do nothing;
  delete from kf.spieler where zuletzt < now()-interval '24 months' $$;

-- Spielstände höchstens 6000 Zeichen (reicht für mehrere hundert Gebiete)
create or replace function public.kf_speichern(p_token text, p_stand jsonb) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); l int; a kf.spieler; plus int; al int; tag date := (now() at time zone 'Europe/Vienna')::date; heute int; ueb boolean;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_stand is null or jsonb_typeof(p_stand)<>'object' or length(p_stand::text) > 6000
     or coalesce(p_stand->>'L','') !~ '^[0-9]{1,4}$' then return json_build_object('fehler','stand'); end if;
  delete from kf.versuch where zeit < now()-interval '1 hour';
  select * into a from kf.spieler where id=i for update;
  l := (p_stand->>'L')::int;
  if a.stand is not null then
    al := (a.stand->>'L')::int;
    if l < al or (l = al and kf.summe(p_stand) < kf.summe(a.stand)) then return json_build_object('fehler','veraltet'); end if;
  end if;
  ueb := a.uebernommen or (a.stand is null and (l > 1 or kf.summe(p_stand) > 6));
  heute := case when a.geb_tag = tag then a.geb_heute else 0 end;
  plus := greatest(0, least(l-1-a.gebiete, floor(extract(epoch from now()-a.geb_am)/50)::int, 5, 60-heute));
  update kf.spieler set stand=p_stand, zuletzt=now(), gebiete=gebiete+plus, sterne=kf.sterne(p_stand, a.gebiete+plus), uebernommen=ueb, geb_tag=tag, geb_heute=heute+plus,
    geb_am=case when plus>0 then now() else geb_am end where id=i;
  if l-1-a.gebiete-plus > 15 and not ueb then perform kf.markieren(i,'gebiete'); end if;
  return json_build_object('ok',true);
end $$;

-- Sicherung: Platz begrenzen, damit aufgeblähte Spielstände die Datenbank nicht füllen können
create or replace function kf.sichern() returns text language plpgsql set search_path='' as $$
declare n int; t date := (now() at time zone 'Europe/Vienna')::date; gross boolean; alt date;
begin
  select count(*), coalesce(sum(length(stand::text)),0) > 60000000 into n, gross from kf.spieler;
  insert into kf.sicherung(tag,spieler,daten) values(t, n, jsonb_build_object(
      'spieler',(select coalesce(jsonb_agg(case when gross then to_jsonb(s)-'stand' else to_jsonb(s) end),'[]'::jsonb) from kf.spieler s),
      'woche',(select coalesce(jsonb_agg(to_jsonb(w)),'[]'::jsonb) from kf.woche w)))
    on conflict(tag) do update set am=now(), spieler=excluded.spieler, daten=excluded.daten;
  delete from kf.sicherung where tag <= t-14;
  while (select count(*) > 2 and sum(pg_column_size(daten)) > 120000000 from kf.sicherung) loop
    select min(tag) into alt from kf.sicherung; delete from kf.sicherung where tag=alt;
  end loop;
  return n||' Spieler gesichert am '||t||case when gross then ' (ohne Spielstände)' else '' end;
end $$;
-- Nur für den Betreiber. Fehlende Konten kommen zurück, außer sie wurden bewusst gelöscht.
-- Mit Nickname wird bei einem vorhandenen Konto nur der Spielfortschritt zurückgesetzt. Passwort, Code und Anmeldungen bleiben aktuell.
create or replace function kf.wiederherstellen(p_tag date, p_nick text default null) returns text language plpgsql set search_path='' as $$
declare d jsonb; n int := 0; r kf.spieler; da boolean;
begin
  select daten into d from kf.sicherung where tag=p_tag;
  if d is null then return 'Keine Sicherung vom '||p_tag; end if;
  for r in select x.* from jsonb_populate_recordset(null::kf.spieler, d->'spieler') x
    where (p_nick is null or lower(x.nick)=lower(p_nick)) and not exists(select 1 from kf.geloescht g where g.id=x.id) loop
    da := exists(select 1 from kf.spieler where id=r.id);
    if da and p_nick is null then continue; end if;
    if da then
      update kf.spieler set stand=coalesce(r.stand,stand), rekord=r.rekord, rekord_am=r.rekord_am, gebiete=r.gebiete, sterne=r.sterne where id=r.id;
    else
      insert into kf.spieler overriding system value select r.* on conflict do nothing;
      if not found then continue; end if;
    end if;
    n := n+1;
    insert into kf.woche select w.* from jsonb_populate_recordset(null::kf.woche, d->'woche') w where w.spieler=r.id on conflict do nothing;
  end loop;
  return n||' Konten wiederhergestellt';
end $$;
revoke all on all tables in schema kf from public, anon, authenticated;
revoke all on all sequences in schema kf from public, anon, authenticated;
revoke execute on all functions in schema kf from public, anon, authenticated;
notify pgrst, 'reload schema';

-- Turm des Tages und Tagesschlacht
create table if not exists kf.turm(tag date primary key, daten jsonb not null);
create table if not exists kf.tageswertung(
  spieler bigint not null references kf.spieler on delete cascade, tag date not null, art text not null check(art in ('turm','schlacht')),
  wert int, neben int not null default 0, am timestamptz not null default now(), versuche int not null default 0, primary key(spieler,tag,art));
create index if not exists tageswertung_tag on kf.tageswertung(tag, art);
alter table kf.turm enable row level security;
alter table kf.tageswertung enable row level security;
alter table kf.lauf add column if not exists tag date;
create or replace function kf.heute() returns date language sql stable set search_path='' as $$ select (now() at time zone 'Europe/Vienna')::date $$;

-- Baut einen Turm mit 3 x 6 Räumen. Er entsteht entlang eines gültigen Weges und ist dadurch immer lösbar.
-- Räume: g Gegner, t Trank, x Verdoppler, f Falle, k Schlüssel, c Truhe. Raum 0 bis 2 ist unten, 15 bis 17 oben.
create or replace function kf.turm_bauen() returns jsonb language plpgsql set search_path='' as $$
declare p int := 10+floor(random()*6)::int; p0 int; r jsonb := '{}'; offen int[] := array[0,1,2]; da boolean[] := array_fill(false, array[18]);
  c int; q int; x float; v int; w float; a text; schl int := 0; kg int := 0; xs int := 0; oben int; stand int[] := '{}'; i int; k int;
begin
  p0 := p;
  for i in 1..18 loop
    c := offen[1+floor(random()*array_length(offen,1))::int]; offen := array_remove(offen,c); da[c+1] := true; x := random(); w := random();
    if i > 5 and xs < 1 and x < 0.12 then a := 'x'; v := 2; xs := 1; p := p*2;
    elsif i > 1 and kg < 2 and x < 0.24 then a := 'k'; v := 0; kg := kg+1; schl := schl+1;
    elsif schl > 0 and x < 0.45 then a := 'c'; v := greatest(2, floor(p*(0.5+0.4*w)))::int; schl := schl-1; p := p+v;
    elsif i > 1 and x > 0.88 then a := 'f'; v := greatest(1, floor(p*(0.12+0.25*w)))::int; p := p-v;
    elsif i > 1 and x > 0.76 then a := 't'; v := greatest(1, floor(p*(0.1+0.25*w)))::int; p := p+v;
    else a := 'g'; v := greatest(1, floor(p*(0.25+0.55*w)))::int; p := p+v; end if;
    r := r || jsonb_build_object(c::text, jsonb_build_array(a,v)); stand := stand || p;
    if c >= 15 and oben is null then oben := i; end if;
    foreach q in array array[case when c%3>0 then c-1 end, case when c%3<2 then c+1 end, c-3, c+3] loop
      if q between 0 and 17 and not da[q+1] and not q = any(offen) then offen := offen || q; end if;
    end loop;
  end loop;
  k := greatest(oben, 13);
  return jsonb_build_object('h',6,'p',p0,'boss',greatest(1, floor(stand[k]*0.95)::int),'r',(select jsonb_agg(r->(j::text) order by j) from generate_series(0,17) j));
end $$;
create or replace function kf.tagesturm() returns jsonb language plpgsql set search_path='' as $$
declare d jsonb;
begin
  select daten into d from kf.turm where tag=kf.heute();
  if d is null then
    delete from kf.turm where tag < kf.heute()-30; delete from kf.tageswertung where tag < kf.heute()-30;
    insert into kf.turm values(kf.heute(), kf.turm_bauen()) on conflict do nothing;
    select daten into d from kf.turm where tag=kf.heute();
  end if;
  return d;
end $$;
create or replace function public.kf_tag(p_token text default null) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token);
begin
  return json_build_object('tag',kf.heute(),'turm',kf.tagesturm(),
    'meine',(select json_object_agg(art, json_build_object('wert',wert,'neben',neben,'versuche',versuche)) from kf.tageswertung where spieler=i and tag=kf.heute()),
    'gestern',(select json_object_agg(art,nick) from (select distinct on (t.art) t.art, s.nick from kf.tageswertung t join kf.spieler s on s.id=t.spieler
       where t.tag=kf.heute()-1 and t.wert is not null order by t.art, case when t.art='turm' then t.wert else -t.wert end, t.neben desc, t.am) g));
end $$;
create or replace function kf.tagesplatz(i bigint, p_art text) returns int language sql stable set search_path='' as $$
  select platz::int from (select spieler, row_number() over(order by case when art='turm' then wert else -wert end, neben desc, am, spieler) platz
    from kf.tageswertung where tag=kf.heute() and art=p_art and wert is not null) q where spieler=i $$;

-- Lösung des Tagesturms: der Server spielt jeden Zug nach
create or replace function public.kf_turm(p_token text, p_tag date, p_zuege int[]) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); t jsonb; p bigint; da boolean[] := array_fill(false, array[18]); c int; a text; v int; schl int := 0; oben boolean := false; n int := coalesce(array_length(p_zuege,1),0); alt kf.tageswertung;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_tag is distinct from kf.heute() then return json_build_object('fehler','vorbei'); end if;
  if n < 1 or n > 18 or array_ndims(p_zuege) <> 1 or array_lower(p_zuege,1) <> 1 then return json_build_object('fehler','zug'); end if;
  t := kf.tagesturm(); p := (t->>'p')::int;
  foreach c in array p_zuege loop
    if c is null or c < 0 or c > 17 or da[c+1] then return json_build_object('fehler','zug'); end if;
    if not (c < 3 or (c%3>0 and da[c]) or (c%3<2 and da[c+2]) or da[c-2] or (c < 15 and da[c+4])) then return json_build_object('fehler','zug'); end if;
    a := t->'r'->c->>0; v := (t->'r'->c->>1)::int;
    if a='g' then if p <= v then return json_build_object('fehler','zug'); end if; p := p+v;
    elsif a='t' then p := p+v; elsif a='x' then p := p*2;
    elsif a='f' then if p <= v then return json_build_object('fehler','zug'); end if; p := p-v;
    elsif a='k' then schl := schl+1;
    elsif a='c' then if schl < 1 then return json_build_object('fehler','zug'); end if; schl := schl-1; p := p+v; end if;
    da[c+1] := true; oben := oben or c >= 15;
  end loop;
  if not oben or p <= (t->>'boss')::int then return json_build_object('fehler','zug'); end if;
  insert into kf.tageswertung as w(spieler,tag,art,wert,neben) values(i,kf.heute(),'turm',n+1,p)
    on conflict(spieler,tag,art) do update set wert=excluded.wert, neben=excluded.neben, am=now()
    where w.wert is null or excluded.wert < w.wert or (excluded.wert = w.wert and excluded.neben > w.neben);
  return json_build_object('ok',true,'neu',found,'platz',kf.tagesplatz(i,'turm'));
end $$;

drop function if exists public.kf_start(text);
create or replace function public.kf_start(p_token text, p_art text default null) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); u uuid := gen_random_uuid(); d date := case when p_art='tag' then kf.heute() end; n int;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if d is not null then
    insert into kf.tageswertung as w(spieler,tag,art,versuche) values(i,d,'schlacht',1)
      on conflict(spieler,tag,art) do update set versuche=w.versuche+1 where w.versuche < 3 returning versuche into n;
    if n is null then return json_build_object('fehler','versuche'); end if;
  end if;
  insert into kf.lauf(id,spieler,tag) values(u,i,d) on conflict(spieler) do update
    set id=u, start=now(), letzter=now(), pulse=0, sek=0, kills=0, ungueltig=false, tag=d;
  return json_build_object('lauf',u,'versuch',n);
end $$;

create or replace function public.kf_ende(p_token text, p_lauf uuid, p_sek int, p_kills int) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); r kf.lauf; a kf.spieler; neu boolean; platz int; wplatz int; k numeric; soll int; mo date := kf.montag(now());
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  delete from kf.lauf where id=p_lauf and spieler=i returning * into r;
  if r.id is null or p_sek is null or p_kills is null or p_sek < 1 then return json_build_object('fehler','lauf'); end if;
  select * into a from kf.spieler where id=i for update;
  k := (kf.stufe(a.stand,'kas')+kf.stufe(a.stand,'schm')+kf.stufe(a.stand,'sch')+kf.stufe(a.stand,'held'))/4.0;
  if kf.baukosten(a.stand) > 3000 + (8+3*a.gebiete)*extract(epoch from now()-a.erstellt) then
    k := 1; if not a.uebernommen then perform kf.markieren(i,'burg'); end if; end if;
  if r.tag is not null then k := 10; end if;
  soll := floor((p_sek-1)/15);
  if r.ungueltig or p_sek < r.sek or p_kills < r.kills or p_kills-r.kills > 25*(p_sek-r.sek)+60
     or p_sek > extract(epoch from now()-r.start)+3 or p_sek > least(300, 230+25*ln(k)) or (soll >= 2 and r.pulse < 0.4*soll) then
    perform kf.markieren(i,'rekord'); return json_build_object('fehler','lauf'); end if;
  if p_sek > 190+22*ln(k) then perform kf.markieren(i,'hoch'); end if;
  if r.pulse < 0.7*soll then perform kf.markieren(i,'luecken'); end if;
  if p_sek > 60 and p_kills < 3*p_sek then perform kf.markieren(i,'wenigkills'); end if;
  if p_sek > 60 and extract(epoch from now()-r.start) > 4*p_sek+300 then perform kf.markieren(i,'langsam'); end if;
  if r.tag is not null then
    if r.tag <> kf.heute() then return json_build_object('fehler','vorbei'); end if;
    update kf.tageswertung set wert=p_sek, neben=p_kills, am=now() where spieler=i and tag=r.tag and art='schlacht'
      and (wert is null or p_sek > wert or (p_sek = wert and p_kills > neben)); neu := found;
    return json_build_object('neu',neu,'platz',kf.tagesplatz(i,'schlacht'));
  end if;
  update kf.spieler set rekord=p_sek, rekord_am=now() where id=i and rekord < p_sek; neu := found;
  delete from kf.woche where montag < mo-56;
  insert into kf.woche as w(spieler,montag,rekord) values(i,mo,p_sek)
    on conflict(spieler,montag) do update set rekord=excluded.rekord, am=now() where w.rekord < excluded.rekord;
  select 1+count(*) into platz from kf.spieler x, kf.spieler m where m.id=i and x.id<>i
    and (x.rekord>m.rekord or (x.rekord=m.rekord and x.rekord_am<m.rekord_am));
  select 1+count(*) into wplatz from kf.woche x, kf.woche m where m.spieler=i and m.montag=mo and x.montag=mo and x.spieler<>i
    and (x.rekord>m.rekord or (x.rekord=m.rekord and x.am<m.am));
  return json_build_object('neu',neu,'platz',platz,'woche',wplatz);
end $$;

create or replace function public.kf_rangliste(p_token text default null, p_art text default 'gesamt') returns json
language plpgsql stable security definer set search_path='' as $$
declare i bigint := kf.wer(p_token);
begin
  if p_art in ('turm','schlacht') then
    return (with r as (select s.nick, t.wert, t.neben, t.spieler=i is true ich, row_number() over(order by case when p_art='turm' then t.wert else -t.wert end, t.neben desc, t.am, t.spieler) platz
        from kf.tageswertung t join kf.spieler s on s.id=t.spieler where t.tag=kf.heute() and t.art=p_art and t.wert is not null)
      select json_build_object('liste',coalesce(json_agg(json_build_object('platz',platz,'nick',nick,'wert',wert,'neben',neben,'ich',ich) order by platz),'[]'::json)) from r where platz<=100 or ich);
  end if;
  return (with r as (
    select id,nick,rekord,gebiete,sterne,row_number() over(order by rekord desc, rekord_am nulls last, gebiete desc, sterne desc, id) platz
      from kf.spieler where p_art is distinct from 'woche' and (rekord>0 or gebiete>0)
    union all
    select s.id,s.nick,w.rekord,s.gebiete,s.sterne,row_number() over(order by w.rekord desc, w.am, s.id)
      from kf.woche w join kf.spieler s on s.id=w.spieler where p_art='woche' and w.montag=kf.montag(now()))
  select json_build_object('liste',coalesce(json_agg(json_build_object('platz',platz,'nick',nick,'rekord',rekord,'gebiete',gebiete,'sterne',sterne,'ich',id is not distinct from i) order by platz),'[]'::json))
  from r where platz<=100 or id is not distinct from i);
end $$;
revoke all on all tables in schema kf from public, anon, authenticated;
revoke execute on all functions in schema kf from public, anon, authenticated;
revoke execute on function public.kf_tag(text), public.kf_turm(text,date,int[]), public.kf_start(text,text), public.kf_ende(text,uuid,int,int), public.kf_rangliste(text,text) from public;
grant execute on function public.kf_tag(text), public.kf_turm(text,date,int[]), public.kf_start(text,text), public.kf_ende(text,uuid,int,int), public.kf_rangliste(text,text) to anon, authenticated;
notify pgrst, 'reload schema';

-- Tageslimit für Gebiete großzügiger (ehrliche Vielspieler schafften 59 an einem Tag), Tagesschlacht enger begrenzt
create or replace function public.kf_speichern(p_token text, p_stand jsonb) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); l int; a kf.spieler; plus int; al int; tag date := (now() at time zone 'Europe/Vienna')::date; heute int; ueb boolean;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_stand is null or jsonb_typeof(p_stand)<>'object' or length(p_stand::text) > 6000
     or coalesce(p_stand->>'L','') !~ '^[0-9]{1,4}$' then return json_build_object('fehler','stand'); end if;
  delete from kf.versuch where zeit < now()-interval '1 hour';
  select * into a from kf.spieler where id=i for update;
  l := (p_stand->>'L')::int;
  if a.stand is not null then
    al := (a.stand->>'L')::int;
    if l < al or (l = al and kf.summe(p_stand) < kf.summe(a.stand)) then return json_build_object('fehler','veraltet'); end if;
  end if;
  ueb := a.uebernommen or (a.stand is null and (l > 1 or kf.summe(p_stand) > 6));
  heute := case when a.geb_tag = tag then a.geb_heute else 0 end;
  plus := greatest(0, least(l-1-a.gebiete, floor(extract(epoch from now()-a.geb_am)/50)::int, 5, 250-heute));
  update kf.spieler set stand=p_stand, zuletzt=now(), gebiete=gebiete+plus, sterne=kf.sterne(p_stand, a.gebiete+plus), uebernommen=ueb, geb_tag=tag, geb_heute=heute+plus,
    geb_am=case when plus>0 then now() else geb_am end where id=i;
  if heute+plus > 150 then perform kf.markieren(i,'vielegebiete'); end if;
  if l-1-a.gebiete-plus > 15 and not ueb then perform kf.markieren(i,'gebiete'); end if;
  return json_build_object('ok',true);
end $$;
create or replace function public.kf_ende(p_token text, p_lauf uuid, p_sek int, p_kills int) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); r kf.lauf; a kf.spieler; neu boolean; platz int; wplatz int; k numeric; soll int; mo date := kf.montag(now());
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  delete from kf.lauf where id=p_lauf and spieler=i returning * into r;
  if r.id is null or p_sek is null or p_kills is null or p_sek < 1 then return json_build_object('fehler','lauf'); end if;
  select * into a from kf.spieler where id=i for update;
  k := (kf.stufe(a.stand,'kas')+kf.stufe(a.stand,'schm')+kf.stufe(a.stand,'sch')+kf.stufe(a.stand,'held'))/4.0;
  if kf.baukosten(a.stand) > 3000 + (8+3*a.gebiete)*extract(epoch from now()-a.erstellt) then
    k := 1; if not a.uebernommen then perform kf.markieren(i,'burg'); end if; end if;
  if r.tag is not null then k := 10; end if;
  soll := floor((p_sek-1)/15);
  if r.ungueltig or p_sek < r.sek or p_kills < r.kills or p_kills-r.kills > 25*(p_sek-r.sek)+60
     or p_sek > extract(epoch from now()-r.start)+3 or p_sek > (case when r.tag is not null then 240 else least(300, 230+25*ln(k)) end) or (soll >= 2 and r.pulse < 0.4*soll) then
    perform kf.markieren(i,'rekord'); return json_build_object('fehler','lauf'); end if;
  if p_sek > (case when r.tag is not null then 205 else 190+22*ln(k) end) then perform kf.markieren(i,'hoch'); end if;
  if r.pulse < 0.7*soll then perform kf.markieren(i,'luecken'); end if;
  if p_sek > 60 and p_kills < 3*p_sek then perform kf.markieren(i,'wenigkills'); end if;
  if p_sek > 60 and extract(epoch from now()-r.start) > 4*p_sek+300 then perform kf.markieren(i,'langsam'); end if;
  if r.tag is not null then
    if r.tag <> kf.heute() then return json_build_object('fehler','vorbei'); end if;
    update kf.tageswertung set wert=p_sek, neben=p_kills, am=now() where spieler=i and tag=r.tag and art='schlacht'
      and (wert is null or p_sek > wert or (p_sek = wert and p_kills > neben)); neu := found;
    return json_build_object('neu',neu,'platz',kf.tagesplatz(i,'schlacht'));
  end if;
  update kf.spieler set rekord=p_sek, rekord_am=now() where id=i and rekord < p_sek; neu := found;
  delete from kf.woche where montag < mo-56;
  insert into kf.woche as w(spieler,montag,rekord) values(i,mo,p_sek)
    on conflict(spieler,montag) do update set rekord=excluded.rekord, am=now() where w.rekord < excluded.rekord;
  select 1+count(*) into platz from kf.spieler x, kf.spieler m where m.id=i and x.id<>i
    and (x.rekord>m.rekord or (x.rekord=m.rekord and x.rekord_am<m.rekord_am));
  select 1+count(*) into wplatz from kf.woche x, kf.woche m where m.spieler=i and m.montag=mo and x.montag=mo and x.spieler<>i
    and (x.rekord>m.rekord or (x.rekord=m.rekord and x.am<m.am));
  return json_build_object('neu',neu,'platz',platz,'woche',wplatz);
end $$;
notify pgrst, 'reload schema';

-- Ehrliche Läufe nicht ablehnen: Heldenkräfte besiegen viele Gegner auf einmal, und der Start kommt bei schlechtem Netz verspätet an
create or replace function public.kf_puls(p_token text, p_lauf uuid, p_sek int, p_kills int, p_n int) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); r kf.lauf; echt boolean;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  select * into r from kf.lauf where id=p_lauf and spieler=i for update;
  if r.id is null then return json_build_object('fehler','lauf'); end if;
  if p_sek is null or p_kills is null or p_n is null or p_n < 1 or p_sek <= r.sek or p_kills < r.kills
     or p_sek > extract(epoch from now()-r.start)+12 or p_kills-r.kills > 30*(p_sek-r.sek)+350 then
    update kf.lauf set ungueltig=true where id=r.id;
  else
    echt := now()-r.letzter >= interval '9 seconds';
    update kf.lauf set pulse=pulse+case when echt then 1 else 0 end, letzter=case when echt then now() else letzter end,
      sek=p_sek, kills=p_kills where id=r.id;
  end if;
  return json_build_object('ok',true);
end $$;
create or replace function public.kf_ende(p_token text, p_lauf uuid, p_sek int, p_kills int) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); r kf.lauf; a kf.spieler; neu boolean; platz int; wplatz int; k numeric; soll int; mo date := kf.montag(now());
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  delete from kf.lauf where id=p_lauf and spieler=i returning * into r;
  if r.id is null or p_sek is null or p_kills is null or p_sek < 1 then return json_build_object('fehler','lauf'); end if;
  select * into a from kf.spieler where id=i for update;
  k := (kf.stufe(a.stand,'kas')+kf.stufe(a.stand,'schm')+kf.stufe(a.stand,'sch')+kf.stufe(a.stand,'held'))/4.0;
  if kf.baukosten(a.stand) > 3000 + (8+3*a.gebiete)*extract(epoch from now()-a.erstellt) then
    k := 1; if not a.uebernommen then perform kf.markieren(i,'burg'); end if; end if;
  if r.tag is not null then k := 10; end if;
  soll := floor((p_sek-1)/15);
  if r.ungueltig or p_sek < r.sek or p_kills < r.kills or p_kills-r.kills > 30*(p_sek-r.sek)+350
     or p_sek > extract(epoch from now()-r.start)+12 or p_sek > (case when r.tag is not null then 240 else least(300, 230+25*ln(k)) end) or (soll >= 2 and r.pulse < 0.4*soll) then
    perform kf.markieren(i,'rekord'); return json_build_object('fehler','lauf'); end if;
  if p_sek > (case when r.tag is not null then 205 else 190+22*ln(k) end) then perform kf.markieren(i,'hoch'); end if;
  if p_sek > extract(epoch from now()-r.start)+3 then perform kf.markieren(i,'vorlauf'); end if;
  if r.pulse < 0.7*soll then perform kf.markieren(i,'luecken'); end if;
  if p_sek > 60 and p_kills < 3*p_sek then perform kf.markieren(i,'wenigkills'); end if;
  if p_sek > 60 and extract(epoch from now()-r.start) > 4*p_sek+300 then perform kf.markieren(i,'langsam'); end if;
  if r.tag is not null then
    if r.tag <> kf.heute() then return json_build_object('fehler','vorbei'); end if;
    update kf.tageswertung set wert=p_sek, neben=p_kills, am=now() where spieler=i and tag=r.tag and art='schlacht'
      and (wert is null or p_sek > wert or (p_sek = wert and p_kills > neben)); neu := found;
    return json_build_object('neu',neu,'platz',kf.tagesplatz(i,'schlacht'));
  end if;
  update kf.spieler set rekord=p_sek, rekord_am=now() where id=i and rekord < p_sek; neu := found;
  delete from kf.woche where montag < mo-56;
  insert into kf.woche as w(spieler,montag,rekord) values(i,mo,p_sek)
    on conflict(spieler,montag) do update set rekord=excluded.rekord, am=now() where w.rekord < excluded.rekord;
  select 1+count(*) into platz from kf.spieler x, kf.spieler m where m.id=i and x.id<>i
    and (x.rekord>m.rekord or (x.rekord=m.rekord and x.rekord_am<m.rekord_am));
  select 1+count(*) into wplatz from kf.woche x, kf.woche m where m.spieler=i and m.montag=mo and x.montag=mo and x.spieler<>i
    and (x.rekord>m.rekord or (x.rekord=m.rekord and x.am<m.am));
  return json_build_object('neu',neu,'platz',platz,'woche',wplatz);
end $$;
notify pgrst, 'reload schema';

-- Umzug auf die eigene Adresse: Einmalcode statt Sitzungsschlüssel in der Weiterleitung, gilt eine Minute und nur einmal
create table if not exists kf.umzug(hash bytea primary key, spieler bigint not null references kf.spieler on delete cascade, bis timestamptz not null);
create index if not exists umzug_spieler on kf.umzug(spieler);
alter table kf.umzug enable row level security;
create or replace function public.kf_umzug(p_token text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); t text := encode(extensions.gen_random_bytes(32),'hex');
begin
  if i is null then return json_build_object('fehler','abgelaufen'); end if;
  delete from kf.umzug where bis < now() or spieler=i;
  insert into kf.umzug values(extensions.digest(t,'sha256'), i, now()+interval '1 minute');
  return json_build_object('code',t);
end $$;
create or replace function public.kf_einziehen(p_code text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint; n text;
begin
  delete from kf.umzug where hash=extensions.digest(coalesce(p_code,''),'sha256') and bis > now() returning spieler into i;
  if i is null then return json_build_object('fehler','abgelaufen'); end if;
  select nick into n from kf.spieler where id=i;
  return json_build_object('token',kf.neue_sitzung(i),'nick',n);
end $$;
revoke all on kf.umzug from public, anon, authenticated;
revoke execute on function public.kf_umzug(text), public.kf_einziehen(text) from public;
grant execute on function public.kf_umzug(text), public.kf_einziehen(text) to anon, authenticated;
notify pgrst, 'reload schema';

-- 1.14.1: Goldpruefung. Vermoegen = Gold + bisherige Baukosten; es darf nur so schnell wachsen, wie es das Spiel hergibt.
alter table kf.spieler add column if not exists gold_rahmen numeric;
alter table kf.spieler add column if not exists gold_am timestamptz;

create or replace function kf.vermoegen(s jsonb) returns numeric language sql immutable set search_path='' as $$
  select kf.baukosten(s) + case when coalesce(s->>'gold','') ~ '^[0-9]{1,10}$' then (s->>'gold')::numeric else 0 end $$;

-- hoechste Beute fuer ein neu erobertes Gebiet
create or replace function kf.beute(l int, mine int) returns numeric language sql immutable set search_path='' as $$
  select (900+23*l)*(1+.1*(mine-1)) + 60+15*l $$;

create or replace function public.kf_speichern(p_token text, p_stand jsonb) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); l int; a kf.spieler; plus int; al int; tag date := (now() at time zone 'Europe/Vienna')::date; heute int; ueb boolean;
  mine int; n int := 0; lg int; rate numeric; ruhe numeric; sek numeric; rahmen numeric; mehr numeric; zuviel numeric := 0; s jsonb := p_stand;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_stand is null or jsonb_typeof(p_stand)<>'object' or length(p_stand::text) > 6000
     or coalesce(p_stand->>'L','') !~ '^[0-9]{1,4}$' or coalesce(p_stand->>'gold','0') !~ '^[0-9]{1,10}$'
     or jsonb_typeof(coalesce(p_stand->'b','{}'::jsonb))<>'object' then return json_build_object('fehler','stand'); end if;
  if exists(select 1 from jsonb_each_text(coalesce(p_stand->'b','{}'::jsonb)) x where coalesce(x.value,'') !~ '^[0-9]{1,3}$') then return json_build_object('fehler','stand'); end if;
  delete from kf.versuch where zeit < now()-interval '1 hour';
  select * into a from kf.spieler where id=i for update;
  l := (p_stand->>'L')::int;
  heute := case when a.geb_tag = tag then a.geb_heute else 0 end;
  plus := greatest(0, least(l-1-a.gebiete, floor(extract(epoch from now()-a.geb_am)/50)::int, 5, 250-heute));
  if a.stand is not null then
    al := (a.stand->>'L')::int;
    if l < al or (l = al and kf.summe(p_stand) < kf.summe(a.stand)) then return json_build_object('fehler','veraltet'); end if;
    mine := least(kf.stufe(p_stand,'mine'), kf.stufe(a.stand,'mine')+3);
    lg := least(l, a.gebiete+plus+30);
    if plus > 0 then n := greatest(plus, least(l-al, floor(extract(epoch from now()-a.geb_am)/50)::int)); end if;
    rate := .4*kf.beute(lg,mine)/50;                 -- Wiederholungen, Belagerung, Aufgaben, je Sekunde
    ruhe := (mine + .3*lg)/60;                       -- Mine und Sterne, je Sekunde
    sek := greatest(0, extract(epoch from now()-coalesce(a.gold_am, now()-interval '5 minutes')));
    rahmen := least(900*rate + 28800*ruhe, coalesce(a.gold_rahmen,0) + sek*rate + least(sek,28800)*ruhe);
    rahmen := rahmen + n*kf.beute(lg,mine);
    mehr := kf.vermoegen(p_stand) - kf.vermoegen(a.stand);
  else
    mine := kf.stufe(p_stand,'mine'); rate := 0;
    rahmen := 20000 + (select coalesce(sum(kf.beute(g,mine)),0) from generate_series(1, least(l,100)) g);
    mehr := kf.vermoegen(p_stand);
  end if;
  if mehr > rahmen + 500 then
    zuviel := ceil(mehr - rahmen);
    if zuviel > 900*rate + 5000 then perform kf.markieren(i,'gold'); end if;
    if zuviel > coalesce((p_stand->>'gold')::numeric,0) then
      if a.stand is not null then return json_build_object('fehler','gold','stand',a.stand); end if;
      zuviel := coalesce((p_stand->>'gold')::numeric,0);
    end if;
    s := jsonb_set(p_stand, '{gold}', to_jsonb(coalesce((p_stand->>'gold')::bigint,0) - zuviel::bigint));
    mehr := rahmen;
  end if;
  rahmen := greatest(0, rahmen - greatest(0, mehr));
  ueb := a.uebernommen or (a.stand is null and (l > 1 or kf.summe(p_stand) > 6));
  update kf.spieler set stand=s, gold_rahmen=rahmen, gold_am=now(), zuletzt=now(), gebiete=gebiete+plus, sterne=kf.sterne(p_stand, a.gebiete+plus), uebernommen=ueb, geb_tag=tag, geb_heute=heute+plus,
    geb_am=case when plus>0 then now() else geb_am end where id=i;
  if heute+plus > 150 then perform kf.markieren(i,'vielegebiete'); end if;
  if l-1-a.gebiete-plus > 15 and not ueb then perform kf.markieren(i,'gebiete'); end if;
  if zuviel > 0 then return json_build_object('ok',true,'zuviel',zuviel::bigint); end if;
  return json_build_object('ok',true);
end $$;
revoke all on function kf.vermoegen(jsonb), kf.beute(int,int) from public, anon, authenticated;

-- 1.14.2: Nachricht an einen Spieler, zurueckgesetzte Spielstaende (Feld rn) setzen sich gegen alte Kopien im Browser durch
alter table kf.spieler add column if not exists nachricht text;

create or replace function public.kf_laden(p_token text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token);
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  update kf.sitzung set bis=now()+interval '90 days' where hash=extensions.digest(p_token,'sha256');
  return (select json_build_object('stand',stand,'nachricht',nachricht) from kf.spieler where id=i);
end $$;

create or replace function public.kf_gelesen(p_token text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token);
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  update kf.spieler set nachricht=null where id=i;
  return json_build_object('ok',true);
end $$;
revoke execute on function public.kf_gelesen(text) from public;
grant execute on function public.kf_gelesen(text) to anon, authenticated;

create or replace function public.kf_speichern(p_token text, p_stand jsonb) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); l int; a kf.spieler; plus int; al int; tag date := (now() at time zone 'Europe/Vienna')::date; heute int; ueb boolean;
  mine int; n int := 0; lg int; rate numeric; ruhe numeric; sek numeric; rahmen numeric; mehr numeric; zuviel numeric := 0; s jsonb := p_stand;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_stand is null or jsonb_typeof(p_stand)<>'object' or length(p_stand::text) > 6000
     or coalesce(p_stand->>'L','') !~ '^[0-9]{1,4}$' or coalesce(p_stand->>'gold','0') !~ '^[0-9]{1,10}$'
     or jsonb_typeof(coalesce(p_stand->'b','{}'::jsonb))<>'object' then return json_build_object('fehler','stand'); end if;
  if exists(select 1 from jsonb_each_text(coalesce(p_stand->'b','{}'::jsonb)) x where coalesce(x.value,'') !~ '^[0-9]{1,3}$') then return json_build_object('fehler','stand'); end if;
  delete from kf.versuch where zeit < now()-interval '1 hour';
  select * into a from kf.spieler where id=i for update;
  if a.stand is not null and (case when coalesce(p_stand->>'rn','') ~ '^[0-9]{1,4}$' then (p_stand->>'rn')::int else 0 end) <> coalesce((a.stand->>'rn')::int,0) then
    return json_build_object('fehler','gold','stand',a.stand,'nachricht',a.nachricht);
  end if;
  l := (p_stand->>'L')::int;
  heute := case when a.geb_tag = tag then a.geb_heute else 0 end;
  plus := greatest(0, least(l-1-a.gebiete, floor(extract(epoch from now()-a.geb_am)/50)::int, 5, 250-heute));
  if a.stand is not null then
    al := (a.stand->>'L')::int;
    if l < al or (l = al and kf.summe(p_stand) < kf.summe(a.stand)) then return json_build_object('fehler','veraltet'); end if;
    mine := least(kf.stufe(p_stand,'mine'), kf.stufe(a.stand,'mine')+3);
    lg := least(l, a.gebiete+plus+30);
    if plus > 0 then n := greatest(plus, least(l-al, floor(extract(epoch from now()-a.geb_am)/50)::int)); end if;
    rate := .4*kf.beute(lg,mine)/50;                 -- Wiederholungen, Belagerung, Aufgaben, je Sekunde
    ruhe := (mine + .3*lg)/60;                       -- Mine und Sterne, je Sekunde
    sek := greatest(0, extract(epoch from now()-coalesce(a.gold_am, now()-interval '5 minutes')));
    rahmen := least(900*rate + 28800*ruhe, coalesce(a.gold_rahmen,0) + sek*rate + least(sek,28800)*ruhe);
    rahmen := rahmen + n*kf.beute(lg,mine);
    mehr := kf.vermoegen(p_stand) - kf.vermoegen(a.stand);
  else
    mine := kf.stufe(p_stand,'mine'); rate := 0;
    rahmen := 20000 + (select coalesce(sum(kf.beute(g,mine)),0) from generate_series(1, least(l,100)) g);
    mehr := kf.vermoegen(p_stand);
  end if;
  if mehr > rahmen + 500 then
    zuviel := ceil(mehr - rahmen);
    if zuviel > 900*rate + 5000 then perform kf.markieren(i,'gold'); end if;
    if zuviel > coalesce((p_stand->>'gold')::numeric,0) then
      if a.stand is not null then return json_build_object('fehler','gold','stand',a.stand,'nachricht',a.nachricht); end if;
      zuviel := coalesce((p_stand->>'gold')::numeric,0);
    end if;
    s := jsonb_set(p_stand, '{gold}', to_jsonb(coalesce((p_stand->>'gold')::bigint,0) - zuviel::bigint));
    mehr := rahmen;
  end if;
  rahmen := greatest(0, rahmen - greatest(0, mehr));
  ueb := a.uebernommen or (a.stand is null and (l > 1 or kf.summe(p_stand) > 6));
  update kf.spieler set stand=s, gold_rahmen=rahmen, gold_am=now(), zuletzt=now(), gebiete=gebiete+plus, sterne=kf.sterne(p_stand, a.gebiete+plus), uebernommen=ueb, geb_tag=tag, geb_heute=heute+plus,
    geb_am=case when plus>0 then now() else geb_am end where id=i;
  if heute+plus > 150 then perform kf.markieren(i,'vielegebiete'); end if;
  if l-1-a.gebiete-plus > 15 and not ueb then perform kf.markieren(i,'gebiete'); end if;
  if zuviel > 0 then return json_build_object('ok',true,'zuviel',zuviel::bigint); end if;
  return json_build_object('ok',true);
end $$;

-- 1.14.3 (nur Server): Gast-Uebernahme begrenzt, stuendliche Sicherung, Wiederherstellen gewinnt gegen den Browser, Schummelprotokoll
create table if not exists kf.protokoll(
  id bigint generated always as identity primary key,
  spieler bigint not null references kf.spieler on delete cascade,
  am timestamptz not null default now(), zuletzt timestamptz not null default now(),
  art text not null, anzahl int not null default 1, betrag numeric not null, moeglich numeric not null, gebiet int not null);
create index if not exists protokoll_spieler on kf.protokoll(spieler, am desc);
alter table kf.protokoll enable row level security;
revoke all on kf.protokoll from public, anon, authenticated;

-- Wiederholte Versuche innerhalb von 10 Minuten werden zu einem Eintrag zusammengefasst
create or replace function kf.notieren(p bigint, p_art text, p_betrag numeric, p_moeglich numeric, p_gebiet int) returns void language plpgsql set search_path='' as $$
begin
  update kf.protokoll set anzahl=anzahl+1, zuletzt=now(), betrag=greatest(betrag, round(p_betrag))
    where id = (select id from kf.protokoll where spieler=p and art=p_art and zuletzt > now()-interval '10 minutes' order by id desc limit 1);
  if not found then
    insert into kf.protokoll(spieler,art,betrag,moeglich,gebiet) values(p, p_art, round(p_betrag), round(p_moeglich), p_gebiet);
  end if;
end $$;

-- Was ein Gast bis Gebiet l hoechstens erspielt haben kann, samt reichlich Einnahmen der Goldmine
create or replace function kf.gast_rahmen(l int, mine int) returns numeric language sql immutable set search_path='' as $$
  select 3000 + 2400*(mine+.3*least(l,101)) + (select coalesce(sum(kf.beute(g,mine)),0) from generate_series(1, least(l,101)) g) $$;

create or replace function kf.gast_pruefen(p jsonb) returns jsonb language plpgsql immutable set search_path='' as $$
declare l int := (p->>'L')::int; s jsonb := p; f numeric := 1; g int; b jsonb;
begin
  if l > 101 then
    l := 101; s := s || jsonb_build_object('L',l);
  end if;
  if jsonb_typeof(s->'st')='object' then
    s := jsonb_set(s,'{st}',(select coalesce(jsonb_object_agg(k,v),'{}'::jsonb) from jsonb_each(s->'st') x(k,v) where k ~ '^[0-9]{1,4}$' and k::int < l));
  end if;
  g := least(kf.stufe(p,'burg'), 3+l/4); b := null;
  loop
    b := (select jsonb_object_agg(k, case when k='burg' then 1+floor((g-1)*f)::int else 1+floor((least(kf.stufe(p,k), 3*g)-1)*f)::int end)
          from unnest(array['burg','kas','schm','sch','mine','held']) k);
    exit when kf.baukosten(jsonb_build_object('b',b)) <= kf.gast_rahmen(l, (b->>'mine')::int) or f < .01;
    f := f*.95;
  end loop;
  if exists(select 1 from jsonb_each_text(b) x where x.value::int < kf.stufe(p,x.key)) then s := jsonb_set(s,'{b}',b); end if;
  return s;
end $$;

create table if not exists kf.stundensicherung(am timestamptz primary key default now(), spieler int not null, daten jsonb not null);
alter table kf.stundensicherung enable row level security;
revoke all on kf.stundensicherung from public, anon, authenticated;

-- Ohne Zugangsdaten: geloeschte oder verlorene Konten kommen nur aus der naechtlichen Sicherung zurueck
create or replace function kf.sichern_stunde() returns text language plpgsql set search_path='' as $$
declare n int; alt timestamptz;
begin
  select count(*) into n from kf.spieler;
  if (select coalesce(sum(length(stand::text)),0) from kf.spieler) > 20000000 then return 'Zu gross für stündliche Sicherung'; end if;
  insert into kf.stundensicherung(am,spieler,daten) values(now(), n, jsonb_build_object('spieler',
    (select coalesce(jsonb_agg(to_jsonb(s)-'pw'-'code'),'[]'::jsonb) from kf.spieler s))) on conflict do nothing;
  delete from kf.stundensicherung where am < now()-interval '48 hours';
  while (select count(*) > 2 and sum(pg_column_size(daten)) > 80000000 from kf.stundensicherung) loop
    select min(am) into alt from kf.stundensicherung; delete from kf.stundensicherung where am=alt;
  end loop;
  return n||' Spieler gesichert';
end $$;

create or replace function kf.einspielen(d jsonb, p_nick text) returns int language plpgsql set search_path='' as $$
declare n int := 0; r kf.spieler; jetzt kf.spieler; neu jsonb;
begin
  for r in select x.* from jsonb_populate_recordset(null::kf.spieler, d->'spieler') x
    where (p_nick is null or lower(x.nick)=lower(p_nick)) and not exists(select 1 from kf.geloescht g where g.id=x.id) loop
    select * into jetzt from kf.spieler where id=r.id for update;
    if found and p_nick is null then continue; end if;
    -- hoehere rn: der wiederhergestellte Stand gewinnt gegen jede Kopie im Browser
    neu := coalesce(r.stand, jetzt.stand);
    neu := neu || jsonb_build_object('rn', least(9999, greatest(coalesce((r.stand->>'rn')::int,0), coalesce((jetzt.stand->>'rn')::int,0))+1), 'ts', floor(extract(epoch from now())*1000));
    if jetzt.id is not null then
      update kf.spieler set stand=neu, rekord=r.rekord, rekord_am=r.rekord_am, gebiete=r.gebiete, sterne=r.sterne, geb_am=now(), gold_am=now(), gold_rahmen=0 where id=r.id;
    else
      if r.pw is null then continue; end if;
      r.stand := neu; r.gold_am := now(); r.gold_rahmen := 0;
      insert into kf.spieler overriding system value select r.* on conflict do nothing;
      if not found then continue; end if;
    end if;
    n := n+1;
    insert into kf.woche select w.* from jsonb_populate_recordset(null::kf.woche, coalesce(d->'woche','[]'::jsonb)) w where w.spieler=r.id on conflict do nothing;
  end loop;
  return n;
end $$;

create or replace function kf.wiederherstellen(p_tag date, p_nick text default null) returns text language plpgsql set search_path='' as $$
declare d jsonb;
begin
  select daten into d from kf.sicherung where tag=p_tag;
  if d is null then return 'Keine Sicherung vom '||p_tag; end if;
  return kf.einspielen(d, p_nick)||' Konten wiederhergestellt';
end $$;

-- Letzte Stundensicherung vor dem Zeitpunkt, nur fuer einen bestimmten Spieler
create or replace function kf.wiederherstellen_stunde(p_zeit timestamptz, p_nick text) returns text language plpgsql set search_path='' as $$
declare d jsonb; t timestamptz;
begin
  if p_nick is null then return 'Bitte einen Nickname angeben'; end if;
  select daten, am into d, t from kf.stundensicherung where am <= p_zeit order by am desc limit 1;
  if d is null then return 'Keine Stundensicherung vor diesem Zeitpunkt'; end if;
  return kf.einspielen(d, p_nick)||' Konten wiederhergestellt, Stand '||to_char(t at time zone 'Europe/Vienna','DD.MM.YYYY HH24:MI');
end $$;

create or replace function kf.aufraeumen() returns void language sql set search_path='' as $$
  delete from kf.versuch where zeit < now()-interval '1 hour';
  delete from kf.sitzung where bis < now();
  delete from kf.meldung where am < now()-interval '6 months';
  delete from kf.protokoll where zuletzt < now()-interval '30 days';
  delete from kf.geloescht where am < now()-interval '30 days';
  insert into kf.geloescht(id) select id from kf.spieler where zuletzt < now()-interval '24 months' on conflict do nothing;
  delete from kf.spieler where zuletzt < now()-interval '24 months' $$;

create or replace function public.kf_speichern(p_token text, p_stand jsonb) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); l int; a kf.spieler; plus int; al int; tag date := (now() at time zone 'Europe/Vienna')::date; heute int; ueb boolean;
  mine int; n int := 0; lg int; rate numeric; ruhe numeric; sek numeric; rahmen numeric; mehr numeric; zuviel numeric := 0; s jsonb; gekuerzt boolean := false; roh jsonb := p_stand;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_stand is null or jsonb_typeof(p_stand)<>'object' or length(p_stand::text) > 6000
     or coalesce(p_stand->>'L','') !~ '^[0-9]{1,4}$' or coalesce(p_stand->>'gold','0') !~ '^[0-9]{1,10}$'
     or jsonb_typeof(coalesce(p_stand->'b','{}'::jsonb))<>'object' then return json_build_object('fehler','stand'); end if;
  if exists(select 1 from jsonb_each_text(coalesce(p_stand->'b','{}'::jsonb)) x where coalesce(x.value,'') !~ '^[0-9]{1,3}$') then return json_build_object('fehler','stand'); end if;
  delete from kf.versuch where zeit < now()-interval '1 hour';
  select * into a from kf.spieler where id=i for update;
  if a.stand is not null and (case when coalesce(p_stand->>'rn','') ~ '^[0-9]{1,4}$' then (p_stand->>'rn')::int else 0 end) <> coalesce((a.stand->>'rn')::int,0) then
    return json_build_object('fehler','gold','stand',a.stand,'nachricht',a.nachricht);
  end if;
  if a.stand is null then
    p_stand := kf.gast_pruefen(p_stand); gekuerzt := p_stand is distinct from roh;
    if gekuerzt then
      perform kf.markieren(i,'gast');
      perform kf.notieren(i, 'gast', kf.vermoegen(roh)-kf.vermoegen(p_stand), kf.gast_rahmen((p_stand->>'L')::int, kf.stufe(p_stand,'mine')), (roh->>'L')::int);
    end if;
  end if;
  s := p_stand;
  l := (p_stand->>'L')::int;
  heute := case when a.geb_tag = tag then a.geb_heute else 0 end;
  plus := greatest(0, least(l-1-a.gebiete, floor(extract(epoch from now()-a.geb_am)/50)::int, 5, 250-heute));
  if a.stand is not null then
    al := (a.stand->>'L')::int;
    if l < al or (l = al and kf.summe(p_stand) < kf.summe(a.stand)) then return json_build_object('fehler','veraltet'); end if;
    mine := least(kf.stufe(p_stand,'mine'), kf.stufe(a.stand,'mine')+3);
    lg := least(l, a.gebiete+plus+30);
    if plus > 0 then n := greatest(plus, least(l-al, floor(extract(epoch from now()-a.geb_am)/50)::int)); end if;
    rate := .4*kf.beute(lg,mine)/50;                 -- Wiederholungen, Belagerung, Aufgaben, je Sekunde
    ruhe := (mine + .3*lg)/60;                       -- Mine und Sterne, je Sekunde
    sek := greatest(0, extract(epoch from now()-coalesce(a.gold_am, now()-interval '5 minutes')));
    rahmen := least(900*rate + 28800*ruhe, coalesce(a.gold_rahmen,0) + sek*rate + least(sek,28800)*ruhe);
    rahmen := rahmen + n*kf.beute(lg,mine);
    mehr := kf.vermoegen(p_stand) - kf.vermoegen(a.stand);
  else
    mine := kf.stufe(p_stand,'mine'); rate := 0;
    rahmen := kf.gast_rahmen(l, mine);
    mehr := kf.vermoegen(p_stand);
  end if;
  if mehr > rahmen + 500 then
    zuviel := ceil(mehr - rahmen);
    perform kf.notieren(i, case when zuviel > coalesce((p_stand->>'gold')::numeric,0) and a.stand is not null then 'abgelehnt' else 'gestrichen' end, zuviel, rahmen, l);
    if zuviel > 900*rate + 5000 then perform kf.markieren(i,'gold'); end if;
    if zuviel > coalesce((p_stand->>'gold')::numeric,0) then
      if a.stand is not null then return json_build_object('fehler','gold','stand',a.stand,'nachricht',a.nachricht); end if;
      zuviel := coalesce((p_stand->>'gold')::numeric,0);
    end if;
    s := jsonb_set(p_stand, '{gold}', to_jsonb(coalesce((p_stand->>'gold')::bigint,0) - zuviel::bigint));
    mehr := rahmen;
  end if;
  rahmen := greatest(0, rahmen - greatest(0, mehr));
  ueb := a.uebernommen or (a.stand is null and (l > 1 or kf.summe(p_stand) > 6));
  update kf.spieler set stand=s, gold_rahmen=rahmen, gold_am=now(), zuletzt=now(), gebiete=gebiete+plus, sterne=kf.sterne(p_stand, a.gebiete+plus), uebernommen=ueb, geb_tag=tag, geb_heute=heute+plus,
    geb_am=case when plus>0 then now() else geb_am end where id=i;
  if heute+plus > 150 then perform kf.markieren(i,'vielegebiete'); end if;
  if l-1-a.gebiete-plus > 15 and not ueb then perform kf.markieren(i,'gebiete'); end if;
  if gekuerzt then return json_build_object('fehler','gold','stand',s); end if;
  if zuviel > 0 then return json_build_object('ok',true,'zuviel',zuviel::bigint); end if;
  return json_build_object('ok',true);
end $$;

revoke all on function kf.notieren(bigint,text,numeric,numeric,int), kf.gast_rahmen(int,int), kf.gast_pruefen(jsonb), kf.sichern_stunde(), kf.einspielen(jsonb,text), kf.wiederherstellen(date,text), kf.wiederherstellen_stunde(timestamptz,text), kf.aufraeumen() from public, anon, authenticated;

do $$ begin
  if exists(select 1 from pg_extension where extname='pg_cron') then
    perform cron.schedule('kronfeste-stunde','5 * * * *','select kf.sichern_stunde()');
  end if;
end $$;

-- 1.14.4 (nur Server): Notfall-Rollback fuer alle Spielstaende
create or replace function kf.alle_zuruecksetzen(p_zeit timestamptz) returns text language plpgsql set search_path='' as $$
declare d jsonb; t timestamptz; n int := 0; r record;
begin
  select x.daten, x.am into d, t from (select daten, am from kf.stundensicherung union all select daten, am from kf.sicherung) x
    where x.am <= p_zeit order by x.am desc limit 1;
  if d is null then return 'Keine Sicherung vor diesem Zeitpunkt'; end if;
  perform kf.sichern_stunde();   -- der jetzige Stand bleibt erhalten, falls man es sich anders ueberlegt
  for r in select s.nick from kf.spieler s join jsonb_to_recordset(d->'spieler') as b(id bigint, stand jsonb) on b.id=s.id where b.stand is not null loop
    n := n + kf.einspielen(d, r.nick);
  end loop;
  return n||' Konten auf den Stand vom '||to_char(t at time zone 'Europe/Vienna','DD.MM.YYYY HH24:MI')||' zurückgesetzt, neuere Konten unverändert';
end $$;
revoke all on function kf.alle_zuruecksetzen(timestamptz) from public, anon, authenticated;

-- 1.15.0: Spielerkarte. Nur Werte, die im Highscore oeffentlich sind
create or replace function public.kf_karte(p_nick text) returns json
language sql stable security definer set search_path='' as $$
  select coalesce((select json_build_object('nick',s.nick,'rekord',s.rekord,'gebiete',s.gebiete,'sterne',s.sterne,
      'b',(select json_object_agg(k, kf.stufe(s.stand,k)) from unnest(array['burg','kas','schm','sch','mine','held']) k),
      'turm',case when coalesce(s.stand->>'tu','') ~ '^[0-9]{1,5}$' then greatest(0,(s.stand->>'tu')::int-1) else 0 end,
      'held',coalesce((select (h.nr-1)::int from jsonb_array_elements_text(case when jsonb_typeof(s.stand->'hx')='array' then s.stand->'hx' else '[]'::jsonb end) with ordinality h(x,nr)
        where h.x ~ '^[0-9]{1,8}$' and h.x::int > 0 and h.nr <= 4 order by h.x::int desc, h.nr limit 1),-1))
    from kf.spieler s where lower(s.nick)=lower(p_nick) and (s.rekord>0 or s.gebiete>0)), json_build_object('fehler','unbekannt')) $$;
revoke execute on function public.kf_karte(text) from public;
grant execute on function public.kf_karte(text) to anon, authenticated;

create or replace function public.kf_rangliste(p_token text default null, p_art text default 'gesamt') returns json
language plpgsql stable security definer set search_path='' as $$
declare i bigint := kf.wer(p_token);
begin
  if p_art in ('turm','schlacht') then
    return (with r as (select s.nick, s.gebiete, s.sterne, t.wert, t.neben, t.spieler=i is true ich, row_number() over(order by case when p_art='turm' then t.wert else -t.wert end, t.neben desc, t.am, t.spieler) platz
        from kf.tageswertung t join kf.spieler s on s.id=t.spieler where t.tag=kf.heute() and t.art=p_art and t.wert is not null)
      select json_build_object('liste',coalesce(json_agg(json_build_object('platz',platz,'nick',nick,'wert',wert,'neben',neben,'gebiete',gebiete,'sterne',sterne,'ich',ich) order by platz),'[]'::json)) from r where platz<=100 or ich);
  end if;
  return (with r as (
    select id,nick,rekord,gebiete,sterne,row_number() over(order by rekord desc, rekord_am nulls last, gebiete desc, sterne desc, id) platz
      from kf.spieler where p_art is distinct from 'woche' and (rekord>0 or gebiete>0)
    union all
    select s.id,s.nick,w.rekord,s.gebiete,s.sterne,row_number() over(order by w.rekord desc, w.am, s.id)
      from kf.woche w join kf.spieler s on s.id=w.spieler where p_art='woche' and w.montag=kf.montag(now()))
  select json_build_object('liste',coalesce(json_agg(json_build_object('platz',platz,'nick',nick,'rekord',rekord,'gebiete',gebiete,'sterne',sterne,'ich',id is not distinct from i) order by platz),'[]'::json))
  from r where platz<=100 or id is not distinct from i);
end $$;

-- 1.16.1: Heldenerfahrung pruefen, Zugang fuer die zweite Datensicherung
alter table kf.spieler add column if not exists held_rahmen numeric;

create or replace function kf.helden_ok(s jsonb) returns boolean language sql immutable set search_path='' as $$
  select case when s->'hx' is null then true when jsonb_typeof(s->'hx')<>'array' or jsonb_array_length(s->'hx')>4 then false
    else not exists(select 1 from jsonb_array_elements_text(s->'hx') x where coalesce(x,'') !~ '^[0-9]{1,8}$') end $$;
create or replace function kf.erfahrung(s jsonb, i int) returns numeric language sql immutable set search_path='' as $$
  select case when coalesce(s->'hx'->>i,'') ~ '^[0-9]{1,8}$' then (s->'hx'->>i)::numeric else 0 end $$;
create or replace function kf.helden_plus(alt jsonb, neu jsonb) returns numeric language sql immutable set search_path='' as $$
  select sum(greatest(0, kf.erfahrung(neu,i)-kf.erfahrung(alt,i))) from generate_series(0,3) i $$;
create or replace function kf.helden_kuerzen(alt jsonb, neu jsonb, anteil numeric) returns jsonb language sql immutable set search_path='' as $$
  select jsonb_agg((case when kf.erfahrung(neu,i) > kf.erfahrung(alt,i) then kf.erfahrung(alt,i)+floor((kf.erfahrung(neu,i)-kf.erfahrung(alt,i))*anteil) else kf.erfahrung(neu,i) end)::bigint order by i) from generate_series(0,3) i $$;

create or replace function public.kf_speichern(p_token text, p_stand jsonb) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); l int; a kf.spieler; plus int; al int; tag date := (now() at time zone 'Europe/Vienna')::date; heute int; ueb boolean;
  mine int; n int := 0; lg int; rate numeric; ruhe numeric; sek numeric; rahmen numeric; mehr numeric; zuviel numeric := 0; s jsonb; gekuerzt boolean := false; roh jsonb := p_stand; xneu numeric; xrahmen numeric := 0; hneu jsonb;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_stand is null or jsonb_typeof(p_stand)<>'object' or length(p_stand::text) > 6000
     or coalesce(p_stand->>'L','') !~ '^[0-9]{1,4}$' or coalesce(p_stand->>'gold','0') !~ '^[0-9]{1,10}$'
     or jsonb_typeof(coalesce(p_stand->'b','{}'::jsonb))<>'object' then return json_build_object('fehler','stand'); end if;
  if exists(select 1 from jsonb_each_text(coalesce(p_stand->'b','{}'::jsonb)) x where coalesce(x.value,'') !~ '^[0-9]{1,3}$') then return json_build_object('fehler','stand'); end if;
  if not kf.helden_ok(p_stand) then return json_build_object('fehler','stand'); end if;
  delete from kf.versuch where zeit < now()-interval '1 hour';
  select * into a from kf.spieler where id=i for update;
  if a.stand is not null and (case when coalesce(p_stand->>'rn','') ~ '^[0-9]{1,4}$' then (p_stand->>'rn')::int else 0 end) <> coalesce((a.stand->>'rn')::int,0) then
    return json_build_object('fehler','gold','stand',a.stand,'nachricht',a.nachricht);
  end if;
  if a.stand is null then
    p_stand := kf.gast_pruefen(p_stand); gekuerzt := p_stand is distinct from roh;
    if gekuerzt then
      perform kf.markieren(i,'gast');
      perform kf.notieren(i, 'gast', kf.vermoegen(roh)-kf.vermoegen(p_stand), kf.gast_rahmen((p_stand->>'L')::int, kf.stufe(p_stand,'mine')), (roh->>'L')::int);
    end if;
  end if;
  s := p_stand;
  l := (p_stand->>'L')::int;
  heute := case when a.geb_tag = tag then a.geb_heute else 0 end;
  plus := greatest(0, least(l-1-a.gebiete, floor(extract(epoch from now()-a.geb_am)/50)::int, 5, 250-heute));
  if a.stand is not null then
    al := (a.stand->>'L')::int;
    if l < al or (l = al and kf.summe(p_stand) < kf.summe(a.stand)) then return json_build_object('fehler','veraltet'); end if;
    mine := least(kf.stufe(p_stand,'mine'), kf.stufe(a.stand,'mine')+3);
    lg := least(l, a.gebiete+plus+30);
    if plus > 0 then n := greatest(plus, least(l-al, floor(extract(epoch from now()-a.geb_am)/50)::int)); end if;
    rate := .4*kf.beute(lg,mine)/50;                 -- Wiederholungen, Belagerung, Aufgaben, je Sekunde
    ruhe := (mine + .3*lg)/60;                       -- Mine und Sterne, je Sekunde
    sek := greatest(0, extract(epoch from now()-coalesce(a.gold_am, now()-interval '5 minutes')));
    rahmen := least(900*rate + 28800*ruhe, coalesce(a.gold_rahmen,0) + sek*rate + least(sek,28800)*ruhe);
    rahmen := rahmen + n*kf.beute(lg,mine);
    mehr := kf.vermoegen(p_stand) - kf.vermoegen(a.stand);
  else
    mine := kf.stufe(p_stand,'mine'); rate := 0;
    rahmen := kf.gast_rahmen(l, mine);
    mehr := kf.vermoegen(p_stand);
  end if;
  -- Heldenerfahrung waechst hoechstens so schnell, wie das Spiel sie hergibt
  xneu := kf.helden_plus(case when a.stand is null then '{}'::jsonb else a.stand end, p_stand);
  if a.stand is null then xrahmen := 500 + 2*(12*least(l,101) + least(l,101)*(least(l,101)+1));
  else xrahmen := least(1800*(12+2*lg)/30.0, coalesce(a.held_rahmen, 600*(12+2*lg)/30.0) + sek*(12+2*lg)/30.0) + n*(12+2*lg); end if;
  if xneu > xrahmen + 20 then
    perform kf.notieren(i, 'helden', xneu-xrahmen, xrahmen, l);
    if xneu > 2*xrahmen + 2000 then perform kf.markieren(i,'helden'); end if;
    hneu := kf.helden_kuerzen(case when a.stand is null then '{}'::jsonb else a.stand end, p_stand, xrahmen/xneu);
    p_stand := jsonb_set(p_stand,'{hx}',hneu); s := p_stand; xneu := xrahmen;
  end if;
  xrahmen := greatest(0, xrahmen - xneu);
  if mehr > rahmen + 500 then
    zuviel := ceil(mehr - rahmen);
    perform kf.notieren(i, case when zuviel > coalesce((p_stand->>'gold')::numeric,0) and a.stand is not null then 'abgelehnt' else 'gestrichen' end, zuviel, rahmen, l);
    if zuviel > 900*rate + 5000 then perform kf.markieren(i,'gold'); end if;
    if zuviel > coalesce((p_stand->>'gold')::numeric,0) then
      if a.stand is not null then return json_build_object('fehler','gold','stand',a.stand,'nachricht',a.nachricht); end if;
      zuviel := coalesce((p_stand->>'gold')::numeric,0);
    end if;
    s := jsonb_set(p_stand, '{gold}', to_jsonb(coalesce((p_stand->>'gold')::bigint,0) - zuviel::bigint));
    mehr := rahmen;
  end if;
  rahmen := greatest(0, rahmen - greatest(0, mehr));
  ueb := a.uebernommen or (a.stand is null and (l > 1 or kf.summe(p_stand) > 6));
  update kf.spieler set stand=s, held_rahmen=xrahmen, gold_rahmen=rahmen, gold_am=now(), zuletzt=now(), gebiete=gebiete+plus, sterne=kf.sterne(p_stand, a.gebiete+plus), uebernommen=ueb, geb_tag=tag, geb_heute=heute+plus,
    geb_am=case when plus>0 then now() else geb_am end where id=i;
  if heute+plus > 150 then perform kf.markieren(i,'vielegebiete'); end if;
  if l-1-a.gebiete-plus > 15 and not ueb then perform kf.markieren(i,'gebiete'); end if;
  if gekuerzt then return json_build_object('fehler','gold','stand',s); end if;
  if zuviel > 0 or hneu is not null then return json_strip_nulls(json_build_object('ok',true,'zuviel',nullif(zuviel::bigint,0),'hx',hneu)); end if;
  return json_build_object('ok',true);
end $$;

-- Nur der Fingerabdruck (SHA-256) des Zugangs liegt hier, der Zugang selbst entsteht aus dem Passwort des Betreibers
create table if not exists kf.zugang(id int primary key default 1 check(id=1), abdruck text not null check(abdruck ~ '^[0-9a-f]{64}$'), zuletzt timestamptz);
alter table kf.zugang enable row level security;
revoke all on kf.zugang from public, anon, authenticated;

create or replace function public.kf_sicherung(p_zugang text) returns json
language plpgsql security definer set search_path='' as $$
declare r kf.sicherung;
begin
  if p_zugang is null or length(p_zugang)<>64 then return json_build_object('fehler','zugang'); end if;
  update kf.zugang set zuletzt=now() where abdruck=encode(extensions.digest(p_zugang,'sha256'),'hex');
  if not found then return json_build_object('fehler','zugang'); end if;
  select * into r from kf.sicherung order by tag desc limit 1;
  if r.tag is null then return json_build_object('fehler','leer'); end if;
  return json_build_object('tag',r.tag,'am',r.am,'spieler',r.spieler,'daten',r.daten);
end $$;
revoke execute on function public.kf_sicherung(text) from public;
grant execute on function public.kf_sicherung(text) to anon;
revoke all on function kf.helden_ok(jsonb), kf.erfahrung(jsonb,int), kf.helden_plus(jsonb,jsonb), kf.helden_kuerzen(jsonb,jsonb,numeric) from public, anon, authenticated;

-- 1.16.2: Schlachten bestaetigen, Verwaltung
alter table kf.spieler add column if not exists klein_tag date;
alter table kf.spieler add column if not exists tuerme_heute int default 0;
create table if not exists kf.schalter(name text primary key, ab timestamptz not null);
alter table kf.schalter enable row level security;
create table if not exists kf.angriff(spieler bigint primary key references kf.spieler on delete cascade, id uuid not null default gen_random_uuid(), gebiet int not null, start timestamptz not null default now());
alter table kf.angriff enable row level security;
create table if not exists kf.nachtrag(spieler bigint references kf.spieler on delete cascade, tag date, anzahl int not null default 0, primary key(spieler,tag));
alter table kf.nachtrag enable row level security;
revoke all on kf.schalter, kf.angriff, kf.nachtrag from public, anon, authenticated;

create or replace function kf.streng() returns boolean language sql stable set search_path='' as $$
  select coalesce((select ab <= now() from kf.schalter where name='schlachten'), false) $$;
create or replace function kf.ganz(s jsonb, k text) returns int language sql immutable set search_path='' as $$
  select case when coalesce(s->>k,'') ~ '^[0-9]{1,6}$' then (s->>k)::int else 0 end $$;

-- Gutschrift fuer eine beendete Schlacht. Gebiet 0 ist die Belagerung
create or replace function kf.gutschrift(p bigint, p_gebiet int, p_sieg boolean, p_sek int) returns void language plpgsql set search_path='' as $$
declare a kf.spieler; l int; m int; g numeric; x numeric; neu boolean; t numeric := greatest(0, least(p_sek, 600));
begin
  select * into a from kf.spieler where id=p for update;
  l := coalesce((a.stand->>'L')::int,1); m := kf.stufe(coalesce(a.stand,'{}'::jsonb),'mine');
  if p_gebiet = 0 then
    g := (500 + 6*t)*(1+.1*(m-1)); x := t/8 + 3;
  else
    neu := p_gebiet >= l; l := least(p_gebiet, l+20);
    if p_sieg then g := 1.1*case when neu then 1 else .5 end*kf.beute(l,m) + 3*(20+5*l); x := (12+2*l)*case when neu then 1 else .5 end + 1;
    else g := .6*kf.beute(l,m)*least(1.4, .1+t/50)*case when neu then 1 else .5 end; x := (4+l)*case when neu then 1 else .5 end + 1; end if;
  end if;
  update kf.spieler set gold_rahmen=coalesce(gold_rahmen,0)+g, held_rahmen=coalesce(held_rahmen,0)+x where id=p;
end $$;

create or replace function public.kf_angriff(p_token text, p_gebiet int) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); n uuid := gen_random_uuid();
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_gebiet is null or p_gebiet < 0 or p_gebiet > 9999 then return json_build_object('fehler','gebiet'); end if;
  insert into kf.angriff(spieler,id,gebiet,start) values(i,n,p_gebiet,now()) on conflict(spieler) do update set id=n, gebiet=p_gebiet, start=now();
  return json_build_object('id',n);
end $$;

create or replace function public.kf_angriffende(p_token text, p_id text, p_sieg boolean, p_sek int) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); a kf.angriff; d numeric;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  delete from kf.angriff where spieler=i and id::text=p_id returning * into a;
  if a.id is null then return json_build_object('fehler','unbekannt'); end if;
  d := extract(epoch from now()-a.start);
  if p_sek is null or p_sek < 0 or p_sek > d+3 then return json_build_object('fehler','zeit'); end if;
  if a.gebiet > 0 and p_sieg and (p_sek < 55 or d < 54) then return json_build_object('fehler','zeit'); end if;
  perform kf.gutschrift(i, a.gebiet, coalesce(p_sieg,false) and a.gebiet>0, p_sek);
  return json_build_object('ok',true);
end $$;

-- Ohne Verbindung gespielte Schlachten, hoechstens 25 am Tag
create or replace function public.kf_nachreichen(p_token text, p_gebiet int, p_sieg boolean, p_sek int) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); n int;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_gebiet is null or p_gebiet < 0 or p_gebiet > 9999 or p_sek is null or p_sek < 0 or (p_gebiet > 0 and p_sieg and p_sek < 55) then return json_build_object('fehler','zeit'); end if;
  insert into kf.nachtrag(spieler,tag,anzahl) values(i,kf.heute(),1) on conflict(spieler,tag) do update set anzahl=kf.nachtrag.anzahl+1 returning anzahl into n;
  if n > 25 then return json_build_object('fehler','zuviele'); end if;
  perform kf.gutschrift(i, p_gebiet, coalesce(p_sieg,false) and p_gebiet>0, p_sek);
  return json_build_object('ok',true);
end $$;
revoke execute on function public.kf_angriff(text,int), public.kf_angriffende(text,text,boolean,int), public.kf_nachreichen(text,int,boolean,int) from public;
grant execute on function public.kf_angriff(text,int), public.kf_angriffende(text,text,boolean,int), public.kf_nachreichen(text,int,boolean,int) to anon, authenticated;

create or replace function public.kf_speichern(p_token text, p_stand jsonb) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); l int; a kf.spieler; plus int; al int; tag date := (now() at time zone 'Europe/Vienna')::date; heute int; ueb boolean;
  mine int; n int := 0; lg int; rate numeric; ruhe numeric; sek numeric; rahmen numeric; mehr numeric; zuviel numeric := 0; s jsonb; gekuerzt boolean := false; roh jsonb := p_stand; xneu numeric; xrahmen numeric := 0; hneu jsonb; streng boolean := kf.streng(); tuerme int := 0; klein boolean := false;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_stand is null or jsonb_typeof(p_stand)<>'object' or length(p_stand::text) > 6000
     or coalesce(p_stand->>'L','') !~ '^[0-9]{1,4}$' or coalesce(p_stand->>'gold','0') !~ '^[0-9]{1,10}$'
     or jsonb_typeof(coalesce(p_stand->'b','{}'::jsonb))<>'object' then return json_build_object('fehler','stand'); end if;
  if exists(select 1 from jsonb_each_text(coalesce(p_stand->'b','{}'::jsonb)) x where coalesce(x.value,'') !~ '^[0-9]{1,3}$') then return json_build_object('fehler','stand'); end if;
  if not kf.helden_ok(p_stand) then return json_build_object('fehler','stand'); end if;
  delete from kf.versuch where zeit < now()-interval '1 hour';
  select * into a from kf.spieler where id=i for update;
  if a.stand is not null and (case when coalesce(p_stand->>'rn','') ~ '^[0-9]{1,4}$' then (p_stand->>'rn')::int else 0 end) <> coalesce((a.stand->>'rn')::int,0) then
    return json_build_object('fehler','gold','stand',a.stand,'nachricht',a.nachricht);
  end if;
  if a.stand is null then
    p_stand := kf.gast_pruefen(p_stand); gekuerzt := p_stand is distinct from roh;
    if gekuerzt then
      perform kf.markieren(i,'gast');
      perform kf.notieren(i, 'gast', kf.vermoegen(roh)-kf.vermoegen(p_stand), kf.gast_rahmen((p_stand->>'L')::int, kf.stufe(p_stand,'mine')), (roh->>'L')::int);
    end if;
  end if;
  s := p_stand;
  l := (p_stand->>'L')::int;
  heute := case when a.geb_tag = tag then a.geb_heute else 0 end;
  plus := greatest(0, least(l-1-a.gebiete, floor(extract(epoch from now()-a.geb_am)/50)::int, 5, 250-heute));
  if a.stand is not null then
    al := (a.stand->>'L')::int;
    if l < al or (l = al and kf.summe(p_stand) < kf.summe(a.stand)) then return json_build_object('fehler','veraltet'); end if;
    mine := least(kf.stufe(p_stand,'mine'), kf.stufe(a.stand,'mine')+3);
    lg := least(l, a.gebiete+plus+30);
    if plus > 0 then n := greatest(plus, least(l-al, floor(extract(epoch from now()-a.geb_am)/50)::int)); end if;
    rate := .4*kf.beute(lg,mine)/50;                 -- Wiederholungen, Belagerung, Aufgaben, je Sekunde
    ruhe := (mine + .3*lg)/60;                       -- Mine und Sterne, je Sekunde
    sek := greatest(0, extract(epoch from now()-coalesce(a.gold_am, now()-interval '5 minutes')));
    rahmen := least(900*rate + 28800*ruhe, coalesce(a.gold_rahmen,0) + sek*rate + least(sek,28800)*ruhe);
    rahmen := rahmen + n*kf.beute(lg,mine);
    if streng then
      -- Gold gibt es nur fuer bestaetigte Schlachten, dazu Mine, Heldentuerme und einmal am Tag die Aufgaben
      tuerme := greatest(0, least(greatest(ceil((kf.ganz(p_stand,'tz')-kf.ganz(a.stand,'tz'))/3.0)::int, kf.ganz(p_stand,'tu')-kf.ganz(a.stand,'tu')),
        floor(sek/8)::int+2, 100-case when a.klein_tag=tag then a.tuerme_heute else 0 end));
      klein := a.klein_tag is distinct from tag;
      rahmen := least(60*kf.beute(lg,mine)+28800*ruhe, coalesce(a.gold_rahmen, 5*kf.beute(lg,mine)) + least(sek,28800)*ruhe)
        + tuerme*1.75*(50+14*lg) + case when klein then 1.5*(3*(50+12*lg)+100+20*lg) else 0 end;
    end if;
    mehr := kf.vermoegen(p_stand) - kf.vermoegen(a.stand);
  else
    mine := kf.stufe(p_stand,'mine'); rate := 0;
    rahmen := kf.gast_rahmen(l, mine);
    mehr := kf.vermoegen(p_stand);
  end if;
  -- Heldenerfahrung waechst hoechstens so schnell, wie das Spiel sie hergibt
  xneu := kf.helden_plus(case when a.stand is null then '{}'::jsonb else a.stand end, p_stand);
  if a.stand is null then xrahmen := 500 + 2*(12*least(l,101) + least(l,101)*(least(l,101)+1));
  elsif streng then xrahmen := least(60*(12+2*lg), coalesce(a.held_rahmen, 10*(12+2*lg))) + tuerme*(6+lg/2.0) + case when klein then 12+lg else 0 end;
  else xrahmen := least(1800*(12+2*lg)/30.0, coalesce(a.held_rahmen, 600*(12+2*lg)/30.0) + sek*(12+2*lg)/30.0) + n*(12+2*lg); end if;
  if xneu > xrahmen + 20 then
    perform kf.notieren(i, 'helden', xneu-xrahmen, xrahmen, l);
    if xneu > 2*xrahmen + 2000 then perform kf.markieren(i,'helden'); end if;
    hneu := kf.helden_kuerzen(case when a.stand is null then '{}'::jsonb else a.stand end, p_stand, xrahmen/xneu);
    p_stand := jsonb_set(p_stand,'{hx}',hneu); s := p_stand; xneu := xrahmen;
  end if;
  xrahmen := greatest(0, xrahmen - xneu);
  if mehr > rahmen + 500 then
    zuviel := ceil(mehr - rahmen);
    perform kf.notieren(i, case when zuviel > coalesce((p_stand->>'gold')::numeric,0) and a.stand is not null then 'abgelehnt' else 'gestrichen' end, zuviel, rahmen, l);
    if zuviel > 900*rate + 5000 then perform kf.markieren(i,'gold'); end if;
    if zuviel > coalesce((p_stand->>'gold')::numeric,0) then
      if a.stand is not null then return json_build_object('fehler','gold','stand',a.stand,'nachricht',a.nachricht); end if;
      zuviel := coalesce((p_stand->>'gold')::numeric,0);
    end if;
    s := jsonb_set(p_stand, '{gold}', to_jsonb(coalesce((p_stand->>'gold')::bigint,0) - zuviel::bigint));
    mehr := rahmen;
  end if;
  rahmen := greatest(0, rahmen - greatest(0, mehr));
  ueb := a.uebernommen or (a.stand is null and (l > 1 or kf.summe(p_stand) > 6));
  update kf.spieler set stand=s, held_rahmen=xrahmen, gold_rahmen=rahmen, gold_am=now(), zuletzt=now(), gebiete=gebiete+plus, sterne=kf.sterne(p_stand, a.gebiete+plus), uebernommen=ueb, geb_tag=tag, geb_heute=heute+plus,
    klein_tag=case when streng then tag else klein_tag end, tuerme_heute=case when streng then tuerme+case when a.klein_tag=tag then a.tuerme_heute else 0 end else tuerme_heute end,
    geb_am=case when plus>0 then now() else geb_am end where id=i;
  if heute+plus > 150 then perform kf.markieren(i,'vielegebiete'); end if;
  if l-1-a.gebiete-plus > 15 and not ueb then perform kf.markieren(i,'gebiete'); end if;
  if gekuerzt then return json_build_object('fehler','gold','stand',s); end if;
  if zuviel > 0 or hneu is not null then return json_strip_nulls(json_build_object('ok',true,'zuviel',nullif(zuviel::bigint,0),'hx',hneu)); end if;
  return json_build_object('ok',true);
end $$;



-- Verwaltung: eigenes Konto plus zusaetzliches Passwort, Sitzung 30 Minuten
create table if not exists kf.verwalter(spieler bigint primary key references kf.spieler on delete cascade, pw text, fehlversuche int not null default 0, gesperrt_bis timestamptz);
create table if not exists kf.vw_sitzung(hash bytea primary key, spieler bigint not null references kf.verwalter on delete cascade, bis timestamptz not null);
create table if not exists kf.vw_protokoll(id bigint generated always as identity primary key, am timestamptz not null default now(), wer text not null, aktion text not null, betrifft text not null default '', einzelheit text not null default '');
alter table kf.verwalter enable row level security;
alter table kf.vw_sitzung enable row level security;
alter table kf.vw_protokoll enable row level security;
revoke all on kf.verwalter, kf.vw_sitzung, kf.vw_protokoll from public, anon, authenticated;

create or replace function kf.aufraeumen() returns void language sql set search_path='' as $$
  delete from kf.versuch where zeit < now()-interval '1 hour';
  delete from kf.sitzung where bis < now();
  delete from kf.vw_sitzung where bis < now();
  delete from kf.nachtrag where tag < kf.heute()-7;
  delete from kf.meldung where am < now()-interval '6 months';
  delete from kf.protokoll where zuletzt < now()-interval '30 days';
  delete from kf.vw_protokoll where am < now()-interval '12 months';
  delete from kf.geloescht where am < now()-interval '30 days';
  insert into kf.geloescht(id) select id from kf.spieler where zuletzt < now()-interval '24 months' on conflict do nothing;
  delete from kf.spieler where zuletzt < now()-interval '24 months' $$;

create or replace function public.kf_verwaltung(p_token text, p_pw text, p_neu boolean default false) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); v kf.verwalter; t text;
begin
  if i is null then return json_build_object('fehler','anmelden'); end if;
  select * into v from kf.verwalter where spieler=i for update;
  if v.spieler is null then return json_build_object('fehler','verboten'); end if;
  if v.gesperrt_bis > now() then return json_build_object('fehler','gesperrt'); end if;
  if v.pw is null then
    if not coalesce(p_neu,false) then return json_build_object('fehler','einrichten'); end if;
    if p_pw is null or length(p_pw) < 12 or octet_length(p_pw) > 72 or (select pw from kf.spieler where id=i) = extensions.crypt(p_pw,(select pw from kf.spieler where id=i)) then return json_build_object('fehler','schwach'); end if;
    update kf.verwalter set pw=extensions.crypt(p_pw, extensions.gen_salt('bf',11)) where spieler=i;
  elsif p_pw is null or octet_length(p_pw) > 72 or v.pw <> extensions.crypt(p_pw, v.pw) then
    update kf.verwalter set fehlversuche=case when v.fehlversuche>=4 then 0 else v.fehlversuche+1 end, gesperrt_bis=case when v.fehlversuche>=4 then now()+interval '15 minutes' end where spieler=i;
    return json_build_object('fehler','falsch');
  end if;
  update kf.verwalter set fehlversuche=0, gesperrt_bis=null where spieler=i;
  t := encode(extensions.gen_random_bytes(32),'hex');
  delete from kf.vw_sitzung where spieler=i;
  insert into kf.vw_sitzung values(extensions.digest(t,'sha256'), i, now()+interval '30 minutes');
  insert into kf.vw_protokoll(wer,aktion) select nick,'Anmeldung' from kf.spieler where id=i;
  return json_build_object('vw',t);
end $$;

-- Gueltig nur zusammen mit der normalen Anmeldung desselben Kontos
create or replace function kf.verwalter_wer(p_token text, p_vw text) returns bigint language plpgsql set search_path='' as $$
declare i bigint;
begin
  update kf.vw_sitzung set bis=now()+interval '30 minutes' where hash=extensions.digest(coalesce(p_vw,''),'sha256') and bis > now() and spieler=kf.wer(p_token) returning spieler into i;
  return i;
end $$;

create or replace function public.kf_vwdaten(p_token text, p_vw text) returns json
language plpgsql security definer set search_path='' as $$
begin
  if kf.verwalter_wer(p_token,p_vw) is null then return json_build_object('fehler','abgelaufen'); end if;
  return json_build_object('jetzt',now(),
    'spieler',(select coalesce(json_agg(json_build_object('id',id,'nick',nick,'gebiete',gebiete,'sterne',sterne,'rekord',rekord,'rekord_am',rekord_am,'gold',case when stand->>'gold' ~ '^[0-9]{1,10}$' then (stand->>'gold')::bigint else 0 end,
      'burg',case when stand is null then null else (select json_object_agg(k,kf.stufe(stand,k)) from unnest(array['burg','kas','schm','sch','mine','held']) k) end,
      'markiert',auffaellig,'nachricht',nachricht,'heute',case when geb_tag=kf.heute() then geb_heute else 0 end,'erstellt',erstellt,'zuletzt',zuletzt) order by zuletzt desc),'[]'::json) from (select * from kf.spieler order by zuletzt desc limit 500) s),
    'anzahl',(select count(*) from kf.spieler),
    'protokoll',(select coalesce(json_agg(json_build_object('nick',s.nick,'am',p.am,'art',p.art,'anzahl',p.anzahl,'betrag',p.betrag,'moeglich',p.moeglich,'gebiet',p.gebiet) order by p.am desc),'[]'::json) from (select * from kf.protokoll order by am desc limit 100) p join kf.spieler s on s.id=p.spieler),
    'meldungen',(select coalesce(json_agg(json_build_object('id',m.id,'am',m.am,'nick',s.nick,'text',m.text,'info',m.info,'erledigt',m.erledigt) order by m.erledigt, m.am desc),'[]'::json) from (select * from kf.meldung order by erledigt, am desc limit 100) m left join kf.spieler s on s.id=m.spieler),
    'sicherungen',(select coalesce(json_agg(json_build_object('art',art,'am',am,'spieler',spieler) order by am desc),'[]'::json) from (select 'stunde' art, am, spieler from kf.stundensicherung union all select 'nacht', am, spieler from kf.sicherung) x),
    'aussen',(select zuletzt from kf.zugang), 'streng',(select ab from kf.schalter where name='schlachten'),
    'groesse',pg_database_size(current_database()),
    'verlauf',(select coalesce(json_agg(json_build_object('am',am,'wer',wer,'aktion',aktion,'betrifft',betrifft,'einzelheit',einzelheit) order by id desc),'[]'::json) from (select * from kf.vw_protokoll order by id desc limit 50) v));
end $$;

create or replace function public.kf_vwtun(p_token text, p_vw text, p_aktion text, p_ziel bigint, p_text text default null) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.verwalter_wer(p_token,p_vw); n text; d jsonb; e text := ''; t timestamptz;
begin
  if i is null then return json_build_object('fehler','abgelaufen'); end if;
  if p_aktion = 'meldung' then
    update kf.meldung set erledigt = not erledigt where id=p_ziel returning case when erledigt then 'erledigt' else 'wieder offen' end into e;
    if not found then return json_build_object('fehler','unbekannt'); end if; n := 'Meldung '||p_ziel;
  else
    select nick into n from kf.spieler where id=p_ziel for update;
    if n is null then return json_build_object('fehler','unbekannt'); end if;
    if p_aktion = 'nachricht' then
      e := left(trim(coalesce(p_text,'')),400); update kf.spieler set nachricht=nullif(e,'') where id=p_ziel;
    elsif p_aktion = 'zurueck' then
      begin t := p_text::timestamptz; exception when others then return json_build_object('fehler','zeit'); end;
      select daten into d from (select am,daten from kf.stundensicherung union all select am,daten from kf.sicherung) x where abs(extract(epoch from x.am-t)) < 1 limit 1;
      if d is null then return json_build_object('fehler','zeit'); end if;
      if not exists(select 1 from jsonb_array_elements(d->'spieler') x where (x->>'id')::bigint=p_ziel and jsonb_typeof(x->'stand')='object') then return json_build_object('fehler','fehlt'); end if;
      perform kf.sichern_stunde(); perform kf.einspielen(d,n); e := to_char(t at time zone 'Europe/Vienna','DD.MM.YYYY HH24:MI');
    elsif p_aktion = 'rekord' then
      select rekord||' s' into e from kf.spieler where id=p_ziel;
      delete from kf.woche where spieler=p_ziel; update kf.spieler set rekord=0, rekord_am=null, stand=case when stand is null then null else jsonb_set(stand,'{best}','0') end where id=p_ziel;
    elsif p_aktion = 'markierung' then
      select auffaellig into e from kf.spieler where id=p_ziel; update kf.spieler set auffaellig='' where id=p_ziel;
    else return json_build_object('fehler','aktion'); end if;
  end if;
  insert into kf.vw_protokoll(wer,aktion,betrifft,einzelheit) select nick,p_aktion,n,coalesce(e,'') from kf.spieler where id=i;
  return json_build_object('ok',true);
end $$;
create or replace function public.kf_vwstand(p_token text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); v kf.verwalter;
begin
  if i is null then return json_build_object('fehler','anmelden'); end if;
  select * into v from kf.verwalter where spieler=i;
  if v.spieler is null then return json_build_object('fehler','verboten'); end if;
  return json_build_object('neu',v.pw is null);
end $$;
create or replace function public.kf_vwraus(p_token text, p_vw text) returns json
language plpgsql security definer set search_path='' as $$
begin
  delete from kf.vw_sitzung where hash=extensions.digest(coalesce(p_vw,''),'sha256') and spieler=kf.wer(p_token);
  return json_build_object('ok',true);
end $$;
revoke execute on function public.kf_vwstand(text), public.kf_vwraus(text,text) from public;
grant execute on function public.kf_vwstand(text), public.kf_vwraus(text,text) to anon, authenticated;
revoke execute on function public.kf_verwaltung(text,text,boolean), public.kf_vwdaten(text,text), public.kf_vwtun(text,text,text,bigint,text) from public;
grant execute on function public.kf_verwaltung(text,text,boolean), public.kf_vwdaten(text,text), public.kf_vwtun(text,text,text,bigint,text) to anon, authenticated;
revoke all on function kf.streng(), kf.ganz(jsonb,text), kf.gutschrift(bigint,int,boolean,int), kf.verwalter_wer(text,text), kf.aufraeumen() from public, anon, authenticated;

-- 1.17.0: Wochenpruefung. Gleiche Burg fuer alle, jede Woche eine andere Regel, der beste Lauf zaehlt
create table if not exists kf.wochenpruefung(
  spieler bigint not null references kf.spieler on delete cascade, montag date not null,
  wert int, neben int not null default 0, am timestamptz not null default now(), versuche int not null default 0, primary key(spieler,montag));
create index if not exists wochenpruefung_woche on kf.wochenpruefung(montag, wert desc);
alter table kf.wochenpruefung enable row level security;
revoke all on kf.wochenpruefung from public, anon, authenticated;
alter table kf.lauf add column if not exists woche date;

create or replace function kf.wochenregel(p_montag date) returns json language sql immutable set search_path='' as $$
  select json_build_object('montag',p_montag,'ks',string_to_array((array['eil','nebel','zwil','wind','eil+zwil','nebel+wind','zwil+wind','eil+nebel','nebel+zwil','wind+eil'])[1+n%10],'+'),'held',(n*3+1)%4,'th',(n*3+2)%8)
  from (select greatest(0,(p_montag-date '2026-12-28')/7) n) q $$;
create or replace function kf.wochensieger(p_montag date) returns bigint language sql stable set search_path='' as $$
  select spieler from kf.wochenpruefung where montag=p_montag and wert is not null order by wert desc, neben desc, am, spieler limit 1 $$;
create or replace function kf.pruefungsplatz(i bigint, p_montag date) returns int language sql stable set search_path='' as $$
  select platz::int from (select spieler, row_number() over(order by wert desc, neben desc, am, spieler) platz from kf.wochenpruefung where montag=p_montag and wert is not null) q where spieler=i $$;

create or replace function public.kf_pruefung(p_token text default null) returns json
language plpgsql stable security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); mo date := kf.montag(now());
begin
  return json_build_object('regel',kf.wochenregel(mo),'dabei',(select count(*) from kf.wochenpruefung where montag=mo and wert is not null),
    'meine',(select json_build_object('wert',wert,'neben',neben,'versuche',versuche,'platz',kf.pruefungsplatz(i,mo)) from kf.wochenpruefung where spieler=i and montag=mo),
    'sieger',(select s.nick from kf.spieler s where s.id=kf.wochensieger(mo-7)));
end $$;
revoke execute on function public.kf_pruefung(text) from public;
grant execute on function public.kf_pruefung(text) to anon, authenticated;

create or replace function public.kf_start(p_token text, p_art text default null) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); u uuid := gen_random_uuid(); d date := case when p_art='tag' then kf.heute() end; n int; w date := case when p_art='pruefung' then kf.montag(now()) end;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if d is not null then
    insert into kf.tageswertung as w(spieler,tag,art,versuche) values(i,d,'schlacht',1)
      on conflict(spieler,tag,art) do update set versuche=w.versuche+1 where w.versuche < 3 returning versuche into n;
    if n is null then return json_build_object('fehler','versuche'); end if;
  end if;
  if w is not null then
    insert into kf.wochenpruefung as x(spieler,montag,versuche) values(i,w,1) on conflict(spieler,montag) do update set versuche=x.versuche+1 returning versuche into n;
  end if;
  insert into kf.lauf(id,spieler,tag,woche) values(u,i,d,w) on conflict(spieler) do update
    set id=u, start=now(), letzter=now(), pulse=0, sek=0, kills=0, ungueltig=false, tag=d, woche=w;
  return json_build_object('lauf',u,'versuch',n);
end $$;

create or replace function public.kf_ende(p_token text, p_lauf uuid, p_sek int, p_kills int) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); r kf.lauf; a kf.spieler; neu boolean; platz int; wplatz int; k numeric; soll int; mo date := kf.montag(now());
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  delete from kf.lauf where id=p_lauf and spieler=i returning * into r;
  if r.id is null or p_sek is null or p_kills is null or p_sek < 1 then return json_build_object('fehler','lauf'); end if;
  select * into a from kf.spieler where id=i for update;
  k := (kf.stufe(a.stand,'kas')+kf.stufe(a.stand,'schm')+kf.stufe(a.stand,'sch')+kf.stufe(a.stand,'held'))/4.0;
  if kf.baukosten(a.stand) > 3000 + (8+3*a.gebiete)*extract(epoch from now()-a.erstellt) then
    k := 1; if not a.uebernommen then perform kf.markieren(i,'burg'); end if; end if;
  if r.tag is not null or r.woche is not null then k := 10; end if;
  soll := floor((p_sek-1)/15);
  if r.ungueltig or p_sek < r.sek or p_kills < r.kills or p_kills-r.kills > 30*(p_sek-r.sek)+350
     or p_sek > extract(epoch from now()-r.start)+12 or p_sek > (case when r.tag is not null or r.woche is not null then 240 else least(300, 230+25*ln(k)) end) or (soll >= 2 and r.pulse < 0.4*soll) then
    perform kf.markieren(i,'rekord'); return json_build_object('fehler','lauf'); end if;
  if p_sek > (case when r.tag is not null or r.woche is not null then 205 else 190+22*ln(k) end) then perform kf.markieren(i,'hoch'); end if;
  if p_sek > extract(epoch from now()-r.start)+3 then perform kf.markieren(i,'vorlauf'); end if;
  if r.pulse < 0.7*soll then perform kf.markieren(i,'luecken'); end if;
  if p_sek > 60 and p_kills < 3*p_sek then perform kf.markieren(i,'wenigkills'); end if;
  if p_sek > 60 and extract(epoch from now()-r.start) > 4*p_sek+300 then perform kf.markieren(i,'langsam'); end if;
  if r.tag is not null then
    if r.tag <> kf.heute() then return json_build_object('fehler','vorbei'); end if;
    update kf.tageswertung set wert=p_sek, neben=p_kills, am=now() where spieler=i and tag=r.tag and art='schlacht'
      and (wert is null or p_sek > wert or (p_sek = wert and p_kills > neben)); neu := found;
    return json_build_object('neu',neu,'platz',kf.tagesplatz(i,'schlacht'));
  end if;
  if r.woche is not null then
    if r.woche <> mo then return json_build_object('fehler','vorbei'); end if;
    update kf.wochenpruefung set wert=p_sek, neben=p_kills, am=now() where spieler=i and montag=mo
      and (wert is null or p_sek > wert or (p_sek = wert and p_kills > neben)); neu := found;
    return json_build_object('neu',neu,'platz',kf.pruefungsplatz(i,mo));
  end if;
  update kf.spieler set rekord=p_sek, rekord_am=now() where id=i and rekord < p_sek; neu := found;
  delete from kf.woche where montag < mo-56;
  insert into kf.woche as w(spieler,montag,rekord) values(i,mo,p_sek)
    on conflict(spieler,montag) do update set rekord=excluded.rekord, am=now() where w.rekord < excluded.rekord;
  select 1+count(*) into platz from kf.spieler x, kf.spieler m where m.id=i and x.id<>i
    and (x.rekord>m.rekord or (x.rekord=m.rekord and x.rekord_am<m.rekord_am));
  select 1+count(*) into wplatz from kf.woche x, kf.woche m where m.spieler=i and m.montag=mo and x.montag=mo and x.spieler<>i
    and (x.rekord>m.rekord or (x.rekord=m.rekord and x.am<m.am));
  return json_build_object('neu',neu,'platz',platz,'woche',wplatz);
end $$;

create or replace function kf.sichern() returns text language plpgsql set search_path='' as $$
declare n int; t date := (now() at time zone 'Europe/Vienna')::date; gross boolean; alt date;
begin
  select count(*), coalesce(sum(length(stand::text)),0) > 60000000 into n, gross from kf.spieler;
  insert into kf.sicherung(tag,spieler,daten) values(t, n, jsonb_build_object(
      'spieler',(select coalesce(jsonb_agg(case when gross then to_jsonb(s)-'stand' else to_jsonb(s) end),'[]'::jsonb) from kf.spieler s),
      'woche',(select coalesce(jsonb_agg(to_jsonb(w)),'[]'::jsonb) from kf.woche w),
      'pruefung',(select coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb) from kf.wochenpruefung p)))
    on conflict(tag) do update set am=now(), spieler=excluded.spieler, daten=excluded.daten;
  delete from kf.sicherung where tag <= t-14;
  while (select count(*) > 2 and sum(pg_column_size(daten)) > 120000000 from kf.sicherung) loop
    select min(tag) into alt from kf.sicherung; delete from kf.sicherung where tag=alt;
  end loop;
  return n||' Spieler gesichert am '||t||case when gross then ' (ohne Spielstände)' else '' end;
end $$;

create or replace function kf.einspielen(d jsonb, p_nick text) returns int language plpgsql set search_path='' as $$
declare n int := 0; r kf.spieler; jetzt kf.spieler; neu jsonb;
begin
  for r in select x.* from jsonb_populate_recordset(null::kf.spieler, d->'spieler') x
    where (p_nick is null or lower(x.nick)=lower(p_nick)) and not exists(select 1 from kf.geloescht g where g.id=x.id) loop
    select * into jetzt from kf.spieler where id=r.id for update;
    if found and p_nick is null then continue; end if;
    -- hoehere rn: der wiederhergestellte Stand gewinnt gegen jede Kopie im Browser
    neu := coalesce(r.stand, jetzt.stand);
    neu := neu || jsonb_build_object('rn', least(9999, greatest(coalesce((r.stand->>'rn')::int,0), coalesce((jetzt.stand->>'rn')::int,0))+1), 'ts', floor(extract(epoch from now())*1000));
    if jetzt.id is not null then
      update kf.spieler set stand=neu, rekord=r.rekord, rekord_am=r.rekord_am, gebiete=r.gebiete, sterne=r.sterne, geb_am=now(), gold_am=now(), gold_rahmen=0 where id=r.id;
    else
      if r.pw is null then continue; end if;
      r.stand := neu; r.gold_am := now(); r.gold_rahmen := 0;
      insert into kf.spieler overriding system value select r.* on conflict do nothing;
      if not found then continue; end if;
    end if;
    n := n+1;
    insert into kf.woche select w.* from jsonb_populate_recordset(null::kf.woche, coalesce(d->'woche','[]'::jsonb)) w where w.spieler=r.id on conflict do nothing;
    insert into kf.wochenpruefung select w.* from jsonb_populate_recordset(null::kf.wochenpruefung, coalesce(d->'pruefung','[]'::jsonb)) w where w.spieler=r.id on conflict do nothing;
  end loop;
  return n;
end $$;

create or replace function public.kf_karte(p_nick text) returns json
language sql stable security definer set search_path='' as $$
  select coalesce((select json_build_object('nick',s.nick,'rekord',s.rekord,'gebiete',s.gebiete,'sterne',s.sterne,
      'b',(select json_object_agg(k, kf.stufe(s.stand,k)) from unnest(array['burg','kas','schm','sch','mine','held']) k),
      'siege',(select count(*) from kf.wochenpruefung w where w.spieler=s.id and w.montag<kf.montag(now()) and w.wert is not null and kf.wochensieger(w.montag)=s.id),
      'turm',case when coalesce(s.stand->>'tu','') ~ '^[0-9]{1,5}$' then greatest(0,(s.stand->>'tu')::int-1) else 0 end,
      'held',coalesce((select (h.nr-1)::int from jsonb_array_elements_text(case when jsonb_typeof(s.stand->'hx')='array' then s.stand->'hx' else '[]'::jsonb end) with ordinality h(x,nr)
        where h.x ~ '^[0-9]{1,8}$' and h.x::int > 0 and h.nr <= 4 order by h.x::int desc, h.nr limit 1),-1))
    from kf.spieler s where lower(s.nick)=lower(p_nick) and (s.rekord>0 or s.gebiete>0)), json_build_object('fehler','unbekannt')) $$;

create or replace function public.kf_rangliste(p_token text default null, p_art text default 'gesamt') returns json
language plpgsql stable security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); mo date := kf.montag(now()); kr bigint := kf.wochensieger(kf.montag(now())-7);
begin
  if p_art = 'pruefung' then
    return (with r as (select s.nick, s.gebiete, s.sterne, t.wert, t.neben, t.spieler=i is true ich, t.spieler=kr is true krone, row_number() over(order by t.wert desc, t.neben desc, t.am, t.spieler) platz
        from kf.wochenpruefung t join kf.spieler s on s.id=t.spieler where t.montag=mo and t.wert is not null)
      select json_build_object('regel',kf.wochenregel(mo),'liste',coalesce(json_agg(json_build_object('platz',platz,'nick',nick,'wert',wert,'neben',neben,'gebiete',gebiete,'sterne',sterne,'ich',ich,'krone',krone) order by platz),'[]'::json)) from r where platz<=100 or ich);
  end if;
  if p_art in ('turm','schlacht') then
    return (with r as (select s.nick, s.gebiete, s.sterne, t.wert, t.neben, t.spieler=i is true ich, t.spieler=kr is true krone, row_number() over(order by case when p_art='turm' then t.wert else -t.wert end, t.neben desc, t.am, t.spieler) platz
        from kf.tageswertung t join kf.spieler s on s.id=t.spieler where t.tag=kf.heute() and t.art=p_art and t.wert is not null)
      select json_build_object('liste',coalesce(json_agg(json_build_object('platz',platz,'nick',nick,'wert',wert,'neben',neben,'gebiete',gebiete,'sterne',sterne,'ich',ich,'krone',krone) order by platz),'[]'::json)) from r where platz<=100 or ich);
  end if;
  return (with r as (
    select id,nick,rekord,gebiete,sterne,row_number() over(order by rekord desc, rekord_am nulls last, gebiete desc, sterne desc, id) platz
      from kf.spieler where p_art is distinct from 'woche' and (rekord>0 or gebiete>0)
    union all
    select s.id,s.nick,w.rekord,s.gebiete,s.sterne,row_number() over(order by w.rekord desc, w.am, s.id)
      from kf.woche w join kf.spieler s on s.id=w.spieler where p_art='woche' and w.montag=kf.montag(now()))
  select json_build_object('liste',coalesce(json_agg(json_build_object('platz',platz,'nick',nick,'rekord',rekord,'gebiete',gebiete,'sterne',sterne,'ich',id is not distinct from i,'krone',(kr is not null and id=kr)) order by platz),'[]'::json))
  from r where platz<=100 or id is not distinct from i);
end $$;

create or replace function public.kf_vwtun(p_token text, p_vw text, p_aktion text, p_ziel bigint, p_text text default null) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.verwalter_wer(p_token,p_vw); n text; d jsonb; e text := ''; t timestamptz;
begin
  if i is null then return json_build_object('fehler','abgelaufen'); end if;
  if p_aktion = 'meldung' then
    update kf.meldung set erledigt = not erledigt where id=p_ziel returning case when erledigt then 'erledigt' else 'wieder offen' end into e;
    if not found then return json_build_object('fehler','unbekannt'); end if; n := 'Meldung '||p_ziel;
  else
    select nick into n from kf.spieler where id=p_ziel for update;
    if n is null then return json_build_object('fehler','unbekannt'); end if;
    if p_aktion = 'nachricht' then
      e := left(trim(coalesce(p_text,'')),400); update kf.spieler set nachricht=nullif(e,'') where id=p_ziel;
    elsif p_aktion = 'zurueck' then
      begin t := p_text::timestamptz; exception when others then return json_build_object('fehler','zeit'); end;
      select daten into d from (select am,daten from kf.stundensicherung union all select am,daten from kf.sicherung) x where abs(extract(epoch from x.am-t)) < 1 limit 1;
      if d is null then return json_build_object('fehler','zeit'); end if;
      if not exists(select 1 from jsonb_array_elements(d->'spieler') x where (x->>'id')::bigint=p_ziel and jsonb_typeof(x->'stand')='object') then return json_build_object('fehler','fehlt'); end if;
      perform kf.sichern_stunde(); perform kf.einspielen(d,n); e := to_char(t at time zone 'Europe/Vienna','DD.MM.YYYY HH24:MI');
    elsif p_aktion = 'rekord' then
      select rekord||' s' into e from kf.spieler where id=p_ziel;
      delete from kf.woche where spieler=p_ziel; delete from kf.wochenpruefung where spieler=p_ziel and montag >= kf.montag(now())-7; update kf.spieler set rekord=0, rekord_am=null, stand=case when stand is null then null else jsonb_set(stand,'{best}','0') end where id=p_ziel;
    elsif p_aktion = 'markierung' then
      select auffaellig into e from kf.spieler where id=p_ziel; update kf.spieler set auffaellig='' where id=p_ziel;
    else return json_build_object('fehler','aktion'); end if;
  end if;
  insert into kf.vw_protokoll(wer,aktion,betrifft,einzelheit) select nick,p_aktion,n,coalesce(e,'') from kf.spieler where id=i;
  return json_build_object('ok',true);
end $$;

create or replace function kf.aufraeumen() returns void language sql set search_path='' as $$
  delete from kf.versuch where zeit < now()-interval '1 hour';
  delete from kf.sitzung where bis < now();
  delete from kf.vw_sitzung where bis < now();
  delete from kf.nachtrag where tag < kf.heute()-7;
  delete from kf.meldung where am < now()-interval '6 months';
  delete from kf.protokoll where zuletzt < now()-interval '30 days';
  delete from kf.vw_protokoll where am < now()-interval '12 months';
  delete from kf.wochenpruefung w where montag < kf.montag(now())-56 and spieler is distinct from kf.wochensieger(w.montag);
  delete from kf.geloescht where am < now()-interval '30 days';
  insert into kf.geloescht(id) select id from kf.spieler where zuletzt < now()-interval '24 months' on conflict do nothing;
  delete from kf.spieler where zuletzt < now()-interval '24 months' $$;

revoke all on function kf.wochenregel(date), kf.wochensieger(date), kf.pruefungsplatz(bigint,date), kf.sichern(), kf.einspielen(jsonb,text), kf.aufraeumen() from public, anon, authenticated;

-- 1.18.0: Freunde herausfordern. Gleiche Burg, gleicher Held, gleiche Regel; der Link gilt sieben Tage
alter table kf.spieler add column if not exists duellsiege int default 0;
create table if not exists kf.duell(
  id bigint generated always as identity primary key, code text not null unique, spieler bigint not null references kf.spieler on delete cascade,
  ks text not null, held int not null, th int not null, erstellt timestamptz not null default now(), bis timestamptz not null default now()+interval '7 days', abgerechnet boolean not null default false);
create index if not exists duell_spieler on kf.duell(spieler, erstellt desc);
create index if not exists duell_bis on kf.duell(bis);
-- nr 0 ist der Herausforderer. Gaeste haben keinen Spieler, nur einen Fingerabdruck ihrer zufaelligen Kennung
create table if not exists kf.duellant(
  id bigint generated always as identity primary key, duell bigint not null references kf.duell on delete cascade, spieler bigint references kf.spieler on delete cascade,
  gast bytea, nr int not null, versuche int not null default 0, wert int, neben int not null default 0, am timestamptz not null default now(), gemeldet boolean not null default false,
  unique(duell,nr), unique(duell,spieler), unique(duell,gast), check((spieler is null) <> (gast is null)));
create index if not exists duellant_spieler on kf.duellant(spieler);
create table if not exists kf.duelllauf(
  id uuid primary key default gen_random_uuid(), duellant bigint not null unique references kf.duellant on delete cascade,
  start timestamptz not null default now(), letzter timestamptz not null default now(), pulse int not null default 0, sek int not null default 0, kills int not null default 0, ungueltig boolean not null default false);
alter table kf.duell enable row level security;
alter table kf.duellant enable row level security;
alter table kf.duelllauf enable row level security;
revoke all on kf.duell, kf.duellant, kf.duelllauf from public, anon, authenticated;

create or replace function kf.duellgast(p text) returns bytea language sql immutable set search_path='' as $$
  select case when p ~ '^[0-9a-f]{32}$' then extensions.digest('duell'||p,'sha256') end $$;

-- Neues Duell anlegen, braucht ein Konto
create or replace function public.kf_duell(p_token text, p_regel text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); c text; d bigint; b bytea; z text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; r text := p_regel;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  perform 1 from kf.spieler where id=i for update;
  if (select count(*) from kf.duell where spieler=i and erstellt > now()-interval '1 day') >= 10 then return json_build_object('fehler','zuviele'); end if;
  if r = 'zufall' then r := (array['eil+zwil','nebel+wind','zwil+wind','eil+nebel','nebel+zwil','wind+eil'])[1+floor(random()*6)::int]; end if;
  if r is null or r not in ('eil','nebel','zwil','wind','eil+zwil','nebel+wind','zwil+wind','eil+nebel','nebel+zwil','wind+eil') then return json_build_object('fehler','regel'); end if;
  loop
    b := extensions.gen_random_bytes(10); c := '';
    for k in 0..9 loop c := c||substr(z,1+(get_byte(b,k)%32),1); end loop;
    insert into kf.duell(code,spieler,ks,held,th) values(c,i,r,floor(random()*4)::int,floor(random()*8)::int) on conflict(code) do nothing returning id into d;
    exit when d is not null;
  end loop;
  insert into kf.duellant(duell,spieler,nr) values(d,i,0);
  return json_build_object('code',c);
end $$;

create or replace function public.kf_duellinfo(p_token text, p_gast text, p_code text) returns json
language plpgsql stable security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); g bytea := kf.duellgast(p_gast); d kf.duell; s kf.spieler; h kf.duellant; m kf.duellant;
begin
  select * into d from kf.duell where code=upper(left(coalesce(p_code,''),20));
  if d.id is null then return json_build_object('fehler','unbekannt'); end if;
  if d.bis < now() then return json_build_object('fehler','vorbei'); end if;
  select * into s from kf.spieler where id=d.spieler; select * into h from kf.duellant where duell=d.id and nr=0;
  if i is not null then select * into m from kf.duellant where duell=d.id and spieler=i; elsif g is not null then select * into m from kf.duellant where duell=d.id and gast=g; end if;
  return json_build_object('code',d.code,'nick',s.nick,'ks',string_to_array(d.ks,'+'),'held',d.held,'th',d.th,'wert',h.wert,'neben',h.neben,'bis',d.bis,'selbst',i is not null and i=d.spieler,
    'versuche',coalesce(m.versuche,0),'mein',m.wert,'freunde',(select count(*) from kf.duellant where duell=d.id and nr>0));
end $$;

create or replace function public.kf_duellstart(p_token text, p_gast text, p_code text) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); g bytea := case when kf.wer(p_token) is null then kf.duellgast(p_gast) end; d kf.duell; m kf.duellant; n int; u uuid := gen_random_uuid();
begin
  if p_token is not null and i is null then return json_build_object('fehler','sitzung'); end if;
  if i is null and g is null then return json_build_object('fehler','gast'); end if;
  select * into d from kf.duell where code=upper(left(coalesce(p_code,''),20)) for update;
  if d.id is null then return json_build_object('fehler','unbekannt'); end if;
  if d.bis < now() then return json_build_object('fehler','vorbei'); end if;
  select max(nr) into n from kf.duellant where duell=d.id;
  if i = d.spieler and n > 0 then return json_build_object('fehler','laeuft'); end if;
  if i is distinct from d.spieler and (select wert from kf.duellant where duell=d.id and nr=0) is null then return json_build_object('fehler','offen'); end if;
  if i is not null then select * into m from kf.duellant where duell=d.id and spieler=i; else select * into m from kf.duellant where duell=d.id and gast=g; end if;
  if m.id is null then
    if (select count(*) from kf.duellant where duell=d.id and nr>0) >= 20 then return json_build_object('fehler','voll'); end if;
    if i is null then if kf.zu_oft('duellgast',30) then return json_build_object('fehler','oft'); end if; perform kf.merken('duellgast'); end if;
    insert into kf.duellant(duell,spieler,gast,nr) values(d.id,i,g,n+1) returning * into m;
  end if;
  if m.versuche >= 3 then return json_build_object('fehler','versuche'); end if;
  update kf.duellant set versuche=versuche+1 where id=m.id;
  delete from kf.duelllauf where duellant=m.id; insert into kf.duelllauf(id,duellant) values(u,m.id);
  return json_build_object('lauf',u,'versuch',m.versuche+1);
end $$;

create or replace function public.kf_duellpuls(p_lauf uuid, p_sek int, p_kills int, p_n int) returns json
language plpgsql security definer set search_path='' as $$
declare r kf.duelllauf; echt boolean;
begin
  select * into r from kf.duelllauf where id=p_lauf for update;
  if r.id is null then return json_build_object('fehler','lauf'); end if;
  if p_sek is null or p_kills is null or p_n is null or p_n < 1 or p_sek <= r.sek or p_kills < r.kills
     or p_sek > extract(epoch from now()-r.start)+12 or p_kills-r.kills > 30*(p_sek-r.sek)+350 then
    update kf.duelllauf set ungueltig=true where id=r.id;
  else
    echt := now()-r.letzter >= interval '9 seconds';
    update kf.duelllauf set pulse=pulse+case when echt then 1 else 0 end, letzter=case when echt then now() else letzter end, sek=p_sek, kills=p_kills where id=r.id;
  end if;
  return json_build_object('ok',true);
end $$;

create or replace function public.kf_duellende(p_lauf uuid, p_sek int, p_kills int) returns json
language plpgsql security definer set search_path='' as $$
declare r kf.duelllauf; m kf.duellant; h kf.duellant; d kf.duell; soll int; neu boolean;
begin
  delete from kf.duelllauf where id=p_lauf returning * into r;
  if r.id is null or p_sek is null or p_kills is null or p_sek < 1 then return json_build_object('fehler','lauf'); end if;
  select * into m from kf.duellant where id=r.duellant for update; select * into d from kf.duell where id=m.duell;
  if d.bis < now() then return json_build_object('fehler','vorbei'); end if;
  soll := floor((p_sek-1)/15);
  if r.ungueltig or p_sek < r.sek or p_kills < r.kills or p_kills-r.kills > 30*(p_sek-r.sek)+350 or p_sek > extract(epoch from now()-r.start)+12 or p_sek > 240 or (soll >= 2 and r.pulse < 0.4*soll) then
    if m.spieler is not null then perform kf.markieren(m.spieler,'rekord'); end if; return json_build_object('fehler','lauf'); end if;
  update kf.duellant set wert=p_sek, neben=p_kills, am=now(), gemeldet=false where id=m.id and (wert is null or p_sek > wert or (p_sek=wert and p_kills > neben)); neu := found;
  select * into m from kf.duellant where id=m.id; select * into h from kf.duellant where duell=d.id and nr=0;
  return json_build_object('neu',neu,'selbst',m.nr=0,'mein',m.wert,'rest',3-m.versuche,'nick',(select nick from kf.spieler where id=d.spieler),'gegner',h.wert,'vorn',m.nr>0 and (m.wert,m.neben) > (h.wert,h.neben));
end $$;

-- Eigene Duelle. Neue Ergebnisse von Freunden werden einmal als neu gemeldet
create or replace function public.kf_duelle(p_token text, p_gesehen boolean default false) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); e json;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  select json_build_object('liste',coalesce(json_agg(json_build_object('code',d.code,'selbst',d.spieler=i,'nick',s.nick,'ks',string_to_array(d.ks,'+'),'held',d.held,'th',d.th,'bis',d.bis,'offen',d.bis>now(),
      'wert',h.wert,'mein',m.wert,'versuche',m.versuche,'vorn',m.nr>0 and (m.wert,m.neben) > (h.wert,h.neben),
      'freunde',case when d.spieler=i then (select coalesce(json_agg(json_build_object('nick',f.nick,'nr',x.nr,'wert',x.wert,'vorn',(x.wert,x.neben)>(h.wert,h.neben),'neu',not x.gemeldet) order by x.wert desc nulls last, x.neben desc, x.nr),'[]'::json)
        from kf.duellant x left join kf.spieler f on f.id=x.spieler where x.duell=d.id and x.nr>0 and x.wert is not null) else '[]'::json end) order by d.erstellt desc),'[]'::json)) into e
    from (select d2.* from kf.duell d2 join kf.duellant m2 on m2.duell=d2.id and m2.spieler=i where d2.bis > now()-interval '7 days' order by d2.erstellt desc limit 30) d
    join kf.spieler s on s.id=d.spieler join kf.duellant h on h.duell=d.id and h.nr=0 join kf.duellant m on m.duell=d.id and m.spieler=i;
  if p_gesehen then update kf.duellant x set gemeldet=true from kf.duell d where d.id=x.duell and d.spieler=i and x.nr>0 and x.wert is not null and not x.gemeldet; end if;
  return e;
end $$;

-- Nach Ablauf zaehlt jedes Duell zwischen zwei Konten einen Sieg. Gaeste zaehlen nicht, damit sich niemand Siege selbst schenkt
create or replace function kf.duelle_abrechnen() returns void language plpgsql set search_path='' as $$
declare d kf.duell;
begin
  for d in select * from kf.duell where bis < now() and not abgerechnet order by id limit 200 for update skip locked loop
    update kf.spieler s set duellsiege=coalesce(duellsiege,0)+z.n from (
      select case when (x.wert,x.neben) > (h.wert,h.neben) then x.spieler else h.spieler end sieger, count(*) n
        from kf.duellant x join kf.duellant h on h.duell=x.duell and h.nr=0 where x.duell=d.id and x.nr>0 and x.spieler is not null and x.wert is not null and h.wert is not null group by 1) z where s.id=z.sieger;
    update kf.duell set abgerechnet=true where id=d.id;
  end loop;
  delete from kf.duell where bis < now()-interval '7 days' and abgerechnet;
end $$;

create or replace function public.kf_karte(p_nick text) returns json
language sql stable security definer set search_path='' as $$
  select coalesce((select json_build_object('nick',s.nick,'rekord',s.rekord,'gebiete',s.gebiete,'sterne',s.sterne,
      'b',(select json_object_agg(k, kf.stufe(s.stand,k)) from unnest(array['burg','kas','schm','sch','mine','held']) k),
      'siege',(select count(*) from kf.wochenpruefung w where w.spieler=s.id and w.montag<kf.montag(now()) and w.wert is not null and kf.wochensieger(w.montag)=s.id),
      'duelle',coalesce(s.duellsiege,0),
      'turm',case when coalesce(s.stand->>'tu','') ~ '^[0-9]{1,5}$' then greatest(0,(s.stand->>'tu')::int-1) else 0 end,
      'held',coalesce((select (h.nr-1)::int from jsonb_array_elements_text(case when jsonb_typeof(s.stand->'hx')='array' then s.stand->'hx' else '[]'::jsonb end) with ordinality h(x,nr)
        where h.x ~ '^[0-9]{1,8}$' and h.x::int > 0 and h.nr <= 4 order by h.x::int desc, h.nr limit 1),-1))
    from kf.spieler s where lower(s.nick)=lower(p_nick) and (s.rekord>0 or s.gebiete>0)), json_build_object('fehler','unbekannt')) $$;

create or replace function kf.aufraeumen() returns void language sql set search_path='' as $$
  delete from kf.versuch where zeit < now()-interval '1 hour';
  delete from kf.sitzung where bis < now();
  delete from kf.vw_sitzung where bis < now();
  delete from kf.nachtrag where tag < kf.heute()-7;
  delete from kf.meldung where am < now()-interval '6 months';
  delete from kf.protokoll where zuletzt < now()-interval '30 days';
  delete from kf.vw_protokoll where am < now()-interval '12 months';
  delete from kf.wochenpruefung w where montag < kf.montag(now())-56 and spieler is distinct from kf.wochensieger(w.montag);
  select kf.duelle_abrechnen();
  delete from kf.geloescht where am < now()-interval '30 days';
  insert into kf.geloescht(id) select id from kf.spieler where zuletzt < now()-interval '24 months' on conflict do nothing;
  delete from kf.spieler where zuletzt < now()-interval '24 months' $$;

revoke execute on function public.kf_duell(text,text), public.kf_duellinfo(text,text,text), public.kf_duellstart(text,text,text), public.kf_duellpuls(uuid,int,int,int), public.kf_duellende(uuid,int,int), public.kf_duelle(text,boolean) from public;
grant execute on function public.kf_duell(text,text), public.kf_duellinfo(text,text,text), public.kf_duellstart(text,text,text), public.kf_duellpuls(uuid,int,int,int), public.kf_duellende(uuid,int,int), public.kf_duelle(text,boolean) to anon, authenticated;
revoke all on function kf.duellgast(text), kf.duelle_abrechnen(), kf.aufraeumen() from public, anon, authenticated;

-- ==================== 1.20.0: Erfolge, Statistik, Tagessiege ====================
create table if not exists kf.statistik(
  spieler bigint primary key references kf.spieler on delete cascade, seit date not null default kf.heute(), angriffe int not null default 0, siege int not null default 0, belagerungen int not null default 0,
  gegner bigint not null default 0, bosse int not null default 0, sekunden bigint not null default 0, held int[] not null default '{0,0,0,0}', bogen int not null default 0, lieblinge text[] not null default '{}');
create table if not exists kf.erfolg(spieler bigint not null references kf.spieler on delete cascade, k text not null, am timestamptz not null default now(), primary key(spieler,k));
create table if not exists kf.tagessieg(tag date not null, art text not null, spieler bigint references kf.spieler on delete set null, primary key(tag,art));
create index if not exists tagessieg_spieler on kf.tagessieg(spieler);
alter table kf.statistik enable row level security;
alter table kf.erfolg enable row level security;
alter table kf.tagessieg enable row level security;
revoke all on kf.statistik, kf.erfolg, kf.tagessieg from public, anon, authenticated;
-- Vom Server gezaehlte Heldentuerme, hoechstens 100 am Tag
alter table kf.spieler add column if not exists turmzahl int;
update kf.spieler set turmzahl=least(greatest(kf.ganz(stand,'tu')-1,0),100) where turmzahl is null and stand is not null;

create or replace function kf.erfolgsliste() returns table(nr int, k text, ziel int, gold int) language sql immutable set search_path='' as $$
  values (1,'g10',10,200),(2,'g25',25,500),(3,'g50',50,1000),(4,'g100',100,2000),(5,'g200',200,3000),
    (6,'s20',20,500),(7,'s50',50,1000),(8,'s100',100,2000),(9,'r120',120,300),(10,'r180',180,800),(11,'r220',220,2000),
    (12,'bogen',20,1000),(13,'t10',10,300),(14,'t100',100,2000),(15,'d1',1,300),(16,'d10',10,1500),(17,'tag1',1,500),(18,'woche1',1,1000),
    (19,'k10',10000,300),(20,'k100',100000,2000),(21,'b100',100,500),(22,'sl100',100,500),(23,'burg10',10,800),(24,'held20',20,1500) $$;

-- Alle Werte stammen aus Zahlen, die der Server selbst gezaehlt oder geprueft hat
create or replace function kf.erfolgswerte(p bigint) returns table(k text, wert bigint) language sql stable set search_path='' as $$
  with s as (select * from kf.spieler where id=p), t as (select * from kf.statistik where spieler=p),
    voll as (select count(*) n from s, jsonb_each_text(case when jsonb_typeof(s.stand->'st')='object' then s.stand->'st' else '{}'::jsonb end) x where x.value='7' and case when x.key ~ '^[0-9]{1,4}$' then x.key::int between 1 and s.gebiete else false end),
    hx as (select coalesce(max(case when x ~ '^[0-9]{1,8}$' then x::bigint else 0 end),0) n from s, jsonb_array_elements_text(case when jsonb_typeof(s.stand->'hx')='array' then s.stand->'hx' else '[]'::jsonb end) x)
  select l.k, case
    when l.k ~ '^g[0-9]' then (select gebiete from s) when l.k ~ '^s[0-9]' then (select n from voll) when l.k ~ '^r[0-9]' then (select rekord from s)
    when l.k='bogen' then (select bogen from t) when l.k ~ '^t[0-9]' then (select turmzahl from s) when l.k ~ '^d[0-9]' then (select duellsiege from s)
    when l.k='tag1' then (select count(*) from kf.tagessieg where spieler=p)
    when l.k='woche1' then (select count(*) from kf.wochenpruefung w where w.spieler=p and w.montag<kf.montag(now()) and w.wert is not null and kf.wochensieger(w.montag)=p)
    when l.k ~ '^k[0-9]' then (select gegner from t) when l.k='b100' then (select bosse from t) when l.k='sl100' then (select angriffe+belagerungen from t)
    when l.k='burg10' then (select kf.stufe(coalesce(stand,'{}'::jsonb),'burg') from s)
    when l.k='held20' then (select floor((1+sqrt(1+n/5.0))/2)::bigint from hx) end::bigint
  from kf.erfolgsliste() l $$;

-- Welche Belohnungen der Spieler schon bekommen hat, nur bekannte Namen
create or replace function kf.er_vereinen(a jsonb, b jsonb) returns jsonb language sql immutable set search_path='' as $$
  select coalesce(jsonb_object_agg(l.k,1),'{}'::jsonb) from kf.erfolgsliste() l
    where case when jsonb_typeof(a)='object' then a ? l.k else false end or case when jsonb_typeof(b)='object' then b ? l.k else false end $$;

create or replace function kf.mitzaehlen(p bigint, p_gebiet int, p_sieg boolean, p_sek int, p_kills int, p_boss int, p_held int, p_bogen int) returns void language plpgsql set search_path='' as $$
declare t int := greatest(0,least(coalesce(p_sek,0),600));
begin
  if t < 5 then return; end if;
  insert into kf.statistik(spieler) values(p) on conflict do nothing;
  update kf.statistik set angriffe=angriffe+case when p_gebiet>0 then 1 else 0 end, siege=siege+case when p_gebiet>0 and p_sieg then 1 else 0 end, belagerungen=belagerungen+case when p_gebiet=0 then 1 else 0 end,
    gegner=gegner+greatest(0,least(coalesce(p_kills,0),20*t+200)), bosse=bosse+greatest(0,least(coalesce(p_boss,0),t/6+2)), sekunden=sekunden+t,
    held=case when p_held between 0 and 3 then held[1:p_held]||(held[p_held+1]+1)||held[p_held+2:4] else held end,
    bogen=greatest(bogen,least(coalesce(p_bogen,0),5+t/3,99)) where spieler=p;
end $$;

-- Tagessieger stehen fest, sobald der Tag vorbei ist. Es zaehlt nur, wenn mindestens zwei dabei waren
create or replace function kf.tagessiege_abrechnen() returns void language sql set search_path='' as $$
  insert into kf.tagessieg(tag,art,spieler) select distinct on (t.tag,t.art) t.tag, t.art, t.spieler from kf.tageswertung t
    where t.tag<kf.heute() and t.wert is not null and not exists(select 1 from kf.tagessieg x where x.tag=t.tag and x.art=t.art)
      and (select count(*) from kf.tageswertung y where y.tag=t.tag and y.art=t.art and y.wert is not null) >= 2
    order by t.tag, t.art, case when t.art='turm' then t.wert else -t.wert end, t.neben desc, t.am, t.spieler on conflict do nothing $$;

create or replace function public.kf_erfolge(p_token text) returns json language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); g int;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  perform 1 from kf.spieler where id=i for update;
  with neu as (insert into kf.erfolg(spieler,k) select i, w.k from kf.erfolgswerte(i) w join kf.erfolgsliste() l using(k) where w.wert >= l.ziel on conflict do nothing returning k)
    select sum(l.gold) into g from neu join kf.erfolgsliste() l using(k);
  if g > 0 then update kf.spieler set gold_rahmen=coalesce(gold_rahmen,0)+g where id=i; end if;
  return json_build_object(
    'liste',(select json_agg(json_build_object('k',l.k,'wert',least(coalesce(w.wert,0),l.ziel),'ziel',l.ziel,'gold',l.gold,'am',e.am) order by l.nr) from kf.erfolgsliste() l join kf.erfolgswerte(i) w using(k) left join kf.erfolg e on e.spieler=i and e.k=l.k),
    'statistik',(select json_build_object('seit',seit,'angriffe',angriffe,'siege',siege,'belagerungen',belagerungen,'gegner',gegner,'bosse',bosse,'sekunden',sekunden,'held',held,'bogen',bogen) from kf.statistik where spieler=i),
    'lieblinge',coalesce((select lieblinge from kf.statistik where spieler=i),'{}'::text[]));
end $$;

create or replace function public.kf_lieblinge(p_token text, p_ks text[]) returns json language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token);
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if coalesce(array_length(p_ks,1),0) > 3 or coalesce(array_ndims(p_ks),1) <> 1 or exists(select 1 from unnest(p_ks) x where not exists(select 1 from kf.erfolg e where e.spieler=i and e.k=x))
     or (select count(*)<>count(distinct x) from unnest(p_ks) x) then return json_build_object('fehler','auswahl'); end if;
  insert into kf.statistik(spieler,lieblinge) values(i,coalesce(p_ks,'{}'::text[])) on conflict(spieler) do update set lieblinge=excluded.lieblinge;
  return json_build_object('ok',true);
end $$;
revoke execute on function public.kf_erfolge(text), public.kf_lieblinge(text,text[]) from public;
grant execute on function public.kf_erfolge(text), public.kf_lieblinge(text,text[]) to anon, authenticated;

drop function if exists public.kf_angriffende(text,text,boolean,int);
drop function if exists public.kf_nachreichen(text,int,boolean,int);
CREATE OR REPLACE FUNCTION public.kf_angriffende(p_token text, p_id text, p_sieg boolean, p_sek integer, p_kills integer DEFAULT NULL, p_boss integer DEFAULT NULL, p_held integer DEFAULT NULL, p_bogen integer DEFAULT NULL)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint := kf.wer(p_token); a kf.angriff; d numeric;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  delete from kf.angriff where spieler=i and id::text=p_id returning * into a;
  if a.id is null then return json_build_object('fehler','unbekannt'); end if;
  d := extract(epoch from now()-a.start);
  if p_sek is null or p_sek < 0 or p_sek > d+3 then return json_build_object('fehler','zeit'); end if;
  if a.gebiet > 0 and p_sieg and (p_sek < 55 or d < 54) then return json_build_object('fehler','zeit'); end if;
  perform kf.gutschrift(i, a.gebiet, coalesce(p_sieg,false) and a.gebiet>0, p_sek);
  perform kf.mitzaehlen(i, a.gebiet, coalesce(p_sieg,false), least(p_sek,floor(d)::int), p_kills, p_boss, p_held, p_bogen);
  return json_build_object('ok',true);
end $function$;
revoke execute on function public.kf_angriffende(text,text,boolean,int,int,int,int,int) from public;
grant execute on function public.kf_angriffende(text,text,boolean,int,int,int,int,int) to anon, authenticated;

CREATE OR REPLACE FUNCTION public.kf_nachreichen(p_token text, p_gebiet integer, p_sieg boolean, p_sek integer, p_kills integer DEFAULT NULL, p_boss integer DEFAULT NULL, p_held integer DEFAULT NULL, p_bogen integer DEFAULT NULL)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint := kf.wer(p_token); n int;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_gebiet is null or p_gebiet < 0 or p_gebiet > 9999 or p_sek is null or p_sek < 0 or (p_gebiet > 0 and p_sieg and p_sek < 55) then return json_build_object('fehler','zeit'); end if;
  insert into kf.nachtrag(spieler,tag,anzahl) values(i,kf.heute(),1) on conflict(spieler,tag) do update set anzahl=kf.nachtrag.anzahl+1 returning anzahl into n;
  if n > 25 then return json_build_object('fehler','zuviele'); end if;
  perform kf.gutschrift(i, p_gebiet, coalesce(p_sieg,false) and p_gebiet>0, p_sek);
  perform kf.mitzaehlen(i, p_gebiet, coalesce(p_sieg,false), p_sek, p_kills, p_boss, p_held, p_bogen);
  return json_build_object('ok',true);
end $function$;
revoke execute on function public.kf_nachreichen(text,int,boolean,int,int,int,int,int) from public;
grant execute on function public.kf_nachreichen(text,int,boolean,int,int,int,int,int) to anon, authenticated;

CREATE OR REPLACE FUNCTION public.kf_speichern(p_token text, p_stand jsonb)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint := kf.wer(p_token); l int; a kf.spieler; plus int; al int; tag date := (now() at time zone 'Europe/Vienna')::date; heute int; ueb boolean;
  mine int; n int := 0; lg int; rate numeric; ruhe numeric; sek numeric; rahmen numeric; mehr numeric; zuviel numeric := 0; s jsonb; gekuerzt boolean := false; roh jsonb := p_stand; xneu numeric; xrahmen numeric := 0; hneu jsonb; streng boolean := kf.streng(); tuerme int := 0; klein boolean := false;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_stand is null or jsonb_typeof(p_stand)<>'object' or length(p_stand::text) > 6000
     or coalesce(p_stand->>'L','') !~ '^[0-9]{1,4}$' or coalesce(p_stand->>'gold','0') !~ '^[0-9]{1,10}$'
     or jsonb_typeof(coalesce(p_stand->'b','{}'::jsonb))<>'object' then return json_build_object('fehler','stand'); end if;
  if exists(select 1 from jsonb_each_text(coalesce(p_stand->'b','{}'::jsonb)) x where coalesce(x.value,'') !~ '^[0-9]{1,3}$') then return json_build_object('fehler','stand'); end if;
  if not kf.helden_ok(p_stand) then return json_build_object('fehler','stand'); end if;
  delete from kf.versuch where zeit < now()-interval '1 hour';
  select * into a from kf.spieler where id=i for update;
  if a.stand is not null and (case when coalesce(p_stand->>'rn','') ~ '^[0-9]{1,4}$' then (p_stand->>'rn')::int else 0 end) <> coalesce((a.stand->>'rn')::int,0) then
    return json_build_object('fehler','gold','stand',a.stand,'nachricht',a.nachricht);
  end if;
  if a.stand is null then
    p_stand := kf.gast_pruefen(p_stand); gekuerzt := p_stand is distinct from roh;
    if gekuerzt then
      perform kf.markieren(i,'gast');
      perform kf.notieren(i, 'gast', kf.vermoegen(roh)-kf.vermoegen(p_stand), kf.gast_rahmen((p_stand->>'L')::int, kf.stufe(p_stand,'mine')), (roh->>'L')::int);
    end if;
  end if;
  p_stand := (p_stand-'er') || jsonb_build_object('er', kf.er_vereinen(a.stand->'er', case when a.stand is null then null else p_stand->'er' end));
  s := p_stand;
  l := (p_stand->>'L')::int;
  heute := case when a.geb_tag = tag then a.geb_heute else 0 end;
  plus := greatest(0, least(l-1-a.gebiete, floor(extract(epoch from now()-a.geb_am)/50)::int, 5, 250-heute));
  if a.stand is not null then
    al := (a.stand->>'L')::int;
    if l < al or (l = al and kf.summe(p_stand) < kf.summe(a.stand)) then return json_build_object('fehler','veraltet'); end if;
    mine := least(kf.stufe(p_stand,'mine'), kf.stufe(a.stand,'mine')+3);
    lg := least(l, a.gebiete+plus+30);
    if plus > 0 then n := greatest(plus, least(l-al, floor(extract(epoch from now()-a.geb_am)/50)::int)); end if;
    rate := .4*kf.beute(lg,mine)/50;                 -- Wiederholungen, Belagerung, Aufgaben, je Sekunde
    ruhe := (mine + .3*lg)/60;                       -- Mine und Sterne, je Sekunde
    sek := greatest(0, extract(epoch from now()-coalesce(a.gold_am, now()-interval '5 minutes')));
    rahmen := least(900*rate + 28800*ruhe, coalesce(a.gold_rahmen,0) + sek*rate + least(sek,28800)*ruhe);
    rahmen := rahmen + n*kf.beute(lg,mine);
    if streng then
      -- Gold gibt es nur fuer bestaetigte Schlachten, dazu Mine, Heldentuerme und einmal am Tag die Aufgaben
      tuerme := greatest(0, least(greatest(ceil((kf.ganz(p_stand,'tz')-kf.ganz(a.stand,'tz'))/3.0)::int, kf.ganz(p_stand,'tu')-kf.ganz(a.stand,'tu')),
        floor(sek/8)::int+2, 100-case when a.klein_tag=tag then a.tuerme_heute else 0 end));
      klein := a.klein_tag is distinct from tag;
      rahmen := least(60*kf.beute(lg,mine)+28800*ruhe, coalesce(a.gold_rahmen, 5*kf.beute(lg,mine)) + least(sek,28800)*ruhe)
        + tuerme*1.75*(50+14*lg) + case when klein then 1.5*(3*(50+12*lg)+100+20*lg) else 0 end;
    end if;
    mehr := kf.vermoegen(p_stand) - kf.vermoegen(a.stand);
  else
    mine := kf.stufe(p_stand,'mine'); rate := 0;
    rahmen := kf.gast_rahmen(l, mine);
    mehr := kf.vermoegen(p_stand);
  end if;
  -- Heldenerfahrung waechst hoechstens so schnell, wie das Spiel sie hergibt
  xneu := kf.helden_plus(case when a.stand is null then '{}'::jsonb else a.stand end, p_stand);
  if a.stand is null then xrahmen := 500 + 2*(12*least(l,101) + least(l,101)*(least(l,101)+1));
  elsif streng then xrahmen := least(60*(12+2*lg), coalesce(a.held_rahmen, 10*(12+2*lg))) + tuerme*(6+lg/2.0) + case when klein then 12+lg else 0 end;
  else xrahmen := least(1800*(12+2*lg)/30.0, coalesce(a.held_rahmen, 600*(12+2*lg)/30.0) + sek*(12+2*lg)/30.0) + n*(12+2*lg); end if;
  if xneu > xrahmen + 20 then
    perform kf.notieren(i, 'helden', xneu-xrahmen, xrahmen, l);
    if xneu > 2*xrahmen + 2000 then perform kf.markieren(i,'helden'); end if;
    hneu := kf.helden_kuerzen(case when a.stand is null then '{}'::jsonb else a.stand end, p_stand, xrahmen/xneu);
    p_stand := jsonb_set(p_stand,'{hx}',hneu); s := p_stand; xneu := xrahmen;
  end if;
  xrahmen := greatest(0, xrahmen - xneu);
  if mehr > rahmen + 500 then
    zuviel := ceil(mehr - rahmen);
    perform kf.notieren(i, case when zuviel > coalesce((p_stand->>'gold')::numeric,0) and a.stand is not null then 'abgelehnt' else 'gestrichen' end, zuviel, rahmen, l);
    if zuviel > 900*rate + 5000 then perform kf.markieren(i,'gold'); end if;
    if zuviel > coalesce((p_stand->>'gold')::numeric,0) then
      if a.stand is not null then return json_build_object('fehler','gold','stand',a.stand,'nachricht',a.nachricht); end if;
      zuviel := coalesce((p_stand->>'gold')::numeric,0);
    end if;
    s := jsonb_set(p_stand, '{gold}', to_jsonb(coalesce((p_stand->>'gold')::bigint,0) - zuviel::bigint));
    mehr := rahmen;
  end if;
  rahmen := greatest(0, rahmen - greatest(0, mehr));
  ueb := a.uebernommen or (a.stand is null and (l > 1 or kf.summe(p_stand) > 6));
  update kf.spieler set stand=s, held_rahmen=xrahmen, gold_rahmen=rahmen, gold_am=now(), zuletzt=now(), gebiete=gebiete+plus, sterne=kf.sterne(p_stand, a.gebiete+plus), uebernommen=ueb, geb_tag=tag, geb_heute=heute+plus,
    klein_tag=case when streng then tag else klein_tag end, tuerme_heute=case when streng then tuerme+case when a.klein_tag=tag then a.tuerme_heute else 0 end else tuerme_heute end,
    turmzahl=case when a.stand is null then least(greatest(kf.ganz(p_stand,'tu')-1,0),30) else coalesce(a.turmzahl,0)+least(tuerme,greatest(kf.ganz(p_stand,'tu')-kf.ganz(a.stand,'tu'),0)) end,
    geb_am=case when plus>0 then now() else geb_am end where id=i;
  if heute+plus > 150 then perform kf.markieren(i,'vielegebiete'); end if;
  if l-1-a.gebiete-plus > 15 and not ueb then perform kf.markieren(i,'gebiete'); end if;
  if gekuerzt then return json_build_object('fehler','gold','stand',s); end if;
  if zuviel > 0 or hneu is not null then return json_strip_nulls(json_build_object('ok',true,'zuviel',nullif(zuviel::bigint,0),'hx',hneu)); end if;
  return json_build_object('ok',true);
end $function$;

CREATE OR REPLACE FUNCTION public.kf_karte(p_nick text)
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((select json_build_object('nick',s.nick,'rekord',s.rekord,'gebiete',s.gebiete,'sterne',s.sterne,
      'b',(select json_object_agg(k, kf.stufe(s.stand,k)) from unnest(array['burg','kas','schm','sch','mine','held']) k),
      'siege',(select count(*) from kf.wochenpruefung w where w.spieler=s.id and w.montag<kf.montag(now()) and w.wert is not null and kf.wochensieger(w.montag)=s.id),
      'duelle',coalesce(s.duellsiege,0),
      'turm',coalesce(s.turmzahl,0),'tage',(select count(*) from kf.tagessieg t where t.spieler=s.id),'erfolge',(select count(*) from kf.erfolg e where e.spieler=s.id),
      'abzeichen',(select coalesce(json_agg(z.k),'[]'::json) from (select e.k from kf.erfolg e left join kf.statistik q on q.spieler=e.spieler where e.spieler=s.id and (coalesce(q.lieblinge,'{}'::text[])='{}'::text[] or e.k=any(q.lieblinge)) order by e.am desc, (select l.nr from kf.erfolgsliste() l where l.k=e.k) desc limit 3) z),
      'held',coalesce((select (h.nr-1)::int from jsonb_array_elements_text(case when jsonb_typeof(s.stand->'hx')='array' then s.stand->'hx' else '[]'::jsonb end) with ordinality h(x,nr)
        where h.x ~ '^[0-9]{1,8}$' and h.x::int > 0 and h.nr <= 4 order by h.x::int desc, h.nr limit 1),-1))
    from kf.spieler s where lower(s.nick)=lower(p_nick) and (s.rekord>0 or s.gebiete>0)), json_build_object('fehler','unbekannt')) $function$;

CREATE OR REPLACE FUNCTION kf.aufraeumen()
 RETURNS void
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  delete from kf.versuch where zeit < now()-interval '1 hour';
  delete from kf.sitzung where bis < now();
  delete from kf.vw_sitzung where bis < now();
  delete from kf.nachtrag where tag < kf.heute()-7;
  delete from kf.meldung where am < now()-interval '6 months';
  delete from kf.protokoll where zuletzt < now()-interval '30 days';
  delete from kf.vw_protokoll where am < now()-interval '12 months';
  delete from kf.wochenpruefung w where montag < kf.montag(now())-56 and spieler is distinct from kf.wochensieger(w.montag);
  select kf.duelle_abrechnen();
  select kf.tagessiege_abrechnen();
  delete from kf.geloescht where am < now()-interval '30 days';
  insert into kf.geloescht(id) select id from kf.spieler where zuletzt < now()-interval '24 months' on conflict do nothing;
  delete from kf.spieler where zuletzt < now()-interval '24 months' $function$;

CREATE OR REPLACE FUNCTION kf.tagesturm()
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare d jsonb;
begin
  select daten into d from kf.turm where tag=kf.heute();
  if d is null then
    perform kf.tagessiege_abrechnen();
    delete from kf.turm where tag < kf.heute()-30; delete from kf.tageswertung where tag < kf.heute()-30;
    insert into kf.turm values(kf.heute(), kf.turm_bauen()) on conflict do nothing;
    select daten into d from kf.turm where tag=kf.heute();
  end if;
  return d;
end $function$;

CREATE OR REPLACE FUNCTION kf.sichern()
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n int; t date := (now() at time zone 'Europe/Vienna')::date; gross boolean; alt date;
begin
  select count(*), coalesce(sum(length(stand::text)),0) > 60000000 into n, gross from kf.spieler;
  insert into kf.sicherung(tag,spieler,daten) values(t, n, jsonb_build_object(
      'spieler',(select coalesce(jsonb_agg(case when gross then to_jsonb(s)-'stand' else to_jsonb(s) end),'[]'::jsonb) from kf.spieler s),
      'woche',(select coalesce(jsonb_agg(to_jsonb(w)),'[]'::jsonb) from kf.woche w),
      'pruefung',(select coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb) from kf.wochenpruefung p),
      'statistik',(select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) from kf.statistik q),
      'erfolg',(select coalesce(jsonb_agg(to_jsonb(e)),'[]'::jsonb) from kf.erfolg e)))
    on conflict(tag) do update set am=now(), spieler=excluded.spieler, daten=excluded.daten;
  delete from kf.sicherung where tag <= t-14;
  while (select count(*) > 2 and sum(pg_column_size(daten)) > 120000000 from kf.sicherung) loop
    select min(tag) into alt from kf.sicherung; delete from kf.sicherung where tag=alt;
  end loop;
  return n||' Spieler gesichert am '||t||case when gross then ' (ohne Spielstände)' else '' end;
end $function$;

CREATE OR REPLACE FUNCTION kf.einspielen(d jsonb, p_nick text)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n int := 0; r kf.spieler; jetzt kf.spieler; neu jsonb;
begin
  for r in select x.* from jsonb_populate_recordset(null::kf.spieler, d->'spieler') x
    where (p_nick is null or lower(x.nick)=lower(p_nick)) and not exists(select 1 from kf.geloescht g where g.id=x.id) loop
    select * into jetzt from kf.spieler where id=r.id for update;
    if found and p_nick is null then continue; end if;
    -- hoehere rn: der wiederhergestellte Stand gewinnt gegen jede Kopie im Browser
    neu := coalesce(r.stand, jetzt.stand);
    neu := neu || jsonb_build_object('rn', least(9999, greatest(coalesce((r.stand->>'rn')::int,0), coalesce((jetzt.stand->>'rn')::int,0))+1), 'ts', floor(extract(epoch from now())*1000));
    -- schon erhaltene Belohnungen gibt es nach einer Ruecksetzung kein zweites Mal
    neu := neu || jsonb_build_object('er', kf.er_vereinen(neu->'er', (select jsonb_object_agg(e.k,1) from kf.erfolg e where e.spieler=r.id)));
    if jetzt.id is not null then
      update kf.spieler set stand=neu, rekord=r.rekord, rekord_am=r.rekord_am, gebiete=r.gebiete, sterne=r.sterne, geb_am=now(), gold_am=now(), gold_rahmen=0 where id=r.id;
    else
      if r.pw is null then continue; end if;
      r.stand := neu; r.gold_am := now(); r.gold_rahmen := 0;
      insert into kf.spieler overriding system value select r.* on conflict do nothing;
      if not found then continue; end if;
    end if;
    n := n+1;
    if jetzt.id is null then
      insert into kf.statistik select q.* from jsonb_populate_recordset(null::kf.statistik, coalesce(d->'statistik','[]'::jsonb)) q where q.spieler=r.id on conflict do nothing;
      insert into kf.erfolg select e.* from jsonb_populate_recordset(null::kf.erfolg, coalesce(d->'erfolg','[]'::jsonb)) e where e.spieler=r.id on conflict do nothing;
    end if;
    insert into kf.woche select w.* from jsonb_populate_recordset(null::kf.woche, coalesce(d->'woche','[]'::jsonb)) w where w.spieler=r.id on conflict do nothing;
    insert into kf.wochenpruefung select w.* from jsonb_populate_recordset(null::kf.wochenpruefung, coalesce(d->'pruefung','[]'::jsonb)) w where w.spieler=r.id on conflict do nothing;
  end loop;
  return n;
end $function$;

CREATE OR REPLACE FUNCTION kf.rekord_entfernen(p_nick text)
 RETURNS text
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  delete from kf.erfolg where k ~ '^r[0-9]' and spieler=(select id from kf.spieler where lower(nick)=lower(p_nick));
  delete from kf.woche where spieler=(select id from kf.spieler where lower(nick)=lower(p_nick));
  update kf.spieler set rekord=0, rekord_am=null, auffaellig='' where lower(nick)=lower(p_nick) returning 'Rekord entfernt: '||nick $function$;

CREATE OR REPLACE FUNCTION public.kf_vwtun(p_token text, p_vw text, p_aktion text, p_ziel bigint, p_text text DEFAULT NULL::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint := kf.verwalter_wer(p_token,p_vw); n text; d jsonb; e text := ''; t timestamptz;
begin
  if i is null then return json_build_object('fehler','abgelaufen'); end if;
  if p_aktion = 'meldung' then
    update kf.meldung set erledigt = not erledigt where id=p_ziel returning case when erledigt then 'erledigt' else 'wieder offen' end into e;
    if not found then return json_build_object('fehler','unbekannt'); end if; n := 'Meldung '||p_ziel;
  else
    select nick into n from kf.spieler where id=p_ziel for update;
    if n is null then return json_build_object('fehler','unbekannt'); end if;
    if p_aktion = 'nachricht' then
      e := left(trim(coalesce(p_text,'')),400); update kf.spieler set nachricht=nullif(e,'') where id=p_ziel;
    elsif p_aktion = 'zurueck' then
      begin t := p_text::timestamptz; exception when others then return json_build_object('fehler','zeit'); end;
      select daten into d from (select am,daten from kf.stundensicherung union all select am,daten from kf.sicherung) x where abs(extract(epoch from x.am-t)) < 1 limit 1;
      if d is null then return json_build_object('fehler','zeit'); end if;
      if not exists(select 1 from jsonb_array_elements(d->'spieler') x where (x->>'id')::bigint=p_ziel and jsonb_typeof(x->'stand')='object') then return json_build_object('fehler','fehlt'); end if;
      perform kf.sichern_stunde(); perform kf.einspielen(d,n); e := to_char(t at time zone 'Europe/Vienna','DD.MM.YYYY HH24:MI');
    elsif p_aktion = 'rekord' then
      select rekord||' s' into e from kf.spieler where id=p_ziel;
      delete from kf.erfolg where spieler=p_ziel and k ~ '^r[0-9]'; delete from kf.woche where spieler=p_ziel; delete from kf.wochenpruefung where spieler=p_ziel and montag >= kf.montag(now())-7; update kf.spieler set rekord=0, rekord_am=null, stand=case when stand is null then null else jsonb_set(stand,'{best}','0') end where id=p_ziel;
    elsif p_aktion = 'markierung' then
      select auffaellig into e from kf.spieler where id=p_ziel; update kf.spieler set auffaellig='' where id=p_ziel;
    else return json_build_object('fehler','aktion'); end if;
  end if;
  insert into kf.vw_protokoll(wer,aktion,betrifft,einzelheit) select nick,p_aktion,n,coalesce(e,'') from kf.spieler where id=i;
  return json_build_object('ok',true);
end $function$;

revoke all on function kf.erfolgsliste(), kf.erfolgswerte(bigint), kf.er_vereinen(jsonb,jsonb), kf.mitzaehlen(bigint,int,boolean,int,int,int,int,int), kf.tagessiege_abrechnen() from public, anon, authenticated;
select kf.tagessiege_abrechnen();

-- ==================== 1.20.1: Nur bestaetigte Schlachten zaehlen, Guthaben begrenzt ====================
alter table kf.spieler add column if not exists siege_frei int, add column if not exists nach_ab timestamptz;
update kf.spieler set siege_frei=greatest(0,least(30,(stand->>'L')::int-1-gebiete))+2 where siege_frei is null and stand is not null;

CREATE OR REPLACE FUNCTION public.kf_nachreichen(p_token text, p_gebiet integer, p_sieg boolean, p_sek integer, p_kills integer DEFAULT NULL::integer, p_boss integer DEFAULT NULL::integer, p_held integer DEFAULT NULL::integer, p_bogen integer DEFAULT NULL::integer)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint := kf.wer(p_token); n int; ab timestamptz;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_gebiet is null or p_gebiet < 0 or p_gebiet > 9999 or p_sek is null or p_sek < 0 or (p_gebiet > 0 and p_sieg and p_sek < 55) then return json_build_object('fehler','zeit'); end if;
  insert into kf.nachtrag(spieler,tag,anzahl) values(i,kf.heute(),1) on conflict(spieler,tag) do update set anzahl=kf.nachtrag.anzahl+1 returning anzahl into n;
  if n > 25 then return json_build_object('fehler','zuviele'); end if;
  -- Nachgereichte Schlachten muessen in die Zeit seit dem letzten Speichern passen
  select greatest(gold_am, nach_ab) into ab from kf.spieler where id=i for update;
  if ab + make_interval(secs => least(p_sek,600)) > now() + interval '2 minutes' then return json_build_object('fehler','zeit'); end if;
  update kf.spieler set nach_ab=coalesce(ab,now()) + make_interval(secs => least(p_sek,600)) where id=i;
  perform kf.gutschrift(i, p_gebiet, coalesce(p_sieg,false) and p_gebiet>0, p_sek);
  perform kf.mitzaehlen(i, p_gebiet, coalesce(p_sieg,false), p_sek, p_kills, p_boss, p_held, p_bogen);
  return json_build_object('ok',true);
end $function$;

CREATE OR REPLACE FUNCTION public.kf_speichern(p_token text, p_stand jsonb)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint := kf.wer(p_token); l int; a kf.spieler; plus int; al int; tag date := (now() at time zone 'Europe/Vienna')::date; heute int; ueb boolean;
  mine int; n int := 0; lg int; rate numeric; ruhe numeric; sek numeric; rahmen numeric; mehr numeric; zuviel numeric := 0; s jsonb; gekuerzt boolean := false; roh jsonb := p_stand; xneu numeric; xrahmen numeric := 0; hneu jsonb; streng boolean := kf.streng(); tuerme int := 0; klein boolean := false; frei int;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_stand is null or jsonb_typeof(p_stand)<>'object' or length(p_stand::text) > 120000
     or coalesce(p_stand->>'L','') !~ '^[0-9]{1,4}$' or coalesce(p_stand->>'gold','0') !~ '^[0-9]{1,10}$'
     or jsonb_typeof(coalesce(p_stand->'b','{}'::jsonb))<>'object' then return json_build_object('fehler','stand'); end if;
  if exists(select 1 from jsonb_each_text(coalesce(p_stand->'b','{}'::jsonb)) x where coalesce(x.value,'') !~ '^[0-9]{1,3}$') then return json_build_object('fehler','stand'); end if;
  if not kf.helden_ok(p_stand) then return json_build_object('fehler','stand'); end if;
  delete from kf.versuch where zeit < now()-interval '1 hour';
  select * into a from kf.spieler where id=i for update;
  if length(p_stand::text) > 8000 + 12*least(9999, a.gebiete+60) then return json_build_object('fehler','stand'); end if;
  if a.stand is not null and kf.ganz(p_stand,'rn') <> kf.ganz(a.stand,'rn') then
    return json_build_object('fehler','gold','stand',a.stand,'nachricht',a.nachricht);
  end if;
  if a.stand is null then
    p_stand := kf.gast_pruefen(p_stand); gekuerzt := p_stand is distinct from roh;
    if gekuerzt then
      perform kf.markieren(i,'gast');
      perform kf.notieren(i, 'gast', kf.vermoegen(roh)-kf.vermoegen(p_stand), kf.gast_rahmen((p_stand->>'L')::int, kf.stufe(p_stand,'mine')), (roh->>'L')::int);
    end if;
  end if;
  p_stand := (p_stand-'er') || jsonb_build_object('L',greatest(1,(p_stand->>'L')::int),'rn',kf.ganz(coalesce(a.stand,'{}'::jsonb),'rn'),'er', kf.er_vereinen(a.stand->'er', case when a.stand is null then null else p_stand->'er' end));
  s := p_stand;
  l := (p_stand->>'L')::int;
  heute := case when a.geb_tag = tag then a.geb_heute else 0 end;
  -- Gebiete zaehlen nur mit bestaetigten Siegen. Ein uebernommener Gast bringt seine bisherigen mit
  frei := case when a.stand is null then least(greatest(l-1,0),100) else coalesce(a.siege_frei,0) end;
  plus := greatest(0, least(l-1-a.gebiete, floor(extract(epoch from now()-a.geb_am)/50)::int, 5, 250-heute, case when streng then frei end));
  if a.stand is not null then
    al := (a.stand->>'L')::int;
    if l < al or (l = al and kf.summe(p_stand) < kf.summe(a.stand)) then return json_build_object('fehler','veraltet'); end if;
    mine := least(kf.stufe(p_stand,'mine'), kf.stufe(a.stand,'mine')+3);
    lg := least(l, a.gebiete+plus+30);
    if plus > 0 then n := greatest(plus, least(l-al, floor(extract(epoch from now()-a.geb_am)/50)::int)); end if;
    rate := .4*kf.beute(lg,mine)/50;                 -- Wiederholungen, Belagerung, Aufgaben, je Sekunde
    ruhe := (mine + .3*lg)/60;                       -- Mine und Sterne, je Sekunde
    sek := greatest(0, extract(epoch from now()-coalesce(a.gold_am, now()-interval '5 minutes')));
    rahmen := least(900*rate + 28800*ruhe, coalesce(a.gold_rahmen,0) + sek*rate + least(sek,28800)*ruhe);
    rahmen := rahmen + n*kf.beute(lg,mine);
    if streng then
      -- Gold gibt es nur fuer bestaetigte Schlachten, dazu Mine, Heldentuerme und einmal am Tag die Aufgaben
      tuerme := greatest(0, least(greatest(ceil((kf.ganz(p_stand,'tz')-kf.ganz(a.stand,'tz'))/3.0)::int, kf.ganz(p_stand,'tu')-kf.ganz(a.stand,'tu')),
        floor(sek/15)::int+1, 60-case when a.klein_tag=tag then a.tuerme_heute else 0 end));
      klein := a.klein_tag is distinct from tag;
      rahmen := least(60*kf.beute(lg,mine)+28800*ruhe, coalesce(a.gold_rahmen, 5*kf.beute(lg,mine)) + least(sek,28800)*ruhe)
        + tuerme*1.5*(50+14*lg) + case when klein then 1.5*(3*(50+12*lg)+100+20*lg) else 0 end;
    end if;
    mehr := kf.vermoegen(p_stand) - kf.vermoegen(a.stand);
  else
    mine := kf.stufe(p_stand,'mine'); rate := 0;
    rahmen := kf.gast_rahmen(l, mine);
    mehr := kf.vermoegen(p_stand);
  end if;
  -- Heldenerfahrung waechst hoechstens so schnell, wie das Spiel sie hergibt
  xneu := kf.helden_plus(case when a.stand is null then '{}'::jsonb else a.stand end, p_stand);
  if a.stand is null then xrahmen := 500 + 2*(12*least(l,101) + least(l,101)*(least(l,101)+1));
  elsif streng then xrahmen := least(60*(12+2*lg), coalesce(a.held_rahmen, 10*(12+2*lg))) + tuerme*(6+lg/2.0) + case when klein then 12+lg else 0 end;
  else xrahmen := least(1800*(12+2*lg)/30.0, coalesce(a.held_rahmen, 600*(12+2*lg)/30.0) + sek*(12+2*lg)/30.0) + n*(12+2*lg); end if;
  if xneu > xrahmen + 20 then
    perform kf.notieren(i, 'helden', xneu-xrahmen, xrahmen, l);
    if xneu > 2*xrahmen + 2000 then perform kf.markieren(i,'helden'); end if;
    hneu := kf.helden_kuerzen(case when a.stand is null then '{}'::jsonb else a.stand end, p_stand, xrahmen/xneu);
    p_stand := jsonb_set(p_stand,'{hx}',hneu); s := p_stand; xneu := xrahmen;
  end if;
  xrahmen := greatest(0, xrahmen - xneu);
  if mehr > rahmen + 500 then
    zuviel := ceil(mehr - rahmen);
    perform kf.notieren(i, case when zuviel > coalesce((p_stand->>'gold')::numeric,0) and a.stand is not null then 'abgelehnt' else 'gestrichen' end, zuviel, rahmen, l);
    if zuviel > 900*rate + 5000 then perform kf.markieren(i,'gold'); end if;
    if zuviel > coalesce((p_stand->>'gold')::numeric,0) then
      if a.stand is not null then return json_build_object('fehler','gold','stand',a.stand,'nachricht',a.nachricht); end if;
      zuviel := coalesce((p_stand->>'gold')::numeric,0);
    end if;
    s := jsonb_set(p_stand, '{gold}', to_jsonb(coalesce((p_stand->>'gold')::bigint,0) - zuviel::bigint));
    mehr := rahmen;
  end if;
  rahmen := greatest(0, rahmen - greatest(0, mehr));
  if streng then
    -- Was uebrig bleibt, sammelt sich nicht an. Noch nicht abgeholte Belohnungen bleiben erhalten
    rahmen := least(rahmen, 2000 + 3*kf.beute(least(l,a.gebiete+plus+30),mine)
      + coalesce((select sum(e.gold) from kf.erfolg x join kf.erfolgsliste() e on e.k=x.k where x.spieler=i and not (s->'er' ? x.k)),0));
    xrahmen := least(xrahmen, 6*(12+2*least(l,a.gebiete+plus+30)));
  end if;
  ueb := a.uebernommen or (a.stand is null and (l > 1 or kf.summe(p_stand) > 6));
  update kf.spieler set stand=s, held_rahmen=xrahmen, gold_rahmen=rahmen, gold_am=now(), zuletzt=now(), gebiete=gebiete+plus, siege_frei=greatest(0,frei-plus), sterne=kf.sterne(p_stand, a.gebiete+plus), uebernommen=ueb, geb_tag=tag, geb_heute=heute+plus,
    klein_tag=case when streng then tag else klein_tag end, tuerme_heute=case when streng then tuerme+case when a.klein_tag=tag then a.tuerme_heute else 0 end else tuerme_heute end,
    turmzahl=case when a.stand is null then least(greatest(kf.ganz(p_stand,'tu')-1,0),30) else coalesce(a.turmzahl,0)+least(tuerme,greatest(kf.ganz(p_stand,'tu')-kf.ganz(a.stand,'tu'),0)) end,
    geb_am=case when plus>0 then now() else geb_am end where id=i;
  if heute+plus > 150 then perform kf.markieren(i,'vielegebiete'); end if;
  if l-1-a.gebiete-plus > 15 and not ueb then perform kf.markieren(i,'gebiete'); end if;
  if gekuerzt then return json_build_object('fehler','gold','stand',s); end if;
  if zuviel > 0 or hneu is not null then return json_strip_nulls(json_build_object('ok',true,'zuviel',nullif(zuviel::bigint,0),'hx',hneu)); end if;
  return json_build_object('ok',true);
end $function$;

CREATE OR REPLACE FUNCTION kf.alle_zuruecksetzen(p_zeit timestamp with time zone)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare d jsonb; t timestamptz; n int := 0; r record; fehl text := '';
begin
  select x.daten, x.am into d, t from (select daten, am from kf.stundensicherung union all select daten, am from kf.sicherung) x
    where x.am <= p_zeit order by x.am desc limit 1;
  if d is null then return 'Keine Sicherung vor diesem Zeitpunkt'; end if;
  perform kf.sichern_stunde();   -- der jetzige Stand bleibt erhalten, falls man es sich anders ueberlegt
  for r in select s.nick from kf.spieler s join jsonb_to_recordset(d->'spieler') as b(id bigint, stand jsonb) on b.id=s.id where b.stand is not null loop
    -- ein einzelner kaputter Spielstand darf die anderen nicht aufhalten
    begin n := n + kf.einspielen(d, r.nick); exception when others then fehl := fehl||' '||r.nick; end;
  end loop;
  return n||' Konten auf den Stand vom '||to_char(t at time zone 'Europe/Vienna','DD.MM.YYYY HH24:MI')||' zurückgesetzt, neuere Konten unverändert'||case when fehl<>'' then '. Nicht möglich bei:'||fehl else '' end;
end $function$;

CREATE OR REPLACE FUNCTION public.kf_angriffende(p_token text, p_id text, p_sieg boolean, p_sek integer, p_kills integer DEFAULT NULL::integer, p_boss integer DEFAULT NULL::integer, p_held integer DEFAULT NULL::integer, p_bogen integer DEFAULT NULL::integer)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint := kf.wer(p_token); a kf.angriff; d numeric;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  delete from kf.angriff where spieler=i and id::text=p_id returning * into a;
  if a.id is null then return json_build_object('fehler','unbekannt'); end if;
  d := extract(epoch from now()-a.start);
  if p_sek is null or p_sek < 0 or p_sek > d+3 then return json_build_object('fehler','zeit'); end if;
  if a.gebiet > 0 and p_sieg and (p_sek < 55 or d < 54) then return json_build_object('fehler','zeit'); end if;
  perform kf.gutschrift(i, a.gebiet, coalesce(p_sieg,false) and a.gebiet>0, least(p_sek,floor(d)::int));
  perform kf.mitzaehlen(i, a.gebiet, coalesce(p_sieg,false), least(p_sek,floor(d)::int), p_kills, p_boss, p_held, p_bogen);
  return json_build_object('ok',true);
end $function$;

CREATE OR REPLACE FUNCTION kf.gutschrift(p bigint, p_gebiet integer, p_sieg boolean, p_sek integer)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare a kf.spieler; l int; m int; g numeric; x numeric; neu boolean; t numeric := greatest(0, least(p_sek, 600));
begin
  select * into a from kf.spieler where id=p for update;
  l := coalesce((a.stand->>'L')::int,1); m := kf.stufe(coalesce(a.stand,'{}'::jsonb),'mine');
  if p_gebiet = 0 then
    g := (25*least(t,20) + 6*t)*(1+.1*(m-1)); x := t/8 + 3*least(t,20)/20;
  else
    neu := p_gebiet >= l; l := least(p_gebiet, l+20);
    if p_sieg then g := 1.1*case when neu then 1 else .5 end*kf.beute(l,m) + 3*(20+5*l); x := (12+2*l)*case when neu then 1 else .5 end + 1;
    else g := .6*kf.beute(l,m)*least(1.4, .1*least(t,10)/10+t/50)*case when neu then 1 else .5 end; x := ((4+l)*case when neu then 1 else .5 end + 1)*least(t,10)/10; end if;
  end if;
  update kf.spieler set gold_rahmen=coalesce(gold_rahmen,0)+g, held_rahmen=coalesce(held_rahmen,0)+x,
    siege_frei=case when p_sieg and p_gebiet > 0 then least(greatest(coalesce(siege_frei,0),30),coalesce(siege_frei,0)+1) else siege_frei end where id=p;
end $function$;

CREATE OR REPLACE FUNCTION kf.einspielen(d jsonb, p_nick text)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n int := 0; r kf.spieler; jetzt kf.spieler; neu jsonb;
begin
  for r in select x.* from jsonb_populate_recordset(null::kf.spieler, d->'spieler') x
    where (p_nick is null or lower(x.nick)=lower(p_nick)) and not exists(select 1 from kf.geloescht g where g.id=x.id) loop
    select * into jetzt from kf.spieler where id=r.id for update;
    if found and p_nick is null then continue; end if;
    -- hoehere rn: der wiederhergestellte Stand gewinnt gegen jede Kopie im Browser
    neu := coalesce(r.stand, jetzt.stand);
    neu := neu || jsonb_build_object('rn', least(9999, greatest(kf.ganz(coalesce(r.stand,'{}'::jsonb),'rn'), kf.ganz(coalesce(jetzt.stand,'{}'::jsonb),'rn'))+1), 'ts', floor(extract(epoch from now())*1000));
    -- schon erhaltene Belohnungen gibt es nach einer Ruecksetzung kein zweites Mal
    neu := neu || jsonb_build_object('er', kf.er_vereinen(neu->'er', (select jsonb_object_agg(e.k,1) from kf.erfolg e where e.spieler=r.id)));
    if jetzt.id is not null then
      update kf.spieler set stand=neu, rekord=r.rekord, rekord_am=r.rekord_am, gebiete=r.gebiete, sterne=r.sterne, geb_am=now(), gold_am=now(), gold_rahmen=0 where id=r.id;
    else
      if r.pw is null then continue; end if;
      r.stand := neu; r.gold_am := now(); r.gold_rahmen := 0;
      insert into kf.spieler overriding system value select r.* on conflict do nothing;
      if not found then continue; end if;
    end if;
    n := n+1;
    if jetzt.id is null then
      insert into kf.statistik select q.* from jsonb_populate_recordset(null::kf.statistik, coalesce(d->'statistik','[]'::jsonb)) q where q.spieler=r.id on conflict do nothing;
      insert into kf.erfolg select e.* from jsonb_populate_recordset(null::kf.erfolg, coalesce(d->'erfolg','[]'::jsonb)) e where e.spieler=r.id on conflict do nothing;
    end if;
    insert into kf.woche select w.* from jsonb_populate_recordset(null::kf.woche, coalesce(d->'woche','[]'::jsonb)) w where w.spieler=r.id on conflict do nothing;
    insert into kf.wochenpruefung select w.* from jsonb_populate_recordset(null::kf.wochenpruefung, coalesce(d->'pruefung','[]'::jsonb)) w where w.spieler=r.id on conflict do nothing;
  end loop;
  return n;
end $function$;

update kf.spieler s set gold_rahmen=least(gold_rahmen, 2000+3*kf.beute(least((stand->>'L')::int,gebiete+30),kf.stufe(stand,'mine'))), held_rahmen=least(held_rahmen,6*(12+2*least((stand->>'L')::int,gebiete+30)))
  where stand is not null and not exists(select 1 from kf.erfolg e where e.spieler=s.id and not (coalesce(s.stand->'er','{}'::jsonb) ? e.k));

-- ==================== 1.20.4: Datenauskunft, Nickname aendern, Protokoll ohne geloeschte Namen ====================
alter table kf.spieler add column if not exists nick_am timestamptz;
alter table kf.vw_protokoll add column if not exists ziel bigint;
create index if not exists vw_protokoll_ziel on kf.vw_protokoll(ziel);
update kf.vw_protokoll v set ziel=s.id from kf.spieler s where v.ziel is null and lower(v.betrifft)=lower(s.nick);
update kf.vw_protokoll set betrifft='Gelöschtes Konto', einzelheit='' where ziel is null and betrifft<>'' and betrifft !~ '^Meldung [0-9]+$';
-- Ein frueherer Nickname bleibt 30 Tage reserviert, damit sich niemand als der Spieler ausgibt
create table if not exists kf.altname(nick text primary key, spieler bigint not null references kf.spieler on delete cascade, bis timestamptz not null);
create index if not exists altname_spieler on kf.altname(spieler);
alter table kf.altname enable row level security;
revoke all on kf.altname from public, anon, authenticated;

-- Mit dem Konto verschwindet der Name auch aus dem Protokoll der Verwaltung
create or replace function kf.konto_weg() returns trigger language plpgsql set search_path='' as $$
begin update kf.vw_protokoll set betrifft='Gelöschtes Konto', einzelheit='', ziel=null where ziel=old.id; return old; end $$;
drop trigger if exists konto_weg on kf.spieler;
create trigger konto_weg before delete on kf.spieler for each row execute function kf.konto_weg();

create or replace function public.kf_umbenennen(p_token text, p_pw text, p_neu text) returns json language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); s kf.spieler;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  select * into s from kf.spieler where id=i for update;
  if p_neu is null or length(p_neu) > 16 or p_neu !~ '^[A-Za-z0-9ÄÖÜäöüß_-]{3,16}$' then return json_build_object('fehler','nick'); end if;
  if lower(p_neu) ~ '(admin|moderator|kronfeste|hitler|nazi|fuck|hure|fotze|nigg|wichs)' then return json_build_object('fehler','verboten'); end if;
  if s.gesperrt_bis > now() then return json_build_object('fehler','gesperrt'); end if;
  if s.pw <> extensions.crypt(left(coalesce(p_pw,''),72), s.pw) then
    update kf.spieler set fehlversuche = case when s.fehlversuche >= 9 then 0 else s.fehlversuche+1 end,
      gesperrt_bis = case when s.fehlversuche >= 9 then now()+interval '15 minutes' end where id=i;
    return json_build_object('fehler','pw'); end if;
  if lower(p_pw)=lower(p_neu) then return json_build_object('fehler','gleich'); end if;
  if p_neu = s.nick then return json_build_object('fehler','selbst'); end if;
  if s.nick_am > now()-interval '30 days' then return json_build_object('fehler','warten','ab',s.nick_am+interval '30 days'); end if;
  if exists(select 1 from kf.spieler where lower(nick)=lower(p_neu) and id<>i) or exists(select 1 from kf.altname where nick=lower(p_neu) and bis > now() and spieler<>i) then return json_build_object('fehler','vergeben'); end if;
  begin update kf.spieler set nick=p_neu, nick_am=now(), fehlversuche=0 where id=i;
  exception when unique_violation then return json_build_object('fehler','vergeben'); end;
  delete from kf.altname where nick=lower(p_neu);
  if lower(s.nick) <> lower(p_neu) then insert into kf.altname(nick,spieler,bis) values(lower(s.nick),i,now()+interval '30 days') on conflict(nick) do update set spieler=i, bis=excluded.bis; end if;
  update kf.vw_protokoll set betrifft=p_neu where ziel=i;
  update kf.vw_protokoll set wer=p_neu where wer=s.nick and exists(select 1 from kf.verwalter where spieler=i);
  return json_build_object('ok',true,'nick',p_neu);
end $$;

-- Auskunft und Datenuebertragbarkeit: alles, was zu einem Konto gespeichert ist. Passwort und Code liegen nur unlesbar vor
create or replace function public.kf_daten(p_token text) returns json language plpgsql stable security definer set search_path='' as $$
declare i bigint := kf.wer(p_token);
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  return json_build_object('erstellt_am',now(),
    'konto',(select to_jsonb(s)-'pw'-'code'-'stand' from kf.spieler s where id=i),
    'spielstand',(select stand from kf.spieler where id=i),
    'statistik',(select to_jsonb(q)-'spieler' from kf.statistik q where spieler=i),
    'erfolge',(select coalesce(json_agg(json_build_object('erfolg',k,'am',am) order by am),'[]'::json) from kf.erfolg where spieler=i),
    'wochenrekorde',(select coalesce(json_agg(to_jsonb(w)-'spieler' order by montag),'[]'::json) from kf.woche w where spieler=i),
    'wochenpruefungen',(select coalesce(json_agg(to_jsonb(w)-'spieler' order by montag),'[]'::json) from kf.wochenpruefung w where spieler=i),
    'tagesergebnisse',(select coalesce(json_agg(to_jsonb(t)-'spieler' order by tag,art),'[]'::json) from kf.tageswertung t where spieler=i),
    'tagessiege',(select coalesce(json_agg(json_build_object('tag',tag,'art',art) order by tag),'[]'::json) from kf.tagessieg where spieler=i),
    'duelle',(select coalesce(json_agg(json_build_object('code',d.code,'selbst_gestartet',d.spieler=i,'regel',d.ks,'erstellt',d.erstellt,'bis',d.bis,'wert',m.wert,'besiegt',m.neben,'versuche',m.versuche,'am',m.am) order by d.erstellt),'[]'::json) from kf.duellant m join kf.duell d on d.id=m.duell where m.spieler=i),
    'fehlermeldungen',(select coalesce(json_agg(json_build_object('am',am,'text',text,'technik',info,'erledigt',erledigt) order by am),'[]'::json) from kf.meldung where spieler=i),
    'schummelpruefung',(select coalesce(json_agg(to_jsonb(p)-'spieler'-'id' order by am),'[]'::json) from kf.protokoll p where spieler=i),
    'eintraege_der_verwaltung',(select coalesce(json_agg(json_build_object('am',am,'aktion',aktion,'einzelheit',einzelheit) order by am),'[]'::json) from kf.vw_protokoll where ziel=i),
    'laufende_schlacht',(select json_build_object('angriff',(select to_jsonb(a)-'spieler'-'id' from kf.angriff a where spieler=i),'belagerung',(select to_jsonb(l)-'spieler'-'id' from kf.lauf l where spieler=i))),
    'nachgereichte_schlachten',(select coalesce(json_agg(to_jsonb(n)-'spieler' order by tag),'[]'::json) from kf.nachtrag n where spieler=i),
    'fruehere_nicknames',(select coalesce(json_agg(json_build_object('nickname',nick,'reserviert_bis',bis)),'[]'::json) from kf.altname where spieler=i),
    'anmeldungen_gueltig_bis',(select coalesce(json_agg(bis order by bis),'[]'::json) from kf.sitzung where spieler=i));
end $$;
revoke execute on function public.kf_umbenennen(text,text,text), public.kf_daten(text), kf.konto_weg() from public;
grant execute on function public.kf_umbenennen(text,text,text), public.kf_daten(text) to anon, authenticated;
revoke all on function kf.konto_weg() from anon, authenticated;

CREATE OR REPLACE FUNCTION public.kf_registrieren(p_nick text, p_pw text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint;
begin
  if p_nick is null or length(p_nick) > 16 or p_nick !~ '^[A-Za-z0-9ÄÖÜäöüß_-]{3,16}$' then return json_build_object('fehler','nick'); end if;
  if lower(p_nick) ~ '(admin|moderator|kronfeste|hitler|nazi|fuck|hure|fotze|nigg|wichs)' then return json_build_object('fehler','verboten'); end if;
  if p_pw is null or length(p_pw) < 8 or octet_length(p_pw) > 72 or lower(p_pw)=lower(p_nick) then return json_build_object('fehler','passwort'); end if;
  if kf.zu_oft('neu',10) or (select count(*) from kf.spieler where erstellt > now()-interval '1 hour') >= 300
     or (select count(*) from kf.spieler) >= 20000 then return json_build_object('fehler','voll'); end if;
  if exists(select 1 from kf.spieler where lower(nick)=lower(p_nick)) or exists(select 1 from kf.altname where nick=lower(p_nick) and bis > now()) then return json_build_object('fehler','vergeben'); end if;
  insert into kf.spieler(nick,pw) values(p_nick, extensions.crypt(p_pw, extensions.gen_salt('bf',10)))
    on conflict do nothing returning id into i;
  if i is null then return json_build_object('fehler','vergeben'); end if;
  perform kf.merken('neu');
  return json_build_object('token',kf.neue_sitzung(i),'nick',p_nick,'code',kf.neuer_code(i));
end $function$;

CREATE OR REPLACE FUNCTION public.kf_laden(p_token text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint := kf.wer(p_token);
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  update kf.sitzung set bis=now()+interval '90 days' where hash=extensions.digest(p_token,'sha256');
  return (select json_build_object('stand',stand,'nachricht',nachricht,'nick',nick) from kf.spieler where id=i);
end $function$;

CREATE OR REPLACE FUNCTION kf.einspielen(d jsonb, p_nick text)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n int := 0; r kf.spieler; jetzt kf.spieler; neu jsonb;
begin
  for r in select x.* from jsonb_populate_recordset(null::kf.spieler, d->'spieler') x
    -- Nach einer Namensaenderung steht in der Sicherung noch der alte Name, deshalb zaehlt die Kontonummer
    where (p_nick is null or x.id=coalesce((select s.id from kf.spieler s where lower(s.nick)=lower(p_nick)), case when lower(x.nick)=lower(p_nick) then x.id end)) and not exists(select 1 from kf.geloescht g where g.id=x.id) loop
    select * into jetzt from kf.spieler where id=r.id for update;
    if found and p_nick is null then continue; end if;
    -- hoehere rn: der wiederhergestellte Stand gewinnt gegen jede Kopie im Browser
    neu := coalesce(r.stand, jetzt.stand);
    neu := neu || jsonb_build_object('rn', least(9999, greatest(kf.ganz(coalesce(r.stand,'{}'::jsonb),'rn'), kf.ganz(coalesce(jetzt.stand,'{}'::jsonb),'rn'))+1), 'ts', floor(extract(epoch from now())*1000));
    -- schon erhaltene Belohnungen gibt es nach einer Ruecksetzung kein zweites Mal
    neu := neu || jsonb_build_object('er', kf.er_vereinen(neu->'er', (select jsonb_object_agg(e.k,1) from kf.erfolg e where e.spieler=r.id)));
    if jetzt.id is not null then
      update kf.spieler set stand=neu, rekord=r.rekord, rekord_am=r.rekord_am, gebiete=r.gebiete, sterne=r.sterne, geb_am=now(), gold_am=now(), gold_rahmen=0 where id=r.id;
    else
      if r.pw is null then continue; end if;
      r.stand := neu; r.gold_am := now(); r.gold_rahmen := 0;
      insert into kf.spieler overriding system value select r.* on conflict do nothing;
      if not found then continue; end if;
    end if;
    n := n+1;
    if jetzt.id is null then
      insert into kf.statistik select q.* from jsonb_populate_recordset(null::kf.statistik, coalesce(d->'statistik','[]'::jsonb)) q where q.spieler=r.id on conflict do nothing;
      insert into kf.erfolg select e.* from jsonb_populate_recordset(null::kf.erfolg, coalesce(d->'erfolg','[]'::jsonb)) e where e.spieler=r.id on conflict do nothing;
    end if;
    insert into kf.woche select w.* from jsonb_populate_recordset(null::kf.woche, coalesce(d->'woche','[]'::jsonb)) w where w.spieler=r.id on conflict do nothing;
    insert into kf.wochenpruefung select w.* from jsonb_populate_recordset(null::kf.wochenpruefung, coalesce(d->'pruefung','[]'::jsonb)) w where w.spieler=r.id on conflict do nothing;
  end loop;
  return n;
end $function$;

CREATE OR REPLACE FUNCTION kf.aufraeumen()
 RETURNS void
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  delete from kf.versuch where zeit < now()-interval '1 hour';
  delete from kf.sitzung where bis < now();
  delete from kf.vw_sitzung where bis < now();
  delete from kf.nachtrag where tag < kf.heute()-7;
  delete from kf.meldung where am < now()-interval '6 months';
  delete from kf.protokoll where zuletzt < now()-interval '30 days';
  delete from kf.vw_protokoll where am < now()-interval '12 months';
  delete from kf.wochenpruefung w where montag < kf.montag(now())-56 and spieler is distinct from kf.wochensieger(w.montag);
  select kf.duelle_abrechnen();
  select kf.tagessiege_abrechnen();
  delete from kf.geloescht where am < now()-interval '15 days';
  delete from kf.altname where bis < now();
  insert into kf.geloescht(id) select id from kf.spieler where zuletzt < now()-interval '24 months' on conflict do nothing;
  delete from kf.spieler where zuletzt < now()-interval '24 months' $function$;

CREATE OR REPLACE FUNCTION public.kf_vwtun(p_token text, p_vw text, p_aktion text, p_ziel bigint, p_text text DEFAULT NULL::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint := kf.verwalter_wer(p_token,p_vw); n text; d jsonb; e text := ''; t timestamptz;
begin
  if i is null then return json_build_object('fehler','abgelaufen'); end if;
  if p_aktion = 'meldung' then
    update kf.meldung set erledigt = not erledigt where id=p_ziel returning case when erledigt then 'erledigt' else 'wieder offen' end into e;
    if not found then return json_build_object('fehler','unbekannt'); end if; n := 'Meldung '||p_ziel;
  else
    select nick into n from kf.spieler where id=p_ziel for update;
    if n is null then return json_build_object('fehler','unbekannt'); end if;
    if p_aktion = 'nachricht' then
      e := left(trim(coalesce(p_text,'')),400); update kf.spieler set nachricht=nullif(e,'') where id=p_ziel;
    elsif p_aktion = 'zurueck' then
      begin t := p_text::timestamptz; exception when others then return json_build_object('fehler','zeit'); end;
      select daten into d from (select am,daten from kf.stundensicherung union all select am,daten from kf.sicherung) x where abs(extract(epoch from x.am-t)) < 1 limit 1;
      if d is null then return json_build_object('fehler','zeit'); end if;
      if not exists(select 1 from jsonb_array_elements(d->'spieler') x where (x->>'id')::bigint=p_ziel and jsonb_typeof(x->'stand')='object') then return json_build_object('fehler','fehlt'); end if;
      perform kf.sichern_stunde(); perform kf.einspielen(d,n); e := to_char(t at time zone 'Europe/Vienna','DD.MM.YYYY HH24:MI');
    elsif p_aktion = 'rekord' then
      select rekord||' s' into e from kf.spieler where id=p_ziel;
      delete from kf.erfolg where spieler=p_ziel and k ~ '^r[0-9]'; delete from kf.woche where spieler=p_ziel; delete from kf.wochenpruefung where spieler=p_ziel and montag >= kf.montag(now())-7; update kf.spieler set rekord=0, rekord_am=null, stand=case when stand is null then null else jsonb_set(stand,'{best}','0') end where id=p_ziel;
    elsif p_aktion = 'markierung' then
      select auffaellig into e from kf.spieler where id=p_ziel; update kf.spieler set auffaellig='' where id=p_ziel;
    else return json_build_object('fehler','aktion'); end if;
  end if;
  insert into kf.vw_protokoll(wer,aktion,betrifft,einzelheit,ziel) select nick,p_aktion,n,coalesce(e,''),case when p_aktion<>'meldung' then p_ziel end from kf.spieler where id=i;
  return json_build_object('ok',true);
end $function$;



-- 1.20.6 Verwaltung: Protokoll der Fehlversuche, Hoechstdauer, Bindung an die Spielsitzung, zweiter Faktor
alter table kf.verwalter add column if not exists geheim bytea, add column if not exists neu_geheim bytea, add column if not exists notfall bytea, add column if not exists schritt bigint not null default 0;
delete from kf.vw_sitzung;
alter table kf.vw_sitzung add column if not exists beginn timestamptz not null default now(), add column if not exists spiel bytea;

create or replace function kf.totp(p_geheim bytea, p_schritt bigint) returns text language plpgsql immutable set search_path='' as $$
declare h bytea := extensions.hmac(decode(lpad(to_hex(p_schritt),16,'0'),'hex'), p_geheim, 'sha1'); o int := get_byte(h,19) & 15;
begin
  return lpad(((((get_byte(h,o) & 127)::bigint << 24) + (get_byte(h,o+1) << 16) + (get_byte(h,o+2) << 8) + get_byte(h,o+3)) % 1000000)::text,6,'0');
end $$;
create or replace function kf.base32(p bytea) returns text language sql immutable set search_path='' as $$
  select string_agg(substr('ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', substring(('x'||encode(p,'hex'))::bit(160) from j*5+1 for 5)::bit(5)::int+1, 1),'' order by j) from generate_series(0,31) j $$;

-- Jeder Code gilt nur einmal. Der Notfallcode schaltet den zweiten Faktor ab
create or replace function kf.vw_code(p_i bigint, p_code text) returns boolean language plpgsql set search_path='' as $$
declare v kf.verwalter; c text := upper(regexp_replace(left(coalesce(p_code,''),40),'[^0-9A-Za-z]','','g')); s bigint := floor(extract(epoch from now())/30)::bigint; k bigint;
begin
  select * into v from kf.verwalter where spieler=p_i for update;
  if v.geheim is null then return true; end if;
  if c ~ '^[0-9]{6}$' then
    for k in s-1..s+1 loop
      if k > v.schritt and kf.totp(v.geheim,k) = c then update kf.verwalter set schritt=k where spieler=p_i; return true; end if;
    end loop;
  elsif length(c)=20 and v.notfall = extensions.digest(c,'sha256') then
    update kf.verwalter set geheim=null, neu_geheim=null, notfall=null, schritt=0 where spieler=p_i;
    insert into kf.vw_protokoll(wer,aktion) select nick,'Notfallcode benutzt' from kf.spieler where id=p_i;
    return true;
  end if;
  return false;
end $$;
create or replace function kf.vw_fehler(p_i bigint, p_art text) returns void language plpgsql set search_path='' as $$
declare f int;
begin
  update kf.verwalter set fehlversuche=case when fehlversuche>=4 then 0 else fehlversuche+1 end, gesperrt_bis=case when fehlversuche>=4 then now()+interval '15 minutes' end where spieler=p_i returning fehlversuche into f;
  insert into kf.vw_protokoll(wer,aktion,einzelheit) select nick,p_art,case when f=0 then 'Danach 15 Minuten gesperrt' else '' end from kf.spieler where id=p_i;
  if f=0 then delete from kf.vw_sitzung where spieler=p_i; end if;
end $$;

drop function if exists public.kf_verwaltung(text,text,boolean);
create or replace function public.kf_verwaltung(p_token text, p_pw text, p_neu boolean default false, p_code text default null) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); v kf.verwalter; t text; erst boolean := false; davor timestamptz; fehl int;
begin
  if i is null then return json_build_object('fehler','anmelden'); end if;
  select * into v from kf.verwalter where spieler=i for update;
  if v.spieler is null then
    insert into kf.vw_protokoll(wer,aktion,betrifft,ziel) select '','Fremder Versuch',nick,i from kf.spieler where id=i and not exists(select 1 from kf.vw_protokoll where ziel=i and aktion='Fremder Versuch' and am > now()-interval '1 day');
    return json_build_object('fehler','verboten');
  end if;
  if v.gesperrt_bis > now() then return json_build_object('fehler','gesperrt'); end if;
  if v.pw is null then
    if not coalesce(p_neu,false) then return json_build_object('fehler','einrichten'); end if;
    if p_pw is null or length(p_pw) < 12 or octet_length(p_pw) > 72 or (select pw from kf.spieler where id=i) = extensions.crypt(p_pw,(select pw from kf.spieler where id=i)) then return json_build_object('fehler','schwach'); end if;
    erst := true;
  elsif p_pw is null or octet_length(p_pw) > 72 or v.pw <> extensions.crypt(p_pw, v.pw) then
    perform kf.vw_fehler(i,'Falsches Passwort'); return json_build_object('fehler','falsch');
  end if;
  if v.geheim is not null then
    if coalesce(trim(p_code),'') = '' then return json_build_object('fehler','code'); end if;
    if not kf.vw_code(i,p_code) then perform kf.vw_fehler(i,'Falscher Code'); return json_build_object('fehler','codefalsch'); end if;
  end if;
  update kf.verwalter set fehlversuche=0, gesperrt_bis=null, pw=case when erst then extensions.crypt(p_pw, extensions.gen_salt('bf',11)) else pw end where spieler=i;
  select max(am) into davor from kf.vw_protokoll where aktion='Anmeldung';
  select count(*) into fehl from kf.vw_protokoll where aktion in('Falsches Passwort','Falscher Code','Fremder Versuch') and am > coalesce(davor,'-infinity');
  t := encode(extensions.gen_random_bytes(32),'hex');
  delete from kf.vw_sitzung where spieler=i;
  insert into kf.vw_sitzung(hash,spieler,bis,spiel) values(extensions.digest(t,'sha256'), i, now()+interval '20 minutes', extensions.digest(p_token,'sha256'));
  insert into kf.vw_protokoll(wer,aktion) select nick,'Anmeldung' from kf.spieler where id=i;
  return json_build_object('vw',t,'davor',davor,'fehl',fehl);
end $$;

-- Gueltig nur mit genau der Spielsitzung, in der sie begonnen wurde: 20 Minuten ab der letzten Nutzung, hoechstens 8 Stunden
create or replace function kf.verwalter_wer(p_token text, p_vw text) returns bigint language plpgsql set search_path='' as $$
declare i bigint;
begin
  update kf.vw_sitzung set bis=least(now()+interval '20 minutes', beginn+interval '8 hours') where hash=extensions.digest(coalesce(p_vw,''),'sha256') and bis > now() and spiel=extensions.digest(coalesce(p_token,''),'sha256') and spieler=kf.wer(p_token) returning spieler into i;
  return i;
end $$;

create or replace function kf.vw_schliessen() returns trigger language plpgsql security definer set search_path='' as $$
begin delete from kf.vw_sitzung where spieler=new.id; return null; end $$;
drop trigger if exists vw_schliessen on kf.spieler;
create trigger vw_schliessen after update of pw on kf.spieler for each row when (old.pw is distinct from new.pw) execute function kf.vw_schliessen();

create or replace function public.kf_vwfaktor(p_token text, p_vw text, p_aktion text, p_code text default null) returns json
language plpgsql security definer set search_path='' as $$
declare i bigint := kf.verwalter_wer(p_token,p_vw); v kf.verwalter; s bigint := floor(extract(epoch from now())/30)::bigint; k bigint; g bytea; n text;
begin
  if i is null then return json_build_object('fehler','abgelaufen'); end if;
  select * into v from kf.verwalter where spieler=i for update;
  if p_aktion = 'start' and v.geheim is null then
    g := extensions.gen_random_bytes(20); update kf.verwalter set neu_geheim=g where spieler=i;
    return json_build_object('geheim',kf.base32(g));
  elsif p_aktion = 'an' and v.geheim is null and v.neu_geheim is not null then
    for k in s-1..s+1 loop
      if kf.totp(v.neu_geheim,k) = regexp_replace(left(coalesce(p_code,''),20),'\s','','g') then
        n := upper(encode(extensions.gen_random_bytes(10),'hex'));
        update kf.verwalter set geheim=neu_geheim, neu_geheim=null, schritt=k, notfall=extensions.digest(n,'sha256') where spieler=i;
        insert into kf.vw_protokoll(wer,aktion) select nick,'Zweiter Faktor eingeschaltet' from kf.spieler where id=i;
        return json_build_object('ok',true,'notfall',regexp_replace(n,'(.{5})(?=.)','\1-','g'));
      end if;
    end loop;
    return json_build_object('fehler','codefalsch');
  elsif p_aktion = 'aus' and v.geheim is not null then
    if not kf.vw_code(i,p_code) then perform kf.vw_fehler(i,'Falscher Code'); return json_build_object('fehler','codefalsch'); end if;
    update kf.verwalter set geheim=null, neu_geheim=null, notfall=null, schritt=0, fehlversuche=0 where spieler=i;
    insert into kf.vw_protokoll(wer,aktion) select nick,'Zweiter Faktor ausgeschaltet' from kf.spieler where id=i;
    return json_build_object('ok',true);
  end if;
  return json_build_object('fehler','aktion');
end $$;

do $do$
declare d text; a text;
begin
  d := pg_get_functiondef('public.kf_vwdaten(text,text)'::regprocedure);
  a := $x$'aussen',(select zuletzt from kf.zugang),$x$;
  if position('''faktor''' in d) = 0 then
    if (length(d)-length(replace(d,a,''))) <> length(a) then raise exception 'vwdaten passt nicht'; end if;
    execute replace(d,a,a||$x$ 'faktor',(select v.geheim is not null from kf.verwalter v join kf.vw_sitzung s on s.spieler=v.spieler where s.hash=extensions.digest(p_vw,'sha256')),$x$);
  end if;
  d := pg_get_functiondef('public.kf_vwtun(text,text,text,bigint,text)'::regprocedure);
  a := $x$begin t := p_text::timestamptz; exception$x$;
  if position('isfinite' in d) = 0 then
    if (length(d)-length(replace(d,a,''))) <> length(a) then raise exception 'vwtun passt nicht'; end if;
    execute replace(d,a,$x$begin t := p_text::timestamptz; if not isfinite(t) then return json_build_object('fehler','zeit'); end if; exception$x$);
  end if;
end $do$;

revoke execute on function public.kf_verwaltung(text,text,boolean,text), public.kf_vwfaktor(text,text,text,text) from public;
grant execute on function public.kf_verwaltung(text,text,boolean,text), public.kf_vwfaktor(text,text,text,text) to anon, authenticated;
revoke all on function kf.totp(bytea,bigint), kf.base32(bytea), kf.vw_code(bigint,text), kf.vw_fehler(bigint,text), kf.vw_schliessen(), kf.verwalter_wer(text,text) from public, anon, authenticated;

-- ---------- 1.21.0 ---------- Sterne je Turm, Turmerfolge, kleine Geheimnisse
alter table kf.spieler add column if not exists turm3 int, add column if not exists geheim_tag date, add column if not exists geheim text[];

-- Tuerme mit drei Sternen. Die Ziffern in ti zaehlen nur, wenn sie zur Summe aller Sterne passen. Aus der Summe allein folgt eine Mindestzahl
create or replace function kf.turm3(s jsonb) returns int language sql immutable set search_path='' as $$
  with x as (select case when coalesce(s->>'ti','') ~ '^[0-3]+$' then left(s->>'ti', kf.ganz(s,'tu')) else '' end t, kf.ganz(s,'tz') z, greatest(0,kf.ganz(s,'tu')-1)+case when kf.ganz(s,'tb')>0 then 1 else 0 end n),
    y as (select *, length(t)-length(replace(t,'3','')) d, length(t)-length(replace(t,'2','')) e, length(t)-length(replace(t,'1','')) f from x)
  select greatest(0, least(z,3*n)-2*n, case when 3*d+2*e+f<=z then d else 0 end)::int from y $$;
revoke all on function kf.turm3(jsonb) from public, anon, authenticated;
update kf.spieler set turm3=least(coalesce(turmzahl,0),kf.turm3(stand)) where turm3 is null and stand is not null;

create or replace function kf.erfolgsliste() returns table(nr int, k text, ziel int, gold int) language sql immutable set search_path='' as $$
  values (1,'g10',10,200),(2,'g25',25,500),(3,'g50',50,1000),(4,'g100',100,2000),(5,'g200',200,3000),
    (6,'s20',20,500),(7,'s50',50,1000),(8,'s100',100,2000),(9,'r120',120,300),(10,'r180',180,800),(11,'r220',220,2000),
    (12,'bogen',20,1000),(13,'t10',10,300),(14,'ts10',10,500),(15,'ts50',50,1500),(16,'t100',100,2000),(17,'d1',1,300),(18,'d10',10,1500),(19,'tag1',1,500),(20,'woche1',1,1000),
    (21,'k10',10000,300),(22,'k100',100000,2000),(23,'b100',100,500),(24,'sl100',100,500),(25,'burg10',10,800),(26,'held20',20,1500) $$;

create or replace function kf.erfolgswerte(p bigint) returns table(k text, wert bigint) language sql stable set search_path='' as $$
  with s as (select * from kf.spieler where id=p), t as (select * from kf.statistik where spieler=p),
    voll as (select count(*) n from s, jsonb_each_text(case when jsonb_typeof(s.stand->'st')='object' then s.stand->'st' else '{}'::jsonb end) x where x.value='7' and case when x.key ~ '^[0-9]{1,4}$' then x.key::int between 1 and s.gebiete else false end),
    hx as (select coalesce(max(case when x ~ '^[0-9]{1,8}$' then x::bigint else 0 end),0) n from s, jsonb_array_elements_text(case when jsonb_typeof(s.stand->'hx')='array' then s.stand->'hx' else '[]'::jsonb end) x)
  select l.k, case
    when l.k ~ '^g[0-9]' then (select gebiete from s) when l.k ~ '^s[0-9]' then (select n from voll) when l.k ~ '^r[0-9]' then (select rekord from s)
    when l.k='bogen' then (select bogen from t) when l.k ~ '^t[0-9]' then (select turmzahl from s) when l.k ~ '^ts[0-9]' then (select turm3 from s) when l.k ~ '^d[0-9]' then (select duellsiege from s)
    when l.k='tag1' then (select count(*) from kf.tagessieg where spieler=p)
    when l.k='woche1' then (select count(*) from kf.wochenpruefung w where w.spieler=p and w.montag<kf.montag(now()) and w.wert is not null and kf.wochensieger(w.montag)=p)
    when l.k ~ '^k[0-9]' then (select gegner from t) when l.k='b100' then (select bosse from t) when l.k='sl100' then (select angriffe+belagerungen from t)
    when l.k='burg10' then (select kf.stufe(coalesce(stand,'{}'::jsonb),'burg') from s)
    when l.k='held20' then (select floor((1+sqrt(1+n/5.0))/2)::bigint from hx) end::bigint
  from kf.erfolgsliste() l $$;

CREATE OR REPLACE FUNCTION public.kf_speichern(p_token text, p_stand jsonb)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint := kf.wer(p_token); l int; a kf.spieler; plus int; al int; tag date := (now() at time zone 'Europe/Vienna')::date; heute int; ueb boolean;
  mine int; n int := 0; lg int; rate numeric; ruhe numeric; sek numeric; rahmen numeric; mehr numeric; zuviel numeric := 0; s jsonb; gekuerzt boolean := false; roh jsonb := p_stand; xneu numeric; xrahmen numeric := 0; hneu jsonb; streng boolean := kf.streng(); tuerme int := 0; klein boolean := false; frei int; geh text[] := '{}'; gneu text[] := '{}'; tz_neu int;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_stand is null or jsonb_typeof(p_stand)<>'object' or length(p_stand::text) > 120000
     or coalesce(p_stand->>'L','') !~ '^[0-9]{1,4}$' or coalesce(p_stand->>'gold','0') !~ '^[0-9]{1,10}$'
     or jsonb_typeof(coalesce(p_stand->'b','{}'::jsonb))<>'object' then return json_build_object('fehler','stand'); end if;
  if exists(select 1 from jsonb_each_text(coalesce(p_stand->'b','{}'::jsonb)) x where coalesce(x.value,'') !~ '^[0-9]{1,3}$') then return json_build_object('fehler','stand'); end if;
  if not kf.helden_ok(p_stand) then return json_build_object('fehler','stand'); end if;
  delete from kf.versuch where zeit < now()-interval '1 hour';
  select * into a from kf.spieler where id=i for update;
  if length(p_stand::text) > 8000 + 12*least(9999, a.gebiete+60) then return json_build_object('fehler','stand'); end if;
  if a.stand is not null and kf.ganz(p_stand,'rn') <> kf.ganz(a.stand,'rn') then
    return json_build_object('fehler','gold','stand',a.stand,'nachricht',a.nachricht);
  end if;
  if a.stand is null then
    p_stand := kf.gast_pruefen(p_stand); gekuerzt := p_stand is distinct from roh;
    if gekuerzt then
      perform kf.markieren(i,'gast');
      perform kf.notieren(i, 'gast', kf.vermoegen(roh)-kf.vermoegen(p_stand), kf.gast_rahmen((p_stand->>'L')::int, kf.stufe(p_stand,'mine')), (roh->>'L')::int);
    end if;
  end if;
  p_stand := (p_stand-'er') || jsonb_build_object('L',greatest(1,(p_stand->>'L')::int),'rn',kf.ganz(coalesce(a.stand,'{}'::jsonb),'rn'),'er', kf.er_vereinen(a.stand->'er', case when a.stand is null then null else p_stand->'er' end));
  -- Sterne je Turm: nur Ziffern, und eine alte Fassung des Spiels darf sie nicht verlieren
  if coalesce(p_stand->>'ti','') !~ '^[0-3]*$' or length(p_stand->>'ti') > 3000 then p_stand := p_stand || '{"ti":""}'::jsonb; end if;
  if not p_stand ? 'ti' and coalesce(a.stand->>'ti','') <> '' then p_stand := p_stand || jsonb_build_object('ti',a.stand->>'ti'); end if;
  s := p_stand;
  l := (p_stand->>'L')::int;
  heute := case when a.geb_tag = tag then a.geb_heute else 0 end;
  -- Gebiete zaehlen nur mit bestaetigten Siegen. Ein uebernommener Gast bringt seine bisherigen mit
  frei := case when a.stand is null then least(greatest(l-1,0),100) else coalesce(a.siege_frei,0) end;
  plus := greatest(0, least(l-1-a.gebiete, floor(extract(epoch from now()-a.geb_am)/50)::int, 5, 250-heute, case when streng then frei end));
  if a.stand is not null then
    al := (a.stand->>'L')::int;
    if l < al or (l = al and kf.summe(p_stand) < kf.summe(a.stand)) then return json_build_object('fehler','veraltet'); end if;
    mine := least(kf.stufe(p_stand,'mine'), kf.stufe(a.stand,'mine')+3);
    lg := least(l, a.gebiete+plus+30);
    if plus > 0 then n := greatest(plus, least(l-al, floor(extract(epoch from now()-a.geb_am)/50)::int)); end if;
    rate := .4*kf.beute(lg,mine)/50;                 -- Wiederholungen, Belagerung, Aufgaben, je Sekunde
    ruhe := (mine + .3*lg)/60;                       -- Mine und Sterne, je Sekunde
    sek := greatest(0, extract(epoch from now()-coalesce(a.gold_am, now()-interval '5 minutes')));
    rahmen := least(900*rate + 28800*ruhe, coalesce(a.gold_rahmen,0) + sek*rate + least(sek,28800)*ruhe);
    rahmen := rahmen + n*kf.beute(lg,mine);
    if streng then
      -- Gold gibt es nur fuer bestaetigte Schlachten, dazu Mine, Heldentuerme und einmal am Tag die Aufgaben
      tuerme := greatest(0, least(greatest(ceil((kf.ganz(p_stand,'tz')-kf.ganz(a.stand,'tz'))/3.0)::int, kf.ganz(p_stand,'tu')-kf.ganz(a.stand,'tu')),
        floor(sek/15)::int+1, 60-case when a.klein_tag=tag then a.tuerme_heute else 0 end));
      klein := a.klein_tag is distinct from tag;
      rahmen := least(60*kf.beute(lg,mine)+28800*ruhe, coalesce(a.gold_rahmen, 5*kf.beute(lg,mine)) + least(sek,28800)*ruhe)
        + tuerme*1.5*(50+14*lg) + case when klein then 1.5*(3*(50+12*lg)+100+20*lg) else 0 end;
      -- Kleine Geheimnisse in der Burg: jedes hoechstens einmal am Tag
      geh := case when a.geheim_tag=tag then coalesce(a.geheim,'{}') else '{}' end;
      if p_stand->'ei'->>'d' = tag::text and jsonb_typeof(p_stand->'ei'->'k')='array' then
        gneu := array(select x from unnest(array['drache','mond','sonne','katze']) x where p_stand->'ei'->'k' ? x and not x = any(geh));
        rahmen := rahmen + coalesce(array_length(gneu,1),0)*(30+6*lg);
      end if;
    end if;
    mehr := kf.vermoegen(p_stand) - kf.vermoegen(a.stand);
  else
    mine := kf.stufe(p_stand,'mine'); rate := 0;
    rahmen := kf.gast_rahmen(l, mine);
    mehr := kf.vermoegen(p_stand);
  end if;
  -- Heldenerfahrung waechst hoechstens so schnell, wie das Spiel sie hergibt
  xneu := kf.helden_plus(case when a.stand is null then '{}'::jsonb else a.stand end, p_stand);
  if a.stand is null then xrahmen := 500 + 2*(12*least(l,101) + least(l,101)*(least(l,101)+1));
  elsif streng then xrahmen := least(60*(12+2*lg), coalesce(a.held_rahmen, 10*(12+2*lg))) + tuerme*(6+lg/2.0) + case when klein then 12+lg else 0 end;
  else xrahmen := least(1800*(12+2*lg)/30.0, coalesce(a.held_rahmen, 600*(12+2*lg)/30.0) + sek*(12+2*lg)/30.0) + n*(12+2*lg); end if;
  if xneu > xrahmen + 20 then
    perform kf.notieren(i, 'helden', xneu-xrahmen, xrahmen, l);
    if xneu > 2*xrahmen + 2000 then perform kf.markieren(i,'helden'); end if;
    hneu := kf.helden_kuerzen(case when a.stand is null then '{}'::jsonb else a.stand end, p_stand, xrahmen/xneu);
    p_stand := jsonb_set(p_stand,'{hx}',hneu); s := p_stand; xneu := xrahmen;
  end if;
  xrahmen := greatest(0, xrahmen - xneu);
  if mehr > rahmen + 500 then
    zuviel := ceil(mehr - rahmen);
    perform kf.notieren(i, case when zuviel > coalesce((p_stand->>'gold')::numeric,0) and a.stand is not null then 'abgelehnt' else 'gestrichen' end, zuviel, rahmen, l);
    if zuviel > 900*rate + 5000 then perform kf.markieren(i,'gold'); end if;
    if zuviel > coalesce((p_stand->>'gold')::numeric,0) then
      if a.stand is not null then return json_build_object('fehler','gold','stand',a.stand,'nachricht',a.nachricht); end if;
      zuviel := coalesce((p_stand->>'gold')::numeric,0);
    end if;
    s := jsonb_set(p_stand, '{gold}', to_jsonb(coalesce((p_stand->>'gold')::bigint,0) - zuviel::bigint));
    mehr := rahmen;
  end if;
  rahmen := greatest(0, rahmen - greatest(0, mehr));
  if streng then
    -- Was uebrig bleibt, sammelt sich nicht an. Noch nicht abgeholte Belohnungen bleiben erhalten
    rahmen := least(rahmen, 2000 + 3*kf.beute(least(l,a.gebiete+plus+30),mine)
      + coalesce((select sum(e.gold) from kf.erfolg x join kf.erfolgsliste() e on e.k=x.k where x.spieler=i and not (s->'er' ? x.k)),0));
    xrahmen := least(xrahmen, 6*(12+2*least(l,a.gebiete+plus+30)));
  end if;
  ueb := a.uebernommen or (a.stand is null and (l > 1 or kf.summe(p_stand) > 6));
  tz_neu := case when a.stand is null then least(greatest(kf.ganz(p_stand,'tu')-1,0),30) else coalesce(a.turmzahl,0)+least(tuerme,greatest(kf.ganz(p_stand,'tu')-kf.ganz(a.stand,'tu'),0)) end;
  update kf.spieler set stand=s, held_rahmen=xrahmen, gold_rahmen=rahmen, gold_am=now(), zuletzt=now(), gebiete=gebiete+plus, siege_frei=greatest(0,frei-plus), sterne=kf.sterne(p_stand, a.gebiete+plus), uebernommen=ueb, geb_tag=tag, geb_heute=heute+plus,
    klein_tag=case when streng then tag else klein_tag end, tuerme_heute=case when streng then tuerme+case when a.klein_tag=tag then a.tuerme_heute else 0 end else tuerme_heute end,
    turmzahl=tz_neu, turm3=least(tz_neu, greatest(coalesce(a.turm3,0), least(kf.turm3(p_stand), coalesce(a.turm3,0)+case when a.stand is null then 30 else floor(sek/15)::int+1 end))),
    geheim_tag=case when streng then tag else geheim_tag end, geheim=case when streng then geh||gneu else geheim end,
    geb_am=case when plus>0 then now() else geb_am end where id=i;
  if heute+plus > 150 then perform kf.markieren(i,'vielegebiete'); end if;
  if l-1-a.gebiete-plus > 15 and not ueb then perform kf.markieren(i,'gebiete'); end if;
  if gekuerzt then return json_build_object('fehler','gold','stand',s); end if;
  if zuviel > 0 or hneu is not null then return json_strip_nulls(json_build_object('ok',true,'zuviel',nullif(zuviel::bigint,0),'hx',hneu)); end if;
  return json_build_object('ok',true);
end $function$;

-- 1.22.1 Turm des Tages mit Versuchen und Spielzeit, geteilte Plaetze, Ankuendigungen, Dank im Changelog, Easter Eggs
alter table kf.tageswertung add column if not exists beste int, add column if not exists dauer int;
alter table kf.meldung add column if not exists dank boolean not null default false;
create table if not exists kf.dank(version text not null, spieler bigint not null references kf.spieler on delete cascade, am timestamptz not null default now(), primary key(version,spieler));
create index if not exists dank_spieler on kf.dank(spieler);
create table if not exists kf.ankuendigung(id bigint generated always as identity primary key, titel text not null, text text not null, ab timestamptz, bis timestamptz,
  wichtig boolean not null default false, entwurf boolean not null default true, erstellt timestamptz not null default now(), geaendert timestamptz not null default now());
alter table kf.dank enable row level security; alter table kf.ankuendigung enable row level security;
revoke all on kf.dank, kf.ankuendigung from public, anon, authenticated;
-- Ein geteilter erster Platz zaehlt fuer alle, die ihn haben
alter table kf.tagessieg drop constraint if exists tagessieg_pkey;
create unique index if not exists tagessieg_einmal on kf.tagessieg(tag,art,spieler);

-- Reihung eines Tages. Turm: Zuege, Kraft, Versuche, Spielzeit, bei voelligem Gleichstand geteilter Platz (neue Regel ab 3.1.2027)
create or replace function kf.tagesrang(p_tag date, p_art text) returns table(spieler bigint, platz int) language sql stable set search_path='' as $$
  select t.spieler, (rank() over(order by case when p_art='turm' then t.wert else -t.wert end, t.neben desc,
      case when r.neu then coalesce(t.beste,9999) end, case when r.neu then coalesce(t.dauer,999999) end, case when not r.neu then t.am end, case when not r.neu then t.spieler end))::int
    from kf.tageswertung t, (select p_art='turm' and p_tag > date '2027-01-02' neu) r where t.tag=p_tag and t.art=p_art and t.wert is not null $$;
create or replace function kf.tagesplatz(i bigint, p_art text) returns integer language sql stable set search_path='' as $$
  select platz from kf.tagesrang(kf.heute(),p_art) where spieler=i $$;
create or replace function kf.tagessiege_abrechnen() returns void language sql set search_path='' as $$
  insert into kf.tagessieg(tag,art,spieler) select x.tag, x.art, r.spieler
    from (select t.tag, t.art from kf.tageswertung t where t.tag<kf.heute() and t.wert is not null and not exists(select 1 from kf.tagessieg y where y.tag=t.tag and y.art=t.art)
      group by t.tag, t.art having count(*) >= 2) x, lateral kf.tagesrang(x.tag,x.art) r where r.platz=1 on conflict do nothing $$;
revoke all on function kf.tagesrang(date,text) from public, anon, authenticated;

-- Jeder Neubeginn im Turm des Tages zaehlt als Versuch, auch nach Neuladen oder auf einem anderen Geraet
create or replace function public.kf_turmversuch(p_token text, p_tag date) returns json language plpgsql security definer set search_path='' as $$
declare i bigint := kf.wer(p_token); n int;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_tag is distinct from kf.heute() then return json_build_object('fehler','vorbei'); end if;
  insert into kf.tageswertung as w(spieler,tag,art,versuche) values(i,p_tag,'turm',1)
    on conflict(spieler,tag,art) do update set versuche=least(w.versuche+1,999) returning versuche into n;
  return json_build_object('versuch',n);
end $$;
drop function if exists public.kf_turm(text,date,integer[]);
CREATE OR REPLACE FUNCTION public.kf_turm(p_token text, p_tag date, p_zuege integer[], p_versuche integer DEFAULT NULL::integer, p_sek integer DEFAULT NULL::integer)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint := kf.wer(p_token); t jsonb; p bigint; da boolean[] := array_fill(false, array[18]); c int; a text; v int; schl int := 0; oben boolean := false; n int := coalesce(array_length(p_zuege,1),0); alt kf.tageswertung; vs int; dau int;
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  if p_tag is distinct from kf.heute() then return json_build_object('fehler','vorbei'); end if;
  if n < 1 or n > 18 or array_ndims(p_zuege) <> 1 or array_lower(p_zuege,1) <> 1 then return json_build_object('fehler','zug'); end if;
  t := kf.tagesturm(); p := (t->>'p')::int;
  foreach c in array p_zuege loop
    if c is null or c < 0 or c > 17 or da[c+1] then return json_build_object('fehler','zug'); end if;
    if not (c < 3 or (c%3>0 and da[c]) or (c%3<2 and da[c+2]) or da[c-2] or (c < 15 and da[c+4])) then return json_build_object('fehler','zug'); end if;
    a := t->'r'->c->>0; v := (t->'r'->c->>1)::int;
    if a='g' then if p <= v then return json_build_object('fehler','zug'); end if; p := p+v;
    elsif a='t' then p := p+v; elsif a='x' then p := p*2;
    elsif a='f' then if p <= v then return json_build_object('fehler','zug'); end if; p := p-v;
    elsif a='k' then schl := schl+1;
    elsif a='c' then if schl < 1 then return json_build_object('fehler','zug'); end if; schl := schl-1; p := p+v; end if;
    da[c+1] := true; oben := oben or c >= 15;
  end loop;
  if not oben or p <= (t->>'boss')::int then return json_build_object('fehler','zug'); end if;
  -- Versuche zaehlt der Server mit. Die Spielzeit misst das Geraet, sie muss zur Zahl der Zuege passen
  insert into kf.tageswertung(spieler,tag,art) values(i,kf.heute(),'turm') on conflict do nothing;
  select * into alt from kf.tageswertung where spieler=i and tag=kf.heute() and art='turm' for update;
  if p_versuche is not null then vs := greatest(1, alt.versuche, least(p_versuche,999)); end if;
  if p_sek is not null then dau := greatest(ceil(n/5.0)::int, least(p_sek,86400)); end if;
  update kf.tageswertung w set wert=n+1, neben=p, beste=vs, dauer=dau, versuche=greatest(w.versuche,coalesce(vs,0)), am=case when w.wert=n+1 and w.neben=p then w.am else now() end
    where w.spieler=i and w.tag=kf.heute() and w.art='turm' and (w.wert is null or n+1 < w.wert or (n+1 = w.wert and p > w.neben)
      or (n+1 = w.wert and p = w.neben and (coalesce(vs,9999),coalesce(dau,999999)) < (coalesce(w.beste,9999),coalesce(w.dauer,999999))));
  return json_build_object('ok',true,'neu',found,'platz',kf.tagesplatz(i,'turm'));
end $function$;
CREATE OR REPLACE FUNCTION public.kf_tag(p_token text DEFAULT NULL::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint := kf.wer(p_token);
begin
  return json_build_object('tag',kf.heute(),'turm',kf.tagesturm(),
    'meine',(select json_object_agg(art, json_build_object('wert',wert,'neben',neben,'versuche',versuche,'beste',beste,'dauer',dauer)) from kf.tageswertung where spieler=i and tag=kf.heute()),
    'gestern',(select json_object_agg(g.art, case when g.n > 3 then array_to_string(g.w[1:2],', ')||' und '||(g.n-2)||' weitere' when g.n > 1 then array_to_string(g.w[1:g.n-1],', ')||' und '||g.w[g.n] else g.w[1] end)
      from (select a.art, count(*)::int n, array_agg(s.nick order by lower(s.nick)) w from unnest(array['turm','schlacht']) a(art), lateral kf.tagesrang(kf.heute()-1,a.art) r join kf.spieler s on s.id=r.spieler where r.platz=1 group by a.art) g));
end $function$;
CREATE OR REPLACE FUNCTION public.kf_rangliste(p_token text DEFAULT NULL::text, p_art text DEFAULT 'gesamt'::text)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint := kf.wer(p_token); mo date := kf.montag(now()); kr bigint := kf.wochensieger(kf.montag(now())-7);
begin
  if p_art = 'pruefung' then
    return (with r as (select s.nick, s.gebiete, s.sterne, t.wert, t.neben, t.spieler=i is true ich, t.spieler=kr is true krone, row_number() over(order by t.wert desc, t.neben desc, t.am, t.spieler) platz
        from kf.wochenpruefung t join kf.spieler s on s.id=t.spieler where t.montag=mo and t.wert is not null)
      select json_build_object('regel',kf.wochenregel(mo),'liste',coalesce(json_agg(json_build_object('platz',platz,'nick',nick,'wert',wert,'neben',neben,'gebiete',gebiete,'sterne',sterne,'ich',ich,'krone',krone) order by platz),'[]'::json)) from r where platz<=100 or ich);
  end if;
  if p_art in ('turm','schlacht') then
    return (with r as (select s.nick, s.gebiete, s.sterne, t.wert, t.neben, t.spieler=i is true ich, t.spieler=kr is true krone, case when p_art='turm' then t.beste end beste, case when p_art='turm' then t.dauer end dauer, q.platz
        from kf.tagesrang(kf.heute(),p_art) q join kf.tageswertung t on t.spieler=q.spieler join kf.spieler s on s.id=t.spieler where t.tag=kf.heute() and t.art=p_art and t.wert is not null)
      select json_build_object('liste',coalesce(json_agg(json_build_object('platz',platz,'nick',nick,'wert',wert,'neben',neben,'versuche',beste,'dauer',dauer,'gebiete',gebiete,'sterne',sterne,'ich',ich,'krone',krone) order by platz, lower(nick)),'[]'::json)) from r where platz<=100 or ich);
  end if;
  return (with r as (
    select id,nick,rekord,gebiete,sterne,row_number() over(order by rekord desc, rekord_am nulls last, gebiete desc, sterne desc, id) platz
      from kf.spieler where p_art is distinct from 'woche' and (rekord>0 or gebiete>0)
    union all
    select s.id,s.nick,w.rekord,s.gebiete,s.sterne,row_number() over(order by w.rekord desc, w.am, s.id)
      from kf.woche w join kf.spieler s on s.id=w.spieler where p_art='woche' and w.montag=kf.montag(now()))
  select json_build_object('liste',coalesce(json_agg(json_build_object('platz',platz,'nick',nick,'rekord',rekord,'gebiete',gebiete,'sterne',sterne,'ich',id is not distinct from i,'krone',(kr is not null and id=kr)) order by platz),'[]'::json))
  from r where platz<=100 or id is not distinct from i);
end $function$;
CREATE OR REPLACE FUNCTION public.kf_karte(p_nick text)
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((select json_build_object('nick',s.nick,'rekord',s.rekord,'gebiete',s.gebiete,'sterne',s.sterne,
      'b',(select json_object_agg(k, kf.stufe(s.stand,k)) from unnest(array['burg','kas','schm','sch','mine','held']) k),
      'siege',(select count(*) from kf.wochenpruefung w where w.spieler=s.id and w.montag<kf.montag(now()) and w.wert is not null and kf.wochensieger(w.montag)=s.id),
      'duelle',coalesce(s.duellsiege,0),
      'eier',(select count(*) from unnest(array['drache','mond','sonne','katze','bull']) k where jsonb_typeof(s.stand->'eg')='array' and s.stand->'eg' ? k),
      'turm',coalesce(s.turmzahl,0),'tage',(select count(*) from kf.tagessieg t where t.spieler=s.id),'erfolge',(select count(*) from kf.erfolg e where e.spieler=s.id),
      'abzeichen',(select coalesce(json_agg(z.k),'[]'::json) from (select e.k from kf.erfolg e left join kf.statistik q on q.spieler=e.spieler where e.spieler=s.id and (coalesce(q.lieblinge,'{}'::text[])='{}'::text[] or e.k=any(q.lieblinge)) order by e.am desc, (select l.nr from kf.erfolgsliste() l where l.k=e.k) desc limit 3) z),
      'held',coalesce((select (h.nr-1)::int from jsonb_array_elements_text(case when jsonb_typeof(s.stand->'hx')='array' then s.stand->'hx' else '[]'::jsonb end) with ordinality h(x,nr)
        where h.x ~ '^[0-9]{1,8}$' and h.x::int > 0 and h.nr <= 4 order by h.x::int desc, h.nr limit 1),-1))
    from kf.spieler s where lower(s.nick)=lower(p_nick) and (s.rekord>0 or s.gebiete>0)), json_build_object('fehler','unbekannt')) $function$;
drop function if exists public.kf_melden(text,text,text);
CREATE OR REPLACE FUNCTION public.kf_melden(p_token text, p_text text, p_info text, p_dank boolean DEFAULT false)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t text;
begin
  if length(coalesce(p_text,'')) > 1000 or length(coalesce(p_info,'')) > 800 then return json_build_object('fehler','text'); end if;
  t := trim(regexp_replace(coalesce(p_text,''),'[\x01-\x09\x0b-\x1f\x7f]',' ','g'));
  if length(t) < 10 then return json_build_object('fehler','text'); end if;
  if kf.zu_oft('meldung',5) or (select count(*) from kf.meldung where am > now()-interval '1 day') >= 200
     or (select count(*) from kf.meldung) >= 5000 then return json_build_object('fehler','oft'); end if;
  perform kf.merken('meldung');
  insert into kf.meldung(spieler,text,info,dank) values(kf.wer(p_token), t, regexp_replace(coalesce(p_info,''),'[\x01-\x1f\x7f]',' ','g'), coalesce(p_dank,false) and kf.wer(p_token) is not null);
  return json_build_object('ok',true);
end $function$;
CREATE OR REPLACE FUNCTION public.kf_vwtun(p_token text, p_vw text, p_aktion text, p_ziel bigint, p_text text DEFAULT NULL::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint := kf.verwalter_wer(p_token,p_vw); n text; d jsonb; e text := ''; t timestamptz; w kf.ankuendigung; z bigint;
begin
  if i is null then return json_build_object('fehler','abgelaufen'); end if;
  if p_aktion = 'meldung' then
    update kf.meldung set erledigt = not erledigt where id=p_ziel returning case when erledigt then 'erledigt' else 'wieder offen' end into e;
    if not found then return json_build_object('fehler','unbekannt'); end if; n := 'Meldung '||p_ziel;
  elsif p_aktion = 'ankuendigung' then
    -- Zeiten gelten immer in Wiener Zeit. Ohne Beginn erscheint sie sofort, ohne Ende bleibt sie haengen
    begin
      d := p_text::jsonb; w.titel := trim(regexp_replace(coalesce(d->>'titel',''),'[\x01-\x1f\x7f]',' ','g')); w.text := trim(regexp_replace(coalesce(d->>'text',''),'[\x01-\x09\x0b-\x1f\x7f]',' ','g'));
      w.ab := nullif(d->>'ab','')::timestamp at time zone 'Europe/Vienna'; w.bis := nullif(d->>'bis','')::timestamp at time zone 'Europe/Vienna';
      w.wichtig := coalesce((d->>'wichtig')::boolean,false); w.entwurf := coalesce((d->>'entwurf')::boolean,true);
    exception when others then return json_build_object('fehler','eingabe'); end;
    if not w.entwurf then w.ab := coalesce(w.ab,now()); end if;
    if length(w.titel) not between 3 and 80 or length(w.text) not between 10 and 1200 then return json_build_object('fehler','laenge'); end if;
    if not isfinite(coalesce(w.ab,now())) or not isfinite(coalesce(w.bis,now())) or w.bis <= coalesce(w.ab,now()) or (not w.entwurf and w.bis <= now()) then return json_build_object('fehler','zeitraum'); end if;
    if coalesce(p_ziel,0) = 0 then
      if (select count(*) from kf.ankuendigung) >= 100 then return json_build_object('fehler','zuviele'); end if;
      insert into kf.ankuendigung(titel,text,ab,bis,wichtig,entwurf) values(w.titel,w.text,w.ab,w.bis,w.wichtig,w.entwurf);
    else
      update kf.ankuendigung set titel=w.titel, text=w.text, ab=w.ab, bis=w.bis, wichtig=w.wichtig, entwurf=w.entwurf, geaendert=now() where id=p_ziel;
      if not found then return json_build_object('fehler','unbekannt'); end if;
    end if;
    n := w.titel; e := case when w.entwurf then 'Entwurf' when w.ab > now() then 'geplant ab '||to_char(w.ab at time zone 'Europe/Vienna','DD.MM.YYYY HH24:MI') else 'online' end;
  elsif p_aktion = 'ankweg' then
    delete from kf.ankuendigung where id=p_ziel returning titel into n; if not found then return json_build_object('fehler','unbekannt'); end if; e := 'gelöscht';
  elsif p_aktion = 'dank' then
    -- Nur mit Einverstaendnis. Ohne Version wird der Dank wieder entfernt
    select m.spieler, s.nick into z, n from kf.meldung m join kf.spieler s on s.id=m.spieler where m.id=p_ziel and m.dank;
    if z is null then return json_build_object('fehler','unbekannt'); end if;
    if coalesce(p_text,'') = '' then delete from kf.dank where spieler=z; e := 'entfernt';
    elsif p_text !~ '^[0-9]{1,2}[.][0-9]{1,3}[.][0-9]{1,3}$' then return json_build_object('fehler','version');
    else insert into kf.dank(version,spieler) values(p_text,z) on conflict do nothing; e := 'Version '||p_text; end if;
  else
    select nick into n from kf.spieler where id=p_ziel for update;
    if n is null then return json_build_object('fehler','unbekannt'); end if;
    if p_aktion = 'nachricht' then
      e := left(trim(coalesce(p_text,'')),400); update kf.spieler set nachricht=nullif(e,'') where id=p_ziel;
    elsif p_aktion = 'zurueck' then
      begin t := p_text::timestamptz; if not isfinite(t) then return json_build_object('fehler','zeit'); end if; exception when others then return json_build_object('fehler','zeit'); end;
      select daten into d from (select am,daten from kf.stundensicherung union all select am,daten from kf.sicherung) x where abs(extract(epoch from x.am-t)) < 1 limit 1;
      if d is null then return json_build_object('fehler','zeit'); end if;
      if not exists(select 1 from jsonb_array_elements(d->'spieler') x where (x->>'id')::bigint=p_ziel and jsonb_typeof(x->'stand')='object') then return json_build_object('fehler','fehlt'); end if;
      perform kf.sichern_stunde(); perform kf.einspielen(d,n); e := to_char(t at time zone 'Europe/Vienna','DD.MM.YYYY HH24:MI');
    elsif p_aktion = 'rekord' then
      select rekord||' s' into e from kf.spieler where id=p_ziel;
      delete from kf.erfolg where spieler=p_ziel and k ~ '^r[0-9]'; delete from kf.woche where spieler=p_ziel; delete from kf.wochenpruefung where spieler=p_ziel and montag >= kf.montag(now())-7; update kf.spieler set rekord=0, rekord_am=null, stand=case when stand is null then null else jsonb_set(stand,'{best}','0') end where id=p_ziel;
    elsif p_aktion = 'markierung' then
      select auffaellig into e from kf.spieler where id=p_ziel; update kf.spieler set auffaellig='' where id=p_ziel;
    else return json_build_object('fehler','aktion'); end if;
  end if;
  insert into kf.vw_protokoll(wer,aktion,betrifft,einzelheit,ziel) select nick,p_aktion,n,coalesce(e,''),case when p_aktion='dank' then z when p_aktion not in ('meldung','ankuendigung','ankweg') then p_ziel end from kf.spieler where id=i;
  return json_build_object('ok',true);
end $function$;
CREATE OR REPLACE FUNCTION public.kf_vwdaten(p_token text, p_vw text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if kf.verwalter_wer(p_token,p_vw) is null then return json_build_object('fehler','abgelaufen'); end if;
  return json_build_object('jetzt',now(),
    'spieler',(select coalesce(json_agg(json_build_object('id',id,'nick',nick,'gebiete',gebiete,'sterne',sterne,'rekord',rekord,'rekord_am',rekord_am,'gold',case when stand->>'gold' ~ '^[0-9]{1,10}$' then (stand->>'gold')::bigint else 0 end,
      'burg',case when stand is null then null else (select json_object_agg(k,kf.stufe(stand,k)) from unnest(array['burg','kas','schm','sch','mine','held']) k) end,
      'markiert',auffaellig,'nachricht',nachricht,'heute',case when geb_tag=kf.heute() then geb_heute else 0 end,'erstellt',erstellt,'zuletzt',zuletzt) order by zuletzt desc),'[]'::json) from (select * from kf.spieler order by zuletzt desc limit 500) s),
    'anzahl',(select count(*) from kf.spieler),
    'protokoll',(select coalesce(json_agg(json_build_object('nick',s.nick,'am',p.am,'art',p.art,'anzahl',p.anzahl,'betrag',p.betrag,'moeglich',p.moeglich,'gebiet',p.gebiet) order by p.am desc),'[]'::json) from (select * from kf.protokoll order by am desc limit 100) p join kf.spieler s on s.id=p.spieler),
    'meldungen',(select coalesce(json_agg(json_build_object('id',m.id,'am',m.am,'nick',s.nick,'text',m.text,'info',m.info,'erledigt',m.erledigt,'dank',m.dank,'danke',(select string_agg(k.version,', ') from kf.dank k where m.dank and k.spieler=m.spieler)) order by m.erledigt, m.am desc),'[]'::json) from (select * from kf.meldung order by erledigt, am desc limit 100) m left join kf.spieler s on s.id=m.spieler),
    'sicherungen',(select coalesce(json_agg(json_build_object('art',art,'am',am,'spieler',spieler) order by am desc),'[]'::json) from (select 'stunde' art, am, spieler from kf.stundensicherung union all select 'nacht', am, spieler from kf.sicherung) x),
    'aushang',(select coalesce(json_agg(json_build_object('id',id,'titel',titel,'text',text,'wichtig',wichtig,'entwurf',entwurf,'ab',to_char(ab at time zone 'Europe/Vienna','YYYY-MM-DD"T"HH24:MI'),'bis',to_char(bis at time zone 'Europe/Vienna','YYYY-MM-DD"T"HH24:MI'),
      'lage',case when entwurf then 'entwurf' when bis <= now() then 'vorbei' when ab > now() then 'geplant' else 'online' end) order by coalesce(ab,geaendert) desc, id desc),'[]'::json) from kf.ankuendigung),
    'aussen',(select zuletzt from kf.zugang), 'faktor',(select v.geheim is not null from kf.verwalter v join kf.vw_sitzung s on s.spieler=v.spieler where s.hash=extensions.digest(p_vw,'sha256')), 'streng',(select ab from kf.schalter where name='schlachten'),
    'groesse',pg_database_size(current_database()),
    'verlauf',(select coalesce(json_agg(json_build_object('am',am,'wer',wer,'aktion',aktion,'betrifft',betrifft,'einzelheit',einzelheit) order by id desc),'[]'::json) from (select * from kf.vw_protokoll order by id desc limit 50) v));
end $function$;
CREATE OR REPLACE FUNCTION public.kf_daten(p_token text)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i bigint := kf.wer(p_token);
begin
  if i is null then return json_build_object('fehler','sitzung'); end if;
  return json_build_object('erstellt_am',now(),
    'konto',(select to_jsonb(s)-'pw'-'code'-'stand' from kf.spieler s where id=i),
    'spielstand',(select stand from kf.spieler where id=i),
    'statistik',(select to_jsonb(q)-'spieler' from kf.statistik q where spieler=i),
    'erfolge',(select coalesce(json_agg(json_build_object('erfolg',k,'am',am) order by am),'[]'::json) from kf.erfolg where spieler=i),
    'wochenrekorde',(select coalesce(json_agg(to_jsonb(w)-'spieler' order by montag),'[]'::json) from kf.woche w where spieler=i),
    'wochenpruefungen',(select coalesce(json_agg(to_jsonb(w)-'spieler' order by montag),'[]'::json) from kf.wochenpruefung w where spieler=i),
    'tagesergebnisse',(select coalesce(json_agg(to_jsonb(t)-'spieler' order by tag,art),'[]'::json) from kf.tageswertung t where spieler=i),
    'tagessiege',(select coalesce(json_agg(json_build_object('tag',tag,'art',art) order by tag),'[]'::json) from kf.tagessieg where spieler=i),
    'duelle',(select coalesce(json_agg(json_build_object('code',d.code,'selbst_gestartet',d.spieler=i,'regel',d.ks,'erstellt',d.erstellt,'bis',d.bis,'wert',m.wert,'besiegt',m.neben,'versuche',m.versuche,'am',m.am) order by d.erstellt),'[]'::json) from kf.duellant m join kf.duell d on d.id=m.duell where m.spieler=i),
    'fehlermeldungen',(select coalesce(json_agg(json_build_object('am',am,'text',text,'technik',info,'erledigt',erledigt,'nickname_im_changelog_erlaubt',dank) order by am),'[]'::json) from kf.meldung where spieler=i),
    'dank_im_changelog',(select coalesce(json_agg(json_build_object('version',version,'am',am) order by am),'[]'::json) from kf.dank where spieler=i),
    'schummelpruefung',(select coalesce(json_agg(to_jsonb(p)-'spieler'-'id' order by am),'[]'::json) from kf.protokoll p where spieler=i),
    'eintraege_der_verwaltung',(select coalesce(json_agg(json_build_object('am',am,'aktion',aktion,'einzelheit',einzelheit) order by am),'[]'::json) from kf.vw_protokoll where ziel=i),
    'laufende_schlacht',(select json_build_object('angriff',(select to_jsonb(a)-'spieler'-'id' from kf.angriff a where spieler=i),'belagerung',(select to_jsonb(l)-'spieler'-'id' from kf.lauf l where spieler=i))),
    'nachgereichte_schlachten',(select coalesce(json_agg(to_jsonb(n)-'spieler' order by tag),'[]'::json) from kf.nachtrag n where spieler=i),
    'fruehere_nicknames',(select coalesce(json_agg(json_build_object('nickname',nick,'reserviert_bis',bis)),'[]'::json) from kf.altname where spieler=i),
    'anmeldungen_gueltig_bis',(select coalesce(json_agg(bis order by bis),'[]'::json) from kf.sitzung where spieler=i));
end $function$;
CREATE OR REPLACE FUNCTION kf.aufraeumen()
 RETURNS void
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  delete from kf.versuch where zeit < now()-interval '1 hour';
  delete from kf.sitzung where bis < now();
  delete from kf.vw_sitzung where bis < now();
  delete from kf.nachtrag where tag < kf.heute()-7;
  delete from kf.meldung where am < now()-interval '6 months';
  delete from kf.protokoll where zuletzt < now()-interval '30 days';
  delete from kf.vw_protokoll where am < now()-interval '12 months';
  delete from kf.dank where am < now()-interval '12 months';
  delete from kf.ankuendigung where bis < now()-interval '12 months';
  delete from kf.wochenpruefung w where montag < kf.montag(now())-56 and spieler is distinct from kf.wochensieger(w.montag);
  select kf.duelle_abrechnen();
  select kf.tagessiege_abrechnen();
  delete from kf.geloescht where am < now()-interval '15 days';
  delete from kf.altname where bis < now();
  insert into kf.geloescht(id) select id from kf.spieler where zuletzt < now()-interval '24 months' on conflict do nothing;
  delete from kf.spieler where zuletzt < now()-interval '24 months' $function$;
-- Was gerade auf der Tafel haengt. Entwuerfe und geplante Ankuendigungen bleiben unsichtbar
create or replace function public.kf_aushang() returns json language sql stable security definer set search_path='' as $$
  select coalesce(json_agg(json_build_object('id',id,'titel',titel,'text',text,'wichtig',wichtig,'am',to_char(ab at time zone 'Europe/Vienna','FMDD.FMMM.YYYY')) order by ab desc, id desc),'[]'::json)
    from (select * from kf.ankuendigung where not entwurf and ab <= now() and (bis is null or bis > now()) order by ab desc limit 20) a $$;
create or replace function public.kf_dank() returns json language sql stable security definer set search_path='' as $$
  select coalesce(json_object_agg(version,namen),'{}'::json) from (select d.version, json_agg(s.nick order by d.am, s.nick) namen from kf.dank d join kf.spieler s on s.id=d.spieler where d.am > now()-interval '12 months' group by d.version) x $$;
revoke execute on function public.kf_turm(text,date,integer[],integer,integer), public.kf_turmversuch(text,date), public.kf_melden(text,text,text,boolean), public.kf_aushang(), public.kf_dank() from public;
grant execute on function public.kf_turm(text,date,integer[],integer,integer), public.kf_turmversuch(text,date), public.kf_melden(text,text,text,boolean), public.kf_aushang(), public.kf_dank() to anon, authenticated;
insert into kf.dank(version,spieler) select v, s.id from kf.spieler s, unnest(array['1.12.1','1.14.1','1.15.0']) v where lower(s.nick)='grizzly' on conflict do nothing;
