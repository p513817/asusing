function month(n){let d=new Date(firstYear,firstMonth-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
function change(n){
 const target=Number(n)
 if(!Number.isInteger(target)||target<0||target>finalMonth)return
 const prior=m,old=app.querySelector?.('.monthFrame > .calendar')?.cloneNode(true)
 const focus=document.activeElement?.id
 m=target
 day=m===monthIndex(taipeiDay())?taipeiDay():''
 render()
 if(focus&&['prevMonth','nextMonth','chooseMonth','backToday'].includes(focus)){
  const control=$(focus)
  const destination=control.disabled?$('chooseMonth'):control
  destination.focus({preventScroll:true})
 }
 if(prior!==m&&old)monthSlide(old,Math.sign(m-prior))
}
function monthName(index){
 const [year,num]=month(index).split('-')
 return year+' 年 '+Number(num)+' 月'
}
function courseType(i){return db.courses[i][2]||'小班課'}
function pill(t){return '<em class="pill '+(t==='大班課'?'large':t==='活動'?'event':'small')+'">'+t+'</em>'}
const shows=db.events
function visibleShows(){
 return shows.filter(s=>!s[10]&&allowed(s[2]))
  .sort((a,b)=>a[0].localeCompare(b[0])||String(a[6]).localeCompare(String(b[6])))
}
function eventDay(d){return visibleShows().some(s=>s[0]===d)}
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
 return eventIntro(s)+related+'<div class="songLink"><button class="btn" onclick="songs('+shows.indexOf(s)+')">'+(auth||showPhase(s)===2?'查看歌單':hasSong(s)?'已填寫 · 編輯歌曲':'填寫歌曲')+'</button><small>'+db.songs.filter(r=>r.day===d).length+' 首歌</small></div>'+(p==null||!db.polls[p]||!canPoll(p)?'':eventVote(p))
}
function eventDetails(){return visibleShows().filter(s=>s[0]===day).map(s=>'<section class="calendarEvent">'+tagPair('活動',s[2])+'<h3>'+esc(s[1])+'</h3>'+showBody(s)+'</section>').join('')}
function chooseDay(j){
 day=month(m)+'-'+String(j).padStart(2,'0')

 const ids=agendaCourses(day),includeEvents=(!agendaType||agendaType==='活動')&&eventDay(day)
 if(ids.length===1&&!includeEvents)return course(ids[0])
 if(ids.length||includeEvents)pop(day.replaceAll('-','/'),ids.map(courseCard).join('')+(includeEvents?eventDetails():''))
 else if(agendaType)flowNotice('這一天沒有符合篩選條件的項目。')
}

