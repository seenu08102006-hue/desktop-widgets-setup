import {messages,Pair,Reply} from '../shared/guide'

const base='http://127.0.0.1:11434/api/'
const validText=(v:unknown,size:number):v is string=>typeof v==='string'&&v.length<=size&&v.trim().length>0
export class Tutor{
 private pending?:AbortController
 private installed=new Set<string>()
 stop(){this.pending?.abort()}
 async models():Promise<Reply>{
  try{
   const res=await fetch(base+'tags',{redirect:'error',signal:AbortSignal.timeout(3000)})
   if(!res.ok)throw Error()
   const data=await res.json() as {models:{name:string,remote_host?:string,remote_model?:string}[]}
   const local=data.models.filter(m=>validText(m.name,180)&&!m.remote_host&&!m.remote_model&&
     !/cloud|embed|bert/i.test(m.name)&&/^[a-z0-9._:/-]+$/i.test(m.name)).map(m=>m.name)
   this.installed=new Set(local)
   return {models:[...this.installed]}
  }catch{
   this.installed.clear()
   return {error:'Ollama isn’t responding on this PC. Start it, then refresh.'}
  }
 }
 async ask(day:number,model:unknown,question:unknown,history:Pair[]):Promise<Reply>{
  if(!validText(model,180)||!this.installed.has(model)||!validText(question,2400)||
    !Array.isArray(history)||history.length>3||!history.every(t=>t&&validText(t.question,2400)&&validText(t.text,12000)))
   return {error:'Refresh the model list and check the question length.'}
  if(this.pending)return {error:'Wait for the previous answer or stop it.'}
  const control=this.pending=new AbortController()
  const timeout=AbortSignal.timeout(120000)
  try{
   const res=await fetch(base+'chat',{method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',
    signal:AbortSignal.any([control.signal,timeout]),
    body:JSON.stringify({model,messages:messages(day,question,history),stream:false,keep_alive:'2m',
     options:{temperature:0.35,num_predict:640}})})
   if(!res.ok)throw Error()
   const result=await res.json() as {message?:{content:string},done_reason?:string}
   const value=result.message?.content
   if(!validText(value,11900))throw Error()
   return {text:value.trim()+(result.done_reason==='length'?'\n\nResponse limit reached. Ask me to continue.':'')}
  }catch{
   return {error:control.signal.aborted?'Stopped.':timeout.aborted?'The model took over two minutes. Try a smaller model.':'No answer from Ollama. Check the model or switch to Course guide.'}
  }finally{this.pending=undefined}
 }
}
