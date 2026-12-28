// One public key per agent process, rotated after each submission.
const enc=new TextEncoder()
const rsa={name:'RSA-OAEP',hash:'SHA-256'}
const b64=data=>btoa(String.fromCharCode(...new Uint8Array(data)))
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
export async function receiver(){
 const pair=await crypto.subtle.generateKey({...rsa,modulusLength:3072,publicExponent:new Uint8Array([1,0,1])},false,['encrypt','decrypt'])
 const pub=b64(await crypto.subtle.exportKey('spki',pair.publicKey))
 return {pub,async open(payload,seq){
   const [wrapped,iv,data]=payload.split('.')
   const raw=await crypto.subtle.decrypt(rsa,pair.privateKey,bytes(wrapped))
   const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt'])
   new Uint8Array(raw).fill(0)
   const plain=new Uint8Array(await crypto.subtle.decrypt(params(bytes(iv),seq),key,bytes(data)))
   try{return validate(JSON.parse(new TextDecoder().decode(plain)))}finally{plain.fill(0)}
 }}
}
function params(iv,seq){
 if(!Number.isSafeInteger(seq)||iv.length!==12)throw Error('Richiesta non valida')
 return {name:'AES-GCM',iv,additionalData:enc.encode('imperium/alatin/1/'+seq)}
}
function validate({email,password}){
 if(typeof email!=='string'||email.length>254||!/^[^\s@]+@[^\s@]+$/.test(email)||
    typeof password!=='string'||!password||password.length>256)throw Error('Controlla email e password.')
 return {email,password}
}
export async function seal(pub,seq,email,password){
 const publicKey=await crypto.subtle.importKey('spki',bytes(pub),rsa,false,['encrypt'])
 if(publicKey.algorithm.modulusLength!==3072)throw Error('Aggiorna il programma sul PC.')
 const raw=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12))
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt'])
 const wrapped=await crypto.subtle.encrypt(rsa,publicKey,raw)
 raw.fill(0)
 const plain=enc.encode(JSON.stringify(validate({email,password})))
 try{
   const data=await crypto.subtle.encrypt(params(iv,seq),key,plain)
   return [wrapped,iv,data].map(b64).join('.')
 }finally{plain.fill(0)}
}
