db.signedOut=true
render()
function activityClock(){
 return taipeiDay()+'|'+shows.map(showPhase).join('')
}
let lastSlot=Math.floor(Date.now()/3600000),lastActivity=activityClock()
function refreshSchedule(){
 if(db.signedOut||modal.open)return
 const slot=Math.floor(Date.now()/3600000),stamp=activityClock()
 const activityChange=stamp!==lastActivity
 const refresh=page===3?activityChange:[0,1,7,6,9].includes(page)&&(lastSlot!==slot||activityChange)
 lastSlot=slot
 lastActivity=stamp
 if(!refresh)return
 const pos=page===3?$('rail')?.scrollLeft:0
 render()
 if(page===3)restoreRail(pos)
}
setInterval(refreshSchedule,15000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshSchedule()})
