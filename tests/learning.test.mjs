import assert from 'node:assert/strict'
import test from 'node:test'
import {createHash} from 'node:crypto'
import {historyEncoder,applyHistory} from '../lib/history.mjs'
import {selected} from '../lib/selection.mjs'
import {catalog} from '../lib/catalog.mjs'
import {validate} from '../lib/bank.mjs'
import {lessons,words} from '../lib/seed.mjs'
import {variantOf} from '../lib/mathBank.mjs'
import {grade,run,view,settleMilestones} from '../lib/logic.mjs'
import {initializeRules} from '../lib/rewards.mjs'
import {mergeStrokes,readStrokes,boardTransform,changeDraft,draftFrame} from '../lib/sketch.mjs'
import {readRoute,routeHash} from '../lib/navigation.mjs'
import {issue} from '../components/ParentTools.mjs'
const questions=validate(catalog)
const child={id:'pupil',role:'child'}
const now=Date.parse('2026-12-17T01:00Z')
const setup=()=>{
 const db=structuredClone({lessons,questions,words})
 const act=(action,p)=>run(db,child,action,p,now)
 const state=()=>{const s={...view(db,child,now),user:child};settleMilestones(db,s,now);return s}
 const item=id=>db.items.find(i=>i.id===id)
 const answer=id=>act('answer',{id,attempt:1,answer:item(id).question.answer})
 return {db,act,state,item,answer}
}
test('current catalogue covers every lesson with a curated set of keyboard/touch tasks',()=>{
 const live=questions.filter(q=>q.status==='published'&&selected(q))
 const groups=Object.groupBy(live,q=>q.lessonId)
 assert.equal(Object.keys(groups).length,lessons.length)
 for(const lesson of lessons){
   const qs=groups[lesson.id]
   assert.ok(qs.length>=(lesson.subject==='math'?10:20),lesson.id)
   for(const q of qs){
     assert.ok(!['steps','speaking','photo','recording'].includes(q.type),q.id)
     assert.doesNotMatch(q.prompt,/请拍照|并录音|录一段|上传图片|拍摄/)
     for(const seed of q.dynamic?[0,1,2]:[0]){
       const x=variantOf(q,seed)
       assert.equal(issue(x,lessons),'',q.id)
       if(lesson.subject==='math'&&!x.options)assert.match(x.answer,/^[0-9 |./%-]+$/,q.id)
       assert.equal(grade(x,x.answer,lesson.subject),['writing','translation'].includes(x.type)?null:true,x.id)
       if(x.type==='multiple')assert.equal(grade(x,x.answer.split('|').reverse().join('|'),lesson.subject),true)
       if(x.type==='sort')assert.notEqual(x.options.join('|'),x.answer,x.id)
     }
   }
 }
 assert.equal(live.find(q=>q.prompt.includes('8 × 2.4')&&q.lessonId==='m1').level,2)
 assert.equal(live.find(q=>q.prompt.includes('12 × 2.6')&&q.lessonId==='m1').level,2)
})
test('a revised practice keeps started work, updates untouched questions and appends new ones',()=>{
 const {db,act,item,answer,state}=setup()
 const open=()=>act('free',{mode:'practice',lessonId:'m92'})
 const ids=open().ids
 answer(ids[0])
 act('draft',{id:ids[1],draft:'work'})
 const old=ids.slice(0,3).map(id=>item(id).question)
 for(const q of old)db.questions.find(x=>x.id===q.id).version++
 db.questions.push({...old[0],id:'extra'})
 db.bankRevision=1
 const current=open()
 assert.equal(item(ids[0]).question.version,old[0].version)
 assert.equal(item(ids[1]).draft,'work')
 assert.equal(item(ids[2]).question.version,old[2].version+1)
 assert.equal(current.ids.length,ids.length+1)
 assert.deepEqual(current.ids.slice(0,-1),ids)
 assert.ok(state().history.find(i=>i.id===ids[0]).done)
 assert.throws(()=>act('answer',{id:ids[2],version:old[2].version,answer:'1',attempt:1}),/已更新/)
})
test('every earned tier pays once, has no recursive effect and survives acknowledgement',()=>{
 const {db,act,state,answer}=setup()
 state()
 const p=act('free',{mode:'practice',lessonId:'m1'})
 const first=answer(p.ids[0])
 const s=state(),w=db.wallet
 assert.equal(first.points,10)
 assert.equal(w.total,10+w.bonusTotal)
 assert.equal(w.bonusTotal,s.celebration.badges.reduce((a,c)=>a+c.points,0))
 assert.ok(w.bonusTotal>0)
 assert.equal(s.badgeGroups.足迹.at(-1).value,10)
 const before=structuredClone(w)
 answer(p.ids[0]);state();state()
 assert.deepEqual(w,before)
 act('rewardSeen',s.celebration.receipt)
 assert.equal(state().celebration,undefined)
 assert.throws(()=>act('rewardSeen',{count:100000,total:0}))
 for(const id of p.ids.slice(1,11))answer(id)
 const next=state()
 assert.ok(next.celebration.starUp)
 const tier=next.celebration.badges.find(c=>c.name==='独当一面')
 assert.equal(tier.threshold,10)
 assert.equal(w.total,w.ledger.reduce((n,row)=>n+row.delta,0))
 const value=w.total
 act('rewardSeen',s.celebration.receipt)
 assert.equal(state().celebration.badges.length,next.celebration.badges.length)
 assert.equal(w.total,value)
})
test('existing milestones backfill once without changing historical item scores or custom rules',()=>{
 const {db,act,state,item,answer}=setup()
 const p=act('free',{mode:'practice',lessonId:'e1'})
 answer(p.ids[0])
 const prior=structuredClone(item(p.ids[0]))
 state();state()
 assert.equal(db.wallet.ledger.filter(x=>x.reason.includes('补发')).length,1)
 assert.equal(db.wallet.ledger.filter(x=>x.reason.startsWith('成就')).length,0)
 assert.deepEqual(item(p.ids[0]),prior)
 const base={stars:[5,10,20,50,100],revision:0,rate:10}
 db.rules=structuredClone(base)
 initializeRules(db)
 assert.deepEqual(db.rules.stars,[10,20,30,60,100])
 db.rules={...base,revision:2}
 initializeRules(db)
 assert.deepEqual(db.rules.stars,base.stars)
})
test('a refresh can restore lesson, unit, session, index, summary, but cannot enter another role',()=>{
 const {act,state}=setup()
 const p=act('free',{mode:'practice',lessonId:'m92'})
 const s=state(),links=[['home'],['math'],['english'],['review'],['exams']]
 const target={page:'math',selection:{lessonId:'m92'},practice:{...p,start:6,summary:true}}
 const url=routeHash(target)
 const direct=readRoute(url,s,links)
 assert.equal(direct.selection.math,'因数与倍数')
 assert.equal(direct.practice.start,6)
 assert.equal(direct.practice.summary,true)
 assert.deepEqual(direct.practice.ids,p.ids)
 assert.equal(routeHash(direct),url)
 assert.equal(readRoute('#/bank',s,links).page,'home')
 assert.equal(readRoute('#/math/unknown?q=missing',s,links).practice,null)
 assert.equal(readRoute('#/math/m1?q='+p.ids[0],s,links).practice,null)
 assert.equal(routeHash(readRoute('#/english?tab=words&word=4',s,links)),'#/english?tab=words&word=4')
 assert.equal(routeHash(readRoute('#/math?unit=7',s,links)),'#/math?unit=7')
})
const stroke=(id,tool='pen')=>({id,tool,color:'#433a30',width:5,points:[[12,10],[34,22]]})
test('draft patches preserve concurrent drawings and text, ignore duplicate retries and reject corrupt data',()=>{
 const i={draft:'',attempts:[],done:false}
 const send=(p,rev=0)=>changeDraft(i,{...p,rev},now)
 send({ops:[{add:[stroke('a')]}],batch:'first'})
 const frame=send({draft:'3',ops:[{add:[stroke('b','circle')]}]})
 assert.deepEqual(readStrokes(frame.sketch).map(l=>l.id),['a','b'])
 assert.equal(draftFrame(i,frame.rev).same,true)
 send({ops:[{remove:['a']}]})
 send({ops:[{add:[stroke('a')]}],batch:'first'})
 assert.equal(i.draft,'3')
 assert.deepEqual(readStrokes(i.sketch).map(l=>l.id),['b'])
 assert.throws(()=>send({ops:[{add:[stroke('c','bad')]}]}),/笔迹/)
 assert.throws(()=>send({ops:[{add:[{...stroke('e'),points:[[NaN,1]]}]}]}),/笔迹/)
 assert.deepEqual(mergeStrokes([],[]),[])
 const legacy=readStrokes('[{"color":"#123456","width":4,"points":[[1,1]]}]')
 assert.equal(legacy[0].id,'old-0')
 const box=boardTransform(legacy,1280,720)
 assert.equal(box.scale,720/700)
 assert.equal(box.x+400*box.scale,640)
 assert.equal(changeDraft(i,{attempts:1,draft:'stale'},now).expired,true)
 assert.equal(i.draft,'3')
 i.done=true
 assert.equal(send({batch:'first'}).expired,true)
})
test('incremental history skips unchanged answers, supports removals and never reuses another role',()=>{
 const encode=historyEncoder(v=>createHash('sha256').update(v).digest('hex'),2)
 const before=[{id:'a',done:false},{id:'b',done:true}],scope='p:child:1'
 const response=(history,tag,bankTag=scope)=>{
   const s={bankTag,history}
   encode(s,tag)
   return s
 }
 const full=response(before)
 const same=response(before,full.historyTag)
 assert.equal(same.history,undefined)
 assert.deepEqual(same.historyPatch,{changed:[]})
 assert.equal(applyHistory(before,same.historyPatch),before)
 const updated=[{id:'a',done:true},before[1]],patch=response(updated,full.historyTag)
 assert.deepEqual(patch.historyPatch.changed,[updated[0]])
 assert.deepEqual(applyHistory(before,patch.historyPatch),updated)
 const replaced=[{id:'c'},updated[0]]
 const next=response(replaced,patch.historyTag)
 assert.deepEqual(applyHistory(updated,next.historyPatch),replaced)
 assert.deepEqual(response(replaced,next.historyTag,'p:admin:1').history,replaced)
 assert.deepEqual(response(before,full.historyTag).history,before)
})
test('two devices cannot double credit overlapping focus time',()=>{
 const {db,act,item}=setup()
 const [a,b]=act('free',{mode:'practice',lessonId:'m1'}).ids
 for(const [id,offset] of [[a,0],[a,0],[a,5],[b,20]])run(db,child,'time',{id,seconds:20},now+offset*1000)
 assert.equal(item(a).seconds,25)
 assert.equal(item(b).seconds,15)
})
test('phone punctuation is accepted while English capitalization exercises stay strict',()=>{
 assert.equal(grade({answer:"don't"},'don’t','english'),true)
 for(const q of questions.filter(q=>q.lessonId==='e1'&&!q.options)){
   assert.equal(q.strict,true)
   const swapped=q.answer===q.answer.toLowerCase()?q.answer.toUpperCase():q.answer.toLowerCase()
   assert.equal(grade(q,swapped,'english'),false)
 }
})
test('reverse only the previous historical award and settle the new one once',()=>{
 const {db,state}=setup()
 state()
 const w=db.wallet
 Object.assign(w,{badgeEdition:1,total:1476,balance:1616,bonusTotal:1300,badges:{old:{at:1}},ledger:[{delta:1300,earn:true,reason:'已有成就补发 · 34 档',at:1}]})
 for(const i of db.items){i.done=true;i.correct=true;i.seconds=180}
 state()
 assert.ok(w.bonusTotal>=0)
 assert.equal(w.total,176+w.bonusTotal)
 assert.equal(w.balance,316+w.bonusTotal)
 assert.equal(w.badges.old,undefined)
 const before=structuredClone(w.ledger)
 state()
 assert.deepEqual(w.ledger,before)
})
test('uncapped historical differences settle once without repricing later earnings',()=>{
 const {db,state}=setup()
 state()
 const w=db.wallet
 const old={at:10,points:5},recent={at:11,points:5}
 Object.assign(w,{badgeEdition:2,total:436,balance:576,bonusTotal:265,
 badges:{'七日坚持:7':old,'心无旁骛:1':recent,'百题里程:100':{at:10,points:20},'百题里程:300':{at:10,points:40},'百题里程:500':{at:10,points:80},'百题里程:1000':{at:10,points:85},'积少成多:100':{at:10,points:30}},
 ledger:[{at:10,earn:true,reason:'新版成就补发 · 6 档',delta:260}]})
 const s=state()
 assert.equal(old.points,100)
 assert.equal(recent.points,5)
 assert.equal(w.balance,1546)
 assert.equal(w.total,1406)
 assert.equal(w.bonusTotal,1235)
 assert.equal(s.badgeGroups.足迹.find(c=>c.name==='积少成多').value,171)
 const again=state()
 assert.equal(again.wallet.balance,1546)
 assert.equal(w.ledger.length,2)
 const cards=Object.values(s.badgeGroups).flat()
 assert.deepEqual(cards.find(c=>c.name==='百题里程').bonuses,[50,150,300,600,1200])
 assert.deepEqual(cards.find(c=>c.name==='七日坚持').bonuses,[100,200,500,1000,2000])
 assert.ok(cards.every(c=>c.bonuses.every((x,i,a)=>x>0&&(!i||x>a[i-1]))))
})
test('minutes are credited only on approval and spent once by an admin without charging points twice',async()=>{
 const {remainingMinutes}=await import('../lib/minutes.mjs')
 const {db,act,state}=setup()
 state()
 const w=db.wallet
 const admin=(action,p,role='admin')=>run(db,{role,id:role,name:'test'},action,p,now)
 admin('adjust',{delta:150000,reason:'test'})
 const {id}=act('redeem',{minutes:30})
 assert.equal(remainingMinutes(w),0)
 admin('approve',{id})
 admin('direct',{minutes:10,reason:'test'})
 assert.equal(remainingMinutes(w),40)
 const before=w.balance
 const p={minutes:25,mutationId:'one'}
 assert.throws(()=>act('useTime',p))
 assert.throws(()=>admin('useTime',p,'parent'))
 admin('useTime',p);admin('useTime',p)
 assert.equal(remainingMinutes(w),15)
 assert.throws(()=>admin('useTime',{minutes:16}))
 assert.equal(w.balance,before)
})
test('remove four awards once, preserve other badges, remaining minutes and seen position',()=>{
 const {db,state}=setup()
 state()
 const w=db.wallet
 const entries=['知识地图','第一片叶','多面手','再想一步','举一反三'].map((name,j)=>[name+':1',{name,points:[150,10,70,70,70][j]}])
 Object.assign(w,{badgeEdition:3,badges:Object.fromEntries(entries),balance:1306,total:370,bonusTotal:370,rewardSeen:{count:3,total:230},requests:[{minutes:1,status:'approved'}]})
 for(let i=0;i<2;i++){
   const s=state()
   assert.equal(w.balance,946)
   assert.equal(w.total,10)
   assert.equal(w.bonusTotal,10)
   assert.equal(w.requests[0].minutes,1)
   assert.deepEqual(Object.keys(w.badges),['第一片叶:1'])
   assert.deepEqual(w.rewardSeen,{count:1,total:10})
   assert.equal(w.ledger.filter(x=>x.delta===-360).length,1)
   assert.equal(s.celebration,undefined)
 }
})
test('admin points change rank both ways without earning answer milestones',()=>{
 const {db,state}=setup()
 state()
 const change=delta=>run(db,{id:'admin',role:'admin',name:'admin'},'adjust',{delta,reason:'test'},now)
 change(1750)
 const s=state()
 assert.equal(s.rank.index,1)
 assert.equal(s.badgeGroups.足迹.find(c=>c.name==='积少成多').value,0)
 change(-1700)
 assert.equal(state().rank.stars,0)
 assert.equal(db.wallet.total,50)
})
