import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { randomBytes,randomUUID,scryptSync,timingSafeEqual,createHash } from 'node:crypto'
import { lessons,questions,words,previousMath } from './seed.mjs'
import {catalog} from './catalog.mjs'
import {validate,digest} from './bank.mjs'
import {historyEncoder} from './history.mjs'
import {draftFrame} from './sketch.mjs'
import {types} from '../components/ParentTools.mjs'
import {covers} from './covers.mjs'
import { rank,run,view,settleMilestones } from './logic.mjs'

const key=()=>randomBytes(32).toString('hex')
const hash=x=>createHash('sha256').update(x).digest('hex')
const encodeHistory=historyEncoder(hash)
const pwd=(pw,salt=key())=>salt+':'+scryptSync(pw,salt,32).toString('hex')
function check(ok,message='没有操作权限'){if(!ok)throw Error(message)}
const demo=!!process.env.VERCEL
export const dir=resolve(demo?'/tmp/zhiya':process.env.ZHIYA_DIR||'./data')
let sql
function tx(fn){
 sql.exec('BEGIN IMMEDIATE')
 try{const result=fn();sql.exec('COMMIT');return result}
 catch(e){sql.exec('ROLLBACK');throw e}
}
export function connect(){
 if(sql)return sql
 mkdirSync(dir,{recursive:true})
 sql=new DatabaseSync(resolve(dir,'home.db'))
 sql.exec(`PRAGMA busy_timeout=8000; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS family(id INTEGER PRIMARY KEY, body TEXT);
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, login TEXT UNIQUE, name TEXT, role TEXT,pw TEXT,prefs TEXT DEFAULT '{}');
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid TEXT, expires INTEGER);
 CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY, mime TEXT, body BLOB);
 CREATE TABLE IF NOT EXISTS fails(login TEXT PRIMARY KEY,count INTEGER,until INTEGER);`)
 if(!sql.prepare('SELECT id FROM family').get()){
  try{
   const passwords=demo?{admin:'Preview-Admin',student:'Preview-Student'}:JSON.parse(readFileSync(resolve(dir,'initial.json'),'utf8'))
   tx(()=>{
    if(sql.prepare('SELECT id FROM family').get())return
    for(const [login,name,role] of [['admin','管理员','admin'],['student','小芽','child']]){
     check(passwords[login]?.length>=8,'请检查初始密码')
     sql.prepare('INSERT INTO users(id,login,name,role,pw) VALUES(?,?,?,?,?)').run(randomUUID(),login,name,role,pwd(passwords[login]))
    }
    const bank=validate(catalog)
    sql.prepare('INSERT INTO family VALUES(1,?)').run(JSON.stringify({lessons,questions:bank,words,versions:[],mathEdition:1}))
    sql.exec('CREATE TABLE IF NOT EXISTS bank_sync(id INTEGER PRIMARY KEY,run INTEGER,sha TEXT,hash TEXT,source TEXT)')
    sql.prepare('INSERT OR REPLACE INTO bank_sync VALUES(1,0,?,?,?)').run('seed',digest(bank),JSON.stringify(bank))
   })
  }catch(e){sql.close();sql=null;throw e}
 }
 tx(()=>{
  const f=JSON.parse(sql.prepare('SELECT body FROM family WHERE id=1').get().body)
  // Also retire old accounts when a pre-migration backup is restored.
  const former=sql.prepare("SELECT id FROM users WHERE role='parent'").all()
  let transferred=false
  if(former.length){
    const admin=sql.prepare("SELECT id FROM users WHERE role='admin'").get()
    check(admin,'缺少管理员')
    for(const t of f.templates||[]){
      if(!former.some(u=>u.id===t.owner))continue
      const base=t.name
      let n=1
      while(f.templates.some(other=>other.owner===admin.id&&other.name===t.name))t.name=base+' ('+(++n)+')'
      t.owner=admin.id
      transferred=true
    }
    sql.exec("DELETE FROM sessions WHERE uid IN (SELECT id FROM users WHERE role='parent'); DELETE FROM fails WHERE login IN (SELECT login FROM users WHERE role='parent'); DELETE FROM users WHERE role='parent'")
  }
  if(upgradeMath(f)||transferred)sql.prepare('UPDATE family SET body=? WHERE id=1').run(JSON.stringify(f))
 })
 return sql
}
export function upgradeMath(f){
 if(f.mathEdition>=1)return false
 const before=new Map(previousMath.map(q=>[q.id,q]))
 const existing=new Map(f.questions.map(q=>[q.id,q]))
 const courses=new Set(f.lessons.filter(l=>l.subject==='math').map(l=>l.id))
 for(const q of questions){
  if(!courses.has(q.lessonId))continue
  const old=existing.get(q.id)
  if(!old){
   if(!before.has(q.id)&&!f.questions.some(x=>x.lessonId===q.lessonId&&x.prompt===q.prompt&&String(x.parts)===String(q.parts)))f.questions.push(q)
  }else if(before.has(q.id)&&JSON.stringify(old)===JSON.stringify(before.get(q.id))){
    f.versions.push(structuredClone(old))
    Object.assign(old,q)
  }
 }
 f.mathEdition=1
 f.bankRevision=(f.bankRevision||0)+1
 return true
}
export function getUser(token){
 if(!token)return null
 return connect().prepare("SELECT id,name,login,role,prefs FROM users JOIN sessions ON id=uid WHERE role IN ('admin','child') AND token=? AND expires>?").get(hash(token),Date.now())
}
export function login(p){
 const db=connect(), now=Date.now()
 const account=String(p.login).trim().toLowerCase().slice(0,50)
 const fails=db.prepare('SELECT * FROM fails WHERE login=?').get(account)
 check(!fails||fails.until<now||fails.count<8,'尝试过多，请稍后再试')
 const user=db.prepare("SELECT * FROM users WHERE login=? AND role IN ('admin','child')").get(account)
 const value=pwd(String(p.password).slice(0,128),user?.pw.split(':')[0])
 if(!user||!timingSafeEqual(Buffer.from(user.pw),Buffer.from(value))){
  db.prepare('INSERT OR REPLACE INTO fails VALUES(?,?,?)').run(account,(fails?.until>now?fails.count:0)+1,now+300000)
  throw Error('账号或密码有误')
 }
 const token=key(),seconds=p.remember?2592000:43200
 db.prepare('DELETE FROM fails WHERE login=? OR until<?').run(account,now)
 db.prepare('DELETE FROM sessions WHERE expires<?').run(now)
 db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(token),user.id,now+seconds*1000)
 return {token,seconds}
}
export const logout=token=>connect().prepare('DELETE FROM sessions WHERE token=?').run(hash(token||''))

function saveUser(p){
 const old=p.id&&sql.prepare('SELECT * FROM users WHERE id=?').get(p.id)
 check(old&&['admin','child'].includes(old.role),'账号不存在')
 const name=p.name?.trim().slice(0,24)||old?.name,login=(p.login?.trim()||old?.login||'').toLowerCase()
 check(name&&/^[\w.\-\u4e00-\u9fff]{2,50}$/.test(login),'请填写姓名和至少 2 位账号')
 check((old&&!p.password)||p.password?.length>=8&&p.password.length<=128,'密码需为 8 至 128 位')
 check(!sql.prepare('SELECT id FROM users WHERE login=? AND id<>?').get(login,p.id||''),'账号已存在')
 sql.prepare('UPDATE users SET name=?,login=?,pw=? WHERE id=?').run(name,login,p.password?pwd(p.password):old.pw,p.id)
  if(p.password)sql.prepare('DELETE FROM sessions WHERE uid=?').run(p.id)
}
function edit(f,action,p){
 if(action==='saveLesson'){
  const l=p.lesson, old=f.lessons.find(x=>x.id===l.id)
  check(l.title?.trim()&&l.unit?.trim()&&['math','english'].includes(l.subject),'请填写完整课程')
  const lesson={...l,id:old?.id||randomUUID()}
  if(old)Object.assign(old,lesson);else f.lessons.push(lesson)
  return {id:lesson.id}
 }
 check(p.questions?.length>0,'未选择题目')
 const ids=[]
 for(const q of p.questions){
  const old=f.questions.find(x=>x.id===q.id)
  check(f.lessons.some(l=>l.id===q.lessonId)&&q.prompt?.trim()&&Object.hasOwn(types,q.type),'请检查题干、题型和知识点')
  check([1,2,3,4,5].includes(+q.level)&&+q.minutes>0&&+q.minutes<=180,'请检查难度与时间')
  for(const src of [q.image,q.audio])check(!src||/^(https:\/\/|\/(?!\/))/.test(src),'媒体地址格式不正确')
  check(!f.questions.some(x=>x.id!==old?.id&&x.prompt.trim()===q.prompt.trim()&&JSON.stringify(x.parts)===JSON.stringify(q.parts)&&x.lessonId===q.lessonId&&x.status!=='archived'&&q.status!=='archived'),'同一课内已有相同题目')
  if(q.diagram){check(['bars','frame','estimate','grid','triangle','trapezoid','parallelogram'].includes(q.diagram.kind),'图形类型无效');if(q.diagram.kind==='bars')check(Array.isArray(q.diagram.values)&&q.diagram.values.length<=10&&q.diagram.values.every(n=>Number.isFinite(n)&&n>0)&&Array.isArray(q.diagram.labels)&&q.diagram.labels.every(x=>typeof x==='string')&&q.diagram.values.length===q.diagram.labels.length,'统计图无效');if(['grid','estimate'].includes(q.diagram.kind))check([q.diagram.x,q.diagram.h].every(n=>Number.isInteger(n)&&n>=1&&n<=80),'网格尺寸无效')}
  if(q.type==='multipart')check(Array.isArray(q.parts)&&q.parts.length>=2&&q.parts.every(x=>typeof x==='string'&&x.trim())&&q.parts.length===q.answer.split('|').length&&q.answer.split('|').every(x=>x.trim()),'小问和答案必须一一对应')
  const item={...q,dynamic:false,level:+q.level,minutes:+q.minutes,id:old?.id||randomUUID(),version:1+(old?.version||0),status:q.status||'published'}
  if(old){check(!q.version||+q.version===old.version,'题目已被修改，请刷新后重试');f.versions.unshift({...old});f.questions[f.questions.indexOf(old)]=item}
  else f.questions.push(item)
  ids.push(item.id)
 }
 return {ids}
}
// A read-only index per Node process. External writers (bank updates, restores)
// change SQLite's data_version. Local commits replace the index after commit.
let draftIndex, dataVersion, latestSketch
const waiting=new Set()
function indexDrafts(f){
 draftIndex=new Map()
 for(const i of f.items||[])draftIndex.set(i.id,i)
 for(const exam of f.exams||[])if(exam.published!==false&&exam.status!=='ready'){
   for(const i of exam.items)draftIndex.set(i.id,i)
 }
 latestSketch=null
 for(const i of draftIndex.values()){
   if(!i.done&&i.sketch&&i.sketchAt>(latestSketch?.sketchAt||0))latestSketch=i
 }
 // Wake only the clients whose drawing, attempt or active question changed.
 for(const checkChange of waiting)checkChange()
}
function readDraft(u,p){
 check(['admin','child'].includes(u.role))
 const version=sql.prepare('PRAGMA data_version').get().data_version
 if(!draftIndex||version!==dataVersion){
   indexDrafts(JSON.parse(sql.prepare('SELECT body FROM family WHERE id=1').get().body))
   dataVersion=version
 }
 if(p.latest){
   check(u.role==='admin')
   return latestSketch?{id:latestSketch.id,question:{prompt:latestSketch.question.prompt}}:{id:null}
 }
 const item=draftIndex.get(p.id)
 if(!item)return {expired:true}
 return draftFrame(item,p.rev)
}
// Hold no DB transaction while waiting. Recheck authorization in the route
// after the wait and before returning any new data. Other workers / restores
// are picked up by the bounded timeout and PRAGMA data_version on the next read.
export function waitForDraft(u,p,signal){
 connect()
 const snapshot=readDraft(u,p)
 if((p.latest?snapshot.id!==p.id:!snapshot.same)||signal?.aborted||waiting.size>=64)return
 return new Promise(resolve=>{
   function release(){
     clearTimeout(timer)
     signal?.removeEventListener('abort',release)
     waiting.delete(checkChange)
     resolve()
   }
   function checkChange(){
     if(p.latest){
       if((latestSketch?.id??null)!==p.id)release()
       return
     }
     const i=draftIndex.get(p.id)
     if(!i||i.done!==snapshot.done||(i.draftRev||0)!==p.rev||i.attempts.length!==snapshot.attempts||i.question.version!==snapshot.version)release()
   }
   const timer=setTimeout(release,8000)
   waiting.add(checkChange)
   signal?.addEventListener('abort',release,{once:true})
 })
}
function compactItem(item){
 const {sketch,draftBatches,...rest}=item
 if(sketch)rest.hasSketch=true
 return rest
}
export function processAction(u,action,p={},cachedBank,cachedHistory){
 check(u.role==='admin'||u.role==='child')
 connect()
 if(action==='draftRead')return {result:readDraft(u,p)}
 let written
 const response=tx(()=>{
  const raw=sql.prepare('SELECT body FROM family WHERE id=1').get().body
  const f=JSON.parse(raw)
  let result
  if(action==='prefs'||action==='cover'){
   const saved=JSON.parse(sql.prepare('SELECT prefs FROM users WHERE id=?').get(u.id).prefs)
   if(action==='cover'){
    check(u.role==='child'&&covers.some(c=>c.id===p.id&&c.rank<=rank(f.wallet.total).index),'达到相应段位即可解锁')
    u.prefs=JSON.stringify({...saved,cover:p.id})
   }else u.prefs=JSON.stringify({...p,cover:saved.cover})
   check(u.prefs.length<8000,'设置过长')
   sql.prepare('UPDATE users SET prefs=? WHERE id=?').run(u.prefs,u.id)
  }else if(['saveQuestions','saveLesson','account'].includes(action)){
   check(u.role==='admin')
   if(action==='account')saveUser(p)
   else {result=edit(f,action,p);f.bankRevision=(f.bankRevision||0)+1}
  }else if(action!=='state')result=run(f,{id:u.id,name:u.name,role:u.role},action,p)
  const quiet=['time','draft','rewardSeen'].includes(action)
  let state
  if(!quiet){
   state=view(f,u)
   settleMilestones(f,state)
   if(u.role!=='child')delete state.celebration
   state.bankTag='learning4:'+u.id+':'+u.role+':'+(f.bankRevision||0)
   if(cachedBank===state.bankTag)delete state.questions
   else if(u.role==='child')state.questions=state.questions.map(({id,lessonId,type,version,level})=>({id,lessonId,type,version,level}))
   state.history=state.history.map(compactItem)
   encodeHistory(state,cachedBank===state.bankTag?cachedHistory:null)
   if(state.historyPatch){delete state.lessons;delete state.words}
   state.tasks=state.tasks.map(compactItem)
   state.exams=state.exams.map(e=>({...e,items:e.items.map(compactItem)}))
   state.user={...u,prefs:JSON.parse(u.prefs)}
   state.demo=demo
   if(u.role==='admin'){
    state.users=sql.prepare('SELECT id,login,name,role FROM users').all()
    if(cachedBank!==state.bankTag)state.versions=f.versions
   }
  }
  const body=JSON.stringify(f)
  if(body!==raw){
    sql.prepare('UPDATE family SET body=? WHERE id=1').run(body)
    written=f
  }
  return {result,state}
 })
 if(written)indexDrafts(written)
 return response
}
export function putMedia(u,mime,buffer){
 const id=randomUUID()
 check(/^(image\/(jpeg|png|webp|gif)|audio\/(mpeg|webm|ogg|mp4|wav|x-wav|aac))$/.test(mime)&&u.role==='admin','不支持该文件类型')
 check(buffer.length<=8*1024*1024,'文件不能超过 8 MB')
 sql.prepare('INSERT INTO media VALUES(?,?,?)').run(id,mime,buffer)
 return '/api?media='+id
}
export function getMedia(id){return sql.prepare('SELECT mime,body FROM media WHERE id=?').get(id)}

