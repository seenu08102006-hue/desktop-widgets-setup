import one from './course/1.json'
import two from './course/22.json'
import three from './course/50.json'
import four from './course/71.json'
import links from './course/links.json'
import review from './course/review.json'
import {topicNames,stageFor,stageProjects} from './course/roadmap'
import {goals,weekDays,weekOf,projectNames,deadlines} from '../shared/model'
export const days=[...one,...two,...three,...four].map(([oldTitle,oldTopic,oldTheory,oldCode,oldCases,oldPractice,oldProject,oldQuestion,oldHint],i)=>{
 const day=i+1
 const title=topicNames[i]
 const topic=title
 const stage=stageFor(day)
 const projectName=stageProjects[stage]
 const theory=`Stage ${stage+1}. Learn ${topic}. Define the main ideas, explain when they help, and identify one failure case. Connect today's concept to the ${projectName}.`
 const code=`Implement a small, testable ${topic.toLowerCase()} example in ${stage<3?'Python':'a Python notebook'}; check one ordinary case and one edge case`
 const cases=`ordinary example → expected result; edge case → handled explicitly`
 const practice=`Run the example, record its input and output, and explain how ${topic.toLowerCase()} affects the result.`
 const project=`Add a tested ${topic.toLowerCase()} step to your ${projectName}.`
 const question=`How does ${topic.toLowerCase()} work, and what assumption could make your implementation fail?`
 const hint=`Start with the smallest possible example of ${topic.toLowerCase()}. Verify a boundary case before expanding it.`
 const official=[
  'https://docs.python.org/3/tutorial/','https://scikit-learn.org/stable/user_guide.html',
  'https://docs.pytorch.org/tutorials/','https://huggingface.co/docs/transformers/index',
  'https://docs.llamaindex.ai/','https://langchain-ai.github.io/langgraph/',
  'https://huggingface.co/docs/peft/index','https://fastapi.tiangolo.com/'][stage]
 const docs=official
 const video='Search free video for '+topic
 const watch='https://www.youtube.com/results?search_query='+encodeURIComponent(topic+' tutorial')
 const coding=official
 const reference=official
 const host=(s:string)=>new URL(s).hostname.replace(/^(www|docs)\./,'')
 const platform=(s:string)=>{
  const url=new URL(s)
  const labels:Record<string,string>={'colab.research.google.com':'Google Colab notebook','www.programiz.com':url.pathname.includes('/sql/')?'Online SQL editor':'Online Python editor','learngitbranching.js.org':'Learn Git Branching','docs.docker.com':'Docker getting started','www.learnshell.org':'Shell pipelines','scikit-learn.org':'Scikit-learn examples','numpy.org':'NumPy tutorials','sqlbolt.com':day===14?'SQLBolt · Aggregates':'SQLBolt · Filtering and sorting','exercism.org':day===1?'Hello World in Python':'Currency Exchange in Python'}
  return labels[url.hostname]||url.pathname.split('/').filter(Boolean).at(-1)?.replace(/[-_]/g,' ')||host(s)
 }
 const sources=[
  {category:'Main lesson',label:title+' · '+topic,site:'Study Desk',url:'desk://lesson/day/'+day,slot:'lesson',time:15},
  {category:'Video search',label:video,site:'YouTube',url:watch,slot:2,time:15},
  {category:'Official guide',label:topic,site:host(docs),url:docs,slot:0,time:10},
  {category:'Coding platform',label:platform(coding),site:host(coding),url:coding,slot:3,time:60},
  {category:'Practical exercise',label:practice,site:'Study Desk',url:'desk://practice/day/'+day,slot:'lab',time:45},
  {category:'Project reference',label:project,site:host(reference),url:reference,slot:4,time:25}]
 return {day,title,topic,theory,code,cases,practice,project,question,hint,sources,explanation:theory+' Compare your two test cases and describe what changed.',
  language:[13,14,86].includes(day)?'SQL + Python':day===10?'Git':day===11?'Shell':day===89?'Python + Docker':'Python',
  tasks:[['Theory',topic],['Coding',code],['Practical',practice],['Project',project],['Review',question]]}
})
export type Question={q:string;guide:string;kind:string;day:number}
export function questions(day:number,weekly:boolean):Question[]{
 const wk=weekOf(day)
 function build(n:number){
  const d=days[n-1],samples=d.cases.split('; '),rule=d.theory.split('. ')[0]
  const q=(kind:string,question:string,guide:string)=>({q:question,guide,kind,day:n})
  return [
   q('Concept','Explain '+d.topic.toLowerCase()+' in your own words.',d.theory),
   q('Concept',d.question,d.explanation),
   q('Concept','Why is this principle useful in “'+d.title+'”? '+rule+'.',d.theory+' Connect the principle to the worked example.'),
   q('Concept','Which assumption in this task could fail? '+d.code,d.hint+' Describe a counterexample and a sensible response.'),
   q('Concept','How would you know this project step worked? '+d.project,d.practice+' State an observable result and a limitation.'),
   q('Technical','Predict the result and trace the steps for '+samples[0].split(' →')[0]+'. '+d.code,samples[0]+'. '+d.hint),
   q('Technical','What should happen for the second case, '+samples[1]?.split(' →')[0]+'? Explain why.',samples[1]+'. '+d.hint),
   q('Technical','Write a check that would catch a wrong implementation. '+d.code,'Check both examples, then add an input of your own. '+d.cases),
   q('Coding',d.code+' • '+d.language,'Run both cases and check the actual output. '+d.cases),
   q('Practical',d.practice,'Show a saved result, explain how you checked it and identify one possible error. '+d.project)]
 }
 if(!weekly)return build(day)
 const focus=weekDays(wk).slice(0,6),bank=focus.map(build)
 const theory=Array.from({length:20},(_,i)=>({...bank[i%6][Math.floor(i/6)],kind:'Theory'}))
 const coding=bank.slice(0,5).map(q=>q[8])
 const project=projectNames[deadlines.findIndex(x=>x>=day)]
 return [...theory,...coding,{kind:'Mini-project',day:Math.min(wk*7,90),q:goals[wk-1]+'. '+days[Math.min(wk*7,90)-1].project,guide:'For '+project+', show a reproducible example, a passing case and a failed case. Explain one improvement using your own evidence.'}]
}
