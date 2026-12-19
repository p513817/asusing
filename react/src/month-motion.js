function swipeMonth(dx,dy,width){
 if(Math.abs(dx)<Math.max(40,Math.min(width*.16,80))||Math.abs(dx)<=Math.abs(dy)*1.6)return 0
 return dx<0?1:-1
}
function bindMonth(){
 const frame=app.querySelector?.('.monthFrame')
 if(!frame?.addEventListener)return
 let start=null,block=false
 frame.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0){start=null;return}
  block=false
  start={x:e.clientX,y:e.clientY,id:e.pointerId}
  e.target.setPointerCapture?.(e.pointerId)
 })
 frame.addEventListener('pointercancel',()=>{start=null})
 frame.addEventListener('pointerup',e=>{
  if(!start||start.id!==e.pointerId)return
  const dx=e.clientX-start.x,dy=e.clientY-start.y
  start=null
  block=Math.abs(dx)>12||Math.abs(dy)>12
  const step=swipeMonth(dx,dy,frame.clientWidth)
  if(step)change(m+step)
 })
 frame.addEventListener('click',e=>{
  if(block&&e.detail){e.preventDefault();e.stopPropagation()}
  block=false
 },true)
 frame.addEventListener('keydown',e=>{
  if(!['PageUp','PageDown'].includes(e.key))return
  const index=Array.from(frame.querySelectorAll('.day')).indexOf(e.target)
  e.preventDefault()
  change(m+(e.key==='PageUp'?-1:1))
  const days=app.querySelectorAll('.calendar:not(.monthLeaving) .day')
  days[Math.max(0,Math.min(index,days.length-1))]?.focus({preventScroll:true})
 })
}
let finishMonthSlide=null
function monthSlide(old,dir){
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
   const timing={duration:.32,ease:'power2.inOut'}
   t.fromTo(grid,{xPercent:dir*101},{...timing,xPercent:0,clearProps:'transform'},0)
   t.to(old,{...timing,xPercent:-dir*101,opacity:.55},0)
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
