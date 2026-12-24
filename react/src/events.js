let eventTab=null
function showPhase(s){
 return showPhaseAt(s,Date.now())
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
  items.push({id:'poll:'+i,group:p[5]||'all',phase:ended(i)?2:0,label:'票選',title:p[0],due:deadlineFor(i),state:ended(i)?'已截止':voted(i)?'已投票':'待投票',run:'openPoll('+i+')'})
 })
 for(const i of ids()){
  const x=meta(i)
  if(x.cancel||!x.standalone||!questions(i).length||!allowed(db.courses[i][3])||linkedForms.has(i))continue
  const phase=x.start&&x.start>today?1:x.until&&x.until<today?2:0
  items.push({id:'form:'+i,group:db.courses[i][3],phase,label:'問卷',title:db.courses[i][1],due:phase===1?x.start:x.until,state:phase===1?'未開放':answerOf(i)?'已填寫':phase===2?'已截止':'待填寫',run:phase===0?'survey('+i+')':answerOf(i)?'readReply('+i+')':''})
 }
 return items.sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'))
}
function readReply(i){
 const r=answerOf(i)
 if(r&&linkedVisible(i)&&allowed(db.courses[i][3]))pop('我的回答',relationSection('form',i)+questions(i).map((q,j)=>'<p>'+esc(q.title)+'　'+esc(r.values[j].join('、')||'未填')+'</p>').join(''))
}
function filterEvents(k){
 railMotion?.stop()
 eventTab=k;render()
 app.querySelector?.('.eventTabs [aria-pressed="true"]')?.focus?.({preventScroll:true})
}
function gigIcon(key){
 const paths={date:'M4 5H20V21H4ZM8 3V7M16 3V7M4 10H20M8 15H10M14 15H16',pin:'M19 10Q19 15 12 22Q5 15 5 10A7 7 0 1 1 19 10ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10',check:'M4 12L10 18L20 6',vote:'M4 4H20V20H4ZM8 12L11 15L16 9',prev:'M15 5L8 12L15 19'}
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>'
}
function gigRow(icon,title,caption,run){
 return '<button class="gigRow" onclick="'+run+'">'+gigIcon(icon)+'<strong>'+esc(title)+'</strong><span>'+esc(caption)+'</span></button>'
}
function eventMeta(s,description=''){
 return '<dl class="detailMeta">'+detailMetaRows(s[0],s[6],s[7],s[8]||'地點待定','說明',description)+'</dl>'
}
function gigOverview(s){
 return (s[9]?'<h3>'+esc(s[9])+'</h3>':'')+eventMeta(s)
}
function eventRegistration(s,card=false){
 const i=shows.indexOf(s),joined=enrolledShow(s)
 const status=joined?'<strong>'+(card?gigIcon('check'):'')+'已報名</strong>':'<span>報名已截止</span>'
 if(auth||showPhase(s)!==1)return status
 const action='signup('+i+')'
 if(!joined)return btn('我要報名',action,card?'joinGig':'btn')
 return status+btn('取消報名',action,card?'withdraw':'secondary')
}
function gigDetails(s,related){
 const p=s[3]
 const poll=p!=null&&db.polls[p]&&canPoll(p)?gigRow('vote',pollLabel(p),voted(p)?'已投票 · 看結果':ended(p)?'查看結果':deadlineFor(p)?deadlineFor(p).slice(5).replace('-','/')+' 截止':'前往投票','openPoll('+p+')'):''
 return {info:gigOverview(s)+'<div class="gigRegister">'+eventRegistration(s,true)+'</div>',links:related+poll}
}
function restoreRail(pos){
 if(page!==3||!$('rail'))return
 $('rail').scrollLeft=pos||0
 if($('rail').dispatchEvent)$('rail').dispatchEvent(new Event('scroll'))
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
 return {id:t.id,title:t.title,scope:scopeInfo(t.group),caption:'線上'+t.label,
  variant:'solo',className:'onlineCard',info:'<div>'+gigIcon('date')+date+'</div><div>'+gigIcon('vote')+t.state+'</div>',
  links:t.run?gigRow('vote',action,'',t.run):''}
}
function liveCard(s,management=null){
 const phase=showPhase(s)
 const body=management?{info:gigOverview(s)+management.info,links:management.links}:showBody(s,true)
 return {id:'event:'+shows.indexOf(s),title:s[1],scope:scopeInfo(s[2]),caption:phase===2?'已結束':phase===0?'進行中':'開放報名',
  variant:s[4]===1?'coffee':s[4]===2?'solo':'',className:'',art:s[4]===1?'<svg class="cup" viewBox="0 0 150 150" aria-hidden="true"><path d="M100 84Q154 65 133 101Q125 112 100 109" stroke="#fff0cf" stroke-width="8" fill="none"/><ellipse cx="74" cy="128" rx="62" ry="8" fill="#edaf78"/><path d="M24 75Q25 134 73 129Q117 128 119 75" fill="#fff0cf"/><ellipse cx="71" cy="75" rx="46" ry="11" stroke="#fff0cf" stroke-width="5" fill="#562c23"/><path d="M49 57Q31 47 48 32M83 51Q66 40 86 23" fill="none" stroke="#fff0cf" stroke-width="3"/><text x="57" y="117" fill="#803d2c" font-size="34">♫</text></svg>':'',
  ...body}

}
function eventIndex(){
 const r=$('rail'),max=r.scrollWidth-r.clientWidth
 return max>0?Math.max(0,Math.min(r.children.length-1,Math.round(r.scrollLeft/max*(r.children.length-1)))):0
}
let railMotion=null
function slideEvent(index){
 const r=$('rail')
 if(!r)return
 const el=r.children[index]
 if(!el)return
 railMotion?.stop()
 const left=el.offsetLeft-r.firstElementChild.offsetLeft
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 if(reduce.matches||!window.gsap?.to||!r.style){
  r.scrollTo({left,behavior:reduce.matches?'instant':'smooth'})
  return
 }
 const {scrollSnapType,scrollBehavior}=r.style
 const state={rail:r,index,x:r.scrollLeft,stop}
 function stop(){
  if(railMotion!==state)return
  railMotion=null
  state.tween?.kill()
  r.style.scrollSnapType=scrollSnapType
  r.style.scrollBehavior=scrollBehavior
  r.removeEventListener('pointerdown',stop)
  r.removeEventListener('wheel',stop)
  reduce.removeEventListener?.('change',stop)
 }
 railMotion=state
 r.style.scrollSnapType='none'
 r.style.scrollBehavior='auto'
 r.addEventListener('pointerdown',stop,{passive:true})
 r.addEventListener('wheel',stop,{passive:true})
 reduce.addEventListener?.('change',stop)
 try{
  state.tween=window.gsap.to(state,{x:left,duration:.38,ease:'power2.inOut',
   onUpdate:()=>{r.scrollLeft=state.x},onComplete:stop,onInterrupt:stop})
 }catch{stop();r.scrollLeft=left}
}
function railKey(e){if(e.target===e.currentTarget&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();slideEvent((railMotion?.rail===e.currentTarget?railMotion.index:eventIndex())+(e.key==='ArrowRight'?1:-1))}}

