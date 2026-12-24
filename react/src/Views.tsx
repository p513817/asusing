import {ScheduleFilters} from './ScheduleFilters'
import {mountPaginationDots} from './PaginationDots'
import {memo,useLayoutEffect,useRef,useState} from 'react'
import type {Screen,View,Events,Courses,Calendar,Tag} from './model'
import {LessonCard,ActivityCard,Dashboard,SignIn} from './Member'

export function Navigation({links}:Screen){
  return <>{links.map(link=><NavButton key={link.id} {...link}/>)}</>
}
const NavButton=memo(function NavButton(link:Screen['links'][number]){
  return <button title={link.label} onClick={link.open}
    className={link.active?'on':''} aria-current={link.active?'page':undefined}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d={link.icon}/>
    </svg><span>{link.label}</span>
  </button>
})
export const Profile=memo(function Profile({identity,admin}:Pick<Screen,'identity'|'admin'>){
  return identity?<><b>{admin?'A':identity[0]}</b><span>{identity}</span><Arrow direction="down"/></>:null
})
function Arrow({direction}:{direction:'prev'|'next'|'down'}){
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={{prev:'M15 5L8 12L15 19',next:'M9 5L16 12L9 19',down:'M6 9L12 15L18 9'}[direction]}/>
  </svg>
}
export function DayTags({tags}:{tags:Tag[]}){
  const kindOf=(type:string)=>type==='活動'?'event':type==='大班課'?'large':'small'
  const pills=tags.map(({type,scope,tentative},i)=>{
    const kind=kindOf(type)
    return <span key={i} className={'calPill '+kind+' tone'+scope.tone+(tentative?' tentative':'')} title={(tentative?'暫定 · ':'')+type+' · '+scope.name}>
      <span className="calType">{type}</span><span className="calShort">{type==='聲音鑑定'?'鑑定':type.slice(0,2)}</span><b><span>{scope.name}</span></b>
    </span>
  })
  if(pills.length<=2)return <>{pills}</>
  const hidden=tags.slice(1)
  const kind=hidden.every(tag=>tag.type===hidden[0].type)?kindOf(hidden[0].type):'mixed'
  return <>
    {pills[0]}
    <span className={'calPill calMore '+kind} aria-hidden="true">+{hidden.length}</span>
    <span className="calRest">{pills.slice(1)}</span>
  </>
}
function Month({filters,months,index,today,offset,days,openNearest,choose,change,bind}:Calendar){
  const tags=days.flatMap(day=>day.tags)
  const events=tags.filter(tag=>tag.type==='活動').length
  useLayoutEffect(bind,[bind])
  return <>
    <div className="monthBar">
      <div className="monthNav">
        <button id="prevMonth" aria-label="上個月" disabled={!index} onClick={()=>change(index-1)}><Arrow direction="prev"/></button>
        <label className="monthChoice"><span aria-live="polite" aria-atomic="true">{months[index]}</span><Arrow direction="next"/>
          <select id="chooseMonth" aria-label="選擇月份" value={index} onChange={e=>change(Number(e.target.value))}>
            {months.map((name,i)=><option key={name} value={i}>{name}</option>)}
          </select>
        </label>
        <button id="nextMonth" aria-label="下個月" disabled={index===months.length-1} onClick={()=>change(index+1)}><Arrow direction="next"/></button>
      </div>
    </div>
    <div id="agendaControls">
      <button type="button" id="backToday" disabled={!months[today]} onClick={()=>change(today)}>回到今天</button>
      <button type="button" onClick={openNearest}>最近課程</button>
      <small role="status">課程 {tags.length-events} 堂{events>0&&(' · 活動 '+events+' 場')}</small>
    </div>
    {filters&&<ScheduleFilters {...filters}/>}
    <div className="weekRow">{[...'日一二三四五六'].map(w=><span key={w}>{w}</span>)}</div>
    <div className="monthFrame" aria-label={months[index]+'行事曆'}><div className="calendar">
      {Array.from({length:offset},(_,i)=><div key={i}/>)}
      {days.map(d=>{
        const label=d.tags.map(t=>t.scope.name+' '+t.type+(t.tentative?' 暫定':'')+(t.conflict?' 排程衝突':'')).join(' ')
        return <button key={d.date} data-day={d.num} aria-current={d.today?'date':undefined}
          aria-label={d.date+' '+label+(d.nearest?' 最近課程':'')+(d.closed?' 請假已截止':'')}
          className={['day',label&&'active',d.expired&&'expired',d.nearest&&'nearest'].filter(Boolean).join(' ')}
          title={d.closed ? "請假已截止" : undefined} onClick={()=>choose(d.num)}><span className="num">{d.num}</span><DayTags tags={d.tags}/></button>
      })}
    </div></div>
    {!tags.length&&<p>本月沒有課程或活動。</p>}
    <div className="monthKey"><span>已過日期</span>{tags.some(t=>t.tentative)&&<span className="tentativeKey">暫定日期</span>}{tags.some(t=>t.conflict)&&<span className="conflictKey">排程衝突</span>}</div>
  </>
}
function CourseList({lessons,goTo,keyDown,stop}:Courses){
  const groups=[lessons.filter(c=>!c.past),lessons.filter(c=>c.past).reverse()]
  const [tab,setTab]=useState(groups[0].length?0:1)
  return <CardDeck kind="courses" lessons={groups[tab]} tab={tab} counts={groups.map(g=>g.length)}
    filter={i=>{stop();setTab(i)}} goTo={goTo} keyDown={keyDown}>
    {groups[tab].map(c=><LessonCard key={c.i} c={c} near={c.date===groups[0][0]?.date}/>)}
  </CardDeck>
}
type Deck=Events | (Omit<Events,'kind'|'cards'> & {kind:'courses';lessons:Courses['lessons'];children:React.ReactNode})
const deckLimit=6
type Entry={key:string,date:string,title:string,detail:string,open:()=>void}
function monthLabel(key:string){return key?key.slice(0,4)+' 年 '+Number(key.slice(5))+' 月':'未定日期'}
function MonthList({entries,first}:{entries:Entry[],first:React.ReactNode}){
  const [selected,select]=useState('*')
  const groups=new Map<string,Entry[]>()
  for(const entry of entries){
    const key=entry.date.slice(0,7)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key)!.push(entry)
  }
  const month=groups.has(selected)?selected:'*'
  return <section className="monthList">
    <label>按月查看<select value={month} onChange={e=>select(e.target.value)}>
      <option value="*">所有月份</option>
      {Array.from(groups.keys(),key=><option key={key} value={key}>{monthLabel(key)}</option>)}
    </select></label>
    {Array.from(groups,([key,items])=>month!=='*'&&key!==month?null:<section key={key}>
      <h3>{monthLabel(key)}</h3>
      {items.map(item=>first&&item===entries[0]
        ? <div id="rail" className="featuredLesson" key={item.key}>{first}</div>
        : <button key={item.key} type="button" aria-haspopup="dialog" onClick={item.open}>
            <time dateTime={item.date||undefined}>{item.date?item.date.slice(5).replace('-','/'):'待定'}</time>
            <span><strong>{item.title}</strong><small>{item.detail}</small></span>
            <span aria-hidden="true">›</span>
          </button>)}
    </section>)}
  </section>
}
function CardDeck(props:Deck){
  const {tab,counts,filter,goTo,keyDown}=props
  const label=props.kind==='courses'?'課程':'活動'
  const cards=props.kind==='events'?props.cards.map(card=><ActivityCard key={card.id} card={card}/>):props.children
  const rail=useRef<HTMLDivElement>(null)
  const dotsHost=useRef<HTMLDivElement>(null)
  const dots=useRef<ReturnType<typeof mountPaginationDots>|null>(null)
  const count=counts[tab]
  const grouped=counts[tab]>deckLimit
  const entries:Entry[]=!grouped?[]:props.kind==='courses'
    ? props.lessons.map(c=>({key:String(c.i),date:c.date,title:c.title,open:c.open,
        detail:[c.scope.name,c.type,c.tentative?'暫定':'',c.absent?'已請假':'',c.form].filter(Boolean).join(' · ')}))
    : props.cards.flatMap(c=>c.open?[{key:c.id,date:c.date,title:c.title,open:c.open,detail:c.caption+' · '+c.status}]:[])
  const frame=useRef<number|null>(null)
  function update(){
    const node=rail.current
    if(!node||!dots.current)return
    const width=node.scrollWidth-node.clientWidth
    const progress=width>0?Math.max(0,Math.min(1,node.scrollLeft/width)):0
    const position=progress*(count-1)
    dots.current?.update(Math.round(position),position)
  }
  function scheduleUpdate(){
    if(frame.current!==null||!dots.current)return
    frame.current=requestAnimationFrame(()=>{frame.current=null;update()})
  }
  useLayoutEffect(()=>{
    const node=rail.current
    if(node)node.scrollLeft=0
    dots.current?.update(0)
    return ()=>{if(frame.current!==null){cancelAnimationFrame(frame.current);frame.current=null}}
  },[tab])
  useLayoutEffect(()=>{
    if(!dotsHost.current)return
    const labels=Array.from({length:count},(_,i)=>'第'+(i+1)+'個'+label+'，共'+count+'個')
    const pager=mountPaginationDots(dotsHost.current,labels,goTo,'rail')
    dots.current=pager
    const observer=new ResizeObserver(scheduleUpdate)
    if(rail.current)observer.observe(rail.current)
    return ()=>{
      observer.disconnect();pager.destroy();dots.current=null
      if(frame.current!==null){cancelAnimationFrame(frame.current);frame.current=null}
    }
  },[count,label,goTo])
  useLayoutEffect(update,[cards,count])
  return <>
    <h2 className="tabTitle">{props.kind==='courses'?'課程':'社團活動'}</h2>
    <div className="eventTabs" role="group" aria-label={label+'狀態'}>
      {['近期','歷史'].map((period,i)=><button key={i} aria-pressed={tab===i} onClick={()=>{if(tab!==i)filter(i)}}>{period+label} <span>{counts[i]}</span></button>)}
    </div>
    {grouped?<MonthList key={tab} entries={entries} first={props.kind==='courses'&&tab===0&&<LessonCard c={props.lessons[0]} near/>}/>:count?<div className="duet" id="rail" tabIndex={0} ref={rail} aria-label={label+'卡片'} onScroll={scheduleUpdate} onKeyDown={keyDown}
       >{cards}</div>:<p className="eventEmpty">{(tab?'目前沒有歷史':'近期沒有')+label}</p>}
    {!grouped&&count>1&&<div ref={dotsHost} className="eventDots" role="group" aria-label={'切換'+label}/>}
  </>
}
export function Page({view}:{view:View}){
  switch(view.kind){
    case 'login':return <SignIn {...view}/>
    case 'home':return <Dashboard {...view}/>
    case 'courses':return <CourseList {...view}/>
    case 'calendar':return <Month key={view.index} {...view}/>
    case 'events':return <CardDeck {...view}/>
    case 'managedEvents':return <>
      <div className="managedEventMarkup" dangerouslySetInnerHTML={{__html:view.header}}/>
      {view.cards.length?<div className="duet managedActivities">
        {view.cards.map(card=><ActivityCard key={card.id} card={card}/>)}
      </div>:<p className="eventEmpty">目前沒有活動。</p>}
      <div className="managedEventMarkup" dangerouslySetInnerHTML={{__html:view.bulk}}/>
    </>
    case 'admin':return null
  }
}

