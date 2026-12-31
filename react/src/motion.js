function motionTime(name){
 const ms=typeof getComputedStyle==='function'?parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--'+name)):0
 return (ms||(name==='quick'?160:290))/1000
}
const studioMotion=(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let route='',timeline=null,opening=null
 const ease='power3.out'
 // Leave the actual value in place for layout and assistive technology.
 function countUp(t,nodes,duration,at){
  const cells=Array.from(nodes).slice(0,12).filter(el=>Number(el.textContent)>0)
  if(!cells.length)return
  const values=cells.map(el=>Number(el.textContent))
  const state={progress:0}
  const clear=()=>cells.forEach(el=>delete el.dataset.frame)
  t.to(state,{inherit:false,progress:1,ease,duration,onUpdate(){
   cells.forEach((el,i)=>{
    const text=String(Math.round(values[i]*state.progress))
    if(el.dataset.frame!==text)el.dataset.frame=text
   })
  },onComplete:clear},at)
  return clear
 }
 let results=null,clearResults,clearMetrics
 function pollResults(root){
  results?.revert()
  results=null
  clearResults?.()
  clearResults=null
  if(reduce.matches||!window.gsap?.timeline)return
  const bars=root.querySelectorAll('.ballot .bar div')
  if(!bars.length)return
  results=window.gsap.timeline()
  results.from(bars,{scaleX:0,transformOrigin:'left',duration:.45,ease,clearProps:'transform'},0)
  clearResults=countUp(results,root.querySelectorAll('.pollPercent'),.45,0)
 }
 function stop(){
  timeline?.revert()
  clearMetrics?.()
  clearMetrics=null
  timeline=null
 }
 function beforePaint(){
  stop()
 }
 function enter(){
  const next=[db.signedOut,auth,page,db.user,page===3?eventTab:''].join('/')
  const arrival=route.startsWith('true/')&&!db.signedOut
  const changed=next!==route
  const switchingTabs=changed&&!auth&&page===3&&route.startsWith('false/false/3/')
  const change=changed&&!db.signedOut&&!arrival
  route=next
  if(!app.classList)return
  app.classList.toggle('loginArrival',arrival)
  app.classList.toggle('fresh',change&&!switchingTabs&&!reduce.matches)
  app.classList.remove('sequenced')
  if(!changed||switchingTabs||reduce.matches||!window.gsap?.timeline)return
  const g=window.gsap
  try{
   const t=timeline=g.timeline({defaults:{duration:motionTime("travel"),ease:'power2.out',clearProps:'opacity,transform'}})
   app.classList.add('sequenced')
   const intro=(selector,offset,step=.032,distance=8)=>{
    const items=Array.from(app.querySelectorAll(selector)).slice(0,8)
    if(!items.length)return
    t.from(items,{opacity:0,y:distance,duration:.36,ease,
     stagger:Math.min(step,.18/Math.max(1,items.length-1)),
     clearProps:'opacity,transform'},offset)
   }
   if(db.signedOut){
    intro('.mast,.accessInner > h2,.accessInner > p',0,.045)
    intro('.accessInner form,.demoHint',.09,.045)
   }else if(page===0&&!auth){
    const sections=app.querySelectorAll('.flowSummary,.tasks,.updates')
    if(!arrival&&sections.length)t.from(sections,{opacity:.35,y:6,duration:.24,stagger:.045,ease},0)
   }else if((page===3||page===7)&&!auth){
    intro('.historyCaption',0)
    intro('.eventEmpty',.045,.04)
   }else{
    intro(':scope > .barTop,:scope > h2,:scope > small,:scope > .flex,.monthBar',0)
    // Keep actionable counts in sync with the navigation badge from the first frame.
    if(auth&&page===6)clearMetrics=countUp(t,app.querySelectorAll('.metrics button:not(.needsReview) strong'),.55,.08)
    intro('.metrics > button,.roster article,.duet article,.lessons:first-of-type .lesson,.pollGroup',.065)
    intro(':scope > .sheet,:scope > .calendar,:scope > .pair,:scope > .row,:scope > .filters,.monthFrame',.04,.025,5)
   }
   // Use the original SVG coordinates so the train stops at its drawn position.
   const train=app.querySelector?.('.vista .train')
   if(train&&!arrival)t.from(train,{x:-704,duration:2.65,ease:'power1.out',clearProps:'transform'},0)
   if(typeof t.duration==='function'&&!t.duration())app.classList.remove('sequenced')
  }catch(e){stop();app.classList.remove('sequenced')}
 }
 function resetDialog(){
  if(results){
   results.revert()
   results=null
   clearResults?.()
   clearResults=null
  }
  opening?.revert()
  opening=null
  window.studio?.resetDialogMotion?.(modal)
  modal.classList?.remove?.('motionDialog')
 }
 let dayPager=null
 function mountDayPager(host,labels,select){
  dayPager=window.studio.mountPaginationDots(host,labels,select)
  return dayPager
 }
 let dayTween=null,drag=null
 function clearDay(){
  drag=null
  dayTween?.revert()
  dayTween=null
 }
 function dayShift(node,mode,value){
  const g=window.gsap
  if(reduce.matches||!g?.utils||!node){clearDay();return 0}
  if(mode==='drag'){
   if(drag?.node!==node){
    clearDay()
    // Keep a single reversible snapshot for the whole gesture.
    dayTween=g.set(node,{x:0,opacity:1})
    drag={node,x:g.quickSetter(node,'x','px'),opacity:g.quickSetter(node,'opacity')}
   }
   const x=g.utils.clamp(-56,56,value)
   drag.x(x)
   drag.opacity(1-Math.abs(x)/240)
   return x
  }
  clearDay()
  const offset=mode==='enter'?value*g.utils.clamp(36,64,node.clientWidth*.15):value
  dayTween=g.fromTo(node,{x:offset,opacity:mode==='enter' ? .55 : 1-Math.abs(offset)/240},
   {x:0,opacity:1,duration:mode==='enter' ? .28 : .2,ease,clearProps:'transform,opacity'})
 }
 function takePager(){
  const pager=dayPager
  dayPager=null
  return pager
 }
 function cancelExit(){
  dayPager?.destroy()
  dayPager=null
  clearDay()
  window.studio?.resetDialogMotion?.(modal)
 }
 function shiftDetail(node,direction){
  clearDay()
  if(!node||reduce.matches||!window.gsap?.fromTo)return
  dayTween=window.gsap.fromTo(node,{x:direction*12,opacity:.75},
   {x:0,opacity:1,duration:motionTime("quick"),ease,clearProps:'transform,opacity'})
 }
 function signupFeedback(mark){
  // Keep focus and hit targets stationary. Cap the stagger for long lists.
  const rows=Array.from(modal.querySelectorAll('.signupForms .relationLink')).slice(0,6)
  opening.from(mark,{scale:.55,rotation:-16,duration:.38,ease:'back.out(2)',clearProps:'transform'},.04)
  opening.from(mark.querySelector('path'),{strokeDashoffset:24,duration:.24,ease:'power2.out',clearProps:'strokeDashoffset'},.12)
  opening.from(modal.querySelector('.signupCount'),{scale:.85,duration:.3,ease:'back.out(2.5)',clearProps:'transform'},.12)
  rows.forEach((row,i)=>{
   opening.from(row.children,{opacity:.4,y:6,duration:.3,ease,clearProps:'opacity,transform'},.1+i*.03)
  })
 }
 function reveal(){
  if(!modal.open){cancelExit();resetDialog();return}
  if(reduce.matches||!window.gsap?.timeline||opening)return
  try{
   modal.classList.add('motionDialog')
   window.studio?.enterDialog?.(modal)
   opening=window.gsap.timeline()
   const mark=modal.querySelector('.signupMark')
   if(mark)signupFeedback(mark)
   pollResults(modal)
   const bars=modal.querySelectorAll('.bar:not(.ballot .bar) div')
   if(bars.length)opening.from(bars,{scaleX:0,transformOrigin:'left',duration:.45,ease},.11)
  }catch{resetDialog()}
 }
 if(typeof MutationObserver==='function'&&modal.nodeType){
  new MutationObserver(reveal).observe(modal,{attributes:true,attributeFilter:['open']})
 }
 function dismiss(){
  if(window.studio?.dismissDialog)window.studio.dismissDialog(modal)
  else modal.close()
 }
 modal.addEventListener?.('cancel',e=>{e.preventDefault();dismiss()})
 reduce.addEventListener('change',()=>{
  if(!reduce.matches)return
  clearDay()
  stop()
  if(modal.hasAttribute?.('data-dismissing'))modal.close()
  resetDialog()
 })
 return {pollResults,shiftDetail,takePager,restorePager:pager=>{dayPager=pager},beforePaint,enter,dismiss,cancelExit,resetDialog,reveal,dayShift,mountDayPager}
})()

