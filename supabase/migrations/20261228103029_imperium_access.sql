create schema imperium;
revoke all on schema imperium from public, anon, authenticated;
grant usage on schema imperium to anon, authenticated;

create table imperium.requests (
  owner uuid primary key references auth.users on delete cascade,
  fingerprint bytea unique not null, sid uuid not null,
  created timestamptz not null default now(), attempts int not null default 1,
  since timestamptz not null default now(), consumed boolean not null default false
);
create table imperium.devices (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users on delete cascade,
  name text not null, secret_hash bytea unique not null,
  seen timestamptz, boot uuid, snapshot jsonb not null default '{}',
  seq bigint not null default 0, pending jsonb, expires timestamptz, sid uuid,
  history jsonb not null default '[]'
);
create index devices_owner on imperium.devices(owner);
alter table imperium.requests enable row level security;
alter table imperium.devices enable row level security;
revoke all on all tables in schema imperium from public,anon,authenticated;

create function imperium.active_session(u uuid, s uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists (select 1 from auth.sessions a join auth.users b on b.id=a.user_id
 join auth.mfa_factors f on f.user_id=b.id and f.id=a.factor_id
 where a.id=s and a.user_id=u and a.aal='aal2' and b.email_confirmed_at is not null
 and f.status='verified' and f.factor_type='totp' and (a.not_after is null or a.not_after>now())
 and (b.banned_until is null or b.banned_until<now()))
$$;

create function imperium.phone(op text, arg jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); s uuid:=(auth.jwt()->>'session_id')::uuid;
 d imperium.devices; reply jsonb; cmd jsonb:=arg->'command'; kind text:=cmd->>'op';
begin
 if auth.jwt()->>'aal' is distinct from 'aal2' or not imperium.active_session(u,s)
 then raise exception 'Richiesta autenticazione a due fattori'; end if;
 if op='list' then
   select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'seen',seen,
     'online',coalesce(seen>now()-interval '30 seconds',false),'seq',seq,
     'busy',coalesce(expires>now(),false),'snapshot',snapshot,'history',history) order by name,id),'[]')
   into reply from imperium.devices where owner=u;
   return reply;
 elsif op='pair' then
   if coalesce(arg->>'code','') !~ '^[0-9A-F]{20}$' then raise exception 'Codice non valido'; end if;
   if (select count(*) from imperium.devices where owner=u)>=10 then raise exception 'Limite di dispositivi'; end if;
   insert into imperium.requests as r(owner,fingerprint,sid)
   values(u,sha256(convert_to(arg->>'code','UTF8')),s)
   on conflict(owner) do update set fingerprint=excluded.fingerprint, sid=s, consumed=false, created=now(),
    attempts=case when r.since<now()-interval '5 minutes' then 1 else r.attempts+1 end,
    since=case when r.since<now()-interval '5 minutes' then now() else r.since end
    where (r.attempts<5 or r.since<now()-interval '5 minutes') and
     (not r.consumed or r.fingerprint<>excluded.fingerprint);
   if not found then raise exception 'Tentativi esauriti o codice già usato'; end if;
   return 'true';
 elsif op='block' then
   delete from imperium.requests where owner=u;
   delete from imperium.devices where owner=u;
   return 'true';
 end if;
 select * into d from imperium.devices where owner=u and id=(arg->>'id')::uuid for update;
 if not found then raise exception 'Dispositivo non disponibile'; end if;
 if op='revoke' then
   delete from imperium.devices where id=d.id and owner=u;
   return 'true';
 end if;
 if op is distinct from 'send' or d.seen is null or d.seen<=now()-interval '30 seconds'
 or d.expires>now() or d.seq is distinct from (arg->>'seq')::bigint then
   raise exception 'PC offline o stato cambiato'; end if;
 if jsonb_typeof(cmd) is distinct from 'object' or length(cmd::text)>3500
   or coalesce(kind,'') not in ('run','answer','stop') then raise exception 'Comando non valido'; end if;
 if kind='run' then
   if coalesce(cmd->>'task','') not in ('units','bells','pending','levels','test','check','batch','enea')
    or d.snapshot->>'status' in ('running','select','stopping') then raise exception 'Operazione non consentita'; end if;
 elsif kind='answer' then
   if d.snapshot->>'status' is distinct from 'select' or d.snapshot->'question' is distinct from cmd->'question'
     or jsonb_typeof(cmd->'chosen') is distinct from 'array' then raise exception 'Selezione scaduta'; end if;
 elsif coalesce(d.snapshot->>'status','') not in ('running','select') or cmd->'id' is distinct from d.snapshot->'id'
   then raise exception 'Operazione scaduta'; end if;
 update imperium.devices set pending=cmd, seq=seq+1, expires=now()+interval '20 seconds', sid=s
 where id=d.id and owner=u;
 return 'true';
end $$;

create function imperium.computer(op text, arg jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 r imperium.requests; d imperium.devices; addr text;
 digest bytea:=sha256(convert_to(arg->>'token','UTF8'));
 response jsonb:='{}'; snap jsonb:=arg->'snapshot'; run_id uuid:=(arg->>'boot')::uuid;
begin
 if op in ('lookup','approve') then
   if coalesce(arg->>'code','') !~ '^[0-9A-F]{20}$' then return 'null'; end if;
   select * into r from imperium.requests where fingerprint=sha256(convert_to(arg->>'code','UTF8'))
    and not consumed and created>now()-interval '5 minutes' for update;
   if not found or not imperium.active_session(r.owner,r.sid) then return 'null'; end if;
   select email into addr from auth.users where id=r.owner;
   if op='lookup' then return jsonb_build_object('email',addr,'owner',r.owner); end if;
   if (arg->>'owner')::uuid is distinct from r.owner or arg->>'email' is distinct from addr
     or coalesce(arg->>'token','') !~ '^[a-f0-9]{64}$' then raise exception 'Associazione non valida'; end if;
   update imperium.requests set consumed=true where owner=r.owner;
   insert into imperium.devices(owner,name,secret_hash) values(r.owner,left(coalesce(arg->>'name','PC'),40),digest);
   return 'true';
 end if;
 if coalesce(arg->>'token','') !~ '^[a-f0-9]{64}$' or run_id is null then return 'null'; end if;
 select * into d from imperium.devices where secret_hash=digest for update;
 if not found then return 'null'; end if;
 if op='open' then
   update imperium.devices set boot=run_id,pending=null,expires=null,seq=seq+1,seen=now(),snapshot='{"status":"idle"}' where id=d.id;
   return 'true';
 end if;
 if d.boot is distinct from run_id then return 'null'; end if;
 if op='close' then
   update imperium.devices set seen=null,boot=null,pending=null,expires=null where id=d.id;
   return 'true';
 end if;
 if op is distinct from 'sync' or length(snap::text)>60000 or jsonb_typeof(snap) is distinct from 'object'
   then raise exception 'Stato non valido'; end if;
 if d.expires>now() and imperium.active_session(d.owner,d.sid) then
   response=jsonb_build_object('command',d.pending,'seq',d.seq,'ttl',extract(epoch from d.expires-now()));
 end if;
 if snap->>'status' in ('done','error','stopped') and snap->'end' is distinct from d.snapshot->'end' then
   d.history=jsonb_build_array(jsonb_build_object('task',snap->'task','status',snap->'status','at',now()))||d.history;
   if jsonb_array_length(d.history)>10 then d.history=d.history-10; end if;
 end if;
 update imperium.devices set pending=null,expires=null,sid=null,seen=now(),snapshot=snap,history=d.history where id=d.id;
 return response;
end $$;

revoke all on all functions in schema imperium from public,anon,authenticated;
grant execute on function imperium.phone(text,jsonb) to authenticated;
grant execute on function imperium.computer(text,jsonb) to anon;
create function public.imperium_phone(op text,arg jsonb) returns jsonb
 language sql security invoker set search_path='' as $$select imperium.phone(op,arg)$$;
create function public.imperium_pc(op text,arg jsonb) returns jsonb
 language sql security invoker set search_path='' as $$select imperium.computer(op,arg)$$;
revoke all on function public.imperium_phone(text,jsonb), public.imperium_pc(text,jsonb) from public,anon,authenticated;
grant execute on function public.imperium_phone(text,jsonb) to authenticated;
grant execute on function public.imperium_pc(text,jsonb) to anon;
