import { mkdirSync,existsSync,writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { randomBytes } from 'node:crypto'
const dir=resolve(process.env.ZHIYA_DIR||'./data')
mkdirSync(dir,{recursive:true})
const file=resolve(dir,'initial.json')
if(!existsSync(file)&&!existsSync(resolve(dir,'home.db'))){
 const key=()=>randomBytes(12).toString('base64url')
 writeFileSync(file,JSON.stringify({admin:key(),student:key()},null,2),{mode:0o600,flag:'wx'})
 console.log('初始账号见 '+file)
}
const {connect}=await import('../lib/store.mjs')
connect().close()
