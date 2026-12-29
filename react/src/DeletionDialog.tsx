'use client'
import {useId,useLayoutEffect,useRef,useState} from 'react'
import {AlertTriangle,ArrowRight,Trash2,X} from 'lucide-react'
import {motion} from 'motion/react'
import {ReducedMotionConfig,useMotionTokens,useShouldReduceMotion} from '@animate-ui/react/utils/motion'
import {mountDialog,useModal} from './Dialog'
import {dismissDialog} from './dialogMotion'

type Item={key:string;title:string;meta:string;detail?:string}
type Choice=Item & {source:string;shared:string[]}
type Plan={
  title:string
  roots:Item[]
  preview:(chosen:Set<string>)=>{choices:Choice[];deleted:Item[];impact:Item[];lost:number}
}
type Props={plan:Plan;accept:(chosen:Set<string>)=>void;dispose:()=>void}

function Items({items}:{items:Item[]}){
  return <ul>{items.map(item=><li key={item.key}>
    <strong>{item.title}</strong>
    <span>{item.meta}</span>
    {item.detail&&<span>{item.detail}</span>}
  </li>)}</ul>
}

function DeletionDialog({plan,accept,dispose}:Props){
  const ref=useModal()
  const heading=useRef<HTMLHeadingElement>(null)
  const title=useId(),description=useId()
  const [chosen,setChosen]=useState(new Set<string>())
  const {choices,deleted,impact,lost}=plan.preview(chosen)
  const hasChoices=choices.length>0
  const [review,setReview]=useState(!hasChoices)
  const {spring,transition,scale,shift,blur}=useMotionTokens()
  const reduce=useShouldReduceMotion()
  const changed=useRef(false)
  const press=reduce?{}:{whileTap:{scale:scale.press},transition:spring.press}
  function toggle(key:string){
    const next=new Set(chosen)
    if(next.has(key))next.delete(key)
    else next.add(key)
    const valid=plan.preview(next).choices.filter(item=>next.has(item.key))
    setChosen(new Set(valid.map(item=>item.key)))
  }
  useLayoutEffect(()=>{
    heading.current?.focus({preventScroll:true})
    changed.current=true
  },[review])
  const close=()=>dismissDialog(ref.current)
  return <dialog className="deletionDialog" ref={ref} aria-labelledby={title} aria-describedby={description}
    onClose={event=>{
      const confirmed=review&&event.currentTarget.returnValue==='delete'
      dispose()
      if(confirmed)accept(chosen)
    }}>
    <div className="deleteHeading">
      <h2 ref={heading} tabIndex={-1} id={title}>{review&&hasChoices?'確認刪除範圍':plan.title}</h2>
      {hasChoices&&<span>步驟 {review?2:1} / 2</span>}
      <button aria-label="關閉" onClick={close}><X size={20}/></button>
    </div>
    <div className="deleteScroll" key={String(review)} tabIndex={0}>
      <motion.div initial={changed.current&&!reduce?{x:review?shift.step:-shift.step,filter:blur.panel,opacity:0}:false}
        animate={{x:0,filter:'blur(0px)',opacity:1}} transition={transition.panelIn}>
        {review?<div className="deleteWarning" id={description}>
          <AlertTriangle size={20} aria-hidden="true"/>
          <span>刪除後無法復原。{lost>0&&'將一併清除 '+lost+' 份表單回覆。'}
            {impact.length>0&&'另有 '+impact.length+' 項會受到影響，詳見下方清單。'}</span>
        </div>:<p id={description}>只會刪除原先選取的項目和下方勾選的內容。</p>}
        <h3>{review?'將刪除':'已選取'} · {review?deleted.length:plan.roots.length} 項</h3>
        <Items items={review?deleted:plan.roots}/>
        {review?impact.length>0&&<>
          <h3>保留但受影響 · {impact.length} 項</h3>
          <Items items={impact}/>
        </>:<>
          <h3>要一起刪除嗎？</h3>
          {choices.some(item=>item.key.startsWith('event:'))&&<p>勾選活動後，可再選擇它連結的表單。</p>}
          {choices.map(item=><label key={item.key} className="deleteChoice">
            <input type="checkbox" checked={chosen.has(item.key)} onChange={()=>toggle(item.key)}/>
            <span>
              <strong>{item.title}</strong>
              <span>{item.meta}</span>
              <span>來自「{item.source}」 · {item.detail}</span>
              {item.shared.length>0&&<span className="sharedWarning">共用中，刪除也會影響{item.shared.join('、')}</span>}
            </span>
          </label>)}
        </>}
      </motion.div>
    </div>
    <div className="deleteFooter">
      <span role="status">共 {deleted.length} 項</span>
      {review&&hasChoices?<motion.button {...press} onClick={()=>setReview(false)}>上一步</motion.button>:
        <motion.button {...press} onClick={close}>取消</motion.button>}
      {review?<motion.button key="confirm" {...press} className="btn deleteCommit"
        onClick={event=>{if(event.detail<2)dismissDialog(ref.current,'delete')}}>
        <Trash2 size={17} aria-hidden="true"/>確認刪除
      </motion.button>:<motion.button key="next" {...press} className="btn" onClick={()=>setReview(true)}>
        查看影響<ArrowRight size={17} aria-hidden="true"/>
      </motion.button>}
    </div>
  </dialog>
}

export function showDeletion(plan:Plan,accept:Props['accept']){
  mountDialog(dispose=><ReducedMotionConfig>
    <DeletionDialog plan={plan} accept={accept} dispose={dispose}/>
  </ReducedMotionConfig>)
}
