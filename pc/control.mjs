export function validate(data,state){
 const {op,task,value,chosen}=data
 if(op==='stop' && ['running','select'].includes(state.status) && data.id===state.id)return {stop:true}
 if(op==='answer' && state.status==='select' && state.question===data.question &&
    Array.isArray(chosen)&&chosen.every(i=>Number.isSafeInteger(i)&&i>=1&&i<=state.options.length)){
   return {answer:[...new Set(chosen)].join(',')}
 }
 if(op!=='run'||['running','select','stopping'].includes(state.status))throw Error('Stato non valido')
 if(task==='access'){
   if(typeof value!=='string'||value.length>3300||!/^[A-Za-z0-9+/]{512}\.[A-Za-z0-9+/]{16}\.[A-Za-z0-9+/]{40,}={0,2}$/.test(value))throw Error('Accesso non valido')
   return ['--phone-access']
 }
 const modes={units:'--units',levels:'--levels',bells:'--bells',pending:'--pending',check:'--check',test:'--test',batch:'--run',enea:'--run'}
 if(typeof task!=='string'||!Object.hasOwn(modes,task))throw Error('Attività non ammessa')
 const args=[modes[task]]
 if(['units','levels'].includes(task)){
   if(typeof value!=='string'||value.length>500||!/^\s*[1-9]\d{0,7}(?:\s*,\s*[1-9]\d{0,7})*\s*$/.test(value))throw Error('Numeri non validi')
   args.push(value.trim())
 }else if(['bells','pending'].includes(task)){
   if(typeof value!=='string'||!/^\d\d\/\d\d\/\d{4}$/.test(value))throw Error('Data non valida')
   const [d,m,y]=value.split('/').map(Number)
   const date=new Date(Date.UTC(y,m-1,d))
   if(date.getUTCFullYear()!==y||date.getUTCMonth()!==m-1||date.getUTCDate()!==d) throw Error('Data non valida')
   args.push(value)
 }else if(task==='enea')args.push('enea')
 return args
}
