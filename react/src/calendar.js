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
function courseType(i){return db.courses[i][2]||'小班課'}
function pill(t){return '<em class="pill '+(t==='大班課'?'large':t==='活動'?'event':'small')+'">'+t+'</em>'}
const shows=db.events
function visibleShows(){return services.activities.visible(shows,allowed)}
function upcoming(){
 const now=Date.now()
 const s=visibleShows().find(item=>showPhaseAt(item,now)!==2)
 return s?s[0].slice(5).replace('-','/')+' '+s[1]:'查看活動'
}
function canPoll(i){const s=shows.find(x=>x[3]===i);return (!s||(!s[10]&&allowed(s[2])))&&allowed(db.polls[i]?.[5])}
function showBody(s,card=false){
 const [d,t,g,p,k]=s
 const ref=s[11]
 let related=''
 if(Number.isInteger(ref)&&db.courses[ref]&&allowed(db.courses[ref][3])&&!meta(ref).removed&&!meta(ref).cancel&&questions(ref).length){
  const x=meta(ref),filled=answerOf(ref),closed=formClosed(ref)
  if(auth)related=surveyBtn(ref)
  else if(closed&&!filled)related='<p class="formState">問卷・'+(x.start>taipeiDay()?esc(x.start)+' 開放':'已截止')+'</p>'
  else if(card)related=gigRow('vote',filled?'查看我的回答':'填寫問卷',filled?'已填寫':x.until?x.until.slice(5).replace('-','/')+' 截止':'', (closed?'readReply(':'survey(')+ref+')')
  else related=surveyBtn(ref)
 }
 if(card)return gigDetails(s,related)
 return eventIntro(s)+related+'<div class="songLink"><button class="btn" onclick="songs('+shows.indexOf(s)+')">'+(auth||showPhase(s)===2?'查看歌單':hasSong(s)?'已填寫 · 編輯歌曲':'填寫歌曲')+'</button><small>'+db.songs.filter(r=>songFor(r,s)).length+' 首歌</small></div>'+(p==null||!db.polls[p]||!canPoll(p)?'':eventVote(p))
}
function calendarEvent(s){
 return '<section class="calendarEvent">'+tagPair('活動',s[2])+'<h3>'+esc(s[1])+'</h3>'+showBody(s)+'</section>'
}
function chooseDay(j){
 day=month(m)+'-'+String(j).padStart(2,'0')
 const ids=agendaCourses(day),events=visibleShows().filter(s=>s[0]===day)
 if(ids.length===1&&!events.length)return course(ids[0])
 const items=ids.map(i=>({time:'19:00',body:()=>courseCard(i)}))
 for(const s of events)items.push({time:s[6],body:()=>calendarEvent(s)})
 if(!items.length)return
 const title=day.replaceAll('-','/')
 if(items.length===1)return pop(title,items[0].body())
 items.sort((a,b)=>a.time.localeCompare(b.time))
 openDaySlides(title,items)
}
function openDaySlides(title,items){
 pop(title,'<div class="daySlides" role="group" aria-label="當日行程">'+
  '<div class="dayPager"><button type="button" aria-label="上一筆">‹</button>'+
  '<span role="status" aria-atomic="true"></span><button type="button" aria-label="下一筆">›</button></div>'+
  '<div class="dayContent"></div></div>')
 const root=modal.querySelector('.daySlides')
 const [prev,next]=root.querySelectorAll('.dayPager button')
 const status=root.querySelector('[role=status]'),content=root.querySelector('.dayContent')
 let current=0,start=null,swiped=false
 function display(index){
  if(index<0||index>=items.length)return
  const item=items[index]
  current=index
  const focused=root.contains(document.activeElement)
  content.innerHTML=item.body()
  status.textContent=(index+1)+' / '+items.length+'　'+item.time
  prev.disabled=index===0
  next.disabled=index===items.length-1
  if(focused&&(!root.contains(document.activeElement)||document.activeElement.disabled)){
   (next.disabled?prev:next).focus({preventScroll:true})
  }
  modal.scrollTop=0
 }
 prev.onclick=()=>display(current-1)
 next.onclick=()=>display(current+1)
 root.onpointerdown=e=>{
  swiped=false
  if(e.isPrimary&&e.button===0)start={id:e.pointerId,x:e.clientX,y:e.clientY}
 }
 root.onpointercancel=()=>{start=null}
 root.onpointerup=e=>{
  if(start?.id!==e.pointerId)return
  const step=swipeMonth(e.clientX-start.x,e.clientY-start.y,root.clientWidth)
  start=null
  swiped=!!step
  if(step)display(current+step)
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
 display(0)
 next.focus({preventScroll:true})
}
