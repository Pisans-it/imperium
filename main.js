import {installPatcher} from './patcher-ui.js'
import {createClient} from '@supabase/supabase-js'
import {url,key} from './config.mjs'
import {seal} from './pc/access.mjs'
// Keep unverified logins in the tab. Persist only an explicitly trusted session.
const storage={
 getItem(k){return sessionStorage.getItem(k)??localStorage.getItem(k)},
 setItem(k,v){
   if(sessionStorage.getItem(k)===null&&localStorage.getItem(k)!==null)localStorage.setItem(k,v)
   else sessionStorage.setItem(k,v)
 },
 removeItem(k){sessionStorage.removeItem(k);localStorage.removeItem(k)}
}
const sessionKey='imperium-auth'
const client=createClient(url,key,{auth:{storage,storageKey:sessionKey}})
const auth=client.auth
const $=id=>document.getElementById(id)
const tasks={
 units:['Unità','Unità personalizzate','Inserisci i numeri delle unità separati da virgole. Il runner le eseguirà in ordine.','Numeri delle unità','Avvia unità','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'],
 bells:['Campanelle','Unità con la campanella','Cerca le unità incomplete assegnate dalla data inclusa. Poi scegli quali eseguire.','Assegnate dal','Cerca unità','M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3zM10 20q2 3 4 0M12 1v2'],
 levels:['Verifiche','Verifiche per livello','Usa il numero finale del link di ciascuna dashboard. Potrai scegliere le verifiche prima di avviarle.','Numeri delle dashboard','Mostra verifiche','M8 5H5v16h14V5h-3M8 3h8v4H8zM8 14l3 3 5-6'],
 pending:['Da iniziare','Verifiche da iniziare','Cerca in tutte le dashboard dalla data inclusa. Poi scegli le verifiche da svolgere.','Assegnate dal','Cerca verifiche','M20 11a9 9 0 1 1-9-9 9 9 0 0 1 9 9M11 6v5l3 2M17 17l5 5'],
 enea:['Enea','Cruciverba di Enea','Apri Verba Conserta e completa le definizioni rimaste nel cruciverba di Enea.','','Avvia Enea','M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18M4 5h4M4 7h4M16 17h4M16 19h4'],
 batch:['Gruppo rapido','Sequenza predefinita','Esegui le unità 61, 165, 62 e 77, seguite dal cruciverba di Enea.','','Avvia gruppo','M3 7l9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5']
}
const names={link:'Attività da link',access:'Accesso ad Alatin',check:'Controllo accesso',test:'Test offline'}
const labels={idle:'Pronto',running:'In corso',select:'Scegli attività',done:'Terminato',error:'Da controllare',stopping:'Arresto…',stopped:'Interrotto'}
let mode, state={}, connected=false, question, timer, frozen=false
const inputs={}
const icon=path=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
for(const [id,t] of Object.entries(tasks)){
 const b=document.createElement('button')
 b.innerHTML=icon(t[5])+t[0];b.onclick=()=>setMode(id);b.dataset.mode=id
 $('tabs').append(b)
}
function setMode(id){
 if(mode)inputs[mode]=$('value').value
 mode=id
 for(const b of $('tabs').children)b.setAttribute('aria-pressed',String(b.dataset.mode===id))
 const [,title,desc,label,action]=tasks[id]
 $('title').textContent=title;$('desc').textContent=desc;$('label').textContent=label
 const field=$('value'),date=['bells','pending'].includes(id)
 field.hidden=$('label').hidden=!label;field.required=!!label
 field.type=date?'date':'text'
 field.value=inputs[id]??''
 field.placeholder=id==='levels'?'Es. 4, 5':'Es. 61, 165, 62'
 field.removeAttribute('pattern')
 if(label&&!date)field.pattern=String.raw`\s*[1-9]\d{0,7}(?:\s*,\s*[1-9]\d{0,7})*\s*`
 $('execute').innerHTML=action+icon('M4 12h16m-6-6 6 6-6 6')
}
function controls(){
 $('aiFields').disabled=!connected||frozen
 const busy=state.ai?.working||['running','select','stopping'].includes(state.status)
 for(const b of document.querySelectorAll('[data-task],#quit,#execute'))b.disabled=busy||!connected||frozen
 $('stop').disabled=!busy||state.status==='stopping'||!connected||frozen
 $('send').disabled=!connected||frozen||!$('items').querySelector(':checked')
 $('skip').disabled=!connected||frozen
}
async function post(data){
 frozen=true;controls();$('error').textContent=''
 try{
 await sendCommand(data)

 return true
 }catch(e){$('error').textContent=e.message;return false}finally{frozen=false;controls()}
}
function start(task,value){
 if(['units','batch','enea'].includes(task)&&!confirm('Avviare '+(value||tasks[task][1])+'? Il runner invierà risposte sul sito reale.'))return
 post({op:'run',task,value})
 if(matchMedia('(max-width:760px)').matches)document.querySelector('.live').scrollIntoView({behavior:'smooth'})
}
$('config').onsubmit=e=>{
 e.preventDefault()
 const field=$('value')
 start(mode,field.type==='date'?field.value.split('-').reverse().join('/'):field.value.trim())
}
for(const b of document.querySelectorAll('[data-task]'))b.onclick=()=>start(b.dataset.task)
$('stop').onclick=()=>post({op:'stop',id:state.id})
$('skip').onclick=()=>post({op:'answer',question,chosen:[]})
$('send').onclick=()=>{
 const chosen=[...$('items').querySelectorAll(':checked')].map(b=>Number(b.value))
 if(confirm('Eseguire '+chosen.length+' attività sul sito reale?'))post({op:'answer',question,chosen})
}
$('all').onchange=()=>{for(const b of $('items').querySelectorAll('input'))b.checked=$('all').checked;controls()}
$('items').onchange=()=>{$('all').checked=!$('items').querySelector('input:not(:checked)');controls()}
function clock(){
 const seconds=Math.floor(((state.end||Date.now())-state.start)/1000)
 $('time').textContent=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
}
function render(){
 $('status').textContent=labels[state.status];$('status').dataset.status=state.status
 $('summary').textContent=names[state.task]||tasks[state.task]?.[1]||''
 $('empty').hidden=state.status!=='idle'
 const box=$('log');box.replaceChildren()
 for(const [stamp,line] of state.log){
  const row=document.createElement('div'),time=document.createElement('time')
  time.textContent=stamp;row.append(time,line);box.append(row)
 }
 box.scrollTop=box.scrollHeight
 $('selection').hidden=state.status!=='select'
 if(state.status==='select'&&question!==state.question){
  question=state.question
  $('prompt').textContent=state.prompt;$('items').replaceChildren();$('all').checked=false
  state.options.forEach((text,i)=>{
    const label=document.createElement('label'),input=document.createElement('input')
    input.type='checkbox';input.value=i+1;label.append(input,text);$('items').append(label)
  })
 }
 clearInterval(timer)
 if(state.start){clock();if(!state.end)timer=setInterval(clock,1000)}
 controls()
}
setMode('units');controls()

let signup=false, factor, devices=[], current, active=false, syncing=false, waiting=false, pendingIds
const notice=text=>$('notice').textContent=text
const checked=async promise=>{
 const {data,error}=await promise
 if(error)throw error
 return data
}
const rpc=(op,arg={})=>checked(client.rpc('imperium_phone',{op,arg}))
const safe=fn=>async e=>{
 e?.preventDefault()
 const button=e?.submitter||e?.currentTarget
 if(button)button.disabled=true
 notice('')
 try{await fn(e)}catch(err){notice(err.message||'Operazione non riuscita')}
 finally{if(button)button.disabled=false}
}
function theme(dark){
 document.body.classList.toggle('dark',dark)
 localStorage.theme=dark?'dark':'light'
}
theme(localStorage.theme?localStorage.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches)
$('theme').onclick=()=>theme(!document.body.classList.contains('dark'))
async function logout(scope){
 active=false
 const {error}=await auth.signOut({scope})
 if(error){active=true;throw error}
 sessionStorage.clear()
 location.replace(location.pathname)
}
$('logout').onclick=safe(()=>logout('local'))
$('global').onclick=safe(()=>logout('global'))
$('switch').onclick=()=>{
 signup=!signup
 $('signin').querySelector('h2').textContent=signup?'Crea il tuo account':'Accedi a Imperium'
 $('enter').textContent=signup?'Registrati':'Accedi'
 $('pass').autocomplete=signup?'new-password':'current-password'
 $('pass').placeholder=signup?'Almeno 12 caratteri':''
 $('switch').textContent=signup?'Ho già un account':'Crea un account'
 $('reset').hidden=signup;notice('')
}
$('signin').onsubmit=safe(async()=>{
 const email=$('mail').value.trim(),password=$('pass').value
 if(signup&&password.length<12)throw Error('Usa almeno 12 caratteri.')
 $('pass').value=''
 const data=await checked(signup?auth.signUp({email,password,options:{emailRedirectTo:location.origin}}):auth.signInWithPassword({email,password}))
 if(!data.session){$('switch').click();notice('Controlla la posta e conferma l’indirizzo prima di accedere.');return}
 await initialize()
})
$('reset').onclick=safe(async()=>{
 if(!$('mail').reportValidity())return
 await checked(auth.resetPasswordForEmail($('mail').value.trim(),{redirectTo:location.origin}))
 notice('Controlla la posta. Dopo la verifica in due passaggi apri Account e sicurezza per cambiare password.')
})
$('change').onsubmit=safe(async()=>{
 await checked(auth.updateUser({password:$('newpass').value}))
 $('newpass').value='';notice('Password aggiornata.')
})
async function initialize(){
 const {session}=await checked(auth.getSession())
 if(!session)return
 $('signin').hidden=true;$('logout').hidden=false
 $('email').textContent=session.user.email
 const {currentLevel}=await checked(auth.mfa.getAuthenticatorAssuranceLevel())
 if(currentLevel==='aal2')return enter()
 const factors=await checked(auth.mfa.listFactors())
 factor=factors.totp.find(f=>f.status==='verified')?.id
 if(!factor){
   for(const f of factors.all)if(f.factor_type==='totp'&&f.status==='unverified')await checked(auth.mfa.unenroll({factorId:f.id}))
   const data=await checked(auth.mfa.enroll({factorType:'totp',issuer:'Imperium'}))
   factor=data.id
   $('qr').src=data.totp.qr_code
   $('secret').textContent=data.totp.secret
   $('enroll').hidden=false
 }
 $('mfa').hidden=false
}
$('mfa').onsubmit=safe(async()=>{
 const code=$('code').value
 $('code').value=''
 await checked(auth.mfa.challengeAndVerify({factorId:factor,code}))
 const verified=sessionStorage.getItem(sessionKey)
 if(verified&&$('trust').checked){
   localStorage.setItem(sessionKey,verified)
   sessionStorage.removeItem(sessionKey)
 }
 await enter()
})
async function enter(){
 $('secret').textContent='';$('qr').removeAttribute('src')
 $('auth').hidden=true;$('home').hidden=false
 active=true
 await refresh()
}
$('add').onclick=()=>{$('pair').hidden=!$('pair').hidden}
$('pair').onsubmit=safe(async()=>{
 const code=$('pin').value.toUpperCase().replace(/[-\s]/g,'')
 if(!/^[A-F0-9]{20}$/.test(code))throw Error('Controlla i cinque gruppi di quattro caratteri.')
 await rpc('pair',{code})
 $('pin').value=''
 pendingIds=devices.map(d=>d.id)
 $('pairmsg').textContent='Richiesta inviata. Verifica la tua email sul PC e scrivi AUTORIZZO. Se il codice scade, riavvia Avvia-Remoto.cmd.'
})
$('device').onchange=()=>{current=devices.find(d=>d.id===$('device').value);update()}
$('revoke').onclick=safe(async()=>{
 if(current&&confirm('Rimuovere questo computer e interromperne il collegamento?')){
   await rpc('revoke',{id:current.id});await refresh()
 }
})
$('block').onclick=safe(async()=>{
 if(confirm('Revocare tutti i PC e annullare le associazioni in attesa?')){
  await rpc('block');await refresh()
 }
})
let target
function closeAccess(){
 target=null
 $('alatin-access').reset()
 $('alatin-access').hidden=true
}
$('cancel-access').onclick=closeAccess
window.addEventListener('pagehide',closeAccess)
$('open-access').onclick=()=>{
 if(!connected||!current?.snapshot?.accessKey)return
 target={id:current.id,seq:current.seq,pub:current.snapshot.accessKey}
 $('access-title').textContent='Accesso Alatin · '+current.name
 $('alatin-access').hidden=false
 $('a-email').focus()
}
$('alatin-access').onsubmit=safe(async()=>{
 const chosen=target
 if(!chosen)return
 const sealed=seal(chosen.pub,chosen.seq+1,$('a-email').value.trim(),$('a-pass').value)
 $('a-pass').value=''
 const value=await sealed
 if(chosen!==target||!connected||current?.id!==chosen.id||current.seq!==chosen.seq||current.snapshot.accessKey!==chosen.pub)
   throw Error('Profilo cambiato. Riapri il modulo.')
 closeAccess()
 await sendCommand({op:'run',task:'access',value})
 notice('Richiesta inviata. Controlla l’esito nel registro del profilo.')
})
const renderAI=installPatcher($,post,true)
function update(){
 $('desk').hidden=!current
 $('revoke').disabled=!current
 connected=!!current?.online&&!current.busy&&!waiting
 $('online').className=current?.online?'ok':''
 $('online').textContent=!current?'Nessun PC':!current.online?'Offline':current.busy||waiting?'Invio…':'Online'
 state={status:'idle',log:[],options:[],...current?.snapshot}
 renderAI(current?.online?state:{},current?.name||'',connected&&!frozen,current?.id)
 const canAccess=!state.ai?.working&&connected&&!!state.accessKey&&!['running','select','stopping'].includes(state.status)
 if(target&&(!canAccess||current.id!==target.id||current.seq!==target.seq||target.pub!==state.accessKey))closeAccess()
 $('open-access').hidden=!current
 $('open-access').disabled=!canAccess
 $('access-hint').textContent=!current?'':!current.online?'Avvia il collegamento sul PC.':!state.accessV1?'Per accedere aggiorna e riavvia il programma remoto sul PC.':canAccess?'':state.task==='access'&&['done','error','stopped'].includes(state.status)?'Attendi 30 secondi prima di riprovare.':'Attendi che il profilo sia libero.'
 const box=$('history')
 box.replaceChildren()
 for(const entry of current?.history||[]){
  const row=document.createElement('p')
  row.textContent=[new Date(entry.at).toLocaleString('it-IT'),tasks[entry.task]?.[0]||names[entry.task],labels[entry.status]].join(' · ')
  box.append(row)
 }
 if(!box.children.length)box.textContent='Nessuna attività recente.'
 render()
}
async function refresh(){
 if(!active||syncing)return
 syncing=true
 try{
  devices=await rpc('list')
  const added=pendingIds&&devices.find(d=>!pendingIds.includes(d.id))
  if(added){pendingIds=null;$('pair').hidden=true;$('pairmsg').textContent='';notice('Computer associato.')}
  if(!devices.length)$('pair').hidden=false
  const options=devices.map(d=>new Option(d.name,d.id))
  $('device').replaceChildren(...(options.length?options:[new Option('Nessun PC','')]))
  current=added||devices.find(d=>d.id===current?.id)||devices[0]
  if(current)$('device').value=current.id
  update()
 }catch(err){
   connected=false;controls();$('online').textContent='Disconnesso';$('online').className=''
   notice('Sessione o connessione non disponibile. '+err.message)
 }finally{syncing=false}
}
async function sendCommand(command){
 if(!connected||!current)throw Error('PC non disponibile.')
 waiting=true;update()
 try{await rpc('send',{id:current.id,seq:current.seq,command})}
 finally{waiting=false;await refresh()}
}
auth.onAuthStateChange(event=>{
 if(event==='SIGNED_OUT'&&active)location.reload()
})
safe(initialize)()
setInterval(()=>{if(!document.hidden)refresh()},4000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
