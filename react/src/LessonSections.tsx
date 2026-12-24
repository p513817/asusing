import {useRef,useState} from 'react'
import {flushSync} from 'react-dom'

export type Section=[string,string]
export function LessonSections({initial}:{initial:Section[]}){
  const [rows,setRows]=useState(()=>initial.map(([title,text],id)=>({title,text,id})))
  const next=useRef(rows.length)
  const root=useRef<HTMLDivElement>(null)
  function update(items:typeof rows,index:number){
    flushSync(()=>setRows(items))
    const node=root.current!
    node.dispatchEvent(new Event('input',{bubbles:true}))
    const inputs=node.querySelectorAll<HTMLInputElement>('input')
    const nextFocus=inputs[index]||inputs[index-1]||node.querySelector('button')
    nextFocus?.focus()
  }
  return <div ref={root}>
    {rows.map(({id,title,text},index)=><fieldset className="lessonSection" key={id}>
      <legend>教材段落 {index+1}</legend>
      <label>標題<input name="sectionTitle" defaultValue={title} maxLength={80} required/></label>
      <label>內容<textarea name="sectionBody" rows={4} defaultValue={text} required maxLength={4000}/></label>
      <button type="button" onClick={()=>update(rows.filter(row=>row.id!==id),index)}>移除段落</button>
    </fieldset>)}
    <button type="button" className="addQ" onClick={()=>update([...rows,{id:next.current++,title:'',text:''}],rows.length)}>＋ 新增教材段落</button>
  </div>
}
