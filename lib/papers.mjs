import {issue,normalize} from '../components/ParentTools.mjs'

export function draftQuestion(raw,lessons,edited=false){
 const {lessonId,type,level,minutes,prompt,answer,options,explanation,parts,hints,speak,strict}=raw
 const media=edited?{diagram:raw.diagram,image:raw.image,audio:raw.audio}:{}
 const q=normalize({...media,lessonId,type,level,minutes,prompt,answer,options,explanation,parts,hints,speak,strict,status:'published'})
 const error=issue(q,lessons.filter(l=>!l.hidden))
 if(error||JSON.stringify(q).length>12000||[...q.options||[],...q.parts||[]].some(x=>x.includes('|')))throw Error(error||'题目过长或选项包含分隔符')
 return q
}
export const signature=q=>JSON.stringify([q.prompt,q.parts]).replace(/\s/g,'')
export function split(n,weights){
 if(!Number.isInteger(n)||n<1||n>200)throw Error('请输入 1 到 200 的整数题量')
 if(weights.some(w=>!Number.isFinite(w)||w<0)||weights.reduce((a,b)=>a+b,0)!==100)throw Error('各项比例之和应为 100%')
 const exact=weights.map(w=>n*w/100),a=exact.map(Math.floor)
 const order=exact.map((v,k)=>k).sort((i,j)=>(exact[j]-a[j])-(exact[i]-a[i]))
 for(const k of order.slice(0,n-a.reduce((x,y)=>x+y,0)))a[k]++
 return a
}
export function history(db,days){
 const seen=new Set(),wrong=new Map(),weak=new Map(),kinds=new Map()
 const latest=new Map()
 const cutoff=days?Date.parse(db.today)-(days-1)*86400000-28800000:0
 const add=(m,k,n)=>m.set(k,(m.get(k)||0)+n)
 for(const i of [...db.tasks,...db.history,...db.exams.filter(e=>e.status==='finished').flatMap(e=>e.items)]){
   if(!i.attempts.length)continue
   const q=i.question
   seen.add(q.id)
   if(i.pending||i.attempts[0].at<cutoff)continue
   const fail=i.attempts.some(a=>a.correct===false)
   const n=(fail?3:0)+i.hints.length
   if(fail&&(!latest.has(q.id)||latest.get(q.id)<i.attempts[0].at)){
     latest.set(q.id,i.attempts[0].at)
     wrong.set(q.id,{...q,snapshot:i.id})
   }
   if(n){add(weak,q.lessonId,n);add(kinds,q.lessonId+'|'+q.type,n)}
 }
 return {seen,wrong,weak,kinds}
}
export const sources=['原题','同类变式','薄弱巩固','综合巩固']
export function plan(pool,h,f,ai=false){
 const n=+f.count,target=ai&&f.focus
 const counts=target?split(n,f.ratio):[0,0,0,n]
 if(target){
   const available=new Set(pool.filter(q=>h.wrong.has(q.id)).map(signature)).size
   const missing=Math.max(0,counts[0]-available)
   counts[0]-=missing
   counts[1]+=missing
 }
 const levels=f.distribute?split(n,f.weights):null
 if(!Number.isInteger(n)||n<1||n>200)throw Error('题量应为 1 到 200 的整数')
 let fresh=ai?Math.round(n*f.original/100):0
 if(fresh<0||fresh>n-counts[0]||!Number.isInteger(fresh))throw Error('新题比例不能占用历史原题的份额')
 const candidates=pool.map(q=>({q,t:Math.random()}))
 const originals=pool.filter(q=>h.wrong.has(q.id)).map(q=>({q:h.wrong.get(q.id),t:Math.random()}))
 const used=new Set(),picked=new Set(),freq=new Map(),slots=[]
 const weak=q=>h.weak.get(q.lessonId)||0
 const weight=q=>h.kinds.get(q.lessonId+'|'+q.type)||0
 if(target&&!pool.some(q=>h.wrong.has(q.id)||weight(q)))throw Error('范围内没有错题或提示记录，请扩大范围或选择自定义卷')
 for(const [k,total] of counts.entries())for(let z=0;z<total;z++){
   const make=k!==0&&fresh>0
   const valid=(k===0?originals:candidates).filter(({q})=>(make||(!picked.has(q.id)&&!used.has(signature(q))))&&(!levels||levels[q.level-1]>0)&&
     (k===0?h.wrong.has(q.id):k===1?weight(q)>0&&(make||!h.wrong.has(q.id)):k===2?weak(q)>0&&(make||!h.wrong.has(q.id)):true))
   const rank=({q,t})=>(freq.get(q.lessonId)||0)*100+(f.unseen&&h.seen.has(q.id)&&!make?10000:0)+t-
      (target&&k<3?Math.min(50,weak(q)+weight(q)):0)+(k===1&&make&&!h.wrong.has(q.id)?60:0)
   const ranked=valid.map(item=>({item,score:rank(item)})).sort((a,b)=>a.score-b.score)
   if(!valid.length)throw Error((target?sources[k]:'题库')+'题量不足，请调整筛选、数量或比例')
   const {q}=ranked[0].item
   if(make)fresh--
   else {used.add(signature(q));picked.add(q.id)}
   if(levels)levels[q.level-1]--
   freq.set(q.lessonId,(freq.get(q.lessonId)||0)+1)
   slots.push({q,make,alternatives:make||!ai||k===0?[]:ranked.slice(1).map(x=>x.item.q).filter(x=>x.level===q.level&&x.lessonId===q.lessonId&&x.type===q.type&&(!f.unseen||h.seen.has(x.id)===h.seen.has(q.id))).slice(0,20),source:target?sources[k]:'自定义',weight:weight(q)})
 }
 for(const slot of slots){
   slot.alternatives=slot.alternatives.filter(q=>!picked.has(q.id)&&!used.has(signature(q))).slice(0,2)
   for(const q of slot.alternatives)used.add(signature(q))
 }
 return slots
}
