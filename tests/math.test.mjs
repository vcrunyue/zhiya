import test from 'node:test'
import assert from 'node:assert/strict'
import {questions,lessons,words,previousMath} from '../lib/seed.mjs'
import {variantOf} from '../lib/mathBank.mjs'
import {run,view,grade,adaptive} from '../lib/logic.mjs'
import {upgradeMath} from '../lib/store.mjs'
import {issue,normalize} from '../components/ParentTools.mjs'
const math=questions.filter(q=>q.lessonId.startsWith('m'))
const child={role:'child',id:'kid'},parent={role:'parent',id:'parent'}
const db=()=>structuredClone({questions,lessons,words,versions:[]})
const at=Date.parse('2026-12-14T02:00:00Z')
const show=f=>view(f,child,at)
test('1000 math problems, lesson coverage, unit and star totals',()=>{
 assert.equal(new Set(math.map(q=>q.id)).size,1000)
 assert.equal(questions.length,1077)
 const counts=Object.fromEntries(lessons.filter(l=>l.subject==='math').map(l=>[l.unit,0]))
 for(const l of lessons.filter(l=>l.subject==='math')){
   const n=math.filter(q=>q.lessonId===l.id).length
   assert.ok(n>0);counts[l.unit]+=n
 }
 assert.deepEqual(Object.values(counts),[220,110,100,45,180,45,150,60,90])
 assert.deepEqual([1,2,3,4,5].map(n=>math.filter(q=>q.level===n).length),[128,278,324,214,56])
 const keys=new Set()
 for(const q of math){
   const key=[q.prompt,...q.parts||[]].join('').replace(/\d+(\.\d+)?/g,'#').replace(/\s/g,'')
   assert.ok(!keys.has(key),q.id+' '+key);keys.add(key)
   for(const seed of [0,1,2]){
     const x=variantOf(q,seed)
     assert.equal(issue(x,lessons),'',x.id)
     assert.ok(!/undefined|NaN|Infinity/.test(JSON.stringify(x)),x.id)
     assert.equal(grade(x,x.answer,'math'),x.type==='steps'?null:true,x.id)
     assert.equal(normalize(x).answer,x.answer)
     assert.ok(x.hints.length>=2&&x.minutes>=1&&x.minutes<=5)
   }
 }
})
test('upgrade is idempotent, preserves own questions and existing work',()=>{
 const f=db();f.questions=structuredClone([...previousMath,...questions.slice(1000)])
 f.questions[2].prompt='自编题';f.questions[2].version++
 f.questions.push({...f.questions[2],id:'manual'})
 const state=show(f),i=state.tasks[0]
 run(f,child,'draft',{id:i.id,draft:'123'},at)
 const original=structuredClone(f.items.find(t=>t.id===i.id))
 assert.ok(upgradeMath(f));assert.ok(!upgradeMath(f))
 assert.equal(f.questions.length,1078)
 assert.equal(f.questions[2].prompt,'自编题')
 assert.ok(f.questions.find(q=>q.id==='manual'))
 show(f);assert.deepEqual(f.items.find(t=>t.id===i.id),original)
})
test('daily and weekly challenge are separate, masked, idempotent and partially scored',()=>{
 const f=db();show(f)
 const act=(action,p)=>run(f,child,action,p,at)
 const id=act('challenge',{period:'week'}).ids[0]
 assert.notEqual(act('challenge',{period:'day'}).ids[0],id)
 const item=f.items.find(i=>i.id===id)
 assert.equal(show(f).history.find(i=>i.id===id).question.answer,undefined)
 const answers=item.question.answer.split('|')
 answers[0]='错误'
 act('hint',{id})
 const data={id,answer:answers.join('|'),attempt:1}
 const expected=Math.floor(100*(answers.length-1)/answers.length)
 assert.equal(act('answer',data).points,expected)
 assert.equal(act('answer',data).points,expected)
 assert.equal(act('challenge',{period:'week'}).ids[0],id)
 assert.equal(f.wallet.balance,expected)
 assert.equal(item.partResults[0],false)
 assert.equal(item.done,true)
 assert.throws(()=>run(f,parent,'challenge',{},at))
})
test('multipart exam waits for grading and never awards retake twice',()=>{
 const f=db(),q=math.find(x=>x.parts?.length===3&&x.level===5),manual=questions.find(x=>x.type==='writing')
 const day=show(f).today
 const id=run(f,parent,'exam',{questionIds:[q.id,manual.id],title:'分问测试',minutes:20,date:day},at).id
 run(f,child,'startExam',{id},at)
 const [i,j]=f.exams[0].items
 run(f,child,'draft',{id:i.id,draft:q.answer.split('|').slice(0,2).join('|')},at)
 run(f,child,'draft',{id:j.id,draft:'我的过程'},at)
 run(f,child,'submitExam',{id},at)
 assert.equal(show(f).exams[0].items[0].partResults,undefined)
 assert.equal(f.wallet.balance,0)
 run(f,parent,'grade',{id:j.id,correct:false},at)
 assert.equal(f.wallet.balance,66)
 const again=run(f,child,'retake',{id},at).id
 run(f,child,'draft',{id:f.exams[0].items[0].id,draft:q.answer},at)
 run(f,child,'submitExam',{id:again},at)
 assert.equal(f.wallet.balance,66)
})
test('dynamic practice snapshots, no points, adaptive up and down',()=>{
 const f=db(),q=math.find(x=>x.dynamic&&x.parts)
 show(f)
 const start=()=>run(f,child,'free',{questionIds:[q.id]},at).ids[0]
 const id=start(),item=f.items.find(i=>i.id===id)
 const first=structuredClone(item.question)
 run(f,child,'answer',{id,answer:first.answer,attempt:1},at)
 const next=start()
 assert.notEqual(f.items.find(i=>i.id===next).question.seed,first.seed)
 assert.deepEqual(show(f).history.find(i=>i.id===id).question,first)
 assert.equal(f.wallet.balance,0)
 const samples=[true,true,true,false,false].map((correct,n)=>({question:{lessonId:'m1',id:String(n),level:3},hints:[],attempts:[{at:n,correct}]}))
 assert.equal(adaptive({items:samples.slice(0,3)}).m1.level,4)
 assert.equal(adaptive({items:samples}).m1.level,2)
})
