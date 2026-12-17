import {createHash} from 'node:crypto'
import {isDeepStrictEqual as equal} from 'node:util'
import {issue,types,optionTypes,multiBlank} from '../components/ParentTools.mjs'
import {questions as original,lessons} from './seed.mjs'

const base = new Map(original.map(q=>[q.id,q]))
const paths = new Map()
for (const subject of ['math','english']) {
  const units = new Set()
  for (const l of lessons.filter(l=>l.subject===subject)) {
    units.add(l.unit)
    paths.set(l.id,subject+'/unit-'+String([...units].indexOf(l.unit)+1).padStart(2,'0')+'.json')
  }
}
export const files = [...new Set(paths.values())]
function check(ok,msg){if(!ok)throw Error(msg)}
const text = s=>typeof s==='string' && s.length>0 && s.length<=3000 && s.trim()===s &&
  !/[\x00-\x08\x0b-\x1f]|<\s*\/?[a-z]+[\s/>]|(?:undefined|NaN|Infinity)\b/i.test(s)
const list = a=>Array.isArray(a)&&a.length>=2&&a.length<=12&&a.every(text)
const norm = s=>s.normalize('NFKC').replace(/\s/g,'')
const shape = q=>norm([q.prompt,...q.parts||[]].join('')).replace(/\d+(\.\d+)?/g,'#')
const fields = new Set('id lessonId type level minutes prompt answer hints explanation version status options dynamic parts rights diagram image strict speak'.split(' '))
const multi = new Set(['multipart','multiple','sort','match',...multiBlank])
function validateOne(q,file) {
  check(q && typeof q==='object' && !Array.isArray(q) && Object.keys(q).every(k=>fields.has(k)),'含未知字段')
  const ref=base.get(q.id)
  check(typeof q.lessonId==="string"&&typeof q.status==="string","课时或状态无效")
  check(typeof q.id==='string' && (ref || /^ext-[me]\d+(?:-review)?-[a-z0-9-]{3,60}$/.test(q.id)&&q.id.startsWith('ext-'+q.lessonId+'-')),'请使用 ext-课时ID-唯一名称')
  check(paths.get(q.lessonId)===file && (!ref || ref.lessonId===q.lessonId),'课时或文件错误')
  // Immutable legacy catalogue may still be used as the base for a migration.
  const historical=!!ref&&equal(q,ref)
  check((Object.hasOwn(types,q.type)||historical)&&typeof q.type==='string','未知题型或已停用的提交方式')
  check(['published','draft','archived'].includes(q.status)&&Number.isSafeInteger(q.version)&&q.version>0,'状态或版本号无效')
  check(Number.isInteger(q.minutes)&&q.minutes>=1&&q.minutes<=5,'用时应为 1 到 5 分钟')
  check([q.prompt,q.answer,q.explanation].every(text)&&list(q.hints),'缺题干、答案、解析、两条提示或含无效文本')
  check(q.strict===undefined||typeof q.strict==='boolean','strict 类型错误')
  check(q.speak===undefined||text(q.speak),'朗读文本无效')
  check(!Object.hasOwn(q,'image')||q.image==='/parallel.svg','仅支持内置平行四边形图片')
  check(q.dynamic===undefined||q.dynamic===false||q.dynamic===true&&ref?.dynamic&&equal(q,ref),'改动动态题必须设 dynamic:false，转为静态题')
  const a=q.answer.split('|')
  check(a.every(text)&&(multi.has(q.type)||a.length===1),'答案数量或格式不对')
  check(q.type==='multipart'?list(q.parts):!Object.hasOwn(q,'parts'),'分问格式错误')
  if(optionTypes.includes(q.type))check(list(q.options)&&new Set(q.options.map(norm)).size===q.options.length,'选项缺失或重复')
  else if(q.type==='judge')check(equal(q.options,['正确','错误']),'判断题选项错误')
  else check(!Object.hasOwn(q,'options'),'多余选项')
  if(q.type==='multiple')check(a.length>=2,'多选至少两个答案')
  if(q.type==='match')check(list(q.rights)&&equal([...q.rights].sort(),a.sort()),'连线右栏与答案不一致')
  else check(!Object.hasOwn(q,'rights'),'多余连线字段')
  if(Object.hasOwn(q,'diagram')){
    const d=q.diagram, ints=v=>Number.isInteger(v)&&v>0&&v<=(['grid','estimate'].includes(d.kind)?80:100000)
    check(d&&typeof d==='object'&&Object.keys(d).every(k=>['kind','values','labels','x','h','y','width'].includes(k)),'图形字段错误')
    if(d.kind==='bars')check(list(d.labels)&&Array.isArray(d.values)&&d.values.length===d.labels.length&&d.values.length<=10&&d.values.every(v=>Number.isFinite(v)&&v>0&&v<=1e6)&&Object.keys(d).length===3,'统计图数据错误')
    else check(['grid','estimate','frame','triangle','trapezoid','parallelogram'].includes(d.kind)&&ints(d.x)&&ints(d.h)&&Object.entries(d).every(([k,v])=>k==='kind'||ints(v))&&(['grid','estimate'].includes(d.kind)||ints(d.y)&&ints(d.width)),'图形尺寸错误')
  }
  const error=issue(q,lessons)
  check(!error,error)
  // Only check literal two-operand arithmetic. No execution of submitted expressions.
  const m=q.type==='calculate'&&q.prompt.match(/^(?:计算|求)?\s*(\d+(?:\.\d+)?)\s*([+×÷−-])\s*(\d+(?:\.\d+)?)\s*[=。]?$/)
  if(m){
    const x=+m[1],y=+m[3],v={'+':x+y,'×':x*y,'÷':x/y,'−':x-y,'-':x-y}[m[2]]
    const [num,den='1']=q.answer.split('/')
    check(/^-?\d+(?:\.\d+)?(?:\/\d+)?$/.test(q.answer)&&Number.isFinite(v)&&Math.abs(v-num/den)<1e-9,'算式与答案不符')
    check(q.level<=2,'两数直算题星级应为 1 或 2 星')
    if(!historical&&['×','÷'].includes(m[2])){
      const heavy=[m[1],m[3]].some(s=>/\.\d{2}/.test(s))
      check(!heavy||[x,y].some(Number.isInteger)&&Number.isInteger(v),'两位小数乘除请改成凑整、估算或小数点推理题')
      check(q.level>1||!heavy&&(!m[1].includes('.')||!m[3].includes('.'))&&
        !([x,y].some(n=>n>=10)&&[x,y].some(n=>!Number.isInteger(n))&&!Number.isInteger(v)),'较复杂的小数直算请至少定为 2 星')
    }
  }
  if(q.level===1)check(q.type!=='multipart'&&q.minutes<=2,'1 星题不应为多问或预计超过 2 分钟')
  if(q.level===5)check(q.minutes>=3,'5 星拓展题用时应至少 3 分钟')
}
export function validate(catalog){
  check(catalog && equal(Object.keys(catalog).sort(),[...files].sort()),'必须包含全部已登记单元')
  const all=[],ids=new Set(),shapes=new Map(),seen=new Set()
  for(const file of files) {
    const group=catalog[file]
    check(Array.isArray(group)&&group.length>0,file+' 缺少题目')
    for(const [i,q] of group.entries()){
      try{
        validateOne(q,file)
        check(!ids.has(q.id),'ID 重复')
        ids.add(q.id)
        if(q.status!=='archived'){
          const key=shape(q)
          check(!shapes.has(key),'题干重复或只换数字，参见 '+shapes.get(key))
          shapes.set(key,q.id)
        }
        if(q.status==='published')seen.add(q.lessonId)
        all.push(q)
      }catch(e){throw Error(file+' #'+(i+1)+' '+String(q?.id).slice(0,80)+' '+e.message)}
    }
  }
  for(const l of lessons)check(seen.has(l.id),'课时缺少发布题 '+l.id)
  check(all.length<=20000,'题量超过单批上限')
  return all
}
const stable=v=>JSON.stringify(v,(_,o)=>o&&typeof o==='object'&&!Array.isArray(o)?Object.fromEntries(Object.keys(o).sort().map(k=>[k,o[k]])):o)
export const digest=v=>createHash('sha256').update(stable(v)).digest('hex')
const signature=({version,...rest})=>digest(rest)
export function merge(f,rows,previous=JSON.parse(JSON.stringify(original))){
  const old=new Map(previous.map(q=>[q.id,q])),next=new Map(rows.map(q=>[q.id,q]))
  const existing=new Map(f.questions.map((q,i)=>[q.id,i]))
  const totals={added:0,updated:0,archived:0}
  const modified=new Set()
  check(existing.size===f.questions.length,'数据库题号重复')
  const changes=[]
  for(const id of new Set([...old.keys(),...next.keys()])){
    const prev=old.get(id),q=next.get(id),i=existing.get(id),live=f.questions[i]
    if(equal(prev,q))continue
    if(prev&&q){
      check(q.lessonId===prev.lessonId,id+' 不允许移动课时')
      check(q.version>prev.version,id+' 修改题目请增加 version')
    }
    if(!prev&&live&&live.status==='archived'&&f.versions.some(v=>v.id===id&&v.lessonId===q.lessonId&&v.version===live.version-1)){
      check(q.version>live.version,id+' 恢复已移除题目请提高版本')
    }else if(!prev)check(!live,id+' 与本地题目冲突')
    else check(live&&signature(prev)===signature(live)&&prev.version===live.version,id+' 管理端有修改，停止同步')
    const item=q?structuredClone(q):{...live,status:'archived',version:live.version+1}

    check(f.lessons.some(l=>l.id===item.lessonId),id+' 正式库缺少课时')
    if(live){
      f.versions.unshift(live)
      f.questions[i]=item
    }else f.questions.push(item)
    modified.add(id)
    const kind=item.status==='archived'?'archived':live?'updated':'added'
    totals[kind]++
    changes.push({id,kind,answerChanged:!!live&&live.answer!==item.answer})
  }
  const prompts=new Map()
  for(const q of f.questions.filter(q=>q.status!=='archived')){
    const key=q.lessonId+':'+norm([q.prompt,...q.parts||[]].join(''))
    const other=prompts.get(key)
    check(!other||(!modified.has(other)&&!modified.has(q.id)),q.id+' 与本地题干重复 '+other)
    prompts.set(key,q.id)
  }
  const removed=previous.filter(q=>q.status==='published'&&next.get(q.id)?.status!=='published').length
  check(removed<=Math.max(1,Math.floor(previous.length*.05)),'单次下架超过 5%，请拆批复核')
  if(modified.size)f.bankRevision=(f.bankRevision||0)+1
  return {totals,changes}
}
