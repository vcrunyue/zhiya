import {remainingMinutes} from './minutes.mjs'
import {selected} from './selection.mjs'
import {terms,score,initializeRules,validateRules} from './rewards.mjs'
import {draftQuestion,signature} from './papers.mjs'
import {topics} from './englishMap.mjs'
import {currentRound,sampleQuiz} from './rounds.mjs'
import {changeDraft} from './sketch.mjs'
import {achievements,tierKey} from './achievements.mjs'
import {variantOf} from './mathBank.mjs'
/** Pure rank and scoring helpers. Stateful operations below run inside a single
 * SQLite write transaction; callers must roll back on a thrown exception. */
const ranks = ['黑铁', '青铜', '白银', '黄金', '铂金', '钻石']
const costs = [250, 500, 900, 1400, 2000, 2800]
export function rank(total) {
  let index = 0, stars = 0, progress = Math.max(0, Math.floor(total || 0))
  for (let i = 0; i < costs.length; i++) {
    for (let j = 1; j <= 5; j++) {
      if (progress < costs[i]) {
        return { index, stars, progress, required: costs[i], name: ranks[index], max: false }
      }
      progress -= costs[i]
      index = i
      stars = j
    }
  }
  return { index, stars, progress: costs[index], required: costs[index], name: ranks[index], max: true }
}

const dayMs = 86400000
const shanghai = ms => new Date(ms + 8 * 3600000).toISOString().slice(0,10)
const shift = (date,days) => new Date(Date.parse(date) + days*dayMs).toISOString().slice(0,10)
const validDate = date => typeof date === 'string' && /^\d{4}-\d\d-\d\d$/.test(date)
  && Number.isFinite(Date.parse(date)) && shift(date,0) === date
function ensure(ok, message) { if (!ok) throw new Error(message) }
function integer(value, min, max) {
  ensure(Number.isSafeInteger(value) && value >= min && value <= max, '数值超出范围')
  return value
}

const plain = value => String(value ?? '').normalize('NFKC').trim().replace(/\s+/g,' ')
const numeric = value => {
  // Parse finite decimals as fractions of powers of ten. Never evaluate input.
  const v = plain(value).replace(/\u2212/g, '-')
  if (v.length > 128) return null
  const m = v.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))(?:\s*\/\s*([+-]?\d+)|\s*(%))?$/)
  if (!m) return null
  const [whole, tail = ''] = m[1].split('.')
  const denominator = BigInt(m[2] ?? (m[3] ? 100 : 1)) * 10n ** BigInt(tail.length)
  return denominator !== 0n ? [BigInt(whole + tail), denominator] : null
}
export function sameNumber(a,b) {
  const v = numeric(a), w = numeric(b)
  return !!v && !!w && v[0]*w[1] === v[1]*w[0]
}

export const retired=q=>['speaking','steps','photo','recording'].includes(q.type)
const manual = new Set(['translation','writing','speaking','steps'])
const groups = new Set(['multipart','multiple','sort','match','blanks','cloze','reading'])
const choices = new Set(['multiple','sort','match','single','judge'])
export function grade(q, answer, subject) {
  if (typeof answer !== 'string' || !answer.trim()) return false
  if (manual.has(q.type)) return null
  const split = value => groups.has(q.type) ? value.split('|').map(plain) : [plain(value)]
  const a = split(answer), b = split(q.answer)
  if (a.length !== b.length || a.some(v=>!v)) return false
  if (q.type === 'multiple') { a.sort(); b.sort() }
  return a.every((v,i)=>{
    if (q.strict || choices.has(q.type)) return v === b[i]
    if (subject === 'english') return v.replace(/[‘’]/g,"'").toLowerCase() === b[i].replace(/[‘’]/g,"'").toLowerCase()
    return v === b[i] || sameNumber(v, b[i])
  })
}

const uid = () => crypto.randomUUID()
const scheduled = item => item.kind === 'daily' || item.kind === 'review'
const started = item => item.done || item.seconds || item.attempts.length || item.hints.length || item.draft || item.sketch
const duration = q => Number(q.minutes) > 0 ? Number(q.minutes) : q.level
function active(db) {
  const visible = new Set(db.lessons.filter(l=>!l.hidden).map(l=>l.id))
  return db.questions.filter(q=>q.status === 'published' && selected(q) && !retired(q) && visible.has(q.lessonId))
}
function lookup(list, id) {
  const found = list.find(r=>r.id===id)
  ensure(found,'内容不存在，请刷新')
  return found
}
function itemFor(q,kind,date,eligible=kind==='exam'||kind==='daily'||kind==='review') {
  return {
    id:uid(), question:structuredClone(q), kind, date, eligible, attempts:[], hints:[],
    done:false, correct:null, pending:false, points:0, seconds:0, draft:''
  }
}
function makePlan(db,p) {
  const {weekday,weekend,ratio}=p
  const plan = {weekday:integer(weekday,0,720),weekend:integer(weekend,0,720),ratio:integer(ratio,0,100),dates:{}}
  for (const [day,spec] of Object.entries(p.dates || {})) {
    ensure(validDate(day),'请填写正确日期')
    plan.dates[day]={minutes:integer(spec?.minutes,0,720),goal:String(spec.goal || '').slice(0,200)}
  }
  for (const subject of ['math','english']) {
    const key = subject+'LessonId'
    if (!p[key]) continue
    const l=lookup(db.lessons,p[key])
    ensure(l.subject===subject && !l.hidden,'课程已下架或科目不匹配')
    plan[key]=l.id
  }
  return plan
}
function goal(plan,date) {
  return plan.dates[date]?.minutes ?? ([0,6].includes(new Date(date).getUTCDay()) ? plan.weekend : plan.weekday)
}

/** High mastery requires independent answers on distinct questions and
 * a successful spaced review on a later day. */
function stats(db) {
  const evidence=new Map()
  for (const item of [...db.items,...db.exams.filter(e=>e.status==='finished').flatMap(e=>e.items)]) {
    if (!item.attempts.length || item.pending) continue
    const {id,lessonId} = item.question
    const samples=evidence.get(lessonId) ?? new Map()
    evidence.set(lessonId,samples)
    const key=JSON.stringify([id,item.date])
    const previous=samples.get(key)
    // One observation per item and day. Scheduled work outranks freely
    // repeated attempts. Multiple tries within one item retain partial credit.
    if(!previous || (scheduled(item) && !scheduled(previous))) samples.set(key,item)
  }
  return Object.fromEntries([...evidence].map(([key,samples])=>{
    let gain=0, weight=0, review=false
    const independent=new Set(), seen=new Set()
    const ordered=[...samples.values()].sort((a,b)=>a.date.localeCompare(b.date))
    let date=''
    for (const i of ordered) {
      if(date && i.date!==date) {
        // Let recent evidence gradually outweigh earlier mistakes.
        gain*=0.70
        weight*=0.70
      }
      date=i.date
      const importance=1+(i.question.level-1)*0.1
      weight+=importance
      if (i.correct && i.attempts.length===1 && !i.hints.length && !i.sharedHint) {
        gain+=importance
        independent.add(i.question.id)
        if (i.kind==='review' && seen.has(i.question.id)) review=true
      } else if (i.correct) gain+=importance*0.5
      seen.add(i.question.id)
    }
    const cap=independent.size<2 ? 79 : review ? 100 : 89
    return [key,Math.min(cap,Math.round(gain*100/weight))]
  }))
}


export function adaptive(db){
 const out={},recent=new Map()
 for(const i of [...db.items].filter(i=>i.attempts.length&&!i.pending&&i.kind!=='diagnostic').sort((a,b)=>b.attempts[0].at-a.attempts[0].at)){
  const key=i.question.lessonId
  const list=recent.get(key)||[]
  if(list.length>=3||list.some(x=>x.question.id===i.question.id))continue
  list.push(i);recent.set(key,list)
  const step=list.length===3&&list.every(x=>x.attempts[0].correct&&!x.hints.length&&!x.sharedHint)?1:list.length>=2&&list.slice(0,2).every(x=>x.attempts[0].correct===false)?-1:0
  if(step)out[key]={step,level:Math.max(1,Math.min(5,list[0].question.level+step))}
 }
 return out
}
function generate(db,today) {
  const questions = active(db)
  const current = new Map(questions.map(q=>[q.id,q]))
  const visible = item => current.get(item.question.id)?.version === item.question.version
  const todays = item => item.date===today && scheduled(item)
  const size=db.items.length
  db.items=db.items.filter(i=> !todays(i) || started(i) || visible(i))
  const assigned = db.items.filter(todays)
  if (assigned.length && db.generated===today && db.items.length===size) return
  const target = goal(db.plan,today)
  const reviews = new Map(db.reviews.map(r=>[r.questionId,r]))
  const taken = new Set(assigned.map(i=>i.question.id))
  const due = id => reviews.get(id)?.due <= today
  for (const i of db.items) {
    if (i.pending || (i.period && (i.period===today||i.kind==='weeklyChallenge'&&i.period===weekStart(today))) || (i.date === today && i.done && !due(i.question.id))) taken.add(i.question.id)
  }
  const mastery=stats(db), directions=adaptive(db)
  const monday = shift(today,-((new Date(today).getUTCDay()+6)%7))
  for (const subject of ['math','english']) {
    const lessons = db.lessons.filter(l=>l.subject===subject && !l.hidden)
    const order = new Map(lessons.map((l,i)=>[l.id,i]))
    const start = order.get(db.plan[subject+'LessonId']) ?? 0
    const belongs = item => order.has(item.question.lessonId)
    const mathMinutes = Math.round(target * db.plan.ratio/100)
    const budget=subject==='math' ? mathMinutes : target-mathMinutes
    let minutes = budget
      - assigned.filter(belongs).reduce((t,i)=>t+duration(i.question),0)
    let reviewed=assigned.filter(i=>belongs(i)&&i.kind==='review').reduce((t,i)=>t+duration(i.question),0)
    const reviewBudget=Math.ceil(budget*0.40)
    const weight = [.24,.36,.25,.10,.05]
    const levels=[0,0,0,0,0]
    let count=0
    const record = q => { count++; levels[q.level-1]++ }
    db.items.filter(i=>scheduled(i) && i.date>=monday && belongs(i)).forEach(i=>record(i.question))
    const pool = questions.filter(q=>{
      if (!order.has(q.lessonId) || taken.has(q.id)) return false
      if (reviews.has(q.id)) return due(q.id)
      return order.get(q.lessonId)>=start
    })
    // Reserve the first part of each subject for due reviews. A large backlog
    // must not permanently crowd out new learning; spare time can always be
    // used for further reviews. Math targets are carried across the week.
    const score=q=>{
      const r=reviews.get(q.id)
      if (r) return (reviewed<reviewBudget ? -1000000 : 1000000)
        + Date.parse(r.due)/dayMs - Math.min(r.wrong,10)
      const k=q.level-1
      const deficit=weight[k]*(count+1)-levels[k]
      const skill=mastery[q.lessonId]
      const direction=directions[q.lessonId]
      const penalty=subject==='math'&&direction?Math.abs(q.level-direction.level)*1.8:0
      const adjustment=skill===undefined?0:skill<60?-4:skill>=90?5:1
      return order.get(q.lessonId)*0.8 + penalty + adjustment - (subject==='math'?Math.max(-4,Math.min(4,deficit*2)):0)
    }
    while (minutes>0 && pool.length) {
      let best=-1, cost=Infinity
      for (let i=0;i<pool.length;i++) {
        if (duration(pool[i])>minutes) continue
        const s=score(pool[i])
        if (s<cost) { best=i; cost=s }
      }
      if (best<0) break
      const [q]=pool.splice(best,1)
      if(due(q.id)) reviewed+=duration(q)
      const task=itemFor(due(q.id)?variantOf(q,1+(reviews.get(q.id).stage%2)):q,due(q.id)?'review':'daily',today)
      if(subject==='math'&&directions[q.lessonId]?.step<0)task.coaching=true
      db.items.push(task)
      record(q)
      minutes-=duration(q)
    }
  }
  db.generated=today
}
// A question keeps one first attempt across lesson, unit and daily work.
// Recompute on the server so stale tabs and pending manual grades cannot pay twice.
function refreshFirstAttempts(db) {
  const seen=new Set(), hinted=new Set()
  for(const i of db.items){
    if(i.attempts.length) seen.add(i.question.id)
    if(i.hints.length) hinted.add(i.question.id)
  }
  for(const i of db.items){
    if(i.attempts.length || i.done) continue
    if(i.kind!=='daily' && i.kind!=='test' && i.mode!=='practice') continue
    i.eligible=!seen.has(i.question.id)
    i.sharedHint=i.eligible && hinted.has(i.question.id)
  }
}

function init(db,now) {
  db.items ??= []
  db.plan ??= {weekday:60,weekend:60,ratio:60,dates:{}}
  db.exams ??= []
  db.wallet ??= {total:0,balance:0,frozen:0,ledger:[],requests:[]}
  db.reviews ??= []
  initializeRules(db)
  if(db.practiceRevision!==(db.bankRevision||0)){
    const latest=new Map(db.questions.filter(q=>q.status==='published'&&!retired(q)).map(q=>[q.id,q]))
    for(const item of db.items){
      if(item.done||item.attempts.length)continue
      const fresh=latest.get(item.question.id)
      if(!fresh||fresh.version===item.question.version)continue
      // Never orphan a response or silently change the question under an answer.
      if(!retired(item.question)&&(!item.mode||started(item)))continue
      if(retired(item.question)&&item.draft)continue
      item.question=structuredClone(fresh)
    }
    const lesson=db.lessons.find(l=>l.id==='e20')
    if(lesson?.title==='礼貌问答与跟读')lesson.title='礼貌问答与情景对话'
    db.practiceRevision=db.bankRevision||0
  }
  const today=shanghai(now)
  for (const e of db.exams) {
    const end=e.startedAt+e.minutes*60000
    if (e.status==='running' && end<=now) submit(db,e,end)
  }
  return today
}


function publish(q) {
  const {answer, explanation, hints, versions, history, solution, ...visible} = q
  visible.hintCount=hints?.length || 0
  return visible
}
export function view(db,user,now=Date.now()) {
  ensure(['child','admin'].includes(user.role),'当前账号无权访问')
  const child=user.role==='child'
  const today=init(db,now)
  generate(db,today)
  refreshFirstAttempts(db)
  const lessons=db.lessons.filter(l=>!child || !l.hidden)
  const words=db.words.filter(w=>!child || lessons.some(l=>l.id===w.lessonId))
  const tasks=[], history=[]
  const render=(i,finished=true)=>{
    if (!child || (finished && i.done && !i.pending)) return i
    const masked={...i,question:publish(i.question)}
    if (i.kind==='exam' && !finished) {
      delete masked.partResults;masked.correct=null
      masked.points=0
      masked.comment=undefined
      masked.attempts=i.attempts.map(({answer,at})=>({answer,at,correct:null}))
    }
    return masked
  }
  for (const i of db.items) {
    if(!selected(i.question)&&!started(i))continue
    if (i.date===today && scheduled(i)) tasks.push(render(i))
    else if (!scheduled(i) || started(i)) history.push(render(i))
  }
  const exams=db.exams.filter(e=>!child || e.published!==false)
    .map(e=>({...e,items:e.items.map(i=>render(i,e.status==='finished'))}))
  return {
    today,week:weekStart(today),adaptive:adaptive(db),lessons,words,questions:child?active(db).map(publish):db.questions.filter(selected),
    tasks,history,exams,templates:child?[]:(db.templates||[]).filter(t=>t.owner===user.id),plan:db.plan,target:goal(db.plan,today),
    rules:db.rules,wallet:db.wallet,rank:rank(db.wallet.total),reviews:db.reviews,mastery:stats(db)
  }
}

function post(db,now,actor,delta,reason,{earn=false,freeze=0}={}) {
  const w=db.wallet
  ensure(w.balance+delta >= 0,'可用积分不足')
  ensure(Number.isSafeInteger(w.balance+delta) && w.frozen+freeze>=0,'积分数值无效')
  w.balance+=delta
  w.frozen+=freeze
  if (earn) w.total+=delta
  w.ledger.unshift({id:uid(),at:now,delta,reason,actor,balance:w.balance,frozen:w.frozen,earn})
}
// Called by the store in the same write transaction as a submission or grade.
// Include old unstarted daily assignments when evaluating complete days.
export function settleMilestones(db,state,now=Date.now()){
  const w=db.wallet
  // The original historical credit was a single ledger posting. Keep it
  // auditable and reverse only that credit, never question points or redemptions.
  const migrate=(w.badgeEdition??0)<2
  if(migrate){
    const credit=w.ledger.find(x=>x.earn&&x.reason.startsWith('已有成就补发 · '))
    if(credit){
      post(db,now,'系统',-credit.delta,'旧版成就补发冲回',{earn:true})
      w.bonusTotal-=credit.delta
      for(const [key,b] of Object.entries(w.badges))if(b.at===credit.at)delete w.badges[key]
      w.rewardSeen={count:Object.keys(w.badges).length,total:w.total}
    }
  }
  const groups=achievements({...state,tasks:[],history:db.items.filter(i=>selected(i.question)||started(i))})
  const first=migrate
  let backfill=0
  w.rewardSeen??={count:0,total:w.total}
  w.badges??={}
  w.bonusTotal??=0
  // Only top up the original batch. Subsequent earned awards are independent.
  if(w.badgeEdition===2){
    const batch=w.ledger.find(x=>x.earn&&x.reason.startsWith('新版成就补发 · '))
    if(batch){
      let extra=0
      for(const c of Object.values(groups).flat()){
        for(const [k,n] of c.steps.entries()){
          const b=w.badges[tierKey(c.name,n)]
          if(b?.at!==batch.at)continue
          const add=Math.max(0,c.bonuses[k]-b.points)
          b.points+=add
          extra+=add
        }
      }
      if(extra){
        post(db,now,'系统',extra,'成就补发差额',{earn:true})
        w.bonusTotal+=extra
      }
    }
  }
  if((w.badgeEdition??0)<4){
    const removed=new Set(['知识地图','多面手','再想一步','举一反三'])
    const seen=w.rewardSeen
    let debit=0,seenCount=0,seenPoints=0
    for(const [index,[key,b]] of Object.entries(w.badges).entries()){
      if(!removed.has(b.name))continue
      debit+=b.points
      if(index<seen.count){seenCount++;seenPoints+=b.points}
      delete w.badges[key]
    }
    if(debit){
      post(db,now,'系统',-debit,'移除成就 · 知识地图、多面手、再想一步、举一反三',{earn:true})
      w.bonusTotal-=debit
    }
    seen.count-=seenCount
    seen.total=Math.max(0,seen.total-seenPoints)
    w.badgeEdition=4
  }
  const earned=[]
  for(const [group,cards] of Object.entries(groups)){
    for(const c of cards){
      for(let k=0;k<c.stage;k++){
        const n=c.steps[k], key=tierKey(c.name,n)
        if(w.badges[key])continue
        const bonus=c.bonuses[k]
        if(first)backfill+=bonus
        const receipt={name:c.name,group,stage:k+1,threshold:n,points:bonus,at:now}
        earned.push(receipt)
        w.badges[key]=receipt
        w.bonusTotal+=bonus
        if(!first)post(db,now,'系统',bonus,'成就 · '+c.name+' 第 '+(k+1)+' 档',{earn:true})
      }
    }
  }
  if(first&&backfill)post(db,now,'系统',backfill,'新版成就补发 · '+earned.length+' 档',{earn:true})
  state.rank=rank(w.total)
  state.badgeGroups=groups
  const list=Object.values(w.badges),seen=w.rewardSeen,was=rank(seen.total)
  const rankUp=state.rank.index>was.index
  const starUp=rankUp||state.rank.stars>was.stars
  const daily=state.tasks.length>0&&state.tasks.every(i=>i.done&&!i.pending)&&seen.day!==state.today
  if(list.length>seen.count||starUp||daily){
    state.celebration={badges:list.slice(seen.count),rankUp,starUp,daily,rank:state.rank,
      receipt:{count:list.length,total:w.total,day:daily?state.today:null}}
  }
  return earned
}
function rewardAction(db,user,action,p,now) {
  const w=db.wallet
  const actor=user.name
  if (action==='redeem' || action==='direct') {
    const rate=db.rules.rate
    ensure((p.rate??10)===rate,'兑换比例已更新，请刷新后重新确认')
    const minutes=integer(p.minutes,1,Math.trunc(Number.MAX_SAFE_INTEGER/rate))
    const points=minutes*rate
    const request={id:uid(),at:now,minutes,points,actor,status:'pending'}
    if(action==='direct') {
      ensure(plain(p.reason),'请填写兑换原因')
      post(db,now,actor,-points,'直接兑换 '+minutes+' 分钟 · '+plain(p.reason).slice(0,200))
      Object.assign(request,{status:'approved',resolvedAt:now,resolvedBy:actor})
    } else {
      post(db,now,actor,-points,'申请兑换 '+minutes+' 分钟 · 冻结',{freeze:points})
    }
    w.requests.unshift(request)
    return {id:request.id}
  }
  if(action==='useTime'){
    ensure(user.role==='admin','仅管理员可以登记已玩时间')
    const available=remainingMinutes(w)
    ensure(available>0,'没有已兑换的游戏时间')
    const minutes=integer(p.minutes,1,available)
    const event={id:uid(),at:now,actor,minutes,status:'used'}
    w.requests.unshift(event)
    return {id:event.id}
  }
  if(action==='adjust') {
    ensure(user.role==='admin','仅管理员可以调整积分')
    const delta=integer(p.delta,Number.MIN_SAFE_INTEGER,Number.MAX_SAFE_INTEGER)
    ensure(delta && plain(p.reason),'请填写调整分数与原因')
    const next=Math.max(0,w.total+delta)
    ensure(Number.isSafeInteger(next),'段位积分超出范围')
    post(db,now,actor,delta,'管理员调整 · '+plain(p.reason).slice(0,200))
    w.rankAdjustment=(w.rankAdjustment||0)+next-w.total
    w.total=next
    if(w.rewardSeen)w.rewardSeen.total=Math.min(w.rewardSeen.total,next)
    return
  }
  const req=lookup(w.requests,p.id)
  ensure(req.status==='pending','申请已处理，请刷新')
  const points=req.points
  const [status,reason]={
    cancel:['cancelled','撤销'], approve:['approved','同意'], reject:['rejected','拒绝']
  }[action]
  post(db,now,actor,action==='approve'?0:points,reason+'兑换 '+req.minutes+' 分钟',{freeze:-points})
  Object.assign(req,{status,resolvedAt:now,resolvedBy:actor})
}

const periods=[1,3,7,14,30]
function review(db,i,now) {
  const today=shanghai(now)
  const id=i.question.id
  let r=db.reviews.find(r=>r.questionId===id)
  const wrong=i.attempts.some(a=>a.correct===false)
  const independent=i.correct && !wrong && !i.hints.length && !i.sharedHint
  // Unscheduled practice is evidence of mastery but cannot advance or consume a
  // scheduled review. A mistake still appears in the wrong-answer notebook.
  if (!scheduled(i) && i.kind!=='exam' && !wrong) return
  if (!r) {
    r={questionId:id,due:shift(today,1),wrong:0,stage:0}
    db.reviews.push(r)
  }
  if(wrong) r.wrong++
  if(!scheduled(i) && r.due<=today) return
  if (independent && i.kind==='review') r.stage=Math.min(periods.length-1,r.stage+1)
  else if (!independent) r.stage=0
  r.due=shift(today,periods[r.stage])
}
function checkParts(i,text){
 if(i.question.type!=='multipart')return
 const entries=(text||'').split('|')
 i.partResults=i.question.answer.split('|').map((answer,j)=>grade({answer,strict:i.question.strict},entries[j]||'','math'))
}
function award(db,i) {
  if(!i.eligible||i.attempts.length!==1)return 0
  if(i.partResults)return score(i,db.rules,i.hints.length>0||!!i.sharedHint,i.partResults.filter(Boolean).length,i.partResults.length)
  return i.correct?score(i,db.rules):0
}
function report(i) {
  return {id:i.id,correct:i.correct,done:i.done,pending:i.pending,points:i.points}
}
function finishSingle(db,i,now) {
  i.points=award(db,i)
  if(i.points) post(db,now,'系统',i.points,
    ({practice:'专项练习',quiz:'知识点测试',unit:'单元自测',daily:'每日任务',review:'到期复习',dailyChallenge:'每日挑战',weeklyChallenge:'每周挑战'}[i.mode||i.kind]||'练习')+' · '+i.question.prompt.slice(0,48),{earn:true})
  if(i.attempts.length===1) review(db,i,now)
}

function answer(db,i,p,now) {
  ensure(typeof p.answer==='string' && p.answer.trim() && p.answer.length<=100000,'请提交有效答案')
  const prior=i.attempts[p.attempt-1]
  if(prior && prior.answer===p.answer) return report(i)
  ensure(!i.done && i.attempts.length+1===p.attempt,'已提交或答题进度已更改，请刷新')
  if(i.question.parts)ensure(p.answer.split('|').length===i.question.parts.length&&p.answer.split('|').every(x=>x.trim()),'请完成所有小问')
  const correct=grade(i.question,p.answer,lookup(db.lessons,i.question.lessonId).subject)
  i.correct=correct
  i.pending=correct===null
  i.attempts.push({at:now,answer:p.answer,correct})
  i.draft=''
  i.draftRev=(i.draftRev||0)+1
  if(i.question.type==='multipart'){
    checkParts(i,p.answer)
    i.done=true
    finishSingle(db,i,now)
  }else if (correct===false) {
    i.eligible=false
    if(i.attempts.length===1) review(db,i,now)
    const hint=i.question.hints?.[i.hints.length]
    if(i.mode!=='quiz' && hint && i.attempts.length<3) i.hints.push(hint)
  }
  if(!scheduled(i)){
    const task=db.items.find(t=>((t.date===shanghai(now) && t.kind==='daily')||t.period)&&t.id!==i.id&&
      !t.done && t.question.id===i.question.id)
    if(task) task.eligible=false
  }
  if(i.partResults)return report(i)
  i.done=i.mode==='quiz' || correct!==false || i.attempts.length===3
  if(i.done && !i.pending && correct!==false) finishSingle(db,i,now)
  return report(i)
}

function finishExam(db,exam,now) {
  if(exam.items.some(i=>i.pending)) { exam.status='pending'; return }
  if(exam.status==='finished') return
  exam.status='finished'
  for (const i of exam.items) {
    i.points=award(db,i)
    exam.points+=i.points
    review(db,i,now)
  }
  if (exam.points) post(db,now,'系统',exam.points,'考试 · '+exam.title,{earn:true})
}
function submit(db,e,now) {
  if (e.status==='finished' || e.status==='pending') return
  ensure(e.status==='running','考试尚未开始')
  e.submittedAt=now
  for (const i of e.items) {
    const q=i.question
    checkParts(i,i.draft)
    i.correct=grade(q,i.draft,lookup(db.lessons,q.lessonId).subject)
    i.pending=i.correct===null
    i.done=true
    i.attempts=[{at:now,answer:i.draft,correct:i.correct}]
  }
  finishExam(db,e,now)
}
function mark(db,user,p,now) {
  const e=db.exams.find(exam=>exam.items.some(i=>i.id===p.id))
  const i=lookup(e?e.items:db.items,p.id)
  ensure(i.pending && typeof p.correct==='boolean','当前题目无需批改')
  i.correct=p.correct
  i.attempts[0].correct=p.correct
  i.pending=false
  i.comment=String(p.comment||'').trim().slice(0,2000)
  i.grader=user.name
  i.gradedAt=now
  if(e) finishExam(db,e,now)
  else finishSingle(db,i,now)
}


function select(db,p,extra=[]) {
  ensure(Array.isArray(p.questionIds) && p.questionIds.length && p.questionIds.length<=200,'请选择 1 至 200 道题')
  ensure(new Set(p.questionIds).size===p.questionIds.length,'请勿重复选择同一道题')
  const bank=[...active(db),...extra.filter(q=>!retired(q))]
  return p.questionIds.map(id=>lookup(bank,id))
}
function examAction(db,action,p,today,now,user) {
  if(action==='exam') {
    const title=plain(p.title)
    ensure(title && title.length<=100,'请输入考试名称（100 字以内）')
    ensure(validDate(p.date) && p.date>=today,'考试日期应为今天或以后')
    const minutes=integer(p.minutes,1,300)
    const extra=[]
    const save=[]
    if(p.drafts?.length){
      ensure(user.role==='admin'&&Array.isArray(p.drafts)&&p.drafts.length<=200,'只有管理员可以加入新题')
      for(const raw of p.drafts){
        ensure(/^new-[a-zA-Z0-9-]{1,90}$/.test(raw.id)&&p.questionIds.includes(raw.id)&&!extra.some(q=>q.id===raw.id)&&!db.questions.some(q=>q.id===raw.id),'新题编号无效')
        const q={...draftQuestion(raw,db.lessons,true),id:raw.id,version:1}
        extra.push(q)
        if(raw.collect){
          ensure(!db.questions.some(x=>x.status!=='archived'&&signature(x)===signature(q)),'题库已收录相同题目')
          save.push(q)
        }
      }
    }
    const previous=user.role==='admin'?db.exams.filter(e=>e.status==='finished').flatMap(e=>e.items
      .filter(i=>!i.correct&&!db.questions.some(q=>q.id===i.question.id)).map(i=>i.question)):[]
    const snapshots=new Map(p.snapshots||[])
    const history=snapshots.size?[...db.items,...db.exams.filter(e=>e.status==='finished').flatMap(e=>e.items)]:[]
    const items=select(db,p,[...extra,...previous]).map(q=>{
      if(!snapshots.has(q.id))return itemFor(q,'exam',p.date)
      const source=lookup(history,snapshots.get(q.id))
      ensure(user.role==='admin'&&!source.pending&&source.question.id===q.id&&source.attempts.some(a=>a.correct===false),'原题记录不可用')
      return itemFor(retired(source.question)?q:source.question,'exam',p.date)
    })
    if(extra.length)ensure(new Set(items.map(i=>signature(i.question))).size===items.length,'试卷内有重复题目')
    for(const i of items){
      const draft=extra.find(q=>q.id===i.question.id)
      if(!draft)continue
      i.question.id=uid()
      if(save.includes(draft))db.questions.push(structuredClone(i.question))
    }
    if(save.length)db.bankRevision=(db.bankRevision||0)+1
    const e={id:uid(),title,date:p.date,minutes,items,points:0,published:true,status:'ready',startedAt:null}
    db.exams.unshift(e)
    return {id:e.id}
  }
  const e=lookup(db.exams,p.id)
  if(action==='deleteExam') {
    ensure(e.status==='ready','已开考的试卷不能删除')
    db.exams=db.exams.filter(ex=>ex!==e)
    return
  }
  ensure(e.published!==false && today>=e.date,'未到开考日期')
  if(action==='retake') {
    ensure(e.status==='finished','批改完成后才能重考')
    const items=e.items.map(i=>itemFor(retired(i.question)?lookup(active(db),i.question.id):i.question,'exam',today,false))
    const again={id:uid(),title:e.title,date:today,minutes:e.minutes,items,points:0,published:true,
      status:'running',startedAt:now,retake:true}
    db.exams.unshift(again)
    return {id:again.id}
  }
  if(action==='startExam') {
    if(e.status==='running') return {id:e.id}
    ensure(e.status==='ready','考试已经交卷')
    e.status='running'
    e.startedAt=now
    e.items.forEach(i=>{i.date=today;i.terms=terms(i,db.rules)})
  } else submit(db,e,now)
  return {id:e.id,status:e.status,points:e.points}
}
function itemAction(db,action,p,today,now) {
  const e=db.exams.find(exam=>exam.items.some(i=>i.id===p.id))
  const i=lookup(e?e.items:db.items,p.id)
  if(e) {
    ensure(['time','draft'].includes(action),'考试请统一交卷，考试中不提供提示')
    if(e.status==='pending' || e.status==='finished') return {expired:true}
    ensure(e.status==='running','考试尚未开始')
  }
  ensure(p.version===undefined||p.version===i.question.version,'题目已更新，请刷新后查看新版')
  if(i.done && action==='draft')return {expired:true}
  if(i.done && action==='time') return
  if(i.done && action==='answer' && i.attempts[p.attempt-1]?.answer===p.answer) return report(i)
  ensure(!i.done,'本题已经提交')
  if(i.period&&action!=='time')ensure(i.period===(i.kind==='weeklyChallenge'?weekStart(today):today),'本期挑战已结束')
  if(scheduled(i)) ensure(i.date===today,'每日任务已更新，请返回首页')
  if(i.eligible)i.terms??=terms(i,db.rules)
  if(action==='time') {
    // Count overlapping focus reports from two screens only once.
    const seconds=integer(p.seconds,0,3600)
    if(seconds){
      const end=Math.floor(now/1000)
      i.seconds+=Math.min(seconds,Math.max(0,end-(db.focusUntil||0)))
      db.focusUntil=Math.max(end,db.focusUntil||0)
    }
  } else if(action==='draft') {
    return changeDraft(i,p,now)
  } else if(action==='hint') {
    ensure(i.mode!=='quiz','知识点测试不提供提示')
    const hint=i.question.hints?.[i.hints.length]
    ensure(hint,'已无更多提示')
    i.hints.push(hint)
    return {hint}
  } else return answer(db,i,p,now)
}

const pupils=new Set(['rewardSeen','challenge','time','draft','answer','hint','free','startExam','retake','submitExam','redeem','cancel'])
const adults=new Set(['paperTemplate','plan','grade','exam','deleteExam','adjust','direct','useTime','approve','reject'])
const weekStart=today=>shift(today,-((new Date(today).getUTCDay()+6)%7))
function challenge(db,p,today){
 const weekly=p.period==='week',kind=weekly?'weeklyChallenge':'dailyChallenge',period=weekly?weekStart(today):today
 const prior=db.items.find(i=>i.kind===kind&&i.period===period)
 if(prior)return {ids:[prior.id]}
 const used=new Set([...db.items,...db.exams.flatMap(e=>e.items)].filter(i=>i.period||i.date===today||i.pending||i.attempts.length).map(i=>i.question.id))
 const math=new Set(db.lessons.filter(l=>l.subject==='math').map(l=>l.id))
 const eligible=active(db).filter(q=>math.has(q.lessonId)&&!used.has(q.id)&&!manual.has(q.type)&&(weekly?q.level===5&&q.parts:q.level>=3&&q.level<=4))
 const complex=weekly?eligible.filter(q=>q.parts.length>=3):[]
 const pool=complex.length?complex:eligible
 ensure(pool.length,'这组挑战已全部完成')
 const q=pool[Math.floor(Date.parse(period)/dayMs)%pool.length]
 const item=itemFor(q,kind,today,true)
 item.terms=terms(item,db.rules)
 item.period=period
 db.items.push(item)
 return {ids:[item.id]}
}
function openLesson(db,p,today){
 const quiz=p.mode==='quiz'
 ensure(quiz||p.mode==='practice','练习模式不正确')
 const qs=active(db).filter(q=>q.lessonId===p.lessonId)
 ensure(qs.length,'本课暂无可用题目')
 let round=currentRound(db.items,qs,p.mode)
 const complete=round.length>0&&round.every(i=>i.done)
 const restart=p.restart&&complete&&p.restart===round[0].round
 const previous=round
 if(restart)round=[]
 const id=round[0]?.round||uid()
 if(!quiz||!round.length){
   const used=new Set(round.map(i=>i.question.id))
   const chosen=quiz?sampleQuiz(qs,db.items,previous):qs.filter(q=>!used.has(q.id))
   for(const q of chosen){
     const variant=quiz?q:variantOf(q,1+db.items.filter(i=>i.question.id===q.id).length%2)
     const i={...itemFor(variant,quiz?'test':'free',today),mode:p.mode,round:id}
     db.items.push(i)
     round.push(i)
   }
 }
 if(!quiz&&!p.focus&&(topics[p.lessonId]||p.byLevel===true)){
   round.sort((a,b)=>a.question.level-b.question.level)
 }
 if(!quiz&&p.focus){
   const card=topics[p.lessonId]?.cards.find(c=>c.id===p.focus)
   ensure(card,'请重新选择知识卡')
   round=card.ids.map(id=>round.find(i=>i.question.id===id)).filter(Boolean)
   ensure(round.length,'暂无练习')
 }
 const unfinished=round.findIndex(i=>!i.done&&(i.draft||i.attempts.length||i.sketch||i.hints.length))
 const start=unfinished>=0?unfinished:Math.max(0,round.findIndex(i=>!i.done))
 const chosen=quiz||!p.questionId?-1:round.findIndex(i=>i.question.id===p.questionId)
 return {ids:round.map(i=>i.id),mode:p.mode,start:chosen<0?start:chosen,round:id}
}

function execute(db,user,action,p,now) {
  const today=init(db,now)
  switch(action) {
    case 'rewardSeen': {
      const w=db.wallet,seen=w.rewardSeen||{count:0,total:0}
      const count=integer(p.count,0,Object.keys(w.badges||{}).length)
      const total=integer(p.total,0,w.total)
      w.rewardSeen={count:Math.max(seen.count,count),total:Math.max(seen.total,total),day:p.day===today?today:seen.day}
      return
    }
    case 'saveRules': {
      const error=validateRules(p)
      ensure(!error,error)
      ensure(db.rules.revision===p.revision,'规则已由其他设备修改，请刷新后重试')
      const {stars,hint,daily,weekly,rate}=p
      db.rules={stars:[...stars],hint,daily,weekly,rate,revision:p.revision+1}
      return
    }
    case 'plan':
      db.plan=makePlan(db,p)
      db.items=db.items.filter(i=>i.date!==today || !scheduled(i) || started(i))
      db.generated=null
      generate(db,today)
      return
    case 'challenge':return challenge(db,p,today)
    case 'free': {
      if(p.mode)return openLesson(db,p,today)
      const kind=p.kind || 'free'
      ensure(['free','diagnostic','test'].includes(kind),'练习类型不正确')
      const snapshots=kind==='free'?db.exams.filter(e=>e.status==='finished').flatMap(e=>e.items.map(i=>i.question).filter(selected)):[]
      const items=select(db,p,snapshots).map(q=>itemFor(kind==='free'?variantOf(q,1+db.items.filter(i=>i.question.id===q.id).length%2):q,kind,today))
      const bundle=uid()
      for(const i of items){
        i.bundle=bundle
        if(kind==='test')Object.assign(i,{round:bundle,mode:'unit'})
      }
      db.items.push(...items)
      return {ids:items.map(i=>i.id)}
    }
    case 'paperTemplate': {
      const name=plain(p.name)
      ensure(name&&name.length<=50,'请填写模板名称')
      const keep=(db.templates||[]).filter(t=>t.owner!==user.id||t.name!==name)
      if(!p.remove){
        ensure(keep.filter(t=>t.owner===user.id).length<30&&p.settings&&JSON.stringify(p.settings).length<10000,'最多保存 30 个模板，请精简设置')
        keep.push({owner:user.id,name,settings:p.settings})
      }
      db.templates=keep
      return
    }
    case 'grade': return mark(db,user,p,now)
    case 'time': case 'draft': case 'answer': case 'hint':
      refreshFirstAttempts(db)
      return itemAction(db,action,p,today,now)
    case 'startExam': case 'retake': case 'submitExam': case 'exam': case 'deleteExam':
      return examAction(db,action,p,today,now,user)
    default: return rewardAction(db,user,action,p,now)
  }
}
export function run(db,user,action,p={},now=Date.now()) {
  const permitted=action==='saveRules'?user.role==='admin':user.role==='child'?pupils.has(action):
    user.role==='admin' && adults.has(action)
  ensure(permitted,'当前账号无权执行该操作')
  if(p.mutationId===undefined) return execute(db,user,action,p,now)
  ensure(typeof p.mutationId==='string' && p.mutationId.length>0 && p.mutationId.length<=128,'请求编号无效')
  db.receipts ??= []
  const key=JSON.stringify([user.id,action,p.mutationId])
  const previous=db.receipts.find(r=>r.key===key)
  if(previous) return previous.result
  const result=execute(db,user,action,p,now)
  db.receipts.unshift({key,result})
  if(db.receipts.length>2048) db.receipts.pop()
  return result
}
