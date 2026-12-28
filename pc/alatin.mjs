import {once} from 'node:events'

const origin='https://app.alatin.it'
const preview=origin+'/unita/preview/61'
export async function phoneAccess(page,ready){
  page.setDefaultTimeout(15000)
  await page.goto(preview,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>location.pathname==='/login'||[...document.querySelectorAll('button')].some(b=>/^(Inizia|Riprendi|Esegui)$/.test(b.innerText.trim())))
  if(new URL(page.url()).pathname!=='/login'){
    await ready(page)
    return 'active'
  }
  const fields=page.locator('input[name=password][type=password]')
  await fields.waitFor()
  const consent=page.getByRole('button',{name:'Salva preferenze',exact:true})
  if(await consent.isVisible())await consent.click()
  if(new URL(page.url()).origin!==origin)throw Error()
  const input=once(process,'message',{signal:AbortSignal.timeout(10000)})
  process.send({ready:true})
  const [{credentials}]=await input
  // Check destination and fill in the same execution context. Never follow an SSO prompt.
  await page.evaluate(({email,password})=>{
    if(location.origin!=='https://app.alatin.it'||location.pathname!=='/login'||self!==top)throw Error()
    const user=document.querySelector('input[name=email]')
    const pass=document.querySelector('input[name=password][type=password]')
    if(!user?.getClientRects().length||!pass?.getClientRects().length||
      (pass.form&&new URL(pass.form.action).origin!==location.origin))throw Error()
    for(const [field,value] of [[user,email],[pass,password]]){
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(field,value)
      field.dispatchEvent(new Event('input',{bubbles:true}))
      field.dispatchEvent(new Event('change',{bubbles:true}))
      field.blur()
    }
  },credentials)
  await page.getByRole('button',{name:'Accedi',exact:true}).click()
  await page.waitForURL(u=>u.origin===origin&&u.pathname!=='/login',{waitUntil:'domcontentloaded'})
  await page.goto(preview,{waitUntil:'domcontentloaded'})
  await ready(page)
  return 'ok'
}
