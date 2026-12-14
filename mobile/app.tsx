import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {GraduationCap,ChevronRight,BookOpen,Layers3,NotebookPen,ChartColumn,ChevronLeft,Check,ArrowRight,Download,Upload,RotateCw,House,Lightbulb} from 'lucide-react'
import {days,questions} from '../src/content'
import {phase,weekOf} from '../shared/model'
import {parseProgress,Progress,PhoneNotes} from '../shared/mobile'
import './style.css'

declare global {interface Window {StudyPhone?:{save:(text:string)=>void}}}
const linked=location.protocol==='http:'&&/^#[A-Za-z0-9_-]{32}$/.test(location.hash)
const token=linked?location.hash.slice(1):''
const web=location.protocol==='http:'
const pad=(n:number)=>String(n).padStart(2,'0')
const tabs=['Today','Lessons','Cards','Notes','Progress']
const icons=[House,BookOpen,Layers3,NotebookPen,ChartColumn]
function read(key:string,fallback:any){
 try{return JSON.parse(localStorage.getItem('desk-'+key)||'null')??fallback}catch{return fallback}
}
function write(key:string,data:unknown){
 try{localStorage.setItem('desk-'+key,JSON.stringify(data));return true}catch{return false}
}
function loadProgress(){
 try{return web?undefined:parseProgress(read('progress',null))}catch{return undefined}
}
export function Companion(){
 const [progress,setProgress]=useState<Progress|undefined>(loadProgress)
 const [day,setDay]=useState(()=>progress?.current||Number(read('day',1))||1)
 const [tab,setTab]=useState(0)
 const [search,setSearch]=useState('')
 const [notes,setNotes]=useState<Record<number,string>>(()=>read('notes',{}))
 const [ratings,setRatings]=useState<Record<string,boolean>>(()=>read('ratings',{}))
 const [card,setCard]=useState(0)
 const [flipped,flip]=useState(false)
 const [status,setStatus]=useState(linked?'Connecting…':progress?'Snapshot':'Offline')
 const [notice,setNotice]=useState('')
 const [storageOK,setStorageOK]=useState(true)
 const [detail,setDetail]=useState(false)
 const d=days[day-1],current=progress?.current||day
 const done=progress?.done.length||0,checked=progress?.tasks[day]||[]
 const deck=questions(day,false).slice(0,5),q=deck[card]
 const understood=deck.filter((_,i)=>ratings[day+'-'+i]).length
 const noteCount=Object.keys(notes).length
 function keep(key:string,data:unknown){if(!write(key,data))setStorageOK(false)}
 function choose(n:number,next=tab,open=true){
  setDay(n);keep('day',n);setTab(next);setCard(0);flip(false);setDetail(open);setNotice('');window.scrollTo(0,0)
 }
 function navigate(next:number){choose(day,next,false)}
 useEffect(()=>{
  if(!linked)return
  let alive=true,first=true,running=false
  const update=async()=>{
   if(running||!alive)return
   running=true
   const ctl=new AbortController()
   const timer=setTimeout(()=>ctl.abort(),6500)
   try{
    const r=await fetch('/progress',{headers:{Authorization:'Bearer '+token},redirect:'error',signal:ctl.signal,cache:'no-store'})
    if(!r.ok)throw Error()
    const data=parseProgress(await r.json())
    if(alive){
     setProgress(data);setStatus('Connected')
     if(first){setDay(data.current);first=false}
    }
   }catch{if(alive)setStatus('Link offline')}
   finally{clearTimeout(timer);running=false}
  }
  void update()
  const id=setInterval(()=>{if(!document.hidden)void update()},20000)
  window.addEventListener('focus',update)
  return ()=>{alive=false;clearInterval(id);window.removeEventListener('focus',update)}
 },[])
 async function importFile(file?:File){
  if(!file)return
  try{
   if(file.size>100000)throw Error()
   const data=parseProgress(JSON.parse(await file.text()))
   setProgress(data);keep('progress',data);choose(data.current,0);setStatus('Snapshot')
   setNotice('Progress updated from your desktop file.')
  }catch{setNotice('Choose the progress JSON from Settings → Mobile companion, not a full backup.')}
 }
 function editNote(value:string){
  const next={...notes,[day]:value}
  if(!value)delete next[day]
  setNotes(next);keep('notes',next)
 }
 function exportNotes(){
  const payload:PhoneNotes={format:'study-notes-v1',notes:Object.fromEntries(Object.entries(notes).filter(([,v])=>v.trim()))}
  if(!Object.keys(payload.notes).length){setNotice('Write a note before exporting.');return}
  const text=JSON.stringify(payload)
  if(window.StudyPhone){window.StudyPhone.save(text);return}
  const a=document.createElement('a')
  a.download='Study-mobile-notes.json'
  a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)
 }
 function rate(yes:boolean){
  const next={...ratings,[day+'-'+card]:yes}
  setRatings(next);keep('ratings',next)
  const order=[1,2,3,4].map(i=>(card+i)%5)
  setCard(order.find(i=>!next[day+'-'+i])??order[0]);flip(false)
 }
 const nav=<div className="picker">
  <button aria-label="Previous day" disabled={day===1} onClick={()=>choose(day-1)}><ChevronLeft/></button>
  <button onClick={()=>navigate(1)}>Day {pad(day)} <span>/ 90</span></button>
  <button aria-label="Next day" disabled={day===90} onClick={()=>choose(day+1)}><ChevronRight/></button>
 </div>
 return <div className="shell">
 <header><div className="logo"><GraduationCap/></div> Study Desk <span className={status==='Connected'?'live':''}>{status}</span></header>
 <main>
 {notice&&<div role="status" className="alert">{notice}</div>}
 {!storageOK&&<div className="alert">Device storage unavailable. Export notes before closing.</div>}
 {status==='Link offline'&&<div className="alert">Progress refresh paused. Export any notes before opening a new QR link.</div>}
 {tab===0&&<>
 <div className="eyeline">Week {pad(weekOf(day))} · {phase(day)}</div>
 <h1>{progress&&day===current?'Your study plan':'Study session'}</h1>
 <div className="hero">
 <div className="eyeline">Day {pad(day)} of 90</div>
 <h2>{d.title}</h2><p>{d.topic}</p>
 <button className="primary" onClick={()=>choose(day,1)}>Open lesson <ArrowRight/></button>
 </div>
 <div className="duo"><button onClick={()=>navigate(2)}><Layers3/><strong>Flashcards</strong><small>{understood} of 5 learned</small></button>
 <button onClick={()=>navigate(3)}><NotebookPen/><strong>Quick note</strong><small>{notes[day]?'Continue writing':'Save a thought'}</small></button></div>
 {progress&&day!==current&&<button className="wide" onClick={()=>choose(current,0)}>Return to Day {current}<ArrowRight/></button>}
 <div className="heading"><h3>Lesson checklist</h3>{progress&&<small>{checked.filter(Boolean).length} / 5 on PC</small>}</div>
 <section>{d.tasks.map(([key,value],i)=><div className="task" key={key}><i className={checked[i]?'done':''}>{checked[i]?<Check/>:i+1}</i><div><b>{key}</b><p>{value}</p></div></div>)}</section>
 <button className="wide" onClick={()=>navigate(4)}>{progress?'View desktop progress':'Bring in desktop progress'} <ChevronRight/></button>
 </>}
 {tab===1&&!detail&&<>
 <div className="eyeline">Curriculum</div><h1>90 days of AI</h1>
 <input type="search" value={search} placeholder="Find a day, topic or lesson" aria-label="Find lesson" onChange={e=>setSearch(e.target.value)}/>
 <section>{days.filter(x=>(x.title+' '+x.topic+' day '+x.day+' '+pad(x.day)).toLowerCase().includes(search.trim().toLowerCase())).map(x=>
 <button className="item" key={x.day} onClick={()=>choose(x.day,1)}><span>{pad(x.day)}</span><div><b>{x.title}</b><small>{x.topic}</small></div>{progress?.done.includes(x.day)?<Check/>:<ChevronRight/>}</button>)}
 </section><small>All lessons are available for review. Complete tasks and assessments on your PC.</small>
 </>}
 {tab===1&&detail&&<>
 {nav}<div className="eyeline">{phase(day)}</div><h1>{d.title}</h1>
 <section className="paper"><h3>{d.topic}</h3><p>{d.theory}</p><h3 className="accent"><Lightbulb/> Practice approach</h3><p>{d.explanation}</p></section>
 <section className="paper"><h3>{d.language} practice</h3><p>{d.code}</p><pre>{d.cases.split('; ').join('\n')}</pre><details><summary>Show hint</summary><p>{d.hint}</p></details><h3>Try it yourself</h3><p>{d.practice}</p></section>
 <button className="primary" onClick={()=>navigate(2)}>Review with flashcards <ArrowRight/></button>
 </>}
 {tab===2&&<>
 {nav}<div className="eyeline">{d.title}</div><h1>Quick review</h1>
 <div className="heading"><small>{understood} of 5 learned</small><small>Card {card+1} / 5</small></div>
 <div className="segments">{deck.map((_,i)=><button aria-label={'Card '+(i+1)} key={i} onClick={()=>{setCard(i);flip(false)}} className={(i===card?'current ':'')+(ratings[day+'-'+i]?'known':'')}/>)}</div>
 <button className="card" onClick={()=>flip(!flipped)}>
 <span className="eyeline">{flipped?'Answer':'Question'}</span><strong>{flipped?q.guide:q.q}</strong><small><RotateCw/> {flipped?'See question':'Tap to reveal'}</small></button>
 {flipped&&<div className="row"><button onClick={()=>rate(false)}>Review again</button><button className="primary" onClick={()=>rate(true)}>Got it <Check/></button></div>}
 {understood===5&&<div className="alert">All five cards reviewed for Day {day}.</div>}
 <button className="wide" onClick={()=>navigate(3)}>Take a note <NotebookPen/></button>
 </>}
 {tab===3&&<>
 {nav}<div className="eyeline">{d.title}</div><h1>My notes</h1>
 <textarea maxLength={4000} placeholder="What clicked? What do you want to try next?" aria-label="Lesson notes" value={notes[day]||''} onChange={e=>editNote(e.target.value)}/>
 <div className="heading"><small>{web?'Export before leaving this link':'Saved on this device'}</small><small>{notes[day]?.length||0} / 4000</small></div>
 <button className="primary" disabled={!noteCount} onClick={exportNotes}><Download/> Export all notes</button>
 <small>Transfer the JSON file to your PC. In Settings → Mobile companion, choose Import mobile notes. Keep this file private.</small>
 {!!noteCount&&<section>{Object.keys(notes).map(n=><button key={n} className="item" onClick={()=>choose(+n,3)}><span>{pad(+n)}</span><div><b>{days[+n-1].title}</b><small>{notes[+n].slice(0,56)}</small></div><ChevronRight/></button>)}</section>}
 </>}
 {tab===4&&<>
 <div className="eyeline">90-day programme</div><h1>Progress</h1>
 {progress?<><div className="hero"><div className="eyeline">Completed on desktop</div><h2>{done} / 90 days</h2><progress value={done} max="90"/><p>{progress.minutes} minutes studied · {progress.streak} day streak</p>
 <button className="primary" onClick={()=>choose(current,0)}>Open Day {current}<ArrowRight/></button></div>
 <small>Updated {new Date(progress.saved).toLocaleString()}. Complete lessons and submit scores on your PC.</small>
 {!!Object.keys(progress.scores).length&&<section>{Object.entries(progress.scores).reverse().map(([n,score])=><button className="item" key={n} onClick={()=>choose(+n,1)}><span>{pad(+n)}</span><div>{days[+n-1].title}</div>{score}%</button>)}</section>}
 </>:<p>Open Settings → Mobile companion on your PC and export progress. Transfer the file to your phone.</p>}
 {!linked&&<label className="import"><Upload/>Import desktop progress<input type="file" accept=".json,application/json" onChange={e=>{void importFile(e.target.files?.[0]);e.target.value=''}}/></label>}
 <section className="paper"><h3>On this phone</h3><p>{Object.values(ratings).filter(Boolean).length} of 450 flashcards learned<br/>{noteCount} days with notes</p>
 <small>{web?'This browser session is tied to the current link. Export your notes before leaving.':'Flashcards and notes stay on this device. Importing progress keeps both.'}</small></section>
 </>}
 </main>
 <nav>{tabs.map((label,i)=>{const Icon=icons[i];return <button key={label} aria-current={i===tab?'page':undefined} onClick={()=>navigate(i)}><Icon/>{label}</button>})}</nav>
 </div>
}
createRoot(document.getElementById('root')!).render(<Companion/>)

