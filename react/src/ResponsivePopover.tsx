import * as Popover from '@radix-ui/react-popover'
import {ChevronLeft,X} from 'lucide-react'
import {useLayoutEffect,useMemo,type ReactNode} from 'react'
import {useModal} from './Dialog'

type Props={back?:()=>void;anchor:HTMLButtonElement;title:string;close:()=>void;children:ReactNode}

// Keep the form and all table state in the caller. Only the presentation changes.
function BottomSheet({title,close,children,back}:Props){
  const sheet=useModal()
  useLayoutEffect(()=>{
    sheet.current?.querySelector<HTMLButtonElement>('header button')?.focus({preventScroll:true})
    sheet.current?.scrollTo(0,0)
  },[sheet,title])
  return <dialog ref={sheet} className="gridPanel gridSheet" aria-label={title} onClose={close}
    onClick={e=>{if(e.target===e.currentTarget&&e.clientY<e.currentTarget.getBoundingClientRect().top)close()}}>
    <header>{back&&<button type="button" aria-label="返回表格設定" onClick={back}><ChevronLeft size={20}/></button>}<strong>{title}</strong><button type="button" aria-label="關閉" onClick={close}><X size={18}/></button></header>
    {children}
  </dialog>
}

export function ResponsivePopover(props:Props){
  const {anchor,title,close,children}=props
  const target=useMemo(()=>({current:anchor}),[anchor])
  const narrow=useMemo(()=>matchMedia('(max-width:1120px)'),[])
  useLayoutEffect(()=>{
    narrow.addEventListener('change',close)
    return ()=>narrow.removeEventListener('change',close)
  },[narrow,close])
  if(narrow.matches)return <BottomSheet {...props}/>
  return <Popover.Root open onOpenChange={value=>{if(!value)close()}}>
    <Popover.Anchor virtualRef={target}/>
    <Popover.Portal>
      <Popover.Content aria-label={title} className="gridPanel gridPopover" align="start" sideOffset={6} collisionPadding={10}
        onCloseAutoFocus={event=>event.preventDefault()}
        onInteractOutside={e=>{if(anchor.contains(e.target as Node)||(e.target instanceof Element&&e.target.closest('.datePicker')))e.preventDefault()}}
        onEscapeKeyDown={e=>{const picker=document.querySelector<HTMLDialogElement>('.datePicker[open]');if(picker){e.preventDefault();picker.close()}else anchor.focus({preventScroll:true})}}>
        <Popover.Title>{title}</Popover.Title>
        {children}
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>
}
