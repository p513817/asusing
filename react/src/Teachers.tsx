import {Dialog,mountDialog} from './Dialog'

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
type Assignment={id:string,title:string,type:string,when:string,open:()=>void}
function Assignments({items,close}:{items:Assignment[],close:()=>void}){
  return <div className="teacherAssignments">{items.map(item=>
    <button type="button" key={item.id} aria-haspopup="dialog" onClick={()=>{close();item.open()}}>
      <span>{item.type} · {item.title}</span><small>{item.when}</small>
      <span aria-hidden="true">›</span>
    </button>
  )}</div>
}
export function showTeachers(teachers:Teacher[],agenda?:{upcoming:Assignment[],past:Assignment[]}){
  mountDialog(close=><Dialog className="teacherDialog memberDetail" title="師資介紹" close={close}>
    <div className="dayContent" tabIndex={0}>
    {teachers.map(t=><Profile key={t.id} teacher={t}/>)}
    {agenda&&<>
      <h3>近期安排</h3>
      {agenda.upcoming.length?<Assignments items={agenda.upcoming} close={close}/>:<p>近期沒有安排。</p>}
      {agenda.past.length>0&&<details>
        <summary>過往安排（{agenda.past.length} 場）</summary>
        <Assignments items={agenda.past} close={close}/>
      </details>}
    </>}
    </div>
  </Dialog>)
}
