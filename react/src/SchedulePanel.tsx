import {dismissDialog} from './dialogMotion'
import {mountDialog,useModal} from './Dialog'
import {useId,useLayoutEffect,useRef,useState} from 'react'
import {flushSync} from 'react-dom'

import {Choice} from './Choice'
import {showNotice} from './Notice'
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
  const [newName,setNewName]=useState<string|null>(null)
  const nameInput=useRef<HTMLInputElement>(null)
  const notice=useRef<(()=>void)|undefined>(undefined)
  const feedbackId=useId()
  useLayoutEffect(()=>()=>notice.current?.(),[])
  const [picked,setPicked]=useState(fields.selected)
  function syncPicked(form:HTMLFormElement){
    setPicked(Array.from(form.querySelectorAll<HTMLInputElement>('[name=teacherIds]:checked'),el=>el.value))
  }
  const picker=useRef<HTMLDivElement>(null)
  function toggle(id:string){
    const inputs=picker.current?.querySelectorAll<HTMLInputElement>('[name=teacherIds]')
    Array.from(inputs??[]).find(input=>input.value===id)?.click()
  }
  useLayoutEffect(()=>{
    const form=picker.current?.closest('form')
    if(!form)return
    const refresh=()=>{setList(fields.teachersNow());syncPicked(form);setNewName(null)}
    form.addEventListener('schedule-refresh',refresh)
    return ()=>form.removeEventListener('schedule-refresh',refresh)
  },[fields])
  function save(teacher:Teacher){
    const result=store(teacher)
    if(typeof result==='string'){
      setMessage(result)
      notice.current=showNotice(result,'warning')
      nameInput.current?.focus()
      return
    }
    notice.current?.()
    flushSync(()=>{
      setList(result.teachers)
      setNewName(null)
      setMessage('已加入名單並選取。')
    })
    toggle(result.id)
  }
  const timeProps={type:'text',inputMode:'none' as const,'data-time':'','aria-haspopup':'dialog' as const,pattern:'([01][0-9]|2[0-3]):[0-5][0-9]',placeholder:'HH:mm'}
  const {from,to,event,place,places,selected}=fields
  const options=list.filter(t=>t.active||selected.includes(t.id))
  return <>
    <div className="lessonPair">
      <label>開始時間<input {...timeProps} name="a" required defaultValue={from}/></label>
      <label>結束時間<input {...timeProps} name="b" required defaultValue={to}/></label>
    </div>
    <label>地點<input name={event?'where':'place'} list="schedulePlaces" defaultValue={place} placeholder="輸入或選擇地點，留空為待定"/></label>
    <datalist id="schedulePlaces">{places.map(p=><option key={p} value={p}/>)}</datalist>
    <div className="teacherPicker" ref={picker}>
      <div className="teacherHeading"><span>老師（選填，可複選）</span>
        <button type="button" aria-expanded={newName!==null} onClick={()=>{notice.current?.();setNewName(newName===null?'':null);setMessage('')}}>{newName===null?'＋ 新增老師':'取消新增'}</button>
      </div>
      <Choice label="老師（選填，可複選）" placeholder="選擇老師" value={picked} change={toggle}
        options={options.map(t=>({value:t.id,label:t.name}))}/>
      {/* Keep native form events and draft restoration in sync. */}
      <div hidden>{options.map(t=><input key={t.id} type="checkbox" name="teacherIds" value={t.id}
        defaultChecked={selected.includes(t.id)} onChange={e=>syncPicked(e.currentTarget.form!)}/>)}</div>
      {newName!==null&&<div className="teacherAdd">
        <input ref={nameInput} autoFocus aria-label="新老師姓名" placeholder="新老師姓名" maxLength={32} value={newName}
          aria-invalid={message?true:undefined} aria-describedby={message?feedbackId:undefined}
          onChange={e=>{notice.current?.();setNewName(e.target.value);setMessage('')}} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}}/>
        <button type="button" disabled={!newName.trim()} onClick={()=>save({...blankTeacher,name:newName.trim()})}>新增並選取</button>
      </div>}
      <div id={feedbackId} className={newName!==null&&message?'fieldError':undefined} role="status">{message}</div>
    </div>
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
        <button type="button" onClick={()=>dismissDialog(dialog.current)}>{cancel}</button>
        <button type="button" className="btn" disabled={check&&!checked} onClick={()=>dismissDialog(dialog.current,'confirm')}>{label}</button>
      </div>
    </dialog>
  }
  mountDialog(dispose=><Confirmation dispose={dispose}/>)
}
