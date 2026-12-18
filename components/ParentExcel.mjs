import {columns, types, subjects, states, manual, multiBlank, optionTypes} from './ParentTools.mjs'

function download(data,name,type){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type}))
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}

async function workbook(){
  const xlsx=await import('exceljs')
  return new (xlsx.default||xlsx).Workbook()
}
export async function exportBank(db,qs,kind){
  if(kind==='json'){
    download(JSON.stringify(qs,null,2),'知芽-题库.json','application/json')
    return
  }
  const wb=await workbook()
  const ws=wb.addWorksheet('题库',{views:[{state:'frozen',ySplit:1}]})
  ws.columns=Object.entries(columns).map(([key,header])=>({key,header,width:['prompt','explanation','hints'].includes(key)?40:18}))
  for(const q of qs){
    ws.addRow({...q,parts:q.parts?.join('|'),diagram:q.diagram?JSON.stringify(q.diagram):'',type:types[q.type],options:q.options?.join('|'),hints:q.hints.join('|'),strict:q.strict?'是':'否',status:states[q.status]})
  }
  const ls=wb.addWorksheet('课时目录')
  ls.columns=['课时编号','学科','单元','课时'].map((header,i)=>({header,width:i<2?14:35}))
  db.lessons.forEach(l=>ls.addRow([l.id,subjects[l.subject],l.unit,l.title]))
  const tips=wb.addWorksheet('填写说明')
  tips.columns=[{header:'题型',width:22},{header:'说明',width:88}]
  for(const [type,name] of Object.entries(types))tips.addRow([name,
    manual.includes(type)?'在参考答案中写明评分要点，由管理员批改。':
    multiBlank.includes(type)?'题干用三个下划线 ___ 代表每个空。答案按顺序用半角 | 分隔。':
    type==='match'?'选项填左列文字。答案填对应的右列文字。各项用半角 | 分隔。':
    type==='sort'?'选项和答案均用半角 | 分隔，答案填写正确顺序。':
    type==='judge'?'答案填正确或错误。':
    type==='dictation'?'提供美式朗读文本或已上传的音频地址。':
    optionTypes.includes(type)?'填写选项原文，选项、多选答案用半角 | 分隔。':'填写标准答案。'
  ])
  tips.addRow(['状态','可填草稿或已发布，留空为草稿。星级为 1 到 5，分值以管理员的积分规则为准。'])
  tips.addRow(['提示','不同层级的提示用半角 | 分隔。题干中支持 $公式$。'])
  tips.addRow(['示例','课时编号请参照课时目录。题库第一页仅写数据，不要输入 Excel 公式。'])
  for(const sheet of wb.worksheets){
    const row=sheet.getRow(1)
    row.font={bold:true,color:{argb:'FFFFFFFF'}}
    row.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF955329'}}
    row.height=24
  }
  download(await wb.xlsx.writeBuffer(),qs.length?'知芽-题库.xlsx':'知芽-导入模板.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
}

export async function readBank(file){
  if(file.size>5*1024*1024)throw Error('文件超过 5 MB，请分批导入')
  if(/\.json$/i.test(file.name)){
    const rows=JSON.parse(await file.text())
    if(!Array.isArray(rows))throw Error('JSON 最外层需为数组')
    return rows.map((raw,i)=>({raw,line:i+1}))
  }
  if(!/\.xlsx$/i.test(file.name))throw Error('仅支持 .xlsx 或 .json 文件')
  const wb=await workbook()
  await wb.xlsx.load(await file.arrayBuffer())
  const ws=wb.worksheets[0]
  if(!ws||!ws.getRow(1).values.includes('课时编号'))throw Error('请使用知芽的 Excel 模板')
  const rows=[]
  ws.eachRow((row,line)=>{
    if(line===1)return
    const raw={}
    let error=''
    row.eachCell((cell,n)=>{
      const key=ws.getRow(1).getCell(n).text
      if(!Object.values(columns).includes(key))return
      if(cell.formula)error='请使用纯文字或数值，不支持 Excel 公式'
      raw[key]=cell.text
    })
    rows.push({raw,line,error})
  })
  return rows
}
