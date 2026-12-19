import test from 'node:test'
import assert from 'node:assert/strict'
import {run,view} from '../lib/logic.mjs'
import {lessons,questions,words} from '../lib/seed.mjs'
const child={id:'child',role:'child'}
function setup(){
 const db=structuredClone({lessons,questions,words})
 const act=(action,p)=>run(db,child,action,p)
 const open=(mode,restart,lessonId='m92')=>act('free',{mode,lessonId,restart})
 const item=id=>db.items.find(i=>i.id===id)
 const submit=(id,answer=item(id).question.answer)=>act('answer',{id,answer,attempt:1})
 return {db,act,item,submit,open}
}
test('practice resumes answers, drafts and hints across fresh views without cloning a round',()=>{
 const {db,open,item,submit,act}=setup()
 const p=open('practice')
 assert.equal(p.ids.length,13)
 submit(p.ids[0])
 act('hint',{id:p.ids[1]})
 act('draft',{id:p.ids[2],draft:'42'})
 const saved=view(db,child)
 assert.ok(saved.history.find(i=>i.id===p.ids[0]).done)
 assert.equal(item(p.ids[1]).hints.length,1)
 const r=open('practice')
 assert.deepEqual(r.ids,p.ids)
 assert.equal(r.start,1)
 assert.equal(item(r.ids[2]).draft,'42')
 assert.deepEqual(open('practice',r.round).ids,r.ids)
 assert.throws(()=>open('practice',null,'bad'))
})
test('retired modes cannot start a new session',()=>{
 const {open,act}=setup()
 assert.throws(()=>open('quiz'),/练习模式/)
 assert.throws(()=>act('free',{kind:'diagnostic',questionIds:['e1-1']}),/练习类型/)
})
