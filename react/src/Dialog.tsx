import {useId,useLayoutEffect,useRef,type ReactNode} from 'react'
import {createRoot} from 'react-dom/client'
import {X} from 'lucide-react'

// Pair native modal focus management with React mount and unmount.
export function useModal(){
  const ref=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const node=ref.current!
    node.showModal()
    return ()=>node.close()
  },[])
  return ref
}

type Props={title:string;className?:string;close:()=>void;children:ReactNode}
export function Dialog({title,className='scheduleDialog',close,children}:Props){
  const ref=useModal()
  const id=useId()
  return <dialog ref={ref} className={className} aria-labelledby={id} onClose={close}>
    <div className="flex">
      <h2 id={id}>{title}</h2>
      <button type="button" aria-label="關閉" onClick={()=>ref.current?.close()}><X size={18} aria-hidden="true"/></button>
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
