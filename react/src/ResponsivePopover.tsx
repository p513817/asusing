import * as Popover from '@radix-ui/react-popover'
import {ChevronLeft,X} from 'lucide-react'
import {useLayoutEffect,useMemo,type ReactNode} from 'react'
import {dismissDialog} from './dialogMotion'
import {useModal,dismissBackdrop} from './Dialog'

type Props={rowAction?:boolean;back?:()=>void;anchor:HTMLButtonElement;title:string;close:()=>void;children:ReactNode}

// Keep the form and all table state in the caller. Only the presentation changes.
function GridDialog({title,close,children,back}:Props){
  const dialog=useModal()
  useLayoutEffect(()=>{
    dialog.current?.querySelector<HTMLButtonElement>('header button')?.focus({preventScroll:true})
    dialog.current?.scrollTo(0,0)
  },[dialog,title])
  return <dialog ref={dialog} className="gridPanel gridDialog" aria-label={title} onClose={close}
    onClick={dismissBackdrop}>
    <header>{back&&<button type="button" aria-label="返回表格設定" onClick={back}><ChevronLeft size={20}/></button>}<strong>{title}</strong><button type="button" aria-label="關閉" onClick={()=>dismissDialog(dialog.current)}><X size={18}/></button></header>
    {children}
  </dialog>
}

export function ResponsivePopover(props:Props){
  const {anchor,title,close,children,rowAction}=props
  const target=useMemo(()=>({current:anchor}),[anchor])
  const narrow=useMemo(()=>matchMedia('(max-width:1120px)'),[])
  useLayoutEffect(()=>{
    narrow.addEventListener('change',close)
    return ()=>narrow.removeEventListener('change',close)
  },[narrow,close])
  if(narrow.matches&&!rowAction)return <GridDialog {...props}/>
  return <Popover.Root open onOpenChange={value=>{if(!value)close()}}>
    <Popover.Anchor virtualRef={target}/>
    <Popover.Portal>
      <Popover.Content aria-label={title} className={rowAction?'rowPopup':'gridPanel gridPopover'}
        side={rowAction?'left':'bottom'} align="start" alignOffset={rowAction?anchor.offsetHeight/2+8:0}
        sideOffset={rowAction?8:6}
        collisionPadding={rowAction?{top:72,bottom:76,left:10,right:10}:10}
        sticky={rowAction?'always':'partial'}
        onCloseAutoFocus={event=>event.preventDefault()}
        onInteractOutside={e=>{if(anchor.contains(e.target as Node)||(e.target instanceof Element&&e.target.closest('.datePicker')))e.preventDefault()}}
        onEscapeKeyDown={e=>{const picker=document.querySelector<HTMLDialogElement>('.datePicker[open]');if(picker){e.preventDefault();dismissDialog(picker)}else anchor.focus({preventScroll:true})}}>
        {!rowAction&&<Popover.Title>{title}</Popover.Title>}
        {children}
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>
}
