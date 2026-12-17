import {buildMath} from './mathBank.mjs'
import {math} from "./seedMath.mjs"
import {english} from "./seedEnglish.mjs"
import {vocab} from "./seedWords.mjs"
export const lessons=[],questions=[]
export const words=vocab.trim().split("\n").map(line=>{
  const [n,word,ipa,meaning,forms,phrase,example]=line.trim().split("|")
  return {lessonId:'e'+n,word,ipa:'/'+ipa+'/',meaning,forms,phrase,example}
})
const units=['小数的乘法与除法','小数的应用','平均数','制订旅行方案','面积的计算','课间体育活动','因数与倍数','数学广场','复习']
const modules='字母 自然拼读 国际音标 基础词汇 词性 名词 限定词 代词 动词 句子结构 基础句型 时态 形容词与副词 介词 连词 固定搭配 易混辨析 构词法 听力 口语 阅读 翻译 写作 初中衔接'.split(' ')
function collect(subject,unit,n,title,note,example,pitfall,entries){
  const id=(subject==='math'?'m':'e')+n+(n===28 && title.startsWith('理一理')?'-review':'')
  lessons.push({id,subject,unit,title,...(subject==='math'?{page:n}:{}),note,example,pitfall})
  entries.forEach(([level,type,prompt,answer,explanation,options,extras={}],index)=>{
    const q={id:id+'-'+(index+1),lessonId:id,type,level,minutes:level,prompt,answer:String(answer),hints:[note, pitfall],explanation,version:1,status:'published',...extras}
    if(options) q.options=options.split('|')
    if(type==='judge') q.options=['正确','错误']
    if(type==='match'){ const rights=q.answer.split('|'); q.rights=[...rights.slice(-1),...rights.slice(0,-1)] }
    questions.push(q)
  })
}
for(const [u,n,...parts] of math) collect('math',units[u-1],n,...parts)
export const previousMath=questions.slice()
questions.splice(0,questions.length,...buildMath(previousMath))
for(const [n,...parts] of english) collect('english',modules[n-1],n,...parts)
// Keep original question snapshots stable for versioned imports.
lessons.find(l=>l.id==='e20').title='礼貌问答与情景对话'


