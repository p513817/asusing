import {readSheet,type Cell} from 'read-excel-file/browser'
import writeXlsxFile,{type Row} from 'write-excel-file/browser'

const columns=['上課日期','課程名稱','群組','老師','開始時間','結束時間','地點','課程類型','日期狀態','課綱','回家作業']
const aliases=new Map([['日期','上課日期'],['課名','課程名稱'],['班別','群組'],['講師','老師'],['類型','課程類型']])
const widths=[16,30,16,26,14,14,24,16,14,48,44]
export type CourseRecord={line:number;values:string[];hasGroupColumn:boolean}

export function downloadCourses(rows:string[][],template=false){
  const header:Row=columns.map((value,i)=>({value,fontWeight:'bold',textColor:'#FFFFFF',
    backgroundColor:i<2?'#244E45':'#506B72',height:24,alignVertical:'center'}))
  const data:Row[]=rows.map(row=>row.map(value=>({value,type:String,wrap:true,alignVertical:'top'})))
  return writeXlsxFile([header,...data],{
    sheet:'課程',columns:widths.map(width=>({width})),stickyRowsCount:1
  },{worker:false}).toFile(template?'課程匯入範本.xlsx':'課程清單.xlsx')
}

function valueOf(cell:Cell|null,line:number){
  if(cell?.formula!=null)throw Error('第 '+line+' 列含公式，請複製後貼上為值。')
  return cell?.value??''
}
function toText(cell:Cell|null,line:number,i:number){
  const value=valueOf(cell,line)
  const text=String(value).trim()
  if(i===0){
    if(value instanceof Date)return value.toISOString().slice(0,10)
    return text.replace(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/,(_,y,m,d)=>y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0'))
  }
  if(i===4||i===5){
    // Excel stores a clock time as a fraction of a day, sometimes decoded as a UTC date.
    if(value instanceof Date||typeof value==='number'){
      const minutes=value instanceof Date?(value.getTime()%86400000+86400000)%86400000/60000:value*1440
      if(minutes<0||minutes>=1440||Math.abs(minutes-Math.round(minutes))>1e-6)throw Error('第 '+line+' 列請使用 24 小時制，精確到分鐘。')
      return new Date(Math.round(minutes)*60000).toISOString().slice(11,16)
    }
    return text.replace(/^(\d):/,'0$1:')
  }
  return text
}

export async function readCourses(file:File):Promise<CourseRecord[]>{
  if(!/\.xlsx$/i.test(file.name)||!file.size||file.size>2*1024*1024)throw Error('請選擇 2 MB 以內、含課程資料的 .xlsx 檔。')
  const rows=await readSheet(file,1,{detailed:true,worker:false}).catch(()=>{
    throw Error('無法讀取檔案，請用 Excel 另存為未加密的 .xlsx 檔。')
  })
  const header=(rows[0]||[]).map(cell=>{
    const title=String(valueOf(cell,1)).trim()
    return aliases.get(title)??title
  })
  for(const name of header){
    if(!name)continue
    if(!columns.includes(name))throw Error('不認得欄名「'+name+'」，請對照範本修改或移除。')
    if(header.indexOf(name)!==header.lastIndexOf(name))throw Error('「'+name+'」欄重複，請只保留一欄。')
  }
  const indices=columns.map(name=>header.indexOf(name))
  if(indices[0]<0||indices[1]<0)throw Error('第一列需包含「上課日期」和「課程名稱」，請對照範本修改。')
  const records:CourseRecord[]=[]
  rows.slice(1).forEach((row,r)=>{
    const line=r+2
    if(row.some((cell,j)=>!header[j]&&valueOf(cell,line)!==''))throw Error('第 '+line+' 列有資料缺少欄名，請檢查第一列。')
    const values=indices.map((j,i)=>toText(row[j],line,i))
    if(values.some(Boolean))records.push({line,values,hasGroupColumn:indices[2]>=0})
  })
  if(!records.length)throw Error('第一張工作表沒有課程，請在欄名下方填寫資料。')
  if(records.length>200)throw Error('每次最多匯入 200 堂，請拆成多個檔案。')
  return records
}
