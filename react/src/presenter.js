// Keep positional storage records behind the view model boundary.
function scopeInfo(group){
 return {name:groupLabel(group),tone:groupTone(group)}
}
function lessonInfo(i){
 const [date,title,,group]=db.courses[i]
 const now=clubNow(),past=lessonEnd(i)<=now
 const form=!questions(i).length?'':answerOf(i)?'已填寫':formClosed(i)?'表單未開放':'待填表單'
 return {i,date,title,scope:scopeInfo(group),type:courseType(i),tentative:!!meta(i).tentative,form,
  hours:lessonFrom(i)+'–'+lessonTo(i),scheduleRows:courseMetaRows(i),
  absent:!!db.leave[db.user+':'+i],past,live:!past&&lessonStart(i)<=now,
  open:()=>course(i)}
}
function homeModel(){
 const i=nearest()
 let reminder=''
 if(i>=0){
  const date=db.courses[i][0]
  const days=(Date.parse(date)-Date.parse(taipeiDay()))/86400000
  reminder=days===0?(lessonStart(i)<=clubNow()?'上課中':'今天上課'):
   days===1?'明天上課':days+' 天後上課'
  if(db.leave[db.user+':'+i])reminder='已請假'
 }
 const next=i<0?undefined:{title:db.courses[i][1],date:db.courses[i][0],open:()=>course(i),detail:[
  meta(i).tentative?'日期暫定':'',lessonFrom(i)+'–'+lessonTo(i),defaultRoom(i)||'地點待定',teacherNames(meta(i).teacherIds)
 ].filter(Boolean).join(' · ')}
 return {kind:'home',next,today:taipeiDay(),name:memberName(db.user),reminder,tasks:homework(),all:db.news.length>3?allNotices:undefined,
  news:db.news.slice(0,3).map(([date,category,title],i)=>({date,category,title,unread:!db.noticeReads?.includes(noticeReadKey(i)),open:()=>notice(i)}))}
}
function calendarModel(){
 const filters=auth?scheduleFilters('calendar'):undefined
 const today=taipeiDay(),next=db.courses[calendarNearest()]?.[0],prefix=month(m)
 const conflicts=auth?conflictIds(prefix):new Set()
 const entries=new Map()
 function push(date,type,group,tentative=false,conflict=false){
  if(!entries.has(date))entries.set(date,[])
  entries.get(date).push({type,tentative,conflict,scope:scopeInfo(group)})
 }
 db.courses.forEach(([date,,,group],i)=>{if(date.startsWith(prefix)&&calendarCourse(i))push(date,courseType(i),group,meta(i).tentative,conflicts.has('course:'+i))})
 for(const row of calendarEvents())if(row[0].startsWith(prefix))push(row[0],'活動',row[2],false,conflicts.has('event:'+shows.indexOf(row)))
 const days=Array.from({length:new Date(firstYear,firstMonth+m,0).getDate()},(_,index)=>{
  const num=index+1,date=prefix+'-'+String(num).padStart(2,'0'),tags=entries.get(date)||[]
  const courseDay=tags.some(t=>t.type!=='活動')
  return {num,date,tags,nearest:date===next,today:date===today,closed:courseDay&&leaveClosed(date),
   expired:date<today}
 })
 return {kind:'calendar',filters,plan:auth?dayPlan:undefined,months:Array.from({length:finalMonth+1},(_,i)=>monthName(i)),
  offset:new Date(firstYear,firstMonth-1+m,1).getDay(),index:m,today:monthIndex(today),
  days,openNearest,choose:chooseDay,change,bind:bindMonth}
}
function eventModel(){
 const groups=activityGroups()
 const tab=eventTab??(!groups[0].length&&groups[1].length?1:0)
 return {kind:'events',tab,counts:groups.map(g=>g.length),filter:filterEvents,
  cards:groups[tab].map(row=>row.show?liveCard(row.show):onlineCard(row.item))}
}
function versionUser(){
 if(db.signedOut||staffPreview||versionPreview)return null
 return auth?services.state.reservedUser:db.user
}
function versionTag(tag){
 const [number,beta]=tag.split('-beta.')
 return '<span class="versionTag">'+esc(number)+(beta?'<b class="betaPill">Beta</b>':'')+'</span>'
}
function groupVersions(releases){
 // Keep the most recent full tag as the navigation key, separate from the stable release.
 const groups=new Map()
 for(const release of releases){
  const [number,beta]=release.tag.split('-beta.')
  const key=beta?number+'-beta':number
  if(!groups.has(key))groups.set(key,{tag:release.tag,number,editions:[]})
  groups.get(key).editions.push({...release,beta})
 }
 return [...groups.values()]
}
function versionLabel(){
 const user=versionUser(),{tag}=demoConfig.release
 const unread=user&&services.state.seenVersion(user)!==tag
 return profileIcon('info')+'版本資訊'+(unread?'<i class="versionUnread" role="img" aria-label="未讀"></i>':'')+
  (versionPreview?'<span>多版本展示</span>':versionTag(tag))+profileIcon('next')
}
function versionInfo(profile=false){
 return btn(versionLabel(),'openVersion('+profile+')','versionInfo '+(profile?'profileLink':'versionEntry'))
}
function openVersion(profile){
 const {tag,highlights}=demoConfig.release
 if(db.signedOut){
  const entries=highlights.map(({title,text})=>'<li>'+(title?'<strong>'+esc(title)+'</strong>':'')+esc(text)+'</li>')
  return pop('版本資訊'+versionTag(tag),'<ul class="versionNotes">'+entries.join('')+'</ul>')
 }
 if(profile)modal.close()
 showVersionHistory(profile?()=>profileMenu('versionInfo'):()=>app.querySelector('.versionInfo')?.focus())
}

let closeVersionPage
function showVersionHistory(restore){
 if(db.signedOut||closeVersionPage)return
 if(location.hash!=='#versions')history.pushState({versions:true},'','#versions')
 const user=versionUser()
 if(user){
  services.state.markVersionSeen(user,demoConfig.release.tag)
  app.querySelector('.versionUnread')?.remove()
 }
 const releases=versionPreview?previewReleases(auth):demoConfig.release.history.map(({tag,date,members,staff})=>({tag,date,items:auth?staff:members}))
 const unmount=window.studio.showVersions(groupVersions(releases),()=>{
  if(history.state?.versions)history.back()
  else{
   history.replaceState(null,'',location.pathname+location.search)
   closeVersionPage()
  }
 },versionPreview)
 closeVersionPage=()=>{
  closeVersionPage=null
  unmount()
  restore()
 }
}
function syncVersionRoute(){
 if(location.hash!=='#versions')return closeVersionPage?.()
 if(db.signedOut){
  history.replaceState(null,'',location.pathname+location.search)
  return
 }
 if(closeVersionPage)return
 const entry=document.querySelector('dialog[open] .versionInfo')
 if(entry)return entry.click()
 if(document.querySelector('dialog[open]'))return
 showVersionHistory(()=>(app.querySelector('.versionInfo')||$('profile')).focus())
}
function currentView(leaveCount){
 if(db.signedOut)return {kind:'login',art:$('art').innerHTML,login:authenticate,versionHtml:versionInfo()}
 if(auth&&editor)return editor.courseFiles||{kind:'admin',html:editorHtml()}
 if(page===1)return calendarModel()
 if(auth&&page===6)return dashboard(leaveCount)
 if(auth)return {kind:'admin',html:(adminPages[page]||formsPage)()}
 if(page===3)return eventModel()
 if(page===7)return {kind:'courses',
  lessons:db.courses.map((_,i)=>i).filter(canCourse).map(lessonInfo).sort((a,b)=>lessonStart(a.i)-lessonStart(b.i))}
 return homeModel()
}
const memberRoutes=[0,1,7,3],adminRoutes=[0,1,3,9,5,10,7,8,12,11]
const routeActions=new Map(adminRoutes.map(i=>[i,()=>go(i,true)]))
function present(leaveCount){
 const routes=db.signedOut?[]:auth?adminRoutes:memberRoutes
 return {play:playMode?playModel():null,view:currentView(leaveCount),identity:db.signedOut?'':auth?'管理員':memberName(db.user),admin:auth,
  header:auth&&!db.signedOut?adminHeader(page,editor):undefined,
  links:routes.map(i=>({id:i,label:auth?adminNames[i]:i===7?'課程':names[i],
   pending:i===10?leaveCount:undefined,
   icon:i===7?'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20':paths[i]||extraIcons[i],
   active:page===i||page===6&&i===0,open:routeActions.get(i)}))}
}


function openPlayControls(){
 modal.close()
 $('playTrigger').click()
}
function restartPlay(scene,user=''){
 if(!playMode)return
 const action=scene===null?'結束體驗':scene===playScene.id?'重設體驗':'切換情境'
 window.studio.confirmAction({title:action+'？',body:'本次體驗的操作和草稿都會清除。',label:action},()=>{
  resetEditors()
  location.replace(scene===null?location.pathname:'?demo=play&scene='+scene+(user?'&member='+encodeURIComponent(user):''))
 })
}
function switchPlayUser(user){
 if(!playMode||!leaveEditor(true,()=>switchPlayUser(user)))return
 const wasAdmin=auth
 auth=user===''
 if(!auth)db.user=user
 activeGroup=-1
 eventTab=null
 clearAdminFilters()
 go(auth?6:wasAdmin?0:page)
}
function playMembers(scene){
 const live=scene.id===playScene.id
 const source=scene.id==='empty'?[]:(scene.annual?annualData:demoData).groups
 const groups=live?db.groups:source.map(g=>g.members)
 const labels=live?db.labels:source.map(g=>g.label)
 const names=new Map(groups.flat().map((user,i)=>[user,playNames[i]||user]))
 const members=groups.flatMap((group,i)=>group.flatMap((user,j)=>{
  if(live&&(db.off.includes(user)||db.retired.includes(user)))return []
  return [{user,label:labels[i]+' · '+(j===0?'班長':'學員')+' · '+(live?memberName(user):names.get(user))}]
 }))
 members.push({user:'#guest',label:'尚未分班 · Alex'})
 return members
}
function playModel(){
 return {scene:playScene,scenes:playScenes,members:playMembers,current:auth?'':db.user,switchUser:switchPlayUser,restart:restartPlay}
}
