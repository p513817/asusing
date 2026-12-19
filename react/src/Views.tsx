import {useLayoutEffect,useRef,useState} from 'react'
import type {Screen,View,Events,Calendar,Tag} from './model'
import {CourseList,Dashboard,SignIn} from './Member'

export function Navigation({links}:Screen){
  return <>{links.map(link=><button key={link.id} title={link.label} onClick={link.open}
    className={link.active?'on':''} aria-current={link.active?'page':undefined}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d={link.icon}/>
    </svg><span>{link.label}</span>
  </button>)}</>
}
export function Profile({identity,admin}:Screen){
  return identity?<><b>{admin?'A':identity[0]}</b><span>{identity}</span><Arrow direction="down"/></>:null
}
function Arrow({direction}:{direction:'prev'|'next'|'down'}){
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={{prev:'M15 5L8 12L15 19',next:'M9 5L16 12L9 19',down:'M6 9L12 15L18 9'}[direction]}/>
  </svg>
}
export function DayTags({tags}:{tags:Tag[]}){
  const kindOf=(type:string)=>type==='活動'?'event':type==='大班課'?'large':'small'
  const pills=tags.map(({type,scope},i)=>{
    const kind=kindOf(type)
    return <span key={i} className={'calPill '+kind+' tone'+scope.tone} title={type+' · '+scope.name}>
      <span className="calType">{type}</span><span className="calShort">{type.slice(0,2)}</span><b><span>{scope.name}</span></b>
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
function Month({months,index,today,offset,days,openNearest,choose,change,bind}:Calendar){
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
    <div className="weekRow">{[...'日一二三四五六'].map(w=><span key={w}>{w}</span>)}</div>
    <div className="monthFrame" aria-label={months[index]+'行事曆'}><div className="calendar">
      {Array.from({length:offset},(_,i)=><div key={i}/>)}
      {days.map(d=>{
        const label=d.tags.map(t=>t.scope.name+' '+t.type).join(' ')
        return <button key={d.date} data-day={d.num} aria-current={d.today?'date':undefined}
          aria-label={d.date+' '+label+(d.nearest?' 最近課程':'')+(d.closed?' 請假已截止':'')}
          className={['day',label&&'active',d.expired&&'expired',d.nearest&&'nearest'].filter(Boolean).join(' ')}
          onClick={()=>choose(d.num)}><span className="num">{d.num}</span><DayTags tags={d.tags}/></button>
      })}
    </div></div>
    <div className="monthKey"><span>已過期或請假截止</span></div>
  </>
}
function Activities({tab,counts,cards,filter,slide,keyDown}:Events){
  const rail=useRef<HTMLDivElement>(null)
  const [position,setPosition]=useState(0)
  const count=counts[tab]
  function update(){
    const node=rail.current
    if(!node)return
    const width=node.scrollWidth-node.clientWidth
    const progress=width>0?Math.max(0,Math.min(1,node.scrollLeft/width)):0
    setPosition(Math.round(progress*Math.max(0,count-1)))
  }
  useLayoutEffect(()=>{
    const node=rail.current
    if(node)node.scrollLeft=0
    setPosition(0)
  },[tab])
  useLayoutEffect(update,[cards,count])
  return <>
    <div className="gigHead"><h2>社團活動</h2>{count>1&&<div className="switcher">
      <button id="prevEvent" disabled={position<=0} aria-label="上一個活動" onClick={()=>slide(-1)}><Arrow direction="prev"/></button>
      <span aria-live="polite" id="eventNo">{(position+1)+" / "+count}</span>
      <button id="nextEvent" disabled={position>=count-1} aria-label="下一個活動" onClick={()=>slide(1)}><Arrow direction="next"/></button>
    </div>}</div>
    <div className="eventTabs" role="group" aria-label="活動狀態">
      {['近期活動','歷史活動'].map((label,i)=><button key={i} aria-pressed={tab===i} onClick={()=>{if(tab!==i)filter(i)}}>{label} <span>{counts[i]}</span></button>)}
    </div>
    {count?<div className="duet" id="rail" tabIndex={0} ref={rail} aria-label="活動卡片" onScroll={update} onKeyDown={keyDown}
      dangerouslySetInnerHTML={{__html:cards}}/>:<p className="eventEmpty">{tab?'目前沒有歷史活動':'近期沒有活動'}</p>}
  </>
}
export function Page({view}:{view:View}){
  switch(view.kind){
    case 'login':return <SignIn {...view}/>
    case 'home':return <Dashboard {...view}/>
    case 'courses':return <CourseList {...view}/>
    case 'calendar':return <Month key={view.index} {...view}/>
    case 'events':return <Activities {...view}/>
    case 'admin':return null
  }
}

