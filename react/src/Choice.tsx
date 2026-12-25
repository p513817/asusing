import Select from 'react-select'
import {useId,useState} from 'react'

type Option={value:string;label:string}
type Props={renderValue?:(text:string)=>React.ReactNode;id?:string;label:string;value:string|string[];options:Option[];change:(value:string)=>void;placeholder?:string;search?:boolean;disabled?:boolean}

export function Choice({renderValue,id,label,value,options,change,placeholder,search=false,disabled=false}:Props){
  const multi=Array.isArray(value)
  const uid=useId()
  const [host,setHost]=useState<HTMLDivElement|null>(null)
  return <div className="clubChoice" ref={setHost} data-value={value}>
    <Select<Option,boolean> inputId={id||uid} instanceId={uid} aria-label={label} unstyled classNamePrefix="choice"
      classNames={{menuPortal:()=>id?id+'Portal':''}}
      isMulti={multi} hideSelectedOptions={false} closeMenuOnSelect={!multi} blurInputOnSelect={!multi}
      isClearable={false} options={options} value={multi?options.filter(o=>value.includes(o.value)):options.find(o=>o.value===value)??null} isDisabled={disabled}
      isSearchable={search} placeholder={placeholder??(search?'輸入關鍵字…':'請選擇')} noOptionsMessage={()=>'沒有符合的選項'}
      ariaLiveMessages={{
        guidance:({context,isSearchable})=>context==='menu'?'使用上下鍵移動，Enter 選取，Esc 收合。':
          (isSearchable?'可輸入關鍵字搜尋。':'')+'按向下鍵展開選項。',
        onChange:({label,labels,action})=>action==='deselect-option'||action==='remove-value'||action==='pop-value'?'已取消選取':label||labels?.length?'已選取'+(label||labels.join('、')):'',
        onFilter:({resultsMessage})=>resultsMessage,
        onFocus:({label,isSelected,isAppleDevice})=>isAppleDevice?label+(isSelected?'，已選取':''):''
      }}
      screenReaderStatus={({count})=>'共 '+count+' 個選項'}
      formatOptionLabel={(o,meta)=>meta.context==='menu'?<span data-choice={o.value}>{o.label}</span>:renderValue?.(o.label)??o.label}
      menuPlacement="auto" menuPosition="fixed" maxMenuHeight={264} minMenuHeight={100}
      menuPortalTarget={host?.closest('dialog')||host?.ownerDocument.body}
      onChange={(next,meta)=>{
        if(next&&'value' in next){if(next.value!==value)change(next.value);return}
        const option='removedValue' in meta?meta.removedValue:'option' in meta?meta.option:null
        if(option&&option.value!==value)change(option.value)
      }}/>
  </div>
}
