import {useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import type {Playground} from './model'

export function PlayControls({scene,scenes,current,members,switchUser,restart}:Playground){
  const panel=useRef<HTMLDialogElement>(null)
  const [user,selectUser]=useState(current)
  const [choice,selectScene]=useState(scene)
  const changing=choice.id!==scene.id
  function open(){
    selectUser(current)
    selectScene(scene)
    panel.current?.showModal()
  }
  function apply(){
    if(changing)return restart(choice.id)
    panel.current?.close()
    if(user!==current)switchUser(user)
  }
  return <>
    <button id="playTrigger" type="button" aria-haspopup="dialog" onClick={open}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M3 7h4m6 0h8M3 17h9m6 0h3"/><circle cx="10" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>
      </svg>
      Demo<span> · {scene.label}</span>
    </button>
    {createPortal(<dialog ref={panel} className="playPanel" aria-labelledby="playTitle">
      <div className="flex">
        <h2 id="playTitle">Demo 體驗中心</h2>
        <button aria-label="關閉" onClick={()=>panel.current?.close()}>✕</button>
      </div>
      <label htmlFor="playUser">檢視身分</label>
      <select id="playUser" value={changing?'':user} disabled={changing} onChange={e=>selectUser(e.target.value)}>
        <option value="">管理員</option>
        {members.map(m=><option key={m.user} value={m.user}>{m.label}</option>)}
      </select>
      <fieldset>
        <legend>示範情境</legend>
        <div className="sceneChoices">
          {scenes.map(s=><button key={s.id} aria-pressed={s.id===choice.id} onClick={()=>selectScene(s)}>{s.label}</button>)}
        </div>
        <div className="sceneInfo">
          <strong>台北時間 · {choice.date} 12:00</strong>
          <p>{choice.hint}</p>
          {choice.date.startsWith('2027')&&<small>時段與班別配置僅供體驗，請以正式公告為準。</small>}
        </div>
      </fieldset>
      <p role="status">{changing?'切換情境會清空進度，並以管理員身分重新開始。':'切換身分會保留操作。重新整理或關閉分頁後，資料與草稿都會清空。'}</p>
      <button className="btn" onClick={apply}>{changing?'切換情境':user===current?'繼續體驗':user?'進入學員視角':'返回管理端'}</button>
      <div className="playActions">
        <button onClick={()=>restart(scene.id)}>重設體驗</button>
        <button onClick={()=>restart(null)}>結束體驗</button>
      </div>
    </dialog>,document.body)}
  </>
}
