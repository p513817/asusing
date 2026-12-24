import {useState} from 'react'

type Criteria={group?:string,teacher?:string,query?:string,status?:string,kind?:string,month?:string,start?:string,end?:string}
type Option={id:string,name:string}
export type ScheduleFiltersProps={
  groups:Option[],teachers:Option[],initial:Criteria,change:(value:Criteria)=>void
  courses?:{months:string[],kinds:string[],nearest:()=>void}
  calendar?:{month:string,date:string,add:(date:string,event:boolean)=>void}
}
export function ScheduleFilters({groups,teachers,initial,change,courses,calendar}:ScheduleFiltersProps){
  const [value,setValue]=useState(initial)
  const [date,setDate]=useState(calendar?.date||'')
  const [open,setOpen]=useState(!!(initial.group||initial.teacher))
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
  const reset=<button type="button" onClick={()=>{setValue({});change({})}}>清除篩選</button>
  if(calendar)return <details className="calendarTools" open={open} onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary>篩選與新增排程{(value.group||value.teacher)&&' · 已篩選'}</summary>
    <div className="scheduleFilters">{people}{reset}</div>
    <div className="scheduleFilters">
      <input type="date" aria-label="新增排程日期" min={calendar.month+'-01'} max={calendar.month+'-'+new Date(Number(calendar.month.slice(0,4)),Number(calendar.month.slice(5)),0).getDate()} value={date} onChange={e=>setDate(e.target.value)}/>
      <button disabled={!date.startsWith(calendar.month+'-')} onClick={()=>calendar.add(date,false)}>＋ 課程</button>
      <button disabled={!date.startsWith(calendar.month+'-')} onClick={()=>calendar.add(date,true)}>＋ 活動</button>
    </div>
  </details>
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
      <details open={!!(value.start||value.end)}><summary>日期區間</summary>
        <div className="scheduleFilters">
          <label>開始日期<input type="date" value={value.start||''} max={value.end} onChange={e=>update({month:'',start:e.target.value})}/></label>
          <label>結束日期<input type="date" value={value.end||''} min={value.start} onChange={e=>update({month:'',end:e.target.value})}/></label>
        </div>
      </details>
      <button type="button" onClick={courses.nearest}>最近課程</button>{reset}
    </div>
  </div>
}
