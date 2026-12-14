import {days} from '../src/content'

export type Answer={text:string,source?:number,reveal?:string}
export type Turn=Answer&{question:string,mode:string}
export type Reply={models?:string[],text?:string,error?:string}
export type Pair={question:string,text:string}
export const prompts=['Explain simply','Show an example','Give me a hint','Quiz me','Summarize']
const common=new Set('the is a an and or about through does do my me can why how in on for with you us of it from to as at are would please this that explain what which tell example code show give simple simply lesson today topic day summarize summary quiz more hint help using use work works difference between like am new learn understand another one again test practice project review together next continue'.split(' '))
function terms(input:string){
 return [...new Set((input.toLowerCase().match(/[a-z][a-z0-9+]*/g)||[])
   .filter(w=>w.length>1&&!common.has(w)).map(w=>w.replace(/ies$/,'y').replace(/([^s])s$/,'$1')))]
}
const index=days.map(d=>({
 title:new Set(terms(d.title+' '+d.topic)),
 body:new Set(terms([d.theory,d.code,d.question,d.explanation,d.hint].join(' ')))
}))
const idf=new Map<string,number>()
for(const row of index)for(const w of new Set([...row.title,...row.body]))idf.set(w,(idf.get(w)||0)+1)

export function match(input:string,current:number){
 const words=terms(input)
 let best=0,score=0
 for(const [i,row] of index.entries()){
  let total=0,hits=0
  for(const word of words){
   const weight=row.title.has(word)?3:row.body.has(word)?1:0
   if(weight){total+=weight*Math.log(91/(idf.get(word)||1));hits++}
  }
  if(hits<Math.ceil(words.length*.4))continue
  if(i+1===current)total*=1.45
  if(total>score){best=i+1;score=total}
 }
 return best
}
export function guide(day:number,question:string,previous?:Turn):Answer{
 const input=question.trim().toLowerCase()
 const explicit=input.match(/\bday\s*(\d+)\b/)
 const quick=prompts.some(p=>p.toLowerCase()===input)
 const action=/\b(quiz|test me|hint|example|summar\w*|practi[sc]e|project|explain|review|simpl\w*|help|again|more)\b/.test(input)
 const found=explicit?Number(explicit[1]):quick?day:match(input,day)
 const follow=previous?.source||day
 const source=found||(!explicit&&(action||/^(why|how|what next|continue)\??$/.test(input))&&terms(input).length===0?follow:0)
 const d=days[source-1]
 if(!d)return {text:'I couldn’t match this to a course topic. Try a topic such as “gradient descent”, a day number, or switch to Local AI for an open-ended question.'}
 const answer=(text:string,reveal?:string)=>({text,source,reveal})
 if(/\b(quiz|test me)\b/.test(input)){
  if(previous?.reveal&&previous.source===source&&previous.text===d.question)return answer(d.code+'\n\nTry the ordinary case first. What result do you expect?',d.explanation)
  return answer(d.question,d.explanation)
 }
 if(/\bhint\b/.test(input))return answer(d.code+'\n\n'+d.hint,d.explanation)
 if(/\b(example|walkthrough|show me|code)\b/.test(input))return answer(d.code+'\n\n'+d.explanation+'\n\nCheck both cases\n'+d.cases.split('; ').join('\n'))
 if(/\b(project|practi[sc]e|next)\b/.test(input))return answer(d.practice+'\n\nProject step\n'+d.project)
 if(/\b(summar\w*|review)\b/.test(input))return answer(d.theory+'\n\nTry this\n'+d.code+'\n\nCheck yourself\n'+d.question,d.explanation)
 return answer((input.startsWith('why')?d.explanation:d.theory)+'\n\n'+d.practice)
}

export function messages(day:number,question:string,history:Pair[]){
 const d=days[day-1]
 const extra=match(question,day)
 const related=extra&&extra!==day?days[extra-1]:null
 const context=[
  'You are a patient AI engineering tutor. Answer the latest question in the learner’s language. Use short plain text, a concrete example and clear steps. For hints, withhold the solution. For a quiz, ask one question and wait for the learner. Admit uncertainty. Never claim you ran code or changed progress.',
  'Current lesson, Day '+day+' / '+d.title+' / '+d.topic,d.theory,d.code,d.cases,d.hint,d.practice,d.project,d.question,d.explanation,
  related?'Related course material from Day '+extra+' / '+related.title+'\n'+related.theory+'\n'+related.explanation:''
 ].join('\n')
 return [{role:'system',content:context},...history.flatMap(t=>[
  {role:'user',content:t.question.slice(0,600)},{role:'assistant',content:t.text.slice(0,1200)}
 ]),{role:'user',content:question}]
}
