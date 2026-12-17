export const quizSize=5
export const sameQuestion=(a,b)=>a.id===b.id&&a.version===b.version
export function currentRound(items,questions,mode){
 const id=questions[0]?.lessonId
 const latest=items.findLast(i=>i.mode===mode&&i.question.lessonId===id)
 if(!latest)return []
 const versions=new Map(questions.map(q=>[q.id,q.version]))
 return items.filter(i=>i.round===latest.round&&versions.has(i.question.id)&&(versions.get(i.question.id)===i.question.version||i.done||i.attempts.length||i.draft||i.sketch||i.hints.length||i.seconds))
}
export function quizPool(questions){
 const auto=questions.filter(q=>!['writing','translation','steps','speaking'].includes(q.type))
 return auto.length>=Math.min(quizSize,questions.length)?auto:questions
}
// Prefer unfamiliar questions, then past mistakes. Vary levels and avoid the last set.
export function sampleQuiz(questions,history,last){
 const previous=new Set(last.map(i=>i.question.id))
 const latest=new Map()
 for(const i of history){
  const at=i.attempts.at(-1)?.at
  if(at!=null&&at>=(latest.get(i.question.id)?.at??0))latest.set(i.question.id,{at,i})
 }
 const pool=quizPool(questions).map(q=>{
   const i=latest.get(q.id)?.i
   const seen=i&&sameQuestion(i.question,q)
   return {q,cost:(previous.has(q.id)?8:0)+(seen?i.correct?4:2:0)+Math.random()}
 })
 const chosen=[],levels=new Set()
 while(pool.length&&chosen.length<quizSize){
   const cost=x=>x.cost+Number(levels.has(x.q.level))
   pool.sort((a,b)=>cost(a)-cost(b))
   const {q}=pool.shift()
   chosen.push(q);levels.add(q.level)
 }
 return chosen.sort((a,b)=>a.level-b.level)
}
