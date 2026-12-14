import {app,BrowserWindow,Menu,Tray,screen,ipcMain,shell,dialog,Notification,session,nativeImage,powerMonitor} from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {State,Panel,Bounds,Snapshot,widgets,titles,initial,calendar,daysBetween,unlock,ist,canEdit,freshClock,repo,themes,weekDays,weekOf,deadlines,completion} from '../shared/model'
import {load,write,read,tick,location,date,int,str,panel} from './storage'
import links from '../src/course/links.json'
import {days} from '../src/content'
import {Tutor} from './tutor'
import {PhoneLink} from './mobile'
import {mergeNotes,snapshot} from '../shared/mobile'
const tutor=new Tutor()
const test=process.argv.includes('--self-test')
const restoreCheck=process.argv.includes('--restore-check')
const here=app.getAppPath()
const root=path.join(here,'dist/ui/index.html')
const phone=new PhoneLink(()=>fs.readFileSync(path.join(here,'dist/mobile/index.html')),()=>snapshot(s))
const icon=path.join(here,'assets',process.platform==='win32'?'desk.ico':'desk.png')
const name='Community Study Desk'
app.setName(name)
app.setAppUserModelId('local.study.community')
app.setPath('userData',path.join(app.getPath('appData'),'Community Study Desk'))
if(test){
 const profile=path.join(process.cwd(),'tests','sandbox-profile')
 fs.mkdirSync(profile,{recursive:true})
 app.setPath('userData',profile)
 app.setPath('sessionData',profile)
 app.disableHardwareAcceleration()
}
let s:State, tray:Tray, message='', startup=false, quitting=false, lastDate=ist()
const wins=new Map<Panel,BrowserWindow>()
const log=(t:string)=>{if(test)fs.appendFileSync(path.join(process.cwd(),'tests','desktop.log'),t+'\n')}
let saveId:NodeJS.Timeout,noticeId:NodeJS.Timeout
function persist(){clearTimeout(saveId);if(s)write(s)}
function save(){clearTimeout(saveId);saveId=setTimeout(persist,180)}
function snap():Snapshot{return {state:s,date:ist(),message,startup}}
function sync(){for(const w of wins.values())if(!w.isDestroyed())w.webContents.send('desk:sync',snap())}
function tell(t:string){message=t;clearTimeout(noticeId);noticeId=setTimeout(()=>{message='';sync()},3400)}
function clamp(v:number,min:number,max:number){return Math.min(max,Math.max(min,Math.round(v)))}
function bounds(id:Panel):Bounds{
 const primary=screen.getPrimaryDisplay().workArea
 const i=widgets.indexOf(id)
 const gap=10
 const width=Math.min(363,Math.floor((primary.width-5*gap-60)/4))
 const height=Math.min(488,Math.floor((primary.height-3*gap)/2))
 const left=primary.x+primary.width-4*(width+gap)
 const y=primary.y+Math.max(gap,Math.floor((primary.height-height*2-gap)/2))
 const base=i>=0?{x:left+(i%4)*(width+gap),y:y+Math.floor(i/4)*(height+gap),width,height}:
 {width:id==='lesson'?780:540,height:Math.min(primary.height-40,790),x:primary.x+Math.round(primary.width/2)-(id==='lesson'?390:270),y:primary.y+25}
 const b=s.bounds[id]||base,a=screen.getDisplayMatching(b).workArea
 const w=clamp(b.width,i>=0?265:410,a.width),h=clamp(b.height,215,a.height)
 return {x:clamp(b.x,a.x,a.x+a.width-w),y:clamp(b.y,a.y,a.y+a.height-h),width:w,height:h}
}
function layout(){
 for(const [k,w] of wins){w.setBounds(bounds(k));w.setAlwaysOnTop(s.top||s.pins.includes(k))}
}
function hide(id:Panel){
 if(id==='lesson')tutor.stop()
 if(widgets.includes(id)&&!s.hidden.includes(id))s.hidden.push(id)
 wins.get(id)?.hide();save();trayMenu()
}
function show(id:Panel,foreground=true){
 s.hidden=s.hidden.filter(p=>p!==id)
 const old=wins.get(id)
 if(old){
   if(old.isMinimized())old.restore()
   if(foreground){old.show();old.focus()}else old.showInactive()
   save();trayMenu();return old
 }
 const widget=widgets.includes(id)
 const w=new BrowserWindow({...bounds(id),title:name+' · '+titles[id],icon,show:false,transparent:true,frame:false,
  backgroundColor:'#00000000',resizable:true,minWidth:widget?265:410,minHeight:215,maximizable:false,fullscreenable:false,
  skipTaskbar:process.platform==='win32'&&widget,hasShadow:true,alwaysOnTop:s.top||s.pins.includes(id),webPreferences:{
    preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,devTools:false,webviewTag:false,backgroundThrottling:true}})
 wins.set(id,w)
 w.on('page-title-updated',e=>e.preventDefault())
 w.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 w.webContents.on('will-navigate',e=>e.preventDefault())
 w.webContents.on('will-attach-webview',e=>e.preventDefault())
 w.webContents.on('render-process-gone',(_,details)=>{log(id+' renderer '+details.reason);if(!quitting&&details.reason!=='clean-exit')w.webContents.reload()})
 w.webContents.on('did-fail-load',(_,code,why)=>log(id+' failed '+code+' '+why))
 w.webContents.on('console-message',(event)=>{if(event.level==='error')log(id+' ERROR '+event.message)})
 w.once('ready-to-show',()=>{if(!s.hidden.includes(id)){if(foreground)w.show();else w.showInactive()}})
 // Continuous events include programmatic changes. The Windows-only
 // "resized" event is emitted at the end of a manual resize.
 const remember=()=>{
   if(quitting||w.isDestroyed()||w.isMinimized()||w.isMaximized())return
   const b=w.getBounds()
   if(b.width<200||b.height<160||b.x<=-30000||b.y<=-30000)return
   s.bounds[id]=b;save()
 }
 w.on('move',remember);w.on('resize',remember)
 w.on('moved',remember);w.on('resized',remember)
 w.on('minimize',trayMenu);w.on('restore',trayMenu)
 w.on('close',e=>{if(!quitting){e.preventDefault();hide(id)}})
 w.on('closed',()=>wins.delete(id))
 void w.loadFile(root,{query:{id}})
 trayMenu();return w
}
function trayMenu(){
 if(!tray)return
 tray.setContextMenu(Menu.buildFromTemplate([
  {label:'Show all widgets',click:()=>{widgets.forEach(id=>show(id,false));sync()}},
  {label:'Hide all widgets',click:()=>{widgets.forEach(hide);sync()}},
  {type:'separator'},...widgets.map(id=>({label:titles[id],type:'checkbox' as const,checked:!s.hidden.includes(id)&&!wins.get(id)?.isMinimized(),click:()=>{
    const w=wins.get(id);if(!w||w.isMinimized()||!w.isVisible())show(id);else hide(id);sync()}})),
  {type:'separator'},{label:'Settings & backup',click:()=>{show('settings')}},{label:'Quit AI Study Desk',click:()=>app.quit()}
 ]))
}
function signInLink(){
 return path.join(app.getPath('appData'),'Microsoft','Windows','Start Menu','Programs','Startup','Community Study Desk.lnk')
}
function startupActive(){
 if(process.platform!=='win32')return false
 const link=signInLink()
 if(!fs.existsSync(link))return false
 const current=shell.readShortcutLink(link)
 return current.target.toLowerCase()===process.execPath.toLowerCase()&&
  (app.isPackaged?current.args==='':current.args==='"'+here+'"')
}
function setLogin(value:boolean){
 if(test)return
 if(process.platform!=='win32')throw Error('Automatic login setup is Windows-only. Use your operating system login-item settings for a packaged app.')
 const link=signInLink()
 if(fs.existsSync(link)&&!startupActive()){
  const other=shell.readShortcutLink(link)
  if(path.basename(other.target).toLowerCase()!=='ai study desk.exe'||!value)
   throw Error('A different Windows shortcut already uses this name.')
 }
 if(value){
  fs.mkdirSync(path.dirname(link),{recursive:true})
  const ok=shell.writeShortcutLink(link,'create',{target:process.execPath,cwd:path.dirname(process.execPath),
    args:app.isPackaged?'':'"'+here+'"',description:'AI Study Desk · 90-day learning widgets',appUserModelId:'local.study.aiworkbench'})
  if(!ok||!startupActive())throw Error('Windows could not save the study shortcut.')
 }else if(startupActive())fs.unlinkSync(link)
 // Remove only the previous version's named entry to avoid duplicate starts.
 app.setLoginItemSettings({openAtLogin:false,path:process.execPath,args:app.isPackaged?[]:[here],name:'CommunityStudyDesk'})
 startup=startupActive()
 if(value&&!s.initialized){s.initialized=true;persist()}
 tell(startup?'Start at Windows sign-in enabled.':'Start at Windows sign-in disabled.')
}
function adopt(){
 // Retire only the previous project's matching Rainmeter startup shortcut.
 const old=path.join(app.getPath('appData'),'Microsoft','Windows','Start Menu','Programs','Startup','AI Engineering Study Workspace.lnk')
 const backup=path.join(app.getPath('userData'),'Previous Rainmeter startup.lnk')
 if(fs.existsSync(old)){
  const target=shell.readShortcutLink(old).target
  const expected=path.resolve(here,'../AIStudyWorkspace/Rainmeter/Rainmeter.exe')
  const packaged=path.resolve(path.dirname(process.execPath),'../../../AIStudyWorkspace/Rainmeter/Rainmeter.exe')
  if([expected,packaged].some(file=>file.toLowerCase()===target.toLowerCase())){
    fs.mkdirSync(app.getPath('userData'),{recursive:true})
    if(!fs.existsSync(backup))fs.renameSync(old,backup)
  }
 }
 s.initialized=true;persist()
}
function select(n:number){
 if(s.day!==n)tutor.stop()
 tick(s)
 if(s.timer.day!==n&&s.timer.since)s.timer.since=0
 s.day=n
}
function timer(action:string){
 tick(s)
 if(action==='pause'){s.timer.since=0;return}
 if(!canEdit(s))throw Error('Return to the first unfinished day or resume the plan.')
 if(action==='reset'){s.timer=freshClock(s.day);return}
 if(action!=='start')throw Error('Invalid timer command.')
 if(s.timer.day!==s.day)s.timer=freshClock(s.day)
 if(s.timer.stage>=5)throw Error('All five blocks are complete. Reset to start another cycle.')
 if(!s.timer.since)s.timer.since=Date.now()
}
async function confirm(w:BrowserWindow,text:string){
 return (await dialog.showMessageBox(w,{type:'question',message:text,buttons:['Cancel','Confirm'],defaultId:0,cancelId:0})).response===1
}
function demand(v:unknown,msg='Invalid input'):asserts v{if(!v)throw Error(msg)}
function edit(){demand(canEdit(s),'This is a preview. Resume your plan or finish Day '+unlock(s)+' first.')}
async function act(id:Panel,a:string,p:any){
 const w=wins.get(id)!
 const n=s.day
 switch(a){
 case 'state':return
 case 'geometry':{
  demand(Array.isArray(p)&&p.length===4&&int(p[0],-50000,50000)&&int(p[1],-50000,50000)&&int(p[2],200,9000)&&int(p[3],160,9000))
  if(w.isMinimized()||w.isMaximized())return
  s.bounds[id]={x:p[0],y:p[1],width:p[2],height:p[3]}
  w.setBounds(bounds(id))
  s.bounds[id]=w.getBounds()
  save();return
 }
 case 'min':w.minimize();trayMenu();return
 case 'close':hide(id);break
 case 'show':demand(panel(p));show(p);break
 case 'all':widgets.forEach(k=>show(k,false));break
 case 'restart':demand(id==='settings'&&!test);app.relaunch({args:app.isPackaged?[]:[here]});app.quit();return
 case 'room':demand(['lesson','lab','day','week','assistant'].includes(p));s.tab=p;show('lesson');break
 case 'ollamaSetup':demand(id==='lesson');await shell.openExternal('https://ollama.com/download');return
 case 'pin':demand(widgets.includes(id));s.pins=s.pins.includes(id)?s.pins.filter(v=>v!==id):[...s.pins,id];w.setAlwaysOnTop(s.top||s.pins.includes(id));break
 case 'select':demand(int(p,1,90));select(p);break
 case 'resumeDay':select(unlock(s));break
 case 'timer':demand(str(p,10));timer(p);break
 case 'start':timer('start');show('timer',false);s.tab='lesson';show('lesson');break
 case 'task':{
  edit();demand(int(p,0,4));const tasks=s.tasks[n]??=Array(5).fill(false)
  demand(!s.done[n],'This day is complete. You can still review it.')
  tasks[p]=!tasks[p];break}
 case 'complete':{
  edit();demand(n===unlock(s)&&!s.done[n],'This day is already complete.')
  demand(s.tasks[n]?.every(Boolean),'Finish all five tasks, including the practical, first.')
  demand(s.grades['d'+n],'Submit the daily assessment first.')
  if(n%7===0||n===90)demand(s.grades['w'+weekOf(n)],'Submit the weekly assessment first.')
  tick(s);s.done[n]=ist();s.timer.since=0
  if(n<90){s.day=n+1;s.timer=freshClock(n+1)}
  tell(n===90?'Roadmap finished.':'Day '+n+' complete. Day '+(n+1)+' and its timer are ready.');persist();break}
 case 'note':demand(Array.isArray(p)&&int(p[0],1,90)&&int(p[1],0,5)&&str(p[2]));s.notes[p[0]+'-'+p[1]]=p[2];break
 case 'repo':demand(Array.isArray(p)&&int(p[0],0,7)&&str(p[1],240)&&(!p[1]||repo(p[1])),'Enter https://github.com/owner/repo');s.repos[p[0]]=p[1];tell('Repository saved');break
 case 'openRepo':demand(int(p,0,7)&&repo(s.repos[p]));await shell.openExternal(s.repos[p]);return
 case 'project':demand(Array.isArray(p)&&int(p[0],0,7)&&int(p[1],0,2));s.projects[p[0]][p[1]]=!s.projects[p[0]][p[1]];break
 case 'evidence':demand(Array.isArray(p)&&int(p[0],0,7)&&str(p[1],2000));s.evidence[p[0]]=p[1];break
 case 'url':demand(int(p,0,4)&&p!==1);{
  const url=days[n-1].sources[p===0?2:p===2?1:p===3?3:5].url;demand(url.startsWith('https://'));await shell.openExternal(url);return}
 case 'answer':{
  edit()
  demand(id==='lesson'&&Array.isArray(p)&&p.length===3&&(p[0]==='d'+n||p[0]==='w'+weekOf(n))&&int(p[1],0,p[0][0]==='d'?9:25)&&['yes','no'].includes(p[2]))
  const trial=s.trials[p[0]]??=Array(p[0][0]==='d'?10:26).fill('');trial[p[1]]=p[2];break}
 case 'grade':{
  edit();const weekly=p==='week',wk=weekOf(n),k=weekly?'w'+wk:'d'+n
  demand(weekly||p==='day')
  if(weekly)demand(unlock(s)>=Math.min(90,wk*7),'Complete the focused days before submitting this weekly review.')
  const answers=s.trials[k]
  demand(answers?.length===(weekly?26:10)&&answers.every(x=>['yes','no'].includes(x)),'Rate every answer and practical task first.')
  const weak=new Set<string>()
  let score=0
  answers.forEach((v,i)=>{
    if(v==='yes')score+=weekly?(i<20?2:i<25?8:20):10
    else weak.add(weekly?'Day '+(i===25?Math.min(90,wk*7):(wk-1)*7+(i<20?i%6:i-20)+1):['Core idea','Use case','Reasoning','Limitations','Interpretation','Test cases','Implementation','Debugging','Coding','Practical'][i])
  })
  s.grades[k]={score,weak:[...weak],answers:[...answers],date:ist()}
  tell('Assessment saved · '+score+'/100');persist();break}
 case 'pausePlan':
  if(s.frozen){s.offset+=Math.max(0,daysBetween(s.frozen,ist()));s.frozen=''}
  else{timer('pause');s.frozen=ist()}break
 case 'date':demand(date(p));tick(s);s.start=p;s.offset=0;if(s.frozen)s.frozen=ist();if(!calendar(s))s.timer.since=0;tell('Start date saved');break
 case 'top':case 'notify':demand(typeof p==='boolean');s[a]=p;if(a==='top')layout();break
 case 'theme':demand(str(p,20)&&themes.includes(p));s.theme=p;break
 case 'rest':demand(int(p,0,60));s.rest=p;break
 case 'startup':demand(id==='settings'&&typeof p==='boolean');setLogin(p);break
 case 'layout':s.bounds={};layout();break
 case 'export':{
  demand(id==='settings');const pick=await dialog.showSaveDialog(w,{defaultPath:'AI-Study-'+ist()+'.json',filters:[{name:'Study backup',extensions:['json']}]})
  if(pick.filePath&&!pick.canceled){tick(s);fs.writeFileSync(pick.filePath,JSON.stringify(s,(key,value)=>key==='tab'&&value==='assistant'?'lesson':value,2));tell('Backup exported')}break}
 case 'import':case 'reset':{
  demand(id==='settings');let next:State=initial()
  if(a==='import'){const pick=await dialog.showOpenDialog(w,{properties:['openFile'],filters:[{name:'Study backup',extensions:['json']}]})
    if(pick.canceled)return
    next=read(pick.filePaths[0])
  }
  if(!await confirm(w,a==='reset'?'Reset study progress, projects, timer and notes? A local backup will be kept.':'Restore this backup and replace current progress? A local copy will be kept.'))return
  persist();fs.copyFileSync(location(),location()+'.before-'+a+'-'+Date.now()+'.json')
  if(a==='reset')Object.assign(next,{theme:s.theme,top:s.top,bounds:s.bounds,pins:s.pins,hidden:s.hidden,notify:s.notify,rest:s.rest})
  phone.stop();tutor.stop();s=next;s.initialized=true;layout();for(const k of widgets)s.hidden.includes(k)?hide(k):show(k,false);persist()
  for(const win of wins.values())win.webContents.reload()
  tell('Study plan updated');break}
 default:throw Error('Unsupported action')
 }
 save();sync()
}
ipcMain.handle('desk:phone',async(e,action,ip)=>{
 const w=wins.get('settings')
 if(!w||e.sender!==w.webContents||!e.senderFrame||e.senderFrame!==e.sender.mainFrame||
    fileURLToPath(e.senderFrame.url)!==root)throw Error('Untrusted window')
 try{
  if(action==='start')return await phone.start(ip)
  if(action==='stop')phone.stop()
  if(action==='export'){
   const pick=await dialog.showSaveDialog(w,{defaultPath:'Study-progress-'+ist()+'.json',filters:[{name:'Phone progress',extensions:['json']}]})
   if(pick.filePath&&!pick.canceled){
    fs.writeFileSync(pick.filePath,JSON.stringify(snapshot(s)))
    return {...phone.info(),notice:'Progress saved. Open the file in the companion’s Progress tab.'}
   }
  }
  if(action==='notes'){
   const pick=await dialog.showOpenDialog(w,{properties:['openFile'],filters:[{name:'Mobile notes',extensions:['json']}]})
   if(!pick.canceled&&pick.filePaths[0]){
    const file=pick.filePaths[0]
    demand(fs.statSync(file).size<=2200000,'Mobile notes file is too large.')
    const data=JSON.parse(fs.readFileSync(file,'utf8'))
    const count=Object.keys(mergeNotes(s,data)).length
    if(!count)return {...phone.info(),notice:'No new notes in this file.'}
    const before=s
    if(await confirm(w,'Append mobile notes to Concepts for '+count+' day(s)? Existing text will be kept.')){
     demand(before===s,'Your plan changed. Reopen the notes file.')
     const changes=mergeNotes(s,data)
     persist()
     fs.copyFileSync(location(),location()+'.before-mobile-'+Date.now()+'.json')
     Object.assign(s.notes,changes)
     persist();sync();wins.get('notes')?.webContents.reload()
     return {...phone.info(),notice:'Mobile notes added to Concepts.'}
    }
   }
  }
  return phone.info()
 }catch(err){return {...phone.info(),notice:err instanceof SyntaxError?'Choose a valid mobile notes file.':err instanceof Error?err.message:'Could not complete transfer.'}}
})
app.on('before-quit',()=>phone.stop())
ipcMain.handle('desk:tutor',async(e,p)=>{
 if(e.sender!==wins.get('lesson')?.webContents||!e.senderFrame||e.senderFrame!==e.sender.mainFrame||
    fileURLToPath(e.senderFrame.url)!==root||!p||typeof p!=='object')throw Error('Untrusted request')
 if(p.action==='stop'){tutor.stop();return {}}
 demand(s.tab==='assistant'&&s.day===p.day)
 if(p.action==='models')return tutor.models()
 demand(p.action==='ask')
 return tutor.ask(s.day,p.model,p.question,p.history)
})
ipcMain.handle('desk:action',async(e,a,p)=>{
 const pair=[...wins].find(([,w])=>w.webContents===e.sender)
 if(!pair||!e.senderFrame||e.senderFrame!==e.sender.mainFrame||fileURLToPath(e.senderFrame.url)!==root||!str(a,24))throw Error('Untrusted window')
 try{await act(pair[0],a,p)}catch(err){tell(err instanceof Error?err.message:'Could not finish the action.');sync()}
 return snap()
})
function pulse(){
 const note=tick(s)
 if(lastDate!==ist()&&!s.frozen&&!s.timer.since&&s.done[s.day])select(unlock(s))
 if(note){tell(note);if(s.notify&&Notification.isSupported())new Notification({title:name,body:note,icon}).show()}
 if(note||s.timer.since||lastDate!==ist()){lastDate=ist();sync();if(note||Date.now()%10000<1100)persist()}
}
function boot(){
 session.defaultSession.setPermissionRequestHandler((_,__,cb)=>cb(false))
 session.defaultSession.setPermissionCheckHandler(()=>false)
 Menu.setApplicationMenu(null)
 s=test&&!restoreCheck?initial():load()
 if(!test&&!s.frozen)s.day=unlock(s)
 startup=!test&&startupActive()
 if(!test){
  try{tray=new Tray(nativeImage.createFromPath(icon).resize({width:24,height:24}));tray.setToolTip(name);tray.on('double-click',()=>show('settings'))}catch{tray=undefined}
  if(process.platform!=='win32')Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'Study Desk',submenu:[{label:'Settings',click:()=>show('settings')},{label:'Show widgets',click:()=>widgets.forEach(id=>show(id,false))},{role:'quit'}]}]))
  try{if(process.argv.includes('--enable-login')&&!s.initialized)setLogin(true)}catch(err){dialog.showErrorBox('Study Desk startup',String(err))}
 }
 for(const id of widgets)if(!s.hidden.includes(id))show(id,false)
 trayMenu();persist()
 setInterval(pulse,1000)
 powerMonitor.on('suspend',()=>{timer('pause');persist();sync()})
 screen.on('display-metrics-changed',()=>layout())
 screen.on('display-removed',()=>layout())
 if(test)void selfTest()
}
app.on('window-all-closed',()=>{})
app.on('before-quit',()=>{quitting=true;if(s){tick(s);s.timer.since=0;persist()}})
if(!test&&!app.requestSingleInstanceLock())app.quit()
else{app.on('second-instance',()=>{if(s)show('settings')});app.whenReady().then(boot).catch(e=>{log(String(e));if(!test)dialog.showErrorBox(name,String(e));app.exit(1)})}
async function selfTest(){
 try{
  const w=show('settings',false);show('lesson',false)
  for(const [id,win] of wins){
   for(let i=0;i<120;i++){
    if(!win.webContents.isLoading()&&await win.webContents.executeJavaScript("!!document.querySelector('main')"))break
    await new Promise(r=>setTimeout(r,100))
   }
   const details=await win.webContents.executeJavaScript("({text:document.body.innerText.slice(0,65),width:document.documentElement.scrollWidth,ok:!!document.querySelector('main'),bridge:!!window.desk,noNode:typeof require==='undefined',drag:getComputedStyle(document.querySelector('header')).getPropertyValue('-webkit-app-region'),scroll:document.querySelector('main').scrollHeight-document.querySelector('main').clientHeight})")
   log(id+' '+JSON.stringify(details));demand(details.ok&&details.noNode&&details.bridge,'render '+id)
   let image=await win.webContents.capturePage()
   for(let i=0;i<25&&(image.isEmpty()||image.toPNG().length<7500);i++){
    await new Promise(r=>setTimeout(r,100))
    image=await win.webContents.capturePage()
   }
   demand(!image.isEmpty()&&image.toPNG().length>7500,'empty frame '+id)
   if(!restoreCheck)fs.writeFileSync(path.join(process.cwd(),'tests',id+'.png'),image.toPNG())
  }
  const t=wins.get('today')!,before=t.getBounds()
  const requested={x:91,y:75,width:340,height:420}
  const matches=(b?:Bounds)=>!!b&&(['x','y','width','height'] as const).every(k=>Math.abs(b[k]-requested[k])<=1)
  if(restoreCheck){
   log('restored '+JSON.stringify(before))
   demand(matches(before)&&s.notes['1-0']==='saved'&&s.tasks[1][0]&&s.grades.d1.score===100,'restore')
   log('PASS restart, saved bounds, notes and assessments')
  }else{
   const lesson=wins.get('lesson')!
   const ui=(js:string)=>lesson.webContents.executeJavaScript(js)
   const waitFor=async(js:string)=>{
    for(let i=0;i<60;i++){
     if(await ui(js))return
     await new Promise(r=>setTimeout(r,60))
    }
    throw Error('Assistant UI '+js)
   }
   await t.webContents.executeJavaScript("[...document.querySelectorAll('button')].find(b=>b.innerText==='Ask AI').click()")
   await waitFor("!!document.querySelector('.tutor')")
   const click=(label:string)=>ui("[...document.querySelectorAll('.tutor button')].find(b=>b.innerText==="+JSON.stringify(label)+").click()")
   await click('Show an example')
   await waitFor("document.querySelector('.answered')?.innerText.includes('812')")
   await click('Quiz me')
   await waitFor("!!document.querySelector('.answered summary')")
   await ui("document.querySelector('.answered summary').click()")
   await waitFor("document.querySelector('.answered details')?.innerText.includes('concatenate')")
   fs.writeFileSync(path.join(process.cwd(),'tests','assistant.png'),(await lesson.webContents.capturePage()).toPNG())
   await act('lesson','select',2)
   await waitFor("document.querySelector('.tutorTopic')?.innerText.includes('branching')&&!document.querySelector('.answered')")
   await act('lesson','select',1)
   await waitFor("document.querySelectorAll('.answered').length===2")
   await ui("document.querySelector('[aria-label=\"Clear chat\"]').click()")
   await waitFor("!document.querySelector('.answered')")
   persist();demand(read(location()).tab==='lesson','compatible save')
   await act('lesson','room','lesson')
   log('PASS assistant entry, example, quiz reveal, separate lesson chats, clear and backup compatibility')
   await act('today','geometry',[requested.x,requested.y,requested.width,requested.height]);await new Promise(r=>setTimeout(r,650))
   log('geometry '+JSON.stringify({before,requested,actual:t.getBounds(),saved:s.bounds.today,disk:read(location()).bounds.today}))
   demand(matches(t.getBounds())&&matches(s.bounds.today)&&matches(read(location()).bounds.today),'move or resize')
   await act('today','select',2);demand(!canEdit(s),'lock');await act('today','resumeDay',null)
   await t.webContents.executeJavaScript("document.querySelector('button.task').click()")
   await new Promise(r=>setTimeout(r,220))
   demand(s.tasks[1]?.[0],'renderer click via IPC')
   for(let i=1;i<5;i++)await act('today','task',i)
   demand(!s.done[1],'auto complete')
   for(let i=0;i<10;i++)await act('lesson','answer',['d1',i,'yes'])
   await act('lesson','grade','day');await act('notes','note',[1,0,'saved'])
   timer('start');s.timer.since-=2700000;tick(s);demand(s.timer.stage===1&&s.timer.left===3600,'timer')
   await act('today','complete',null);demand(unlock(s)===2&&s.day===2&&s.timer.day===2&&Number(s.timer.left)===2700,'unlock and fresh timer')
   persist();demand(read(location()).notes['1-0']==='saved','backup')
   const original=s
   s=initial()
   for(let day=1;day<=90;day++){
    select(day)
    demand(canEdit(s)&&unlock(s)===day,'curriculum day '+day)
    s.tasks[day]=Array(5).fill(true)
    s.trials['d'+day]=Array(10).fill('yes')
    await act('lesson','grade','day')
    if(day%7===0||day===90){
     let blocked=false
     try{await act('today','complete',null)}catch{blocked=true}
     demand(blocked&&!s.done[day],'weekly gate')
     const k='w'+weekOf(day)
     s.trials[k]=Array(26).fill('yes');s.trials[k][4]='no';s.trials[k][20]='no'
     await act('lesson','grade','week')
     demand(s.grades[k].score===90&&s.grades[k].weak.length===2,'weekly calculation')
    }
    await act('today','complete',null)
   }
   demand(Object.keys(read(location()).done).length===90,'full backup')
   s=original;persist()
   log('PASS ten windows, bounds, timer, notes, renderer IPC, all 90 manual completions and 13 weekly gates')
  }
  app.quit()
 }catch(e){log('FAIL '+String(e));app.exit(1)}
}
