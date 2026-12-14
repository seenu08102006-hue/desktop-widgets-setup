import React,{createContext,useState,useEffect,useContext,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {BookOpen,BookMarked,ChevronLeft,ChevronRight,ChartNoAxesCombined,Timer,LibraryBig,Code2,CalendarDays,NotebookPen,Layers,Settings,Pin,Minus,X,ArrowUpRight,Play,Pause,RotateCcw,Check,ArrowRight,GraduationCap,Flame,FileText,SquareTerminal,Video,FolderGit2,CheckCircle2,Lightbulb,Clock3,Home,LockKeyhole,PencilLine,ChevronDown,ExternalLink} from 'lucide-react'
import {titles,widgets,Snapshot,Panel,State,phase,sessions,mins,weekOf,weekDays,calendar,streak,unlock,themes,goals,pct,repo,categories,projectNames,deliverables,deadlines,completion,canEdit,daysBetween,moment} from '../shared/model'
import {days,questions} from './content'
import {Assistant} from './Assistant'
import {PhoneSettings} from './PhoneSettings'
import type {Reply} from '../shared/guide'
import './style.css'
declare global{interface Window{desk:{tutor:(payload:unknown)=>Promise<Reply>;run:(a:string,p?:unknown)=>Promise<Snapshot>;subscribe:(cb:(s:Snapshot)=>void)=>()=>void}}}
const id=new URLSearchParams(location.search).get('id') as Panel
const icons={today:BookMarked,progress:ChartNoAxesCombined,timer:Timer,resources:LibraryBig,practice:Code2,weekly:CalendarDays,notes:NotebookPen,projects:Layers,settings:Settings,lesson:GraduationCap}
const run=(a:string,p?:unknown)=>window.desk.run(a,p)
// Transparent frameless windows can lose native non-client drag events on Windows.
// Use screen coordinates so moving the window does not change the origin of the gesture.
function dragWindow(e:React.PointerEvent<HTMLElement>){
 if(e.button!==0||!e.isPrimary||(e.target as Element).closest('button'))return
 const el=e.currentTarget,edge=el.dataset.edge||'',pointer=e.pointerId
 const startX=e.screenX,startY=e.screenY,initialX=window.screenX,initialY=window.screenY
 const width=window.outerWidth,height=window.outerHeight
 const minWidth=widgets.includes(id)?265:410
 e.preventDefault()
 el.setPointerCapture(pointer)
 function update(ev:PointerEvent){
  if(ev.pointerId!==pointer)return
  const dx=ev.screenX-startX,dy=ev.screenY-startY
  let x=initialX,y=initialY,w=width,h=height
  if(!edge){x+=dx;y+=dy}
  if(edge.includes('e'))w=Math.max(minWidth,width+dx)
  if(edge.includes('s'))h=Math.max(215,height+dy)
  if(edge.includes('w')){w=Math.max(minWidth,width-dx);x+=width-w}
  if(edge.includes('n')){h=Math.max(215,height-dy);y+=height-h}
  void run('geometry',[x,y,w,h].map(Math.round))
 }
 function finish(ev:PointerEvent){
  if(ev.pointerId!==pointer)return
  if(ev.type==='pointerup')update(ev)
  el.removeEventListener('pointermove',update)
  el.removeEventListener('pointerup',finish)
  el.removeEventListener('pointercancel',finish)
  el.removeEventListener('lostpointercapture',finish)
  if(el.hasPointerCapture(pointer))el.releasePointerCapture(pointer)
 }
 el.addEventListener('pointermove',update)
 el.addEventListener('pointerup',finish)
 el.addEventListener('pointercancel',finish)
 el.addEventListener('lostpointercapture',finish)
}
const open=(page:string)=>run('room',page)
const pad=(n:number)=>String(n).padStart(2,'0')
const mmss=(x:number)=>pad(Math.floor(x/60))+':'+pad(x%60)
const C=createContext<Snapshot>(null!)
function useDesk(){const data=useContext(C),s=data.state,n=s.day,d=days[n-1],w=weekOf(n),tasks=s.tasks[n]||Array(5).fill(false)
 return {...data,s,n,d,w,tasks,done:tasks.filter(Boolean).length,today:calendar(s,data.date),active:unlock(s)}}
function Bar({v}:{v:number}){return <div className="bar"><i style={{width:v+'%'}}/></div>}
function Ring({v,children}:{v:number;children:React.ReactNode}){return <div className="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45"/><circle cx="50" cy="50" r="45" pathLength="100" strokeDasharray={v+' 100'}/></svg><div>{children}</div></div>}
function Box({on}:{on:boolean}){return <span className={'box '+(on?'ticked':'')}>{on&&<Check size={12} strokeWidth={3}/>}</span>}
function Nav(){const {n,s,active,today}=useDesk()
 return <div className="row nav"><button aria-label="Previous day" disabled={n===1} onClick={()=>run('select',n-1)}><ChevronLeft/></button><button title="Return to the first unfinished day" onClick={()=>run('resumeDay')}>Day {pad(n)} <span>/ 90</span></button><button aria-label="Next day" disabled={n===90} onClick={()=>run('select',n+1)}><ChevronRight/></button><small className="end">{s.frozen?'Paused':!today?'Starts '+s.start:s.done[n]?'Completed':n>active?'Preview':n<today?'Catch up':'Week '+pad(weekOf(n))}</small></div>}
function Task({i}:{i:number}){const {d,tasks,s,n}=useDesk();return <button title={d.tasks[i][1]} disabled={!!s.done[n]} className={'task '+(tasks[i]?'done':'')} onClick={()=>run('task',i)}><Box on={tasks[i]}/><span><b>{d.tasks[i][0]}</b> {d.tasks[i][1]}</span></button>}
function Today(){
 const {s,n,d,done,tasks,active,today}=useDesk()
 const next=tasks.findIndex(v=>!v)
 return <><Nav/><h1>{d.title}</h1><div className="row sub"><Clock3/>180 min · {phase(n)}<b className="end">{done*20}%</b></div><Bar v={done*20}/>
 {(!canEdit(s)||n!==today)&&<button className="hint" onClick={()=>s.frozen?run('pausePlan'):run('resumeDay')}>{s.frozen?'Plan paused · Resume':!today?'Plan starts '+s.start:'Calendar day '+today+' · Go to pending day '+active}</button>}
 <div className="tasks">{d.tasks.map((_,i)=><Task key={i} i={i}/>)}</div>
 <div className="push"><div className="row equal"><button className="primary" onClick={()=>run('start')}><Play/>Start learning</button><button onClick={()=>next===1?run('show','practice'):next===3?run('show','projects'):open(next===2?'lab':next===0?'lesson':'day')}>Next task <ArrowRight/></button></div>
 <div className="row equal"><button onClick={()=>open('lesson')}>Lesson</button><button onClick={()=>open('lab')}>Practice</button><button className="link" onClick={()=>open('assistant')}>Ask AI</button></div>
 <div className="row"><button className="link" onClick={()=>open('day')}>Assessment {s.grades['d'+n]?.score??''}</button>{s.done[n]?n<90?<button className="link end" onClick={()=>run('select',n+1)}>Next day <ArrowRight/></button>:<b className="end mint">Finished</b>:<button className="link end" onClick={()=>run('complete')}><CheckCircle2/>Mark completed</button>}</div>
 {n<90&&<button className="upcoming" title={days[n].title} onClick={()=>run('select',n+1)}><small>{n===today?'Tomorrow':'Day '+(n+1)}</small><span>{days[n].title}</span><ChevronRight/></button>}</div></>
}
function Progress(){
 const {s,w,n,date,today}=useDesk(),count=Object.keys(s.done).length,pc=pct(count,90),wk=weekDays(w),projects=deadlines.filter((_,i)=>completion(s,i)).length
 const month=Object.values(s.done).filter(x=>x.startsWith(date.slice(0,7))).length
 const grades=Array.from({length:13},(_,i)=>s.grades['w'+(i+1)])
 return <><div className="row summary"><Ring v={pc}><strong>{pc}%</strong><small>Overall</small></Ring><div><div className="eyebrow">Day {n} of 90</div><h2>{count} completed</h2><p>{90-count} remaining</p><div className="row mint"><Flame/>{streak(s,date)} day streak</div></div></div>
 <div className="row facts"><span><b>{wk.filter(x=>s.done[x]).length}/{wk.length}</b>This week</span><span><b>{month}</b>This month</span><span><b>{projects}/5</b>Projects</span></div>
 <div className="eyebrow">Week {w} milestone</div><h3>{goals[w-1]}</h3>
 <div className="timeline">{deadlines.map((x,i)=><button title={projectNames[i]} key={x} className={completion(s,i)?'passed':n<=x&&n>(deadlines[i-1]||0)?'current':''} onClick={()=>run('select',x)}><i/>D{x}</button>)}</div>
 <div className="row"><h3>Weekly scores</h3><button className="link end" onClick={()=>open('week')}>Review <ChevronRight/></button></div>
 <div className="scores">{grades.map((g,i)=><button key={i} title={'Week '+(i+1)+' · '+(g?g.score+'/100':'No submission')} onClick={()=>run('select',Math.min(90,(i+1)*7))}><i style={{height:(g?Math.max(4,g.score*.4):3)+'px'}}/><small>{g?g.score:'–'}</small></button>)}</div>
 <small>Calendar day {today} · First unfinished {Object.keys(s.done).length===90?'none':'day '+unlock(s)}</small></>
}
function TimerCard(){
 const {s,n}=useDesk(),t=s.timer.day!==n&&canEdit(s)?{day:n,stage:0,left:600,rest:false,since:0}:s.timer,finish=t.stage===5
 const [now,time]=useState(Date.now())
 useEffect(()=>{const i=setInterval(()=>time(Date.now()),1000);return()=>clearInterval(i)},[])
 const clock=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:true,day:'numeric',month:'short'}).format(now)
 const elapsed=s.seconds[t.day]||0
 return <><div className="row"><span className="eyebrow">Day {t.day} · IST</span><small className="end">{clock}</small></div>
 <div className="dial"><Ring v={finish?100:100*(1-t.left/Math.max(t.left,60*(t.rest?s.rest:mins[t.stage]),1))}><small>{finish?'Complete':t.rest?'Break':sessions[t.stage]}</small><strong>{mmss(t.left)}</strong><span>{Math.floor(elapsed/60)} / 180 min</span></Ring></div>
 <div className="row equal"><button className="primary" onClick={()=>run('timer',t.since?'pause':'start')}>{t.since?<Pause/>:<Play/>}{t.since?'Pause':t.day!==n?'Start day '+n:t.rest?'Start break':finish?'Finished':t.left===mins[t.stage]*60?'Start':'Resume'}</button><button onClick={()=>run('timer','reset')}><RotateCcw/>Reset</button></div>
 <div className="schedule">{sessions.map((v,i)=><div className={'row '+(t.stage===i?'active':'')} key={i}><span>{t.stage>i?'✓':pad(i+1)}</span>{v}<b className="end">{mins[i]} min</b></div>)}</div><small>{s.rest?s.rest+' min optional breaks':'No breaks'} · Reset keeps logged minutes</small></>
}
const resIcons=[BookOpen,Video,FileText,SquareTerminal,PencilLine,FolderGit2]
function Resources(){
 const {d,n}=useDesk()
 return <><div className="row"><div className="eyebrow">Day {pad(n)} / Study links</div><span className="tag end">Free</span></div><h2>{d.title}</h2>
 <div className="sources">{d.sources.map((r,i)=>{const Icon=resIcons[i];return <button key={i} title={r.label+' · '+r.url+' · Free'} onClick={()=>typeof r.slot==='string'?open(r.slot):run('url',r.slot)}>
 <span className="square"><Icon/></span><div><small>{r.category} · {r.time}m</small><b>{r.label}</b><small>{r.site}</small></div>{typeof r.slot==='string'?<ChevronRight/>:<ArrowUpRight/>}</button>})}</div>
 <small>Hover for links. Some sites need a free account.</small></>
}
function Practice(){
 const {n,s,d,tasks}=useDesk()
 return <><div className="row"><div className="eyebrow">Day {pad(n)} · {d.language}</div><small className="end">{n<29?'Beginner':n<71?'Intermediate':'Applied'}</small></div>
 <h2>{d.code}</h2><p>{d.topic} · Work through both examples before checking the hint.</p>
 <div className="eyebrow">Test cases / Expected output</div>
 {d.cases.split('; ').map((t,i)=><pre key={i}><small>0{i+1} </small>{t}</pre>)}
 <details><summary><Lightbulb/>Reveal hint</summary><p>{d.hint}</p></details>
 <div className="push"><button className="primary wide" onClick={()=>open('lab')}>Open full exercise <ArrowRight/></button>
 <button className="task" disabled={!!s.done[n]} onClick={()=>run('task',1)}><Box on={tasks[1]}/>I ran and checked my code</button><button className="link" onClick={()=>run('url',3)}>Practice on {d.sources[3].site} <ExternalLink/></button></div></>
}
function Weekly(){
 const {s,n,w,today}=useDesk(),list=weekDays(w)
 const count=list.reduce((k,j)=>k+(s.tasks[j]||[]).filter(Boolean).length,0)
 return <><div className="row nav"><button disabled={w===1} onClick={()=>run('select',Math.max(1,n-7))}><ChevronLeft/></button><strong>Week {pad(w)}</strong><button disabled={w===13} onClick={()=>run('select',Math.min(90,n+7))}><ChevronRight/></button><button className="link end" onClick={()=>run('select',today||1)}>Today</button></div>
 <h3>{goals[w-1]}</h3><div className="row sub">{count} of {list.length*5} tasks <b className="end">{pct(count,list.length*5)}%</b></div><Bar v={pct(count,list.length*5)}/>
 <div className="week">{list.map(j=>{const day=new Date(moment(s.start)+(j-1+s.offset+(s.frozen?daysBetween(s.frozen,new Date(Date.now()+19800000).toISOString().slice(0,10)):0))*86400000).toLocaleDateString('en-GB',{timeZone:'UTC',day:'2-digit',month:'short'})
 return <button className={n===j?'selected':''} key={j} title={days[j-1].tasks.map(([a,b])=>a+' · '+b).join('\n')} onClick={()=>run('select',j)}><small>{day}</small><span>{days[j-1].title}</span>{s.done[j]?<Check/>:j>unlock(s)?<LockKeyhole/>:<small>{(s.tasks[j]||[]).filter(Boolean).length}/5</small>}</button>})}</div>
 <div className="row"><button className="link" onClick={()=>open('lesson')}>Day {n} tasks</button><button className="link end" onClick={()=>open('week')}>Weekly quiz {s.grades['w'+w]?.score??''}<ChevronRight/></button></div>
 <small>{w<13?'Next · '+goals[w]:'Final sprint · Present the assistant'}</small></>
}
function Notes(){
 const {s,n}=useDesk(),[i,set]=useState(0),key=n+'-'+i
 return <><Nav/><div className="chips">{categories.map((v,j)=><button className={j===i?'selected':''} onClick={()=>set(j)} key={j}>{v}{s.notes[n+'-'+j]?' •':''}</button>)}</div>
 <textarea className={i===2?'mono':''} key={key} maxLength={30000} aria-label={categories[i]} defaultValue={s.notes[key]||''} placeholder={['What clicked today?','Term, meaning and example…','Paste a Python snippet…','What still needs an answer?','Which part should I revisit?','What failed? How did I fix it?'][i]} onChange={e=>run('note',[n,i,e.target.value])}/>
 <div className="row"><small>Saved locally · Day {n}</small><span className="end mint"><Check/> Autosave</span></div>
 <select aria-label="Find a saved note" value="" onChange={e=>{if(!e.target.value)return;const [day,type]=e.target.value.split('-').map(Number);set(type);run('select',day)}}><option value="">Find a saved note</option>{Object.keys(s.notes).filter(k=>s.notes[k]).sort((a,b)=>parseInt(a)-parseInt(b)).map(k=><option value={k} key={k}>Day {k.split('-')[0]} · {categories[Number(k.split('-')[1])]}</option>)}</select></>
}
function Projects(){
 const {s,n}=useDesk()
 const [chosen,set]=useState<number|null>(null),i=chosen??deadlines.findIndex(v=>v>=n)
 const ref=useRef<HTMLInputElement>(null)
 return <><div className="row"><span className="eyebrow">Portfolio</span><span className="tag end">{deadlines.filter((_,j)=>completion(s,j)).length} / 8 shipped</span></div>
 <div className="row projectSteps">{projectNames.map((v,j)=><button key={j} title={v} className={j===i?'selected':''} onClick={()=>set(j)}>{completion(s,j)?'✓':pad(j+1)}</button>)}</div>
 <h2>{projectNames[i]}</h2><div className="row sub">Due day {deadlines[i]}<b className="end">{completion(s,i)?'Completed':s.projects[i].filter(b=>!b).length+' tasks pending'}</b></div><Bar v={pct(s.projects[i].filter(Boolean).length,3)}/>
 <div className="tasks">{deliverables[i].map((v,j)=><button key={j} className="task" onClick={()=>run('project',[i,j])}><Box on={s.projects[i][j]}/>{v}</button>)}</div>
 <input key={'proof'+i} placeholder="Evidence · result or demo location" maxLength={2000} defaultValue={s.evidence[i]||''} onChange={e=>run('evidence',[i,e.target.value])}/>
 <small>Requires evidence and the Day {deadlines[i]} practical.</small>
 <div className="row"><input ref={ref} key={'repo'+i} defaultValue={s.repos[i]} placeholder="https://github.com/owner/repo"/><button onClick={()=>run('repo',[i,ref.current?.value])}>Save</button>{s.repos[i]&&<button onClick={()=>run('openRepo',i)}><ExternalLink/></button>}</div></>
}

function Assessment({weekly}:{weekly:boolean}){
 const {s,n,w}=useDesk(),key=weekly?'w'+w:'d'+n,qs=questions(n,weekly),answers=s.trials[key]||[],grade=s.grades[key]
 const last=weekly?s.grades['w'+(w-1)]:null,completed=answers.filter(Boolean).length
 return <><div className="row"><h2>{weekly?'Week '+w+' assessment':'Day '+n+' assessment'}</h2><b className="tag end">{completed}/{qs.length} rated</b></div>
 <p>Answer in your own words or run the exercise first. Open the check, compare your work, then rate it. {weekly?'Theory is worth 40 points, coding 40 and the mini-project 20.':'Each item is worth 10 points.'}</p><Bar v={pct(completed,qs.length)}/>
 {grade&&<div className="callout"><h2>Self-score · {grade.score}/100</h2>{last&&<p>Previous week {last.score}/100 · Change {grade.score-last.score} points</p>}
 <p>{grade.weak.length?'Review '+grade.weak.map(k=>k.startsWith('Day ')?days[parseInt(k.slice(4))-1].title:k).join(', '):'No weak items reported. Test the same idea on a new example.'}</p>
 {grade.weak.length>0&&<p>Retry without the hint. {weekly?days[parseInt(grade.weak[0].slice(4))-1].practice:days[n-1].practice}</p>}</div>}
 {qs.map((it,i)=><div key={i} className="question"><span className="eyebrow">{pad(i+1)} · {it.kind} / D{it.day}</span><h3>{it.q}</h3>
 <details><summary>Check your answer <ChevronDown/></summary><p>{it.guide}</p><div className="row">{['yes','no'].map((a,j)=><button className={answers[i]===a?'selected':''} key={a} onClick={()=>run('answer',[key,i,a])}>{j?'Needs work':'Met the check'}</button>)}</div></details></div>)}
 <button className="primary wide" disabled={completed!==qs.length} onClick={()=>run('grade',weekly?'week':'day')}>Save score · {completed} of {qs.length} rated</button></>
}
function Room(){
 const {s,d,n,w,tasks}=useDesk()
 return <><div className="roomHeader"><Nav/><div className="chips">{['lesson','lab','assistant','day','week'].map((k,i)=><button className={s.tab===k?'selected':''} key={k} onClick={()=>open(k)}>{['Lesson','Practice','AI assistant','Daily assessment','Weekly assessment'][i]}</button>)}</div></div>
 {s.tab==='assistant'?<Assistant day={n} key={n}/>:<section className="room" key={n+s.tab}>
 {s.tab==='lesson'?<><div className="eyebrow">{phase(n)} / {n%7===0?'Review & rest':'Study guide'}</div><h1>{d.title}</h1><h3>{d.topic}</h3><p>{d.theory}</p>
 <div className="callout"><b>Today's objective</b><p>{d.code}. {d.project}</p><p>By the end of the week · {goals[w-1]}.</p></div>
 <div className="row wrap"><button onClick={()=>run('url',2)}><Video/>Watch on YouTube</button><button onClick={()=>run('url',0)}>Read the guide <ArrowUpRight/></button></div>
 <h2>Your five tasks</h2><div className="tasks">{d.tasks.map((_,i)=><Task i={i} key={i}/>)}</div><button className="primary" onClick={()=>open('lab')}>Continue to practice <ArrowRight/></button>
 {n<90&&<small>Next day · {days[n].title}</small>}</>:s.tab==='lab'?<>
 <div className="eyebrow">Coding · {d.language}</div><h1>{d.code}</h1><p>Write your own solution in VS Code. Check both cases, then try one new input.</p>
 <pre>{d.cases.split('; ').join('\n')}</pre><details><summary><Lightbulb/>Show a hint</summary><p>{d.hint}</p></details>
 <div className="row"><button onClick={()=>run('url',3)}>Practice on {d.sources[3].site} <ExternalLink/></button><button onClick={()=>run('task',1)} disabled={!!s.done[n]}><Box on={tasks[1]}/>Code tested</button></div>
 <div className="callout"><h2>Practical exercise</h2><p>{d.practice}</p><p><b>Project deliverable</b> · {d.project}</p><button onClick={()=>run('task',2)} disabled={!!s.done[n]}><Box on={tasks[2]}/>Practical finished</button></div>
 <h3>Explain your result</h3><p>{d.question}</p><details><summary>Compare your reasoning <ChevronDown/></summary><p>{d.explanation}</p></details><button className="primary" onClick={()=>open('day')}>Take the daily assessment <ArrowRight/></button></>:<Assessment weekly={s.tab==='week'}/>}
 </section>}</>
}
function Prefs(){
 const {s,startup,today,active}=useDesk()
 return <><PhoneSettings/><h2>Learning schedule</h2>
 <label>Start date · India time<input type="date" min="2000-01-01" max="2099-12-31" value={s.start} onChange={e=>e.target.value&&run('date',e.target.value)}/></label>
 <p>Calendar day {today} of 90 · First unfinished day {active}. Pausing freezes the calendar. Changing the start date keeps earlier work.</p>
 <div className="row equal"><button onClick={()=>run('pausePlan')}>{s.frozen?'Resume plan':'Pause plan'}</button><button onClick={()=>run('resumeDay')}>Catch up · Day {active}</button></div>
 <label>Break between sessions<select value={s.rest} onChange={e=>run('rest',+e.target.value)}>{[0,3,5,10,15,20,30,45,60].map(i=><option key={i} value={i}>{i?i+' minutes':'No break'}</option>)}</select></label>
 <label>Theme<select value={s.theme} onChange={e=>run('theme',e.target.value)}>{themes.map(k=><option key={k}>{k}</option>)}</select></label>
 {([['top','Keep all widgets on top',s.top],['notify','Notify me when a block ends',s.notify],['startup','Start at Windows sign-in',startup]] as const).map(([k,title,value])=><label key={k}>{title}<input type="checkbox" checked={value} onChange={e=>run(k,e.target.checked)}/></label>)}
 <h2>Widget windows</h2><div className="chips">{widgets.map(k=><button className={s.hidden.includes(k)?'':'selected'} key={k} onClick={()=>run('show',k)}>{titles[k]}</button>)}</div>
 <div className="row wrap"><button onClick={()=>run('all')}>Show all</button><button onClick={()=>run('layout')}>Arrange windows</button><button onClick={()=>run('restart')}>Restart app</button></div>
 <h2>Local data</h2><div className="row wrap"><button onClick={()=>run('export')}>Export backup</button><button onClick={()=>run('import')}>Import backup</button><button className="danger" onClick={()=>run('reset')}>Reset plan</button></div>
 <small>Close hides a window. Use the tray icon to reopen it. Reset and import keep a local copy of your previous data.</small></>
}
const views={today:Today,progress:Progress,timer:TimerCard,resources:Resources,practice:Practice,weekly:Weekly,notes:Notes,projects:Projects,lesson:Room,settings:Prefs}
function App(){
 const [data,setData]=useState<Snapshot>()
 useEffect(()=>{let alive=true;const off=window.desk.subscribe(setData);run('state').then(x=>{if(alive)setData(x)});return()=>{alive=false;off()}},[])
 const main=useRef<HTMLElement>(null)
 useEffect(()=>{if(main.current)main.current.scrollTop=0},[data?.state.day,data?.state.tab])
 if(!data)return null
 const s=data.state,Widget=views[id],Icon=icons[id]
 return <C.Provider value={data}><article className={'panel '+s.theme+' '+id} data-panel={id}>
 <header onPointerDown={dragWindow} title="Drag to move"><Icon/><strong>{titles[id]}</strong><div className="controls">
 {widgets.includes(id)&&<button title="Keep this widget on top" className={s.top||s.pins.includes(id)?'lit':''} onClick={()=>run('pin')}><Pin/></button>}
 {id!=='settings'&&<button title="Settings" onClick={()=>run('show','settings')}><Settings/></button>}
 <button title="Minimize to tray" onClick={()=>run('min')}><Minus/></button><button title="Hide to tray" onClick={()=>run('close')}><X/></button>
 </div></header><main ref={main}><Widget/></main>
 {['n','e','s','w','se','sw','ne','nw'].map(edge=><div className="edge" data-edge={edge} key={edge} onPointerDown={dragWindow} title="Drag to resize"/>)}
 {data.message&&document.hasFocus()&&<aside role="status">{data.message}</aside>}
 </article></C.Provider>
}
createRoot(document.getElementById('root')!).render(<App/>)
