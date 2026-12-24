import {createRoot} from 'react-dom/client'
import {useLayoutEffect,useRef,useState} from 'react'
import {flushSync} from 'react-dom'

type Teacher={id:string,name:string,specialty:string,active:boolean}
type Fields={
  previous:{date:string,scope:string,count:number}|null
  teachersNow:()=>Teacher[]
  event:boolean,from:string,to:string,places:string[],place:string,selected:string[],check:(data:FormData)=>string[]}
export type ScheduleProps={
  teachers:Teacher[]
  store:(teacher:Teacher)=>string|{teachers:Teacher[],id:string}
  fields?:Fields
}
const blank={id:'',name:'',specialty:'',active:true}
function TeacherLabel({teacher:t}:{teacher:Teacher}){
  return <span>{t.name}{t.specialty&&<small> · {t.specialty}</small>}{!t.active&&<small>（已停用）</small>}</span>
}
export function SchedulePanel({teachers,store,fields}:ScheduleProps){
  const [list,setList]=useState(teachers)
  const [message,setMessage]=useState('')
  const [editing,setEditing]=useState<Teacher|null>(null)
  const [query,setQuery]=useState('')
  const search=useRef<HTMLInputElement>(null)
  useLayoutEffect(()=>{
    const form=search.current?.form
    if(!fields||!form)return
    const refresh=()=>{setList(fields.teachersNow());setQuery('')}
    form.addEventListener('schedule-refresh',refresh)
    return ()=>form.removeEventListener('schedule-refresh',refresh)
  },[fields])
  function save(teacher:Teacher){
    const result=store(teacher)
    if(typeof result==='string'){setMessage(result);return}
    flushSync(()=>{
      setList(result.teachers)
      setEditing(null)
      setQuery('')
      setMessage(fields?'已加入名單並選取。':'已儲存老師資料。')
    })
    const option=search.current?.form?.querySelector<HTMLInputElement>('input[name=teacherIds][value="'+result.id+'"]')
    if(option&&!option.checked)option.click()
  }
  if(!fields)return <section className="card teacherManager">
    <div className="teacherHeading">
      <h3>老師名單（{list.length}）</h3>
      {!editing&&<button type="button" className="btn" onClick={()=>{setMessage('');setEditing(blank)}}>＋ 新增老師</button>}
    </div>
    <p>課程和活動共用這份名單。停用後，已排定的課程與活動仍會保留老師姓名。</p>
    {list.map(t=><div className="teacherRow" key={t.id}>
      <TeacherLabel teacher={t}/>
      <button type="button" disabled={!!editing} aria-label={'編輯 '+t.name} onClick={()=>{setMessage('');setEditing(t)}}>編輯</button>
    </div>)}
    {editing&&<form onSubmit={e=>{e.preventDefault();save(editing)}}>
      <label>老師姓名<input autoFocus required maxLength={32} value={editing.name} onChange={e=>setEditing({...editing,name:e.target.value})}/></label>
      <label>專長（選填）<input maxLength={40} value={editing.specialty} onChange={e=>setEditing({...editing,specialty:e.target.value})}/></label>
      <label className="teacherChoice"><input type="checkbox" checked={editing.active} onChange={e=>setEditing({...editing,active:e.target.checked})}/>啟用</label>
      <div className="actions"><button type="button" onClick={()=>{setEditing(null);setMessage('')}}>取消</button><button className="btn">儲存老師</button></div>
    </form>}
    <div role="status">{message}</div>
  </section>
  const {from,to,event,place,places,selected}=fields
  const options=list.filter(t=>t.active||selected.includes(t.id))
  const matches=(t:Teacher)=>(t.name+' '+t.specialty).toLowerCase().includes(query.trim().toLowerCase())
  return <>
    <div className="lessonPair">
      <label>開始時間<input type="time" name="a" required defaultValue={from}/></label>
      <label>結束時間<input type="time" name="b" required defaultValue={to}/></label>
    </div>
    <label>地點<input name={event?'where':'place'} list="schedulePlaces" defaultValue={place} placeholder="輸入或選擇地點，留空為待定"/></label>
    <datalist id="schedulePlaces">{places.map(p=><option key={p} value={p}/>)}</datalist>
    <fieldset className="teacherPicker">
      <legend>老師（選填，可複選）</legend>
      <input ref={search} type="search" aria-label="搜尋老師" placeholder="搜尋老師或輸入新姓名" maxLength={32} value={query}
        onChange={e=>{setQuery(e.target.value);setMessage('')}} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}}/>
      <div className="teacherChoices">
        {options.map(t=><label key={t.id} hidden={!matches(t)} className="teacherChoice">
          <input type="checkbox" name="teacherIds" value={t.id} defaultChecked={selected.includes(t.id)}/>
          <TeacherLabel teacher={t}/>
        </label>)}
      </div>
      {query.trim()&&!options.some(matches)&&<button type="button" onClick={()=>save({...blank,name:query})}>立即新增「{query.trim()}」並選取</button>}
      <div role="status">{message}</div>
    </fieldset>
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
    const refresh=()=>{
      const data=new FormData(form)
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
export function confirmConflicts(warnings:string[],publish:()=>void,action:string){
  const host=document.body.appendChild(document.createElement('div'))
  const root=createRoot(host)
  function Confirmation(){
    const dialog=useRef<HTMLDialogElement>(null)
    const [checked,setChecked]=useState(false)
    useLayoutEffect(()=>{dialog.current!.showModal()},[])
    return <dialog className="scheduleConfirm" ref={dialog} aria-labelledby="conflictHeading"
      onClose={e=>{
        const confirmed=e.currentTarget.returnValue==='confirm'
        root.unmount()
        host.remove()
        if(confirmed)publish()
      }}>
      <h2 id="conflictHeading">確認排程衝突</h2>
      <ConflictList warnings={warnings}/>
      <label className="teacherChoice"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>我已確認以上衝突，仍要繼續</label>
      <div className="actions">
        <button type="button" onClick={()=>dialog.current!.close()}>返回調整</button>
        <button type="button" className="btn" disabled={!checked} onClick={()=>dialog.current!.close('confirm')}>仍要{action}</button>
      </div>
    </dialog>
  }
  root.render(<Confirmation/>)
}
