import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {branches,cards,topics,progress} from '../lib/englishMap.mjs'
test('English paths keep stable published IDs and unique small steps',()=>{
 const ids=new Set()
 assert.equal(cards.length,100)
 for(const n of branches.flatMap(b=>b[1])){
   const topic=topics['e'+n]
   const qs=JSON.parse(fs.readFileSync('content/english/unit-'+String(n).padStart(2,'0')+'.json'))
   for(const c of topic.cards){
     assert.ok(c.note&&c.example&&c.meaning&&c.ids.length>=2)
     for(const id of c.ids){
       assert.ok(!ids.has(id)&&qs.some(q=>q.id===id&&q.lessonId===topic.id),id)
       ids.add(id)
     }
   }
 }
 assert.equal(ids.size,480)
})
test('latest attempts determine mastery',()=>{
 const attempt=(at,correct)=>({attempts:[{at}],question:{id:'a'},done:true,correct})
 assert.equal(progress([])(['a']),0)
 assert.equal(progress([attempt(2,true)])(['a','b']),1)
 assert.equal(progress([attempt(2,true),attempt(1,false)])(['a']),2)
 assert.equal(progress([attempt(2,true),attempt(3,false)])(['a']),1)
})
