const assert=require('node:assert/strict')
const fs=require('node:fs')
const model=require('../dist/main/shared/model.js')
const {questions,days}=require('../dist/main/src/content.js')
const all=[1,22,50,71].flatMap(from=>require('../src/course/'+from+'.json'))
const links=require('../src/course/links.json')
assert.equal(all.length,90)
assert.equal(links.length,90)
assert.equal(new Set(all.map(a=>a[0])).size,90)
assert.equal(new Set(all.map(a=>a[5])).size,90)
assert.equal(new Set(all.map(a=>a[6])).size,90)
assert.equal(new Set(days.map(d=>d.explanation)).size,90)
for(const [i,x] of all.entries()){
 const d=days[i],qs=questions(i+1,false)
 assert.equal(qs.length,10)
 assert.equal(qs.filter(q=>q.kind==='Concept').length,5)
 assert.equal(qs.filter(q=>q.kind==='Technical').length,3)
 assert.equal(qs[1].guide,d.explanation)
 assert(d.explanation.length>60)
 assert.equal(d.sources.length,6)
 assert(d.sources.every(r=>r.url.startsWith('https://')||r.url.startsWith('desk://')))
 assert(qs.every(q=>q.guide&&q.q&&!q.q.includes('undefined?')))
 if(i%7===0){
  const weekly=questions(i+1,true)
  assert.equal(weekly.filter(q=>q.kind==='Theory').length,20)
  assert.equal(weekly.filter(q=>q.kind==='Coding').length,5)
  assert.equal(weekly[25].kind,'Mini-project')
  assert(weekly.every(q=>model.weekOf(q.day)===model.weekOf(i+1)))
 }
 assert.equal(x.length,9);assert(x.every(k=>k.trim().length>2))
 assert.equal(x[4].split('; ').length,2,x[0])
 assert.equal(x[0].startsWith('Review'),(i+1)%7===0,x[0])
 assert.equal(links[i].length,5)
 for(const slot of [0,2,3,4]){
  const url=new URL(links[i][slot]);assert.equal(url.protocol,'https:')
  assert.equal(url.username,'');assert.equal(url.password,'')
 }
}
const s=model.initial()
s.start='2026-12-13'
assert.equal(model.ist(Date.parse('2026-12-12T18:29:59Z')),'2026-12-12')
assert.equal(model.ist(Date.parse('2026-12-12T18:30:00Z')),'2026-12-13')
assert.equal(model.calendar(s,'2026-12-20'),8)
s.frozen='2026-12-15'
assert.equal(model.calendar(s,'2026-12-20'),3)
s.frozen='';s.offset=5;assert.equal(model.calendar(s,'2026-12-20'),3)
assert.equal(model.unlock(s),1)
s.done[1]='2026-12-13';s.done[2]='2026-12-14';s.done[4]='2026-12-14'
assert.equal(model.unlock(s),3)
assert.equal(model.streak(s,'2026-12-15'),2)
assert.equal(model.weekDays(13).length,6)
assert.equal(model.mins.reduce((a,b)=>a+b),180)
assert.equal(model.repo('https://github.com/a/repo'),true)
assert.equal(model.repo('file:///x'),false)
assert.equal(model.repo('https://github.com.example.com/a/repo'),false)
s.projects[0]=[true,true,true];assert(!model.completion(s,0))
s.tasks[15]=[true,true,true,true,true];s.evidence[0]='report';assert(model.completion(s,0))
console.log('Passed: 90 individual lessons, 180 coding cases, 12 review days, 360 HTTPS mappings, India midnight, pause, locked progression, streaks, milestones and 180 minutes.')
// Exercise the real JSON and clock code in an isolated temporary profile.
const path=require('node:path')
const os=require('node:os')
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'study-desk-check-'))
const mod=require.resolve('electron')
require.cache[mod]={exports:{app:{getPath:()=>tmp}}}
const db=require('../dist/main/desktop/storage.js')
try{
 const sample=model.initial()
 sample.notes['1-3']='Why use a set?'
 sample.rest=5
 sample.timer.since=1000
 db.write(sample)
 const loaded=db.load()
 assert.equal(loaded.timer.since,0)
 assert.equal(loaded.notes['1-3'],sample.notes['1-3'])
 for(let i=0;i<5;i++){
  const t=sample.timer
  t.since=1000
  db.tick(sample,1000+model.mins[i]*60000)
  assert.equal(t.stage,i+1)
  if(i<4){
   assert(t.rest);t.since=1000;db.tick(sample,301000)
   assert(!t.rest)
  }
 }
 assert.equal(sample.seconds[1],10800)
 assert.equal(sample.timer.left,0)
 db.write(sample)
 db.write(sample)
 const file=db.location()
 fs.writeFileSync(file,'unexpected end')
 assert.equal(db.load().seconds[1],10800)
 assert.equal(db.read(file).timer.stage,5)
 for(const change of [{repos:['file:///evil','','','','']},{trials:{d1:['yes']}},{done:{2:sample.start}},{notes:{'99-0':'invalid'}},{timer:{...sample.timer,left:30}},{grades:{w1:{weak:['Day 98'],date:sample.start,answers:Array(26).fill('yes'),score:100}}}]){
  fs.writeFileSync(file,JSON.stringify({...sample,...change}))
  assert.throws(()=>db.read(file),/valid Study Desk/)
 }
 console.log('Passed: 900 daily and 338 weekly questions, backup recovery, six invalid import cases, 180 minutes excluding breaks.')
}finally{
 fs.rmSync(tmp,{recursive:true,force:true})
}
