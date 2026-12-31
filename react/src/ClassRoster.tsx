import {Dialog,mountDialog} from './Dialog'

type Member={name:string;group:string;me:boolean;absent:boolean;substitute?:string}
type Roster={title:string;scope:string;members:Member[];absent:number}

export function showClassRoster({title,scope,members,absent}:Roster){
  mountDialog(close=><Dialog className="rosterDialog memberDetail" title={title} close={close}>
    <div className="dayContent" tabIndex={0}>
      <div className="rosterHeader">
        <strong>{scope} · {members.length} 人</strong>
        <span>{absent?absent+' 人請假':'無人請假'}</span>
      </div>
      <ul className="classRoster">
        {members.map(({name,group,me,absent,substitute},index)=><li key={index}>
          <span className="rosterAvatar" aria-hidden="true">{Array.from(name)[0]}</span>
          <span className="rosterName">{name}{me&&'（我）'}{group!==scope&&<small>{group}</small>}
            {substitute&&<small className="rosterSubstitute">由 {substitute} 代上</small>}
          </span>
          {absent?<strong>已請假</strong>:<small>未請假</small>}
        </li>)}
      </ul>
    </div>
  </Dialog>)
}
