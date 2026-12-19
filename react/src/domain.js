function myClass(){return db.codes[db.groups.findIndex(g=>g.includes(db.user))]}
function allowed(g){return auth||!g||g==='all'||g===myClass()}
function canCourse(i){return !!db.courses[i]&&services.courses.visible(db.courses[i],meta(i),auth,allowed)}
function groupTone(g){return ({A:0,B:1,en:2,jp:3})[g]??(g&&g!=='all'?4+Number(g.slice(1))%3:7)
}
function badge(g){
 return '<span class="scope tone'+groupTone(g)+'">'+esc(groupLabel(g))+'</span>'
}
function tagPair(type,group){
 return '<span class="tagPair">'+pill(type)+badge(group)+'</span>'
}
function courseTags(i){return tagPair(courseType(i),db.courses[i][3])}
function outline(i){
 const [,t,,g,plan]=db.courses[i]
 return plan||(demoConfig.groupDefaults?.[g]?.outline||demoConfig.outline).replaceAll('{title}',()=>t)
}
function defaultRoom(i){return meta(i).place||demoConfig.groupDefaults?.[db.courses[i][3]]?.room||demoConfig.room}
function room(i){return esc(defaultRoom(i))}
function nearest(){return services.courses.nearest(db.courses,canCourse,endTime,Date.now())}
let page=0,m=Math.max(0,Math.min(finalMonth,monthIndex(taipeiDay()))),day=taipeiDay(),auth=false,activeGroup=-1
let staffPreview=null
function save(){return staffPreview!==null||services.state.save(db)}
function resetDemo(){
 panel('重設示範','此瀏覽器的示範資料會被清除。',()=>{
  if(!services.state.reset())return fail('無法清除示範資料，請檢查瀏覽器儲存設定。')
  location.reload()
 },'確認重設')
}

let summaryFrame=0
function agendaCourses(date){
 return db.courses.flatMap(([d],i)=>d===date&&canCourse(i)?[i]:[])
}
function openNearest(){
 const i=nearest()
 if(i<0)return flowNotice('目前沒有即將上課的課程。')
 day=db.courses[i][0]
 m=monthIndex(day)
 render()
 course(i)
}
function dashboardLinks(){
 const nearestId=nearest()
 const polls=db.polls.flatMap((_,i)=>canPoll(i)&&!ended(i)&&!voted(i)?[i]:[])
 polls.sort((a,b)=>(deadlineFor(a)||'9999').localeCompare(deadlineFor(b)||'9999'))
 const forms=ids().filter(i=>{
  const c=db.courses[i],x=meta(i)
  return allowed(c[3])&&questions(i).length&&!formClosed(i)&&!answerOf(i)&&
   (x.standalone?linkedVisible(i):canCourse(i)&&(endTime(c[0])>Date.now()||!!x.until))
 }).sort((a,b)=>(meta(a).until||'9999').localeCompare(meta(b).until||'9999'))
 return [
  ['最近課程',nearestId<0?'尚未排課':db.courses[nearestId][0].slice(5).replace('-','/'),nearestId<0?null:()=>course(nearestId)],
  ['待投票',polls.length+' 項',polls.length?()=>openPoll(polls[0]):null],
  ['待填表單',forms.length+' 份',forms.length?()=>survey(forms[0]):null]
 ]
}
function syncWorkflow(){
 if(!window.requestAnimationFrame||!app.nodeType)return
 window.cancelAnimationFrame(summaryFrame)
 const previous=app.querySelector('[data-flow-panel]')
 previous?.remove()
 if(db.signedOut||page!==0||auth)return
 summaryFrame=window.requestAnimationFrame(()=>{
  const anchor=app.querySelector('.hero')
  if(!anchor)return
  const panel=document.createElement('section')
  panel.dataset.flowPanel=''
  panel.className='flowSummary'
  panel.setAttribute('aria-label','課程與待辦摘要')
  for(const [label,value,run] of dashboardLinks()){
   const item=document.createElement(run?'button':'span')
   item.textContent=label
   const strong=document.createElement('strong')
   strong.textContent=value
   item.append(strong)
   if(run)item.onclick=run
   panel.append(item)
  }
  anchor.after(panel)
  if(app.classList.contains('fresh')||app.classList.contains('loginArrival'))flowAnimate(panel)
 })
}
