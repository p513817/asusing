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
  const [local,setValue]=useState(initial)
  const value=calendar?initial:local
  const [editing,setEditing]=useState(false)
  const close=()=>setEditing(false)
  function update(patch:Criteria){
    const next={...value,...patch}
    setValue(next)
    change(next)
  }
  const reset=Object.values(value).some(Boolean)&&<button type="button" className="clearSchedule"
    onClick={()=>{setValue({});change({});document.getElementById('query')?.focus()}}>清除篩選</button>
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
    <AppliedFilters groups={groups} teachers={teachers} initial={value} change={update}/>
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

const filterLabels={group:'群組',teacher:'老師',status:'狀態',kind:'類型'} as const
const filterKeys=Object.keys(filterLabels) as (keyof typeof filterLabels)[]

export function FilterChip({name,label,remove}:{name:string;label:string;remove:()=>void}){
  return <button type="button" aria-label={'移除'+name+'篩選：'+label} onClick={e=>{
    const button=e.currentTarget
    const target=button.nextElementSibling||button.previousElementSibling||
      button.closest('.scheduleList')?.querySelector('.scheduleFab')||document.querySelector('.filterIcon')
    remove()
    if(target instanceof HTMLElement)target.focus({preventScroll:true})
  }}>{label}<span aria-hidden="true">×</span></button>
}

export function AppliedFilters({initial,groups,teachers,change}:ScheduleFiltersProps){
  const active=filterKeys.filter(key=>initial[key])
  if(!active.length)return null
  return <div className="appliedFilters" role="group" aria-label="已套用篩選">
    {active.map(key=>{
      const value=initial[key]
      const options=key==='group'?groups:key==='teacher'?teachers:[]
      const label=options.find(o=>o.id===value)?.name||value
      return <FilterChip key={key+value} name={filterLabels[key]} label={label||''}
        remove={()=>change({...initial,[key]:''})}/>
    })}
  </div>
}

function FilterMenu({groups,teachers,courses,initial,change}:ScheduleFiltersProps){
  const [open,setOpen]=useState(false)
  const [draft,setDraft]=useState<Criteria>({})
  const count=filterKeys.filter(key=>initial[key]).length
  const label=courses?'篩選課程':'篩選行事曆'
  const fields:[keyof typeof filterLabels,(Option|string)[]][]=[['group',groups],['teacher',teachers]]
  if(courses)fields.push(['status',['未結束','已結束','已取消','暫定','已確認']],['kind',courses.kinds])
  return <>
    <button type="button" className="filterIcon" aria-haspopup="dialog" aria-label={label+(count?'，已套用 '+count+' 項':'')}
      onClick={()=>{setDraft(initial);setOpen(true)}}>
      <FilterIcon/><Tooltip text={label}/>
      {!!count&&<span key={count}>{count}</span>}
    </button>
    {open&&<ScheduleDialog title={label} close={()=>setOpen(false)}>
      <div className="filterFields">
        {fields.map(([key,items])=>
          <div key={key}>{filterLabels[key]}<Choice label={'篩選'+filterLabels[key]} value={draft[key]||''} search={key==='teacher'||items.length>8}
            change={v=>setDraft({...draft,[key]:v})} options={[{value:'',label:'所有'+filterLabels[key]},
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
      <button type="button" hidden={!initial.start&&!initial.end} onClick={()=>apply({start:'',end:''})}>清除區間</button>
      <button type="submit" className="btn" disabled={reversed||(!start&&!end)}>套用區間</button>
    </div>
  </form>
}
