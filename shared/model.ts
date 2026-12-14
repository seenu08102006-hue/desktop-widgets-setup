export const titles={today:'Today',progress:'Progress',timer:'Study timer',resources:'Resources',practice:'Coding practice',weekly:'Weekly plan',notes:'Notes & doubts',projects:'Projects',settings:'Settings',lesson:'Study room'}
export type Panel=keyof typeof titles
export const widgets=(Object.keys(titles) as Panel[]).slice(0,8)
export const sessions=['Theory','Coding','Exercises','Project','Revision']
export const mins=[45,60,35,25,15]
export const categories=['Concepts','Definitions','Code','Doubts','Difficult topics','Mistakes & fixes']
export const themes=['Graphite','Midnight','Aubergine']
export const projectNames=['Python API and database application','Machine learning prediction application','PyTorch neural network project','LLM chatbot','PDF-based RAG assistant','Tool-using AI agent with memory','Fine-tuned small language model','Production-ready AI application']
export const deadlines=[15,31,43,55,67,76,83,90]
export const deliverables=[
['Connect to a public API','Store validated results in SQLite','Test failures and document setup'],
['Choose a real dataset and leakage-free split','Train a baseline and a pipeline','Report holdout results and limitations'],
['Prepare labeled data and loaders','Train a PyTorch network','Reload the model and explain two errors'],
['Build a model adapter and prompt','Add chat history and error handling','Evaluate a small conversation set'],
['Load PDFs and index chunks with source IDs','Answer with citations and abstain when evidence is missing','Measure retrieval on five queries'],
['Define a safe tool interface','Persist agent state and handle failures','Evaluate complete multi-step workflows'],
['Prepare a small instruction dataset','Train LoRA on a small model or free notebook','Compare a baseline and document GPU limits'],
['Deploy the API and Docker image','Add tests, logs and monitoring','Document security, cost and rollback']]
export const goals=[
'Build an API client and SQLite store','Test Python tools and APIs','Analyze and clean a dataset','Train and compare baselines',
'Evaluate an ML pipeline','Train a PyTorch network','Evaluate deep learning errors','Understand tokens and attention',
'Build an LLM chatbot','Build and test PDF retrieval','Evaluate a cited RAG assistant','Build a tool-using agent',
'Fine-tune a small model and release a monitored AI API']
export const phases=['PYTHON AND PROGRAMMING FOUNDATIONS','MACHINE LEARNING FUNDAMENTALS','DEEP LEARNING FUNDAMENTALS','LLM FUNDAMENTALS','RAG ENGINEERING','AGENTIC AI','FINE-TUNING AND MODEL OPTIMIZATION','PRODUCTION AI AND MLOPS']
export const phase=(n:number)=>phases[[15,31,43,55,67,76,83,90].findIndex(v=>v>=n)]
export type Bounds={x:number,y:number,width:number,height:number}
export interface Clock {day:number;stage:number;left:number;since:number;rest:boolean}
export interface Assessment {answers:string[];score:number;weak:string[];date:string}
export interface State{
 version:1; start:string; frozen:string; offset:number; day:number; tab:string; theme:string; top:boolean; notify:boolean; rest:number;
 tasks:Record<number,boolean[]>;done:Record<number,string>;notes:Record<string,string>; seconds:Record<number,number>; timer:Clock;
 grades:Record<string,Assessment>; trials:Record<string,string[]>; evidence:Record<number,string>;projects:boolean[][]; repos:string[];
 bounds:Partial<Record<Panel,Bounds>>;hidden:Panel[];pins:Panel[];initialized:boolean
}
export interface Snapshot {state:State;date:string;startup:boolean;message:string}
export function ist(time=Date.now()){return new Date(time+19800000).toISOString().slice(0,10)}
export const moment=(date:string)=>Date.parse(date+'T00:00:00.000Z')
export const daysBetween=(a:string,b:string)=>Math.round((moment(b)-moment(a))/86400000)
export function calendar(s:State,date=ist()){return Math.max(0,Math.min(90,daysBetween(s.start,s.frozen||date)+1-s.offset))}
export function unlock(s:State){for(let n=1;n<=90;n++)if(!s.done[n])return n
return 90}
export function freshClock(day:number):Clock{return {day,stage:0,left:mins[0]*60,since:0,rest:false}}
export function initial():State{return {version:1,start:'2026-12-15',frozen:'',offset:0,day:1,tab:'lesson',theme:themes[0],top:false,notify:false,rest:0,tasks:{},done:{},notes:{},seconds:{},timer:freshClock(1),grades:{},trials:{},evidence:{},projects:projectNames.map(()=>[false,false,false]),repos:projectNames.map(()=>''),bounds:{},hidden:[],pins:[],initialized:false}}
export const weekOf=(n:number)=>Math.ceil(n/7)
export const weekDays=(w:number)=>Array.from({length:w===13?6:7},(_,i)=>(w-1)*7+i+1)
export const pct=(a:number,b:number)=>Math.round(100*a/b)
export function repo(url:string){return /^https:\/\/github\.com\/[a-z\d][a-z\d-]{0,38}\/[\w.-]{1,100}\/?$/i.test(url)&&!url.includes('/..')&&!url.endsWith('/.')}
export function streak(s:State,now:string){const dates=new Set(Object.values(s.done));let k=0
let t=moment(now)-(dates.has(now)?0:86400000)
while(dates.has(new Date(t).toISOString().slice(0,10))){k++;t-=86400000}return k}
export const studyKey=(n:number)=>'d'+n
export const weeklyKey=(w:number)=>'w'+w
export const isReview=(day:number)=>day%7===0
export const canEdit=(s:State)=>!s.frozen&&(calendar(s)>0||Object.keys(s.done).length>0)&&s.day<=unlock(s)
export const completion=(s:State,p:number)=>s.projects[p]?.every(Boolean)&&Boolean(s.evidence[p]?.trim())&&Boolean(s.tasks[deadlines[p]]?.[2])
