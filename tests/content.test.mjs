import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import {catalog} from '../lib/catalog.mjs'
import {validate} from '../lib/bank.mjs'
import {questions,lessons} from '../lib/seed.mjs'
import {apply} from '../scripts/receive-bank.mjs'
import {view} from '../lib/logic.mjs'

const file='math/unit-01.json'
const extra={id:'ext-m1-test-basket',lessonId:'m1',level:2,minutes:2,type:'application',
  prompt:'每个采摘筐重 0.65 千克，7 个空筐和 2 千克水果一共重多少千克？',
  hints:['先算空筐总重。','水果的质量只加一次。'],answer:'6.55',explanation:'0.65 × 7 + 2 = 6.55（千克）。',status:'published',version:1}
function fixture(){
  const c=Object.groupBy(questions,q=>q.lessonId)
  const map=new Map(lessons.map(l=>[l.id,l]))
  const keys=new Map()
  for(const sub of ['math','english']){
    const units=[...new Set(lessons.filter(l=>l.subject===sub).map(l=>l.unit))]
    units.forEach((unit,i)=>keys.set(sub+unit,sub+'/unit-'+String(i+1).padStart(2,'0')+'.json'))
  }
  const data={}
  for(const [id,rows] of Object.entries(c)){
    const l=map.get(id)
    ;(data[keys.get(l.subject+l.unit)]??=[]).push(...structuredClone(rows))
  }
  return data
}
test('published content follows course index',()=>assert.ok(validate(catalog).length>0))
test('reject duplicate, numeric clone, invalid math, malformed choices, diagram and unknown fields',()=>{
  for(const [patch,re] of [
    [{id:questions[0].id},/重复/],
    [{prompt:extra.prompt.replace('0.65','0.75')},/重复/],
    [{type:'calculate',prompt:'计算 3.75 × 2.4。',answer:'7'},/算式/],
    [{type:'calculate',prompt:'计算 3.75 × 2.4。',answer:'9',level:3},/2 星/],
    [{type:'calculate',prompt:'计算 3.75 × 2.4。',answer:'9',level:2},/两位小数/],
    [{type:'calculate',prompt:'计算 12 × 2.6。',answer:'31.2',level:1},/至少定为 2 星/],
    [{level:1,minutes:3},/1 星/],
    [{level:1,minutes:1,type:'multipart',parts:['谁？','多少？'],answer:'1|2'},/1 星/],
    [{level:5,minutes:2},/5 星/],
    [{type:'single',options:['1','2']},/选项/],
    [{type:'multipart',parts:['谁？','多少？']},/小问/],
    [{diagram:{kind:'grid',x:999,h:1}},/尺寸/],
    [{code:'alert()'},/未知字段/],
    [{minutes:8},/用时/],
    [{lessonId:'m50'},/课时|唯一名称/]
  ]){
    const c=fixture()
    c[file].push(extra,{...extra,id:'ext-m1-second-test',prompt:'新的题目是什么？',...patch})
    assert.throws(()=>validate(c),re)
  }
})
test('sync adds, updates, archives, backs up, keeps work and rolls back on conflict or database failure',t=>{
  const dir=mkdtempSync(resolve(tmpdir(),'zhiya-bank-'))
  const env={...process.env,ZHIYA_DIR:dir,ZHIYA_BACKUP_DIR:resolve(dir,'backup')}
  delete env.VERCEL
  execFileSync(process.execPath,['scripts/init.mjs'],{env})
  process.env.ZHIYA_DIR=dir
  process.env.ZHIYA_BACKUP_DIR=env.ZHIYA_BACKUP_DIR
  const db=new DatabaseSync(resolve(dir,'home.db'))
  t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true})})
  const load=()=>JSON.parse(db.prepare('SELECT body FROM family').get().body)
  const put=f=>db.prepare('UPDATE family SET body=?').run(JSON.stringify(f))
  const c=fixture(), bank=validate(c)
  const f=load()
  db.exec('DROP TABLE bank_sync')
  f.questions=structuredClone(bank)
  f.questions.push({...extra,id:'local',prompt:'手动添加的独立题目'})
  view(f,{role:'child',id:'student'})
  f.wallet.balance=250
  f.exams.push({id:'snapshot',items:[{question:bank[0]}],status:'running',startedAt:Date.now(),minutes:60})
  f.reviews.push({questionId:bank[0].id,due:'2027-01-01',stage:1,wrong:1})
  put(f)
  const submit=(run,dry=false)=>apply({sha:'a'.repeat(40),run,catalog:c},dry)
  assert.equal(submit(1).count,1078)
  c[file].push(structuredClone(extra))
  assert.equal(submit(2,true).added,1)
  assert.deepEqual(load(),f)
  assert.equal(submit(2).added,1)
  assert.equal(submit(2).unchanged,true)
  assert.throws(()=>submit(1),/旧发布/)
  const q=c[file].at(-1)
  q.explanation+='先乘后加。'
  assert.throws(()=>submit(3),/version/)
  q.version++
  assert.equal(submit(3).updated,1)
  c[file].pop()
  assert.equal(submit(4).archived,1)
  const after=load()
  for(const k of ['items','exams','wallet','reviews'])assert.deepEqual(after[k],f[k])
  assert.equal(after.questions.at(-1).status,'archived')
  assert.equal(after.questions.at(-2).id,'local')
  assert.equal(after.bankRevision,3)
  assert.equal(after.versions.length,2)
  assert.equal(readdirSync(env.ZHIYA_BACKUP_DIR).length,4)
  const change=c[file][0]
  change.version++
  change.dynamic=false
  change.explanation+='检查单位。'
  db.exec("CREATE TRIGGER fail BEFORE UPDATE ON family BEGIN SELECT RAISE(ABORT,'abort-import'); END")
  assert.throws(()=>submit(5),/abort-import/)
  assert.equal(db.prepare('SELECT run FROM bank_sync').get().run,4)
  assert.deepEqual(load(),after)
  db.exec('DROP TRIGGER fail')
  after.questions[0].version++
  put(after)
  assert.throws(()=>submit(5),/管理端/)
  assert.deepEqual(load(),after)
})
