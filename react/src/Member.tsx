import {useState} from 'react'
import type {Scope,Login,Home,Courses,Lesson} from './model'

function Badge({scope}:{scope:Scope}){
  return <span className={'scope tone'+scope.tone}>{scope.name}</span>
}
const weekday=(date:string)=>'日一二三四五六'[new Date(date).getUTCDay()]
const short=(date:string)=>date.slice(5).replace('-','/')

export function SignIn({art,hint,login}:Login){
  const [visible,reveal]=useState(false)
  const [error,report]=useState('')
  return <section className="boarding" aria-labelledby="clubTitle">
    <div className="vista">
      <div className="mast"><div className="wordmark"><i aria-hidden="true">♫</i> ASUSING</div>
        <h1 id="clubTitle">華碩歌唱社</h1></div>
      <Scene art={art}/>
    </div>
    <div className="access"><div className="accessInner">
      <h2>歡迎回來</h2><p>登入後查看你的課程與社團活動。</p>
      <form id="sign" method="post" onInput={()=>report('')} onSubmit={e=>{
        e.preventDefault()
        const data=new FormData(e.currentTarget)
        const message=login(String(data.get('user')).trim(),String(data.get('pass')))
        if(message)report(message)
      }}>
        <label htmlFor="loginUser">帳號</label>
        <input id="loginUser" name="user" required autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="請輸入帳號"/>
        <label htmlFor="loginPass">密碼</label>
        <div className="passwordBox">
          <input id="loginPass" name="pass" required type={visible?'text':'password'} autoComplete="current-password" placeholder="請輸入密碼" aria-describedby="signError"/>
          <button id="revealPass" type="button" aria-label={visible?'隱藏密碼':'顯示密碼'} aria-pressed={visible} onClick={()=>reveal(!visible)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3.5"/><path className="slash" d="M3 3L21 21"/></svg>
          </button>
        </div>
        <div id="signError" role="alert">{error}</div>
        <button type="submit" className="signSubmit">登入<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12H21M14 5L21 12L14 19"/></svg></button>
      </form>
      <div className="demoHint">示範版<span>{hint?'帳號與密碼皆為 '+hint:'請使用示範帳號'}</span></div>
    </div></div>
  </section>
}

// The SVG comes exclusively from the bundled illustration template.
function Scene({art}:{art:string}){
  return <div className="scene" dangerouslySetInnerHTML={{__html:art}}/>
}
export function Dashboard({art,name,scope,next,tasks,news,all}:Home){
  return <>
    <section className="hero welcome">
      <Scene art={art}/>
      <div className="greet"><h1>嗨，{name}！</h1><Badge scope={scope}/></div>
      {next?<><p>{next.absent?'已請假':next.live?'上課中':'下一堂課'}　{short(next.date)}（{weekday(next.date)}）19:00</p>
        <h3>{next.title}</h3><button className="btn" onClick={next.open}>查看課程</button></>:<p>目前沒有預定課程</p>}
    </section>
    {!!tasks.length&&<section className="tasks"><h2>待辦事項 <span>{tasks.length}</span></h2>
      {tasks.map((job,i)=><button key={i} className="job" onClick={job.action}>
        <strong>{job.title}</strong><time>{job.due&&short(job.due)+(job.label==='填寫歌曲'?' 活動日':' 截止')}</time><b>{job.label}</b>
      </button>)}
    </section>}
    {!!news.length&&<section className="updates"><div className="flex"><h2>最新公告</h2><button onClick={all}>查看全部</button></div>
      {news.map((item,i)=><button className="row" key={i} onClick={item.open}>
        <time>{item.date}</time><span className="tag">{item.category}</span><strong>{item.title}</strong>
      </button>)}
    </section>}
  </>
}
export function CourseList({user,group,lessons}:Courses){
  const upcoming=lessons.filter(c=>!c.past)
  function block(title:string,list:Lesson[]){
    return <section className="lessons"><h3>{title} <small>{list.length} 堂</small></h3>
      {!list.length&&<p>目前沒有{title}。</p>}
      {list.map(c=>{
        const near=c.date===upcoming[0]?.date
        return <button key={c.i} className={'lesson'+(near?' soon':'')} onClick={c.open} aria-haspopup="dialog">
          <span className="when">{c.date.replaceAll('-','/')}（{weekday(c.date)}）<small>19:00 – 21:00</small></span>
          <span className="subject"><span className="tagPair">
            <em className={'pill '+(c.type==='大班課'?'large':'small')}>{c.type}</em><Badge scope={c.scope}/>
          </span><strong>{c.title}</strong>{c.form&&<small className="formflag">{c.form}</small>}
            <small>{c.teacher} · {c.room} 音樂教室</small></span>
          <span className="progress">{c.absent&&'已請假 · '}{c.past?'已結束':c.live?'上課中':near?'最近一堂':'未開始'}　›</span>
        </button>
      })}
    </section>
  }
  return <><h2>我的課程</h2><div className="summary">{user}　·　{group&&group+' 及'}全社課程　共 {lessons.length} 堂</div>
    {block('近期課程',upcoming)}{block('歷史課程',lessons.filter(c=>c.past).reverse())}</>
}

