import {Tooltip} from './Tooltip'
import {Choice} from './Choice'
import {useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react'

export function FilterIcon(){
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
<path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>
  </svg>
}

export function CalendarIcon(){
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
    <rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 15h8"/>
  </svg>
}

type Criteria={group?:string,teacher?:string,query?:string,status?:string,kind?:string,month?:string,start?:string,end?:string}
type Option={id:string,name:string}
export type ScheduleFiltersProps={
  groups:Option[],teachers:Option[],initial:Criteria,change:(value:Criteria)=>void
  courses?:{months:string[],kinds:string[],nearest:()=>void}
  calendar?:boolean
}
export function ScheduleFilters({groups,teachers,initial,change,courses,calendar}:ScheduleFiltersProps){
  const [value,setValue]=useState(initial)
  const [editing,setEditing]=useState(false)
  const close=()=>setEditing(false)
  function update(patch:Criteria){
    const next={...value,...patch}
    setValue(next)
    change(next)
  }
  const reset=<button type="button" className="clearSchedule" disabled={!Object.values(value).some(Boolean)}
    onClick={()=>{setValue({});change({})}}>清除篩選</button>
  const filters=<FilterMenu groups={groups} teachers={teachers} courses={courses} initial={value} change={update}/>
  if(calendar)return filters
  if(!courses)return null
  return <div className="courseFilters">
    <div className="scheduleFilters">
      <input id="query" type="search" aria-label="搜尋課程" placeholder="搜尋課程名稱" value={value.query||''} onChange={e=>update({query:e.target.value})}/>
      <Choice label="篩選月份" value={value.month||''} change={month=>update({month,start:'',end:''})}
        options={[{value:'',label:'所有月份'},...courses.months.map(m=>({label:m,value:m}))]}/>
      {filters}
    </div>
    <div className="scheduleActions">
      <button type="button" className={value.start||value.end?"scheduleTrigger hasRange":"scheduleTrigger"} aria-haspopup="dialog" onClick={()=>setEditing(true)}>
        <CalendarIcon/>
        {value.start||value.end?rangeText(value):'日期區間'}
      </button>
      {editing&&<ScheduleDialog title="日期區間" close={close}>
        <DateRange initial={value} apply={range=>{update(range);close()}}/>
      </ScheduleDialog>}
      <button type="button" onClick={courses.nearest}>最近課程</button>{reset}
    </div>
  </div>
}

export function ScheduleDialog({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  const id=useId()
  useLayoutEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return <dialog ref={ref} className="scheduleDialog" aria-labelledby={id} onCancel={close}>
    <div className="flex"><h2 id={id}>{title}</h2><button type="button" aria-label="關閉" onClick={close}>×</button></div>
    {children}
  </dialog>
}

function FilterMenu({groups,teachers,courses,initial,change}:ScheduleFiltersProps){
  const [open,setOpen]=useState(false)
  const [draft,setDraft]=useState<Criteria>({})
  const count=[initial.group,initial.teacher,initial.kind,initial.status].filter(Boolean).length
  const label=courses?'篩選課程':'篩選行事曆'
  const fields:[keyof Criteria,string,(Option|string)[]][]=[['group','群組',groups],['teacher','老師',teachers]]
  if(courses)fields.push(['status','狀態',['未結束','已結束','已取消','暫定','已確認']],['kind','類型',courses.kinds])
  return <>
    <button type="button" className="filterIcon" aria-haspopup="dialog" aria-label={label+(count?'，已套用 '+count+' 項':'')}
      onClick={()=>{setDraft(initial);setOpen(true)}}>
      <FilterIcon/><Tooltip text={label}/>
      {!!count&&<span>{count}</span>}
    </button>
    {open&&<ScheduleDialog title={label} close={()=>setOpen(false)}>
      <div className="filterFields">
        {fields.map(([key,name,items])=>
          <div key={key}>{name}<Choice label={'篩選'+name} value={draft[key]||''} search={key==='teacher'||items.length>8}
            change={v=>setDraft({...draft,[key]:v})} options={[{value:'',label:'所有'+name},
              ...items.map(item=>typeof item==='string'?{label:item,value:item}:{value:item.id,label:item.name})]}/></div>)}
      </div>
      <div className="scheduleChoices dialogActions">
        <button type="button" onClick={()=>setDraft({})}>重設條件</button>
        <button type="button" className="btn" onClick={()=>{
          setOpen(false)
          change({group:draft.group,teacher:draft.teacher,status:draft.status,kind:draft.kind})
        }}>套用篩選</button>
      </div>
    </ScheduleDialog>}
  </>
}

function rangeText({start,end}:Criteria){
  return (start&&end?start+' 至 '+end:start?start+' 起':end+' 以前').replaceAll('-','/')
}

function DateRange({initial,apply}:{initial:Criteria;apply:(range:Criteria)=>void}){
  const [start,setStart]=useState(initial.start||'')
  const [end,setEnd]=useState(initial.end||'')
  const reversed=!!(start&&end&&start>end)
  return <form onSubmit={e=>{e.preventDefault();if(!reversed)apply({month:'',start,end})}}>
    <p>可只填開始或結束日期。套用後會取代月份篩選。</p>
    <div className="scheduleDates">
      <label>開始日期<input type="date" value={start} onChange={e=>setStart(e.target.value)}/></label>
      <label>結束日期<input type="date" value={end} aria-invalid={reversed} onChange={e=>setEnd(e.target.value)}/></label>
    </div>
    {reversed&&<p role="alert">結束日期不可早於開始日期。</p>}
    <div className="scheduleChoices dialogActions">
      <button type="button" onClick={()=>apply({start:'',end:''})}>清除區間</button>
      <button type="submit" className="btn" disabled={reversed||(!start&&!end)}>套用區間</button>
    </div>
  </form>
}
