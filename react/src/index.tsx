import {mountPaginationDots} from './PaginationDots'
import {createRoot,type Root} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {gsap} from 'gsap'
import type {Screen} from './model'
import {Navigation,Profile,Page} from './Views'

const main=document.getElementById('app')!
const navigation=createRoot(document.getElementById('nav')!)
const profile=createRoot(document.getElementById('profile')!)
let content:Root|undefined

// Existing dialog and scheduling actions read the committed DOM synchronously.
function paint(screen:Screen){
  const {view}=screen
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
    profile.render(<Profile identity={screen.identity} admin={screen.admin}/>)
    content?.render(<Page view={view}/>)
  })
}
Object.assign(window,{gsap,studio:{paint,mountPaginationDots}})

