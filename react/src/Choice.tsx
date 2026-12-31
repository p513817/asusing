import Select from 'react-select'
import {useId,useMemo,useState} from 'react'

type Option={value:string;label:string}
type Props={renderValue?:(text:string)=>React.ReactNode;filter?:(option:Option,input:string)=>boolean;id?:string;label:string;value:string|string[];options:Option[];change:(value:string)=>void;placeholder?:string;search?:boolean;disabled?:boolean
  freeInput?:{text:string;action:string;accept:()=>void;change:(text:string)=>void}
}

export function Choice({renderValue,filter,id,label,value,options,change,placeholder,search=false,disabled=false,freeInput}:Props){
  const multi=Array.isArray(value)
  const selected=multi?options.filter(o=>value.includes(o.value)):null
  const names=selected?.map(o=>o.label)
  const uid=useId()
  const [host,setHost]=useState<HTMLDivElement|null>(null)
  const [keyboard,setKeyboard]=useState(false)
  const action=freeInput?.action
  const choices=useMemo(()=>{
    if(!action)return options
    // Reset react-select's focused option when the query changes, even after a list item was highlighted.
    return [{label:action,value:''},...options.map(o=>({...o}))]
  },[action,options])
  return <div className="clubChoice" ref={setHost} data-value={value}
    onPointerDownCapture={()=>setKeyboard(false)} onPointerMoveCapture={keyboard?()=>setKeyboard(false):undefined}>
    <Select<Option,boolean> inputId={id||uid} instanceId={uid} aria-label={label} unstyled classNamePrefix="choice"
      filterOption={action?((option,input)=>!option.value||!filter||filter(option,input)):filter}
      inputValue={freeInput?.text} tabSelectsValue={!freeInput}
      onInputChange={(text,meta)=>{if(meta.action==='input-change')freeInput?.change(text)}}
      menuIsOpen={freeInput&&!choices.length?false:undefined}
      onKeyDown={()=>{if(multi)setKeyboard(true)}}
      classNames={{menuPortal:()=>multi?(keyboard?'multiChoicePortal keyboardNav':'multiChoicePortal'):id?id+'Portal':''}}
      isMulti={multi} hideSelectedOptions={false} closeMenuOnSelect={!multi} blurInputOnSelect={!multi}
      isClearable={false} options={choices} value={selected??options.find(o=>o.value===value)??null} isDisabled={disabled}
      controlShouldRenderValue={!multi} backspaceRemovesValue={!multi}
      isSearchable={search} placeholder={names?.length?<span className="choiceSummary">
        <span>{names.slice(0,2).join('、')}</span>
        {names.length>2&&<small>另 {names.length-2} 位</small>}
      </span>:placeholder??(search?'輸入關鍵字…':'請選擇')} noOptionsMessage={()=>'沒有符合的選項'}
      ariaLiveMessages={{
        guidance:({context,isSearchable})=>context==='menu'?'使用上下鍵移動，Enter 選取，Esc 收合。':
          (freeInput?'可直接輸入姓名或搜尋班級。':isSearchable?'可輸入關鍵字搜尋。':'')+'按向下鍵展開選項。',
        onChange:({label,labels,action})=>action==='deselect-option'||action==='remove-value'||action==='pop-value'?'已取消選取':label||labels?.length?'已選取'+(label||labels.join('、')):'',
        onFilter:({resultsMessage})=>resultsMessage,
        onFocus:({label,isSelected,isAppleDevice})=>isAppleDevice?label+(isSelected?'，已選取':''):''
      }}
      screenReaderStatus={({count})=>'共 '+count+' 個選項'}
      formatOptionLabel={(o,meta)=>meta.context==='menu'?<span data-choice={o.value}>{o.label}</span>:renderValue?.(o.label)??o.label}
      menuPlacement={freeInput?'top':'auto'} menuPosition="fixed" maxMenuHeight={264} minMenuHeight={100}
      components={freeInput&&(freeInput.text||value||!options.length)?{DropdownIndicator:null}:undefined}
      menuPortalTarget={host?.closest('dialog')||host?.ownerDocument.body}
      onChange={(next,meta)=>{
        if(action&&next&&'value' in next&&!next.value){freeInput.accept();return}
        if(next&&'value' in next){if(next.value!==value)change(next.value);return}
        const option='removedValue' in meta?meta.removedValue:'option' in meta?meta.option:null
        if(option&&option.value!==value)change(option.value)
      }}/>
  </div>
}
