import {homedir} from 'node:os'
import {join,isAbsolute} from 'node:path'
import {readFileSync,existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'

export function locations(os,env,home){
 const mac=os==='darwin'
 const library=join(home,'Library','Application Support')
 const local=mac?library:env.LOCALAPPDATA||join(home,'AppData','Local')
 const roaming=mac?library:env.APPDATA||join(home,'AppData','Roaming')
 const binaries=mac?[join(home,'.local','bin','claude'),'/opt/homebrew/bin/claude','/usr/local/bin/claude',
  ...(env.PATH||'').split(':').filter(d=>d.startsWith('/')&&isAbsolute(d)).map(d=>join(d,'claude'))]:
  [join(roaming,'npm/node_modules/@anthropic-ai/claude-code/bin/claude.exe'),
   join(home,'.local/bin/claude.exe'),join(local,'Microsoft/WinGet/Links/claude.exe')]
 return {app:join(local,'Imperium'),database:join(roaming,'FreeLLMAPI','freeapi.db'),
  settings:join(home,'.claude','settings.json'),binaries}
}
export const paths=locations(process.platform,process.env,homedir())
export const claude=paths.binaries.find(p=>existsSync(p))
export const gateway='http://127.0.0.1:31415'
export function gatewayToken(env=process.env,file=paths.settings){
 const local=e=>typeof e?.ANTHROPIC_AUTH_TOKEN==='string'&&
  [gateway,gateway+'/'].includes(e.ANTHROPIC_BASE_URL)&&e.ANTHROPIC_AUTH_TOKEN.trim()
 const session=local(env)
 if(session)return session
 try{
  const saved=local(JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,'')).env)
  if(saved)return saved
 }catch{}
 throw Error('Chiave locale assente. Collega Claude Code a FreeLLMAPI su 127.0.0.1:31415.')
}

// The marker on disk contains only a random Keychain account name.
// The device token goes to security on stdin, never in the argument list.
export function keychain(mode,value,run=spawnSync){
 const service='it.pisans.imperium.remote'
 const fail=()=>{throw Error('Portachiavi macOS non disponibile. Controlla il Portachiavi di login.')}
 const call=(args,input)=>run('/usr/bin/security',args,{encoding:'utf8',input,timeout:60000})
 if(mode==='save'){
  if(!/^[a-f0-9]{64}$/.test(value))fail()
  const ref=randomUUID()
  const result=call(['-i'],'add-generic-password -s '+service+' -a '+ref+' -w '+value+'\n')
  if(result.status!==0||keychain('load',ref,run)!==value)fail()
  return ref
 }
 if(!/^[0-9a-f-]{36}$/.test(value))fail()
 const args=['-s',service,'-a',value]
 if(mode==='remove'){
  if(call(['delete-generic-password',...args]).status!==0)fail()
  return
 }
 const result=call(['find-generic-password',...args,'-w'])
 const token=result.stdout?.trim()
 if(result.status!==0||!token||!/^[a-f0-9]{64}$/.test(token))fail()
 return token
}
