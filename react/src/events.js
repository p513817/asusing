let eventTab=null
function showPhase(s){
 return showPhaseAt(s,clubNow())
}
function showPhaseAt(s,now){
 // Existing UI codes: upcoming = 1, in progress = 0, finished = 2.
 const timestamp=time=>Date.parse(s[0]+'T'+time+':00+08:00')
 if(now<timestamp(s[6]))return 1
 return now<timestamp(s[7])?0:2
}
function enrolledShow(s){return !!db.rsvp[shows.indexOf(s)]?.includes(db.user)}
function linkedVisible(i,scope=allowed){
 const links=shows.filter(s=>s[11]===i)
 return !links.length||links.some(s=>!s[10]&&scope(s[2]))
}
function onlineItems(){
 const items=[],today=taipeiDay()
 const linkedPolls=new Set(shows.map(s=>s[3]))
 const linkedForms=new Set(shows.map(s=>s[11]))
 db.polls.forEach((p,i)=>{
  if(!canPoll(i))return
  if(linkedPolls.has(i))return
  items.push({id:'poll:'+i,group:p[5]||'all',phase:ended(i)?2:0,label:'票選',title:p[0],due:deadlineFor(i),state:ended(i)?'已截止':voted(i)?'已投票':'待投票',open:()=>openPoll(i)})
 })
 for(const i of ids()){
  const x=meta(i)
  if(x.cancel||!x.standalone||!questions(i).length||!allowed(db.courses[i][3])||linkedForms.has(i))continue
  const phase=x.start&&x.start>today?1:x.until&&x.until<today?2:0
  items.push({id:'form:'+i,group:db.courses[i][3],phase,label:'問卷',title:db.courses[i][1],due:phase===1?x.start:x.until,state:phase===1?'未開放':answerOf(i)?'已填寫':phase===2?'已截止':'待填寫',open:phase===0?()=>survey(i):answerOf(i)?()=>readReply(i):null})
 }
 return items.sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'))
}
function readReply(i){
 const r=answerOf(i)
 if(r&&linkedVisible(i)&&allowed(db.courses[i][3]))pop('我的回答',relationSection('form',i)+questions(i).map((q,j)=>'<p>'+esc(q.title)+'　'+esc(r.values[j].join('、')||'未填')+'</p>').join(''))
}
function filterEvents(k){
 eventTab=k;render()
 app.querySelector?.('.eventTabs [aria-pressed="true"]')?.focus?.({preventScroll:true})
}
function gigIcon(key){
 const paths={date:'M4 5H20V21H4ZM8 3V7M16 3V7M4 10H20M8 15H10M14 15H16',pin:'M19 10Q19 15 12 22Q5 15 5 10A7 7 0 1 1 19 10ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10',vote:'M4 4H20V20H4ZM8 12L11 15L16 9',prev:'M15 5L8 12L15 19'}
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>'
}
function gigRow(icon,title,caption,run){
 return '<button class="gigRow" onclick="'+run+'">'+gigIcon(icon)+'<strong>'+esc(title)+'</strong><span>'+esc(caption)+'</span></button>'
}
function eventMeta(s,description=''){
 const names=teacherNames(s[12])
 return '<dl class="detailMeta">'+detailMetaRows(s[0],s[6],s[7],s[8]||'地點待定','說明',description)+(names?metaLabel('teacher','講師')+'<dd>'+esc(names)+'</dd>':'')+'</dl>'
}
function gigOverview(s){
 return (s[9]?'<h3>'+esc(s[9])+'</h3>':'')+eventMeta(s)
}
function eventRegistration(s){
 const i=shows.indexOf(s),joined=enrolledShow(s)
 const status=joined?'<strong>已報名</strong>':'<span>報名已截止</span>'
 if(auth||showPhase(s)!==1)return status
 const action='signup('+i+')'
 if(!joined)return btn('我要報名',action,'btn')
 return status+btn('取消報名',action,'secondary')
}
function activityGroups(){
 const groups=[[],[]]
 for(const s of visibleShows()){
  const past=showPhase(s)===2
  groups[Number(past)].push({show:s,when:s[0]+'T'+s[past?7:6]})
 }
 for(const item of onlineItems()){
  const past=item.phase===2
  groups[Number(past)].push({item,when:item.due?item.due+(item.phase===1?'T00:00':'T23:59'):'9999'})
 }
 groups.forEach((list,k)=>list.sort((a,b)=>(k?-1:1)*a.when.localeCompare(b.when)))
 return groups
}
function onlineCard(t){
 const isVote=t.label==='票選'
 const action=isVote?(t.state==='待投票'?'前往投票':'查看結果'):(t.state==='已填寫'?'查看我的回答':'填寫問卷')
 const date=t.due?esc(t.due.replaceAll('-','/'))+(t.phase===1?' 開放':' 截止'):'未設截止日'
 return {date:t.due||'',id:t.id,title:t.title,scope:scopeInfo(t.group),caption:'線上'+t.label,
  variant:'solo',className:'onlineCard',info:'<div>'+gigIcon('date')+date+'</div><div>'+gigIcon('vote')+t.state+'</div>',
  open:t.open,status:t.open?action:t.state,summary:[t.due?(t.phase===1?'開放':'截止'):'未設截止日',t.state]}
}
function liveCard(s,management=null){
 const phase=showPhase(s)
 const joined=!management&&enrolledShow(s)
 const body=management?{info:gigOverview(s)+management.info,links:management.links}:{
  info:gigOverview(s),summary:[s[6]+'–'+s[7],phase===1&&!joined?'開放報名':''].filter(Boolean),open:()=>openEventDetails(s),joined,
  status:joined?'已報名':phase===1?'開放報名':'報名已截止'
 }
 return {date:s[0],id:'event:'+shows.indexOf(s),title:s[1],scope:scopeInfo(s[2]),caption:phase===2?'已結束':phase===0?'進行中':management?'開放報名':'活動',
  variant:s[4]===1?'coffee':s[4]===2?'solo':'',className:joined?'isEnrolled':'',art:s[4]===1?'<svg class="cup" viewBox="0 0 150 150" aria-hidden="true"><path d="M100 84Q154 65 133 101Q125 112 100 109" stroke="#fff0cf" stroke-width="8" fill="none"/><ellipse cx="74" cy="128" rx="62" ry="8" fill="#edaf78"/><path d="M24 75Q25 134 73 129Q117 128 119 75" fill="#fff0cf"/><ellipse cx="71" cy="75" rx="46" ry="11" stroke="#fff0cf" stroke-width="5" fill="#562c23"/><path d="M49 57Q31 47 48 32M83 51Q66 40 86 23" fill="none" stroke="#fff0cf" stroke-width="3"/><text x="57" y="117" fill="#803d2c" font-size="34">♫</text></svg>':'',
  ...body}

}
