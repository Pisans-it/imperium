import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validate} from '../pc/control.mjs'
test('Interfaccia locale a comandi limitati',()=>{
 const run=(task,value)=>validate({op:'run',task,value},{status:'idle'})
 assert.deepEqual(run('units','61, 77'),['--units','61, 77'])
 for(const t of ['shell','login','constructor','__proto__','quit'])assert.throws(()=>run(t))
 for(const v of ['61 & dir','--login','../','7;','0'])assert.throws(()=>run('units',v))
 assert.throws(()=>run('bells','31/02/2026'))
 assert.throws(()=>validate({op:'stop',id:1},{id:2,status:'running'}))
 assert.throws(()=>validate({op:'answer',chosen:[3],question:1},{status:'select',options:['a'],question:1}))
})
