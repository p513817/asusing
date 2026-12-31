import {BookOpen,CalendarDays,CalendarClock,CircleCheck,Music2} from 'lucide-react'
import {Fade} from '@animate-ui/react/primitives/effects/fade'
import {ReducedMotionConfig,useMotionTokens,useShouldReduceMotion} from '@animate-ui/react/utils/motion'
import {showNotice} from './Notice'
import {CourseFiles} from './CourseFiles'
import {Choice} from './Choice'
import {ScheduleFilterButton,ScheduleFilters} from './ScheduleFilters'
import {Dialog} from './Dialog'
import {CourseList,EventList,monthCode,ScheduleActions} from './ScheduleList'
import {memo,useLayoutEffect,useState} from 'react'
import type {Screen,View,Calendar,Tag} from './model'
import {TermDashboard} from './TermDashboard'
import {Dashboard,SignIn} from './Member'

export function Navigation({links,admin,view}:Screen){
  const enabled=!admin&&view.kind!=='login'
  useLayoutEffect(()=>{
    if(!enabled)return
    const main=document.getElementById('app')!
    const mobile=matchMedia('(max-width:760px)')
    let compact=false
    function sync(){
      // Separate thresholds prevent toggling when the viewport grows after collapse.
      const next=mobile.matches&&main.scrollTop>(compact?4:20)
      if(next===compact)return
      compact=next
      document.body.classList.toggle('compactNav',compact)
    }
    sync()
    main.addEventListener('scroll',sync,{passive:true})
    mobile.addEventListener('change',sync)
    return ()=>{
      main.removeEventListener('scroll',sync)
      mobile.removeEventListener('change',sync)
      document.body.classList.remove('compactNav')
    }
  },[enabled])

  return <>{links.map(link=><NavButton key={link.id} {...link}/>)}</>
}
function LeaveBadge({count}:{count:number}){
  const {transition}=useMotionTokens()
  const reduce=useShouldReduceMotion()
  return <Fade asChild transition={reduce?transition.instant:transition.fade}>
    <b className="leaveBadge" aria-hidden="true">{count>99?'99+':count}</b>
  </Fade>
}
const NavButton=memo(function NavButton(link:Screen['links'][number]){
  return <button aria-label={link.label} title={link.label} onClick={link.open}
    aria-description={link.pending?link.pending+' 筆請假待確認':undefined}
    className={link.active?'on':''} aria-current={link.active?'page':undefined}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d={link.icon}/>
    </svg><span>{link.label}</span>
    {!!link.pending&&<ReducedMotionConfig><LeaveBadge count={link.pending}/></ReducedMotionConfig>}
  </button>
})
export const Profile=memo(function Profile({identity,admin}:Pick<Screen,'identity'|'admin'>){
  return identity?<><b aria-hidden="true">{admin?'A':identity[0]}</b><span>{identity}</span><Arrow direction="down"/></>:null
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
    <span className={'calPill calMore '+kind}>+{hidden.length}</span>
    <span className="calRest">{pills.slice(1)}</span>
  </>
}
function compactDetails(tags:Tag[]){
  const counts=new Map<string,number>()
  for(const tag of tags){
    const name=tag.scope.name+' '+tag.type
    counts.set(name,(counts.get(name)??0)+1)
  }
  return Array.from(counts,([name,count])=>count===1?name:name+'共 '+count+' 項').join('、')
}

function CalendarActions({filters,months,today,change,openNearest}:Pick<Calendar,'filters'|'months'|'today'|'change'|'openNearest'>){
  const [filterOpen,setFilterOpen]=useState(false)
  const filtered=!!(filters?.initial.group||filters?.initial.teacher)
  return <div className="scheduleAnchor calendarActions">
    <ScheduleActions label={filtered?'行事曆操作，已套用篩選':'行事曆操作'} filtered={filtered} hint="行事曆操作" title="行事曆工具列">
      {close=><>
        <button type="button" className="periodSwitch" disabled={!months[today]} onClick={()=>{close();change(today)}}>
          <CalendarDays size={19} aria-hidden="true"/>回到今天
        </button>
        <button type="button" className="periodSwitch" onClick={()=>{close();openNearest()}}>
          <CalendarClock size={19} aria-hidden="true"/>最近課程
        </button>
        {filters&&<ScheduleFilterButton initial={filters.initial} open={()=>{close();setFilterOpen(true)}}/>}
      </>}
    </ScheduleActions>
    {filters&&filterOpen&&<ScheduleFilters {...filters} close={()=>setFilterOpen(false)}/>}
  </div>
}

function Month({plan,filters,months,index,today,offset,days,openNearest,choose,change,bind}:Calendar){
  const [selected,setSelected]=useState('')
  const planner=selected&&plan?.(selected)
  function launch(action:()=>void){
    setSelected('')
    action()
  }
  const entry=days.find(d=>d.today)??days.find(d=>d.nearest)??days.find(d=>d.tags.length)??days[0]
  const tags=days.flatMap(day=>day.tags)
  const events=tags.filter(tag=>tag.type==='活動').length
  useLayoutEffect(bind,[bind])
  return <>
    <div className="agendaToolbar">
      <div className="monthBar">
        <div className="monthNav">
          <button id="prevMonth" aria-label="上個月" disabled={!index} onClick={()=>change(index-1)}><Arrow direction="prev"/></button>
          <div className="monthChoice">
            <Choice id="chooseMonth" label="選擇月份" value={String(index)} change={v=>change(Number(v))}
              renderValue={text=><>
                <span className="monthFull">{text}</span>
                <span className="monthLabel" aria-hidden="true" lang="en">
                  <span>{days[0].date.slice(2,4)}</span><span className="monthSlash">/</span>
                  <span>{monthCode(days[0].date.slice(0,7))}</span>
                </span>
              </>}
              options={months.map((label,i)=>({label,value:String(i)}))}/>
          </div>
          <button id="nextMonth" aria-label="下個月" disabled={index===months.length-1} onClick={()=>change(index+1)}><Arrow direction="next"/></button>
        </div>
      </div>
      <div className="monthTotals" role="status" aria-atomic="true">
        <button type="button" onClick={()=>showNotice(`本月課程共 ${tags.length-events} 堂`)}><BookOpen aria-hidden="true" size={18}/><span className="sr-only">課程</span><b key={tags.length-events}>{tags.length-events}</b><span className="sr-only">堂</span></button>
        <button type="button" onClick={()=>showNotice(`本月活動共 ${events} 場`)}><Music2 aria-hidden="true" size={18}/><span className="sr-only">活動</span><b key={events}>{events}</b><span className="sr-only">場</span></button>
      </div>
    </div>
    {planner&&<Dialog dismissOnBackdrop title={selected.replaceAll('-','/')} close={()=>setSelected('')}>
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
    </Dialog>}
    <div className="weekRow" aria-hidden="true">{[...'日一二三四五六'].map(w=><span key={w}>{w}</span>)}</div>
    <span id="monthHelp" className="calendarHelp">方向鍵移動一天或一週，Home 和 End 移到週首或週末，Page Up 和 Page Down 切換月份。</span>
    <div className="monthFrame" role="group" aria-describedby="monthHelp" aria-label={months[index]+'行事曆'}><div className="calendar">
      {Array.from({length:offset},(_,i)=><div key={i}/>)}
      {days.map(d=>{
        const label=compactDetails(d.tags)
        const ended=d.expired&&d.tags.length>0
        const available=!!plan||d.tags.length>0
        const weekday='日一二三四五六'[(offset+d.num-1)%7]
        return <button key={d.date} data-day={d.num} tabIndex={d===entry?0:-1}
          aria-disabled={available?undefined:true} aria-haspopup={available?'dialog':undefined} aria-current={d.today?'date':undefined}
          className={['day',label&&'active',d.expired&&'expired'].filter(Boolean).join(' ')}
          title={d.closed ? "請假已截止" : undefined} onClick={()=>{
            if(plan)setSelected(d.date)
            else if(available)choose(d.num)
          }}>
          <span className="calendarHelp">{months[index]} </span>
          <span className="dayDate">
            <span className="num">{d.num}</span>
            {ended&&<span className="dayEnded" aria-hidden="true"><CircleCheck size={14}/><span>已結束</span></span>}
          </span>
          <DayTags tags={d.tags}/>
          <span className="calendarHelp">
            {!label&&'日 '}星期{weekday}
            {label&&<span className="compactDayDetails">，{label}</span>}
            {d.tags.some(t=>t.tentative)&&'，暫定'}
            {d.tags.some(t=>t.conflict)&&'，排程衝突'}
            {ended&&'，已結束'}
            {d.nearest&&'，最近課程'}{d.closed&&'，請假已截止'}
            {plan?'，查看或新增排程':!available?'，無行程':''}
          </span>
        </button>
      })}
    </div></div>
    {!tags.length&&<p>本月沒有課程或活動。</p>}
    <CalendarActions {...{filters,months,today,change,openNearest}}/>
    <div className="monthKey"><span className="endedKey"><CircleCheck size={14} aria-hidden="true"/>已結束</span>{tags.some(t=>t.tentative)&&<span className="tentativeKey">暫定日期</span>}{tags.some(t=>t.conflict)&&<span className="conflictKey">排程衝突</span>}</div>
  </>
}
export function Page({view}:{view:View}){
  switch(view.kind){
    case 'login':return <SignIn {...view}/>
    case 'home':return <Dashboard {...view}/>
    case 'courses':return <CourseList {...view}/>
    case 'calendar':return <Month key={view.index} {...view}/>
    case 'events':return <EventList {...view}/>
    case 'overview':return <TermDashboard key={view.start+view.end} {...view}/>
    case 'courseFiles':return <CourseFiles {...view}/>
    case 'admin':return null
  }
}

