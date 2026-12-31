import {Trash2,Pencil,UserCheck,UserMinus,Crown,ArrowUpDown,ChevronRight,CirclePlus,SlidersHorizontal,Download} from 'lucide-react'
import {dismissDialog} from './dialogMotion'
import {ResponsivePopover} from './ResponsivePopover'
import {useCallback,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {
  tableFeatures,useTable,createColumnHelper,columnFilteringFeature,columnVisibilityFeature,
  globalFilteringFeature,rowSortingFeature,rowPaginationFeature,rowSelectionFeature,
  createFilteredRowModel,createSortedRowModel,createPaginatedRowModel
} from '@tanstack/react-table'
import {DateRange,FilterChip,type DateInterval} from './ScheduleFilters'
import {showNotice} from './Notice'

const features=tableFeatures({
  columnFilteringFeature,globalFilteringFeature,columnVisibilityFeature,rowSelectionFeature,
  rowSortingFeature,rowPaginationFeature,filteredRowModel:createFilteredRowModel(),
  sortedRowModel:createSortedRowModel(),paginatedRowModel:createPaginatedRowModel()
})
type Attributes=Record<string,string[]>
type Roster={groups:string[];active:number;change:(i:number)=>void;manage:(i:number,remove?:boolean)=>void}
type Item={
  attributes?:Attributes
  multipleActions:boolean
  statusChanged?:boolean
  id:string; values:Record<string,string>; html:string[]; month?:string
  pick?:string
}
type ListKind='events'|'members'|'teachers'|'leaves'|'courses'
const searches={
  events:{id:'eventQuery',fields:['活動','地點','對象'],placeholder:'搜尋活動、地點或對象'},
  courses:{id:'query',fields:['課程'],placeholder:'搜尋課程名稱'},
  members:{id:'memberQuery',fields:['學員','帳號','分組'],placeholder:'搜尋姓名、帳號或班別'},
  teachers:{id:'teacherQuery',fields:['老師','專長'],placeholder:'搜尋姓名或專長'},
  leaves:{id:'leaveQuery',fields:['學員','代上學員','課程'],placeholder:'搜尋學員、代上學員或課程'}
}
const normalize=(s:string)=>s.normalize('NFKC').replace(/\s+/g,'').toLowerCase()
type Preferences={query?:string;filters?:{id:string;value:unknown}[];sorting?:{id:string;desc:boolean}[];columnVisibility?:Record<string,boolean>;pageSize?:number}
const rowIcons={edit:Pencil,remove:Trash2,enable:UserCheck,disable:UserMinus,leader:Crown,download:Download}
type RowAction={label:string;icon:keyof typeof rowIcons;run:()=>void}
type Grid={
  nearest?:()=>void
  extraActions?:(id:string)=>RowAction[]
  roster?:Roster
  preferences?:Preferences
  labels:string[]; primary:string; items:Item[]; facets:string[]
  kind?:ListKind; sync:()=>void
}
export type Sheet={
  nearest?:()=>void
  extraActions?:Grid['extraActions']
  roster?:Roster;attributes:Attributes[]
  preferences:Preferences; head:string[]; rows:(string|number)[][]; opens:string[]|null; months:string[]
  primary:number; kind?:ListKind; sync:()=>void
}
const helper=createColumnHelper<typeof features,Item>()
const compare=new Intl.Collator('zh-Hant',{numeric:true,sensitivity:'base'})
const fixed=(label:string)=>!label||label==='操作'

// Keep the full date for filtering, sorting and desktop display.
function dateMarkup(label:string,html:string){
  if(!['日期','期限','截止日'].includes(label))return html
  return html.replace(/(^|<time\b[^>]*>)(\d{2})(?=\d{2}[-/]\d{2}[-/]\d{2})/,'$1<span class="dateCentury">$2</span>')
}

// Table preferences survive a paint and are discarded when the session resets.
const statusHistory=new WeakMap<Preferences,Map<string,string>>()

// Only the existing admin renderers supply markup. Use text values for table operations.
export function sheetModel(spec:Sheet):Grid{
  const {head,rows,opens,months,primary,kind,sync,preferences}=spec
  const labels=head.map(h=>h.startsWith('<')?'':h)
  const template=document.createElement('template')
  let month=''
  const previous=preferences&&statusHistory.get(preferences)
  const next=new Map<string,string>()
  let flashes=0
  const items=rows.map((row,i)=>{
    const values:Record<string,string>={}
    let multipleActions=false
    let pick:string|undefined
    const html=row.map((value,j)=>{
      const markup=String(value)
      const label=labels[j]
      if(!/[<&]/.test(markup)&&(!opens||j!==primary)){
        if(!fixed(label))values[label]=markup
        return dateMarkup(label,markup)
      }
      template.innerHTML=markup
      const cell=template.content
      if(label==='操作')multipleActions=cell.querySelectorAll('.gridAction').length>1
      if(!label)pick=cell.querySelector('input')?.value
      if(!fixed(label))values[label]=cell.querySelector<HTMLElement>('[data-value]')?.dataset.value||
        cell.querySelector('time')?.dateTime||cell.textContent?.trim()||''
      if(kind==='leaves'&&label==='學員')values[label]+=' '+(cell.querySelector<HTMLElement>('[data-account]')?.dataset.account||'')
      return opens&&j===primary?'<button type="button" class="rowOpen" onclick="'+opens[i]+'">'+markup+'</button>':dateMarkup(label,markup)
    })
    if(kind==='leaves'||kind==='events')values['月份']=values['日期'].slice(0,7)
    if(months[i])month=months[i]
    const state=values['狀態']
    let statusChanged=false
    if(state&&preferences&&(kind==='leaves'||kind==='members'||kind==='teachers'||labels[primary]==='表單')){
      const key=kind==='leaves'?JSON.stringify([values['學員'],values['日期'],values['課程']]):pick??String(i)
      next.set(key,state)
      if(flashes<6&&previous?.has(key)&&previous.get(key)!==state){
        statusChanged=true
        flashes++
      }
    }
    return {multipleActions,statusChanged,attributes:spec.attributes[i],id:pick===undefined?'static:'+i:'row:'+pick,values,html,pick,month}
  })
  if(preferences&&next.size)statusHistory.set(preferences,next)
  const facets=kind==='events'?['月份','對象','狀態']:kind==='courses'?['月份','群組','老師','狀態','類型']:kind==='leaves'?['月份','狀態']:['對象','狀態','角色','分類','置頂'].filter(k=>labels.includes(k))
  return {nearest:spec.nearest,extraActions:spec.extraActions,roster:spec.roster,items,labels,primary:labels[primary],kind,sync,facets,preferences}
}

// Bridge the existing batch actions to the mounted table.
export const gridActions:{
  filteredCourseIds?:()=>number[]
  selectFiltered?:()=>void
  capture?:()=>void
  saved?:(label:string,keys:(string|number)[])=>boolean
}={}

type Panel='facet'|'columns'|'sort'|'group'|'range'
type OpenPanel={mode:Panel|'menu';mobile?:boolean;label:string;anchor:HTMLButtonElement}
const valuesFor=(item:Item,label:string)=>item.attributes?.[label]||[item.values[label]]
function FacetChoices({label,items,selected,change}:{label:string;items:Item[];selected:string[];change:(values:string[])=>void}){
  const [query,setQuery]=useState('')
  const counts=new Map<string,number>()
  for(const item of items)for(const value of valuesFor(item,label)){
    if(value)counts.set(value,(counts.get(value)||0)+1)
  }
  const options=[...new Set([...counts.keys(),...selected])].sort(compare.compare)
  const matches=options.filter(v=>normalize(v).includes(normalize(query)))
  return <>
    {options.length>6&&<input type="search" placeholder={'搜尋'+label} aria-label={'搜尋'+label} value={query} onChange={e=>setQuery(e.target.value)}/>}
    <div className="gridChoices">{matches.map(v=><label key={v}>
      <input type="checkbox" aria-label={v} checked={selected.includes(v)} onChange={e=>change(e.target.checked?[...selected,v]:selected.filter(s=>s!==v))}/>
      {v}<small>{counts.get(v)||0}</small>
    </label>)}{!matches.length&&<span>沒有符合的選項</span>}</div>
  </>
}

export function AdminDataTable({grid}:{grid:Grid}){
  const {labels,items,facets,kind,primary,preferences}=grid
  const member=kind==='members'
  const input=kind?searches[kind]:undefined
  const root=useRef<HTMLDivElement>(null)
  const [reveal,setReveal]=useState<string>()
  const [actions,setActions]=useState<{anchor:HTMLButtonElement;title:string;html:string;extra:RowAction[]}|null>(null)
  const closeActions=useCallback(()=>setActions(null),[])
  const compact=useMemo(()=>matchMedia(kind==='courses'?'(max-width:950px)':'(max-width:800px)'),[kind])
  const [compactActions,setCompactActions]=useState(compact.matches)
  useLayoutEffect(()=>{
    const resize=()=>{closeActions();setCompactActions(compact.matches)}
    compact.addEventListener('change',resize)
    return ()=>compact.removeEventListener('change',resize)
  },[compact,closeActions])
  const [panel,setPanel]=useState<OpenPanel|null>(null)
  const close=useCallback(()=>setPanel(null),[])
  const columns=useMemo(()=>helper.columns([...new Set([...labels,...facets])].map(label=>
    helper.accessor(row=>row.values[label]||'',{
      id:label||'pick',header:label,enableSorting:!fixed(label),
      enableHiding:!fixed(label)&&label!==primary,enableGlobalFilter:input?input.fields.includes(label):!fixed(label),
      sortFn:(a,b,id)=>compare.compare(a.getValue<string>(id),b.getValue<string>(id)),
      filterFn:(row,id,value)=>{
        if(id==='日期'){
          const date=row.original.values[id]
          return (!value.start||date>=value.start)&&(!value.end||date<=value.end)
        }
        return valuesFor(row.original,id).some(v=>value.includes(v))
      }
    }))),[labels,facets,primary,input])
  const sameAccounts=member&&items.every(item=>item.values['帳號']===item.values[primary])
  const defaultColumns:Record<string,boolean>=member?{'帳號':false}:{}
  const table=useTable({
    features,columns,data:items,getRowId:item=>item.id,
    enableRowSelection:row=>row.original.pick!==undefined,
    globalFilterFn:(row,id,value)=>normalize(row.getValue<string>(id)).includes(normalize(String(value))),
    initialState:{sorting:preferences?.sorting||[],columnVisibility:preferences?.columnVisibility||defaultColumns,
      pagination:{pageIndex:0,pageSize:preferences?.pageSize??10},globalFilter:preferences?.query||'',columnFilters:preferences?.filters||[]},
    autoResetPageIndex:false
  })
  const {pagination,sorting,columnFilters,columnVisibility,globalFilter,rowSelection}=table.state
  const current=table.getRowModel().rows
  const visible=new Set(current.map(r=>r.id))
  const total=table.getFilteredRowModel().rows.length
  const count=table.getPageCount()
  // Retain only selected off-page members for the existing hidden-selection controls.
  const rows=member?table.getCoreRowModel().rows.filter(r=>visible.has(r.id)||rowSelection[r.id]):current
  if(member&&sorting.length){
    const order=new Map(current.map((row,i)=>[row.id,i]))
    rows.sort((a,b)=>(order.get(a.id)??Infinity)-(order.get(b.id)??Infinity))
  }
  const resetPage=()=>{
    if(!member)table.resetRowSelection()
    table.setPageIndex(0)
  }
  const search=(value:string)=>{resetPage();table.setGlobalFilter(value)}
  const sortable=labels.filter(label=>!fixed(label))
  const key=sorting[0]
  const hidden=Object.values(columnVisibility).filter(v=>v===false).length
  useLayoutEffect(()=>{
    if(preferences)Object.assign(preferences,{sorting,columnVisibility,pageSize:pagination.pageSize,query:globalFilter,filters:columnFilters})
    const host=root.current!
    const boxes=()=>host.querySelectorAll<HTMLInputElement>('.pick,.pickRow')
    const id=(box:HTMLInputElement)=>'row:'+box.value
    for(const box of boxes())box.checked=!!rowSelection[id(box)]
    if(kind==='courses'){
      gridActions.filteredCourseIds=()=>table.getSortedRowModel().rows.map(row=>Number(row.original.pick))
    }
    if(member){
      const matches=table.getFilteredRowModel().rows
      const all=document.getElementById('selectFiltered')
      if(all){
        all.hidden=matches.every(row=>rowSelection[row.id])
        all.textContent=globalFilter||columnFilters.length?'全選篩選結果':'全選'
      }
      gridActions.selectFiltered=()=>{
        const next={...rowSelection}
        for(const row of matches)next[row.id]=true
        table.setRowSelection(next)
      }
    }
    gridActions.capture=()=>{
      const selected:Record<string,true>={}
      for(const box of boxes())if(box.checked)selected[id(box)]=true
      if(Object.keys(selected).length!==Object.keys(rowSelection).length||Object.keys(selected).some(k=>!rowSelection[k]))
        table.setRowSelection(selected)
    }
    gridActions.saved=(label,keys)=>{
      if(label!==primary)return false
      const saved=new Set(keys.map(String))
      const filtered=table.getFilteredRowModel().rowsById
      const hidden=table.getCoreRowModel().rows.filter(r=>r.original.pick!==undefined&&saved.has(r.original.pick)&&!filtered[r.id])
      if(!hidden.length)return false
      const target=hidden[0]
      const summary=hidden.length===1?'「'+target.original.values[primary]+'」':hidden.length+' 筆資料'
      showNotice('已儲存。'+summary+'不符合目前的搜尋或篩選條件。','success',{
        label:'查看',run:()=>{
          if(!host.isConnected)return
          // Keep the filters that still match, even if the search changed after saving.
          const flags=target.columnFilters
          if(flags.__global__===false)table.setGlobalFilter('')
          table.setColumnFilters(current=>current.filter(f=>flags[f.id]!==false))
          setReveal(target.id)
        }
      })
      return true
    }
    grid.sync()
    return ()=>{delete gridActions.filteredCourseIds;delete gridActions.selectFiltered;delete gridActions.capture;delete gridActions.saved}
  })
  useLayoutEffect(()=>{
    if(!reveal)return
    const index=table.getPrePaginatedRowModel().rows.findIndex(r=>r.id===reveal)
    if(index<0){setReveal(undefined);return}
    const targetPage=Math.floor(index/pagination.pageSize)
    if(targetPage!==pagination.pageIndex){table.setPageIndex(targetPage);return}
    const row=Array.from(root.current!.querySelectorAll<HTMLTableRowElement>('tbody tr')).find(el=>el.dataset.row===reveal)
    if(row){
      row.querySelector<HTMLElement>('.rowOpen,.pick')?.focus({preventScroll:true})
      row.scrollIntoView({block:'center',behavior:'instant'})
      row.classList.add('savedRow')
      setTimeout(()=>row.classList.remove('savedRow'),1800)
    }
    setReveal(undefined)
  },[reveal,table,pagination.pageIndex,pagination.pageSize])
  const toggleSort=(label:string)=>{
    if(!member)table.resetRowSelection()
    table.setPageIndex(0)
    table.getColumn(label)!.toggleSorting(undefined,false)
  }
  const page=(delta:number)=>{
    if(!member)table.resetRowSelection()
    table.setPageIndex(pagination.pageIndex+delta)
    root.current?.focus({preventScroll:true})
    root.current?.scrollIntoView({block:'start',behavior:'instant'})
  }
  const chosen=(name:string):string[]=>table.getColumn(name)?.getFilterValue() as string[]||[]
  const facet=panel?.label||''
  const range=(kind==='courses'?table.getColumn('日期')?.getFilterValue():null) as DateInterval|undefined
  const rangeLabel=range?[range.start,range.end].filter(Boolean).join(' – '):''
  const group=grid.roster
  const filterCount=columnFilters.length+Number(!!group&&group.active>=0)
  const menu=panel?.mode==='menu'
  const menuTitle='篩選、排序與欄位'
  const trigger=(mode:Panel,label:string,summary='')=>{
    const active=panel?.label===label
    const plus=mode==='facet'||mode==='group'||mode==='range'
    const Icon=plus?CirclePlus:mode==='sort'?ArrowUpDown:SlidersHorizontal
    return <button key={label} type="button" className={'gridOptions grid-'+mode+(mode==='group'?' groupPicker':'')} data-field={label}
      aria-haspopup={menu?undefined:'dialog'} aria-expanded={menu?undefined:active} onClick={e=>setPanel(active?null:{
        mode,label,anchor:menu?panel.anchor:e.currentTarget,mobile:menu
      })}>
      <Icon size={16} aria-hidden="true" data-icon="inline-start"/>
      {label}{summary&&<small>{summary}</small>}{menu&&<ChevronRight size={16} aria-hidden="true"/>}
    </button>
  }
  const clear=()=>{
    resetPage()
    table.resetColumnFilters(true)
    table.setGlobalFilter('')
    if(group&&group.active>=0){
      if(preferences)Object.assign(preferences,{filters:[],query:''})
      group.change(-1)
    }
  }
  const options=<>
    {group&&trigger('group','分組',group.groups[group.active])}
    {facets.map(label=>{
      const values=chosen(label)
      return trigger('facet',label,values.length>1?values.length+' 項':values[0])
    })}
    {kind==='courses'&&trigger('range','日期區間',rangeLabel)}
    {!menu&&(filterCount>0||globalFilter)&&<button type="button" className="gridClear" onClick={clear}>清除篩選 ×</button>}
    <div className="gridViews">
      {trigger('sort','排序',key?key.id+(key.desc?' ↓':' ↑'):'')}
      {trigger('columns','欄位',hidden?String(hidden):'')}
    </div>
  </>
  const tools=<div className="gridTools">
    <input type="search" id={input?.id} aria-label={input?.placeholder||'搜尋'+primary} placeholder={(input?.placeholder||'搜尋'+primary)+'…'}
      value={globalFilter||''} onChange={e=>search(e.target.value)}/>
    {!panel?.mobile&&<>
      {options}
    </>}
    <button type="button" className="gridMenuButton" aria-label={menuTitle+(filterCount?'，已套用 '+filterCount+' 個篩選條件':'')}
      aria-haspopup="dialog" aria-expanded={!!panel?.mobile}
      onClick={e=>setPanel({mode:'menu',label:menuTitle,anchor:e.currentTarget,mobile:true})}>
      <SlidersHorizontal size={19} aria-hidden="true"/>{filterCount>0&&<small aria-hidden="true">{filterCount}</small>}
    </button>
  </div>
  const type=panel?.mode
  const finish=()=>{close();panel?.anchor.focus({preventScroll:true})}
  return <div className="adminGrid" ref={root} tabIndex={-1}>
    {tools}
    {(primary==='表單'||kind==='leaves'||kind==='events')&&chosen('狀態').length>0&&
      <div className="appliedFilters" role="group" aria-label="已套用篩選">
        <FilterChip name="狀態" label={chosen('狀態').join('、')} remove={()=>{
          resetPage()
          table.getColumn('狀態')?.setFilterValue(undefined)
          root.current?.querySelector<HTMLButtonElement>('.gridMenuButton')?.focus({preventScroll:true})
        }}/>
      </div>}
    {panel&&<ResponsivePopover key={panel.mobile?'mobile':facet} anchor={panel.anchor}
      back={panel.mobile&&!menu?()=>setPanel({...panel,mode:'menu',label:menuTitle}):undefined} title={type==='columns'?'顯示欄位':type==='sort'?'排序方式':facet} close={close}>
      <div className={menu?'gridFields gridMenu':'gridFields'}>
        {menu&&options}
        {type==='group'&&group&&<div className="gridChoices">
          {['全部',...group.groups].map((name,i)=>
            <button key={i} aria-pressed={group.active===i-1} onClick={()=>{close();group.change(i-1)}}>{name}</button>)}
        </div>}
        {type==='group'&&group&&group.active>=0&&<div className="gridChoices">
          <strong>{group.groups[group.active]}</strong>
          <button type="button" onClick={()=>{finish();group.manage(group.active)}}>重新命名群組</button>
          <button type="button" onClick={()=>{finish();group.manage(group.active,true)}}>刪除並移轉學員</button>
        </div>}
        {type==='facet'&&<FacetChoices label={facet} items={items} selected={chosen(facet)} change={values=>{
          resetPage()
          if(facet==='月份'&&range)table.getColumn('日期')?.setFilterValue(undefined)
          table.getColumn(facet)?.setFilterValue(values.length?values:undefined)
        }}/>}
        {type==='range'&&grid.nearest&&<button type="button" onClick={()=>{finish();grid.nearest?.()}}>最近課程</button>}
        {type==='range'&&<DateRange initial={range||{}} apply={value=>{
          resetPage()
          table.getColumn('月份')?.setFilterValue(undefined)
          table.getColumn('日期')?.setFilterValue(value.start||value.end?value:undefined)
          finish()
        }}/>}
        {type==='sort'&&<>
          <label>排序<select aria-label="排序" value={key?.id||''} onChange={e=>{
            resetPage();table.setSorting(e.target.value?[{id:e.target.value,desc:false}]:[])
          }}><option value="">原始順序</option>{sortable.map(v=><option key={v}>{v}</option>)}</select></label>
          {key&&<button type="button" onClick={()=>{resetPage();table.setSorting([{id:key.id,desc:!key.desc}])}}>{key.desc?'降冪 ↓':'升冪 ↑'}</button>}
        </>}
        {type==='columns'&&<fieldset aria-label="顯示欄位">{sortable.filter(v=>v!==primary&&v!=='置頂'&&!(sameAccounts&&v==='帳號')).map(v=>{
          const col=table.getColumn(v)!
          return <label key={v}><input type="checkbox" checked={col.getIsVisible()} onChange={()=>col.toggleVisibility()}/>{v}</label>
        })}</fieldset>}
      </div>
      {type!=='range'&&type!=='group'&&<footer>
        {menu?((filterCount>0||globalFilter)&&<button type="button" className="gridClear" onClick={()=>{clear();finish()}}>清除篩選</button>):
        <button className="gridReset" type="button" onClick={()=>{
          if(type==='facet'){resetPage();table.getColumn(facet)?.setFilterValue(undefined)}
          if(type==='sort'){resetPage();table.resetSorting(true)}
          if(type==='columns')table.setColumnVisibility(defaultColumns)
        }}>{type==='facet'?'清除條件':'恢復預設'}</button>}
        <button type="button" className="gridDone" onClick={e=>{
          const dialog=e.currentTarget.closest('dialog')
          if(dialog)dismissDialog(dialog)
          else finish()
        }}>顯示 {total} 筆結果</button>
      </footer>}
    </ResponsivePopover>}
    <div className="sheet"><table aria-label={primary+'管理'}><thead><tr>{labels.map(label=>{
      const col=table.getColumn(label||'pick')!
      const dir=col.getIsSorted()
      return label==='置頂'||(sameAccounts&&label==='帳號')||!col.getIsVisible()?null:!label?<th key="pick"><label className="pickTarget"><input type="checkbox"
        className={member?'pickAllMembers':'pickAllRows'} aria-label="全選本頁"
        onChange={e=>table.toggleAllPageRowsSelected(e.target.checked)}/></label></th>:
        <th key={label} aria-sort={dir?dir==='asc'?'ascending':'descending':undefined}>
          {fixed(label)?label:<button type="button" className="gridSort" onClick={()=>toggleSort(label)}>{label}<span aria-hidden="true">{dir?dir==='asc'?'↑':'↓':'↕'}</span></button>}
        </th>
    })}</tr></thead><tbody>{rows.map((row,i)=>{
      const item=row.original
      const month=(!key||key.id==='日期')&&item.month!==rows[i-1]?.original.month?item.month:undefined
      const form=primary==='表單'&&item.pick!==undefined
      const formState=['未開放','已截止'].includes(item.values['狀態'])?item.values['狀態']:'進行中'
      const account=columnVisibility['狀態']===false?null:form?formState:
        (member||kind==='teachers'||kind==='events'||kind==='leaves')?item.values['狀態']:null
      const pin=item.values['置頂']
      return <tr key={row.id} data-row={row.id} data-status-changed={item.statusChanged||undefined} data-pinned={pin?pin==='置頂':undefined} data-participation={form||undefined} data-list={kind||primary} hidden={!visible.has(row.id)} data-month={month||undefined} className={member?'':'openable'}
        onClick={e=>{if(!(e.target as Element).closest('button,a,input,select,textarea,label,summary'))e.currentTarget.querySelector<HTMLButtonElement>('.rowOpen')?.click()}}>
        {(compactActions&&member?[...labels,'操作']:labels).map((label,j)=>label==='置頂'||(sameAccounts&&label==='帳號')||columnVisibility[label]===false?null:label===primary?
          <td key={label} className="primary" data-label={label} aria-description={pin}>
            <span className="rowTitle">
              <span dangerouslySetInnerHTML={{__html:item.html[j]}}/>
              {account&&<span className="accountLight" role="img" aria-label={account} title={account} data-state={account}>{kind==='events'||['停用','已撤回','未開放','已截止','課程已移除'].includes(account)?account:''}</span>}
            </span>
          </td>:
          (compactActions||kind==='courses')&&label==='操作'&&(item.multipleActions||grid.extraActions&&item.pick!==undefined)?
          <td key={label} data-label={label}>
            {!compactActions&&<span dangerouslySetInnerHTML={{__html:item.html[j]}}/>}
            <button type="button" className="gridAction rowMore" aria-label={item.values[primary]+'的更多操作'} aria-haspopup="dialog"
              aria-expanded={actions?.title===item.values[primary]&&actions.anchor.closest('tr')?.dataset.row===row.id}
              onClick={e=>{
                const anchor=e.currentTarget
                if(actions?.anchor===anchor){closeActions();return}
                anchor.focus({preventScroll:true})
                setActions({anchor,title:item.values[primary],html:compactActions?item.html[j]||'':'',extra:grid.extraActions?.(item.pick!)||[]})
              }}>
              <ChevronRight aria-hidden="true"/>
            </button>
          </td>:
          <td key={label} className={item.html[j]==='—'?'emptyValue':undefined} data-label={label} dangerouslySetInnerHTML={{__html:member&&label==='帳號'&&item.values[label]===item.values[primary]?'':item.html[j]}}/>)}
      </tr>
    })}</tbody></table></div>
    {actions&&<ResponsivePopover rowAction key={actions.anchor.closest('tr')?.dataset.row} anchor={actions.anchor} title={actions.title} close={closeActions}>
      <div className="rowActionList" onClick={e=>{if((e.target as Element).closest('button:enabled'))closeActions()}}
      >
        {actions.html&&<div className="rowOriginal" dangerouslySetInnerHTML={{__html:actions.html}}/>}
        {actions.extra.map(action=>{
          const Icon=rowIcons[action.icon]
          return <button type="button" key={action.icon} className="gridAction" data-action={action.icon} onClick={()=>{
            if(action.icon==='download')actions.anchor.focus({preventScroll:true})
            action.run()
          }}>
            <Icon size={18} aria-hidden="true"/><span>{action.label}</span>
          </button>
        })}
      </div>
    </ResponsivePopover>}
    {!total&&<p className="flowEmpty" role="status">沒有符合條件的資料。<button type="button" onClick={()=>{
      clear()
    }}>清除搜尋與條件</button></p>}
    <div className="gridPager" role="group" aria-label="表格分頁">
      <span role="status">{total} 筆</span>
      <label>每頁<select aria-label="每頁" value={pagination.pageSize} onChange={e=>{resetPage();table.setPageSize(+e.target.value)}}>
        {[10,20,50,100].map(n=><option key={n}>{n}</option>)}</select></label>
      {count>1&&<div className="gridPageSteps">
      <button disabled={!table.getCanPreviousPage()} onClick={()=>page(-1)}>上一頁</button>
      <span>{pagination.pageIndex+1} / {count}</span>
      <button disabled={!table.getCanNextPage()} onClick={()=>page(1)}>下一頁</button>
      </div>}
    </div>
  </div>
}
