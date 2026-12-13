import {chromium} from '@playwright/test'
import fs from 'node:fs'
import {questions} from '../lib/seed.mjs'
const b=await chromium.launch({channel:'chrome',headless:true})
try{
const pw=JSON.parse(fs.readFileSync('../../work/qa/initial.json','utf8'))
const base='http://127.0.0.1:3217'
async function login(name){
 const p=await b.newPage({viewport:{width:1250,height:810}})
 p.on('pageerror',e=>console.log('ERROR',e.message))
 p.on('console',e=>{if(e.type()==='error') console.log(e.text().slice(0,140))})
 p.setDefaultTimeout(5000);await p.goto(base);await p.locator('[name=login]').fill(name);await p.locator('[name=password]').fill(pw[name])
 await p.locator('button.primary').click();await p.waitForSelector('aside')
 return p
}
const click=(p,name)=>p.getByRole('button',{name,exact:true}).first().click()
const snap=async(p,n)=>{await p.waitForTimeout(550);await p.screenshot({path:'../../work/'+n+'.png'});console.log(n,(await p.innerText('body')).slice(0,85))}
const student=await login('student')
await snap(student,'dashboard')
const hit=async(p,action,payload={})=>(await (await p.request.post(base+'/api',{headers:{'x-zhiya':'1'},data:{action,p:payload}})).json())
const db=(await hit(student,'state')).state
const i=db.tasks.find(t=>t.question.type==='calculate')
console.log('first',db.tasks[0].question.type,'index',db.tasks.indexOf(i))
await student.locator('.hero button').click()
await student.locator('.practice>.row:last-child button').nth(db.tasks.indexOf(i)).click()
await student.locator('input[placeholder="输入答案"]').fill(questions.find(q=>q.id===i.question.id).answer)
await click(student,'提交答案');await student.waitForSelector('.feedback')
await snap(student,'result');await click(student,'返回')
await click(student,'成长奖励')
if((await hit(student,'state')).state.wallet.balance>=10){
 await click(student,'申请兑换');await student.locator('[aria-label=兑换分钟数]').fill('1');await click(student,'提交申请');await student.waitForTimeout(500)
}
for(const id of ['math','english','review','exams','settings']){
 await student.locator('aside nav button').nth(['home','math','english','review','exams','wallet','settings'].indexOf(id)).click();await snap(student,id)
}
const parent=await login('admin')
for(let i=0;i<9;i++){
 await parent.locator('aside nav button').nth(i).click();await snap(parent,'p'+i)
 if(i===5&&await parent.getByText('同意',{exact:true}).count()){await click(parent,'同意');await parent.waitForTimeout(500)}
}
console.log('exchange',(await hit(student,'state')).state.wallet.requests[0]?.status)
}finally{await b.close()}

