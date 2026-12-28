import {Choice} from './Choice'
import {useRef,useState} from 'react'
import {dismissDialog} from './dialogMotion'
import {Dialog} from './Dialog'
import {createPortal,flushSync} from 'react-dom'
import type {Playground} from './model'

export function PlayControls({scene,scenes,current,members,switchUser,restart,version}:Playground){
  const [opened,setOpened]=useState(false)
  const [notes,setNotes]=useState('')
  const versionButton=useRef<HTMLButtonElement>(null)
  function returnToDemo(){
    flushSync(()=>setNotes(''))
    versionButton.current?.focus()
  }
  const [user,selectUser]=useState(current)
  const [choice,selectScene]=useState(scene)
  const changing=choice.id!==scene.id
  const triggerLabel='Demo 體驗中心，目前情境為'+scene.label
  function open(){
    setNotes('')
    selectUser(current)
    selectScene(scene)
    setOpened(true)
  }
  function apply(){
    if(changing)return restart(choice.id,user)
    setOpened(false)
    if(user!==current)switchUser(user)
  }
  return <>
    <button id="playTrigger" type="button" aria-haspopup="dialog" aria-label={triggerLabel} title={triggerLabel} onClick={open}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M3 7h4m6 0h8M3 17h9m6 0h3"/><circle cx="10" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>
      </svg>
      Demo
    </button>
    {opened&&createPortal(<Dialog close={()=>setOpened(false)} className="playPanel"
      title={notes?<>版本資訊<span className="versionTag">{version.tag}</span></>:'Demo 體驗中心'}
      back={notes?{label:'返回 Demo 體驗中心',action:returnToDemo}:undefined}>
      {notes?<div dangerouslySetInnerHTML={{__html:notes}}/>:<>
      <label htmlFor="playScene">示範情境</label>
      <select id="playScene" value={choice.id} onChange={e=>{
        const next=scenes.find(s=>s.id===e.currentTarget.value)
        if(!next)return
        selectScene(next)
        if(!members(next).some(m=>m.user===user))selectUser('')
      }}>
        {[...new Set(scenes.map(s=>s.category))].map(category=>
          <optgroup key={category} label={category}>
            {scenes.filter(s=>s.category===category).map(s=>
              <option key={s.id} value={s.id}>{s.label}</option>)}
          </optgroup>)}
      </select>
      <div className="sceneInfo" aria-live="polite">
        <strong>台北時間 · {choice.date} 12:00</strong>
        <p>{choice.hint}</p>
        {choice.date.startsWith('2027')&&<small>時段與分班僅供示範。</small>}
      </div>
      <label htmlFor="playUser">檢視身分</label>
      <Choice id="playUser" label="檢視身分" value={user} search change={selectUser}
        options={[{value:'',label:'管理員'},...members(choice).map(m=>({value:m.user,label:m.label}))]}/>
      <p role="status">{changing?'切換情境會清空目前進度，並以所選身分開始。':'切換身分會保留操作。重新整理或關閉分頁後，資料與草稿都會清空。'}</p>
      <button className="btn" onClick={e=>changing||user!==current?apply():dismissDialog(e.currentTarget.closest('dialog'))}>{changing?'切換情境':user===current?'繼續體驗':user?'進入學員視角':'返回管理端'}</button>
      <div className="playActions">
        <button onClick={()=>restart(scene.id)}>重設體驗</button>
        <button onClick={()=>restart(null)}>結束體驗</button>
      </div>
      <button type="button" className="versionInfo versionEntry" ref={versionButton}
        onClick={()=>setNotes(version.read())} dangerouslySetInnerHTML={{__html:version.label()}}/>
      </>}
    </Dialog>,document.body)}
  </>
}
