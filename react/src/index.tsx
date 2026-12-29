import './DatePicker'
import {enterDialog,dismissDialog,resetDialogMotion} from './dialogMotion'
// Native dialogs may mark automatic focus and restored focus as keyboard focus on iOS.
document.addEventListener('pointerdown',event=>{
  document.documentElement.toggleAttribute('data-touch',event.pointerType==='touch')
},true)
document.addEventListener('keydown',()=>document.documentElement.removeAttribute('data-touch'),true)
import {AdminDataTable,sheetModel,gridActions,type Sheet} from './AdminDataTable'
import {AdminPage} from './AdminPage'
import {showCourseFiles,downloadCourses} from './CourseFiles'
import {Notices,showNotice} from './Notice'
import {LessonSections,type Section} from './LessonSections'
import {showTeachers} from './Teachers'
import {showDeletion} from './DeletionDialog'
import {bounceQuestionType,showFormResults} from './FormResults'
import {mountPaginationDots} from './PaginationDots'
import {createRoot,type Root} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {gsap} from 'gsap'
import type {Screen} from './model'
import {PlayControls} from './PlayControls'
import {showVersions} from './VersionPage'
import {SchedulePanel,confirmAction,confirmConflicts,type ScheduleProps} from './SchedulePanel'
import {Navigation,Profile,Page} from './Views'

const main=document.getElementById('app')!
const navigation=createRoot(document.getElementById('nav')!)
const adminPage=createRoot(document.getElementById('adminPage')!)
const play=createRoot(document.getElementById('playHost')!)
const profile=createRoot(document.getElementById('profile')!)
let content:Root|undefined

// Existing dialog and scheduling actions read the committed DOM synchronously.
const panels=new Map<HTMLElement,Root>()
function mountPanel(host:HTMLElement,panel:React.ReactNode){
  panels.get(host)?.unmount()
  const root=createRoot(host)
  panels.set(host,root)
  flushSync(()=>root.render(panel))
}
function mountGrid(host:HTMLElement|null,spec:Sheet|null){
  for(const [node,root] of panels){
    if(!node.isConnected&&node.id==='adminTable'){root.unmount();panels.delete(node)}
  }
  if(host&&spec)mountPanel(host,<AdminDataTable grid={sheetModel(spec)}/>)
}
function mountSchedule(host:HTMLElement,props:ScheduleProps){
  mountPanel(host,<SchedulePanel {...props}/>)
}
function mountSections(host:HTMLElement,initial:Section[]){
  mountPanel(host,<LessonSections initial={initial}/>)
}
function paint(screen:Screen,retained:HTMLElement[]=[]){
  for(const [host,root] of panels){
    if(retained.some(node=>node?.contains(host)))continue
    root.unmount()
    panels.delete(host)
  }
  const {view,header}=screen
  const section=screen.links.find(link=>link.active)?.label
  const title=view.kind==='login'?'登入':header?.title||section||'社團管理'
  if(main.getAttribute('aria-label')!==title){
    main.setAttribute('aria-label',title)
    document.title=title+' · ASUSING 華碩歌唱社'
  }
  if(view.kind==='admin'){
    content?.unmount()
    content=undefined
    main.innerHTML=view.html
  }else if(!content){
    main.replaceChildren()
    content=createRoot(main)
  }
  flushSync(()=>{
    navigation.render(<Navigation {...screen}/>)
    adminPage.render(header?<AdminPage key={header.title} {...header}/>:null)
    play.render(screen.play&&<PlayControls {...screen.play}/>)
    profile.render(<Profile identity={screen.identity} admin={screen.admin}/>)
    content?.render(<Page view={view}/>)
  })
}
createRoot(document.body.appendChild(document.createElement("div"))).render(<Notices/>)
Object.assign(window,{gsap,studio:{showVersions,enterDialog,dismissDialog,resetDialogMotion,mountGrid,gridActions,confirmAction,showNotice,paint,mountPaginationDots,mountSchedule,mountSections,showTeachers,showDeletion,bounceQuestionType,showFormResults,confirmConflicts,showCourseFiles,downloadCourses}})

