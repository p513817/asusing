import {mountDialog,useModal} from './Dialog'
import {useId,useLayoutEffect,useRef,useState} from 'react'
import {flushSync} from 'react-dom'

import {blankTeacher,type Teacher} from './Teachers'
type Fields={
  previous:{date:string,scope:string,count:number}|null
  teachersNow:()=>Teacher[]
  event:boolean,from:string,to:string,places:string[],place:string,selected:string[],check:(data:FormData)=>string[]}
export type ScheduleProps={
  teachers:Teacher[]
  store:(teacher:Teacher)=>string|{teachers:Teacher[],id:string}
  fields:Fields
}
export function SchedulePanel({teachers,store,fields}:ScheduleProps){
  const [list,setList]=useState(teachers)
  const [message,setMessage]=useState('')
  const [query,setQuery]=useState('')
  const [picked,setPicked]=useState(fields.selected)
  function syncPicked(form:HTMLFormElement){
    setPicked(Array.from(form.querySelectorAll<HTMLInputElement>('[name=teacherIds]:checked'),el=>el.value))
  }
  const search=useRef<HTMLInputElement>(null)
  useLayoutEffect(()=>{
    const form=search.current?.form
    if(!form)return
    const refresh=()=>{setList(fields.teachersNow());syncPicked(form);setQuery('')}
    form.addEventListener('schedule-refresh',refresh)
    return ()=>form.removeEventListener('schedule-refresh',refresh)
  },[fields])
  function save(teacher:Teacher){
    const result=store(teacher)
    if(typeof result==='string'){setMessage(result);return}
    flushSync(()=>{
      setList(result.teachers)
      setQuery('')
      setMessage('已加入名單並選取。')
    })
    const option=search.current?.form?.querySelector<HTMLInputElement>('input[name=teacherIds][value="'+result.id+'"]')
    if(option&&!option.checked)option.click()
  }
  const {from,to,event,place,places,selected}=fields
  const options=list.filter(t=>t.active||selected.includes(t.id))
  const matches=(t:Teacher)=>t.name.toLowerCase().includes(query.trim().toLowerCase())
  return <>
    <div className="lessonPair">
      <label>開始時間<input type="time" name="a" required defaultValue={from}/></label>
      <label>結束時間<input type="time" name="b" required defaultValue={to}/></label>
    </div>
    <label>地點<input name={event?'where':'place'} list="schedulePlaces" defaultValue={place} placeholder="輸入或選擇地點，留空為待定"/></label>
    <datalist id="schedulePlaces">{places.map(p=><option key={p} value={p}/>)}</datalist>
    <details className="teacherPicker" onToggle={e=>{if(!e.currentTarget.open){setQuery('');setMessage('')}}}>
      <summary><span>老師（選填，可複選）</span><strong>{options.filter(t=>picked.includes(t.id)).map(t=>t.name).join('、')||'選擇老師'}</strong></summary>
      <input ref={search} type="search" aria-label="搜尋老師" placeholder="搜尋老師或輸入新姓名" maxLength={32} value={query}
        onChange={e=>{setQuery(e.target.value);setMessage('')}} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}}/>
      <div className="teacherChoices">
        {options.map(t=><label key={t.id} hidden={!matches(t)} className="teacherChoice">
          <input type="checkbox" name="teacherIds" value={t.id} defaultChecked={selected.includes(t.id)} onChange={e=>syncPicked(e.currentTarget.form!)}/>
          <span>{t.name}</span>
        </label>)}
      </div>
      {query.trim()&&!options.some(matches)&&<button type="button" onClick={()=>save({...blankTeacher,name:query})}>立即新增「{query.trim()}」並選取</button>}
      <div role="status">{message}</div>
    </details>
    <ScheduleNotice {...fields}/>
  </>
}

function ConflictList({warnings}:{warnings:string[]}){
  return <ul className="scheduleWarnings">{warnings.map((item,i)=><li key={i}>{item}</li>)}</ul>
}
function ScheduleNotice({check,event,previous,place,from,to}:Fields){
  const [changed,setChanged]=useState(false)
  const box=useRef<HTMLDivElement>(null)
  const [warnings,setWarnings]=useState<string[]>([])
  useLayoutEffect(()=>{
    const form=box.current!.closest('form')!
    const relevant=new Set([event?'d':'day',event?'name':'title','scope','a','b',event?'where':'place','teacherIds'])
    let signature=''
    const refresh=(source?:Event)=>{
      const field=source?.target
      if(field instanceof HTMLElement&&field!==form&&!relevant.has(field.getAttribute('name')||''))return
      const data=new FormData(form)
      const next=JSON.stringify(Array.from(relevant,key=>data.getAll(key)))
      // Native controls can emit both input and change for one edit.
      if(source?.type!=='schedule-refresh'&&signature===next)return
      signature=next
      setWarnings(check(data))
      setChanged(!!previous&&(data.get(event?'d':'day')!==previous.date||data.get('scope')!==previous.scope||
        data.get('a')!==from||data.get('b')!==to||data.get(event?'where':'place')!==place))
    }
    refresh()
    form.addEventListener('input',refresh)
    form.addEventListener('change',refresh)
    form.addEventListener('schedule-refresh',refresh)
    return ()=>{
      form.removeEventListener('input',refresh)
      form.removeEventListener('change',refresh)
      form.removeEventListener('schedule-refresh',refresh)
    }
  },[check,event,previous,place,from,to])
  return <div ref={box} role="status">
    {changed&&previous&&<p className="rescheduleHint">{previous.count>0&&<>原有 {previous.count} 筆{event?'報名':'請假'}紀錄會保留。</>}儲存後請通知相關學員與老師，系統不會自動發送通知。</p>}
    {warnings.length>0&&<>
    <strong>有 {warnings.length} 筆排程衝突</strong>
    <ConflictList warnings={warnings}/>
  </>}</div>
}
export function confirmConflicts(warnings:string[],publish:()=>void,action:string,closed?:()=>void){
  confirmAction({title:'確認排程衝突',body:<ConflictList warnings={warnings}/>,cancel:'返回調整',label:'仍要'+action,check:true},publish,closed)
}

type ConfirmationOptions={title:string;body:React.ReactNode;label:string;cancel?:string;check?:boolean}
export function confirmAction({title,body,label,cancel='取消',check=false}:ConfirmationOptions,accept:()=>void,closed?:()=>void){
  function Confirmation({dispose}:{dispose:()=>void}){
    const dialog=useModal()
    const headingId=useId(),bodyId=useId()
    const [checked,setChecked]=useState(false)
    useLayoutEffect(()=>{
      dialog.current!.querySelector('button')?.focus({preventScroll:true})
    },[])
    return <dialog className="scheduleConfirm" ref={dialog} aria-labelledby={headingId} aria-describedby={bodyId}
      onClose={e=>{
        const confirmed=e.currentTarget.returnValue==='confirm'&&(!check||checked)
        dispose()
        closed?.()
        if(confirmed)accept()
      }}>
      <h2 id={headingId}>{title}</h2>
      <div id={bodyId} className="confirmBody">{body}</div>
      {check&&<label className="teacherChoice"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>我已確認以上衝突，仍要繼續</label>}
      <div className="actions dialogActions">
        <button type="button" onClick={()=>dialog.current!.close()}>{cancel}</button>
        <button type="button" className="btn" disabled={check&&!checked} onClick={()=>dialog.current!.close('confirm')}>{label}</button>
      </div>
    </dialog>
  }
  mountDialog(dispose=><Confirmation dispose={dispose}/>)
}
