export function installPatcher($,post,remote=false){
 if(!remote)$('aiConfirm').onclick=()=>{if(confirm('Confermi che tutte le chiavi attive dei fornitori selezionati usano piani gratuiti senza addebiti automatici? Vale per i tre profili su questo PC.'))aiAction('plans',{names:[...$('aiPlans').querySelectorAll('input:checked')].map(i=>i.value)})}
let state={},slot='',reviewKey='',device=''
const settings=['aiEnabled','aiModel','aiLimit','aiDaily']
async function aiAction(op,extra={}){
 const ok=await post({op:'ai',revision:state.ai?.revision,action:{op,id:state.ai?.pending?.id,...extra}})
 if(!ok){$('aiInfo').textContent=$('error').textContent}
}
for(const id of settings)$(id).onchange=()=>aiAction('settings',{enabled:$('aiEnabled').checked,model:$('aiModel').value,limit:+$('aiLimit').value,daily:+$('aiDaily').value})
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
 if(confirm('Aprire l’attività Alatin? Le patch già approvate possono inviare risposte.'))post({op:'run',task:'link',value:$('aiURL').value.trim()})
}
function renderAI(next=state,profile=slot,online=true,id=profile){
 state=next
 if(id!==device){device=id;reviewKey='';$('aiURL').value='';slot=profile}
 $('patcher').hidden=!state.ai
 $('aiFields').disabled=!online
 const ai=state.ai
 if(!ai){reviewKey='';$('aiAnswers').replaceChildren();$('aiText').textContent='';return}
 const p=ai.pending,busy=ai.working||['running','select','stopping'].includes(state.status)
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
 $('aiHistoryTitle').textContent='Cronologia · '+ai.entries+' patch in cache'
 $('aiHistory').replaceChildren(...ai.history.map(t=>{const l=document.createElement('li');l.textContent=t;return l}))
 $('aiReview').hidden=!p
 if(!p){reviewKey='';$('aiAnswers').replaceChildren();$('aiText').textContent='';return}
 $('aiAsk').disabled=!ai.models.length||ai.working||!!p.attempted||ai.used>=ai.daily
 for(const id of ['aiOnce','aiSave','aiSkip'])$(id).disabled=ai.working
 const key=profile+'|'+p.id+'|'+Boolean(p.answers)
 if(key===reviewKey)return
 reviewKey=key
 $('patcher').open=true
 $('aiTitle').textContent='Proposta · '+p.spec.kind+' · '+(remote?slot:'Profilo '+slot)
 $('aiText').textContent=p.spec.text||'Controlla definizioni e numero di lettere.'
 $('aiAnswers').replaceChildren(...p.spec.items.map((item,i)=>{
  const label=document.createElement('label')
  label.textContent=(item.text||'Risposta '+(i+1))+(item.max?' · '+item.max+(p.spec.kind==='griglia'?' lettere':' caratteri max'):'')
  const field=document.createElement(item.options?'select':'textarea')
  if(item.options){field.add(new Option('Seleziona',''));for(const o of item.options)field.add(new Option(o,o))}
  else{field.rows=p.spec.kind==='griglia'?1:4;field.maxLength=item.max}
  field.value=p.answers?.[i]||''
  label.append(field);return label
 }))
 $('aiReview').scrollIntoView({block:'nearest'})
}

return renderAI
}
