import {CalendarIcon,FilterIcon} from './ScheduleFilters'
import {gsap} from 'gsap'
import {useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {ActivityCard,LessonCard,ScheduleStatus} from './Member'
import type {Courses,Events} from './model'

type Entry = {
  id:string; date:string; title:string; detail:string[]; states:string[]; open:(()=>void)|null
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
    detail:[c.hours,c.scope.name,c.type],states:[c.live?'上課中':'',c.tentative?'暫定':'',
      c.absent?'已請假':'',c.form].filter(Boolean)
  }))
  return <ScheduleList label="課程" tab={tab} counts={groups.map(g=>g.length)} filter={setTab}
    entries={entries} featured={tab===0&&current[0]&&<LessonCard c={current[0]} near/>}/>
}

export function EventList({cards,tab,counts,filter}:Events){
  const entries=cards.map(c=>({
    id:c.id,date:c.date,title:c.title,open:c.open,joined:c.joined,
    detail:[c.summary[0],c.scope.name,c.caption],states:[c.joined?'已報名':c.summary[1]].filter(Boolean)
  }))
  return <ScheduleList label="活動" tab={tab} counts={counts} filter={filter}
    entries={entries} featured={tab===0&&cards[0]?.open&&<ActivityCard card={cards[0]}/>}/>
}

function ScheduleList({label,tab,counts,filter,entries,featured}:ScheduleProps){
  const [selected,select]=useState('*')
  const groups=groupEntries(entries,7)
  const month=groups.has(selected)?selected:'*'
  function switchPeriod(i:number){
    if(i===tab)return
    select('*')
    filter(i)
  }
  return <div className={tab?"scheduleList history":"scheduleList"}>
    <h2 className="tabTitle">{label==='課程'?label:'社團活動'}</h2>
    <ScheduleTools label={label} tab={tab} counts={counts} filter={switchPeriod}
      months={[...groups.keys()]} month={month} select={select}/>
    {entries.length?<MonthList key={tab} groups={groups} month={month} label={label} entries={entries} featured={featured}/>:
      <p className="eventEmpty">{(tab?'目前沒有歷史':'近期沒有')+label}</p>}
  </div>
}

function ScheduleTools({label,tab,counts,filter,months,month,select}:Pick<ScheduleProps,'label'|'tab'|'counts'|'filter'> & {
  months:string[];month:string;select:(key:string)=>void
}){
  const anchor=useRef<HTMLDivElement>(null)
  const panel=useRef<HTMLDivElement>(null)
  const [floating,setFloating]=useState(false)
  const id=useId()
  useLayoutEffect(()=>{
    const host=anchor.current!
    const root=host.closest('#app')
    if(!root||!('showPopover' in HTMLElement.prototype)||typeof IntersectionObserver==='undefined')return
    const observer=new IntersectionObserver(([entry])=>{
      setFloating(!entry.isIntersecting&&entry.boundingClientRect.bottom<=root.getBoundingClientRect().top)
    },{root})
    observer.observe(host)
    return ()=>observer.disconnect()
  },[])
  function returnToList(){
    if(!floating)return
    panel.current?.hidePopover()
    const root=anchor.current?.closest('#app')
    if(root)root.scrollTop=0
    setFloating(false)
    requestAnimationFrame(()=>panel.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({preventScroll:true}))
  }
  return <div ref={anchor} className="scheduleAnchor">
    {floating&&<button type="button" className="scheduleFab" popoverTarget={id} aria-label={label+'工具列'}>
      <FilterIcon/>
    </button>}
    <div ref={panel} id={id} className="schedulePanel" popover={floating?'auto':undefined}>
      <div className="scheduleToolbar">
        <div className="eventTabs" role="group" aria-label={label+'狀態'}>
          {['近期','歷史'].map((period,i)=><button type="button" key={i} aria-pressed={tab===i} onClick={()=>{returnToList();filter(i)}}>
            {period+label} <span>{counts[i]}</span>
          </button>)}
        </div>
        {months.length>1&&<MonthPicker months={months} value={month} select={key=>{returnToList();select(key)}}/>}
      </div>
      {floating&&<button type="button" className="scheduleTop" onClick={returnToList}>↑ 回到頂端</button>}
    </div>
  </div>
}

const monthCodes=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC']

function monthCode(key:string){
  return monthCodes[Number(key.slice(5))-1]
}

function MonthPicker({months,value,select}:{months:string[];value:string;select:(key:string)=>void}){
  const caption=(key:string)=>key?monthCode(key)+' '+key.slice(0,4):'未定日期'
  return <label className="timelineFilter" data-active={value!=='*'}>
    <CalendarIcon/>
    <span aria-hidden="true">{value==='*'?<><span>所有</span>月份</>:value?<>{monthCode(value)}<span> {value.slice(0,4)}</span></>:'待定'}</span>
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="m3 5 4 4 4-4"/>
    </svg>
    <select aria-label="按月查看" value={value} onChange={e=>select(e.target.value)}>
      <option value="*">所有月份</option>
      {months.map(key=><option key={key} value={key}>{caption(key)}</option>)}
    </select>
  </label>
}

function MonthHeading({period,compact,count}:{period:string;compact:boolean;count:string}){
  const spoken=period?period.slice(0,4)+' 年 '+Number(period.slice(5))+' 月':'未定日期'
  return <h3 aria-label={spoken+'，'+count}>
    {period?<time dateTime={period} title={spoken}>
      <span className="monthCode" lang="en">{Array.from(monthCode(period), (letter,i)=><span key={i}>{letter}</span>)}</span>
      {!compact&&<span className="monthYear">{period.slice(0,4)}</span>}
    </time>:spoken}
    <span className="monthRule" aria-hidden="true"/>
    <small>{count}</small>
  </h3>
}

function groupEntries(entries:Entry[],length:number){
  const groups=new Map<string,Entry[]>()
  for(const entry of entries){
    const key=entry.date.slice(0,length)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key)!.push(entry)
  }
  return groups
}

function DayStamp({date}:{date:string}){
  if(!date)return <span className="dayStamp">待定</span>
  const weekday='日一二三四五六'[new Date(date).getUTCDay()]
  return <time className="dayStamp" dateTime={date} aria-label={date+' 星期'+weekday}>
    <b>{date.slice(8)}</b><span>週{weekday}</span>
  </time>
}

function useTimelineMotion(month:string,dates:string){
  const ref=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const list=ref.current
    if(!list||typeof IntersectionObserver==='undefined')return
    const media=gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)',context=>{
      // Animate each newly visible date once. Never hide content while waiting for the observer.
      let active=true
      const reveal=context.add('reveal',(rows:Element[])=>{
        gsap.from(rows,{y:14,opacity:.4,duration:.36,stagger:.035,ease:'power2.out',clearProps:'transform,opacity'})
      })
      const rollMonth=context.add('rollMonth',(heading:Element)=>{
        const letters=heading.querySelectorAll('.monthCode span')
        gsap.timeline({defaults:{ease:'power3.out',clearProps:'transform,opacity'}})
          .from(letters,{yPercent:95,rotationX:-65,opacity:.25,duration:.42,stagger:.045})
          .from(heading.querySelector('.monthRule'),{scaleX:0,duration:.48},.08)
      })
      const observer=new IntersectionObserver(entries=>{
        if(!active)return
        const rows=[]
        for(const entry of entries){
          if(!entry.isIntersecting)continue
          observer.unobserve(entry.target)
          if(entry.boundingClientRect.top>(entry.rootBounds?.top??0)&&!entry.target.matches(':focus-within')){
            if(entry.target.matches('h3'))rollMonth(entry.target)
            else rows.push(entry.target)
          }
        }
        if(rows.length)reveal(rows)
      },{root:list.closest('#app')})
      list.querySelectorAll('.timelineDay,.timelineMonth h3:has(.monthCode)').forEach(row=>observer.observe(row))
      return ()=>{active=false;observer.disconnect()}
    })
    return ()=>media.revert()
  },[month,dates])
  return ref
}

function MonthList({entries,featured,label,groups,month}:Pick<ScheduleProps,'entries'|'featured'|'label'> & {
  groups:Map<string,Entry[]>;month:string
}){
  const visible=Array.from(groups).filter(([key])=>month==='*'||key===month)
  const motion=useTimelineMotion(month,entries.map(e=>e.date).join(','))
  if(entries.length===1&&featured)return <section className="monthList"><div className="featuredCard">{featured}</div></section>
  return <section className="monthList">

    <div className="timelineBody" key={month} ref={motion}>
    {visible.map(([key,items],i)=><section className="timelineMonth" key={key}>
      <MonthHeading period={key} compact={i>0&&visible[i-1][0].slice(0,4)===key.slice(0,4)} count={items.length+(label==='課程'?' 堂':' 項')}/>
      {Array.from(groupEntries(items,10),([date,day])=><div className="timelineDay" key={date}>
        <DayStamp date={date}/>
        <div className="dayItems">
          {day.map(item=>featured&&item===entries[0]
            ? <div className="featuredCard" key={item.id}>{featured}</div>
            : <ScheduleRow key={item.id} item={item}/>)}
        </div>
      </div>)}
    </section>)}
    </div>
  </section>
}

function ScheduleRow({item}:{item:Entry}){
  const {date,title,detail,states,joined,open}=item
  const content=<>
    <span><strong>{title}</strong><small>{detail.map((text,i)=><span key={i}>{text}</span>)}</small>
      {states.map(text=><ScheduleStatus key={text} text={text}/>)}
    </span>
  </>
  return open?<button type="button" className={joined?'scheduleRow isEnrolled':'scheduleRow'}
    aria-label={[date,title,...detail,...states].filter(Boolean).join("，")} aria-haspopup="dialog" onClick={open}>{content}<span aria-hidden="true">›</span></button>:
    <div className="scheduleRow">{content}</div>
}
