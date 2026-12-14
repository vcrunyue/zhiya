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
test('quiz samples unseen questions, rejects hints, closes on a wrong answer and rotates on explicit retry',()=>{
 const {db,act,item,submit,open}=setup()
 const p=open('practice')
 submit(p.ids[0])
 const quiz=open('quiz')
 const qs=quiz.ids.map(id=>item(id).question.id)
 assert.equal(qs.length,5)
 assert.ok(!qs.includes(item(p.ids[0]).question.id))
 assert.throws(()=>act('hint',{id:quiz.ids[0]}),/不提供提示/)
 const first=item(quiz.ids[0])
 const fail=submit(first.id,first.question.answer.split('|').map(()=>'-1').join('|'))
 assert.ok(fail.done&&!fail.correct)
 assert.equal(first.hints.length,0)
 assert.equal(open('quiz').start,1)
 for(const id of quiz.ids.slice(1)) submit(id)
 assert.deepEqual(open('quiz').ids,quiz.ids)
 const again=open('quiz',quiz.round)
 assert.ok(again.ids.every(id=>!qs.includes(item(id).question.id)))
 assert.deepEqual(open('quiz',quiz.round).ids,again.ids)
 assert.deepEqual(open('practice').ids,p.ids)
 assert.ok(open('quiz',null,'e1').ids.length<=5)
 assert.equal(view(db,child).history.filter(i=>i.round===quiz.round).length,5)
})
