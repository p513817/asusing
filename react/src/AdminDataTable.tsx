import {createPortal} from 'react-dom'
import {useLayoutEffect,useMemo,useRef,useState} from 'react'
import {
  tableFeatures,useTable,createColumnHelper,columnFilteringFeature,columnVisibilityFeature,
  globalFilteringFeature,rowSortingFeature,rowPaginationFeature,rowSelectionFeature,
  createFilteredRowModel,createSortedRowModel,createPaginatedRowModel
} from '@tanstack/react-table'
import {ActivityCard} from './Member'
import type {ActivityCardModel} from './model'

const features=tableFeatures({
  columnFilteringFeature,globalFilteringFeature,columnVisibilityFeature,rowSelectionFeature,
  rowSortingFeature,rowPaginationFeature,filteredRowModel:createFilteredRowModel(),
  sortedRowModel:createSortedRowModel(),paginatedRowModel:createPaginatedRowModel()
})
type Item={
  id:string; values:Record<string,string>; html:string[]; month?:string
  pick?:string; card?:ActivityCardModel
}
type ListKind='members'|'teachers'|'leaves'|'courses'
const searches={
  members:{id:'memberQuery',fields:['學員','帳號','分組'],placeholder:'搜尋姓名、帳號或班別'},
  teachers:{id:'teacherQuery',fields:['老師','專長'],placeholder:'搜尋姓名或專長'},
  leaves:{id:'leaveQuery',fields:['學員','課程'],placeholder:'搜尋學員或課程'}
}
const normalize=(s:string)=>s.normalize('NFKC').replace(/\s+/g,'').toLowerCase()
type Preferences={query?:string;filters?:{id:string;value:unknown}[];sorting?:{id:string;desc:boolean}[];columnVisibility?:Record<string,boolean>;pageSize?:number}
type Grid={
  preferences?:Preferences
  labels:string[]; primary:string; items:Item[]; facets:string[]
  kind?:ListKind; sync:()=>void
}
export type Sheet={
  preferences:Preferences; head:string[]; rows:(string|number)[][]; opens:string[]|null; months:string[]
  primary:number; kind?:ListKind; sync:()=>void
}
const helper=createColumnHelper<typeof features,Item>()
const compare=new Intl.Collator('zh-Hant',{numeric:true,sensitivity:'base'})
const fixed=(label:string)=>!label||label==='操作'

// Only the existing admin renderers supply markup. Use text values for table operations.
export function sheetModel(spec:Sheet):Grid{
  const {head,rows,opens,months,primary,kind,sync,preferences}=spec
  const labels=head.map(h=>h.startsWith('<')?'':h)
  const template=document.createElement('template')
  let month=''
  const items=rows.map((row,i)=>{
    const values:Record<string,string>={}
    let pick:string|undefined
    const html=row.map((value,j)=>{
      const markup=String(value)
      const label=labels[j]
      if(!/[<&]/.test(markup)&&(!opens||j!==primary)){
        if(!fixed(label))values[label]=markup
        return markup
      }
      template.innerHTML=markup
      const cell=template.content
      if(!label)pick=cell.querySelector('input')?.value
      if(!fixed(label))values[label]=cell.querySelector<HTMLElement>('[data-value]')?.dataset.value||
        cell.querySelector('time')?.dateTime||cell.textContent?.trim()||''
      if(kind==='leaves'&&label==='學員')values[label]+=' '+(cell.querySelector<HTMLElement>('[data-account]')?.dataset.account||'')
      if(label==='角色'&&cell.querySelector('button'))values[label]='學員'
      return opens&&j===primary?'<button type="button" class="rowOpen" onclick="'+opens[i]+'">'+markup+'</button>':markup
    })
    if(kind==='leaves')values['月份']=values['日期'].slice(0,7)
    if(months[i])month=months[i]
    return {id:pick===undefined?'static:'+i:'row:'+pick,values,html,pick,month}
  })
  const facets=kind==='leaves'?['月份','狀態']:['對象','狀態','角色','分類','置頂'].filter(k=>labels.includes(k))
  return {items,labels,primary:labels[primary],kind,sync,facets,preferences}
}

export function EventGrid({cards,sync}:{cards:ActivityCardModel[];sync:()=>void}){
  const grid=useMemo<Grid>(()=>({
    labels:['活動','日期','對象','狀態'],primary:'活動',facets:['月份','對象','狀態'],sync,
    items:cards.map(card=>({id:card.id,pick:card.id.split(':')[1],html:[],card,
      values:{活動:card.title,日期:card.date,月份:card.date.slice(0,7),對象:card.scope.name,狀態:card.caption}}))
  }),[cards,sync])
  return <AdminDataTable grid={grid}/>
}

// Bridge the existing batch actions to the mounted table.
export const gridActions:{capture?:()=>void}={}

export function AdminDataTable({grid}:{grid:Grid}){
  const {labels,items,facets,kind,primary,preferences}=grid
  const member=kind==='members'
  const input=kind&&kind!=='courses'?searches[kind]:undefined
  const cards=!!items[0]?.card
  const root=useRef<HTMLDivElement>(null)
  const [panel,setPanel]=useState(false)
  const columns=useMemo(()=>helper.columns([...new Set([...labels,...facets])].map(label=>
    helper.accessor(row=>row.values[label]||'',{
      id:label||'pick',header:label,enableSorting:!fixed(label),
      enableHiding:!fixed(label)&&label!==primary,enableGlobalFilter:input?input.fields.includes(label):!fixed(label),
      sortFn:(a,b,id)=>compare.compare(a.getValue<string>(id),b.getValue<string>(id)),
      filterFn:(row,id,value)=>row.getValue(id)===value
    }))),[labels,facets,primary,input])
  const table=useTable({
    features,columns,data:items,getRowId:item=>item.id,
    enableRowSelection:row=>row.original.pick!==undefined,
    globalFilterFn:(row,id,value)=>normalize(row.getValue<string>(id)).includes(normalize(String(value))),
    initialState:{sorting:preferences?.sorting||[],columnVisibility:preferences?.columnVisibility||{},
      pagination:{pageIndex:0,pageSize:preferences?.pageSize||50},globalFilter:preferences?.query||'',columnFilters:preferences?.filters||[]},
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
    const id=(box:HTMLInputElement)=>cards?'event:'+box.value:'row:'+box.value
    for(const box of boxes())box.checked=!!rowSelection[id(box)]
    gridActions.capture=()=>{
      const selected:Record<string,true>={}
      for(const box of boxes())if(box.checked)selected[id(box)]=true
      if(Object.keys(selected).length!==Object.keys(rowSelection).length||Object.keys(selected).some(k=>!rowSelection[k]))
        table.setRowSelection(selected)
    }
    grid.sync()
    return ()=>{delete gridActions.capture}
  })
  const toggleSort=(label:string)=>{
    if(!member)table.resetRowSelection()
    table.setPageIndex(0)
    table.getColumn(label)!.toggleSorting(undefined,false)
  }
  const page=(delta:number)=>{
    if(!member)table.resetRowSelection()
    table.setPageIndex(pagination.pageIndex+delta)
  }
  const toolbar=member?document.querySelector('#app .memberSearch'):null
  const tools=<div className="gridTools">
      {kind!=='courses'&&<input type="search" id={input?.id} aria-label={input?.placeholder||'搜尋'+primary} placeholder={input?.placeholder||'搜尋'+primary}
        value={globalFilter||''} onChange={e=>search(e.target.value)}/>}
      <span role="status">{total} 筆</span>
      <button type="button" className="gridOptions" aria-expanded={panel} onClick={()=>setPanel(!panel)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="M2 6h5m4 0h11M2 18h11m4 0h5"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="18" r="2"/>
        </svg>
        {facets.length?'篩選與顯示':'排序與欄位'}{columnFilters.length+hidden>0?' · '+(columnFilters.length+hidden):''}
      </button>
    </div>
  return <div className="adminGrid" ref={root}>
    {toolbar?createPortal(tools,toolbar):tools}
    {panel&&<section className="gridPanel" aria-label="表格設定" onKeyDown={e=>{
      if(e.key==='Escape'){setPanel(false);(toolbar||root.current)?.querySelector<HTMLButtonElement>('.gridOptions')?.focus()}
    }}>
      {facets.map(label=>{
        const column=table.getColumn(label)!
        const selected=String(column.getFilterValue()||'')
        const choices=[...new Set([...items.map(r=>r.values[label]),selected])].filter(Boolean).sort(compare.compare)
        return <label key={label}>{label}<select aria-label={label} value={selected} onChange={e=>{
          resetPage();column.setFilterValue(e.target.value||undefined)
        }}><option value="">全部</option>{choices.map(v=><option key={v}>{v}</option>)}</select></label>
      })}
      <label>排序<select aria-label="排序" value={key?.id||''} onChange={e=>{
        resetPage();table.setSorting(e.target.value?[{id:e.target.value,desc:false}]:[])
      }}><option value="">原始順序</option>{sortable.map(v=><option key={v}>{v}</option>)}</select></label>
      {key&&<button type="button" onClick={()=>{resetPage();table.setSorting([{id:key.id,desc:!key.desc}])}}>{key.desc?'降冪 ↓':'升冪 ↑'}</button>}
      <label>每頁<select aria-label="每頁" value={pagination.pageSize} onChange={e=>{resetPage();table.setPageSize(+e.target.value)}}>
        {[10,20,50,100].map(n=><option key={n}>{n}</option>)}</select></label>
      {!cards&&<fieldset><legend>顯示欄位</legend>{sortable.filter(v=>v!==primary).map(v=>{
        const col=table.getColumn(v)!
        return <label key={v}><input type="checkbox" checked={col.getIsVisible()} onChange={()=>col.toggleVisibility()}/>{v}</label>
      })}</fieldset>}
      <button className="gridReset" type="button" onClick={()=>{resetPage();table.resetColumnFilters(true);table.resetSorting(true);table.resetColumnVisibility(true);table.setPageSize(50);table.setGlobalFilter('')}}>重設表格</button>
    </section>}
    {cards?<div className="duet managedActivities">{current.map(r=><ActivityCard key={r.id} card={r.original.card!}/>)}</div>:
    <div className="sheet"><table aria-label={primary+'管理'}><thead><tr>{labels.map(label=>{
      const col=table.getColumn(label||'pick')!
      const dir=col.getIsSorted()
      return !col.getIsVisible()?null:!label?<th key="pick"><label className="pickTarget"><input type="checkbox"
        className={member?'pickAllMembers':'pickAllRows'} aria-label="全選本頁"
        onChange={e=>table.toggleAllPageRowsSelected(e.target.checked)}/></label></th>:
        <th key={label} aria-sort={dir?dir==='asc'?'ascending':'descending':undefined}>
          {fixed(label)?label:<button type="button" className="gridSort" onClick={()=>toggleSort(label)}>{label}<span aria-hidden="true">{dir?dir==='asc'?'↑':'↓':'↕'}</span></button>}
        </th>
    })}</tr></thead><tbody>{rows.map((row,i)=>{
      const item=row.original
      const month=(!key||key.id==='日期')&&item.month!==rows[i-1]?.original.month?item.month:undefined
      return <tr key={row.id} hidden={!visible.has(row.id)} data-month={month||undefined} className={member?'':'openable'}
        onClick={e=>{if(!(e.target as Element).closest('button,a,input,select,textarea,label,summary'))e.currentTarget.querySelector<HTMLButtonElement>('.rowOpen')?.click()}}>
        {labels.map((label,j)=>columnVisibility[label]===false?null:
          <td key={label} className={label===primary?'primary':undefined} data-label={label} dangerouslySetInnerHTML={{__html:item.html[j]}}/>)}
      </tr>
    })}</tbody></table></div>}
    {!total&&<p className="flowEmpty" role="status">沒有符合條件的資料。<button type="button" onClick={()=>{
      resetPage();table.resetColumnFilters(true);table.setGlobalFilter('')
    }}>清除篩選</button></p>}
    {count>1&&<nav aria-label="表格分頁" className="gridPager">
      <button disabled={!table.getCanPreviousPage()} onClick={()=>page(-1)}>上一頁</button>
      <span>{pagination.pageIndex+1} / {count}</span>
      <button disabled={!table.getCanNextPage()} onClick={()=>page(1)}>下一頁</button>
    </nav>}
  </div>
}
