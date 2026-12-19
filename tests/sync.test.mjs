import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {applyHistory} from '../lib/history.mjs'

test('a second screen and a read-only adult wake on committed drawings and submissions',async t=>{
 const root=mkdtempSync(join(tmpdir(),'zhiya-live-'))
 process.env.ZHIYA_DIR=root
 delete process.env.VERCEL
 writeFileSync(join(root,'initial.json'),JSON.stringify({admin:randomUUID(),student:randomUUID()}))
 const {connect,processAction,waitForDraft}=await import('../lib/store.mjs')
 const db=connect()
 t.after(()=>{db.close();rmSync(root,{force:true,recursive:true})})
 const user=role=>db.prepare('SELECT id,login,name,role,prefs FROM users WHERE role=?').get(role)
 const child=user('child'),adult=user('admin')
 const act=(action,p,cache)=>processAction(child,action,p,cache?.bankTag,cache?.historyTag)
 const {result:{ids:[id,other]},state}=act('free',{mode:'practice',lessonId:'m57'})
 assert.ok(state.history.every(i=>!('answer' in i.question)))
 assert.throws(()=>act('draftRead',{latest:true}),/权限/)
 assert.throws(()=>processAction(adult,'draft',{id,draft:'5'}),/无权/)
 const read=()=>act('draftRead',{id}).result
 const latest=()=>processAction(adult,'draftRead',{latest:true}).result.id
 const watch=(user,p)=>{
   const controller=new AbortController()
   const timeout=setTimeout(()=>controller.abort(),1800)
   const wait=waitForDraft(user,p,controller.signal)
   assert.ok(wait instanceof Promise)
   return wait.then(()=>{clearTimeout(timeout);assert.equal(controller.signal.aborted,false)})
 }
 const stroke={id:'one',tool:'line',width:4,color:'#123456',points:[[0,1],[9,5]]}
 const draw={id,rev:0,ops:[{add:[stroke]}],batch:'pen-a'}
 assert.equal(latest(),null)
 const tablet=watch(child,{id,rev:0})
 const parent=watch(adult,{latest:true,id:null})
 act('draft',draw)
 await Promise.all([tablet,parent])
 assert.equal(latest(),id)
 assert.deepEqual(JSON.parse(read().sketch),[stroke])
 const moving=watch(adult,{latest:true,id})
 act('draft',{...draw,id:other})
 await moving
 assert.equal(latest(),other)
 const saved=act('state',{},state).state
 assert.equal(saved.questions,undefined)
 assert.equal(saved.history,undefined)
 assert.equal(saved.historyPatch.changed.length,2)
 const restored=applyHistory(state.history,saved.historyPatch)
 assert.deepEqual(restored,act('state').state.history)
 assert.ok(restored.every(i=>!i.sketch&&!i.draftBatches))
 const answer=watch(child,{id,rev:read().rev})
 act('answer',{id,attempt:1,answer:'300'})
 await answer
 assert.ok(read().done)
 assert.ok(act('draft',draw).result.expired)
 const before=act('state').state
 const original=before.history.find(i=>i.id===id)
 const correction={...draw,rev:read().rev,afterSubmit:true,version:original.question.version,attempts:1,
   ops:[{add:[{...stroke,id:'two'}]}],batch:'pen-b'}
 for(const bad of [{draft:'override'},{attempts:0},{sketch:'[]'},{afterSubmit:false}]){
   assert.ok(act('draft',{...correction,...bad}).result.expired)
 }
 assert.throws(()=>processAction(adult,'draft',correction),/无权/)
 const listening=watch(child,{id,rev:read().rev})
 act('draft',correction)
 await listening
 act('draft',correction)
 assert.deepEqual(JSON.parse(read().sketch).map(l=>l.id),['one','two'])
 const after=act('state').state
 const updated=after.history.find(i=>i.id===id)
 for(const key of ['draft','attempts','correct','points','done'])assert.deepEqual(updated[key],original[key])
 assert.equal(after.wallet.balance,before.wallet.balance)
 const refresh=processAction(adult,'state',{},state.bankTag,state.historyTag).state
 assert.ok(refresh.history&&refresh.questions&&refresh.versions)
 assert.equal(refresh.celebration,undefined)
})
