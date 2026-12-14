import React,{useEffect,useRef,useState} from 'react'
import {Sparkles,ArrowUp,ChevronDown,RefreshCw,Trash2,BookOpen,ExternalLink,Square} from 'lucide-react'
import {guide,prompts,Turn} from '../shared/guide'
import {days} from './content'
import './assistant.css'

// Only this renderer holds chat text. Retain each lesson across tab changes.
const sessions=new Map<number,Turn[]>()
let preferred=''
export function Assistant({day}:{day:number}){
 const [turns,setTurns]=useState(()=>sessions.get(day)||[])
 const [draft,setDraft]=useState('')
 const [local,setLocal]=useState(!!preferred)
 const [models,setModels]=useState<string[]>([])
 const [model,setModel]=useState(preferred)
 const [busy,setBusy]=useState(false)
 const [checking,setChecking]=useState(false)
 const [error,setError]=useState('')
 const active=useRef(true)
 const pending=useRef(false)
 const list=useRef<HTMLDivElement>(null)
 const field=useRef<HTMLTextAreaElement>(null)
 const d=days[day-1]
 async function refresh(){
  setChecking(true);setError('')
  try{
   const r=await window.desk.tutor({action:'models',day})
   const available=r.models||[]
   setModels(available)
   setModel(available.includes(preferred)?preferred:available[0]||'')
   if(!available.length)setError(r.error||'No chat model found. Download a model in Ollama and refresh.')
  }catch{setError('Reopen the assistant to check Ollama.')}
  finally{setChecking(false)}
 }
 useEffect(()=>{
  active.current=true
  if(local)void refresh()
  return ()=>{active.current=false;if(pending.current)void window.desk.tutor({action:'stop'})}
 },[local])
 useEffect(()=>{
  if(list.current)list.current.scrollTop=list.current.scrollHeight
 },[turns,busy])
 function save(value:Turn[]){
  sessions.set(day,value);setTurns(value)
 }
 const ready=!busy&&(!local||(!checking&&!!model))
 async function ask(value:string){
  const question=value.trim()
  if(!ready||!question||pending.current)return
  setError('')
  if(!local){
   save([...turns,{question,mode:'Course guide',...guide(day,question,turns.at(-1))}].slice(-30))
   setDraft('');field.current?.focus();return
  }
  pending.current=true;setBusy(true);setDraft(question)
  try{
   const history=turns.filter(t=>t.mode===model).slice(-3).map(({question,text})=>({question,text}))
   const r=await window.desk.tutor({action:'ask',day,question,model,history})
   if(!active.current)return
   if(!r.text){setError(r.error||'No reply. Try again.');return}
   preferred=model
   save([...turns,{question,mode:model,text:r.text}].slice(-30))
   setDraft('')
  }catch{if(active.current)setError('Could not send. Reopen this lesson and retry.')}
  finally{pending.current=false;setBusy(false);requestAnimationFrame(()=>field.current?.focus())}
 }
 return <section className="tutor" aria-label="AI study assistant">
  <div className="row wrap">
   <span className="square"><Sparkles/></span>
   <div className="tutorTopic"><h2>AI study assistant</h2><small>Day {day} · {d.topic}</small></div>
   <div className="chips switchMode">
    {['Course guide','Local AI'].map((label,i)=><button key={label} disabled={busy||checking} aria-pressed={local===!!i}
     className={local===!!i?'selected':''} onClick={()=>{setError('');if(!i)preferred='';setLocal(!!i)}}>{label}</button>)}
   </div>
   {!!turns.length&&<button title="Clear this lesson’s chat" aria-label="Clear chat" disabled={busy} onClick={()=>{save([]);setError('')}}><Trash2/></button>}
  </div>
  {local&&<div className="setup">
   <div className="row wrap">
    {models.length>0&&<select aria-label="Ollama model" value={model} disabled={busy||checking} onChange={e=>setModel(e.target.value)}>{models.map(m=><option key={m}>{m}</option>)}</select>}
    <button disabled={busy||checking} onClick={refresh}><RefreshCw/>{checking?'Checking…':'Refresh'}</button>
    <small>Ollama on this PC · Check AI answers</small>
   </div>
   {!checking&&!models.length&&<div className="install">
    <b>Set up local chat</b>
    <span>Install and open Ollama. In PowerShell, download a chat model, then click Refresh.</span>
    <code>ollama pull qwen2.5:1.5b</code>
    <button onClick={()=>window.desk.run('ollamaSetup')}>Get Ollama for Windows <ExternalLink/></button>
   </div>}
  </div>}
  <div ref={list} className="thread" role="log" aria-live="polite">
   {!turns.length&&(!local||model)&&<div className="welcome">
    <div className="eyebrow">{local?'Local chat':'Offline · 90 lessons'}</div>
    <h1>{d.title}</h1>
    <p>{local?'Ask about this lesson, paste a short code sample, or try a practice question.':'Search the course or work through today’s example. Switch to Local AI for generated answers and follow-up questions.'}</p>
   </div>}
   {turns.map((turn,i)=><div className="exchange" key={i+turn.question}>
    <div className="asked">{turn.question}</div>
    <div className="answered">
     <b className="row">{turn.source?<BookOpen/>:<Sparkles/>}{turn.source?'Day '+turn.source+' · '+days[turn.source-1].topic:turn.mode}</b>
     <div>{turn.text}</div>
     {turn.reveal&&<details><summary>Show explanation <ChevronDown/></summary><p>{turn.reveal}</p></details>}
    </div>
   </div>)}
   {busy&&<small role="status">Waiting for {model}…</small>}
  </div>
  {error&&<div className="danger" role="alert">{error}</div>}
  <div className="chips suggestions">{prompts.map(q=><button disabled={!ready} key={q} onClick={()=>ask(q)}>{q}</button>)}</div>
  <div className="compose">
   <textarea aria-label="Ask a question" ref={field} value={draft} disabled={busy} maxLength={2400} onChange={e=>setDraft(e.target.value)}
    placeholder={local?'Ask about '+d.topic.toLowerCase()+'…':'Try “Why?” or “Explain precision and recall”'}
    onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void ask(draft)}}}/>
   {busy?<button onClick={()=>window.desk.tutor({action:'stop'})}><Square/> Stop</button>:<button className="primary" aria-label="Send question" disabled={!ready||!draft.trim()} onClick={()=>ask(draft)}><ArrowUp/> Send</button>}
  </div>
  <small>Shift + Enter for a new line · Chats clear when you quit{local?' · Last 3 exchanges shared with this model':''}</small>
 </section>
}
