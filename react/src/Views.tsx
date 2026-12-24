import {ScheduleFilters,ScheduleDialog} from './ScheduleFilters'
import {CourseList,EventList} from './ScheduleList'
import {memo,useLayoutEffect,useState} from 'react'
import type {Screen,View,Calendar,Tag} from './model'
import {ActivityCard,Dashboard,SignIn} from './Member'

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
function Month({plan,filters,months,index,today,offset,days,openNearest,choose,change,bind}:Calendar){
  const [selected,setSelected]=useState('')
  const planner=selected&&plan?.(selected)
  function launch(action:()=>void){
    setSelected('')
    action()
  }
  const tags=days.flatMap(day=>day.tags)
  const events=tags.filter(tag=>tag.type==='活動').length
  useLayoutEffect(bind,[bind])
  return <>
    <div className="agendaToolbar">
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
      {filters&&<ScheduleFilters {...filters}/>}
    </div>
    <div id="agendaControls">
      <button type="button" id="backToday" disabled={!months[today]} onClick={()=>change(today)}>回到今天</button>
      <button type="button" onClick={openNearest}>最近課程</button>
      <small role="status">課程 {tags.length-events} 堂{events>0&&(' · 活動 '+events+' 場')}</small>
    </div>
    {planner&&<ScheduleDialog title={selected.replaceAll('-','/')} close={()=>setSelected('')}>
      <div className="scheduleChoices">
        <button type="button" onClick={()=>launch(planner.course)}>＋ 新增課程</button>
        <button type="button" onClick={()=>launch(planner.event)}>＋ 新增活動</button>
      </div>
      <button type="button" className="existingSchedule" onClick={()=>launch(planner.pick)}>從現有排程複製或改期 <span aria-hidden="true">›</span></button>
      {planner.items.length>0&&<section className="dayEntries">
        <h3>當日行程</h3>
        {planner.items.map(item=><button type="button" key={item.id} onClick={()=>launch(item.open)}>
          <span>{item.time} · {item.group}</span><strong>{item.title}</strong>
        </button>)}
      </section>}
    </ScheduleDialog>}
    <div className="weekRow">{[...'日一二三四五六'].map(w=><span key={w}>{w}</span>)}</div>
    <div className="monthFrame" aria-label={months[index]+'行事曆'}><div className="calendar">
      {Array.from({length:offset},(_,i)=><div key={i}/>)}
      {days.map(d=>{
        const label=d.tags.map(t=>t.scope.name+' '+t.type+(t.tentative?' 暫定':'')+(t.conflict?' 排程衝突':'')).join(' ')
        return <button key={d.date} data-day={d.num} aria-current={d.today?'date':undefined}
          aria-label={d.date+(filters?' 查看或新增排程 ':' ')+label+(d.nearest?' 最近課程':'')+(d.closed?' 請假已截止':'')}
          className={['day',label&&'active',d.expired&&'expired',d.nearest&&'nearest'].filter(Boolean).join(' ')}
          title={d.closed ? "請假已截止" : undefined} onClick={()=>plan?setSelected(d.date):choose(d.num)}><span className="num">{d.num}</span><DayTags tags={d.tags}/></button>
      })}
    </div></div>
    {!tags.length&&<p>本月沒有課程或活動。</p>}
    <div className="monthKey"><span>已過日期</span>{tags.some(t=>t.tentative)&&<span className="tentativeKey">暫定日期</span>}{tags.some(t=>t.conflict)&&<span className="conflictKey">排程衝突</span>}</div>
  </>
}
export function Page({view}:{view:View}){
  switch(view.kind){
    case 'login':return <SignIn {...view}/>
    case 'home':return <Dashboard {...view}/>
    case 'courses':return <CourseList {...view}/>
    case 'calendar':return <Month key={view.index} {...view}/>
    case 'events':return <EventList {...view}/>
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

