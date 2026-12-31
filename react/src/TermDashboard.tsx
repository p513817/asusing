import {useLayoutEffect,useRef,useState,type CSSProperties} from 'react'
import {CalendarDays,ChevronLeft,ChevronRight,ClipboardList,Clock3,Settings2,Megaphone,Search} from 'lucide-react'
import {gsap} from 'gsap'

type Action=()=>void
type Progress={total:number;done:number}
type Month=Progress&{month:string}
type Group=Progress&{name:string;people:number;code:string}
type Teacher=Progress&{name:string;minutes:number;open:Action}
type Task={name:string;kind:string;date?:string;time?:string;count:number;total:number;open:Action}
export type Overview=Progress&{
  kind:'overview';term:string;start:string;end:string;today:string;edit:Action;openTerm:Action
  minutes:number;cancelled:number;months:Month[];groups:Group[];teachers:Teacher[]
  upcoming:{count:number;next:string;open:Action};students:{count:number;open:Action}
  metrics:{title:string;value:number;note:string;open:Action;attention?:boolean}[]
  issues:{label:string;count:number;open:Action}[];tasks:Task[]
}
const ratio=(n:number,total:number)=>total?Math.min(1,n/total):0
const hours=(minutes:number)=>Number((minutes/60).toFixed(2))
const icons=[CalendarDays,ClipboardList,Clock3,Megaphone]
const pageSize=4

function Bar({value,max}:{value:number;max:number}){
  return <span aria-hidden="true" className="statTrack"><i style={{'--fill':ratio(value,max)} as CSSProperties}/></span>
}

function usePlotMotion(panel:number,fraction:number){
  const root=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const grid=root.current!
    const media=gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)',()=>{
      const plots=grid.querySelectorAll<HTMLElement>('.plot')
      const arc=grid.querySelector<SVGCircleElement>('.termRing circle+circle')!
      const label=grid.querySelector<HTMLElement>('.termRing strong')!
      const state={percent:0}
      // Keep the final text in the accessibility tree as the visual frame changes.
      const reset=()=>{
        delete label.dataset.frame
        arc.style.removeProperty('stroke-dasharray')
      }
      const draw=()=>{
        arc.style.strokeDasharray=state.percent+' 100'
        label.dataset.frame=Math.floor(state.percent)+'%'
      }
      const ring=gsap.to(state,{percent:fraction*100,paused:true,delay:.12,duration:.55,ease:'power3.out',
        onUpdate:draw,onComplete:reset})
      if(fraction&&arc.getClientRects().length)draw()
      // Hidden mobile panels and charts below the fold wait for actual visibility.
      const observer=new IntersectionObserver(entries=>{
        for(const {target,intersectionRatio} of entries){
          if(intersectionRatio<.2)continue
          observer.unobserve(target)
          target.setAttribute('data-motion','ready')
          if(fraction&&target.contains(arc))ring.restart(true)
        }
      },{threshold:.2})
      plots.forEach(plot=>{
        plot.dataset.motion='waiting'
        observer.observe(plot)
      })
      return ()=>{
        observer.disconnect()
        plots.forEach(plot=>delete plot.dataset.motion)
        reset()
      }
    },root)
    return ()=>media.revert()
  },[panel,fraction])
  return root
}

function Pages({name,count,page,change}:{name:string;count:number;page:number;change:(n:number)=>void}){
  if(count<2)return null
  const first=page===0,last=page>=count-1
  // Keep keyboard focus on the activated control when it reaches a boundary.
  return <div className="plotPager">
    <button aria-label={name+'上一頁'} aria-disabled={first} onClick={()=>{if(!first)change(page-1)}}><ChevronLeft size={17}/></button>
    <span aria-live="polite">{page+1} / {count}</span>
    <button aria-label={name+'下一頁'} aria-disabled={last} onClick={()=>{if(!last)change(page+1)}}><ChevronRight size={17}/></button>
  </div>
}

function Comparison({title,items,modes,students}:{students?:Overview['students'];title:string;items:(Group|Teacher)[];modes:string[]}){
  const [mode,setMode]=useState(0)
  const [page,setPage]=useState(0)
  const [query,setQuery]=useState('')
  const value=(row:Group|Teacher)=>'people' in row?mode?ratio(row.done,row.total):row.people:mode?row.minutes:row.total
  const sorted=items.slice().sort((a,b)=>value(b)-value(a))
  const max=mode&&items.length&&'people' in items[0]?1:sorted.length?value(sorted[0]):0
  const searchable=title==='班級'&&items.length>pageSize
  const filtered=searchable?sorted.filter(row=>row.name.toLowerCase().includes(query.toLowerCase().trim())):sorted
  const pages=Math.ceil(filtered.length/pageSize),index=Math.min(page,Math.max(0,pages-1))
  return <section className="plot comparison">
    <div className="plotHead"><h2>{title}</h2><div className="plotSwitch">
      {modes.map((label,i)=><button key={label} aria-pressed={mode===i} onClick={()=>{setMode(i);setPage(0)}}>{label}</button>)}
    </div></div>
    {students&&<button className="termShortcut" onClick={students.open}>在籍學員 {students.count} 人 · 共 {items.length} 班 <ChevronRight size={15} aria-hidden="true"/></button>}
    <div className="plotRows">
      {filtered.slice(index*pageSize,index*pageSize+pageSize).map((row,i)=>{
        const group='people' in row
        const label=group?(mode?row.total?row.done+' / '+row.total+' 堂':'未排課':row.people+' 人'):
          mode?hours(row.minutes)+' 小時':row.total+' 堂'
        const content=<><span title={row.name}>{row.name}</span><Bar value={value(row)} max={max}/><b>{label}</b></>
        return group?<div className="plotRow" key={row.code}>{content}</div>:
          <button className="plotRow" key={i} onClick={row.open}>{content}</button>
      })}
      {!filtered.length&&<p>{items.length?'找不到符合的名稱':'尚無資料'}</p>}
    </div>
    <div className="plotFoot">
      {searchable?<label><Search aria-hidden="true" size={16}/><input type="search" value={query}
        aria-label="搜尋班級" placeholder={'搜尋 '+items.length+' 班'}
        onChange={e=>{setQuery(e.target.value);setPage(0)}}/></label>:
        <small>{title==='班級'?'進度含全社課，依課表結束時間計算':'共 '+items.length+' 位老師'}</small>}
      <Pages name={title} count={pages} page={index} change={setPage}/>
    </div>
  </section>
}

function Participation({tasks}:{tasks:Task[]}){
  const [kind,setKind]=useState('全部')
  const [page,setPage]=useState(0)
  const rows=tasks.filter(t=>kind==='全部'||kind===t.kind)
  const pages=Math.ceil(rows.length/pageSize),index=Math.min(page,Math.max(0,pages-1))
  return <section className="plot participation">
    <div className="plotHead"><h2>活動與表單</h2>
      <div className="plotSwitch">{['全部','活動','表單'].map(k=>
        <button key={k} aria-pressed={kind===k} onClick={()=>{setKind(k);setPage(0)}}>{k}</button>)}</div>
    </div>
    <div className="plotRows">
      {rows.slice(index*pageSize,index*pageSize+pageSize).map((t,i)=>
        <button key={i} className="taskPlot" onClick={t.open}>
          <span><small>{t.kind}</small>{t.name}</span><b>{t.count>t.total?'累計 '+t.count+' 人':t.count+' / '+t.total+' 人'}</b>
          <time>{t.date?t.date.slice(5).replace('-','/')+(t.time?' '+t.time+' 開始':' 截止'):'未設截止日'}</time>
          {t.total>0&&t.count<=t.total&&<Bar value={t.count} max={t.total}/>}
        </button>)}
      {!rows.length&&<p>目前沒有進行中的{kind==='全部'?'項目':kind}</p>}
    </div>
    <Pages name="活動與表單" page={index} count={pages} change={setPage}/>
  </section>
}

function TermProgress({data:d}:{data:Overview}){
  const fraction=ratio(d.done,d.total)
  const percent=Math.round(fraction*100)
  const display=percent===100&&d.done<d.total?'>99%':percent===0&&d.done>0?'<1%':percent+'%'
  return <section className="plot progressPlot">
    <div className="plotHead"><h2>學期課程進度</h2><button onClick={d.openTerm}>本期課表<ChevronRight size={16}/></button></div>
    <button className="termShortcut" onClick={d.upcoming.open}>近期課程 {d.upcoming.count} 堂 · {d.upcoming.next?'下一堂 '+d.upcoming.next.slice(5).replace('-','/'):'尚無安排'} <ChevronRight size={15} aria-hidden="true"/></button>
    <div className="progressBody">
      <div className="termRing">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="51"/>
          <circle cx="60" cy="60" r="51" pathLength="100" strokeDasharray={fraction*100+' 100'}/>
        </svg>
        <strong>{d.total?display:'—'}</strong><small>{d.total?'已完成':'尚未排課'}</small>
      </div>
      <dl>{[['已完成',d.done+' 堂'],['未結束',d.total-d.done+' 堂'],['已取消',d.cancelled+' 堂'],['已授課',hours(d.minutes)+' 小時']].map(([key,val])=>
        <div key={key}><dt>{key}</dt><dd>{val}</dd></div>)}</dl>
    </div>
    <small>依課表結束時間計算，取消課程不列入總堂數</small>
  </section>
}

function Monthly({months,today}:{months:Month[];today:string}){
  const years=[...new Set(months.map(m=>m.month.slice(0,4)))]
  const [year,setYear]=useState(()=>Math.max(0,years.indexOf(today.slice(0,4))))
  const visible=months.filter(m=>m.month.startsWith(years[year]))
  const peak=Math.max(1,...months.map(m=>m.total))
  return <section className="plot monthPlot">
    <div className="plotHead"><h2>每月課程</h2>
      {years.length>1?<div className="plotSwitch">{years.map((y,i)=><button key={y} aria-pressed={year===i} onClick={()=>setYear(i)}>{y}</button>)}</div>:
      <small>共 {months.reduce((sum,m)=>sum+m.total,0)} 堂</small>}
    </div>
    <div className="monthColumns">{visible.map(({month,total,done},i)=>
      <div key={month} className={today.startsWith(month)?'thisMonth':''} role="img"
        style={{'--height':total/peak*100+'%','--order':i} as CSSProperties}
        title={month+'，已完成 '+done+' / '+total+' 堂'} aria-label={month+'，共 '+total+' 堂，已完成 '+done+' 堂'}>
        <span><i style={{height:ratio(done,total)*100+'%'}}/></span><b>{total}</b>
        <small>{Number(month.slice(5))}</small>
      </div>)}</div>
    <div className="plotLegend"><span>已完成</span><span>未結束</span><small>月份 · 堂數</small></div>
  </section>
}

export function TermDashboard(d:Overview){
  const [panel,setPanel]=useState(0)
  const grid=usePlotMotion(panel,ratio(d.done,d.total))
  return <div className="termDashboard">
    <div className="termHeading">
      <div><h2>{d.term}</h2><span>{d.start.replaceAll('-','/')} – {d.end.replaceAll('-','/')}</span></div>
      <button onClick={d.edit}><Settings2 size={17} aria-hidden="true"/>學期設定</button>
    </div>
    <div className="metrics">{d.metrics.map(({title,value,note,open,attention},i)=>{
      const Icon=icons[i]
      return <button key={title} onClick={open} className={attention?'needsReview':undefined}>{title}<strong>{value}</strong><small>{note}</small><Icon size={20} aria-hidden="true"/></button>
    })}</div>
    <div className="termNav plotSwitch" role="group" aria-label="總覽圖表" style={{'--panel':panel} as CSSProperties}>
      {['日常追蹤','學期進度','班級師資'].map((name,i)=>
        <button key={name} aria-pressed={panel===i} onClick={()=>setPanel(i)}>{name}</button>)}
    </div>
    <div className="termGrid" data-panel={panel} ref={grid}>
      <Participation tasks={d.tasks}/>
      <section className="plot issuePlot">
        <div className="plotHead"><h2>本期排課提醒</h2><small>未結束課程</small></div>
        {d.issues.map(({label,count,open})=><button key={label} className="plotRow" disabled={!count} onClick={open}>
          <span>{label}</span><Bar value={count} max={d.total-d.done}/><b>{count} 堂 <ChevronRight size={15}/></b>
        </button>)}
      </section>
      <TermProgress data={d}/><Monthly months={d.months} today={d.today}/>
      <Comparison title="班級" items={d.groups} students={d.students} modes={['人數','進度']}/>
      <Comparison title="老師" items={d.teachers} modes={['堂數','已授時數']}/>
    </div>
  </div>
}
