function myClass(){return db.codes[db.groups.findIndex(g=>g.includes(db.user))]}
function allowed(g){return auth||!g||g==='all'||g===myClass()}
function canCourse(i){return !!db.courses[i]&&!meta(i).standalone&&!meta(i).removed&&(auth||!meta(i).cancel)&&allowed(db.courses[i][3])}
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
function nearest(){
 return db.courses.reduce((best,[d],i)=>canCourse(i)&&endTime(d)>Date.now()&&(best<0||d<db.courses[best][0])?i:best,-1)
}
let page=0,m=Math.max(0,Math.min(finalMonth,monthIndex(taipeiDay()))),day=taipeiDay(),auth=false,activeGroup=-1
function save(){try{localStorage.setItem(key,JSON.stringify(db));return true}catch{return false}}
function resetDemo(){panel('重設示範','此瀏覽器的示範資料會被清除。',()=>{try{localStorage.removeItem(key)}catch{}location.reload()},'確認重設')}

let agendaType='',agendaFrame=0
function agendaCourses(date){
 return db.courses.flatMap(([d],i)=>d===date&&canCourse(i)&&(!agendaType||courseType(i)===agendaType)?[i]:[])
}
function applyAgenda(){
 const controls=$('agendaControls')
 if(!controls)return
 const cells=app.querySelectorAll('.monthFrame > .calendar:not(.monthLeaving) .day')
 let matches=0
 const events=visibleShows()
 cells.forEach((cell,index)=>{
  const date=month(m)+'-'+String(index+1).padStart(2,'0')
  const lessons=agendaCourses(date)
  const acts=agendaType&&agendaType!=='活動'?[]:events.filter(s=>s[0]===date)
  const total=lessons.length+acts.length
  matches+=total
  const summary=agendaType&&total?agendaType+(total>1?' ×'+total:''):''
  cell.classList.toggle('flowFiltered',!!agendaType)
  cell.classList.toggle('flowMuted',!!agendaType&&!total)
  if(agendaType){
   cell.dataset.filteredLabel=summary
   if(cell.dataset.fullLabel===undefined)cell.dataset.fullLabel=cell.getAttribute('aria-label')||date
   cell.setAttribute('aria-label',date+' '+(summary||'沒有符合項目'))
  }else if(cell.dataset.fullLabel!==undefined){
   cell.setAttribute('aria-label',cell.dataset.fullLabel)
   delete cell.dataset.fullLabel
   delete cell.dataset.filteredLabel
  }
 })
 controls.querySelector('select').value=agendaType
 controls.querySelector('small').textContent=matches?'本月 '+matches+' 筆':'本月沒有符合項目'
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
 window.cancelAnimationFrame(agendaFrame)
 if(page!==1||db.signedOut)agendaType=''
 agendaFrame=window.requestAnimationFrame(()=>{
  app.querySelectorAll('[data-flow-panel]').forEach(el=>el.remove())
  if(db.signedOut)return
  const calendarView=page===1
  const anchor=app.querySelector(calendarView?'.monthBar':'.hero')
  if(!anchor||!calendarView&&(page!==0||auth))return
  const panel=document.createElement('section')
  panel.dataset.flowPanel=''
  if(calendarView){
   panel.id='agendaControls'
   panel.className='flowActions'
   panel.innerHTML='<select aria-label="篩選行事曆"><option value="">全部類型</option><option>小班課</option><option>大班課</option><option>活動</option></select><button type="button">最近課程</button><small role="status"></small>'
   panel.querySelector('select').onchange=e=>{
    agendaType=e.target.value;applyAgenda();flowAnimate(panel.querySelector('small'))
   }
   panel.querySelector('button').onclick=()=>{
    const i=nearest()
    if(i<0)return flowNotice('目前沒有即將上課的課程。')
    agendaType=''
    const date=db.courses[i][0]
    m=monthIndex(date)
    day=date
    render()
    course(i)
   }
  }else{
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
  }
  anchor.after(panel)
  if(calendarView)applyAgenda()
  else if(app.classList.contains('fresh')||app.classList.contains('loginArrival'))flowAnimate(panel)
 })
}

