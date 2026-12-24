import {useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react'

type Criteria={group?:string,teacher?:string,query?:string,status?:string,kind?:string,month?:string,start?:string,end?:string}
type Option={id:string,name:string}
export type ScheduleFiltersProps={
  groups:Option[],teachers:Option[],initial:Criteria,change:(value:Criteria)=>void
  courses?:{months:string[],kinds:string[],nearest:()=>void}
  calendar?:{month:string,date:string,add:(date:string,event:boolean)=>void}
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
  const people=<>
    <select id="groupFilter" aria-label="篩選群組" value={value.group||''} onChange={e=>update({group:e.target.value})}>
      <option value="">所有群組</option>{groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}
    </select>
    <select aria-label="篩選老師" value={value.teacher||''} onChange={e=>update({teacher:e.target.value})}>
      <option value="">所有老師</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
    </select>
  </>
  const reset=<button type="button" className="clearSchedule" disabled={!Object.values(value).some(Boolean)}
    onClick={()=>{setValue({});change({})}}>清除篩選</button>
  if(calendar)return <div className="calendarTools" role="group" aria-label="行事曆工具">
    {people}{reset}
    <button type="button" className="scheduleTrigger" aria-haspopup="dialog" onClick={()=>setEditing(true)}>＋ 新增排程</button>
    {editing&&<ScheduleDialog title="新增排程" close={close}>
      <NewSchedule calendar={calendar} close={close}/>
    </ScheduleDialog>}
  </div>
  if(!courses)return null
  return <div className="courseFilters">
    <div className="scheduleFilters">
      <input id="query" type="search" aria-label="搜尋課程" placeholder="搜尋課程名稱" value={value.query||''} onChange={e=>update({query:e.target.value})}/>
      <select aria-label="篩選月份" value={value.month||''} onChange={e=>update({month:e.target.value,start:'',end:''})}>
        <option value="">所有月份</option>{courses.months.map(m=><option key={m}>{m}</option>)}
      </select>
      {people}
      <select aria-label="篩選狀態" value={value.status||''} onChange={e=>update({status:e.target.value})}>
        <option value="">所有狀態</option>{['未結束','已結束','已取消','暫定','已確認'].map(s=><option key={s}>{s}</option>)}
      </select>
      <select aria-label="課程類型" value={value.kind||''} onChange={e=>update({kind:e.target.value})}>
        <option value="">所有類型</option>{courses.kinds.map(k=><option key={k}>{k}</option>)}
      </select>
    </div>
    <div className="scheduleActions">
      <button type="button" className={value.start||value.end?"scheduleTrigger hasRange":"scheduleTrigger"} aria-haspopup="dialog" onClick={()=>setEditing(true)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 15h8"/>
        </svg>
        {value.start||value.end?rangeText(value):'日期區間'}
      </button>
      {editing&&<ScheduleDialog title="日期區間" close={close}>
        <DateRange initial={value} apply={range=>{update(range);close()}}/>
      </ScheduleDialog>}
      <button type="button" onClick={courses.nearest}>最近課程</button>{reset}
    </div>
  </div>
}

function ScheduleDialog({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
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

function NewSchedule({calendar,close}:{calendar:NonNullable<ScheduleFiltersProps['calendar']>;close:()=>void}){
  const [date,setDate]=useState(calendar.date)
  const [year,month]=calendar.month.split('-').map(Number)
  const min=calendar.month+'-01',max=calendar.month+'-'+new Date(year,month,0).getDate()
  function add(event:boolean){
    close()
    calendar.add(date,event)
  }
  return <>
    <label>新增排程日期<input type="date" min={min} max={max} value={date} onChange={e=>setDate(e.target.value)}/></label>
    <div className="scheduleChoices">
      <button type="button" disabled={date<min||date>max} onClick={()=>add(false)}>＋ 課程</button>
      <button type="button" disabled={date<min||date>max} onClick={()=>add(true)}>＋ 活動</button>
    </div>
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
    <div className="scheduleChoices">
      <button type="button" onClick={()=>apply({start:'',end:''})}>清除區間</button>
      <button type="submit" className="btn" disabled={reversed||(!start&&!end)}>套用區間</button>
    </div>
  </form>
}
