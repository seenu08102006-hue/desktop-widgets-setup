const fs=require('node:fs'),path=require('node:path'),readline=require('node:readline/promises');
function schedule(p){
 if(!Number.isInteger(p.days)||p.days<7||p.days>365)throw Error('Choose 7–365 days.');
 if(!Number.isInteger(p.minutes)||p.minutes<30||p.minutes>480)throw Error('Choose 30–480 minutes daily.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(p.start)||new Date(p.start+'T12:00:00Z').toISOString().slice(0,10)!==p.start)throw Error('Enter a valid YYYY-MM-DD start date.');
 if(!p.domain.trim()||!p.topics.length||p.topics.some(t=>!t.trim()))throw Error('Enter a domain and at least one syllabus topic.');
 const weights=[45,60,35,25,15],minutes=weights.map(w=>Math.floor(p.minutes*w/180));
 for(let i=0;minutes.reduce((a,b)=>a+b,0)<p.minutes;i++)minutes[i%5]++;
 const learningDays=Array.from({length:p.days},(_,i)=>i+1).filter(d=>d%7!==0&&d!==p.days);
 const buckets=learningDays.map(()=>[]);
 p.topics.forEach((topic,i)=>buckets[Math.min(buckets.length-1,Math.floor(i*buckets.length/p.topics.length))].push(topic));
 let index=0,last=[];
 return {profile:p,totalHours:p.days*p.minutes/60,sessions:Object.fromEntries(['Theory','Coding','Exercises','Project','Revision'].map((s,i)=>[s,minutes[i]])),days:Array.from({length:p.days},(_,i)=>{
 const day=i+1,date=new Date(p.start+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+i);
 const review=day%7===0||day===p.days,topics=review?last:(buckets[index++]||[]);
 if(topics.length&&!review)last=topics;
 return {day,date:date.toISOString().slice(0,10),type:review?'Assessment and project review':topics.length?'Study':'Practice and buffer',topics:topics.length?topics:last,minutes:p.minutes,deliverable:review?'Reproduce project results, assess weak topics and plan remediation.':'Complete a concrete exercise and integrate one small project improvement.'};
 })};
}
async function main(){
 const rl=readline.createInterface({input:process.stdin,output:process.stdout});
 try{
 const ask=async(q,d)=>((await rl.question(q+(d?' ['+d+']':'')+': ')).trim()||d);
 const p={domain:await ask('Domain','AI Engineering'),goal:await ask('Your goal','Build a portfolio'),background:await ask('Current knowledge','Beginner'),interests:await ask('Interests','Practical projects'),days:Number(await ask('Number of days','90')),minutes:Number(await ask('Minutes per day','180')),start:await ask('Start date YYYY-MM-DD',new Date().toLocaleDateString('en-CA')),topics:(await ask('Syllabus topics in prerequisite order, separated by commas','Python,SQL,Git,NumPy,Pandas,Statistics,Machine learning,Deep learning,LLMs,RAG,Agents,Fine-tuning,Deployment')).split(',').map(s=>s.trim())};
 const plan=schedule(p),out=path.resolve('personal-plan');fs.mkdirSync(out,{recursive:true});
 const stamp=Date.now();const file=path.join(out,'schedule-'+stamp+'.json');fs.writeFileSync(file,JSON.stringify(plan,null,2));
 fs.writeFileSync(path.join(out,'schedule-'+stamp+'.md'),'# '+p.domain+' study schedule\n\n'+plan.totalHours+' total study hours.\n\n'+Object.entries(plan.sessions).map(([s,m])=>s+': '+m+' minutes').join(' · ')+'\n\n'+plan.days.map(d=>'- Day '+d.day+' ('+d.date+'): '+d.type+' — '+d.topics.join(', ')).join('\n'));
 fs.writeFileSync(path.join(out,'copilot-request-'+stamp+'.txt'),'Read .github/copilot-instructions.md and '+file+'. Use my chosen duration, daily minutes, domain, interests and background. Review feasibility before expanding this schedule into specific exercises, answers and project milestones. Update all widget day limits, timers, assessments, storage validation and mobile views to match. Use a new app profile. Build and verify the personalized app before launch. Do not silently use the 90-day baseline.');
 console.log('\nSaved schedule and Copilot request in '+out+'. This is a pacing draft, not a fully authored course. Open the request in Copilot Agent to generate and integrate domain-specific lessons. The existing widget curriculum is not modified by this planner.');
 }finally{rl.close()}
}
module.exports={schedule};if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
