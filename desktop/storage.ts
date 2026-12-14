import {app} from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import {initial,State,Panel,titles,widgets,repo,themes,ist,moment,mins} from '../shared/model'
export const int=(v:unknown,lo:number,hi:number):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=lo&&v<=hi
export const str=(v:unknown,n=30000):v is string=>typeof v==='string'&&v.length<=n
export const date=(d:unknown):d is string=>str(d,10)&&/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(moment(d))&&new Date(moment(d)).toISOString().slice(0,10)===d
export const panel=(x:unknown):x is Panel=>typeof x==='string'&&Object.hasOwn(titles,x)
function dict(o:unknown,key:(k:string)=>boolean,val:(v:any)=>boolean){
 return !!o&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(([k,v])=>key(k)&&val(v))
}
const numeric=(k:string)=>int(+k,1,90)&&String(+k)===k
const key=(k:string)=>/^[dw][1-9]\d?$/.test(k)&&Number(k.slice(1))<=(k[0]==='w'?13:90)
const list=(a:unknown,n:number,check:(x:any)=>boolean)=>Array.isArray(a)&&a.length===n&&a.every(check)
const ratings=(k:string,a:unknown,draft:boolean)=>list(a,k.startsWith('w')?26:10,x=>x==='yes'||x==='no'||(draft&&x===''))
function assessments(obj:unknown,draft:boolean){
 if(!dict(obj,key,()=>true))return false
 return Object.entries(obj as Record<string,any>).every(([k,v])=>{
   if(draft)return ratings(k,v,true)
   if(!v||!date(v.date)||!ratings(k,v.answers,false)||!Array.isArray(v.weak)||v.weak.length>26)return false
   const weekly=k.startsWith('w')
   const score=v.answers.reduce((sum:number,a:string,i:number)=>sum+(a==='yes'?(weekly?(i<20?2:i<25?8:20):10):0),0)
   return v.score===score&&v.weak.every((x:unknown)=>str(x,100)&&(weekly?/^Day ([1-9]|[1-8]\d|90)$/.test(x):!x.startsWith('Day ')))
 })
}
function validTimer(t:State['timer']){
 if(!t||!int(t.day,1,90)||!int(t.stage,0,5)||!int(t.since,0,Number.MAX_SAFE_INTEGER)||typeof t.rest!=='boolean')return false
 if(t.stage===5)return t.left===0&&!t.rest&&t.since===0
 return int(t.left,1,t.rest?3600:mins[t.stage]*60)
}
function validProgress(s:State){
 if(!dict(s.done,numeric,date))return false
 return Object.keys(s.done).every(k=>{
   const n=Number(k)
   return (n===1||!!s.done[n-1])&&s.tasks[n]?.every(Boolean)&&s.grades['d'+n]&&
     ((n%7!==0&&n!==90)||s.grades['w'+Math.ceil(n/7)])
 })
}
function valid(s:State){
 const template=initial()
 return s&&s.version===1&&Object.keys(s).length===Object.keys(template).length&&Object.keys(s).every(k=>Object.hasOwn(template,k))&&date(s.start)&&(s.frozen===''||date(s.frozen))&&int(s.offset,0,40000)&&int(s.day,1,90)&&
 ['lesson','lab','day','week'].includes(s.tab)&&themes.includes(s.theme)&&[s.top,s.notify,s.initialized].every(b=>typeof b==='boolean')&&int(s.rest,0,60)&&
 dict(s.tasks,numeric,v=>list(v,5,b=>typeof b==='boolean'))&&dict(s.notes,k=>/^([1-9]|[1-8]\d|90)-[0-5]$/.test(k),v=>str(v))&&dict(s.seconds,numeric,v=>int(v,0,1e9))&&
 validTimer(s.timer)&&assessments(s.grades,false)&&assessments(s.trials,true)&&validProgress(s)&&dict(s.evidence,k=>/^[0-7]$/.test(k),v=>str(v,2000))&&
 list(s.projects,8,v=>list(v,3,b=>typeof b==='boolean'))&&list(s.repos,8,v=>str(v,240)&&(!v||repo(v)))&&
 dict(s.bounds,panel,v=>v&&int(v.x,-50000,50000)&&int(v.y,-50000,50000)&&int(v.width,200,9000)&&int(v.height,160,9000))&&
 [s.hidden,s.pins].every(a=>Array.isArray(a)&&a.length<=10&&a.every(k=>widgets.includes(k)))
}
export function read(file:string){
 if(fs.statSync(file).size>104857600)throw Error('This backup is too large.')
 const state=JSON.parse(fs.readFileSync(file,'utf8'))
 // Earlier builds used a 10-minute revision block first. Keep their logged time
 // and progress, while starting the focused day with the new five-block clock.
 if(state?.version===1&&state.timer?.stage===0&&state.timer.left===600){state.timer.since=0;state.timer.left=mins[0]*60}
 if(state?.version===1&&Array.isArray(state.projects)&&state.projects.length===5&&Array.isArray(state.repos)&&state.repos.length===5){
   state.projects.push(...Array.from({length:3},()=>[false,false,false]))
   state.repos.push('','','')
 }
 if(!valid(state))throw Error('Select a valid Study Desk v1 backup.')
 state.timer.since=0
 return state as State
}
export function location(){return path.join(app.getPath('userData'),'study-v2.json')}
export function load(){
 const file=location()
 if(!fs.existsSync(file))return initial()
 try{return read(file)}catch{
   const copy=file+'.unreadable-'+Date.now()
   fs.copyFileSync(file,copy)
   if(fs.existsSync(file+'.bak')){
    const recovered=read(file+'.bak')
    fs.copyFileSync(file+'.bak',file)
    return recovered
   }
   throw Error('Study data needs attention. An unreadable copy is preserved in '+copy)
 }
}
export function write(s:State){
 const file=location()
 fs.mkdirSync(path.dirname(file),{recursive:true})
 // The chat is session-only. Keep the saved tab readable by earlier builds.
 fs.writeFileSync(file+'.tmp',JSON.stringify(s.tab==='assistant'?{...s,tab:'lesson'}:s),'utf8')
 if(fs.existsSync(file))fs.copyFileSync(file,file+'.bak')
 // Indexers can briefly hold the freshly written file on Windows.
 for(let retry=0;;retry++){
  try{fs.renameSync(file+'.tmp',file);break}
  catch(err){
   if(retry>=5||!['EPERM','EBUSY','EACCES'].includes((err as NodeJS.ErrnoException).code||''))throw err
   Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,10*2**retry)
  }
 }
}
export function tick(s:State,now=Date.now()){
 const t=s.timer
 if(!t.since)return ''
 const passed=Math.min(t.left,Math.max(0,Math.floor((now-t.since)/1000)))
 if(!passed)return ''
 if(!t.rest)s.seconds[t.day]=(s.seconds[t.day]||0)+passed
 t.left-=passed
 t.since+=passed*1000
 if(t.left>0)return ''
 t.since=0
 if(t.rest){t.rest=false;t.left=mins[t.stage]*60;return 'Break finished. Start the next session.'}
 t.stage++
 if(t.stage>=5)return '180 minutes finished. Review your work before completing the day.'
 t.rest=s.rest>0
 t.left=(t.rest?s.rest:mins[t.stage])*60
 return t.rest?'Session finished. Start your break.':'Session finished. Start the next block when ready.'
}
