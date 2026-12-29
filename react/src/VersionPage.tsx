import {useId,useLayoutEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {ArrowLeft,ChevronDown,Plus,Sparkles,Wrench} from 'lucide-react'
import {gsap} from 'gsap'

const categories=[
  {label:'新增功能',tone:'new',Icon:Plus},
  {label:'體驗改善',tone:'better',Icon:Sparkles},
  {label:'問題修正',tone:'fix',Icon:Wrench}
]
type Update={category:string;title:string;text:string}
type Release={tag:string;date:string;items:Update[]}
const disclosure={duration:.35,ease:'power2.out'}

type ItemProps={release:Release;current:boolean;expanded:boolean;toggle:()=>void}
function ReleaseItem({release,current,expanded,toggle}:ItemProps){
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
        gsap.to(node,{...disclosure,height:open?'auto':0,opacity:open?1:0,overwrite:true,
          duration:media.matches?0:disclosure.duration})
      })
      gsap.set(node,{opacity:0})
    },node)
    motion.current=ctx
    return ()=>{motion.current=null;ctx.revert()}
  },[])
  useLayoutEffect(()=>{motion.current?.show(expanded)},[expanded])

  return <li className="releaseItem">
    <h2>
      <button type="button" aria-controls={id} aria-expanded={expanded} onClick={toggle}>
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

type PageProps={releases:Release[];back:()=>void;preview:boolean}
function VersionPage({releases,back,preview}:PageProps){
  const list=useRef<HTMLOListElement>(null)
  const motion=useRef<gsap.Context|null>(null)
  const multiple=releases.length>1
  const [expanded,setExpanded]=useState(()=>new Set([releases[0].tag]))
  useLayoutEffect(()=>{
    const view=list.current!.parentElement!
    const bar=view.querySelector<HTMLElement>('.releaseBar')!
    const ctx=gsap.context(self=>{
      self.add('jump',(heading:HTMLButtonElement)=>{
        const target=view.scrollTop+heading.getBoundingClientRect().top-bar.getBoundingClientRect().bottom-16
        gsap.to(view,{...disclosure,scrollTop:Math.max(0,target),overwrite:'auto',
          duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:disclosure.duration})
      })
    },view)
    motion.current=ctx
    const stop=()=>gsap.killTweensOf(view,'scrollTop')
    view.addEventListener('wheel',stop)
    view.addEventListener('pointerdown',stop)
    view.focus({preventScroll:true})
    return ()=>{
      view.removeEventListener('wheel',stop)
      view.removeEventListener('pointerdown',stop)
      motion.current=null
      ctx.revert()
    }
  },[])
  function toggle(tag:string){
    setExpanded(previous=>{
      const next=new Set(previous)
      if(next.has(tag))next.delete(tag)
      else next.add(tag)
      return next
    })
  }
  function jump(tag:string){
    const index=releases.findIndex(item=>item.tag===tag)
    const heading=list.current?.children[index]?.querySelector('button')
    if(!heading)return
    // Start expanding before scrolling so the last release can come fully into view.
    flushSync(()=>setExpanded(previous=>new Set(previous).add(tag)))
    heading.focus({preventScroll:true})
    motion.current?.jump(heading)
  }
  return <>
    <div className="releaseBar">
      <div className="releaseHeading">
        <button type="button" aria-label="返回上一頁" onClick={back}><ArrowLeft size={22} aria-hidden="true"/></button>
        <h1>版本資訊</h1>
        {preview?<span className="releasePreview">示意資料</span>:multiple&&<span>目前版本 <b>{releases[0].tag}</b></span>}
      </div>
      {multiple&&<div className="releaseTools">
        <div className="releasePicker">
          <select aria-label="跳至版本" value="" onChange={e=>jump(e.currentTarget.value)}>
            <option value="" disabled hidden>跳至版本</option>
            {releases.map(({tag})=><option key={tag} value={tag}>{tag}</option>)}
          </select>
          <ChevronDown aria-hidden="true" size={16}/>
        </div>
        <button type="button" aria-disabled={expanded.size===releases.length}
          onClick={()=>{if(expanded.size<releases.length)setExpanded(new Set(releases.map(item=>item.tag)))}}>全部展開</button>
        <button type="button" aria-disabled={!expanded.size} onClick={()=>{if(expanded.size)setExpanded(new Set())}}>全部收合</button>
      </div>}
    </div>
    <ol ref={list} className="releaseTimeline">{releases.map((release,index)=>
      <ReleaseItem key={release.tag} release={release} current={index===0}
        expanded={expanded.has(release.tag)} toggle={()=>toggle(release.tag)}/>)}</ol>
  </>
}

// Keep the original workspace mounted so edits, selections and scroll survive navigation.
export function showVersions(releases:Release[],back:()=>void,preview=false){
  const title=document.title
  const workspace=document.querySelectorAll<HTMLElement>('body > :is(header,aside,#app,.skipMain):not([inert])')
  workspace.forEach(node=>node.inert=true)
  const host=document.body.appendChild(document.createElement('div'))
  host.id='versionPage'
  host.tabIndex=-1
  host.setAttribute('role','main')
  host.setAttribute('aria-label','版本資訊')
  document.title='版本資訊 · ASUSING 華碩歌唱社'
  const root=createRoot(host)
  root.render(<VersionPage releases={releases} back={back} preview={preview}/>)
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
