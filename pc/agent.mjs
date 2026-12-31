import {paths,keychain} from './system.mjs'
import {patcher} from '../../pannello/patcher.mjs'
import {activityURL} from '../../pannello/assist.mjs'
import {randomBytes,randomUUID} from 'node:crypto'
import {fork,spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {existsSync,readFileSync,writeFileSync,mkdirSync,unlinkSync} from 'node:fs'
import {createInterface} from 'node:readline'
import {setTimeout as wait} from 'node:timers/promises'
import {url,key} from '../config.mjs'
import {validate} from './control.mjs'
import {receiver} from './access.mjs'
let inbox,nextAccess=0

const root=fileURLToPath(new URL('../../',import.meta.url))
const boot=randomUUID()
const folder=paths.app
const mac=process.platform==='darwin'
const slot=process.argv[2]??'1'
if(!/^[123]$/.test(slot))throw Error('Profilo non valido')
const file=join(folder,mac?'device-'+slot+'.keychain':slot==='1'?'device.dpapi':'device-'+slot+'.dpapi')
let worker,token,open=false,last=0,stopping=false
let state={status:'idle'},aiError='',revision=randomUUID()
const ai=patcher(slot,()=>{},msg=>{if(worker?.connected)worker.send(msg)})
function preview(){
 const {tiers,approved,...view}=ai.view()
 if(aiError)view.info=aiError
 if(view.pending){const {key,...pending}=view.pending;view.pending=pending}
 return {...view,revision}
}
function patchCommand(cmd){
 const d=cmd.action
 if(!d||cmd.revision!==revision||!['inspect','settings','restore','demo','ask','skip','apply','save'].includes(d.op))throw Error('Richiesta AI non valida')
 revision=randomUUID()
 aiError=''
 // Keep heartbeats, stop commands and session revocation responsive during inference.
 ai.action(d,!!worker).catch(e=>{aiError=d.transfer?'Trasferimento non riuscito. Controlla link e formato del file.':e.message.startsWith('Limite')?e.message:'Richiesta non disponibile. Controlla il profilo e il gateway sul PC.'})
}
function protect(text,mode){
 if(mac)return keychain(mode,text)
 const code='[void][Reflection.Assembly]::LoadWithPartialName("System.Security"); $v=[Console]::ReadLine(); '+(mode==='save'?
   '[Convert]::ToBase64String([Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes($v),$null,"CurrentUser"))':
   '[Text.Encoding]::UTF8.GetString([Security.Cryptography.ProtectedData]::Unprotect([Convert]::FromBase64String($v),$null,"CurrentUser"))')
 const result=spawnSync(join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop'; "+code],{encoding:'utf8',input:text+'\n',windowsHide:true})
 if(result.status||!result.stdout?.trim())throw Error('Archivio credenziali Windows non disponibile')
 return result.stdout.trim()
}
async function rpc(op,arg={}){
 const res=await fetch(url+'/rest/v1/rpc/imperium_pc',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({op,arg:{...arg,token,boot}}),signal:AbortSignal.timeout(9000),redirect:'error'})
 if(!res.ok)throw Error('Connessione a Imperium non riuscita (HTTP '+res.status+')')
 const body=await res.text()
 return body?JSON.parse(body):null
}
async function pair(){
 const code=randomBytes(10).toString('hex').toUpperCase()
 const deadline=Date.now()+300000
 console.log('Apri https://imperium-pisans.pages.dev sul telefono e inserisci entro 5 minuti questo codice:\n\n   '+code.match(/.{4}/g).join('-')+'\n')
 while(Date.now()<deadline){
   const request=await rpc('lookup',{code})
   if(!request){await wait(3000);continue}
   console.log('Account richiedente:',request.email.replace(/[^a-zA-Z0-9@._+-]/g,'?'))
   const rl=createInterface({input:process.stdin,output:process.stdout})
   const accepted=await new Promise(resolve=>{
     const timeout=setTimeout(()=>resolve(false),Math.max(1,deadline-Date.now()))
     rl.question('Consenti a questo account di usare il runner? Scrivi AUTORIZZO per accettare: ',s=>{clearTimeout(timeout);resolve(s.trim()==='AUTORIZZO')})
   })
   rl.close()
   if(!accepted||Date.now()>=deadline)throw Error('Associazione annullata')
   token=randomBytes(32).toString('hex')
   const encrypted=protect(token,'save')
   if(!await rpc('approve',{...request,code,name:'Profilo '+slot+' · PC '+boot.slice(0,5)}))throw Error('Richiesta scaduta')
   mkdirSync(folder,{recursive:true})
   writeFileSync(file,encrypted,{flag:'wx',mode:0o600})
   return
 }
 throw Error('Codice scaduto. Riavvia il programma.')
}
function log(line){
 if(state.task==='access')return
 console.log(line)
 // Keep local paths, free-form diagnostics and the browser console off the network.
 if(!/^(?:Runner definitivo|Attività |Dashboard |Unità |Controllate |Verifiche |Campanelle |[0-9]+ (?:OK|incompleta|pagina)|enea |verifica |Login necessario)/i.test(line))return
 state.log.push([new Date().toLocaleTimeString('it-IT'),line.slice(0,130)])
 state.log=state.log.slice(-15)
}
function stop(){
 ai.reset()
 const child=worker
 if(!child)return
 state.status='stopping'
 if(child.connected)child.send({stop:true})
 setTimeout(()=>{if(worker===child)child.kill()},5000).unref()
}
async function execute(cmd){
 if(cmd.op==='ai')return patchCommand(cmd)
 const action=cmd.op==='run'&&cmd.task==='link'&&ai.view().enabled&&!worker?
   ['--linked',activityURL(cmd.value)]:validate(cmd,state)
 if(action.stop)return stop()
 if(!Array.isArray(action)){
   if(!worker?.connected)throw Error('Runner disconnesso')
   state.status='running';state.options=[]
   worker.send(action);return
 }
 if(worker||ai.view().working)throw Error('Occupato')
 ai.reset(cmd.task==='link'&&cmd.automatic===true);aiError=''
 let credentials
 if(cmd.task==='access'){
   if(!inbox||Date.now()<nextAccess)throw Error('Accesso non disponibile')
   const once=inbox
   inbox=null
   nextAccess=Date.now()+30000
   credentials=await once.open(cmd.value,last)
   if(stopping)return
 }
 state={id:randomUUID(),task:cmd.task,status:'running',start:Date.now(),log:[],options:[]}
 const env={...process.env,ALATIN_SLOT:slot,IMPERIUM_AI:cmd.task!=='access'&&ai.view().enabled?'1':'0'}
 delete env.ANTHROPIC_AUTH_TOKEN
 delete env.ANTHROPIC_API_KEY
 worker=fork(join(root,'alatin-local.mjs'),action,{cwd:root,env,silent:true,windowsHide:true,execArgv:[]})
 for(const input of [worker.stdout,worker.stderr])createInterface({input}).on('line',log)
 worker.on('error',()=>console.error('Errore di avvio'))
 worker.on('message',msg=>{
  if(cmd.task==='access'){
   if(msg.ready&&credentials&&state.status==='running'){
    worker.send({credentials})
    credentials=null
   }
   if(['ok','active','failed'].includes(msg.result)){
    state.log=[[new Date().toLocaleTimeString('it-IT'),{ok:'Accesso confermato',active:'Profilo già connesso. Account invariato.',failed:'Accesso non confermato. Controlla i dati o accedi dal PC.'}[msg.result]]]
   }
   return
  }
  if(msg.archiveResult&&state.status==='running'){ai.outcome(msg.archiveResult);return}
  if(msg.spec&&state.status==='running'){aiError='';ai.onRequest(msg);return}
  if(state.status!=='running'||!Array.isArray(msg.options))return
  if(msg.options.length>120){console.error('Restringi la ricerca.');stop();return}
  Object.assign(state,{status:'select',question:randomUUID(),prompt:'Scegli le attività',options:msg.options.map(s=>s.slice(0,170))})
 })
 worker.on('close',code=>{
  ai.reset()
  credentials=null
  state.status=state.status==='stopping'?'stopped':code===0?'done':'error'
  state.end=Date.now();state.options=[];worker=null
 })
}
async function main(){
 console.log('Imperium | Profilo Alatin '+slot)
 if(!existsSync(join(root,'alatin-local.mjs')))throw Error('Installa la cartella imperium accanto ad alatin-local.mjs')
 if(slot!=='1'&&!readFileSync(join(root,'alatin-local.mjs'),'utf8').includes('process.env.ALATIN_SLOT'))throw Error('Aggiorna il runner alla versione con tre profili.')
 if(!existsSync(file))await pair()
 else token=protect(readFileSync(file,'utf8'),'load')
 if(!await rpc('open')){if(mac)keychain('remove',readFileSync(file,'utf8'));unlinkSync(file);throw Error('Dispositivo revocato. Riavvia per associarlo di nuovo.')}
 open=true
 console.log('Imperium attivo. Lascia aperta la finestra. Ctrl+C per disconnettere.')
 process.on('SIGINT',()=>{stopping=true;stop()})
 let contact=Date.now()
 const supported=readFileSync(join(root,'alatin-local.mjs'),'utf8').includes('--phone-access')
 while(!stopping){
   if(supported&&!worker&&!inbox&&Date.now()>=nextAccess)inbox=await receiver()
   if(!ai.view().working)ai.refresh().catch(()=>{})
   const start=Date.now()
   let data
   try{data=await rpc('sync',{snapshot:{...state,ai:preview(),accessKey:worker?null:inbox?.pub,accessV1:supported}})}
   catch{
     if(Date.now()-contact>30000)throw Error('Collegamento perso. Sessione interrotta.')
     await wait(3000);continue
   }
   if(!data)throw Error('Accesso revocato o sessione sostituita.')
   contact=Date.now()
   if(!stopping&&data.command&&data.seq>last&&contact-start<data.ttl*1000){
     last=data.seq
     try{await execute(data.command)}catch{console.error('Richiesta non valida o scaduta.')}
     continue
   }
   await wait(worker?1800:4500)
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1}).finally(async()=>{
 stop()
 if(open)await rpc('close').catch(()=>{})
})
