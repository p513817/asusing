'use client'
import {useLayoutEffect,useRef,useState} from 'react'
import {gsap} from 'gsap'
import {AnimatePresence,motion,useIsPresent} from 'motion/react'
import {ReducedMotionConfig,useMotionTokens,useShouldReduceMotion} from '@animate-ui/react/utils/motion'
import {Choice} from './Choice'

type Option={value:string;label:string;name:string;inCourse:boolean}
type Substitute={user:string;name:string;contact:string;manual?:boolean}
export type LeavePickerProps={
  options:Option[]
  initial:Substitute
  match:(options:Option[],draft:Substitute)=>Option|undefined
  change:(draft:Substitute)=>void
}

// Match partial names in order, even when a middle character is omitted.
function matches({label}:Pick<Option,'label'>,query:string){
  const text=label.normalize('NFKC').toLowerCase()
  return query.normalize('NFKC').toLowerCase().trim().split(/\s+/).every(word=>{
    let pos=0
    for(const char of word){
      const found=text.indexOf(char,pos)
      if(found<0)return false
      pos=found+char.length
    }
    return true
  })
}

function ContactField({value,change}:{value:string;change:(contact:string)=>void}){
  const {transition,blur}=useMotionTokens()
  const present=useIsPresent()
  const timing=useShouldReduceMotion()?transition.instant:transition.disclosure
  const closed={height:0,opacity:0,filter:blur.disclosure}
  return <motion.div className="substituteContact" inert={!present}
    initial={closed} animate={{height:'auto',opacity:1,filter:'blur(0px)',transitionEnd:{filter:'none'}}}
    transition={timing} exit={{...closed,transition:timing}}>
    <label htmlFor="substituteContact">聯絡方式 <small>選填</small></label>
    <input id="substituteContact" name="contact" autoComplete="off" maxLength={150}
      placeholder="電話、LINE ID 或電子郵件" disabled={!present}
      value={value} onChange={e=>change(e.target.value)}/>
  </motion.div>
}

export function LeavePicker({options,initial,match,change}:LeavePickerProps){
  const [value,setValue]=useState(initial)
  const field=useRef<HTMLDivElement>(null)
  const focusContact=useRef(false)
  const {spring,scale,transition}=useMotionTokens()
  const reduce=useShouldReduceMotion()
  const person=match(options,value)
  const unavailable=value.user&&!person
  const showContact=person?!person.inCourse:!!value.name.trim()
  useLayoutEffect(()=>{
    if(!focusContact.current)return
    focusContact.current=false
    field.current?.querySelector<HTMLInputElement>('#substituteContact')?.focus()
  },[value])
  useLayoutEffect(()=>{
    if(!value.user||reduce)return
    const ctx=gsap.context(()=>{
      gsap.from('.choice__single-value',{opacity:0,duration:transition.fade.duration,clearProps:'opacity'})
    },field)
    return ()=>ctx.revert()
  },[value.user,reduce,transition.fade.duration])
  function update(next:Substitute){
    setValue(next)
    change(next)
  }
  function select(user:string){
    update({user,name:'',contact:user&&person?.value===user?value.contact:''})
  }
  function typeName(name:string){
    const same=!!name.trim()&&name.trim()===value.name.trim()
    update({user:'',name,manual:same&&value.manual,contact:same?value.contact:''})
  }
  function acceptName(){
    focusContact.current=true
    update({...value,name:value.name.trim(),manual:true,contact:person?'':value.contact})
  }
  return <ReducedMotionConfig>
    <div ref={field} onKeyDownCapture={event=>{
      // Let the native dialog handle Escape once the combobox has closed.
      if(event.nativeEvent.isComposing||!(event.target instanceof HTMLInputElement)||
        event.target.getAttribute('aria-expanded')!=='false')return
      if(event.key==='Escape')event.stopPropagation()
      if(event.key==='Enter'&&showContact){
        event.preventDefault()
        field.current?.querySelector<HTMLInputElement>('#substituteContact')?.focus()
      }
    }}>
      <label className="substituteLabel" htmlFor="substitute">代上學員 <small>選填</small></label>
      <div className="substituteEntry">
        {(value.user||value.name)&&<motion.button type="button" aria-label="清除代上學員"
          initial={{transform:'scale(1)'}} whileTap={{transform:`scale(${reduce?1:scale.press})`}}
          transition={spring.press} onClick={()=>{
            select('')
            field.current?.querySelector('input')?.focus()
          }}>清除</motion.button>}
        <Choice id="substitute" label="代上學員" search filter={matches} value={value.user} options={options}
          freeInput={{text:value.name,change:typeName,accept:acceptName,
            action:value.name.trim()?'使用輸入的姓名「'+value.name.trim()+'」':''}}
          change={select} placeholder={options.length?'直接輸入姓名，或搜尋班級':'直接輸入姓名'}/>
      </div>
      {unavailable&&<span role="alert">原選學員已無法代上，請重新選擇或清除。</span>}
      <AnimatePresence>
        {showContact&&<ContactField value={value.contact} change={contact=>update({...value,contact})}/>}
      </AnimatePresence>
    </div>
  </ReducedMotionConfig>
}
