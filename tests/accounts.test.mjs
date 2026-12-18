import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

test('retire legacy role and sessions while preserving admin and student data',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'zhiya-roles-'))
 process.env.ZHIYA_DIR=dir
 delete process.env.VERCEL
 let db
 try{
   writeFileSync(join(dir,'initial.json'),JSON.stringify({admin:'test-only-admin',student:'test-only-student'}))
   db=(await import('../lib/store.mjs?initial')).connect()
   const admin=db.prepare("SELECT id,role FROM users WHERE role='admin'").get()
   db.exec("INSERT INTO users(id,role,login) VALUES('old','parent','legacy'); INSERT INTO sessions VALUES('old-test','old',0); INSERT INTO fails VALUES('legacy',1,0)")
   const before=JSON.parse(db.prepare('SELECT body FROM family').get().body)
   before.templates=[{owner:'old',name:'复习',settings:{count:5}},{owner:admin.id,name:'复习',settings:{count:10}}]
   db.prepare('UPDATE family SET body=?').run(JSON.stringify(before))
   db.close()
   const {connect,processAction}=await import('../lib/store.mjs?upgrade')
   db=connect()
   assert.deepEqual(db.prepare('SELECT role FROM users ORDER BY role').all().map(u=>u.role),['admin','child'])
   for(const t of ['sessions','fails'])assert.equal(db.prepare('SELECT COUNT(*) AS n FROM '+t).get().n,0)
   const after=JSON.parse(db.prepare('SELECT body FROM family').get().body)
   assert.ok(after.templates.every(t=>t.owner===admin.id))
   assert.equal(new Set(after.templates.map(t=>t.name)).size,2)
   assert.deepEqual({...after,templates:[]},{...before,templates:[]})
   assert.throws(()=>processAction(admin,'account',{login:'new',name:'A',password:'test-only-new'}),/账号不存在/)
   assert.throws(()=>processAction({id:'old',role:'parent'},'state',{}),/权限/)
 }finally{
   if(db?.isOpen)db.close()
   rmSync(dir,{recursive:true,force:true})
 }
})
