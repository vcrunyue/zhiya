export const initialRules={stars:[10,20,30,60,100],hint:50,daily:150,weekly:200,rate:10}
const legacy={stars:[10,20,30,40,50],hint:50,daily:100,weekly:100,rate:10}

// Percentages are integers. Apply every factor before rounding once.
export function validateRules(rule){
 const within=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max
 if(!Array.isArray(rule?.stars)||rule.stars.length!==5||!rule.stars.every(v=>within(v,1,10000)))return '各星级请填写 1 至 10000 的整数'
 if(!within(rule.hint,0,100))return '提示后保留比例应为 0 至 100 的整数'
 if(!within(rule.daily,1,1000)||!within(rule.weekly,1,1000))return '挑战倍率应在 0.01 至 10 倍之间，最多两位小数'
 if(!within(rule.rate,1,10000))return '每分钟积分应为 1 至 10000 的整数'
 return ''
}
export function terms(i,rule){
 const multiplier=i.kind==='dailyChallenge'?rule.daily:i.kind==='weeklyChallenge'?rule.weekly:100
 return {base:rule.stars[i.question.level-1],multiplier,hint:rule.hint}
}
export function score(i,rule,hinted=i.hints.length>0||!!i.sharedHint,correct=1,count=1){
 if(!i.eligible)return 0
 const t=i.terms||terms(i,rule)
 return Math.floor(t.base*t.multiplier*(hinted?t.hint:100)*correct/(10000*count))
}
export function initializeRules(db){

 if(db.rules){
   const r=db.rules
   // Keep a family's custom settings and any agreed terms on started work.
   if(r.revision===0&&r.stars.join(',')==='5,10,20,50,100'){
     r.stars=[...initialRules.stars]
     r.revision++
   }
   return
 }
 db.rules={...structuredClone(initialRules),revision:0}
 for(const i of db.items){
  if(i.eligible&&(!i.done||i.pending)&&(i.pending||i.attempts.length||i.hints.length||i.seconds||i.draft||i.sketch||i.period))i.terms=terms(i,legacy)
 }
 for(const e of db.exams)if(['running','pending'].includes(e.status))for(const i of e.items)i.terms=terms(i,legacy)
 for(const r of db.wallet.requests)r.points??=r.minutes*legacy.rate
}
