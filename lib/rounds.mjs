export const sameQuestion=(a,b)=>a.id===b.id&&a.version===b.version
export function currentRound(items,questions,mode){
 const id=questions[0]?.lessonId
 const latest=items.findLast(i=>i.mode===mode&&i.question.lessonId===id)
 if(!latest)return []
 const versions=new Map(questions.map(q=>[q.id,q.version]))
 return items.filter(i=>i.round===latest.round&&versions.has(i.question.id)&&(versions.get(i.question.id)===i.question.version||i.done||i.attempts.length||i.draft||i.sketch||i.hints.length||i.seconds))
}
