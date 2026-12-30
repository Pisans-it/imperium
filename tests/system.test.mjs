import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
import {locations,gatewayToken,gateway,keychain} from '../pc/system.mjs'

test('Configurazione personale solo per il gateway locale',t=>{
 const dir=mkdtempSync(join(tmpdir(),'imperium-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const file=join(dir,'settings.json')
 const pair=(url,key)=>({ANTHROPIC_AUTH_TOKEN:key,ANTHROPIC_BASE_URL:url})
 const save=url=>writeFileSync(file,'\ufeff'+JSON.stringify({env:pair(url,'saved')}))
 save(gateway+'.example.org')
 assert.throws(()=>gatewayToken({},file))
 save(gateway+'/')
 assert.equal(gatewayToken(pair('https://example.org','external'),file),'saved')
 assert.equal(gatewayToken(pair(gateway,'session'),file),'session')
 assert.equal(locations('darwin',{},dir).app,join(dir,'Library','Application Support','Imperium'))
 assert.equal(locations('win32',{LOCALAPPDATA:dir},dir).app,join(dir,'Imperium'))
})
test('Il token non compare negli argomenti del processo',()=>{
 const token=randomBytes(32).toString('hex')
 const ref=keychain('save',token,(_,args,opt)=>{
  assert.ok(!args.join(' ').includes(token))
  if(args[0]==='-i')assert.ok(opt.input.includes(token))
  return {status:0,stdout:token}
 })
 assert.equal(ref.length,36)
})
test('Portachiavi temporaneo CI',{skip:process.platform!=='darwin'||process.env.GITHUB_ACTIONS!=='true'},()=>{
 const value=randomBytes(32).toString('hex')
 const ref=keychain('save',value)
 try{assert.ok(keychain('load',ref)===value)}finally{keychain('remove',ref)}
 assert.throws(()=>keychain('load',ref))
})
