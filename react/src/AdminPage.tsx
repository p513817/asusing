import {useId,useRef,useState,type KeyboardEvent} from 'react'
import {createPortal} from 'react-dom'
import {FileInput,FileOutput,FolderPlus,Plus,UserPlus,X} from 'lucide-react'

const icons={add:Plus,import:FileInput,export:FileOutput,group:FolderPlus,users:UserPlus}
type Action={label:string;run:()=>void;icon:keyof typeof icons}
export type AdminPageProps={title:string;menuLabel?:string;actions:Action[]}

export function AdminPage(props:AdminPageProps){
  return <>
    <h1>{props.title}</h1>
    {props.actions.length>0&&createPortal(<AdminFab {...props}/>,document.body)}
  </>
}

function AdminFab({actions,menuLabel}:AdminPageProps){
  const menu=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)
  const last=useRef(false)
  const [open,setOpen]=useState(false)
  const id=useId()
  const multiple=actions.length>1
  const label=menuLabel??actions[0].label
  function close(){
    menu.current?.hidePopover()
    trigger.current?.focus({preventScroll:true})
  }
  function navigate(event:KeyboardEvent<HTMLDivElement>){
    if(event.key==='Tab'){
      const panel=event.currentTarget
      requestAnimationFrame(()=>{if(panel.isConnected)panel.hidePopover()})
      return
    }
    if(event.key==='Escape'){event.preventDefault();close();return}
    const items=Array.from(event.currentTarget.querySelectorAll('button'))
    const i=items.findIndex(item=>item===document.activeElement)
    const n=items.length
    const index={ArrowDown:(i+1)%n,ArrowUp:(i+n-1)%n,Home:0,End:n-1}[event.key]
    if(index!==undefined){event.preventDefault();items[index].focus()}
  }
  const items=actions.map(({label,icon,run})=>{
    const Icon=icons[icon]
    return <div key={icon} role="none">
      <button type="button" role="menuitem" tabIndex={-1} data-action={icon}
        onClick={()=>{close();run()}}>
        <Icon size={18} aria-hidden="true"/>{label}
      </button>
    </div>
  })
  return <div className="adminFab">
    <button ref={trigger} className="fabTrigger" type="button" aria-label={label} title={label}
      popoverTarget={multiple?id:undefined} aria-haspopup={multiple?'menu':undefined}
      aria-expanded={multiple?open:undefined} aria-controls={multiple?id:undefined}
      onClick={()=>{if(!multiple)actions[0].run()}}
      onKeyDown={e=>{
        if(!multiple||!['ArrowDown','ArrowUp'].includes(e.key))return
        e.preventDefault()
        last.current=e.key==='ArrowUp'
        menu.current?.showPopover()
      }}>
      {open?<X size={25} aria-hidden="true"/>:<Plus size={25} aria-hidden="true"/>}
    </button>
    {multiple&&<div id={id} ref={menu} className="fabMenu" popover="auto" role="menu" aria-label={label}
      onKeyDown={navigate} onBlur={e=>{
        if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget as Node)&&e.relatedTarget!==trigger.current)e.currentTarget.hidePopover()
      }}
      onToggle={e=>{
        const visible=e.currentTarget.matches(':popover-open')
        setOpen(visible)
        if(visible){
          const buttons=e.currentTarget.querySelectorAll('button')
          buttons[last.current?buttons.length-1:0]?.focus()
          last.current=false
        }
      }}>
      {items}
    </div>}
  </div>
}
