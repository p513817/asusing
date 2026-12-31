import readXlsxFile,{type Cell,type DetailedSheet} from 'read-excel-file/browser'
import writeXlsxFile,{type Row} from 'write-excel-file/browser'

const columns=['上課日期','課程名稱','群組','老師','開始時間','結束時間','地點','課程類型','日期狀態','回家作業','課程編號']
const linkColumns=['課程編號','資源名稱','資源連結']
const aliases=new Map([['日期','上課日期'],['課名','課程名稱'],['班別','群組'],['講師','老師'],['類型','課程類型']])
type Resource={sheet:string;line:number;name:string;url:string}
export type CourseRecord={line:number;values:string[];hasGroupColumn:boolean;resources:Resource[];legacyOutline:string}
type ExportCourse={values:string[];links:[string,string][]}

function worksheet(sheet:string,labels:string[],widths:number[],rows:string[][]){
  const header:Row=labels.map((value,i)=>({value,fontWeight:'bold',textColor:'#FFFFFF',
    backgroundColor:value==='課程編號'?'#934322':i<2?'#244E45':'#506B72',height:24,alignVertical:'center'}))
  const data:Row[]=rows.map(row=>row.map(value=>({value,type:String,wrap:true,alignVertical:'top'})))
  return {sheet,data:[header,...data],columns:widths.map(width=>({width})),stickyRowsCount:1}
}

export function downloadCourses(rows:ExportCourse[],template=false){
  const resources:string[][]=[]
  const courses=rows.map(({values,links},i)=>{
    // IDs belong to this workbook only. Sorting either sheet keeps the association intact.
    const code='C'+String(i+1).padStart(3,'0')
    for(const [name,url] of links)resources.push([code,name,url])
    return [...values,code]
  })
  return writeXlsxFile([
    worksheet('課程',columns,[16,30,16,26,14,14,24,16,14,44,16],courses),
    worksheet('課程資源',linkColumns,[16,32,68],resources)
  ],{worker:false}).toFile(template?'課程匯入範本.xlsx':'課程清單.xlsx')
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

function headerNames(rows:Cell[][]){
  return (rows[0]||[]).map(cell=>String(cell?.value??'').trim()).map(title=>aliases.get(title)??title)
}
function readHeader(rows:Cell[][],fields:string[]){
  rows[0]?.forEach(cell=>valueOf(cell,1))
  const header=headerNames(rows)
  for(const name of header){
    if(!name)continue
    if(!fields.includes(name))throw Error('不認得欄名「'+name+'」，請對照範本修改或移除。')
    if(header.indexOf(name)!==header.lastIndexOf(name))throw Error('「'+name+'」欄重複，請只保留一欄。')
  }
  return header
}
function checkRow(row:Cell[],header:string[],line:number){
  if(row.some((cell,j)=>!header[j]&&valueOf(cell,line)!==''))throw Error('第 '+line+' 列有資料缺少欄名，請檢查第一列。')
}
function readLessons(rows:Cell[][]){
  const header=readHeader(rows,[...columns,'課綱'])
  const indices=columns.map(name=>header.indexOf(name))
  const legacy=header.indexOf('課綱')
  if(indices[0]<0||indices[1]<0)throw Error('第一列需包含「上課日期」和「課程名稱」，請對照範本修改。')
  const records:CourseRecord[]=[]
  rows.slice(1).forEach((row,r)=>{
    const line=r+2
    checkRow(row,header,line)
    const values=indices.map((j,i)=>toText(row[j],line,i))
    const legacyOutline=String(valueOf(row[legacy],line)).trim()
    if(values.some(Boolean)||legacyOutline)records.push({line,values,hasGroupColumn:indices[2]>=0,resources:[],legacyOutline})
  })
  if(!records.length)throw Error('沒有課程，請在欄名下方填寫資料。')
  if(records.length>200)throw Error('每次最多匯入 200 堂，請拆成多個檔案。')
  return records
}

function attachResources({sheet,cells:rows}:DetailedSheet,byCode:Map<string,CourseRecord>){
  if(!rows.length)return
  const header=readHeader(rows,linkColumns)
  const indices=linkColumns.map(name=>header.indexOf(name))
  if(indices.includes(-1))throw Error('第一列需包含「課程編號」、「資源名稱」和「資源連結」。')
  rows.slice(1).forEach((row,i)=>{
    const line=i+2
    checkRow(row,header,line)
    const [code,name,url]=indices.map(j=>String(valueOf(row[j],line)).trim())
    if(!code&&!name&&!url)return
    if(!code)throw Error('第 '+line+' 列，請填寫課程編號。')
    const course=byCode.get(code)
    if(!course)throw Error('第 '+line+' 列，找不到課程編號「'+code+'」，請對照「課程」工作表。')
    course.resources.push({sheet,line,name,url})
  })
}

export async function readCourses(file:File){
  if(!/\.xlsx$/i.test(file.name)||!file.size||file.size>2*1024*1024)throw Error('請選擇 2 MB 以內、含課程資料的 .xlsx 檔。')
  const sheets=await readXlsxFile(file,{detailed:true,worker:false}).catch(()=>{
    throw Error('無法讀取檔案，請用 Excel 另存為未加密的 .xlsx 檔。')
  })
  const main=sheets.find(s=>s.sheet==='課程')??sheets.find(s=>{
    const names=headerNames(s.cells)
    return names.includes('上課日期')&&names.includes('課程名稱')
  })??sheets[0]
  const records=readLessons(main?.cells??[])
  const byCode=new Map<string,CourseRecord>()
  for(const record of records){
    const code=record.values[10]
    if(!code)continue
    const other=byCode.get(code)
    if(other)throw Error('「'+main.sheet+'」第 '+other.line+'、'+record.line+' 列的課程編號「'+code+'」重複，請分別編號。')
    byCode.set(code,record)
  }
  const ignoredSheets:string[]=[]
  let resourceSheet=''
  for(const sheet of sheets){
    if(sheet===main||!sheet.cells.length)continue
    const names=headerNames(sheet.cells)
    if(sheet.sheet!=='課程資源'&&!names.includes('資源名稱')&&!names.includes('資源連結')){
      ignoredSheets.push(sheet.sheet)
      continue
    }
    if(resourceSheet)throw Error('「'+resourceSheet+'」和「'+sheet.sheet+'」都包含資源欄位，請合併成一張課程資源工作表。')
    resourceSheet=sheet.sheet
    try{attachResources(sheet,byCode)}
    catch(error){throw Error('「'+sheet.sheet+'」'+(error instanceof Error?error.message:'工作表讀取失敗。'))}
  }
  return {records,ignoredSheets}
}
