const assert=require('node:assert/strict')
const fs=require('node:fs')
const {snapshot,parseProgress,mergeNotes}=require('../dist/main/shared/mobile')
const {initial,ist}=require('../dist/main/shared/model')
const {PhoneLink}=require('../dist/main/desktop/mobile')
const state=initial()
state.notes['1-0']='desktop secret'
state.repos[0]='repository secret'
state.done[1]=ist()
state.tasks[1]=Array(5).fill(true)
state.grades.d1={score:90}
state.seconds[1]=150
const sample=snapshot(state)
assert.equal(sample.current,2)
assert.equal(sample.minutes,2)
assert.equal(sample.scores[1],90)
assert(!JSON.stringify(sample).includes('secret'))
assert.deepEqual(parseProgress(sample),sample)
for(const patch of [{current:0},{done:[2]},{tasks:{1:[false]}},{scores:{1:101}}])assert.throws(()=>parseProgress({...sample,...patch}))
const data={format:'study-notes-v1',notes:{1:'phone',90:'finish'}}
const edits=mergeNotes(state,data)
assert(edits['1-0'].startsWith('desktop secret'))
assert.equal(state.notes['1-0'],'desktop secret')
Object.assign(state.notes,edits)
assert.deepEqual(mergeNotes(state,data),{})
for(const notes of [{0:'bad'},{91:'bad'},{1:'x'.repeat(4001)},{3:false}])assert.throws(()=>mergeNotes(state,{...data,notes}))
const html=fs.readFileSync('dist/mobile/index.html','utf8')
const js=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'))
new Function(js)
assert(!js.includes('</script>'))
assert(!html.includes('script src='))
async function test(){
 const link=new PhoneLink(()=>Buffer.from(html),()=>snapshot(state),()=>['127.0.0.1'])
 try{
  await assert.rejects(link.start('0.0.0.0'))
  const info=await link.start('127.0.0.1')
  const url=new URL(info.url)
  assert(info.qr.startsWith('data:image/svg+xml;base64,'))
  const opts={headers:{authorization:'Bearer '+url.hash.slice(1)}}
  assert.equal(await (await fetch(url)).text(),html)
  const target=url.origin+'/progress'
  assert.equal((await fetch(target)).status,404)
  assert.equal((await fetch(target,{...opts,method:'POST'})).status,403)
  assert.equal((await fetch(target,{headers:{...opts.headers,origin:'https://other.invalid'}})).status,403)
  const reply=await (await fetch(target,opts)).json()
  assert.equal(reply.current,2)
  assert(!JSON.stringify(reply).includes('secret'))
  state.seconds[1]=360
  assert.equal((await (await fetch(target,opts)).json()).minutes,6)
  link.stop()
  assert(!link.info().url)
  await assert.rejects(fetch(target,opts))
  console.log('PASS progress, note imports, HTML bundle, QR creation, loopback sharing, access restrictions and stop')
 }finally{link.stop()}
}
test().catch(e=>{console.error(e.message);process.exitCode=1})
