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
export function showTeachers(teachers:Teacher[],agenda?:string[]){
  mountDialog(close=><Dialog className="teacherDialog memberDetail" title="師資介紹" close={close}>
    <div className="dayContent" tabIndex={0}>
    {teachers.map(t=><Profile key={t.id} teacher={t}/>)}
    {agenda&&<><h3>近期安排</h3>{agenda.length?agenda.map((entry,i)=><p key={i}>{entry}</p>):<p>目前沒有排程。</p>}</>}
    </div>
  </Dialog>)
}
