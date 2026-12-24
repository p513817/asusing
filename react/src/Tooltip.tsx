import {useEffect,useState} from 'react'

// The button provides the accessible name. This hint mirrors it visually.
export function Tooltip({text}:{text:string}){
  const [node,setNode]=useState<HTMLElement|null>(null)
  useEffect(()=>{
    const button=node?.parentElement
    if(!button||!node)return
    function dismiss(e:KeyboardEvent){if(e.key==='Escape')node!.hidden=true}
    const reset=()=>{node.hidden=false}
    button.addEventListener('focus',reset)
    button.addEventListener('pointerenter',reset)
    document.addEventListener('keydown',dismiss)
    return ()=>{
      button.removeEventListener('focus',reset)
      button.removeEventListener('pointerenter',reset)
      document.removeEventListener('keydown',dismiss)
    }
  },[node])
  return <i ref={setNode} aria-hidden="true" className="toolHint">{text}</i>
}
