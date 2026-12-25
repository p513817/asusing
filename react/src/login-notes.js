const loginNotes=(()=>{
 const stage=$('loginNotes'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let active=null
const shapes=[
 '<path d="M13 27V6L35 1V28H31V10L17 13V31H13Z"/><ellipse cx="10" cy="31" rx="8" ry="5.7" transform="rotate(-19 10 31)"/><ellipse cx="28" cy="27" rx="8" ry="5.7" transform="rotate(-19 28 27)"/>',
 '<path d="M19 30V2H23C25 10 40 11 30 26C32 18 27 16 23 15V30Z"/><ellipse cx="14.5" cy="30" rx="9" ry="6.2" transform="rotate(-25 14 30)"/>',
 '<path d="M20 30V2H24V30Z"/><ellipse cx="15" cy="30" rx="10" ry="6.4" transform="rotate(-22 15 30)"/>',
 '<path d="M13 31V7L36 2V27H32V16L17 19V31ZM17 12V15L32 12V9Z" fill-rule="evenodd"/><ellipse cx="9.5" cy="31" rx="8" ry="5.5" transform="rotate(-20 9 31)"/><ellipse cx="28.5" cy="27" rx="8" ry="5.5" transform="rotate(-20 28 27)"/>'
]
const colors=['#aa381e','#275a50','#de7547','#437582','#c48e41','#bb4226']
function finish(){
 if(!active)return
 const a=active
 active=null
 a.tween?.kill()
 if(a.frame!=null)window.cancelAnimationFrame(a.frame)
 window.clearTimeout(a.timer)
 stage.hidden=true
 stage.replaceChildren()
}
function play(){
 finish()
 if(reduce.matches||!stage||!document.createElementNS)return
 const a=active={progress:0}
 const w=window.innerWidth,h=window.innerHeight,unit=Math.min(w,h)
 const count=w<600?10:18
 const duration=w<600?2.15:2.55
 const wave=Math.PI*2
 const clamp=x=>Math.min(1,Math.max(0,x))
 const smooth=x=>clamp(x)**2*(3-2*clamp(x))
 const rand=Math.random
 stage.hidden=false
 const notes=Array.from({length:count},(_,i)=>{
  const n=document.createElementNS('http://www.w3.org/2000/svg','svg')
  const depth=rand()
  const size=16+Math.min(43,unit*.082)*depth**1.6
  n.setAttribute('viewBox','0 0 40 40')
  n.setAttribute('width',size)
  n.setAttribute('height',size)
  n.setAttribute('fill',colors[Math.floor(rand()*colors.length)])
  n.innerHTML=shapes[Math.floor(rand()*shapes.length)]
  n.style.opacity='0'
  stage.append(n)
  const lane=((i*7)%count+rand())/count
  const delay=i===0?0:rand()*.22
  const life=.52+depth*.08+rand()*.13
  const sway=(.025+rand()*.045)*unit
  const phase=rand()*wave
  const freq=.7+rand()*.95
  const drift=(rand()-.45)*unit*.21
  const tilt=(rand()-.5)*38
  const offset=rand()*.12
  let finished=false
  return t=>{
   if(finished||t<delay)return
   const p=clamp((t-delay)/life)
   finished=p===1
   const u=p*(1.22-.22*p)
   const bend=sway*(Math.sin(phase+freq*wave*p)+.23*Math.sin(phase+wave*p*2.3))
   const x=w*(.04+.92*lane)+bend+drift*p
   const y=h*(1+offset-(1.08+offset)*u)+size*(1-2*u)
   const rotation=tilt+16*Math.sin(phase+wave*freq*p+.6)
   const scale=.84+.16*smooth(p/.24)
   n.style.opacity=(.48+.46*depth)*smooth(p/.1)*(1-smooth((p-.82)/.18))
   n.style.transform='translate3d('+(x-size/2)+'px,'+(y-size/2)+'px,0) rotate('+rotation+'deg) scale('+scale+')'
  }
 })
 // Cap decorative updates independently of the display refresh rate.
 let last=-1
 function draw(t){
  if(active!==a||t<1&&(t-last)*duration<1/40)return
  last=t
  for(const move of notes)move(t)
 }
 draw(0)
 a.timer=window.setTimeout(finish,duration*1000+350)
 if(window.gsap?.to){
  try{
   a.tween=window.gsap.to(a,{progress:1,duration,ease:'none',onUpdate:()=>draw(a.progress),onComplete:finish})
   return
  }catch{}
 }
 const start=performance.now()
 function tick(now){
  if(a!==active)return
  const t=clamp((now-start)/(duration*1000))
  draw(t)
  if(t<1)a.frame=window.requestAnimationFrame(tick)
  else finish()
 }
 a.frame=window.requestAnimationFrame(tick)
}
reduce.addEventListener('change',()=>{if(reduce.matches)finish()})
 window.addEventListener?.('pagehide',finish)
 document.addEventListener('keydown',e=>{if(e.key==='Escape')finish()})
 return {play,finish}
})()
