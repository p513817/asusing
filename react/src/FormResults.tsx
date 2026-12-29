import {useLayoutEffect,useRef} from 'react'
import {gsap} from 'gsap'
import {animate} from 'motion'
import {CountingNumber} from '@animate-ui/react/primitives/texts/counting-number'
import {scale,spring,transition} from '@animate-ui/react/utils/motion'
import {Dialog,mountDialog} from './Dialog'

type Summary={title:string;multiple:boolean;total:number;options:{label:string;count:number}[]}

export function bounceQuestionType(field:HTMLSelectElement){
  const motion=window.matchMedia('(prefers-reduced-motion: no-preference)')
  if(!motion.matches)return
  const pop=animate(field,{transform:[`scale(${scale.action})`,'scale(1)']},spring.bounce)
  const stop=()=>pop.complete()
  motion.addEventListener('change',stop,{once:true})
  pop.finished.finally(()=>motion.removeEventListener('change',stop))
}

function Results({items}:{items:Summary[]}){
  const root=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const media=gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)',()=>{
      gsap.from('.resultFill',{scaleX:0,transformOrigin:'left center',duration:0.35,ease:'power2.out'})
    },root)
    return ()=>media.revert()
  },[])
  return <div className="dayContent formResults" ref={root} tabIndex={0}>
    {items.map(({title,multiple,total,options},index)=><section key={index}>
      <h3>{title}</h3>
      <p>{multiple?'複選':'單選'} · {total} 人作答{multiple?' · 比例依作答人數計算':''}</p>
      {options.map(({label,count})=>{
        const percent=total?Math.round(100*count/total):0
        return <div key={label} className="resultOption">
          <div><span>{label}</span><strong>
            <CountingNumber number={count} transition={transition.disclosure}/> 票 · <CountingNumber number={percent} transition={transition.disclosure}/>%
          </strong></div>
          <div className="resultTrack" aria-hidden="true"><div className="resultFill" style={{width:percent+'%'}}/></div>
        </div>
      })}
    </section>)}
  </div>
}

export function showFormResults(title:string,items:Summary[]){
  mountDialog(close=><Dialog title={title+' · 投票統計'} className="memberDetail" close={close} dismissOnBackdrop>
    <Results items={items}/>
  </Dialog>)
}
