import {useId,useLayoutEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowLeft,ChevronDown,Plus,Sparkles,Wrench} from 'lucide-react'
import {gsap} from 'gsap'

const categories=[
  {label:'新增功能',tone:'new',Icon:Plus},
  {label:'體驗改善',tone:'better',Icon:Sparkles},
  {label:'問題修正',tone:'fix',Icon:Wrench}
]
type Update={category:string;title:string;text:string}
type Release={tag:string;date:string;items:Update[]}

function ReleaseItem({release,current}:{release:Release;current:boolean}){
  const [expanded,setExpanded]=useState(current)
  const id=useId()
  const preview=release.items.slice(0,2).map(item=>item.title||item.text).join('、')
  const summary=preview+(release.items.length>2?'等 '+release.items.length+' 項更新':'')
  const panel=useRef<HTMLDivElement>(null)
  const motion=useRef<gsap.Context|null>(null)
  useLayoutEffect(()=>{
    const node=panel.current!
    const media=window.matchMedia('(prefers-reduced-motion: reduce)')
    const ctx=gsap.context(self=>{
      self.add('show',(open:boolean)=>{
        if(!open&&!node.style.height&&!gsap.isTweening(node))return
        gsap.to(node,{height:open?'auto':0,opacity:open?1:0,duration:media.matches?0:0.35,
          ease:'power2.out',overwrite:true})
      })
      gsap.set(node,{opacity:0})
    },node)
    motion.current=ctx
    return ()=>{motion.current=null;ctx.revert()}
  },[current])
  useLayoutEffect(()=>{motion.current?.show(expanded)},[expanded])

  return <li className="releaseItem">
    <h2>
      <button type="button" aria-controls={id} aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>
        <span className="releaseNumber">{release.tag}</span>
        {current&&<span className="releaseLatest">最新版本</span>}
        <time dateTime={release.date}>{release.date.replaceAll('-','.')}</time>
        <ChevronDown size={20} aria-hidden="true"/>
        {!current&&<span className="releaseSummary">{summary}</span>}
      </button>
    </h2>
    <div ref={panel} id={id} className="releaseBody" aria-hidden={!expanded}>
      {categories.map(({label,tone,Icon})=>{
        const items=release.items.filter(item=>item.category===label)
        return items.length>0&&<section key={tone}>
          <h3 data-tone={tone}><Icon size={16} aria-hidden="true"/>{label}</h3>
          <ul>{items.map(({title,text},index)=><li key={index}>
            {title&&<strong>{title}</strong>}<p>{text}</p>
          </li>)}</ul>
        </section>
      })}
    </div>
  </li>
}

function VersionPage({releases,back}:{releases:Release[];back:()=>void}){
  const button=useRef<HTMLButtonElement>(null)
  useLayoutEffect(()=>{button.current?.focus({preventScroll:true})},[])
  return <>
    <div className="releaseBar"><div>
      <button type="button" ref={button} aria-label="返回上一頁" onClick={back}><ArrowLeft size={22} aria-hidden="true"/></button>
      <h1>版本資訊</h1>
      <span>目前版本 <b>{releases[0].tag}</b></span>
    </div></div>
    <ol className="releaseTimeline">{releases.map((release,index)=>
      <ReleaseItem key={release.tag} release={release} current={index===0}/>)}</ol>
  </>
}

// Keep the original workspace mounted so edits, selections and scroll survive navigation.
export function showVersions(releases:Release[],back:()=>void){
  const title=document.title
  const workspace=document.querySelectorAll<HTMLElement>('body > :is(header,aside,#app,.skipMain):not([inert])')
  workspace.forEach(node=>node.inert=true)
  const host=document.body.appendChild(document.createElement('div'))
  host.id='versionPage'
  host.setAttribute('role','main')
  host.setAttribute('aria-label','版本資訊')
  document.title='版本資訊 · ASUSING 華碩歌唱社'
  const root=createRoot(host)
  root.render(<VersionPage releases={releases} back={back}/>)
  function keydown(event:KeyboardEvent){
    if(event.key==='Escape'&&!event.repeat)back()
  }
  window.addEventListener('keydown',keydown)
  return ()=>{
    window.removeEventListener('keydown',keydown)
    root.unmount()
    host.remove()
    document.title=title
    workspace.forEach(node=>node.inert=false)
  }
}
