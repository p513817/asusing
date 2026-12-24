function motionTime(name){
 const ms=typeof getComputedStyle==='function'?parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--'+name)):0
 return (ms||(name==='quick'?160:290))/1000
}
const studioMotion=(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let route='',timeline=null,closing=null,opening=null
 const ease='power3.out'
 const compact=matchMedia('(max-width:760px)')
 let iconTween=null
 function acknowledgeTab(){
  iconTween?.revert()
  iconTween=null
  if(!compact.matches||auth||db.signedOut||reduce.matches||!window.gsap?.fromTo)return
  const icon=document.querySelector?.('#nav [aria-current="page"] svg')
  if(icon)iconTween=window.gsap.fromTo(icon,{y:2,scale:.92},{
   y:0,scale:1,duration:.2,ease:'back.out(1.5)',clearProps:'transform'
  })
 }
 function stop(){
  timeline?.revert()
  timeline=null
 }
 function beforePaint(){
  stop()
  iconTween?.revert()
  iconTween=null
 }
 function enter(){
  const next=[db.signedOut,auth,page,db.user,page===3?eventTab:''].join('/')
  const arrival=route.startsWith('true/')&&!db.signedOut
  const changed=next!==route
  const switchingTabs=changed&&!auth&&page===3&&route.startsWith('false/false/3/')
  if(changed&&!switchingTabs)acknowledgeTab()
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
    const sections=app.querySelectorAll('.tasks,.updates')
    if(!arrival&&sections.length)t.from(sections,{opacity:0,y:4,duration:.2,stagger:.035},0)
   }else if(page===3&&!auth){
    intro('.eventTabs',0)
    intro('#rail article,:scope > .job,:scope > p,.duet article',.045,.04)
   }else{
    intro(':scope > .barTop,:scope > h2,:scope > small,:scope > .flex,.monthBar',0)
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
  opening?.revert()
  opening=null
  modal.classList?.remove?.('motionDialog')
 }
 let dayPager=null
 function mountDayPager(host,labels,select){
  dayPager=window.studio.mountPaginationDots(host,labels,select)
  return dayPager
 }
 let dayTween=null
 function clearDay(){
  dayTween?.revert()
  dayTween=null
 }
 function dayShift(node,mode,value){
  clearDay()
  const g=window.gsap
  if(reduce.matches||!g?.utils||!node)return 0
  if(mode==='drag'){
   const x=g.utils.clamp(-56,56,value)
   dayTween=g.set(node,{x,opacity:1-Math.abs(x)/240})
   return x
  }
  const offset=mode==='enter'?value*g.utils.clamp(36,64,node.clientWidth*.15):value
  dayTween=g.fromTo(node,{x:offset,opacity:mode==='enter' ? .55 : 1-Math.abs(offset)/240},
   {x:0,opacity:1,duration:mode==='enter' ? .28 : .2,ease,clearProps:'transform,opacity'})
 }
 function cancelExit(){
  dayPager?.destroy()
  dayPager=null
  clearDay()
  if(!closing)return
  const pending=closing
  closing=null
  pending.cancel()
 }
 function reveal(){
  if(!modal.open){cancelExit();resetDialog();return}
  if(reduce.matches||!window.gsap?.timeline||closing||opening)return
  try{
   modal.classList.add('motionDialog')
   if(modal.classList.contains('studentPreview')&&!modal.classList.contains('coursePreview')){
    // Preview pop-up: rise and settle, then let the note and content follow one after another.
    opening=window.gsap.timeline()
    opening.from(modal,{opacity:0,y:18,scale:.96,duration:.26,ease:'power3.out'})
    const parts=modal.querySelectorAll('.previewNote,.previewBody>*')
    if(parts.length)opening.from(parts,{opacity:0,y:10,duration:.22,stagger:.05,ease:'power2.out',clearProps:'opacity,transform'},.08)
    return
   }
   const editor=modal.classList.contains('editor')
   opening=window.gsap.timeline()
   opening.from(modal,editor
    ?{xPercent:100,duration:.22,ease}
    :{opacity:.55,scale:.99,duration:.12,ease})
   const bars=modal.querySelectorAll('.bar div')
   if(bars.length)opening.from(bars,{scaleX:0,transformOrigin:'left',duration:.45,ease},.11)
  }catch{resetDialog()}
 }
 if(typeof MutationObserver==='function'&&modal.nodeType){
  new MutationObserver(reveal).observe(modal,{attributes:true,attributeFilter:['open']})
 }
 function dismiss(){
  if(closing)return
  if(reduce.matches){modal.close();return}
  if(window.gsap?.to&&modal.nodeType){
   const pending=closing={cancel:()=>{pending.tween?.revert();opening?.play()}}
   try{
    opening?.pause()
    const editor=modal.classList.contains('editor')
    pending.tween=window.gsap.to(modal,{opacity:0,x:editor?40:0,scale:editor?1:.985,
     duration:editor ? .15 : .12,ease:'power2.in',onComplete:()=>{
      if(closing!==pending)return
      modal.close()
      cancelExit()
      resetDialog()
     }})
    return
   }catch{cancelExit();resetDialog()}
  }
  if(!modal.animate){modal.close();return}
  const exit=closing=modal.animate([{opacity:1,transform:'none'},{opacity:0,transform:modal.classList.contains('editor')?'translateX(36px)':'scale(.985)'}],{duration:motionTime("quick")*1000,easing:'ease-in'})
  exit.onfinish=()=>{if(exit===closing){closing=null;modal.close()}}
 }
 modal.addEventListener?.('cancel',e=>{e.preventDefault();dismiss()})
 reduce.addEventListener('change',()=>{
  if(!reduce.matches)return
  clearDay()
  stop()
  iconTween?.revert()
  iconTween=null
  if(closing){cancelExit();modal.close()}
  resetDialog()
 })
 return {beforePaint,enter,dismiss,cancelExit,resetDialog,reveal,dayShift,mountDayPager}
})()

