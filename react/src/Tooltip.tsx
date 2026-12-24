import {useEffect,useRef} from 'react'

const hints=new Set<HTMLElement>()
function dismiss(e:KeyboardEvent){
  if(e.key==='Escape')for(const hint of hints)hint.hidden=true
}

// The button provides the accessible name. This hint mirrors it visually.
export function Tooltip({text}:{text:string}){
  const ref=useRef<HTMLElement>(null)
  useEffect(()=>{
    const node=ref.current
    const button=node?.parentElement
    if(!button||!node)return
    const reset=()=>{node.hidden=false}
    button.addEventListener('focus',reset)
    button.addEventListener('pointerenter',reset)
    if(!hints.size)document.addEventListener('keydown',dismiss)
    hints.add(node)
    return ()=>{
      button.removeEventListener('focus',reset)
      button.removeEventListener('pointerenter',reset)
      hints.delete(node)
      if(!hints.size)document.removeEventListener('keydown',dismiss)
    }
  },[])
  return <i ref={ref} aria-hidden="true" className="toolHint">{text}</i>
}
