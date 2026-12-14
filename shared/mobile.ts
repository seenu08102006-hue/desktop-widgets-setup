import {State,unlock,streak,ist} from './model'
export type Progress={
 format:'study-progress-v1'; current:number;done:number[];minutes:number;streak:number
 tasks:Record<number,boolean[]>;scores:Record<number,number>;saved:string
}
export type ShareInfo={addresses:string[];url?:string;qr?:string;until?:number;notice?:string}
export function snapshot(s:State):Progress{
 const scores:Record<number,number>={}
 for(let day=1;day<=90;day++){
  const grade=s.grades['d'+day]
  if(grade)scores[day]=grade.score
 }
 return {format:'study-progress-v1',current:unlock(s),done:Object.keys(s.done).map(Number),
  tasks:s.tasks,scores,minutes:Math.floor(Object.values(s.seconds).reduce((total,n)=>total+n,0)/60),
  streak:streak(s,ist()),saved:new Date().toISOString()}
}
function validDay(n:number){return Number.isInteger(n)&&n>=1&&n<=90}
function count(n:number){return Number.isSafeInteger(n)&&n>=0}
export function parseProgress(p:Progress):Progress{
 const invalid=()=>{throw Error('Choose the progress JSON from Mobile companion in Settings.')}
 if(!p||p.format!=='study-progress-v1'||!validDay(p.current)||!count(p.minutes)||!count(p.streak)||
  !Array.isArray(p.done)||p.done.length>90||p.done.some((v,i)=>v!==i+1)||p.current!==Math.min(90,p.done.length+1)||
  typeof p.saved!=='string'||!Number.isFinite(Date.parse(p.saved))||!p.tasks||!p.scores)invalid()
 const tasks:Progress['tasks']={},scores:Progress['scores']={}
 for(const [key,a] of Object.entries(p.tasks)){
  if(!validDay(+key)||!Array.isArray(a)||a.length!==5||a.some(v=>typeof v!=='boolean'))invalid()
  tasks[+key]=a
 }
 for(const [key,n] of Object.entries(p.scores)){
  if(!validDay(+key)||!count(n)||n>100)invalid()
  scores[+key]=n
 }
 return {format:p.format,current:p.current,done:p.done,tasks,scores,minutes:p.minutes,streak:p.streak,saved:p.saved}
}
export type PhoneNotes={format:'study-notes-v1',notes:Record<number,string>}
export function mergeNotes(s:State,p:PhoneNotes){
 if(!p||p.format!=='study-notes-v1'||!p.notes||typeof p.notes!=='object'||Array.isArray(p.notes))
   throw Error('Choose a mobile notes export.')
 const changes:Record<string,string>={}
 for(const [day,note] of Object.entries(p.notes)){
  if(!validDay(+day)||String(+day)!==day||typeof note!=='string'||note.length>4000||!note.trim())throw Error('Invalid mobile note.')
  const key=day+'-0',old=s.notes[key]||'',block='[Mobile · Day '+day+']\n'+note.trim()
  if(('\n\n'+old+'\n\n').includes('\n\n'+block+'\n\n'))continue
  const next=old?old+'\n\n'+block:block
  if(next.length>30000)throw Error('The Day '+day+' Concepts note would exceed 30,000 characters.')
  changes[key]=next
 }
 return changes
}
