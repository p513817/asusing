import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'

export type Teacher={id:string,name:string,specialty:string,active:boolean,biography?:string,experience?:string,avatarPath?:string}
export type Directory={
  teachers:Teacher[]
  store:(teacher:Teacher)=>string|{teachers:Teacher[],id:string}
  edit:(index?:number)=>void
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
export function TeacherDirectory({teachers:list,edit,upcoming}:Directory){
  const [query,setQuery]=useState('')
  const [status,setStatus]=useState('')
  const visible=list.filter(t=>(!status||String(t.active)===status)&&(t.name+' '+t.specialty).toLowerCase().includes(query.toLowerCase().trim()))
  return <section className="card teacherManager">
    <div className="teacherHeading">
      <h3>老師名單（{list.length}）</h3>
      <button type="button" className="btn" onClick={()=>edit()}>＋ 新增老師</button>
    </div>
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
          <button type="button" aria-label={'編輯 '+t.name} onClick={()=>edit(list.indexOf(t))}>編輯</button>
        </div>
      })}

  </section>
}
