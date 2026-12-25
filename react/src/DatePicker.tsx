import {useLayoutEffect,useRef,useState} from 'react'
import {flushSync} from 'react-dom'
import {ChevronLeft,ChevronRight,ChevronsLeft,ChevronsRight,X} from 'lucide-react'
import {mountDialog,useModal} from './Dialog'

declare const taipeiDay:()=>string
const iso=(day:Date)=>day.toISOString().slice(0,10)
const date=(value:string)=>new Date(value+'T00:00:00Z')
const shift=(day:Date,n:number)=>new Date(day.getTime()+86400000*n)
const weekdays='日一二三四五六'

// Keep the original form control for validation, draft restoration and React forms.
function commit(input:HTMLInputElement,value:string){
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,value)
  for(const name of ['input','change'])input.dispatchEvent(new Event(name,{bubbles:true}))
}

function CalendarPicker({input,dispose,restoreFocus}:{input:HTMLInputElement;dispose:()=>void;restoreFocus:boolean}){
  const dialog=useModal()
  const grid=useRef<HTMLDivElement>(null)
  const today=taipeiDay()
  const min=input.getAttribute('min')||'0001-01-01',max=input.getAttribute('max')||'9999-12-31'
  const clamp=(v:string)=>v<min?min:v>max?max:v
  const valid=/^\d{4}-\d{2}-\d{2}$/.test(input.value)&&Number.isFinite(date(input.value).getTime())&&iso(date(input.value))===input.value
  const [cursor,setCursor]=useState(()=>clamp(valid?input.value:today))
  const day=date(cursor),year=day.getUTCFullYear(),month=day.getUTCMonth()
  const first=date(cursor.slice(0,8)+'01')
  const start=shift(first,-first.getUTCDay())
  const label=input.labels?.[0]?.textContent?.trim()||input.getAttribute('aria-label')||'選擇日期'
  function move(n:number){
    const next=new Date(first)
    next.setUTCMonth(month+n)
    if(next.getUTCFullYear()<1||next.getUTCFullYear()>9999)return cursor
    const last=new Date(next)
    last.setUTCMonth(next.getUTCMonth()+1,0)
    if(iso(last)<min||iso(next)>max)return cursor
    return clamp(iso(shift(next,Math.min(day.getUTCDate(),last.getUTCDate())-1)))
  }
  function focusDay(){
    grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus()
  }
  useLayoutEffect(focusDay,[])
  function choose(value:string){
    dialog.current?.close()
    commit(input,value)
  }
  const navigation=(n:number,name:string,Icon:typeof ChevronLeft)=>
    <button type="button" aria-label={name} disabled={move(n)===cursor} onClick={()=>setCursor(move(n))}><Icon size={19}/></button>
  return <dialog className="datePicker" ref={dialog} aria-label={label} onClose={()=>{
    dispose()
    if(restoreFocus&&input.isConnected)input.focus({preventScroll:true})
  }} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}>
    <div className="dateCard">
      <div className="dateTitle"><span>{label}</span><button type="button" aria-label="關閉日期選擇器" onClick={()=>dialog.current?.close()}><X size={19}/></button></div>
      <div className="dateNav">
        {navigation(-12,'上一年',ChevronsLeft)}{navigation(-1,'上個月',ChevronLeft)}
        <strong aria-live="polite">{year} 年 {month+1} 月</strong>
        {navigation(1,'下個月',ChevronRight)}{navigation(12,'下一年',ChevronsRight)}
      </div>
      <div className="dateDays" ref={grid} onKeyDown={e=>{
        const delta:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-day.getUTCDay(),End:6-day.getUTCDay()}
        const page=e.key==='PageDown'?1:e.key==='PageUp'?-1:0
        if(!page&&!(e.key in delta))return
        e.preventDefault()
        const next=shift(day,delta[e.key]||0)
        if(!page&&(next.getUTCFullYear()<1||next.getUTCFullYear()>9999))return
        flushSync(()=>setCursor(page?move(page*(e.shiftKey?12:1)):clamp(iso(next))))
        focusDay()
      }}>
        {Array.from(weekdays,w=><span key={w}>{w}</span>)}
        {Array.from({length:shift(start,35).getUTCMonth()===month?42:35},(_,i)=>{
          const d=shift(start,i),value=iso(d)
          if(d.getUTCMonth()!==month)return <span key={i}/>
          return <button key={i} type="button" disabled={value<min||value>max} tabIndex={value===cursor?0:-1}
            aria-label={value+' 星期'+weekdays[d.getUTCDay()]} aria-pressed={value===input.value}
            aria-current={value===today?'date':undefined} onClick={()=>choose(value)}>{d.getUTCDate()}</button>
        })}
      </div>
      <div className="dateFoot"><button type="button" disabled={!input.value} onClick={()=>choose('')}>清除</button>
        <button type="button" disabled={clamp(today)!==today} onClick={()=>choose(today)}>今天</button></div>
    </div>
  </dialog>
}

const pad=(n:number)=>String(n).padStart(2,'0')
function TimePicker({input,dispose}:{input:HTMLInputElement;dispose:()=>void}){
  const dialog=useModal()
  const [hour,setHour]=useState(Number(input.value.slice(0,2))||0)
  const [minute,setMinute]=useState(Number(input.value.slice(3,5))||0)
  const value=pad(hour)+':'+pad(minute)
  const title=input.labels?.[0]?.textContent||'選擇時間'
  useLayoutEffect(()=>{
    dialog.current?.querySelectorAll('input:checked').forEach(el=>el.scrollIntoView({block:'center'}))
  },[])
  const column=(name:string,count:number,current:number,set:(n:number)=>void)=>
    <div><strong>{name}</strong><div role="radiogroup" aria-label={name}>
      {Array.from({length:count},(_,n)=><label key={n}>
        <input type="radio" name={name} checked={current===n} onClick={e=>e.currentTarget.focus()} onChange={()=>set(n)}/>
        <span>{pad(n)}</span>
      </label>)}
    </div></div>
  return <dialog className="datePicker" ref={dialog} aria-label={title} onClose={()=>{
    dispose()
    if(input.isConnected)input.focus({preventScroll:true})
  }} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}>
    <div className="dateCard">
      <div className="dateTitle">{title}<button type="button" aria-label="關閉時間選擇器" onClick={()=>dialog.current?.close()}><X size={19}/></button></div>
      <div className="timeColumns">{column('時',24,hour,setHour)}{column('分',60,minute,setMinute)}</div>
      <div className="dateFoot"><button type="button" onClick={()=>dialog.current?.close()}>取消</button>
        <button type="button" onClick={()=>{dialog.current?.close();commit(input,value)}}>套用 {value}</button></div>
    </div>
  </dialog>
}

function openPicker(event:Event){
  const input=event.target
  if(!(input instanceof HTMLInputElement)||!input.matches('input:is([type=date],[data-date],[data-time])')||input.disabled||input.readOnly)return
  event.preventDefault()
  if(document.querySelector('.datePicker[open]'))return
  if(input.hasAttribute('data-time')){
    mountDialog(dispose=><TimePicker input={input} dispose={dispose}/>)
    return
  }
  // A modal restores its previous focus automatically. On iOS that can open the native picker.
  const restoreFocus=event instanceof KeyboardEvent||window.matchMedia('(pointer:fine)').matches
  if(!restoreFocus)input.blur()
  mountDialog(dispose=><CalendarPicker input={input} dispose={dispose} restoreFocus={restoreFocus}/>)
}
document.addEventListener('mousedown',e=>{
  if(e.button===0&&e.target instanceof HTMLInputElement&&e.target.matches('input:is([type=date],[data-date],[data-time]):enabled:not([readonly])'))e.preventDefault()
},true)
document.addEventListener('input',event=>{
  const input=event.target
  if(!(input instanceof HTMLInputElement)||!input.matches('[data-date][type=text]'))return
  const check=document.createElement('input')
  check.type='date'
  check.min=input.min
  check.max=input.max
  check.value=input.value
  input.setCustomValidity(check.value===input.value&&check.validity.valid?'':'請選擇有效範圍內的日期')
},true)
document.addEventListener('click',openPicker,true)
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' '||e.key==='F4'||(e.altKey&&e.key==='ArrowDown'))openPicker(e)
},true)
