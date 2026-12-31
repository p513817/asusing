const multiDayDemo=typeof location!=='undefined'&&/(?:^|[?&])demo=multi-day(?:&|$)/.test(location.search)
const $=id=>document.getElementById(id),app=$('app'),modal=$('modal'),names=['首頁','行事曆','分組','活動','投票','公告欄'],key='asusing_public_demo_v1'+(multiDayDemo?'_multi_day':'')
function initialData(source){
 const {groups,courses,events,polls,announcements,term}=source
 const index=new Map(polls.map((p,i)=>[p.id,i]))
 const details={}
 const rows=courses.map((c,i)=>{
  details[i]={links:c.resources||[],teacher:c.teacher,teacherIds:c.teacherIds,tentative:!!c.tentative,sections:c.sections,from:c.from,to:c.to,place:c.room,practice:c.practice}
  return [c.date,c.title,c.type,c.group,c.plan||'',c.questions||[]]
 })
 return {user:demoConfig.demoUser||groups[0]?.members[0]||'',term,groups:groups.map(g=>g.members.slice()),codes:groups.map(g=>g.id),labels:groups.map(g=>g.label),
  teachers:source.teachers||[],courses:rows,details,news:announcements.map(n=>[n.date,n.category,n.title,n.body,!!n.pinned,n.link||'']),
  polls:polls.map(p=>[p.title,p.max,p.options,p.counts||p.options.map(()=>0),p.deadline||'',p.group||'all',p.label||p.title,p.participants||0]),
  events:events.map(s=>[s.date,s.title,s.group,s.poll==null?null:index.get(s.poll),s.style??2,s.subtitle||'',s.start,s.end,s.place||'',s.description||'']),
  votes:{},leave:{},serial:1,eventGroups:{},nick:[],answers:[],retired:[],off:[],review:{},rsvp:{},classSetup:true,eventSeed:2,dataVersion:1}
}
function addDemoEvents(source,state){
 // Only restore links for unchanged legacy demo announcements.
 for(const row of state.news||[]){
  if(row.length>5)continue
  const original=source.announcements.find(n=>n.date===row[0]&&n.category===row[1]&&n.title===row[2]&&n.body===row[3])
  row[5]=original?.link||''
 }
 if(state.eventSeed===2)return state
 // Append only. Registrations reference existing array positions.
 const additions=source.events.filter(event=>event.seedVersion===2)
 const rows=initialData({...source,events:additions,courses:[]}).events
 for(const row of rows){
  if(!state.events.some(item=>item[0]===row[0]&&item[1]===row[1]))state.events.push(row)
 }
 state.eventSeed=2
 return state
}
function loadStateBase(source,saved){
 if(saved?.dataVersion===1&&Array.isArray(saved.groups)&&Array.isArray(saved.courses))return addDemoEvents(source,saved)
 const base=initialData(source)
 if(!saved||!Array.isArray(saved.groups)||!Array.isArray(saved.courses))return base
 const merged={...base,...saved,eventSeed:saved.eventSeed}
 // Older exports left some fixture fields implicit. Complete matching rows only.
 merged.details={...(saved.details||{})}
 merged.courses.forEach((row,i)=>{
  const original=base.courses[i]
  if(!original||original[0]!==row[0])return
  row[2]??=original[2]
  row[3]??=original[3]
  merged.details[i]={...base.details[i],...merged.details[i]}
 })
 merged.polls.forEach(row=>{
  const match=base.polls.find(p=>p[0]===row[0])
  if(match)for(const k of [4,5,6,7])row[k]??=match[k]
 })
 merged.dataVersion=1
 return addDemoEvents(source,merged)
}
// Lesson questionnaires became ordinary forms linked to their course. Run once per state; answers move with the questions, and a form without a deadline closes on the lesson day like the old pending list.
function splitLessonSurveys(state){
 if(state.surveySplit===1)return state
 state.details??={};state.relations??=[];state.answers??=[]
 const total=state.courses.length
 for(let i=0;i<total;i++){
  const row=state.courses[i],x=state.details[i]||{}
  if(x.standalone||x.removed||!row[5]?.length)continue
  const n=state.courses.length
  state.courses.push([row[0],row[1]+' 問卷',row[2],row[3],'',row[5]])
  state.details[n]={standalone:true,links:[],start:x.start||'',until:x.until||row[0],once:!!x.once,anon:!!x.anon,cancel:!!x.cancel,teacher:x.teacher,place:x.place,practice:''}
  for(const r of state.answers)if(r.i===i)r.i=n
  state.relations.push(['course:'+i,'form:'+n])
  row[5]=[]
  for(const k of ['start','until','once','anon'])delete x[k]
 }
 state.surveySplit=1
 return state
}
function loadState(source,saved){
 const state=splitLessonSurveys(loadStateBase(source,saved))
 // Initialize old snapshots once, independently of later timetable edits.
 if(!state.termRange){
  const dates=state.courses.flatMap(([day],i)=>state.details[i]?.standalone||state.details[i]?.removed?[]:[day]).sort()
  const year=new Date(clubNow()+28800000).getUTCFullYear()
  const {start,end}=demoConfig.calendar
  const clamp=d=>d<start?start:d>end?end:d
  state.termRange=source.termRange?{...source.termRange}:{
   start:clamp((dates[0]?.slice(0,7)||year+'-01')+'-01'),
   end:clamp(dates.length?new Date(Date.UTC(+dates.at(-1).slice(0,4),+dates.at(-1).slice(5,7),0)).toISOString().slice(0,10):year+'-12-31')
  }
 }
 pruneDeletedLinks(state)
 return state
}
const demoParams=typeof location!=='undefined'?new URLSearchParams(location.search):null
const playMode=demoParams?.get('demo')==='play'
const playNames=['Luna','Noah','Mia','Evan','Joy','Iris','Leo','Zoe','Owen','Ella','Grace','Ryan','Chloe','Max','Ava','Ian','Ruby','Jack','Lily','Kai']
const playScenes=[
 {id:'full',full:true,category:'快速體驗',label:'完整體驗',annual:true,date:'2027-05-20',hint:'資料最完整。看 41 筆課程與 5 場活動，切到 Luna 可報名、投票和填表。'},
 {id:'versions',category:'快速體驗',label:'多版本展示',annual:true,date:'2027-05-20',hint:'用三個示意版本體驗快速跳轉、展開與收合。示意內容不會列入實際發行紀錄。'},
 {id:'term',category:'快速體驗',label:'年度課程',annual:true,date:'2027-03-12',hint:'選擇不同班級查看課表，或從歷史課程回顧體驗課。'},
 {id:'empty',category:'快速體驗',label:'全站空白',date:'2026-12-19',hint:'從學員管理新增群組，或建立第一堂全社課程。'},
 {id:'start',category:'課程與分班',label:'分班前',annual:true,date:'2027-01-08',hint:'切換到尚未分班的新學員，查看聲音鑑定與全社課程。'},
 {id:'parallel',category:'課程與分班',label:'多班並行',annual:true,date:'2027-05-20',hint:'查看 5 月 26、27 日的平行課，確認請假或複製課程測試衝突提醒。'},
 {id:'yearEnd',category:'課程與分班',label:'年度回顧',annual:true,date:'2027-12-01',hint:'查看各月歷史課程。成果發表日期待定，尚未排入行事曆。'},
 {id:'open',category:'活動與投票',label:'報名開放',date:'2026-12-19',hint:'報名冬日小唱會、投票，或請假後切回管理員確認收到。'},
 {id:'summer',category:'活動與投票',label:'社團活動',annual:true,date:'2027-06-08',hint:'切換到學員報名交流活動、投票，再回到管理員查看名單。'},
 {id:'closed',category:'活動與投票',label:'投票結束',date:'2026-12-24',hint:'查看安可曲票選結果，或處理 Noah 的請假。'},
 {id:'changes',category:'狀態變化',label:'課務異動',annual:true,full:true,date:'2027-05-20',hint:'在課程管理恢復 6 月 23 日的中文 A 課程。請假管理可比較待確認、已確認和 Luna 已撤回的紀錄。'},
 {id:'deadline',category:'狀態變化',label:'截止當天',annual:true,full:true,date:'2027-05-28',hint:'切到 Luna，今天仍可投暖聲練習，報名午間合唱排練後可在首頁填聲部調查。切到 Noah，對照已投票、已填表和已報名。'},
 {id:'live',category:'狀態變化',label:'活動當天',annual:true,full:true,date:'2027-05-29',hint:'午間合唱正在進行。查看今天三場活動的狀態，並比較昨天截止的暖聲投票和聲部調查。'},
]
const playScene=playMode&&(
 playScenes.find(scene=>scene.id===demoParams.get('scene'))||playScenes.find(scene=>scene.id==='full')
)
const clubNow=()=>playMode?Date.parse(playScene.date+'T12:00:00+08:00'):Date.now()
const versionPreview=playScene?.id==='versions'
// These fixtures never enter the release manifest or the read history.
function previewReleases(admin){
 return [
  {tag:'v1.2.0',date:'2027-05-20',items:[
   {category:'新增功能',title:admin?'Excel 排課':'課程教材',text:admin?'一次匯入多堂課，送出前可以逐步核對班級與老師。':'從課程詳情查看補充教材與回家作業。'},
   {category:'體驗改善',title:'行事曆',text:'同一天有多場行程時，左右滑動即可切換。'}]},
  {tag:'v1.1.0',date:'2027-04-16',items:[
   {category:'新增功能',title:'活動報名',text:admin?'從活動詳情查看報名名單。':'報名社團活動後，可在截止前撤回。'},
   {category:'問題修正',title:'日期顯示',text:'修正手機上跨月活動的日期換行問題。'}]},
  {tag:'v1.0.0',date:'2027-03-01',items:[
   {category:'新增功能',title:admin?'學員管理':'我的班級',text:admin?'建立班級、調整班長與移動學員。':'在個人資訊查看班長和同班學員。'},
   {category:'新增功能',title:'請假紀錄',text:admin?'查看請假原因並批次確認收到。':'在個人資訊查看請假紀錄和確認狀態。'}]}
 ]
}
function seedFullPlayground(state,scene){
 const [a,b]=state.groups
 const lesson=state.courses.findIndex(c=>c[0]==='2027-05-27'&&c[3]==='B')
 const leaveKey=b[1]+':'+lesson
 state.leave[leaveKey]=[b[1],lesson,'家庭活動']
 state.review[leaveKey]=true
 const rehearsalDay=scene==='deadline'||scene==='live'
 const [title,start,end]=rehearsalDay?['午間合唱排練','12:00','14:00']:['午後合唱排練','14:00','16:00']
 const warmup=state.polls.push(['想加強哪一種暖聲練習？',1,['氣息','共鳴','音準'],[0,0,0],rehearsalDay?'2027-05-28':'2027-05-24','all','暖聲練習',0])-1
 const spring=state.polls.push(['最喜歡哪個春季單元？',1,['節奏','咬字','合唱'],[0,0,0],'2027-05-14','all','春季回顧',0])-1
 const voices=['高音','中音','低音']
 const form=state.courses.push(['2027-05-29','合唱排練聲部調查','大班課','all','',[
  {title:'想練習哪個聲部？',kind:'單選',opts:voices,must:true}
 ]])-1
 state.details[form]={standalone:true,links:[],start:'2027-05-18',until:'2027-05-28'}
 const rehearsal=state.events.push(['2027-05-29',title,'all',warmup,2,'CHOIR',start,end,'302 音樂教室','請先填寫聲部調查。',false,form])-1
 state.events.push(
  ['2027-05-29','晨間暖聲','all',null,1,'WARM UP','10:00','11:00','302 音樂教室','一起練習呼吸與共鳴。'],
  ['2027-05-29','獨唱練習夜','all',null,0,'SOLO','19:00','20:30','多功能演藝廳','帶一首自選曲上台。'],
  ['2027-05-15','春季分享會','all',spring,1,'SPRING','14:00','16:00','多功能演藝廳','回顧春季練習。'])
 if(scene==='changes'){
  const lessonOn=date=>state.courses.findIndex(c=>c[0]===date&&c[3]==='A')
  state.details[lessonOn('2027-06-23')].cancel=true
  state.leaveLog=[[a[0],lessonOn('2027-05-26'),'原訂行程已改期']]
  state.details[form].start='2027-05-22'
 }
 const participants=[a[1],b[0],b[2]]
 state.rsvp[rehearsal]=scene==='changes'?[]:participants
 state.rsvp[0]=[a[2],b[1]]
 participants.forEach((user,i)=>{
  state.votes[user+':'+spring]=[i===0?0:2]
  state.votes[user+':'+warmup]=[i]
  if(scene!=='changes')state.answers.push({i:form,u:user,values:[[voices[i]]]})
 })
 state.news.unshift(
  ['2027-05-19','活動','合唱排練開放報名','5 月 29 日下午一起練唱，請先填寫聲部調查。',true,'event:'+rehearsal],
  ['2027-05-16','活動','春季單元票選結果','看看大家最喜歡的練習單元。',false,'poll:'+spring])
}
function createPlayProvider(){
 // The page owns both stores. Never resolve browser storage in the playground.
 const values=new Map()
 const store={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}
 return ClubServices.mockProvider(key,demoConfig.admin,()=>store,()=>store)
}
const services=ClubServices.create(playMode?createPlayProvider():
 ClubServices.mockProvider(key,demoConfig.admin,()=>localStorage,()=>sessionStorage))
let db=loadState(JSON.parse(JSON.stringify(playScene?.annual?annualData:demoData)),services.state.load())
normalizeLeaves(db)
db.relations ??= []
if(playMode){
 if(playScene.id==='empty'){
  db=loadState({term:'新學期',groups:[],courses:[],events:[],polls:[],announcements:[]},null)
  db.user=''
 }else{
  db.nick=db.groups.flat().slice(0,playNames.length).map((user,i)=>[user,playNames[i]])
  if(playScene.annual){
   const full=playScene.full
   if(full||playScene.id==='summer'){
    db.polls.push(['交流日想聽哪個主題？',1,['節奏練習','舞台表現','英文咬字'],[0,0,0],'2027-06-16','all','交流日主題',0])
    db.events.push(['2027-06-19','夏季歌唱交流日（示範）','all',0,2,'SUMMER SESSION','14:00','16:00','','體驗用活動，日期與內容為模擬。'])
   }
   if(full||playScene.id==='parallel'){
    const i=db.courses.findIndex(c=>c[0]==='2027-05-26'&&c[3]==='A')
    const user=db.groups[0][1]
    db.leave[user+':'+i]=[user,i,'出差']
   }
   if(full){
    seedFullPlayground(db,playScene.id)
    const members=db.groups.flat()
    let index=0
    for(const [day,count] of [3,6,4,8,2,5,3].entries()){
     for(let i=0;i<count&&members.length;i++){
      services.state.recordLogin(members[index++%members.length],clubNow()-(6-day)*86400000-(count-i)*1920000)
     }
    }
   }
  }
  if(playScene.id==='closed'){
   const student=db.groups[db.codes.indexOf('A')]?.[1]
   const lesson=db.courses.findIndex(([date,,,group])=>date==='2026-12-30'&&group==='A')
   if(student&&lesson>=0)db.leave[student+':'+lesson]=[student,lesson,'出差']
   const concert=db.events.findIndex(([,title])=>title==='冬日小唱會')
   if(student&&concert>=0)db.rsvp[concert]=[student]
  }
 }
 db.nick.push(['#guest','Alex'])
}
initTeachers(db)
const taipeiDay=()=>new Date(clubNow()+28800000).toISOString().slice(0,10)
const [firstYear,firstMonth]=demoConfig.calendar.start.split('-').map(Number)
const monthIndex=d=>(+d.slice(0,4)-firstYear)*12+Number(d.slice(5,7))-firstMonth
const finalMonth=monthIndex(demoConfig.calendar.end)
const leaveClosed=d=>clubNow()>=Date.parse(d+'T12:00:00+08:00')-86400000
