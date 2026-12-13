export const types = {
  multipart:'一题多问',single:'单选',multiple:'多选',judge:'判断',fill:'填空',blanks:'多空填空',sort:'排序',match:'连线',
  calculate:'计算',equation:'方程',application:'应用',geometry:'图形',dictation:'听写',spell:'拼写',
  cloze:'完形填空',reading:'阅读组合',translation:'翻译',writing:'写作',speaking:'跟读',steps:'解题过程'
}
export const states={published:'已发布',draft:'草稿',archived:'回收站'}
export const subjects={math:'数学',english:'英语'}
export const manual=['translation','writing','speaking','steps']
export const optionTypes=['single','multiple','sort','match']
export const multiBlank=['blanks','cloze','reading']
export const kindLabels={dailyChallenge:'每日挑战',weeklyChallenge:'每周挑战',daily:'今日任务',review:'复习',free:'自由练习',exam:'考试',test:'专项测试',diagnostic:'测评'}
export const columns={
  lessonId:'课时编号',type:'题型',level:'星级',minutes:'分钟',parts:'分问',diagram:'图示数据',prompt:'题干',options:'选项',answer:'参考答案',
  hints:'提示',explanation:'解析',speak:'朗读文本',strict:'严格匹配',status:'状态',image:'图片',audio:'音频'
}
const arr=v=>(Array.isArray(v)?v:String(v??'').split('|')).map(x=>String(x).trim())
const split=v=>arr(v).filter(Boolean)
const fromLabel=(labels,v)=>Object.keys(labels).find(k=>k===v || labels[k]===v)
export function normalize(raw){
  if(!raw||typeof raw!=='object') throw Error('请提供题目对象')
  const v=Object.fromEntries(Object.entries(columns).map(([k,z])=>[k,raw[k]??raw[z]]))
  const q={
    lessonId:String(v.lessonId??'').trim(),type:fromLabel(types,v.type),level:Number(v.level),minutes:Number(v.minutes||v.level),
    prompt:String(v.prompt??'').trim(),answer:arr(v.answer).join('|'),hints:split(v.hints),explanation:String(v.explanation??'').trim(),
    strict:['是','1','true'].includes(String(v.strict).toLowerCase()),status:fromLabel(states,v.status||'draft')
  }
  for(const k of ['speak','image','audio'])if(v[k])q[k]=String(v[k]).trim()
  if(q.type==='multipart')q.parts=split(v.parts)
  if(v.diagram){
    const d=typeof v.diagram==='string'?JSON.parse(v.diagram):v.diagram
    if(!['triangle','trapezoid','parallelogram','frame','bars','grid','estimate'].includes(d.kind))throw Error('未知图示')
    if(d.kind==='bars'&&(!Array.isArray(d.values)||d.values.length<2||d.values.length>10||!d.values.every(n=>Number.isFinite(n)&&n>0)||!Array.isArray(d.labels)||d.labels.length!==d.values.length||!d.labels.every(n=>typeof n==='string')))throw Error('统计图数据有误')
    if(['grid','estimate'].includes(d.kind)&&![d.x,d.h].every(n=>Number.isInteger(n)&&n>=1&&n<=80))throw Error('网格大小有误')
    q.diagram=d
  }
  if(optionTypes.includes(q.type))q.options=split(v.options)
  if(q.type==='judge')q.options=['正确','错误']
  if(q.type==='match'){
    const labels=q.answer.split('|')
    q.rights=[...labels.slice(-1),...labels.slice(0,-1)]
  }
  return q
}
export function issue(q,lessons){
  const {options:o=[],answer,type}=q, parts=answer.split('|')
  if(!lessons.some(l=>l.id===q.lessonId))return '找不到课时编号'
  if(!type)return '题型无法识别'
  if(!q.status)return '状态应为草稿、已发布或回收站'
  if(!Number.isInteger(q.level)||q.level<1||q.level>5)return '星级为 1 到 5 的整数'
  if(!Number.isInteger(q.minutes)||q.minutes<1||q.minutes>120)return '预计用时为 1 到 120 分钟'
  if(!q.prompt||!answer||parts.some(x=>!x))return '请补齐题干和答案'
  if(type==='multipart'&&(!q.parts||q.parts.length<2||q.parts.length!==parts.length))return '请为每一小问填写一个答案'
  if(!q.explanation)return '请补充解析'
  if([q.image,q.audio].some(x=>x&&!/^(?:\/(?!\/)|https:\/\/)/.test(x)))return '图片或音频地址不支持'
  if(optionTypes.includes(type)&&(o.length<2 || new Set(o).size!==o.length))return '至少提供两个不同选项'
  if(['single','judge','multiple','sort'].includes(type) && parts.some(x=>!o.includes(x)))return '请填写完整的选项文字作为答案'
  if(['single','judge'].includes(type) && parts.length!==1)return '只允许一个答案'
  if(['multiple','sort','match'].includes(type)&&new Set(parts).size!==parts.length)return '答案有重复项'
  if(['sort','match'].includes(type)&&o.length!==parts.length)return '每个选项都要对应一个答案'
  if(multiBlank.includes(type)&&(q.prompt.match(/_{3,}/g)||[]).length!==parts.length)return '题干中 ___ 的个数需与答案数量一致'
  if(type==='dictation'&&!q.speak&&!q.audio)return '听写题请提供朗读文本或音频'
  return ''
}
export function analyze(rows, db) {
  const key=q=>JSON.stringify([q.lessonId,q.prompt.trim(),q.parts])
  const seen=new Set(db.questions.filter(q=>q.status!=='archived').map(key))
  return rows.map(({line,raw,error})=>{
    try{
      const q=normalize(raw)
      const problem=error||issue(q,db.lessons)||(seen.has(key(q))?'与已有题目或前一行重复':'')
      if(!problem) seen.add(key(q))
      return {line,q,problem}
    }catch(e){return {line,problem:e.message}}
  })
}
