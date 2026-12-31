'use client'
import {useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {ArrowLeft,ChevronDown,Plus,Sparkles,Wrench} from 'lucide-react'
import {gsap} from 'gsap'
import {motion} from 'motion/react'
import {ReducedMotionConfig,useMotionTokens,useShouldReduceMotion} from '@animate-ui/react/utils/motion'

const categories=[
  {label:'新增功能',tone:'new',Icon:Plus},
  {label:'體驗改善',tone:'better',Icon:Sparkles},
  {label:'問題修正',tone:'fix',Icon:Wrench}
]
type Update={category:string;title:string;text:string}
type Edition={tag:string;date:string;items:Update[];beta?:string}
type Release={tag:string;number:string;editions:Edition[]}

function VersionTag({release}: {release:Release}){
  return <span className="versionTag"><b className="releaseNumber">{release.number}</b>
    {release.editions[0].beta&&<b className="betaPill">Beta</b>}
  </span>
}

function Changes({edition}:{edition:Edition}){
  return <>{categories.map(({label,tone,Icon})=>{
    const items=edition.items.filter(item=>item.category===label)
    return items.length>0&&<section key={tone}>
      <h3 data-tone={tone}><Icon size={16} aria-hidden="true"/>{label}</h3>
      <ul>{items.map(({title,text},index)=><li key={index}>
        {title&&<strong>{title}</strong>}<p>{text}</p>
      </li>)}</ul>
    </section>
  })}</>
}

function ReleasePanel({id,open,children}:{id:string;open:boolean;children:ReactNode}){
  const {transition,blur}=useMotionTokens()
  const reduce=useShouldReduceMotion()
  // In reduced motion the selected edition must be laid out before the jump reads its position.
  if(reduce)return <div id={id} className="releasePanel" hidden={!open}>{children}</div>
  const closed={height:0,opacity:0,filter:blur.disclosure}
  return <motion.div className="releasePanel" id={id} aria-hidden={!open} inert={!open}
    initial={closed} animate={open?{height:'auto',opacity:1,filter:'blur(0px)',transitionEnd:{filter:'none'}}:closed}
    transition={transition.disclosure}>
    {children}
  </motion.div>
}

function EditionLabel({edition}:{edition:Edition}){
  return <>
    <span className="betaPill">Beta {edition.beta}</span>
    <span className="editionCount">{edition.items.length} 項更新</span>
  </>
}

function EarlierBeta({edition,expanded,toggle}:{edition:Edition;expanded:boolean;toggle:()=>void}){
  const id=useId()
  return <div className="betaEarlier">
    <button type="button" data-tag={edition.tag} aria-expanded={expanded} aria-controls={id} onClick={toggle}>
      <EditionLabel edition={edition}/>
      <time dateTime={edition.date}>{edition.date.replaceAll('-','.')}</time>
      <ChevronDown size={18} aria-hidden="true"/>
    </button>
    <ReleasePanel id={id} open={expanded}><Changes edition={edition}/></ReleasePanel>
  </div>
}

type ItemProps={release:Release;current:boolean;open:Set<string>;toggle:(tag:string)=>void}
function ReleaseItem({release,current,open,toggle}:ItemProps){
  const id=useId()
  const expanded=open.has(release.tag)
  const [latest,...earlier]=release.editions
  const preview=latest.items.slice(0,2).map(item=>item.title||item.text).join('、')
  const summary=preview+(latest.items.length>2?'等 '+latest.items.length+' 項更新':'')

  return <li className="releaseItem">
    <h2>
      <button type="button" data-tag={release.tag} aria-controls={id} aria-expanded={expanded} onClick={()=>toggle(release.tag)}>
        <VersionTag release={release}/>
        {current&&<span className="releaseLatest">最新版本</span>}
        <time dateTime={latest.date}>{latest.date.replaceAll('-','.')}</time>
        <ChevronDown size={20} aria-hidden="true"/>
        {!current&&<span className="releaseSummary">{summary}</span>}
      </button>
    </h2>
    <ReleasePanel id={id} open={expanded}>
      <div className="releaseBody">
        {latest.beta&&<div className="betaHeading"><EditionLabel edition={latest}/></div>}
        <Changes edition={latest}/>
        {earlier.map(edition=><EarlierBeta key={edition.tag} edition={edition}
          expanded={open.has(edition.tag)} toggle={()=>toggle(edition.tag)}/>)}
      </div>
    </ReleasePanel>
  </li>
}

type PageProps={releases:Release[];back:()=>void;preview:boolean}
function VersionPage({releases,back,preview}:PageProps){
  const list=useRef<HTMLOListElement>(null)
  const {transition}=useMotionTokens()
  const reduce=useShouldReduceMotion()
  const tags=releases.flatMap(release=>release.editions.map(edition=>edition.tag))
  const multiple=tags.length>1
  const [expanded,setExpanded]=useState(()=>new Set([releases[0].tag]))
  useLayoutEffect(()=>{
    const view=list.current!.parentElement!
    const stop=()=>gsap.killTweensOf(view,'scrollTop')
    view.addEventListener('wheel',stop)
    view.addEventListener('pointerdown',stop)
    view.addEventListener('keydown',stop)
    view.focus({preventScroll:true})
    return ()=>{
      view.removeEventListener('wheel',stop)
      view.removeEventListener('pointerdown',stop)
      view.removeEventListener('keydown',stop)
      stop()
    }
  },[])
  function toggle(tag:string){
    setExpanded(previous=>{
      const next=new Set(previous)
      if(next.has(tag)){
        next.delete(tag)
        releases.find(release=>release.tag===tag)?.editions.forEach(edition=>next.delete(edition.tag))
      }
      else next.add(tag)
      return next
    })
  }
  function jump(tag:string){
    const group=releases.find(item=>item.editions.some(edition=>edition.tag===tag))
    const heading=list.current?.querySelector<HTMLButtonElement>('button[data-tag="'+CSS.escape(tag)+'"]')
    if(!heading||!group)return
    flushSync(()=>setExpanded(previous=>new Set(previous).add(group.tag).add(tag)))
    heading.focus({preventScroll:true})
    const view=list.current!.parentElement!
    const bar=view.querySelector<HTMLElement>('.releaseBar')!
    const target=()=>Math.max(0,view.scrollTop+heading.getBoundingClientRect().top-bar.getBoundingClientRect().bottom-16)
    gsap.killTweensOf(view,'scrollTop')
    if(reduce)view.scrollTop=target()
    else gsap.to(view,{scrollTop:target(),ease:'power2.out',duration:transition.disclosure.duration,
      onComplete:()=>{if(heading===document.activeElement)view.scrollTop=target()}})
  }
  return <>
    <div className="releaseBar">
      <div className="releaseToolbar">
        <div className="releaseHeading">
          <button type="button" aria-label="返回上一頁" onClick={back}><ArrowLeft size={22} aria-hidden="true"/></button>
          <h1>版本資訊</h1>
          {preview&&<span className="releasePreview">示意資料</span>}
        </div>
        {multiple&&<div className="releaseTools">
          <div className="releasePicker">
            <select aria-label="跳至版本" value="" onChange={e=>jump(e.currentTarget.value)}>
              <option value="" disabled hidden>跳至版本</option>
              {releases.flatMap(({number,editions})=>editions.map(({tag,beta})=>
                <option key={tag} value={tag}>{number}{beta?' Beta '+beta:''}</option>))}
            </select>
            <ChevronDown aria-hidden="true" size={16}/>
          </div>
          <button type="button" aria-disabled={expanded.size===tags.length}
            onClick={()=>{if(expanded.size<tags.length)setExpanded(new Set(tags))}}>全部展開</button>
          <button type="button" aria-disabled={!expanded.size} onClick={()=>{if(expanded.size)setExpanded(new Set())}}>全部收合</button>
        </div>}
      </div>
    </div>
    <ol ref={list} className="releaseTimeline">{releases.map((release,index)=>
      <ReleaseItem key={release.tag} release={release} current={index===0}
        open={expanded} toggle={toggle}/>)}</ol>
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
  root.render(<ReducedMotionConfig><VersionPage releases={releases} back={back} preview={preview}/></ReducedMotionConfig>)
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
