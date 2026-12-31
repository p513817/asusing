import {useEffect,useLayoutEffect,useState} from 'react'
import {createPortal} from 'react-dom'
import {Check} from 'lucide-react'
import {toast,Toaster} from 'sonner'

type Kind='error'|'success'|'info'|'warning'|'loading'
type Action={label:string;run:()=>void}
const times={success:3000,info:4000,warning:5000,error:Infinity,loading:Infinity}
const symbols={success:'✓',info:'i',warning:'!',error:'!',loading:'◌'}
let sequence=0
let active: {id:string;remove:()=>void}|undefined

export function Notices(){
  return <Toaster position="top-right" visibleToasts={1} offset={18} mobileOffset={12} containerAriaLabel="系統通知"/>
}

function Message({id,text,kind,action,host}:{id:string;text:string;kind:Kind;action?:Action;host:HTMLElement|null}){
  const [hover,setHover]=useState(false)
  const [focus,setFocus]=useState(false)
  const [hidden,setHidden]=useState(false)
  const paused=hover||focus
  const close=()=>toast.dismiss(id)
  useLayoutEffect(()=>{
    const remove=()=>{setHidden(true);toast.dismiss(id)}
    // Navigation may dismiss a queued toast before Sonner mounts its content.
    if(!toast.getToasts().some(item=>item.id===id)){
      remove()
      return
    }
    active?.remove()
    active={id,remove}
    return ()=>{if(active?.id===id)active=undefined}
  },[id])
  useLayoutEffect(()=>{
    if(hidden||!host?.isConnected)return
    host.dataset.noticeHost=id
    if(!host.matches(':popover-open'))host.showPopover?.()
    return ()=>{if(host.dataset.noticeHost===id&&host.isConnected)host.hidePopover?.()}
  },[host,hidden,id])
  useEffect(()=>{
    const duration=action&&kind!=='error'?7000:times[kind]
    if(hidden||paused||!Number.isFinite(duration))return
    const timer=setTimeout(()=>toast.dismiss(id),duration)
    return ()=>clearTimeout(timer)
  },[hidden,paused,kind,action,id])
  if(hidden)return null
  const message=<div id="flowNotice" data-kind={kind} role={kind==='error'?'alert':'status'}
    // Keep mouse dismissal from moving focus into the toaster and back over a newer edit.
    onMouseDown={e=>{if(e.target instanceof HTMLButtonElement)e.preventDefault()}}
    onPointerEnter={e=>setHover(e.pointerType==='mouse')} onPointerLeave={()=>setHover(false)}
    onFocus={()=>setFocus(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocus(false)}}>
    <b aria-hidden="true">{kind==='success'?<>
      <Check size={15} strokeWidth={3}/>
      <i className="petalBurst"/>
    </>:symbols[kind]}</b>
    <span>{text}</span>
    {action&&<button type="button" onClick={()=>{close();action.run()}}>{action.label}</button>}
    <button type="button" aria-label="關閉提示" onClick={close}>×</button>
  </div>
  return host?createPortal(message,host):message
}

// Only the latest edit can be undone, so replace the previous notice.
export function showNotice(text:string,kind:Kind='info',action?:Action,position:'top-right'|'bottom-center'='top-right'){
  const id='flow-'+(++sequence)
  // A native modal makes the page-level toaster inert.
  const host=document.querySelector<HTMLElement>('dialog[open] [data-notice-host]')
  toast.custom(()=><Message id={id} text={text} kind={kind} action={action} host={host}/>,{id,duration:Infinity,position})
  return ()=>{if(active?.id===id)active.remove();else toast.dismiss(id)}
}
