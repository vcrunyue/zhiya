import test from 'node:test'
import assert from 'node:assert/strict'
import {achievements} from '../lib/achievements.mjs'
import {run,view} from '../lib/logic.mjs'

function setup(type='calculate'){
 const child={role:'child',id:'c'}
 const db={lessons:[{id:'m',subject:'math'}],words:[],questions:[{
   id:'q',lessonId:'m',type,version:1,level:1,status:'published',minutes:1,
   answer:'2',prompt:'1+1',hints:['数一数']
 }]}
 const act=(action,p)=>run(db,child,action,p)
 const show=()=>view(db,child)
 const open=mode=>act('free',mode==='unit'?{kind:'test',questionIds:['q']}:{lessonId:'m',mode}).ids[0]
 const answer=(id,answer='2',attempt=1)=>act('answer',{id,answer,attempt})
 return {db,act,show,open,answer}
}
for(const first of ['practice','quiz','unit','daily']){
 test('shared first submission via '+first,()=>{
   const {show,open,answer}=setup()
   const ids={daily:show().tasks[0].id,practice:open('practice'),quiz:open('quiz'),unit:open('unit')}
   assert.equal(answer(ids[first]).points,10)
   assert.equal(answer(ids[first]).points,10)
   for(const key in ids)if(key!==first)assert.equal(answer(ids[key]).points,0)
   assert.equal(answer(open('unit')).points,0)
   assert.equal(show().wallet.total,10)
 })
}
test('switching modes retains hint discount and failed first answers',()=>{
 const {open,act,answer}=setup()
 act('hint',{id:open('practice')})
 assert.equal(answer(open('quiz')).points,5)
 const other=setup()
 const id=other.open('practice')
 other.answer(id,'3')
 assert.equal(other.answer(other.open('unit')).points,0)
 assert.equal(other.answer(id,'2',2).points,0)
})
test('pending manual work reserves first attempt before grading',()=>{
 const {open,answer,db,show}=setup('writing')
 const id=open('quiz'),second=open('practice')
 assert.ok(answer(id).pending)
 answer(second)
 for(const q of [second,id])run(db,{role:'parent',name:'P'},'grade',{id:q,correct:true})
 assert.equal(show().wallet.total,10)
 assert.equal(db.items.find(i=>i.id===id).points,10)
})
test('44 unique achievements, historic milestones, focus time and perfect rounds',()=>{
 const {show,open,answer,act}=setup()
 const id=open('quiz')
 act('time',{id,seconds:3600})
 answer(id)
 const s=show()
 const cards=Object.values(achievements(s)).flat()
 assert.equal(new Set(cards.map(c=>c.name)).size,44)
 assert.ok(cards.every(c=>c.steps.length<=5&&c.bonuses.every(Number.isInteger)))
 const get=name=>cards.find(c=>c.name===name)
 assert.equal(get('五分积累').value,0)
 const discounted=setup(), one=discounted.open('practice')
 discounted.act('hint',{id:one});discounted.answer(one)
 assert.equal(achievements(discounted.show()).挑战[0].value,1)
 assert.equal(get('时间收藏家').value,60)
 assert.equal(get('满分收藏家').value,1)
 const steps=[100,300,500,1000,2000]
 assert.deepEqual(get('百题里程').steps,steps)
 const [i]=s.history
 for(const [index,n] of steps.entries()){
   const group=achievements({...s,history:Array.from({length:n},(_,id)=>({...i,id}))})
   assert.equal(group.足迹[1].stage,index+1)
   assert.equal(group.测试.at(-1).value,1)
 }
 s.history.push({...i,done:false,attempts:[]})
 s.exams=[{status:'pending',items:[i]},{status:'finished',retake:true,items:[i]}]
 assert.equal(achievements(s).测试.at(-1).value,0)
})
test('a later independent correction counts once, a retry does not count as perfect',()=>{
 const {open,answer,show}=setup()
 const id=open('unit')
 answer(id,'3')
 answer(id,'2',2)
 answer(open('practice'))
 const groups=achievements(show())
 assert.equal(groups.复习[0].value,1)
 assert.equal(groups.复习[2].value,1)
 assert.equal(groups.测试.at(-1).value,0)
})
