import {chromium} from '@playwright/test'
import fs from 'node:fs'
const b=await chromium.launch({channel:'chrome'})
try{
for(const [user,width,height] of [['student',820,1110],['admin',393,852],['student',1440,900]]){
 const p=await b.newPage({viewport:{width,height}});p.setDefaultTimeout(5000)
 p.on("pageerror",e=>console.log(e.message))
 await p.goto('http://127.0.0.1:3217');await p.locator('[name=login]').waitFor()
 if(width===1440)await p.screenshot({path:'../../work/login.png'})
 await p.fill('[name=login]',user);await p.fill('[name=password]',JSON.parse(fs.readFileSync('../../work/qa/initial.json'))[user]);await p.click('button.primary');await p.waitForSelector('.inner')
 for(let i=0;i<(user==='admin'?9:7);i++){
 if(width<1000)await p.click('.mobile')
 await p.locator('aside nav button').nth(i).click()
 await p.waitForTimeout(320)
 const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
 if(overflow)console.log(width,i,overflow)
 }
}
}finally{await b.close()}
