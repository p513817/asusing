import {Choice} from './Choice'
import {useState} from 'react'
import {Dialog} from './Dialog'
import {createPortal} from 'react-dom'
import type {Playground} from './model'

export function PlayControls({scene,scenes,current,members,switchUser,restart}:Playground){
  const [opened,setOpened]=useState(false)
  const [user,selectUser]=useState(current)
  const [choice,selectScene]=useState(scene)
  const changing=choice.id!==scene.id
  function open(){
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
    <button id="playTrigger" type="button" aria-haspopup="dialog" onClick={open}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M3 7h4m6 0h8M3 17h9m6 0h3"/><circle cx="10" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>
      </svg>
      Demo<span> · {scene.label}</span>
    </button>
    {opened&&createPortal(<Dialog close={()=>setOpened(false)} className="playPanel" title="Demo 體驗中心">
      <fieldset>
        <legend>示範情境</legend>
        {[...new Set(scenes.map(s=>s.category))].map(category=><div key={category} role="group" aria-label={category}>
          <div className="sceneCategory">{category}</div>
          <div className="sceneChoices">
            {scenes.filter(s=>s.category===category).map(s=><button key={s.id} aria-pressed={s.id===choice.id} onClick={()=>{
              selectScene(s)
              if(!members(s).some(m=>m.user===user))selectUser('')
            }}>{s.label}</button>)}
          </div>
        </div>)}
        <div className="sceneInfo" aria-live="polite">
          <strong>台北時間 · {choice.date} 12:00</strong>
          <p>{choice.hint}</p>
          {choice.date.startsWith('2027')&&<small>時段與分班僅供示範。</small>}
        </div>
      </fieldset>
      <label htmlFor="playUser">檢視身分</label>
      <Choice id="playUser" label="檢視身分" value={user} search change={selectUser}
        options={[{value:'',label:'管理員'},...members(choice).map(m=>({value:m.user,label:m.label}))]}/>
      <p role="status">{changing?'切換情境會清空目前進度，並以所選身分開始。':'切換身分會保留操作。重新整理或關閉分頁後，資料與草稿都會清空。'}</p>
      <button className="btn" onClick={apply}>{changing?'切換情境':user===current?'繼續體驗':user?'進入學員視角':'返回管理端'}</button>
      <div className="playActions">
        <button onClick={()=>restart(scene.id)}>重設體驗</button>
        <button onClick={()=>restart(null)}>結束體驗</button>
      </div>
    </Dialog>,document.body)}
  </>
}
