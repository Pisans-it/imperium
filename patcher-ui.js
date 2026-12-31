export function installPatcher($,post,remote=false){
 if(!remote)$('aiConfirm').onclick=()=>{if(confirm('Confermi che tutte le chiavi attive dei fornitori selezionati usano piani gratuiti senza addebiti automatici? Vale per i tre profili su questo PC.'))aiAction('plans',{names:[...$('aiPlans').querySelectorAll('input:checked')].map(i=>i.value)})}
let state={},slot='',reviewKey='',device=''
let transferring=false,draft=[],draftKey='',draftRows=[],download,grid=true
function tab(isGrid){
 grid=isGrid
 if(!quick.hidden)$('gridTab').setAttribute('aria-pressed',String(grid))
 if(!quick.hidden)$('textTab').setAttribute('aria-pressed',String(!grid))
 $('aiURL').placeholder='https://app.alatin.it/'+(grid?'verba-conserta/…':'versioni/…')
 document.querySelector('label[for=aiURL]').textContent=grid?'Link del cruciverba':'Link della versione'
}
const quick=document.createElement('fieldset')
quick.id='quickActivity'
quick.hidden=true
$('tabs').after(quick)
const moved=['library','aiLink','archiveBox'].map(id=>$(id))
const anchor=document.createComment('Attività da link')
$('library').before(anchor)
const enable=$('aiEnabled').closest('label'),enableAnchor=document.createComment('Attivazione')
enable.before(enableAnchor)
const status=document.createElement('p')
status.setAttribute('role','status')
function closeQuick(){
 quick.hidden=true
 $('config').hidden=false
 anchor.after(...moved)
 enableAnchor.after(enable)
}
for(const button of $('tabs').children)button.addEventListener('click',closeQuick)
for(const [id,path] of [['gridTab','M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18M9 9l6 6m-6 0 6-6'],['textTab','M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h6']]){
 const b=$(id)
 b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+b.textContent
 b.dataset.mode=id
 $('tabs').append(b)
 b.onclick=()=>{
  const next=id==='gridTab'
  if(next!==grid){$('aiURL').value='';$('draftAnswers').value='';clearFile()}
  $('config').hidden=true
  quick.hidden=false
  quick.append(enable,...moved,status)
  for(const other of $('tabs').children)other.setAttribute('aria-pressed',String(other===b))
  tab(next)
 }
}
$('aiURL').oninput=()=>tab($('aiURL').value.includes('/verba-conserta/'))
function clearFile(){
 if(download)URL.revokeObjectURL(download)
 download=null;$('downloadJSON').hidden=true
 $('archiveStatus').textContent=''
}
function show(message){$('archiveStatus').textContent=message}
const delay=ms=>new Promise(r=>setTimeout(r,ms))
async function move(op,raw='',url=$('aiURL').value.trim()){
 if(transferring||!state.ai?.mode)return
 const target=device,id=crypto.randomUUID()
 let offset=0,result=''
 clearFile()
 transferring=true
 try{
  if(!url)throw Error('Inserisci prima il link.')
  if(!/^https:\/\/app\.alatin\.it\/(verba-conserta|version[ei]|versiones|traduzion[ei])\/[a-z0-9_/-]+$/i.test(url))throw Error('Link Alatin non valido.')
  if(remote&&!confirm('Trasferire le soluzioni di questa attività tramite Supabase? Non includere dati personali.'))return
  for(;;){
   if(device!==target||!state.ai)throw Error('Profilo cambiato.')
   let chunk=raw.slice(offset,offset+4800)
   if(/[\uD800-\uDBFF]$/.test(chunk))chunk=chunk.slice(0,-1)
   const req={op,url,id,offset,chunk,last:offset+chunk.length===raw.length}
   const previous=state.ai.revision
   show('Trasferimento in corso… '+offset+' caratteri')
   if(!await aiAction('settings',{transfer:req}))throw Error($('error').textContent||'Operazione non disponibile.')
   const start=Date.now()
   for(;;){
    if(device!==target||!state.ai)throw Error('Profilo cambiato.')
    const r=state.ai.transfer
    if(r?.id===id&&r.offset===offset&&(!remote||!$('aiFields').disabled)){
     offset=r.next
     if(op==='upload'){
      if(r.count){show('Importazione completata · '+r.count+' voci lette.');return}
     }else{
      result+=r.chunk
      if(r.last){
       const a=$('downloadJSON')
       download=URL.createObjectURL(new Blob([result],{type:'application/json'}))
       a.href=download;a.download='Imperium-'+new URL(url).pathname.split('/').filter(Boolean).join('-')+'.json'
       a.hidden=false;show('Esportazione pronta.');a.click();return
      }
     }
     break
    }
    if(remote&&previous!==state.ai.revision&&(r?.id!==id||r.offset!==offset))throw Error(state.ai.info)
    if(Date.now()-start>30000)throw Error('Trasferimento scaduto. Riprova.')
    await delay(120)
   }
  }
 }catch(e){if(device===target)show(e.message)}
 finally{transferring=false}
}
$('exportJSON').onclick=()=>move('download')
for(const [button,input] of [['importJSON','archiveFile'],['importTXT','textFile']]){
 $(button).onclick=()=>$(input).click()
 $(input).onchange=async()=>{
  const file=$(input).files[0],target=device
  $(input).value=''
  if(!file)return
  try{
   if(file.size>(input==='textFile'?85000:2000000))throw Error('File troppo grande.')
   const raw=(await file.text()).replace(/^\uFEFF/,'')
   if(target!==device)return
   if(input==='textFile'){$('draftAnswers').value=raw;show('TXT pronto per la revisione.');return}
   const data=JSON.parse(raw)
   if(data?.format!=='imperium-1'||typeof data.url!=='string'||!Array.isArray(data.solutions))throw Error('File non valido.')
   if(!confirm('Importare '+data.solutions.length+' voci per '+data.url.slice(0,600)+'? In Offline saranno inviate anche se non verificate.'))return
   $('aiURL').value=data.url;tab(data.url.includes('/verba-conserta/'))
   await move('upload',raw,data.url)
  }catch{show('Controlla formato e dimensioni del file.')}
 }
}
function library(ai,busy){
 $('library').hidden=!ai.mode
 $('archiveBox').hidden=!ai.mode||busy
 if(!ai.mode)return
 const automaticOption=$('archiveMode').querySelector('[value=auto]')
 automaticOption.disabled=!ai.automaticSupported
 automaticOption.textContent=ai.automaticSupported?'IA automatica':'IA automatica · aggiorna il PC'
 $('archiveMode').value=ai.mode
 status.textContent=ai.enabled?ai.info:'Attiva il profilo per aprire il link.'
 $('archiveMode').disabled=busy
 $('manualBox').hidden=['offline','auto'].includes(ai.mode)
 $('modeHint').textContent=({auto:'Usa prima le risposte confermate. Invia le parti mancanti ai modelli gratuiti autorizzati e le risposte ad Alatin senza revisione. Limiti e modello in Soluzioni e AI Patcher. Salva TXT e JSON sul computer.',offline:'Nessuna IA. Se manca una risposta il runner si ferma. Serve Internet per Alatin.',learn:'Compila le risposte nel pannello. Nessuna chiamata IA.',ai:'Prima cerca in archivio. Il modello si attiva solo quando lo chiedi.'})[ai.mode]
 $('aiTest').hidden=!['ai','auto'].includes(ai.mode)
 $('aiAsk').hidden=ai.mode!=='ai'&&(ai.mode!=='auto'||ai.pending?.automatic)
 $('aiSave').hidden=!!ai.pending?.linked
 $('aiOnce').textContent=ai.pending?.linked?'Invia e salva se corretta':'Usa una volta'
 if(!$('aiURL').value)tab(grid)
}
const settings=['archiveMode','aiEnabled','aiModel','aiLimit','aiDaily']
async function aiAction(op,extra={}){
 const ok=await post({op:'ai',revision:state.ai?.revision,action:{op,id:state.ai?.pending?.id,...extra}})
 if(!ok){$('aiInfo').textContent=$('error').textContent}
 return ok
}
for(const id of settings)$(id).onchange=()=>aiAction('settings',{mode:state.ai?.mode?$('archiveMode').value:undefined,enabled:$('aiEnabled').checked,model:$('aiModel').value,limit:+$('aiLimit').value,daily:+$('aiDaily').value})
$('aiCheck').onclick=()=>aiAction('inspect')
$('aiTest').onclick=()=>aiAction('demo')
$('aiUndo').onclick=()=>{if(confirm('Ripristinare la cache precedente di questo profilo?'))aiAction('restore')}
$('aiAsk').onclick=()=>aiAction('ask')
$('aiSkip').onclick=()=>aiAction('skip')
for(const [id,op] of [['aiOnce','apply'],['aiSave','save']])$(id).onclick=()=>{
 const answers=[...$('aiAnswers').querySelectorAll('textarea,select')].map(e=>e.value)
 if(confirm('Applicare la proposta e inviare ad Alatin sul profilo '+slot+'?'+(op==='save'?' Verrà riutilizzata automaticamente sui moduli corrispondenti.':'')))aiAction(op,{answers})
}
$('aiLink').onsubmit=e=>{
 e.preventDefault()
 if(state.ai?.mode){
  if(grid!==$('aiURL').value.includes('/verba-conserta/')){show('Controlla il tipo di link.');return}
  draft=['offline','auto'].includes(state.ai.mode)?[]:$('draftAnswers').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  draftKey=''
 }
 const automatic=state.ai?.mode==='auto'&&state.ai.automaticSupported===true
 if($('archiveMode').value!==state.ai?.mode&&state.ai?.mode){show('Attendi il salvataggio della modalità.');return}
 const message=automatic?'Profilo '+slot+' · Avviare IA automatica? Le domande mancanti saranno inviate ai fornitori autorizzati e le risposte ad Alatin senza revisione. Non inserire dati personali.':'Aprire su Alatin e inviare le soluzioni disponibili? In modalità Offline sono incluse le importazioni non verificate.'
 if(confirm(message))post({op:'run',task:'link',automatic,value:$('aiURL').value.trim()})
}
function renderAI(next=state,profile=slot,online=true,id=profile){
 state=next
 if(id!==device||!next.ai){clearFile();draft=[];$('draftAnswers').value='';device=id;reviewKey='';$('aiURL').value='';slot=profile}
 for(const id of ['gridTab','textTab']){
  $(id).hidden=!state.ai?.mode
  $(id).disabled=!online
 }
 quick.disabled=!online
 if(!state.ai?.mode&&!quick.hidden)closeQuick()
 $('patcher').hidden=!state.ai
 $('aiFields').disabled=!online
 const ai=state.ai
 if(!ai){reviewKey='';$('aiAnswers').replaceChildren();$('aiText').textContent='';return}
 const p=ai.pending,busy=ai.working||['running','select','stopping'].includes(state.status)
 library(ai,busy)
 const select=$('aiModel')
 if(select.dataset.list!==ai.models.join('|')){
  select.dataset.list=ai.models.join('|')
  select.replaceChildren(...ai.models.map(m=>new Option(m.replace('custom:','Gonka:').split('#')[0].replace(':@cf/',': ').replace(':google/',': ').replace(':free',''),m)))
  if(!ai.models.length)select.add(new Option('Nessun modello disponibile',''))
 }
 $('aiCount').textContent=ai.models.length+' disponibili · '+new Set(ai.models.map(m=>m.split(':')[0])).size+' fornitori'
 if(!remote){
  const area=$('aiPlans'),key=JSON.stringify([ai.tiers,ai.approved])
  if(area.dataset.key!==key){
   area.dataset.key=key
   area.replaceChildren(...ai.tiers.map(t=>{
    const label=document.createElement('label'),check=document.createElement('input')
    check.type='checkbox';check.value=t;check.checked=ai.approved.includes(t)
    label.append(check,t==='custom'?'Gonka':t);return label
   }))
  }
  $('aiPlansBox').hidden=!ai.tiers.length
  $('aiConfirm').disabled=busy
 }
 $('aiEnabled').checked=ai.enabled;$('aiModel').value=ai.model;$('aiLimit').value=ai.limit;$('aiDaily').value=ai.daily
 for(const id of settings)$(id).disabled=busy
 $('aiBadge').textContent=ai.enabled?(ai.working?'In corso':p?'Da controllare':'Attivo')+' · '+ai.used+'/'+ai.daily:'Disattivato'
 $('aiInfo').textContent=ai.info
 select.disabled=busy||!ai.models.length
 $('aiTest').disabled=!ai.models.length||busy||!ai.enabled||ai.used>=ai.daily
 $('aiCheck').disabled=ai.working
 $('aiUndo').disabled=busy||!ai.undo
 $('aiLink').hidden=!ai.enabled||busy
 $('aiLink').querySelector('button').textContent=ai.mode==='auto'?'Avvia IA automatica':'Apri attività'
 $('aiHistoryTitle').textContent='Cronologia · '+ai.entries+' patch in cache'
 $('aiHistory').replaceChildren(...ai.history.map(t=>{const l=document.createElement('li');l.textContent=t;return l}))
 if(p?.automatic&&!p.manual){$('aiReview').hidden=true;reviewKey='';return}
 $('aiReview').hidden=!p
 if(!p){reviewKey='';$('aiAnswers').replaceChildren();$('aiText').textContent='';return}
 $('aiAsk').disabled=!ai.models.length||ai.working||!!p.attempted||ai.used>=ai.daily
 for(const id of ['aiOnce','aiSave','aiSkip'])$(id).disabled=ai.working
 const key=profile+'|'+p.id+'|'+JSON.stringify(p.answers)
 if(key===reviewKey)return
 reviewKey=key
 $('patcher').open=true
 $('aiTitle').textContent='Proposta · '+p.spec.kind+' · '+(remote?slot:'Profilo '+slot)
 $('aiText').textContent=p.spec.text||'Controlla definizioni e numero di lettere.'
 if(p.linked&&p.id!==draftKey){
  draftKey=p.id;draftRows=draft.splice(0,p.spec.items.length)
 }
 $('aiAnswers').replaceChildren(...p.spec.items.map((item,i)=>{
  const label=document.createElement('label')
  label.textContent=(item.text||'Risposta '+(i+1))+(item.max?' · '+item.max+(p.spec.kind==='griglia'?' lettere':' caratteri max'):'')
  const field=document.createElement(item.options?'select':'textarea')
  if(item.options){field.add(new Option('Seleziona',''));for(const o of item.options)field.add(new Option(o,o))}
  else{field.rows=p.spec.kind==='griglia'?1:4;field.maxLength=item.max}
  field.value=p.answers?.[i]||(p.linked?draftRows[i]:'')||''
  label.append(field);return label
 }))
 $('aiReview').scrollIntoView({block:'nearest'})
}

return renderAI
}
