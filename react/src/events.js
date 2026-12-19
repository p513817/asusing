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
function songFor(row,event){
 return row.eventIndex==null?row.day===event[0]:shows[row.eventIndex]===event
}
function hasSong(s){return db.songs.some(r=>songFor(r,s)&&r.user===db.user)}
function linkedVisible(i){
 const links=shows.filter(s=>s[11]===i)
 return !links.length||visibleShows().some(s=>s[11]===i)
}
function onlineItems(){
 const items=[]
 db.polls.forEach((p,i)=>{
  if(!canPoll(i))return
  const link=shows.find(s=>s[3]===i)
  if(link)return
  items.push({group:p[5]||'all',phase:ended(i)?2:0,label:'票選',title:p[0],due:deadlineFor(i),state:ended(i)?'已截止':voted(i)?'已投票':'待投票',run:'openPoll('+i+')'})
 })
 for(const i of ids()){
  const x=meta(i)
  if(x.cancel||!x.standalone||!questions(i).length||!allowed(db.courses[i][3])||!linkedVisible(i))continue
  const phase=x.start&&x.start>taipeiDay()?1:x.until&&x.until<taipeiDay()?2:0
  if(shows.some(s=>s[11]===i))continue
  items.push({group:db.courses[i][3],phase,label:'問卷',title:db.courses[i][1],due:phase===1?x.start:x.until,state:phase===1?'未開放':answerOf(i)?'已填寫':phase===2?'已截止':'待填寫',run:phase===0?'survey('+i+')':answerOf(i)?'readReply('+i+')':''})
 }
 return items.sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'))
}
function readReply(i){
 const r=answerOf(i)
 if(r&&linkedVisible(i)&&allowed(db.courses[i][3]))pop('我的回答',questions(i).map((q,j)=>'<p>'+esc(q.title)+'　'+esc(r.values[j].join('、')||'未填')+'</p>').join(''))
}
function filterEvents(k){
 railMotion?.stop()
 eventTab=k;render()
 app.querySelector?.('.eventTabs [aria-pressed="true"]')?.focus?.({preventScroll:true})
}
function gigIcon(key){
 const paths={date:'M4 5H20V21H4ZM8 3V7M16 3V7M4 10H20M8 15H10M14 15H16',pin:'M19 10Q19 15 12 22Q5 15 5 10A7 7 0 1 1 19 10ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10',check:'M4 12L10 18L20 6',song:'M9 17V6L20 3V15M9 17A3.5 3 0 1 1 2 17A3.5 3 0 1 1 9 17M20 15A3.5 3 0 1 1 13 15A3.5 3 0 1 1 20 15',vote:'M4 4H20V20H4ZM8 12L11 15L16 9',next:'M9 5L16 12L9 19',prev:'M15 5L8 12L15 19'}
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>'
}
function gigRow(icon,title,caption,run){
 return '<button class="gigRow" onclick="'+run+'">'+gigIcon(icon)+'<strong>'+esc(title)+'</strong><span>'+esc(caption)+'</span>'+gigIcon('next')+'</button>'
}
function gigDetails(s,related){
 const i=shows.indexOf(s),p=s[3],joined=enrolledShow(s),phase=showPhase(s)
 const count=db.songs.filter(r=>songFor(r,s)).length
 const when=s[0].replaceAll('-','/')+'（'+'日一二三四五六'[new Date(s[0]).getUTCDay()]+'）'
 const status=joined?'<strong>'+gigIcon('check')+'已報名</strong>':phase===2?'':'<span>報名已截止</span>'
 const registration=!auth&&phase===1?(joined?status+'<button class="withdraw" onclick="signup('+i+')">取消報名</button>':'<button class="joinGig" onclick="signup('+i+')">我要報名</button>'):status
 const song=gigRow('song',auth||phase===2?'查看歌單':hasSong(s)?'編輯歌曲':'填寫歌曲',count?'共 '+count+' 首':'尚無歌曲','songs('+i+')')
 const poll=p!=null&&db.polls[p]&&canPoll(p)?gigRow('vote',pollLabel(p),voted(p)?'已投票 · 看結果':ended(p)?'查看結果':deadlineFor(p)?deadlineFor(p).slice(5).replace('-','/')+' 截止':'前往投票','openPoll('+p+')'):''
 return '<div class="gigInfo">'+(s[9]?'<h3>'+esc(s[9])+'</h3>':'')+'<div>'+gigIcon('date')+'<time>'+when+' '+esc(s[6])+'–'+esc(s[7])+'</time></div><div>'+gigIcon('pin')+esc(s[8]||'地點待定')+'</div><div class="gigRegister">'+registration+'</div></div><div class="gigLinks">'+related+song+poll+'</div>'
}
function restoreRail(pos){
 if(page!==3||!$('rail'))return
 $('rail').scrollLeft=pos||0
 if($('rail').dispatchEvent)$('rail').dispatchEvent(new Event('scroll'))
 else syncRail()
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
 return '<article class="onlineCard"><div class="poster solo"><div>'+badge(t.group)+'<span>線上'+t.label+'</span></div><h2>'+esc(t.title)+'</h2></div><div class="gigInfo"><div>'+gigIcon('date')+date+'</div><div>'+gigIcon('vote')+t.state+'</div></div>'+(t.run?'<div class="gigLinks">'+gigRow('vote',action,'',t.run)+'</div>':'')+'</article>'
}
function liveCard(s){
 return '<article><div class="poster '+(s[4]===1?'coffee':s[4]===2?'solo':'')+'">'+(s[4]===1?'<svg class="cup" viewBox="0 0 150 150" aria-hidden="true"><path d="M100 84Q154 65 133 101Q125 112 100 109" stroke="#fff0cf" stroke-width="8" fill="none"/><ellipse cx="74" cy="128" rx="62" ry="8" fill="#edaf78"/><path d="M24 75Q25 134 73 129Q117 128 119 75" fill="#fff0cf"/><ellipse cx="71" cy="75" rx="46" ry="11" stroke="#fff0cf" stroke-width="5" fill="#562c23"/><path d="M49 57Q31 47 48 32M83 51Q66 40 86 23" fill="none" stroke="#fff0cf" stroke-width="3"/><text x="57" y="117" fill="#803d2c" font-size="34">♫</text></svg>':'')+'<div>'+badge(s[2])+ '<span>'+(showPhase(s)===2?'已結束':showPhase(s)===0?'進行中':'開放報名')+'</span></div><h2>'+esc(s[1])+'</h2></div>'+showBody(s,true)+'</article>'
}
function songs(i,index=-1,note=''){
 const s=shows[i];if(!s||s[10]||!allowed(s[2]))return
 const mine=r=>showPhase(s)!==2&&r&&songFor(r,s)&&r.user===db.user&&!auth
 const item=db.songs[index];if(index>=0&&!mine(item))return
 const rows=db.songs.map((r,k)=>!songFor(r,s)?'':'<tr><td>'+esc(r.user)+'</td><td>'+esc(r.title)+'</td><td>'+esc(r.artist||'—')+'</td><td>'+(mine(r)?'<button onclick="songs('+i+','+k+')">修改</button>':'')+'</td></tr>').join('')
 pop('活動歌單',badge(s[2])+' '+esc(s[1])+'<p role="status">'+note+'</p><table class="songs"><thead><tr><th>填寫人</th><th>歌曲</th><th>原唱</th><th></th></tr></thead><tbody>'+ (rows||'<tr><td colspan="4">還沒有人填歌</td></tr>')+'</tbody></table>'+(auth||showPhase(s)===2?'':'<form id="songForm"><label>歌曲名稱<input name="title" required maxlength="80" value="'+esc(item?.title||'')+'" placeholder="例如 小幸運"></label><label>原唱（選填）<input name="artist" maxlength="60" value="'+esc(item?.artist||'')+'" placeholder="例如 田馥甄"></label><button class="btn">'+(item?'儲存修改':'加入歌單')+'</button>'+(item?'<button type="button" onclick="songs('+i+')">取消</button>':'')+'<p id="songMsg" role="alert"></p></form>'))
 if(auth||showPhase(s)===2)return
 $('songForm').onsubmit=e=>{
 e.preventDefault();if(showPhase(s)===2){$('songMsg').textContent='活動已結束，歌單已關閉。';return}
 const data=new FormData(e.target),title=data.get('title').trim(),artist=data.get('artist').trim()
 if(!title||db.songs.some((r,k)=>mine(r)&&k!==index&&r.title.toLowerCase()===title.toLowerCase())){$('songMsg').textContent=title?'你已填過這首歌曲。':'請填寫歌曲名稱。';return}
 const row={eventIndex:i,day:s[0],user:db.user,title,artist}
 if(index<0)db.songs.push(row);else db.songs[index]=row
 const stored=save(),pos=$('rail')?.scrollLeft||0;render()
 restoreRail(pos)
 songs(i,-1,stored?'已儲存在此瀏覽器。':'已暫存，重新整理後會遺失。')
 }
}
function eventIndex(){
 const r=$('rail'),max=r.scrollWidth-r.clientWidth
 return max>0?Math.max(0,Math.min(r.children.length-1,Math.round(r.scrollLeft/max*(r.children.length-1)))):0
}
function syncRail(){if(!$('eventNo'))return;
 const r=$('rail'),i=eventIndex(),n=r.children.length
 $('eventNo').textContent=(i+1)+' / '+n
 $('prevEvent').disabled=i===0;$('nextEvent').disabled=i===n-1
}
let railMotion=null
function slideEvent(step){
 const r=$('rail')
 if(!r)return
 const index=(railMotion?.rail===r?railMotion.index:eventIndex())+step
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
function railKey(e){if(e.target===e.currentTarget&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();slideEvent(e.key==='ArrowRight'?1:-1)}}

