import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'

export type Teacher={id:string,name:string,specialty:string,active:boolean,biography?:string,experience?:string,avatarPath?:string}
export type Directory={
  teachers:Teacher[]
  store:(teacher:Teacher)=>string|{teachers:Teacher[],id:string}
  upcoming?:(id:string)=>string[]
}
export const blankTeacher:Teacher={id:'',name:'',specialty:'',active:true}
function Avatar({name}:{name:string}){
  return <span aria-hidden="true" className="teacherAvatar">{Array.from(name)[0]}</span>
}
function Profile({teacher:t}:{teacher:Teacher}){
  return <article className="teacherBio">
    <div><Avatar name={t.name}/><h3>{t.name}</h3></div>
    {t.specialty&&<strong>{t.specialty}</strong>}
    {t.biography&&<p>{t.biography}</p>}
    {t.experience&&<><h4>教學與演出經歷</h4><p>{t.experience}</p></>}
  </article>
}
export function showTeachers(teachers:Teacher[],agenda?:string[]){
  const dialog=document.createElement('dialog')
  dialog.className='teacherDialog memberDetail'
  dialog.setAttribute('aria-label','師資介紹')
  document.body.appendChild(dialog)
  const root=createRoot(dialog)
  dialog.onclose=()=>{root.unmount();dialog.remove()}
  flushSync(()=>root.render(<>
    <div className="flex"><h2>師資介紹</h2><button aria-label="關閉" onClick={()=>dialog.close()}>✕</button></div>
    <div className="dayContent" tabIndex={0}>
    {teachers.map(t=><Profile key={t.id} teacher={t}/>)}
    {agenda&&<><h3>近期安排</h3>{agenda.length?agenda.map((entry,i)=><p key={i}>{entry}</p>):<p>目前沒有排程。</p>}</>}
    </div>
  </>))
  dialog.showModal()
}
export function TeacherDirectory({teachers,store,upcoming}:Directory){
  const [list,setList]=useState(teachers)
  const [editing,setEditing]=useState<Teacher|null>(null)
  const [query,setQuery]=useState('')
  const [status,setStatus]=useState('')
  const [message,setMessage]=useState('')
  const visible=list.filter(t=>(!status||String(t.active)===status)&&(t.name+' '+t.specialty).toLowerCase().includes(query.toLowerCase().trim()))
  function begin(item:Teacher|null){setEditing(item);setMessage('')}
  return <section className="card teacherManager">
    <div className="teacherHeading">
      <h3>{editing?editing.id?'編輯老師':'新增老師':'老師名單（'+list.length+'）'}</h3>
      {!editing&&<button type="button" className="btn" onClick={()=>begin(blankTeacher)}>＋ 新增老師</button>}
    </div>
    {editing?<form onSubmit={event=>{
      event.preventDefault()
      const result=store(editing)
      if(typeof result==='string'){setMessage(result);return}
      setList(result.teachers);setEditing(null);setQuery('');setStatus('');setMessage('已儲存老師資料。')
    }}>
      <label>老師姓名<input autoFocus required maxLength={32} value={editing.name} onChange={e=>setEditing({...editing,name:e.target.value})}/></label>
      <label>專長（選填）<input maxLength={60} value={editing.specialty} onChange={e=>setEditing({...editing,specialty:e.target.value})}/></label>
      <label>個人簡介<textarea rows={3} maxLength={600} value={editing.biography||''} onChange={e=>setEditing({...editing,biography:e.target.value})}/></label>
      <label>教學與演出經歷<textarea rows={4} maxLength={1000} value={editing.experience||''} onChange={e=>setEditing({...editing,experience:e.target.value})}/></label>
      <label className="teacherChoice"><input type="checkbox" checked={editing.active} onChange={e=>setEditing({...editing,active:e.target.checked})}/>啟用</label>
      <small>停用後，既有課程和活動仍保留老師姓名。</small>
      <div className="actions"><button type="button" onClick={()=>begin(null)}>取消</button><button className="btn">儲存老師</button></div>
    </form>:<>
      <div className="teacherFilters">
        <input type="search" aria-label="搜尋姓名或專長" placeholder="搜尋姓名或專長" value={query} onChange={e=>setQuery(e.target.value)}/>
        <select aria-label="老師狀態" value={status} onChange={e=>setStatus(e.target.value)}>
          <option value="">全部</option><option value="true">啟用中</option><option value="false">已停用</option>
        </select>
      </div>
      {!visible.length&&<p>{list.length?'找不到符合條件的老師。':'新增第一位老師後，即可在課程與活動中指派。'}</p>}
      {visible.map(t=>{
        const agenda=upcoming?.(t.id)||[]
        return <div className="teacherRow" key={t.id}>
          <button className="teacherSummary" onClick={()=>showTeachers([t],agenda)}>
            <Avatar name={t.name}/><span><strong>{t.name}</strong>{!t.active&&'（已停用）'}<small>{t.specialty}</small><small>近期 {agenda.length} 場</small></span>
          </button>
          <button type="button" aria-label={'編輯 '+t.name} onClick={()=>begin(t)}>編輯</button>
        </div>
      })}
    </>}
    <div role="status">{message}</div>
  </section>
}
