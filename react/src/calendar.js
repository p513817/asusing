function month(n){let d=new Date(firstYear,firstMonth-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
function change(n,offset=0){
 const target=Number(n)
 if(!Number.isInteger(target)||target<0||target>finalMonth)return
 finishMonthSlide?.()
 const prior=m,old=app.querySelector?.('.monthFrame > .calendar')?.cloneNode(true)
 old?.style.removeProperty('translate')
 const focus=document.activeElement?.id
 m=target
 day=m===monthIndex(taipeiDay())?taipeiDay():''
 render()
 if(focus&&['prevMonth','nextMonth','chooseMonth','backToday'].includes(focus)){
  const control=$(focus)
  const destination=control.disabled?$('chooseMonth'):control
  destination.focus({preventScroll:true})
 }
 if(prior!==m&&old)monthSlide(old,Math.sign(m-prior),offset)
}
function monthName(index){
 const [year,num]=month(index).split('-')
 return year+' 年 '+Number(num)+' 月'
}
const lessonKinds=['小班課','大班課','體驗課','聲音鑑定']
function courseType(i){return db.courses[i][2]||'小班課'}
function pill(t){return '<em class="pill '+(t==='大班課'?'large':t==='活動'?'event':'small')+'">'+t+'</em>'}
const shows=db.events
function visibleShows(){return services.activities.visible(shows,allowed)}
function upcoming(){
 const now=clubNow()
 const s=visibleShows().find(item=>showPhaseAt(item,now)!==2)
 return s?s[0].slice(5).replace('-','/')+' '+s[1]:'查看活動'
}
function canPoll(i){const s=shows.find(x=>x[3]===i);return (!s||(!s[10]&&allowed(s[2])))&&allowed(db.polls[i]?.[5])&&!db.polls[i]?.[8]}
function showBody(s){
 const p=s[3]
 const ref=s[11]
 let related=''
 if(Number.isInteger(ref)&&db.courses[ref]&&allowed(db.courses[ref][3])&&!meta(ref).removed&&!meta(ref).cancel&&questions(ref).length){
  const x=meta(ref),filled=answerOf(ref),closed=formClosed(ref)
  if(auth)related=surveyBtn(ref)
  else if(closed&&!filled)related='<p class="formState">問卷・'+(x.start>taipeiDay()?esc(x.start)+' 開放':'已截止')+'</p>'
  else related=gigRow('vote',filled?'查看我的回答':'填寫問卷',filled?'已填寫':x.until?x.until.slice(5).replace('-','/')+' 截止':'', (closed?'readReply(':'survey(')+ref+')')
 }
 related+=relationSection('event',shows.indexOf(s))
 return '<div class="info">'+eventMeta(s,s[9])+teacherButton(s[12])+'</div>'+related+
  (p==null||!db.polls[p]||!canPoll(p)?'':eventVote(p))+'<div class="detailActions joinedRow">'+eventRegistration(s)+'</div>'
}
function eventAgendaItem(s){
 return {title:s[1],time:s[6],tags:tagPair('活動',s[2]),body:()=>'<section class="calendarEvent">'+showBody(s)+'</section>'}
}
function openEventDetails(s){
 if(s&&!s[10]&&allowed(s[2]))openDaySlides([eventAgendaItem(s)])
}
function dayPlan(date){
 const items=[...relationItems().values()].filter(item=>item.date===date&&
  (item.kind==='course'?calendarCourse(item.index):item.kind==='event'&&calendarEvents().includes(shows[item.index])))
 return {
  course:()=>build(-1,false,false,date),event:()=>eventEdit(-1,date),pick:()=>pickSchedule(date),
  items:items.map(item=>({
   id:item.key,title:item.title,group:item.group+' · '+relationKinds[item.kind],
   time:item.kind==='course'?lessonFrom(item.index):shows[item.index][6],
   open:()=>openRelation(item.key)
  })).sort((a,b)=>a.time.localeCompare(b.time))
 }
}
function chooseDay(j){
 day=month(m)+'-'+String(j).padStart(2,'0')
 const ids=agendaCourses(day).filter(calendarCourse),events=calendarEvents().filter(s=>s[0]===day)
 if(ids.length===1&&!events.length)return course(ids[0])
 const items=ids.map(i=>({title:db.courses[i][1],time:lessonFrom(i),tags:courseTags(i),body:()=>courseCard(i)}))
 for(const s of events)items.push(eventAgendaItem(s))
 if(!items.length)return
 items.sort((a,b)=>a.time.localeCompare(b.time))
 openDaySlides(items)
}
function openDaySlides(items){
 const first=items[0]
 const pagination=items.length>1?'<div class="dayPager" role="group" aria-label="切換行程"></div>':''
 pop(cardTitle(first.title),'<div class="daySlides" role="group" aria-label="當日行程">'+
  '<div class="dayContent">'+first.body()+'</div>'+pagination+'</div>',first.tags,{detail:'agenda'})
 if(!pagination)return
 const root=modal.querySelector('.daySlides')
 const host=root.querySelector('.dayPager'),content=root.querySelector('.dayContent')
 const labels=items.map((item,i)=>'第 '+(i+1)+' 筆，共 '+items.length+' 筆，'+item.title)
 const pager=host&&studioMotion.mountDayPager(host,labels,i=>{if(i!==current)display(i)})
 const heading=modal.querySelector('#dialogTitle')
 heading.setAttribute('aria-live','polite')
 const tags=modal.querySelector('.dayTags')
 let current=0,start=null,swiped=false
 function display(index){
  if(index<0||index>=items.length)return
  const direction=Math.sign(index-current)
  const item=items[index]
  current=index
  const focused=root.contains(document.activeElement)
  heading.querySelector('.cardTitle').textContent=item.title
  content.innerHTML=item.body()
  if(host)host.setAttribute('data-count',(index+1)+' / '+items.length)
  tags.innerHTML=item.tags
  content.scrollTop=0
  if(!pager)return
  if(direction)studioMotion.dayShift(content.firstElementChild,'enter',direction)
  pager.update(index,index,!!direction)
  if(focused)pager.focus()
 }
 display(0)
 if(!pager)return
 root.onpointerdown=e=>{
  swiped=false
  if(e.target.closest('.dayPager'))return
  if(e.isPrimary&&e.button===0)start={id:e.pointerId,x:e.clientX,y:e.clientY}
 }
 root.onpointermove=e=>{
  if(start?.id!==e.pointerId)return
  const dx=e.clientX-start.x,dy=e.clientY-start.y
  if(!start.dragging){
   if(Math.abs(dx)<8||Math.abs(dx)<=Math.abs(dy)*1.6)return
   start.dragging=true
   root.setPointerCapture(e.pointerId)
  }
  const edge=dx>0?current===0:current===items.length-1
  pager.update(current,current-Math.max(-1,Math.min(1,dx/root.clientWidth)))
  start.offset=studioMotion.dayShift(content.firstElementChild,'drag',dx*(edge ? .12 : .4))
 }
 function snapBack(){
  if(start?.dragging){
   pager.update(current,current,true)
   studioMotion.dayShift(content.firstElementChild,'return',start.offset)
  }
  start=null
 }
 root.onpointercancel=snapBack
 root.onpointerup=e=>{
  if(start?.id!==e.pointerId)return
  const step=swipeMonth(e.clientX-start.x,e.clientY-start.y,root.clientWidth)
  swiped=!!step||!!start.dragging
  if(!step||current+step<0||current+step>=items.length)return snapBack()
  start=null
  display(current+step)
 }
 root.addEventListener('click',e=>{
  if(!swiped||!e.detail)return
  e.preventDefault()
  e.stopPropagation()
  swiped=false
 },true)
 root.onkeydown=e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
  e.preventDefault()
  display(current+(e.key==='ArrowLeft'?-1:1))
 }
 pager.focus()
}
