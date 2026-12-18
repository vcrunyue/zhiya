import {test} from 'node:test'
import assert from 'node:assert/strict'
import {grade,sameNumber,rank,run,view} from '../lib/logic.mjs'

const start=Date.parse('2026-12-12T16:00:00Z'),day=86400000
const owner={name:'管理员',role:'admin',id:'a'}
const parent={name:'家长',role:'parent',id:'p'}
const child={name:'孩子',role:'child',id:'c'}
const question={id:'1',lessonId:'math',level:1,minutes:1,version:1,type:'calculate',status:'published',
  prompt:'2÷4',answer:'0.5',hints:['看一看','想一想'],explanation:'取一半'}
const family=(extra=[])=>({
  lessons:[{id:'math',subject:'math'},{id:'english',subject:'english'}],
  questions:[structuredClone(question),...extra.map(q=>({...question,...q}))],
  words:[]
})
function home(db=family()){
  const show=(days=0,user=child)=>view(db,user,start+days*day)
  const act=(action,p={},days=0,user=child)=>run(db,user,action,p,start+days*day)
  const admin=(action,p,days)=>act(action,p,days,owner)
  const ans=(item,answer='1/2',attempt=1,days)=>act('answer',{id:item.id,answer,attempt},days)
  return {db,show,act,admin,ans}
}

test('rank costs and fifth-star carry',()=>{
  assert.equal(rank(249).stars,0)
  assert.equal(rank(250).stars,1)
  let total=0
  for (const [i,cost] of [250,500,900,1400,2000,2800].entries()) {
    for(let j=1;j<=5;j++) {
      assert.equal(rank(total).required,cost)
      assert.equal(rank(total+cost-1).progress,cost-1)
      total+=cost
      assert.equal(rank(total).index,i)
      assert.equal(rank(total).stars,j)
    }
  }
  assert.equal(total,39250)
  assert.equal(rank(80000).max,true)
})
test('decimal, fraction, percentage, precision, invalid math',()=>{
  for(const a of ['０．５','1/2','-2 / -4','50%','0.50','.5']) assert.ok(sameNumber(a,'2/4'))
  for(const a of ['1/0','', '0.500000000000000001', '1+1', 'nan', '1/3']) assert.ok(!sameNumber(a,'0.5'))
  assert.ok(!grade({answer:'0.50',strict:true},'0.5','math'))
  assert.ok(grade({answer:'1/2|0.5',type:'blanks'},'0.5|50%','math'))
})
test('English, choices, ordered and manual forms',()=>{
  assert.ok(grade({answer:'goes to'},' Goes   to ','english'))
  assert.ok(!grade({answer:'goes to',strict:true},'Goes to','english'))
  assert.ok(grade({answer:'a|c',type:'multiple'},'c|a','english'))
  assert.ok(!grade({answer:'a|c',type:'multiple'},'c|c','english'))
  assert.ok(!grade({answer:'a|c',type:'sort'},'c|a','english'))
  assert.equal(grade({answer:'rubric',type:'writing'},'Essay','english'),null)
  assert.equal(grade({answer:'rubric',type:'writing'},'','english'),false)
})

test('roles, hidden material, server-only answer and hint, snapshot',()=>{
  const {show,db,ans,act}=home(family([{id:'x',status:'draft'},{id:'e',lessonId:'english'}]))
  db.lessons[1].hidden=true
  db.words=[{lessonId:'english'}]
  db.privateData='private'
  const s=show(), i=s.tasks[0]
  assert.equal(s.today,'2026-12-13')
  assert.equal(s.words.length,0)
  assert.equal(s.questions.length,1)
  assert.equal(s.questions[0].answer,undefined)
  assert.equal(i.question.explanation,undefined)
  assert.equal(i.question.hints,undefined)
  assert.equal(s.privateData,undefined)
  assert.equal(show(0,owner).questions.length,3)
  assert.throws(()=>show(0,parent),/无权/)
  for(const action of ['adjust','grade','direct','deleteExam','exam','plan','approve','reject'])
    assert.throws(()=>act(action,{}),/无权/)
  assert.throws(()=>act('adjust',{delta:20,reason:'no'},0,parent))
  assert.throws(()=>act('free',{questionIds:['e']}))
  assert.throws(()=>act('free',{questionIds:['x']}))
  assert.throws(()=>act('free',{questionIds:['1'],kind:'review'}))
  act('hint',i)
  db.questions[0].answer='4'
  db.questions[0].version++
  assert.equal(ans(i).points,5)
  assert.equal(show().tasks[0].question.answer,'0.5')
  assert.equal(show().wallet.balance,5)
  assert.equal(show().tasks[0].hints[0],'看一看')
})
test('plan share, week overrides, no duplicates, durable draft and time, Shanghai day rollover',()=>{
  const {show,act,admin}=home(family([
    ...Array.from({length:50},(_,k)=>({id:'x'+k})),
    ...Array.from({length:50},(_,k)=>({id:'e'+k,lessonId:'english'}))
  ]))
  const tasks=show().tasks
  assert.equal(tasks.length,60)
  assert.equal(tasks.filter(i=>i.question.lessonId==='math').length,36)
  assert.equal(new Set(tasks.map(i=>i.question.id)).size,60)
  assert.deepEqual(tasks.map(i=>i.id),show().tasks.map(i=>i.id))
  const id=tasks[0].id
  act('draft',{id,draft:'3',sketch:JSON.stringify([{color:'#433a30',width:3,points:[[10,15]]}])})
  act('time',{id,seconds:52})
  admin('plan',{weekday:30,weekend:10,ratio:50,dates:{'2026-12-15':{minutes:0,goal:'休息'}}})
  assert.equal(show().tasks.length,10)
  assert.equal(show().tasks[0].id,id)
  assert.equal(show().tasks[0].seconds,52)
  assert.equal(show().tasks[0].draft,'3')
  assert.deepEqual(JSON.parse(show().tasks[0].sketch)[0].points,[[10,15]])
  assert.equal(show(1).tasks.length,30)
  assert.equal(show(2).tasks.length,0)
  assert.equal(show(2).history.length,1)
  assert.throws(()=>act('hint',{id},2),/每日任务/)
})


test('failed first answer cannot be washed away; third attempt terminal; daily retry idempotent',()=>{
  const {show,ans}=home()
  const i=show().tasks[0]
  assert.equal(ans(i,'1').done,false)
  assert.equal(show().reviews[0].wrong,1)
  assert.equal(ans(i,'1').done,false)
  assert.equal(show().tasks[0].attempts.length,1)
  assert.throws(()=>ans(i,'2',3))
  assert.equal(ans(i,'2',2).done,false)
  assert.equal(ans(i,'3',3).done,true)
  assert.equal(show().tasks[0].question.answer,'0.5')
  assert.throws(()=>ans(i,'0.5',4))
  assert.equal(show().wallet.balance,0)
  const j=show(1).tasks[0]
  ans(j,'2',1,1)
  assert.equal(ans(j,'1/2',2,1).points,0)
  const k=show(2).tasks[0]
  assert.equal(ans(k,'1/2',1,2).points,10)
  assert.equal(ans(k,'1/2',1,2).points,10)
  assert.equal(show(2).wallet.total,10)
  assert.equal(show(2).wallet.ledger.length,1)
})
test('free practice cannot award or advance review; spaced recall, mastery & ledger survive week',()=>{
  const {show,ans,act}=home(family([{id:'2'}]))
  for(const item of show().tasks) ans(item)
  assert.equal(show().mastery.math,89)
  const {ids}=act('free',{questionIds:['1']},1)
  assert.equal(ans({id:ids[0]},'0.5',1,1).points,0)
  assert.equal(show(1).reviews[0].due,'2026-12-14')
  for(const day of [1,4,11,25,55]){
    const tasks=show(day).tasks
    assert.equal(tasks.length,2)
    assert.ok(tasks.every(i=>i.kind==='review'))
    for(const i of tasks) assert.equal(ans(i,'0.5',1,day).points,10)
    assert.equal(show(day).mastery.math,100)
    assert.equal(show(day+1).tasks.length,0)
  }
  assert.equal(show(56).wallet.balance,120)
})
test('free practice cannot reveal fresh daily answers for points',()=>{
  const {show,ans,act}=home()
  const i=show().tasks[0]
  const {ids}=act('free',{questionIds:['1']})
  ans({id:ids[0]})
  assert.equal(ans(i).points,0)
  assert.equal(show().wallet.total,0)
})

test('frozen balance, duplicate payment protection, cancellation, and atomic approval',()=>{
  const {show,ans,act,admin}=home()
  ans(show().tasks[0])
  admin('adjust',{delta:100,reason:'额外奖励'})
  const request={minutes:7,mutationId:'abc'}
  const r=act('redeem',request)
  assert.equal(r.id,act('redeem',request).id)
  assert.equal(show().wallet.balance,40)
  assert.equal(show().wallet.frozen,70)
  assert.throws(()=>act('redeem',{minutes:5}))
  assert.throws(()=>act('redeem',{minutes:1.5}))
  assert.throws(()=>admin('adjust',{delta:-55,reason:'测试'}))
  act('approve',r,0,owner)
  assert.throws(()=>admin('approve',r))
  assert.throws(()=>act('cancel',r))
  assert.equal(show().wallet.frozen,0)
  assert.equal(show().wallet.balance,40)
  const r2=act('redeem',{minutes:3})
  act('cancel',r2)
  const r3=act('redeem',{minutes:2})
  admin('reject',r3)
  admin('direct',{minutes:2,reason:'线下兑换'})
  assert.equal(show(7).wallet.balance,20)
  assert.equal(show(7).wallet.total,110)
  assert.equal(show(7).wallet.ledger.reduce((sum,item)=>sum+item.delta,0),20)
})

test('exam draft, submit once after manual approval, retake zero',()=>{
  const {show,act,admin}=home(family([{id:'essay',level:5,type:'writing'}]))
  const r=admin('exam',{title:'期末',date:'2026-12-13',minutes:30,questionIds:['1','essay']})
  const [i,j]=show().exams[0].items
  assert.throws(()=>act('draft',{id:i.id,draft:'1/2'}))
  act('startExam',r)
  assert.throws(()=>act('hint',i))
  assert.throws(()=>act('answer',{id:i.id,answer:'0.5',attempt:1}))
  assert.throws(()=>admin('deleteExam',r))
  act('draft',{id:i.id,draft:'4'})
  act('draft',{id:i.id,draft:'0.5'})
  act('draft',{id:j.id,draft:'My cat is black.'})
  act('submitExam',r)
  assert.equal(show().exams[0].status,'pending')
  assert.equal(show().exams[0].items[0].correct,null)
  assert.equal(show().exams[0].items[0].question.answer,undefined)
  assert.equal(show(0,owner).exams[0].items[0].correct,true)
  assert.equal(show().wallet.balance,0)
  admin('grade',{id:j.id,correct:true,comment:'很好'})
  assert.throws(()=>admin('grade',{id:j.id,correct:true}))
  act('submitExam',r)
  assert.equal(show().exams[0].status,'finished')
  assert.equal(show().exams[0].items[0].question.answer,'0.5')
  assert.equal(show().wallet.balance,110)
  const again=act('retake',r)
  act('draft',{id:show().exams[0].items[0].id,draft:'0.5'})
  act('submitExam',again)
  assert.equal(show().exams[0].status,'finished')
  assert.equal(show().exams[0].points,0)
  assert.equal(show().wallet.balance,110)
})
test('server clock expires exams and ignores edits after timeout',()=>{
  const {db,show,act,admin}=home()
  const r=admin('exam',{title:'单元测试',date:'2026-12-14',minutes:1,questionIds:['1']})
  assert.throws(()=>act('startExam',r))
  act('startExam',r,1)
  const id=show(1).exams[0].items[0].id
  act('draft',{id,draft:'0.5'},1)
  run(db,child,'draft',{id,draft:'1.5'},start+day+60000)
  assert.equal(show(2).wallet.total,10)
  assert.equal(show(2).exams[0].status,'finished')
  assert.equal(show(2).exams[0].submittedAt,start+day+60000)
})


test('auto-hints are sequential, independent answers outweigh earlier mistakes across days',()=>{
  const {show,ans,act}=home(family([{id:'2'}]))
  const [a,b]=show().tasks
  ans(a,'2')
  assert.deepEqual(show().tasks[0].hints,['看一看'])
  ans(a,'4',2)
  assert.deepEqual(show().tasks[0].hints,['看一看','想一想'])
  ans(a,'8',3)
  ans(b)
  assert.equal(show().mastery.math,50)
  for(let k=0;k<5;k++) {
    let {ids}=act('free',{questionIds:['1']})
    ans({id:ids[0]})
  }
  assert.equal(show().mastery.math,50)
  let prior=50
  for(const d of [1,4,11,25]) {
    for(const i of show(d).tasks) ans(i,'0.5',1,d)
    const rating=show(d).mastery.math
    assert.ok(rating>prior)
    prior=rating
  }
  assert.ok(prior>=90)
})
test('a review backlog leaves room for new work, errors reset the interval',()=>{
  const {show,admin,ans}=home(family(Array.from({length:19},(_,k)=>({id:'q'+k}))))
  admin('plan',{weekday:10,weekend:10,ratio:100})
  for(const i of show().tasks) ans(i)
  const t=show(1).tasks
  assert.equal(t.filter(i=>i.kind==='review').length,4)
  assert.equal(t.filter(i=>i.kind==='daily').length,6)
  const q=t[0]
  ans(q,'4',1,1)
  assert.equal(show(1).reviews.find(r=>r.questionId===q.question.id).due,'2026-12-15')
})
test('weekly math weighting balances 24/36/25/10/5 over four short weekdays',()=>{
  const {show,admin}=home(family(Array.from({length:50},(_,k)=>({id:'q'+k,level:k%5+1}))))
  admin('plan',{weekday:5,weekend:0,ratio:100})
  const counts=[0,0,0,0,0]
  for(let d=1;d<=4;d++) {
    for(const i of show(d).tasks) counts[i.question.level-1]++
  }
  assert.deepEqual(counts,[5,7,5,2,1])
})
test('replacing a published question refreshes only unstarted assignments',()=>{
  const {db,show,act}=home(family([{id:'2'}]))
  const [first,other]=show().tasks
  act('draft',{id:first.id,draft:'work'})
  for(const q of db.questions) q.version++
  const revised=show().tasks
  assert.equal(revised.length,2)
  assert.equal(revised.find(i=>i.id===first.id).question.version,1)
  assert.equal(revised.find(i=>i.question.id===other.question.id).question.version,2)
})

test('only admin can set rules, stale and invalid updates fail, started work stays fixed',()=>{
 const {show,act,admin,ans}=home(family([{id:'2'},{id:'3'}]))
 const {rules,tasks:[i,j,k]}=show()
 assert.deepEqual(rules.stars,[10,20,30,60,100])
 const change={...rules,stars:[11,15,20,50,100],hint:80}
 assert.throws(()=>act('saveRules',change,0,parent))
 assert.throws(()=>act('saveRules',change))
 for(const bad of [{stars:[1]},{rate:0},{hint:101},{daily:0},{weekly:1.2}])assert.throws(()=>admin('saveRules',{...change,...bad}))
 act('hint',{id:i.id})
 assert.equal(ans(j).points,10)
 admin('saveRules',change)
 assert.throws(()=>admin('saveRules',change))
 assert.equal(show().rules.revision,1)
 assert.equal(ans(i).points,5)
 act('hint',{id:k.id})
 assert.equal(ans(k).points,8)
 assert.equal(show().wallet.total,23)
})
test('previous exchange rate remains attached to frozen points',()=>{
 const {show,admin,act}=home()
 admin('adjust',{delta:100,reason:'测试'})
 const r=act('redeem',{minutes:3,rate:10})
 const r2=act('redeem',{minutes:2,rate:10})
 admin('saveRules',{...show().rules,rate:25})
 assert.throws(()=>act('redeem',{minutes:1,rate:10}))
 act('cancel',r)
 admin('approve',r2)
 assert.equal(show().wallet.balance,80)
 assert.equal(show().wallet.frozen,0)
 admin('direct',{minutes:2,rate:25,reason:'游戏'})
 assert.equal(show().wallet.balance,30)
})
test('exam locks rules at start and legacy draft keeps old price',()=>{
 const {show,admin,act,db,ans}=home()
 const i=show().tasks[0]
 delete db.rules
 db.items[0].draft='0.5'
 assert.equal(ans(i).points,10)
 const exam=admin('exam',{title:'测试',date:show().today,minutes:5,questionIds:['1']})
 act('startExam',exam)
 admin('saveRules',{...show().rules,stars:[25,30,40,50,60]})
 act('draft',{id:show().exams[0].items[0].id,draft:'0.5'})
 act('submitExam',exam)
 assert.equal(show().exams[0].points,10)
})
