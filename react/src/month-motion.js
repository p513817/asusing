function swipeMonth(dx,dy,width){
 if(Math.abs(dx)<Math.max(40,Math.min(width*.16,80))||Math.abs(dx)<=Math.abs(dy)*1.6)return 0
 return dx<0?1:-1
}
function bindMonth(){
 const frame=app.querySelector?.('.monthFrame')
 if(!frame?.addEventListener)return
 const grid=frame.querySelector?.('.calendar')
 const preference=matchMedia('(prefers-reduced-motion: reduce)')
 const handlers=[]
 function on(name,fn,capture=false){
  frame.addEventListener(name,fn,capture)
  handlers.push(()=>frame.removeEventListener(name,fn,capture))
 }
 let start=null,block=false,returning=null
 function reset(){
  if(start)start.offset=0
  returning?.kill()
  returning=null
  grid?.style.removeProperty('translate')
 }
 function settle(){
  if(!grid?.style.translate||preference.matches||!window.gsap?.to)return reset()
  const state={x:parseFloat(grid.style.translate)}
  returning=window.gsap.to(state,{x:0,duration:.24,ease:'power3.out',
   onUpdate:()=>{grid.style.translate=state.x+'px'},onComplete:reset})
 }
 function cancel(){
  if(!start)return
  if(start?.drag)block=true
  start=null
  settle()
 }
 on('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0){cancel();return}
  finishMonthSlide?.()
  reset()
  block=false
  start={x:e.clientX,y:e.clientY,id:e.pointerId,width:frame.clientWidth,offset:0}
  if(e.isTrusted!==false)e.target.setPointerCapture?.(e.pointerId)
 })
 on('pointermove',e=>{
  if(!start||e.pointerId!==start.id)return
  const dx=e.clientX-start.x,dy=e.clientY-start.y
  if(!start.drag){
   if(Math.max(Math.abs(dx),Math.abs(dy))<8)return
   if(Math.abs(dx)<=Math.abs(dy)*1.6){block=true;start=null;return}
   start.drag=true
   block=true
  }
  if(!grid||preference.matches||!window.gsap?.timeline)return
  const edge=(m===0&&dx>0)||(m===finalMonth&&dx<0)
  const limit=start.width*(edge ? .08 : .27)
  start.offset=Math.sign(dx)*limit*(1-Math.exp(-Math.abs(dx)*(edge ? .35 : .86)/Math.max(1,limit)))
  grid.style.translate=start.offset+'px'
 })
 on('pointercancel',cancel)
 on('lostpointercapture',e=>{if(e.pointerId===start?.id)cancel()})
 on('pointerup',e=>{
  if(!start||start.id!==e.pointerId)return
  const dx=e.clientX-start.x,dy=e.clientY-start.y
  const {offset,width}=start
  start=null
  block=block||Math.abs(dx)>12||Math.abs(dy)>12
  const step=swipeMonth(dx,dy,width)
  if(!step||m+step<0||m+step>finalMonth){settle();return}
  reset()
  change(m+step,offset)
 })
 on('click',e=>{
  if(block&&e.detail){e.preventDefault();e.stopPropagation()}
  block=false
 },true)
 on('keydown',e=>{
  if(!['PageUp','PageDown'].includes(e.key))return
  const index=Array.from(frame.querySelectorAll('.day')).indexOf(e.target)
  e.preventDefault()
  change(m+(e.key==='PageUp'?-1:1))
  const days=app.querySelectorAll('.calendar:not(.monthLeaving) .day')
  days[Math.max(0,Math.min(index,days.length-1))]?.focus({preventScroll:true})
 })
 preference.addEventListener?.('change',reset)
 return ()=>{
  handlers.forEach(remove=>remove())
  preference.removeEventListener?.('change',reset)
  reset()
  finishMonthSlide?.()
 }
}
let finishMonthSlide=null
function monthSlide(old,dir,offset=0){
 finishMonthSlide?.()
 const grid=app.querySelector('.monthFrame > .calendar')
 const preference=matchMedia('(prefers-reduced-motion: reduce)')
 if(!grid||grid===old||preference.matches)return
 const frame=grid.parentElement
 old.inert=true
 old.setAttribute('aria-hidden','true')
 old.classList.add('monthLeaving')
 frame.append(old)
 let transition=null
 const done=()=>{
  if(finishMonthSlide!==done)return
  finishMonthSlide=null
  preference.removeEventListener?.('change',done)
  transition?.kill()
  old.remove()
  grid.style.removeProperty('transform')
 }
 finishMonthSlide=done
 preference.addEventListener?.('change',done)
 if(window.gsap?.timeline){
  try{
   const t=window.gsap.timeline({defaults:{duration:motionTime("travel"),ease:'power2.out'},onComplete:done})
   transition=t
   t.eventCallback?.('onComplete',done)
   const timing={duration:offset ? .27 : .33,ease:offset?'power3.out':'power2.inOut'}
   t.fromTo(grid,{x:offset,xPercent:dir*101},{...timing,x:0,xPercent:0,clearProps:'transform'},0)
   t.fromTo(old,{x:offset},{...timing,x:0,xPercent:-dir*101,opacity:.65},0)
   return
  }catch{transition?.kill();transition=null;grid.style.removeProperty('transform')}
 }
 if(!grid.animate){done();return}
 const opts={duration:motionTime("travel")*1000,easing:'cubic-bezier(.22,.72,.2,1)'}
 const outgoing=old.animate([{transform:'none'},{transform:'translateX('+(-dir*101)+'%)'}],opts)
 const a=grid.animate([{transform:'translateX('+(dir*101)+'%)'},{transform:'none'}],opts)
 transition={kill(){a.oncancel=null;a.cancel();outgoing.cancel()}}
 a.onfinish=a.oncancel=done
}
