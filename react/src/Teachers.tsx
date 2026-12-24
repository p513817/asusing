import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'

export type Teacher={id:string,name:string,specialty:string,active:boolean,biography?:string,experience?:string,avatarPath?:string}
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
