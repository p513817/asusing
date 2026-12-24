function myClass(){return db.codes[db.groups.findIndex(g=>g.includes(db.user))]}
function allowed(g){return auth||!g||g==='all'||g===myClass()}
function canCourse(i){return !!db.courses[i]&&services.courses.visible(db.courses[i],meta(i),auth,g=>allowed(g)||['代課','換課'].includes(leaveSlot(db.user,i)))}
function groupTone(g){return ({A:0,B:1,en:2,jp:3})[g]??(g&&g!=='all'?4+Number(g.slice(1))%3:7)
}
function badge(g){
 return '<span class="scope tone'+groupTone(g)+'">'+esc(groupLabel(g))+'</span>'
}
function tagPair(type,group){
 return '<span class="tagPair">'+pill(type)+badge(group)+'</span>'
}
function courseTags(i){
 return tagPair(courseType(i),db.courses[i][3])+(meta(i).tentative&&!meta(i).cancel?'<span class="tentativeTag">暫定</span>':'')
}
function outline(i){return services.courses.outline(db.courses[i])}
function defaultRoom(i){return meta(i).place??demoConfig.groupDefaults?.[db.courses[i][3]]?.room??demoConfig.room}
function lessonFrom(i){return meta(i).from||'19:00'}
function lessonTo(i){return meta(i).to||'21:00'}
function lessonStart(i){return Date.parse(db.courses[i][0]+'T'+lessonFrom(i)+':00+08:00')}
function lessonEnd(i){return Date.parse(db.courses[i][0]+'T'+lessonTo(i)+':00+08:00')}
function nearest(){return services.courses.nearest(db.courses,i=>canCourse(i)&&!meta(i).cancel,lessonEnd,clubNow(),lessonStart)}
const editorStack=[]
let page=0,m=Math.max(0,Math.min(finalMonth,monthIndex(taipeiDay()))),day=taipeiDay(),auth=false,activeGroup=-1,editor=null
let staffPreview=null
const staleMessage='其他分頁已更新資料。請先保留未送出的內容，再重新整理此頁。'
function save(){
 if(staffPreview!==null||services.state.save(db))return true
 if(services.state.isStale())flowNotice(staleMessage,true)
 return false
}
function resetDemo(){
 if(playMode)return restartPlay(playScene.id)
 panel('重設示範','此瀏覽器的示範資料會被清除。',()=>{
  if(!services.state.reset())return fail(services.state.isStale()?staleMessage:'無法清除示範資料，請檢查瀏覽器儲存設定。')
  location.reload()
 },'確認重設')
}

function agendaCourses(date){
 return db.courses.flatMap(([d],i)=>d===date&&canCourse(i)?[i]:[])
}
function calendarNearest(){
 return services.courses.nearest(db.courses,i=>calendarCourse(i)&&!meta(i).cancel,lessonEnd,clubNow(),lessonStart)
}
function openNearest(){
 const i=auth&&page===1?calendarNearest():nearest()
 if(i<0)return flowNotice('目前沒有即將上課的課程。')
 day=db.courses[i][0]
 m=monthIndex(day)
 render()
 course(i)
}
