import {ActionMenuIcon} from './ActionMenuIcon'
import {Tooltip} from './Tooltip'
import {FilterChip,FilterIcon} from './ScheduleFilters'
import {gsap} from 'gsap'
import {useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {ScheduleCard,ScheduleStatus} from './Member'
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
  const [tab,setTab]=useState(!groups[0].length&&groups[1].length?1:0)
  const current=groups[tab]
  const entries=current.map(c=>({
    id:String(c.i),date:c.date,title:c.tentative?c.title.replace(/（暫定）$/,''):c.title,open:c.open,
    detail:[c.hours,c.scope.name,c.type],states:[c.live?'上課中':'',c.tentative?'暫定':'',
      c.absent?'已請假':'',c.form].filter(Boolean)
  }))
  return <ScheduleList label="課程" tab={tab} counts={groups.map(g=>g.length)} filter={setTab}
    entries={entries} featured={tab===0&&current[0]&&<ScheduleCard item={current[0]}/>}/>
}

export function EventList({cards,tab,counts,filter}:Events){
  const entries=cards.map(c=>({
    id:c.id,date:c.date,title:c.title,open:c.open,joined:c.joined,
    detail:[c.summary[0],c.scope.name,c.caption],states:[c.joined?'已報名':c.summary[1]].filter(Boolean)
  }))
  return <ScheduleList label="活動" tab={tab} counts={counts} filter={filter}
    entries={entries} featured={tab===0&&cards[0]?.open&&<ScheduleCard item={cards[0]}/>}/>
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
    {tab===1&&label!=='課程'&&<p className="historyCaption">歷史{label} · {counts[tab]} 項</p>}
    {counts.some(Boolean)&&<ScheduleTools label={label} tab={tab} counts={counts} filter={switchPeriod}
      months={[...groups.keys()]} month={month} select={select}/>}
    {month!=='*'&&<div className="appliedFilters" role="group" aria-label="已套用篩選">
      <FilterChip name="月份" label={caption(month)} remove={()=>select('*')}/>
    </div>}
    {entries.length?<MonthList key={tab} groups={groups} month={month} label={label} entries={entries} featured={featured}/>:
      <div className="eventEmpty">
        <p role="status">{counts[1-tab]?(tab?'目前沒有歷史':'近期沒有')+label:'目前沒有'+label+'。'}</p>
        {counts[1-tab]>0&&<button type="button" onClick={e=>{
          e.currentTarget.closest('.scheduleList')?.querySelector<HTMLButtonElement>('.scheduleFab')?.focus({preventScroll:true})
          switchPeriod(1-tab)
        }}>查看{tab?'近期':'歷史'}{label}（{counts[1-tab]}）</button>}
      </div>}
  </div>
}

export function ScheduleActions({label,filtered,hint,title,onClose,children}:{
  label:string;filtered:boolean;hint:string;title:string;onClose?:()=>void;children:(close:()=>void)=>ReactNode
}){
  const trigger=useRef<HTMLButtonElement>(null)
  const panel=useRef<HTMLDivElement>(null)
  const id=useId()
  const [open,setOpen]=useState(false)
  function close(){
    panel.current?.hidePopover()
    onClose?.()
    trigger.current?.focus({preventScroll:true})
  }
  return <>
    <button ref={trigger} type="button" className="scheduleFab" popoverTarget={id}
      aria-label={label} data-filtered={filtered} aria-controls={id} aria-expanded={open}>
      <ActionMenuIcon/><Tooltip text={hint}/>
    </button>
    <div ref={panel} id={id} className="schedulePanel" popover="auto"
      onToggle={e=>{setOpen(e.newState==='open');if(e.newState==='closed')onClose?.()}} role="group" aria-label={title}>
      {children(close)}
    </div>
  </>
}

function ScheduleTools({label,tab,counts,filter,months,month,select}:Pick<ScheduleProps,'label'|'tab'|'counts'|'filter'> & {
  months:string[];month:string;select:(key:string)=>void
}){
  const [choosing,choose]=useState(false)
  const target=tab===0?1:0
  const current=(tab?'歷史':'近期')+label
  const destination=(target?'歷史':'近期')+label
  return <div className="scheduleAnchor">
    <ScheduleActions label={current+'，共 '+counts[tab]+' 項，更多選項'} title={label+'工具列'}
      onClose={()=>choose(false)} filtered={month!=='*'} hint="切換近期、歷史或篩選月份">
      {close=>{
        function finish(){
          close()
          const root=document.getElementById('app')
          if(root)root.scrollTop=0
        }
        return choosing?<MonthPicker months={months} value={month} back={()=>choose(false)} select={key=>{finish();select(key)}}/>:<>
            <button type="button" className="periodSwitch" onClick={()=>{finish();filter(target)}}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 7v5l3 2"/>
                <path d={target?'M3 5v5h5M3.3 10a9 9 0 1 1 .6 6':'M21 5v5h-5m4.7 0a9 9 0 1 0-.6 6'}/>
              </svg>
              {destination}<span>{counts[target]}</span>
            </button>
            {months.length>0&&<button type="button" className="timelineFilter" data-active={month!=='*'} onClick={()=>choose(true)}>
              <FilterIcon/><span>{month==='*'?'篩選月份':caption(month)}</span><span aria-hidden="true">›</span>
            </button>}
          </>
      }}
    </ScheduleActions>
  </div>
}

const monthCodes=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC']

export function monthCode(key:string){
  return monthCodes[Number(key.slice(5))-1]
}

const caption=(key:string)=>key?monthCode(key)+' '+key.slice(0,4):'未定日期'

function MonthPicker({months,value,select,back}:{months:string[];value:string;select:(key:string)=>void;back:()=>void}){
  const box=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{box.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()},[])
  function choice(key:string,text:string){
    return <button type="button" key={key} aria-pressed={key===value} aria-label={key==='*'?text:caption(key)}
      onClick={()=>select(key)}>{text}</button>
  }
  return <div className="monthChoices" ref={box}>
    <button type="button" onClick={()=>{
      const parent=box.current?.parentElement
      back()
      requestAnimationFrame(()=>parent?.querySelector<HTMLButtonElement>('.timelineFilter')?.focus())
    }}>←　篩選月份</button>
    {choice('*','所有月份')}
    {[...new Set(months.filter(Boolean).map(m=>m.slice(0,4)))].map(year=>
      <div role="group" key={year} aria-label={year+' 年'}>
        <strong>{year}</strong>
        {months.filter(m=>m.startsWith(year)).map(m=>choice(m,monthCode(m)))}
      </div>)}
    {months.includes('')&&choice('','未定日期')}
  </div>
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
  // Escape can restore :focus-visible even when a pointer opened the dialog.
  const pointerOpener=useRef<HTMLButtonElement|null>(null)
  return <section className="monthList"
    onClickCapture={event=>{
      const button=(event.target as Element).closest('button')
      pointerOpener.current=event.detail>0?button:null
    }}
    onFocusCapture={event=>{
      if(event.target===pointerOpener.current)event.target.dataset.pointerReturn='true'
      pointerOpener.current=null
    }}
    onBlurCapture={event=>{delete event.target.dataset.pointerReturn}}
    onKeyDownCapture={event=>{if(event.target instanceof HTMLElement)delete event.target.dataset.pointerReturn}}>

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
    aria-label={[date,title,...detail,...states].filter(Boolean).join("，")} aria-haspopup="dialog" onClick={open}>{content}<span className="cardArrow" aria-hidden="true">›</span></button>:
    <div className="scheduleRow">{content}</div>
}
