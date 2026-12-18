import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {grade} from '../lib/logic.mjs'
import {branches,cards,topics,progress} from '../lib/englishMap.mjs'
test('English paths keep stable published IDs and unique small steps',()=>{
 const ids=new Set()
 assert.equal(cards.length,100)
 for(const n of branches.flatMap(b=>b[1])){
   const topic=topics['e'+n]
   const qs=JSON.parse(fs.readFileSync('content/english/unit-'+String(n).padStart(2,'0')+'.json'))
   for(const c of topic.cards){
     assert.ok(c.note&&c.example&&c.meaning)
     assert.equal(c.ids.length,10,c.id)
     const group=c.ids.map(id=>qs.find(q=>q.id===id))
     assert.ok(group.every((q,i)=>q?.status==='published'&&(!i||q.level>=group[i-1].level)),c.id)
     assert.ok(new Set(group.map(q=>q.type)).size>=3,c.id)
     for(const q of group.filter(q=>q.id.includes('-path-'))){
       assert.equal(grade(q,q.answer,'english'),true,q.id)
       assert.equal(grade(q,'not-the-answer','english'),false,q.id)
       if(q.type==='single'||q.type==='judge')assert.equal(q.options.filter(o=>grade(q,o,'english')).length,1)
       if(q.type==='sort')assert.notEqual(q.options.join('|'),q.answer)
     }
     for(const id of c.ids){
       assert.ok(!ids.has(id)&&qs.some(q=>q.id===id&&q.lessonId===topic.id),id)
       ids.add(id)
     }
   }
 }
 assert.equal(ids.size,1000)
})
test('latest attempts determine mastery',()=>{
 const attempt=(at,correct)=>({attempts:[{at}],question:{id:'a'},done:true,correct})
 assert.equal(progress([])(['a']),0)
 assert.equal(progress([attempt(2,true)])(['a','b']),1)
 assert.equal(progress([attempt(2,true),attempt(1,false)])(['a']),2)
 assert.equal(progress([attempt(2,true),attempt(3,false)])(['a']),1)
})
