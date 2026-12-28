import {test} from 'node:test'
import assert from 'node:assert/strict'
import {receiver,seal} from '../pc/access.mjs'
import {validate} from '../pc/control.mjs'
test('Accesso isolato per profilo, sequenza e contenuto',async()=>{
 const [a,b]=await Promise.all([receiver(),receiver()])
 const email='test@example.invalid',password='demo-12345'
 const value=await seal(a.pub,5,email,password)
 assert.deepEqual(validate({op:'run',task:'access',value},{status:'idle'}),['--phone-access'])
 assert.deepEqual(await a.open(value,5),{email,password})
 await assert.rejects(b.open(value,5))
 await assert.rejects(a.open(value,6))
 await assert.rejects(a.open(value.slice(0,-6)+'000000',5))
 assert.throws(()=>validate({op:'run',task:'access',value:password},{status:'idle'}))
})
