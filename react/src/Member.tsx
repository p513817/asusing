import {useEffect,useRef,useState,type ReactNode} from 'react'
import {ChevronRight,Music} from 'lucide-react'
import type {Scope,Login,Home,Lesson,MemberActivity} from './model'

export function Badge({scope}:{scope:Scope}){
  return <span className={'scope tone'+scope.tone}>{scope.name}</span>
}
const short=(date:string)=>date.slice(5).replace('-','/')

function Blossom(){
  return <svg className="blossom" aria-hidden="true" viewBox="-12 -12 24 24">
    {[0,72,144,216,288].map(angle=><path key={angle} transform={`rotate(${angle})`} fill="currentColor" d="M0 1C-9-4-4-12-1.5-10L0-8.5 1.5-10C4-12 9-4 0 1"/>)}
    <circle r="2.5" fill="#fff7df"/>
  </svg>
}

export function SignIn({art,login,versionHtml}:Login){
  const [visible,reveal]=useState(false)
  const [error,report]=useState('')
  return <section className="boarding" aria-labelledby="clubTitle">
    <div className="vista">
      <div className="mast"><div className="wordmark"><i aria-hidden="true"><Music size="65%"/></i>
        <span aria-label="ASUSING" role="img">{Array.from('ASUSING',(letter,i)=>
          <span key={i} aria-hidden="true" style={{animationDelay:i*32+'ms'}}>{letter}</span>)}</span></div>
        <h1 id="clubTitle">華碩歌唱社</h1></div>
      <Scene art={art}/>
    </div>
    <div className="access"><div className="accessInner">
      <h2>歡迎回來<Blossom/></h2><p>登入後查看你的課程與社團活動。</p>
      <form id="sign" method="post" onInput={()=>report('')} onSubmit={e=>{
        e.preventDefault()
        const data=new FormData(e.currentTarget)
        const message=login(String(data.get('user')).trim(),String(data.get('pass')))
        if(message){
          report(message)
          const password=e.currentTarget.elements.namedItem('pass') as HTMLInputElement
          password.focus()
          password.select()
        }
      }}>
        <label htmlFor="loginUser">帳號</label>
        <input id="loginUser" enterKeyHint="next" onKeyDown={e=>{
          if(e.key==='Enter' && !e.nativeEvent.isComposing && e.currentTarget.value.trim()){
            e.preventDefault()
            document.getElementById('loginPass')?.focus()
          }
        }} name="user" required autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="請輸入帳號"/>
        <label htmlFor="loginPass">密碼</label>
        <div className="passwordBox">
          <input id="loginPass" enterKeyHint="go" name="pass" required type={visible?'text':'password'} autoComplete="current-password" placeholder="請輸入密碼" aria-describedby="signError"/>
          <button id="revealPass" type="button" aria-label={visible?'隱藏密碼':'顯示密碼'} aria-pressed={visible} onClick={()=>reveal(!visible)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3.5"/><path className="slash" d="M3 3L21 21"/></svg>
          </button>
        </div>
        <div id="signError" role="alert">{error}</div>
        <button type="submit" className="signSubmit">登入</button>
      </form>
      <a className="playEntry" href="?demo=play">免登入體驗 Demo <span aria-hidden="true">→</span></a>
      <p className="playNote">可切換管理員與學員，重新整理即重設。</p>
      <div dangerouslySetInnerHTML={{__html:versionHtml}}/>
    </div></div>
  </section>
}

// The SVG comes exclusively from the bundled illustration template.
function Scene({art}:{art:string}){
  return <div className="scene" dangerouslySetInnerHTML={{__html:art}}/>
}
function taskDate(date:string,today:string){
  const days=(Date.parse(date)-Date.parse(today))/86400000
  const reminder=days===0?'今天截止':days===1?'明天截止':'截止'
  return short(date)+' '+reminder
}
function useCardLight(enabled:boolean){
  const ref=useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    const card=ref.current
    if(!enabled||!card)return
    const media=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
    let frame=0,x=0,y=0
    const move=(event:PointerEvent)=>{
      if(event.pointerType==='touch')return
      x=event.clientX
      y=event.clientY
      if(!frame)frame=requestAnimationFrame(()=>{
        frame=0
        const rect=card.getBoundingClientRect()
        card.style.setProperty('--light-x',x-rect.left+'px')
        card.style.setProperty('--light-y',y-rect.top+'px')
      })
    }
    function stop(){
      cancelAnimationFrame(frame)
      frame=0
      card?.removeEventListener('pointermove',move)
    }
    function sync(){
      stop()
      if(media.matches)card?.addEventListener('pointermove',move)
    }
    sync()
    media.addEventListener('change',sync)
    return ()=>{stop();media.removeEventListener('change',sync)}
  },[enabled])
  return ref
}

export function Dashboard({next,today,name,reminder,tasks,news,all}:Home){
  const light=useCardLight(!!next)
  return <>
    <h1 className="homeGreeting">嗨，{name}！<Blossom/></h1>
    <section className="flowSummary" aria-label="最近課程">
      {next?<button ref={light} className="nextLesson" type="button" onClick={next.open}>
        <svg aria-hidden="true" className="waves" width="150" height="66">
          <defs>
            <pattern id="clubWaves" width="36" height="18" patternUnits="userSpaceOnUse">
              {[0,18,36].map(x=><g key={x} transform={`translate(${x} ${x===18?18:9})`} fill="none" stroke="currentColor">
                {[5,9,13,17].map(r=><path key={r} d={`M${-r} 0a${r} ${r} 0 0 1 ${r*2} 0`}/>)}
              </g>)}
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#clubWaves)"/>
        </svg>
        <span>最近課程 · {short(next.date)} · {reminder}</span>
        <strong>{next.title}</strong><span>{next.detail}</span>
      </button>:<span>最近課程<strong>尚未排課</strong></span>}
    </section>
    {!tasks.length&&<p id="taskSummary" tabIndex={-1} className="quiet">目前沒有待辦事項。</p>}
    {!!tasks.length&&<section className="tasks"><h2 id="taskSummary" tabIndex={-1}>待辦事項 <span>{tasks.length}</span></h2>
      {tasks.map(job=>job.details?<div className="job signupJob" key={job.id}>
        <button type="button" className="jobDetails" onClick={job.details} aria-haspopup="dialog">
          <strong>{job.title} <ChevronRight size={15} aria-hidden="true"/></strong>
          <time dateTime={job.due+'T'+job.start}>{short(job.due)} {job.start} 開始</time>
        </button>
        <button type="button" className="joinEvent" data-task={job.id} onClick={e=>{
          job.action()
          if(e.detail===0&&!e.currentTarget.isConnected&&!document.querySelector('dialog[open]'))document.getElementById('taskSummary')?.focus()
        }} aria-label={'參加活動 '+job.title+' '+job.due+' '+job.start}><b>{job.label}</b></button>
      </div>:<button key={job.id} className="job" data-task={job.id} onClick={job.action}>
        <strong>{job.title}</strong><time>{job.due&&taskDate(job.due,today)}</time><b>{job.label}</b>
      </button>)}
    </section>}
    {!!news.length&&<section className="updates"><div className="flex"><h2>最新公告</h2>{all&&<button onClick={all}>查看全部</button>}</div>
      {news.map((item,i)=><button className="row" key={i} onClick={item.open}>
        <time>{item.date}</time><span className="tag">{item.category}</span><strong>{item.unread&&<span className="unreadDot" aria-label="未讀">● </span>}{item.title}</strong>
      </button>)}
    </section>}
  </>
}
function Card({title,scope,caption,variant='solo',className='',art,children}:{title:string;scope:Scope;caption:ReactNode;variant?:string;className?:string;art?:string;children:ReactNode}){
  return <article className={className}>
    <div className={'poster '+variant}>
      {art?<span className="cardArt" dangerouslySetInnerHTML={{__html:art}}/>:null}
      <h2><span className="cardTitle">{title}</span></h2>
      <div><Badge scope={scope}/>{caption}</div>
    </div>
    {children}
  </article>
}
function CardAction({label,open,children}:{label:string;open:()=>void;children:ReactNode}){
  return <>
    <div className="cardFooter">
      <span className="cardStage">{children}</span>
      <span className="cardArrow" aria-hidden="true">›</span>
    </div>
    <button type="button" className="cardOpen" aria-label={label} aria-haspopup="dialog" onClick={open}/>
  </>
}
export function ScheduleStatus({text}:{text:string}){
  if(!text)return null
  const tone=text==='暫定'?'pending':text==='已請假'?'leave':
    ['開放報名','待投票','待填寫','待填表單','填寫表單'].includes(text)?'action':
    ['已報名','上課中','進行中'].includes(text)?'active':'quiet'
  return <span className={'scheduleStatus '+tone}>
    {text==='已報名'&&<svg className="enrolledCheck" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2.5 8.5 6 12 13.5 4" pathLength="1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>}{text}
  </span>
}
export function ScheduleCard({item}:{item:Lesson|MemberActivity}){
  if(!item.open)return null
  const lesson='scheduleRows' in item
  const type=lesson?item.type:item.caption
  const label=lesson?'查看課程：'+item.title:item.title+'，'+item.status
  return <Card title={item.title} scope={item.scope}
    className={'scheduleCard'+(!lesson&&item.joined?' isEnrolled':'')}
    caption={<em className={'pill '+(type==='大班課'?'large':'small')}>{type}</em>}>
    <div className="gigInfo">
      {lesson?<dl className="detailMeta" dangerouslySetInnerHTML={{__html:item.scheduleRows}}/>:
        <div className="activityMeta" dangerouslySetInnerHTML={{__html:item.info}}/>}
      {lesson&&item.form&&<ScheduleStatus text={item.form}/>}
    </div>
    <CardAction label={label} open={item.open}>
      {lesson?<>{item.tentative&&<ScheduleStatus text="暫定"/>}{item.absent&&<ScheduleStatus text="已請假"/>}
        {item.live?'上課中':'最近一堂'}</>:<ScheduleStatus text={item.status}/>}
    </CardAction>
  </Card>
}
