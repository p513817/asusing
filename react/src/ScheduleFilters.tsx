import {Tooltip} from './Tooltip'
import {Choice} from './Choice'
import {useId,useState} from 'react'
import {Dialog} from './Dialog'

export function FilterIcon(){
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
<path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>
  </svg>
}

type Criteria={group?:string,teacher?:string}
type Option={id:string,name:string}
export type ScheduleFiltersProps={
  groups:Option[],teachers:Option[],initial:Criteria,change:(value:Criteria)=>void
}

const filterLabels={group:'群組',teacher:'老師'} as const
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

export function ScheduleFilters({groups,teachers,initial,change}:ScheduleFiltersProps){
  const [open,setOpen]=useState(false)
  const [draft,setDraft]=useState<Criteria>({})
  const count=filterKeys.filter(key=>initial[key]).length
  const label='篩選行事曆'
  const fields:[keyof typeof filterLabels,(Option|string)[]][]=[['group',groups],['teacher',teachers]]
  return <>
    <button type="button" className="filterIcon" aria-haspopup="dialog" aria-label={label+(count?'，已套用 '+count+' 項':'')}
      onClick={()=>{setDraft(initial);setOpen(true)}}>
      <FilterIcon/><Tooltip text={label}/>
      {!!count&&<span key={count}>{count}</span>}
    </button>
    {open&&<Dialog title={label} close={()=>setOpen(false)}>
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
          change(draft)
        }}>套用篩選</button>
      </div>
    </Dialog>}
  </>
}

export type DateInterval={start?:string;end?:string}
export function DateRange({initial,apply}:{initial:DateInterval;apply:(range:DateInterval)=>void}){
  const [start,setStart]=useState(initial.start||'')
  const [end,setEnd]=useState(initial.end||'')
  const errorId=useId()
  const reversed=!!(start&&end&&start>end)
  return <form onSubmit={e=>{e.preventDefault();if(!reversed)apply({start,end})}}>
    <p>可只填開始或結束日期。套用後會取代月份篩選。</p>
    <div className="scheduleDates">
      <label>開始日期<input type="date" value={start} onChange={e=>setStart(e.target.value)}/></label>
      <label>結束日期<input type="date" value={end} aria-invalid={reversed} aria-describedby={reversed?errorId:undefined} onChange={e=>setEnd(e.target.value)}/></label>
    </div>
    {reversed&&<p id={errorId} role="alert">結束日期不可早於開始日期。</p>}
    <div className="scheduleChoices dialogActions">
      <button type="button" hidden={!initial.start&&!initial.end} onClick={()=>apply({start:'',end:''})}>清除區間</button>
      <button type="submit" className="btn" disabled={reversed||(!start&&!end)}>套用區間</button>
    </div>
  </form>
}
