import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {digest,merge,validate} from '../lib/bank.mjs'
import {questions} from '../lib/seed.mjs'
import {view} from '../lib/logic.mjs'

const backup=fileURLToPath(new URL('./backup.mjs',import.meta.url))
function snapshot(){
  const run=(...args)=>execFileSync(process.execPath,[backup,...args],{encoding:'utf8',timeout:60000}).trim()
  const file=run('create')
  run('verify',file)
}
function check(ok,msg){if(!ok)throw Error(msg)}
function current(db){
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='bank_sync'").get())return null
  return db.prepare('SELECT * FROM bank_sync WHERE id=1').get()
}
function plan(db,rows,previous){
  const f=JSON.parse(db.prepare('SELECT body FROM family WHERE id=1').get().body)
  check(f.mathEdition===1,'题库基础版本不匹配')
  const {totals,changes}=merge(f,rows,previous)
  const copy=structuredClone(f)
  const child=view(copy,{role:'child',id:'bank-check'})
  check(child.questions.length&&child.questions.every(q=>!('answer' in q)),'学生题库检查失败')
  return {f,totals,changes}
}
export function apply({sha,run,catalog},dry=false){
  check(typeof sha==='string'&&/^[0-9a-f]{40}$/.test(sha)&&Number.isSafeInteger(run)&&run>0,'发布标识无效')
  const rows=validate(catalog),hash=digest(rows)
  check(process.env.ZHIYA_DIR,'未指定数据目录')
  const db=new DatabaseSync(resolve(process.env.ZHIYA_DIR,'home.db'),{open:false,readOnly:dry})
  db.open()
  try{
    db.exec('PRAGMA busy_timeout=8000')
    const state=current(db)
    check(!state||run>state.run||run===state.run&&sha===state.sha&&hash===state.hash,'旧发布或编号冲突')
    if(state?.run===run)return {unchanged:true,sha}
    const previous=state?JSON.parse(state.source):JSON.parse(JSON.stringify(questions))
    const preview=plan(db,rows,previous)
    if(dry)return {dry:true,sha,...preview.totals}
    if(!state||state.hash!==hash)snapshot()
    db.exec('BEGIN IMMEDIATE')
    try{
      check(current(db)?.run===state?.run,'检测到并发发布，请重试')
      const {f,totals,changes}=plan(db,rows,previous)
      db.exec('CREATE TABLE IF NOT EXISTS bank_sync(id INTEGER PRIMARY KEY,run INTEGER,sha TEXT,hash TEXT,source TEXT)')
      db.prepare('INSERT OR REPLACE INTO bank_sync VALUES(1,?,?,?,?)').run(run,sha,hash,JSON.stringify(rows))
      if(changes.length){
        const body=JSON.stringify(f)
        db.prepare('UPDATE family SET body=? WHERE id=1').run(body)
        check(db.prepare('SELECT body FROM family WHERE id=1').get().body===body,'写入核对失败')
      }
      check(current(db).hash===hash,'版本核对失败')
      db.exec('COMMIT')
      return {sha,run,...totals,revision:f.bankRevision,count:f.questions.length}
    }catch(e){db.exec('ROLLBACK');throw e}
  }finally{db.close()}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const chunks=[]
  let bytes=0
  for await(const chunk of process.stdin){
    bytes+=chunk.length
    check(bytes<=16*1024*1024,'发布包过大')
    chunks.push(chunk)
  }
  try{console.log(JSON.stringify(apply(JSON.parse(Buffer.concat(chunks)),process.argv[2]==='--dry-run')))}
  catch(e){
    // Only emit an ID, never local questions, learner data or filesystem details.
    const id=e.message.match(/^(?:ext-|[em]\d|z-m)[a-z0-9-]{1,72} /)?.[0]||''
    console.error('同步未提交。请检查版本、管理端冲突或题库格式。',id)
    process.exitCode=1
  }
}
