const assert=require('node:assert/strict')
const {guide,prompts}=require('../dist/main/shared/guide')
const {Tutor}=require('../dist/main/desktop/tutor')
const worked=require('../src/course/worked.json')
assert.equal(new Set(worked).size,90)
for(let day=1;day<=90;day++){
 for(const q of prompts){
  const reply=guide(day,q)
  assert.equal(reply.source,day)
  assert(!reply.text.includes('undefined\n\nundefined'))
 }
 assert(guide(day,'Show an example').text.includes('Check both cases'))
 assert(guide(day,'Quiz me').reveal.length>20)
}
for(const [q,n] of Object.entries({'logistic regression':25,'day 55':55,'What is a variable?':1,'What are embeddings?':46})){
 const result=guide(1,q)
 assert.equal(result.source,n)
 assert.equal(guide(1,'why?',result).source,n)
}
assert(!guide(1,'explain quantum mechanics').source)
assert(!guide(1,'day 999').source)
async function check(){
 const real=global.fetch
 try{
  const tutor=new Tutor()
  let body
  global.fetch=async(url,opts)=>{
   assert.equal(opts.redirect,'error')
   if(url==='http://127.0.0.1:11434/api/tags')return Response.json({models:[{name:'study:1b'},{name:'other:cloud'},{name:'remote',remote_host:'remote'},{name:'embed-text'}]})
   assert.equal(url,'http://127.0.0.1:11434/api/chat')
   body=JSON.parse(opts.body)
   return Response.json({message:{content:'Simple answer'}})
  }
  assert.deepEqual((await tutor.models()).models,['study:1b'])
  assert((await tutor.ask(1,'other:cloud','Question',[])).error)
  assert((await tutor.ask(1,'study:1b','x'.repeat(2401),[])).error)
  assert(!body)
  const result=await tutor.ask(35,'study:1b','Explain this',[{question:'What?',text:'Previous',secret:'private'}])
  assert.equal(result.text,'Simple answer')
  assert(body.messages[0].content.includes('Day 35'))
  assert(!JSON.stringify(body).includes('private'))
  assert.deepEqual(body.messages.map(m=>m.role),['system','user','assistant','user'])
  global.fetch=async()=>Response.json({message:{content:''}})
  assert((await tutor.ask(1,'study:1b','Hi',[])).error)
  global.fetch=(_,opts)=>new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>reject(Error())))
  const waiting=tutor.ask(1,'study:1b','Hi',[])
  tutor.stop()
  assert.equal((await waiting).error,'Stopped.')
  global.fetch=async()=>{throw Error()}
  assert((await tutor.models()).error)
  console.log('PASS 90 offline lessons, topic search, quiz, mocked Ollama, context filtering, cancellation and failure handling')
 }finally{global.fetch=real}
}
check().catch(err=>{console.error(err);process.exitCode=1})
