import {readdirSync,readFileSync,lstatSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {files,validate,merge,digest} from '../lib/bank.mjs'
import {lessons,questions} from '../lib/seed.mjs'
import {catalog} from '../lib/catalog.mjs'

const disk = readdirSync('content',{recursive:true}).map(p=>p.replaceAll('\\','/'))
for(const p of disk){
  if(['math','english'].includes(p))continue
  if(!files.includes(p)||!lstatSync('content/'+p).isFile())throw Error('未登记的题库文件 '+p)
}
const rows=validate(catalog)
let previous=JSON.parse(JSON.stringify(questions))
const base=process.env.BANK_BASE
if(base&&/^[0-9a-f]{40}$/.test(base)&&!/^0+$/.test(base)){
  const show=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024})
  const paths=show('ls-tree','-r','--name-only',base,'content').trim()
  if(paths)previous=files.flatMap(file=>JSON.parse(show('show',base+':content/'+file)))
  const changed=show('diff','--name-only',base,'HEAD').trim().split('\n')
  if(process.env.BANK_CONTENT_ONLY==='1'&&changed.some(p=>!p.startsWith('content/')))throw Error('题库分支只能修改 content/ 文件')
}
const {totals,changes}=merge({questions:structuredClone(previous),lessons,versions:[]},rows,previous)
const counts=Object.fromEntries(['m','e'].map(subject=>[subject,[1,2,3,4,5].map(level=>rows.filter(q=>q.lessonId.startsWith(subject)&&q.level===level&&q.status==='published').length)]))
console.log(JSON.stringify({count:rows.length,stars:counts,...totals,answerChanges:changes.filter(c=>c.answerChanged).map(c=>c.id),sha256:digest(rows)}))
if(process.argv[2]==='pack'){
  const {GITHUB_SHA:sha,GITHUB_RUN_NUMBER:run}=process.env
  if(!/^[0-9a-f]{40}$/.test(sha)||!Number.isSafeInteger(+run)||+run<1)throw Error('缺少发布版本')
  const body=JSON.stringify({sha,run:+run,catalog})
  if(Buffer.byteLength(body)>16*1024*1024)throw Error('超过 16 MiB')
  writeFileSync(process.argv[3],body,{mode:0o600})
}
