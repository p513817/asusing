db.signedOut=!playMode
if(!playMode)window.addEventListener?.('storage',event=>{
 if((event.key===key||event.key===null)&&services.state.isStale()){
  if(db.signedOut&&!$('loginUser')?.value&&!$('loginPass')?.value)location.reload()
  else flowNotice(staleMessage,true)
 }
})
if(playMode){
 const requested=demoParams.get('member')
 auth=!requested||!playMembers(playScene).some(m=>m.user===requested)
 if(!auth)db.user=requested
 page=auth?6:0
 if(requested)history.replaceState(null,'','?demo=play&scene='+playScene.id+location.hash)
 window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()})
}
render()
window.addEventListener?.('popstate',syncVersionRoute)
if(typeof location!=='undefined'&&location.hash==='#versions')syncVersionRoute()
else if(versionPreview)showVersionHistory(()=>$('profile').focus())
function activityClock(){
 const now=clubNow()
 const lessons=ids().map(i=>now<lessonStart(i)?0:now<lessonEnd(i)?1:2)
 return taipeiDay()+'|'+shows.map(showPhase).join('')+'|'+lessons.join('')
}
let lastSlot=Math.floor(clubNow()/3600000),lastActivity=activityClock()
function refreshSchedule(){
 if(db.signedOut||modal.open||editor||closeVersionPage)return
 const slot=Math.floor(clubNow()/3600000),stamp=activityClock()
 const activityChange=stamp!==lastActivity
 const refresh=page===3?activityChange:[0,1,7,6,9].includes(page)&&(lastSlot!==slot||activityChange)
 lastSlot=slot
 lastActivity=stamp
 if(!refresh)return
 render()
}
setInterval(refreshSchedule,15000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshSchedule()})

// Keep native scrolling and show the compact indicator only during interaction.
const compactScroll=matchMedia('(max-width:760px)')
const scrollIdle=new WeakMap()
document.addEventListener('scroll',event=>{
 if(!compactScroll.matches)return
 const area=event.target===document?document.scrollingElement:event.target
 if(!area?.classList)return
 area.classList.add('scrolling')
 clearTimeout(scrollIdle.get(area))
 scrollIdle.set(area,setTimeout(()=>{
  area.classList.remove('scrolling')
  scrollIdle.delete(area)
 },750))
},{capture:true,passive:true})
