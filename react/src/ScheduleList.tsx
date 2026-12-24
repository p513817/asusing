import {useState,type ReactNode} from 'react'
import {ActivityCard,LessonCard} from './Member'
import type {Courses,Events} from './model'

type Entry = {
  id:string; date:string; title:string; detail:string[]; open:(()=>void)|null
  joined?:boolean
}
type ScheduleProps = Pick<Events,'tab'|'counts'|'filter'> & {
  label:'課程'|'活動'; entries:Entry[]; featured?:ReactNode
}

export function CourseList({lessons}:Courses){
  const groups=[lessons.filter(c=>!c.past),lessons.filter(c=>c.past).reverse()]
  const [tab,setTab]=useState(groups[0].length?0:1)
  const current=groups[tab]
  const entries=current.map(c=>({
    id:String(c.i),date:c.date,title:c.tentative?c.title.replace(/（暫定）$/,''):c.title,open:c.open,
    detail:[c.hours,c.scope.name,c.type,c.live?'上課中':'',c.tentative?'暫定':'',
      c.absent?'已請假':'',c.form].filter(Boolean)
  }))
  return <ScheduleList label="課程" tab={tab} counts={groups.map(g=>g.length)} filter={setTab}
    entries={entries} featured={tab===0&&current[0]&&<LessonCard c={current[0]} near/>}/>
}

export function EventList({cards,tab,counts,filter}:Events){
  const entries=cards.map(c=>({
    id:c.id,date:c.date,title:c.title,open:c.open,joined:c.joined,
    detail:[...c.summary,c.scope.name,c.caption]
  }))
  return <ScheduleList label="活動" tab={tab} counts={counts} filter={filter}
    entries={entries} featured={tab===0&&cards[0]?.open&&<ActivityCard card={cards[0]}/>}/>
}

function ScheduleList({label,tab,counts,filter,entries,featured}:ScheduleProps){
  return <div className="scheduleList">
    <h2 className="tabTitle">{label==='課程'?label:'社團活動'}</h2>
    <div className="eventTabs" role="group" aria-label={label+'狀態'}>
      {['近期','歷史'].map((period,i)=><button key={i} aria-pressed={tab===i} onClick={()=>{if(tab!==i)filter(i)}}>
        {period+label} <span>{counts[i]}</span>
      </button>)}
    </div>
    {entries.length?<MonthList key={tab} entries={entries} featured={featured}/>:
      <p className="eventEmpty">{(tab?'目前沒有歷史':'近期沒有')+label}</p>}
  </div>
}

function monthLabel(key:string){
  return key?key.slice(0,4)+' 年 '+Number(key.slice(5))+' 月':'未定日期'
}

function MonthList({entries,featured}:Pick<ScheduleProps,'entries'|'featured'>){
  const [selected,select]=useState('*')
  const groups=new Map<string,Entry[]>()
  for(const entry of entries){
    const key=entry.date.slice(0,7)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key)!.push(entry)
  }
  const month=groups.has(selected)?selected:'*'
  return <section className="monthList">
    {groups.size>1&&<label>按月查看<select value={month} onChange={e=>select(e.target.value)}>
      <option value="*">所有月份</option>
      {Array.from(groups.keys(),key=><option key={key} value={key}>{monthLabel(key)}</option>)}
    </select></label>}
    {Array.from(groups,([key,items])=>month!=='*'&&key!==month?null:<section key={key}>
      <h3>{monthLabel(key)}</h3>
      {items.map(item=>featured&&item===entries[0]
        ? <div className="featuredCard" key={item.id}>{featured}</div>
        : <ScheduleRow key={item.id} item={item}/>)}
    </section>)}
  </section>
}

function ScheduleRow({item}:{item:Entry}){
  const {date,title,detail,joined,open}=item
  const content=<>
    {date?<time dateTime={date}>{date.slice(5,10).replace('-','/')}</time>:<span>待定</span>}
    <span><strong>{title}</strong><small>{detail.map((text,i)=><span key={i}>{text}</span>)}</small>
      {joined&&<span className="statusPill">✓ 已報名</span>}
    </span>
  </>
  return open?<button type="button" className={joined?'scheduleRow isEnrolled':'scheduleRow'}
    aria-haspopup="dialog" onClick={open}>{content}<span aria-hidden="true">›</span></button>:
    <div className="scheduleRow">{content}</div>
}
