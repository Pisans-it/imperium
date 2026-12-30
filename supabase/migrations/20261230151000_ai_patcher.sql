create or replace function imperium.phone(op text, arg jsonb) returns jsonb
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
 if jsonb_typeof(cmd) is distinct from 'object' or length(cmd::text)> (case when kind='ai' then 16000 else 3500 end )
   or coalesce(kind,'') not in ('run','answer','stop','ai') then raise exception 'Comando non valido'; end if;
 if kind='ai' then
   if cmd->>'revision' is null or cmd->>'revision' is distinct from d.snapshot#>>'{ai,revision}'
     or coalesce(cmd#>>'{action,op}','') not in ('settings','inspect','restore','demo','ask','skip','apply','save')
     or (cmd#>>'{action,op}' in ('ask','skip','apply','save') and
       (cmd#>>'{action,id}' is null or cmd#>>'{action,id}' is distinct from d.snapshot#>>'{ai,pending,id}'))
   then raise exception 'Proposta AI non valida'; end if;
 elsif kind='run' then
   if coalesce(cmd->>'task','') not in ('units','bells','pending','levels','test','check','batch','enea','access','link')
    or d.snapshot->>'status' in ('running','select','stopping') then raise exception 'Operazione non consentita'; end if;
   if cmd->>'task'='link' and (d.snapshot#>>'{ai,enabled}' is distinct from 'true'
      or length(cmd->>'value')>600 or coalesce(cmd->>'value','') !~ '^https://app[.]alatin[.]it/(verba-conserta|versione|versioni|versiones|traduzione|traduzioni)/[a-zA-Z0-9_-]+(/[a-zA-Z0-9_-]+){0,4}/?$')
   then raise exception 'Link non ammesso'; end if;
   if cmd->>'task'='access' and (
      d.snapshot->>'accessKey' is null or jsonb_typeof(cmd->'value') is distinct from 'string'
      or cmd - 'value' <> '{"op":"run","task":"access"}'::jsonb
      or (cmd->>'value') !~ '^[A-Za-z0-9+/]{128,}[.][A-Za-z0-9+/]{16}[.][A-Za-z0-9+/]{40,}={0,2}$'
      or length(split_part(cmd->>'value','.',1))<>512
   ) then raise exception 'Accesso non disponibile'; end if;
 elsif kind='answer' then
   if d.snapshot->>'status' is distinct from 'select' or d.snapshot->'question' is distinct from cmd->'question'
     or jsonb_typeof(cmd->'chosen') is distinct from 'array' then raise exception 'Selezione scaduta'; end if;
 elsif coalesce(d.snapshot->>'status','') not in ('running','select') or cmd->'id' is distinct from d.snapshot->'id'
   then raise exception 'Operazione scaduta'; end if;
 update imperium.devices set pending=cmd, seq=seq+1, expires=now()+interval '20 seconds', sid=s
 where id=d.id and owner=u;
 return 'true';
end $$;
