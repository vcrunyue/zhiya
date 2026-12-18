import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {run,view} from '../lib/logic.mjs'
import {paperAI} from '../lib/paperAI.mjs'
import {plan,history,split} from '../lib/papers.mjs'

const parent={role:'parent',id:'p'},admin={role:'admin',id:'a'},child={role:'child',id:'s'}
const lessons=[{id:'m',subject:'math',title:'除法'},{id:'n',subject:'math',title:'乘法'}]
const q={id:'q',prompt:'8÷2',lessonId:'m',type:'calculate',level:1,minutes:1,hints:[],answer:'4',explanation:'平均分成两份',status:'published',version:1}
const bank=Array.from({length:20},(_,i)=>({...q,id:'q'+i,prompt:i+'÷2',lessonId:i<10?'m':'n',level:i%2+1}))
const config={focus:true,ratio:[20,50,20,10],count:10,original:50,unseen:true}
const db=()=>({questions:[q],lessons,words:[]})
test('multi-topic draws are unique and respect star quotas, priority and volume',()=>{
 const h=history({tasks:[],history:[],exams:[]},0)
 h.seen.add('q0')
 const slots=plan(bank,h,{...config,count:8,distribute:true,weights:[25,75,0,0,0]})
 assert.equal(new Set(slots.map(s=>s.q.id)).size,8)
 assert.equal(slots.filter(s=>s.q.level===2).length,6)
 assert.equal(slots.filter(s=>s.q.lessonId==='n').length,4)
 assert.ok(!slots.some(s=>s.q.id==='q0'))
 assert.throws(()=>plan([],h,config))
 assert.throws(()=>split(8,[10,45]))
})
test('targeted paper uses recent errors, same type variants and independent quotas',()=>{
 const today='2026-12-14'
 const tasks=[0,1,2].map(i=>({question:bank[i],hints:[],attempts:[{correct:false,at:Date.parse(today)-(i===2?31:0)*86400000}]}))
 const h=history({today,tasks,history:[],exams:[]},30)
 assert.equal(h.wrong.size,2)
 const slots=plan(bank,h,config,true)
 assert.deepEqual([...new Set(slots.map(s=>s.source))].map(k=>slots.filter(s=>s.source===k).length),[2,5,2,1])
 assert.equal(slots.filter(s=>s.make).length,5)
 assert.ok(slots.slice(2,7).every(s=>s.q.lessonId==='m'))
})
test('private paper snapshot, review, optional collection and account-scoped templates',()=>{
 const d=db(),date=view(d,admin).today
 const draft={...q,id:'new-1',prompt:'12÷3'}
 const p={title:'专项',minutes:10,date,drafts:[draft],questionIds:[draft.id]}
 assert.throws(()=>run(d,parent,'exam',p))
 run(d,admin,'paperTemplate',{name:'A',settings:config})
 assert.throws(()=>view(d,parent),/无权/)
 assert.equal(view(d,child).templates.length,0)
 assert.equal(view(d,admin).templates.length,1)
 const {id}=run(d,admin,'exam',p)
 const i=d.exams[0].items[0]
 assert.equal(view(d,child).exams[0].items[0].question.answer,undefined)
 assert.equal(d.questions.length,1)
 run(d,child,'startExam',{id})
 run(d,child,'draft',{id:i.id,draft:'5'})
 run(d,child,'submitExam',{id})
 assert.equal(d.reviews[0].wrong,1)
 const {ids}=run(d,child,'free',{questionIds:[i.question.id]})
 assert.equal(run(d,child,'answer',{id:ids[0],answer:'4',attempt:1}).points,0)
 assert.equal(d.questions.length,1)
 run(d,admin,'exam',{...p,drafts:[],questionIds:[i.question.id]})
 assert.equal(d.exams[0].items[0].question.prompt,draft.prompt)
 draft.collect=true
 run(d,admin,'exam',p)
 assert.equal(d.questions.length,2)
 assert.equal(d.questions[1].id,d.exams[0].items[0].question.id)
})
test('admin-only encrypted config, two calls, usage, correction and failed review',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'paper-test-')),sql=new DatabaseSync(':memory:')
 t.after(()=>{sql.close();rmSync(dir,{recursive:true,force:true})})
 sql.exec('CREATE TABLE family (id INTEGER PRIMARY KEY,body TEXT)')
 sql.prepare('INSERT INTO family VALUES(1,?)').run(JSON.stringify(db()))
 const params={model:'mock',base:'https://example.com/v1',key:'dummy-test-value'}
 for(const u of [parent,child])await assert.rejects(paperAI(u,'paperSave',params,sql,dir))
 const api=(action,p,send)=>paperAI(admin,action,p,sql,dir,send)
 await assert.rejects(api('paperSave',{...params,base:'http://example.com'}))
 const info=await api('paperSave',params)
 assert.ok(!JSON.stringify(info).includes(params.key))
 assert.ok(!Buffer.from(sql.prepare('SELECT secret FROM paperAI').get().secret).includes(params.key))
 let calls=0,approved=true
 const mock=async (url,key,body)=>{
   calls++
   assert.equal(key,params.key)
   assert.equal(url.pathname,'/v1/chat/completions')
   assert.ok(!JSON.stringify(body).includes(params.key))
   const content=JSON.stringify({approved,questions:[{...q,prompt:'12÷3',answer:calls===1?'3':'4'}]})
   return {choices:[{message:{content}}],usage:{total_tokens:20}}
 }
 const gen=()=>api('paperGenerate',{slots:[{id:'q',make:true}]},mock)
 assert.equal((await gen()).questions[0].answer,'4')
 assert.equal(calls,2)
 assert.equal((await api('paperInfo')).tokens,40)
 approved=false
 await assert.rejects(gen(),/复核/)
 await api('paperClear')
 await assert.rejects(gen(),/先设置/)
})

test('original slot uses the actual failed variant in both preview and exam',()=>{
 const d=db(),state=view(d,child)
 const item=d.items[0]
 item.question={...q,prompt:'20÷5'}
 run(d,child,'answer',{id:item.id,answer:'8',attempt:1})
 const h=history(view(d,admin),30)
 const [{q:original}]=plan([q],h,{...config,ratio:[100,0,0,0],original:0,count:1},true)
 assert.equal(original.prompt,'20÷5')
 const p={title:'原题',date:state.today,minutes:5,questionIds:[q.id],snapshots:[[q.id,original.snapshot]]}
 assert.throws(()=>run(d,parent,'exam',p))
 run(d,admin,'exam',p)
 assert.equal(d.exams[0].items[0].question.prompt,original.prompt)
 assert.equal(d.questions[0].prompt,'8÷2')
})
