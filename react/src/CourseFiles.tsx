import {useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {Check,Download,FileSpreadsheet,Upload} from 'lucide-react'
import {downloadCourses,readCourses,type CourseRecord} from './courseWorkbook'
import type {Slot} from './services/scheduleConflictService'

type CourseList={
  lessons:{line:number;slot:Slot;group:string;teachers:string[];kind:string;tentative:boolean;code:string;links:[string,string][]}[]
  skipped:string[]
}
type Preview={
  added:string[];warnings:string[]
  publish:(approveConflicts:boolean)=>string|undefined
}
type Group={id:string;label:string}
type Choice={key:string;name:string;lines:number[];titles:string[];selected:string}
type Review=CourseList&({publish?:never}|Preview)&{
  errors:string[];teacherErrors:string[]
  corrections:(Choice&{ambiguous:boolean})[]
  teacherChoices:Choice[]
  changeGroup:(key:string,id:string)=>Review
  changeTeacher:(key:string,id:string)=>Review
}
export type CourseImport={
  kind:'courseFiles';close:()=>void
  groups:Group[];teachers:{id:string;name:string}[];range:{start:string;end:string}
  preview:(records:CourseRecord[])=>Review
}
function Messages({items}:{items:string[]}){
  return <ul>{items.map((message,i)=><li key={i}>{message}</li>)}</ul>
}
function ChoiceField({item,prompt,children,onSelect}:{
  item:Choice;prompt:string;children:ReactNode;onSelect:(id:string)=>void
}){
  const id=useId()
  const {lines,titles}=item
  const sample=titles.slice(0,2).filter(Boolean).map(title=>title.length>18?title.slice(0,18)+'…':title).join('、')
  const hint='影響 '+lines.length+' 堂'+(sample?' · '+sample:'')+(lines.length>2?' 等':'')
  return <div className="fileChoice">
    <label htmlFor={id}>{prompt}</label>
    {lines.length>2?<details>
      <summary id={id+'-hint'}>{hint}</summary>
      <Messages items={lines.map((line,i)=>'第 '+line+' 列 · '+titles[i])}/>
    </details>:<span className="fileHint" id={id+'-hint'}>{hint}</span>}
    <select id={id} value={item.selected} aria-describedby={id+'-hint'} onChange={e=>onSelect(e.target.value)}>
      {children}
    </select>
  </div>
}
function groupPrompt({lines,name,ambiguous,selected}:Choice&{ambiguous:boolean}){
  const prefix=lines.length<=3?'第 '+lines.join('、')+' 列，':''
  if(!name)return prefix+(selected?'群組未填':'群組留空，請確認開放對象')
  if(selected)return prefix+'原群組「'+name+'」'
  return prefix+(ambiguous?'群組「'+name+'」有多個對應':'找不到群組「'+name+'」')
}
function ConflictList({items,confirmed}:{items:string[];confirmed:boolean}){
  const [page,setPage]=useState(0)
  const summary=useRef<HTMLElement>(null)
  useLayoutEffect(()=>{setPage(0)},[items])
  const size=10
  const start=page*size
  function goTo(next:number){
    setPage(next)
    summary.current?.focus()
    summary.current?.scrollIntoView({block:'start'})
  }
  return <details className="fileWarnings" data-confirmed={confirmed}>
    <summary ref={summary}>{confirmed?'已確認排程衝突':'排程衝突'}（{items.length.toLocaleString('zh-TW')} 筆）</summary>
    <Messages items={items.slice(start,start+size)}/>
    {items.length>size&&<div className="filePages">
      <button disabled={!page} onClick={()=>goTo(page-1)}>上一頁</button>
      <span>{page+1} / {Math.ceil(items.length/size)}</span>
      <button disabled={start+size>=items.length} onClick={()=>goTo(page+1)}>下一頁</button>
    </div>}
  </details>
}
const steps=['選擇檔案','確認課程','確認老師','確認匯入']
type StepState='waiting'|'warning'|'done'
const stateLabels={waiting:'尚未檢查',warning:'待處理',done:'檢查通過'}
function ImportSteps({step,states,limit,go}:{
  step:number;states:StepState[];limit:number;go:(index:number)=>void
}){
  return <div className="importSteps" role="group" aria-label="匯入進度">
    {steps.map((label,i)=>{
      const state=states[i]
      return <button key={label} data-state={state} disabled={i>limit}
        aria-current={step===i?'step':undefined} aria-label={label+'，'+stateLabels[state]}
        onClick={()=>go(i)}>
        <span aria-hidden="true">{state==='done'?<Check size={17} strokeWidth={3}/>:state==='warning'?'!':i+1}</span>
        {label}
      </button>
    })}
  </div>
}

function needsCourse(review:Review){
  return review.errors.length>0||review.corrections.some(item=>!item.selected)
}
function needsTeacher(review:Review){
  return review.teacherErrors.length>0||review.teacherChoices.some(item=>!item.selected)
}
function firstStep(review:Review){
  if(needsCourse(review))return 1
  if(needsTeacher(review))return 2
  return 3
}
function LessonRows({lessons}:{lessons:CourseList['lessons']}){
  return <>{lessons.map(({line,slot,group,teachers,kind,tentative,code,links})=>
          <div className="courseFileRow" key={line}>
            <span>第 {line} 列</span><div><strong>{slot.title}</strong>
              <div className="fileWhen"><span>{slot.date}</span><span>{slot.from}–{slot.to}</span>
                {tentative&&<span className="fileTentative">暫定</span>}</div>
              <div className="fileMeta"><span>{group}</span><span>{kind}</span>
                <span>{teachers.join('、')||'未指定老師'}</span><span>{slot.place||'地點待定'}</span></div>
              {links.length>0&&<details className="fileResources">
                <summary>{code} · 課程資源（{links.length} 筆）</summary>
                <ul>{links.map(([name,url],i)=><li key={i}><b>{name}</b><span>{url}</span></li>)}</ul>
              </details>}
            </div>
          </div>)}
  </>
}
export function CourseFiles({groups,teachers,range,preview,close}:CourseImport){
  const input=useRef<HTMLInputElement>(null)
  const report=useRef<HTMLDivElement>(null)
  const heading=useRef<HTMLHeadingElement>(null)
  useLayoutEffect(()=>{heading.current?.focus({preventScroll:true})},[])
  const [step,setStep]=useState(0)
  const [review,setReview]=useState<Review>()
  const batch=review?.publish?review:undefined
  const resourceCount=batch?.lessons.reduce((sum,lesson)=>sum+lesson.links.length,0)??0
  const [busy,setBusy]=useState('')
  const [failure,setFailure]=useState('')
  const [conflicts,setConflicts]=useState(false)
  const [name,setName]=useState('')
  const [ignoredSheets,setIgnoredSheets]=useState<string[]>([])
  const limit=review?firstStep(review):0
  const pending=review?.corrections.filter(item=>!item.selected).length??0
  const pendingTeachers=review?.teacherChoices.filter(item=>!item.selected).length??0
  const waitingConflict=!!batch?.warnings.length&&!conflicts
  const errors=failure?[failure]:step===1&&review&&needsCourse(review)?[...review.errors,...review.teacherErrors]:
    step===2&&review?review.teacherErrors:[]
  const states:StepState[]=[
    review?'done':failure&&name?'warning':'waiting',
    !review?'waiting':needsCourse(review)?'warning':'done',
    !review?'waiting':needsTeacher(review)?'warning':limit<2?'waiting':'done',
    !batch?'waiting':waitingConflict||!batch.lessons.length||failure&&step===3?'warning':'done'
  ]
  const blocked=!batch?.lessons.length||waitingConflict
  useLayoutEffect(()=>{
    const node=report.current
    if(!node||busy||(!name&&!failure)||node.querySelector('select:focus'))return
    node.scrollTop=0
    const target=node.querySelector<HTMLElement>('.fileErrors,select')||heading.current||node
    target.focus({preventScroll:true})
    if(target.classList.contains('fileErrors'))target.scrollIntoView({block:'nearest'})
  },[step,busy,failure,review,name])
  function go(index:number){
    if(index<0||index>limit||index===step||busy)return
    setFailure('')
    setStep(index)
  }
  function actionText(){
    if(step===1){
      if(review?.errors.length)return '請修正檔案'
      if(pending)return '還有 '+pending+' 個群組待選'
    }
    if(step===2){
      if(review?.teacherErrors.length)return '請修正檔案'
      if(pendingTeachers)return '還有 '+pendingTeachers+' 位老師待選'
    }
    if(step<3)return '下一步'
    if(!batch?.lessons.length)return '沒有新課程'
    return blocked?'請確認排程衝突':'匯入 '+batch.lessons.length+' 堂'
  }
  async function choose(file:File){
    setStep(0)
    setBusy('正在檢查課程…')
    setName(file.name)
    setIgnoredSheets([])
    setFailure('')
    setReview(undefined)
    setConflicts(false)
    try{
      const {records,ignoredSheets}=await readCourses(file)
      if(!input.current)return
      const next=preview(records)
      setIgnoredSheets(ignoredSheets)
      setReview(next)
      setStep(firstStep(next))
    }catch(e){
      setFailure(e instanceof Error?e.message:'讀取失敗，請重新選檔。')
    }finally{setBusy('')}
  }
  function change(kind:'changeGroup'|'changeTeacher',key:string,id:string){
    if(!review)return
    setConflicts(false)
    setFailure('')
    try{setReview(review[kind](key,id))}
    catch{setStep(0);setReview(undefined);setFailure('請回到管理員的課程管理頁重新選檔。')}
  }
  async function downloadTemplate(){
    setBusy('正在準備檔案…')
    setFailure('')
    const example:Parameters<typeof downloadCourses>[0]=[
      {values:['2027-07-03','夏日暖聲','全社','','19:00','21:00','','大班課','已確認',''],
        links:[['暖聲示範','https://example.org/warmup'],['練習講義','https://example.org/notes']]},
      {values:['2027-07-10','雙人合唱',groups[0]?.label||'全社','林晴、許禾','18:30','20:00','201','小班課','暫定','練習副歌'],links:[]}
    ]
    try{await downloadCourses(example,true)}
    catch{setFailure('下載失敗，請再試一次。')}
    finally{setBusy('')}
  }
  function publish(){
    if(step!==3||!batch||blocked)return
    const message=batch.publish(conflicts)
    if(message)setFailure(message)
    else{
      // Saving replaces the import page with a freshly mounted course list.
      requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.adminFab .fabTrigger')?.focus({preventScroll:true}))
    }
  }
  return <div className="courseFilePage" onKeyDown={event=>{
    if(event.key!=='Escape'||event.defaultPrevented||event.target instanceof HTMLSelectElement)return
    event.preventDefault()
    close()
  }}>
    <input ref={input} hidden type="file" accept=".xlsx" aria-label="選擇課程 Excel 檔" onChange={event=>{
      const file=event.target.files?.[0]
      event.target.value=''
      if(file)void choose(file)
    }}/>
    <ImportSteps step={step} states={states} limit={busy?-1:limit} go={go}/>
    <div className="courseFileBody" role="region" ref={report} aria-label={steps[step]}>
      <h2 ref={heading} tabIndex={-1}>{steps[step]}</h2>
      {step===0&&!review&&<>
        <p>在「課程」工作表每列填一堂課，必填上課日期與課程名稱。</p>
        <dl className="fileExample" aria-label="填寫範例">
          <div><dt>上課日期</dt><dd>2027-07-03</dd></div>
          <div><dt>課程名稱</dt><dd>夏日暖聲</dd></div>
        </dl>
        <p>有教材或影片時，在「課程資源」每列填一個名稱和連結。同一堂課沿用相同的課程編號。</p>
        <button className="fileLink" disabled={!!busy} onClick={downloadTemplate}>
          <Download size={17} aria-hidden="true"/>下載範本（2 堂課、2 筆資源）
        </button>
        <details className="fileHelp"><summary>填寫說明與檔案限制</summary>
          <p>例如「夏日暖聲」編號為 C001，暖聲示範與練習講義就各填一列 C001。請將範例換成自己的資料，沒有資源可刪除「課程資源」工作表，課程編號也可省略。</p>
          <p>資源名稱最多 80 字，連結請貼完整的 HTTP 或 HTTPS 網址。每堂課的編號須唯一，只用於本次檔案配對。</p>
          <p>工作表可改名。請保留「課程編號」、「資源名稱」和「資源連結」三個欄名，並把資源放在同一張工作表。</p>
          <p>最多 200 堂、2 MB。沒有群組欄時預設全社，時間預設為 19:00–21:00。</p>
          <p>群組可填 {['全社',...groups.map(g=>g.label)].join('、')}。請逐列填寫，避免合併儲存格。群組留空或名稱有誤時須在預覽選擇。老師可留空，多位用「、」分隔，找不到時可改選或新增。</p>
          <p>上課日期限 {range.start} 至 {range.end}。自訂時段請一起填開始與結束時間。</p>
        </details>
      </>}
      {busy&&<p role="status">{busy}</p>}
      {name&&<div className="fileName"><FileSpreadsheet size={18} aria-hidden="true"/><span>{name}</span>
        {review&&<button className="fileLink" disabled={!!busy} onClick={()=>input.current?.click()}>重新選檔</button>}
      </div>}
      {step===0&&review&&<p>重新選檔會清除本次選擇。</p>}
      {review&&ignoredSheets.length>0&&<p className="fileSheetNotice" role="status">
        <strong>未匯入的工作表</strong>「{ignoredSheets.join('」、「')}」。若有課程資源，請確認欄名為「課程編號」、「資源名稱」和「資源連結」，再重新選檔。
      </p>}
      <div>
        {!!errors.length&&<div role="alert" className="fileErrors" tabIndex={-1}>
          <strong>尚未匯入</strong><Messages items={errors}/>
        </div>}
        {step===1&&review&&review.corrections.length>0&&<section className="fileGroups" aria-label="調整群組">
          {review.corrections.map(item=>
            <ChoiceField key={item.key} item={item} prompt={groupPrompt(item)} onSelect={id=>change('changeGroup',item.key,id)}>
              <option value="" disabled hidden>選擇群組</option>
              <option value="all">全社（所有學員都能看見）</option>
              {groups.map(({id,label})=><option key={id} value={id}>{label}（{id}）</option>)}
            </ChoiceField>)}
        </section>}
        {step===1&&review&&!pending&&!review.errors.length&&<>
          <p role="status"><strong>課程檢查通過</strong> · 新增 {review.lessons.length} 堂，略過重複 {review.skipped.length} 堂</p>
          {review.skipped.length>0&&<details><summary>查看略過的課程</summary><Messages items={review.skipped}/></details>}
          <details><summary>查看課程日期與群組</summary>
            <Messages items={review.lessons.map(({slot,group})=>slot.date+' '+slot.from+'–'+slot.to+' · '+slot.title+' · '+group)}/>
          </details>
        </>}
        {step===2&&review&&review.teacherChoices.length>0&&<section className="fileGroups fileTeachers" aria-label="指派老師">
          {review.teacherChoices.map(item=>
            <ChoiceField key={item.key} item={item} prompt={(item.selected?'原姓名「':'找不到老師「')+item.name+'」'} onSelect={id=>change('changeTeacher',item.key,id)}>
              <option value="" disabled hidden>選擇老師</option>
              <option value="new">新增老師「{item.name}」</option>
              <option value="skip">不指派這位老師</option>
              {teachers.length>0&&<optgroup label="改用現有老師">
                {teachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
              </optgroup>}
            </ChoiceField>)}
          <details className="fileHelp"><summary>如何處理同名或新老師？</summary>
            <p>相同姓名只需選一次。選擇新增後，確認匯入時才會建立老師。若是姓名打錯，請直接選名單中的老師。</p>
          </details>
        </section>}
        {step===2&&batch&&<>
          {!batch.teacherChoices.length&&<p role="status">老師檢查通過</p>}
          <details><summary>查看各堂課的老師</summary>
            <Messages items={batch.lessons.map(({slot,teachers})=>slot.title+' · '+(teachers.join('、')||'未指定老師'))}/>
          </details>
        </>}
        {step===3&&batch&&<div role="status"><strong>新增 {batch.lessons.length} 堂</strong>{resourceCount>0&&<>，含 {resourceCount} 筆資源</>}{batch.skipped.length>0&&<>，略過重複 {batch.skipped.length} 堂</>}
          {batch.added.length>0&&<div>一併新增 {batch.added.length} 位老師（{batch.added.join('、')}）</div>}
        </div>}
      </div>
      {step===3&&batch&&<>
        {batch.skipped.length>0&&<details><summary>查看略過的課程</summary><Messages items={batch.skipped}/></details>}
        {batch.warnings.length>0&&<>
          <ConflictList items={batch.warnings} confirmed={conflicts}/>
          <label className="teacherChoice">
            <input type="checkbox" checked={conflicts} onChange={e=>setConflicts(e.target.checked)}/>我已確認排程衝突，仍要匯入
          </label>
        </>}
        <LessonRows lessons={batch.lessons}/>
      </>}
    </div>
    <div className="fileActions">
      <button className="fileCancel" onClick={close}>取消</button>
      {step>0&&<button onClick={()=>go(step-1)}>上一步</button>}
      {review?<button className="btn" disabled={!!busy||(step===3?blocked:step>=limit)}
        onClick={step===3?publish:()=>go(step+1)}>{actionText()}</button>:
        <button className="btn" disabled={!!busy} onClick={()=>input.current?.click()}><Upload size={17} aria-hidden="true"/>選擇 .xlsx 檔</button>}
    </div>
  </div>
}
