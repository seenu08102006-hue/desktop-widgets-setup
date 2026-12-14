// Exercise the production React bundle with a test-only IPC stand-in.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {initial,ist}=require('../dist/main/shared/model')
const {execFile}=require('node:child_process')
const assert=require('node:assert/strict')
const dir=path.resolve(__dirname,'../dist/ui')
const snapshot={state:initial(),date:ist(),startup:false,message:''}
function harness(data){
 let update
 let connected=false
 window.desk={subscribe:fn=>{update=fn;return ()=>{}},run:async(a,p)=>{
  if(a==='room')data.state.tab=p
  if(a==='select')data.state.day=p
  update(structuredClone(data))
  return structuredClone(data)
 },tutor:async p=>p.action==='models'?(connected?{models:['test:1b']}:{error:'Offline'}):{text:'Model answered '+p.question}}
 const sleep=()=>new Promise(r=>setTimeout(r,120))
 const click=async label=>{
  const el=[...document.querySelectorAll('button')].find(b=>b.innerText===label||b.getAttribute('aria-label')===label)
  if(!el||el.disabled)throw Error(label)
  el.click();await sleep()
 }
 const expect=s=>{if(!document.body.innerText.includes(s))throw Error(s)}
 window.addEventListener('load',async()=>{
  try{
   await sleep()
   await click('AI assistant')
   await click('Show an example');expect('812')
   await click('Quiz me')
   document.querySelector('.answered summary').click();await sleep();expect('concatenate')
   await click('Next day')
   if(document.querySelector('.answered'))throw Error('mixed lessons')
   await click('Previous day');expect('812')
   await click('Clear chat')
   if(document.querySelector('.answered'))throw Error('clear')
   await click('Local AI');expect('Offline');expect('Get Ollama')
   connected=true;await click('Refresh');await click('Explain simply');expect('Model answered')
   await click('Clear chat');await click('Course guide')
   await click('Show an example')
   if(document.querySelector('.tutor').scrollWidth>document.querySelector('main').clientWidth)throw Error('width')
   document.title='PASS'
  }catch(e){document.title='FAIL '+e.message}
 })
}
const server=http.createServer((req,res)=>{
 const url=req.url.split('?')[0]
 if(url==='/'){
  res.setHeader('Content-Type','text/html')
  return res.end(fs.readFileSync(path.join(dir,'index.html'),'utf8').replace('<title>','<script src="/fixture.js"></script><title>'))
 }
 if(url==='/fixture.js'){
  res.setHeader('Content-Type','text/javascript')
  return res.end('('+harness.toString()+')('+JSON.stringify(snapshot)+')')
 }
 if(!/^\/assets\/[\w-]+\.(css|js)$/.test(url)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',url.endsWith('css')?'text/css':'text/javascript')
 fs.createReadStream(path.join(dir,url)).pipe(res)
})
server.listen(0,'127.0.0.1',()=>{
 const browser=process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
 const profile=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'desk-render-'))
 execFile(browser,['--headless','--disable-gpu','--no-first-run','--disable-background-networking','--user-data-dir='+profile,'--window-size=780,790','--virtual-time-budget=5000','--dump-dom','--screenshot='+path.join(__dirname,'assistant-preview.png'),'http://127.0.0.1:'+server.address().port+'/?id=lesson'],{timeout:30000,windowsHide:true},(err,html,stderr)=>{
  server.close()
  const status=html.match(/<title>(.*?)<\/title>/)?.[1]
  if(err||status!=='PASS')console.log(err?.message,stderr.slice(-600),html.slice(-400))
  assert.equal(status,'PASS')
  console.log('PASS compiled study room, examples, quiz, navigation, clear, offline setup, mock model reply')
 })
})
