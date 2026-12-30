import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'

test('Isolamento, MFA, pairing, scadenze, revoca e consegna singola',async t=>{
 const db=new PGlite()
 t.after(()=>db.close())
 await db.exec(`
 create role anon; create role authenticated;
 create schema auth;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,banned_until timestamptz);
 create table auth.sessions(id uuid primary key,user_id uuid,factor_id uuid,aal text,not_after timestamptz);
 create table auth.mfa_factors(id uuid,user_id uuid,status text,factor_type text);
 create function auth.jwt() returns jsonb language sql as $$select current_setting('fake.jwt',true)::jsonb$$;
 create function auth.uid() returns uuid language sql as $$select (auth.jwt()->>'sub')::uuid$$;`)
 await db.exec(readFileSync('supabase/migrations/20261228103029_imperium_access.sql','utf8'))
 await db.exec(readFileSync('supabase/migrations/20261228212020_phone_access.sql','utf8'))
 const users=[crypto.randomUUID(),crypto.randomUUID()]
 for(const u of users)await db.exec(`insert into auth.users values ('${u}','test@example.invalid',now(),null);
 insert into auth.sessions values ('${u}','${u}','${u}','aal2',null);
 insert into auth.mfa_factors values ('${u}','${u}','verified','totp')`)
 await db.exec(readFileSync('supabase/migrations/20261230151000_ai_patcher.sql','utf8'))
 async function role(user,aal='aal2'){
  await db.exec('reset role')
  await db.query("select set_config('fake.jwt',$1,false)",[JSON.stringify({sub:user,session_id:user,aal})])
  await db.exec(user?'set role authenticated':'set role anon')
 }
 const rpc=async (type,op,arg={})=>(await db.query('select public.imperium_'+type+'($1,$2::jsonb) as result',[op,JSON.stringify(arg)])).rows[0].result
 const phone=(...args)=>rpc('phone',...args)
 const token='ab'.repeat(32),boot=crypto.randomUUID(),code='AB'.repeat(10)
 const pc=(op,arg={})=>rpc('pc',op,{token,boot,...arg})
 await role(null)
 await assert.rejects(phone('list'),/permission denied/)
 await role(users[0],'aal1')
 await assert.rejects(phone('pair',{code}),/fattori/)
 await role(users[0])
 await assert.rejects(db.exec('select * from imperium.devices'),/permission denied/)
 await phone('pair',{code})
 await role(null)
 const request=await pc('lookup',{code})
 assert.equal(request.owner,users[0])
 assert.equal(await pc('lookup',{code:'FF'.repeat(10)}),null)
 await db.exec("reset role; update imperium.requests set created=now()-interval '6 minutes'")
 await role(null);assert.equal(await pc('lookup',{code}),null)
 await role(users[0]);await phone('pair',{code})
 await role(null)
 assert.equal(await pc('approve',{code,...request}),true)
 assert.equal(await pc('approve',{code,...request}),null)
 assert.equal(await pc('open',{token:'00'.repeat(32)}),null)
 assert.equal(await pc('open'),true)
 await role(users[0]);const [{id,seq}]=await phone('list')
 const command={op:'run',task:'test'}
 await role(users[1])
 assert.deepEqual(await phone('list'),[])
 for(const op of ['send','revoke'])await assert.rejects(phone(op,{id,seq,command}),/disponibile/)
 await role(users[0])
 await assert.rejects(phone('send',{id,seq,command:{op:'run',task:'shell'}}),/consentita/)
 await phone('send',{id,seq,command})
 const take=()=>pc('sync',{snapshot:{status:'idle'}})
 await role(null);assert.deepEqual((await take()).command,command)
 assert.deepEqual(await take(),{})
 await role(users[0])
 await assert.rejects(phone('send',{id,seq,command}),/cambiato/)
 await phone('send',{id,seq:seq+1,command})
 await db.exec("reset role;update imperium.devices set expires=now()-interval '1 minute'")
 await role(null);assert.deepEqual(await take(),{})
 await role(users[0]);await phone('send',{id,seq:seq+2,command})
 await db.exec("reset role;update auth.sessions set aal='aal1'")
 await role(null);assert.deepEqual(await take(),{})
 await db.exec("reset role;update auth.sessions set aal='aal2'")
 await role(null)
 await pc('sync',{snapshot:{status:'idle',accessKey:'test'}})
 await role(users[0])
 const access={op:'run',task:'access',value:'a'.repeat(512)+'.'+'b'.repeat(16)+'.'+'c'.repeat(60)}
 await assert.rejects(phone('send',{id,seq:seq+3,command:{...access,value:'plain'}}),/non disponibile/)
 await phone('send',{id,seq:seq+3,command:access})
 await role(null);assert.deepEqual((await take()).command,access)
 assert.deepEqual(await take(),{})
 await pc('sync',{snapshot:{status:'running',ai:{revision:'v1',pending:{id:'pending1'}}}})
 await role(users[0])
 const patch={op:'ai',revision:'v1',action:{op:'ask',id:'pending1'}}
 for(const bad of [{...patch,revision:'old'},{...patch,action:{op:'plans'}},{...patch,action:{op:'apply',id:'old'}}])
  await assert.rejects(phone('send',{id,seq:seq+4,command:bad}),/Proposta/)
 await phone('send',{id,seq:seq+4,command:patch})
 await role(null);assert.deepEqual((await take()).command,patch)
 await role(users[0]);await phone('revoke',{id})
 await role(null);assert.equal(await take(),null)
})
