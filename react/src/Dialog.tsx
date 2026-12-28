import {useId,useLayoutEffect,useRef,type ReactNode} from 'react'
import {createRoot} from 'react-dom/client'
import {enterDialog,resetDialogMotion,dismissDialog} from './dialogMotion'
import {ArrowLeft,X} from 'lucide-react'

// Pair native modal focus management with React mount and unmount.
export function useModal(){
  const ref=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const node=ref.current!
    const cancel=(event:Event)=>{event.preventDefault();dismissDialog(node)}
    node.addEventListener('cancel',cancel)
    node.showModal()
    enterDialog(node)
    return ()=>{
      node.removeEventListener('cancel',cancel)
      resetDialogMotion(node)
      node.close()
    }
  },[])
  return ref
}

export function dismissBackdrop(event:React.MouseEvent<HTMLDialogElement>){
  const dialog=event.currentTarget
  if(event.target!==dialog)return
  const {top,bottom,left,right}=dialog.getBoundingClientRect()
  const {clientX:x,clientY:y}=event
  if(x<left||x>right||y<top||y>bottom)dismissDialog(dialog)
}

type Props={title:ReactNode;back?:{label:string;action:()=>void};dismissOnBackdrop?:boolean;className?:string;close:()=>void;children:ReactNode}
export function Dialog({title,back,dismissOnBackdrop,className='scheduleDialog',close,children}:Props){
  const ref=useModal()
  const id=useId()
  return <dialog ref={ref} className={className} onClick={dismissOnBackdrop?dismissBackdrop:undefined} aria-labelledby={id} onClose={close}>
    <div className="flex">
      {back&&<button type="button" className="profileBack" autoFocus aria-label={back.label} onClick={back.action}><ArrowLeft aria-hidden="true"/></button>}
      <h2 id={id}>{title}</h2>
      <button type="button" aria-label="關閉" onClick={()=>dismissDialog(ref.current)}><X size={18} aria-hidden="true"/></button>
    </div>
    {children}
  </dialog>
}

// Imperative callers own a temporary root until the native close event.
export function mountDialog(render:(dispose:()=>void)=>ReactNode){
  const host=document.body.appendChild(document.createElement('div'))
  const root=createRoot(host)
  root.render(render(()=>{
    root.unmount()
    host.remove()
  }))
}
