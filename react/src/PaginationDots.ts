import {gsap} from 'gsap'

// The React decks and the native dialog each own a separate instance.
export function mountPaginationDots(host:HTMLElement, labels:string[], select:(index:number)=>void, controls?:string){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const track=document.createElement('div')
  track.className='paginationDots'
  const buttons=labels.map((label,index)=>{
    const button=document.createElement('button')
    button.type='button'
    button.setAttribute('aria-label',label)
    if(controls) button.setAttribute('aria-controls',controls)
    button.onclick=()=>select(index)
    track.append(button)
    return button
  })
  const marker=document.createElement('span')
  marker.className='paginationWorm'
  marker.setAttribute('aria-hidden','true')
  track.append(marker)
  host.replaceChildren(track)
  const clamp=gsap.utils.clamp(0,buttons.length-1)
  const state={position:0}
  let current=-1
  let tween:gsap.core.Tween|undefined

  function paint(){
    // Scale the prototype's 20 / 30 / 40 / 20 widths to a 10px resting dot.
    const f=state.position%1
    const stretch=f<.5?f:f<.75?2*f-.5:4*(1-f)
    marker.style.transform='translateX('+(state.position*100)+'%)'
    marker.style.setProperty('--inset',(5-5*stretch)+'px')
  }
  function update(index:number,position=index,animate=false){
    index=Math.round(clamp(index))
    if(index!==current){
      buttons[current]?.removeAttribute('aria-current')
      current=index
      const selected=buttons[index]
      selected.setAttribute('aria-current','true')
      if(track.scrollWidth>track.clientWidth){
        track.scrollLeft=selected.offsetLeft+(selected.offsetWidth-track.clientWidth)/2
      }
    }
    const target=reduce.matches?index:clamp(position)
    if(!tween&&target===state.position)return
    tween?.kill()
    if(animate&&!reduce.matches&&target!==state.position){
      tween=gsap.to(state,{position:target,duration:gsap.utils.clamp(.18,.42,.3*Math.abs(target-state.position)),ease:'power2.out',onUpdate:paint,onComplete:()=>{tween=undefined}})
    }else{
      tween=undefined
      state.position=target
      paint()
    }
  }
  function reset(){update(current)}
  reduce.addEventListener('change',reset)
  paint()
  update(0)
  return {update,focus:()=>buttons[current].focus({preventScroll:true}),destroy(){
    tween?.kill()
    reduce.removeEventListener('change',reset)
    track.remove()
  }}
}
