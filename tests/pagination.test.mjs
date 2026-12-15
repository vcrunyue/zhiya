import test from 'node:test'
import assert from 'node:assert/strict'
import {sizes,defaultSize,validNumber,resizePage,pageWindow,preferenceKey} from '../lib/pagination.mjs'

test('device defaults persist across screen rotation and list preferences are isolated',()=>{
 for(const [w,h,touch,expected] of [[390,844,true,10],[820,1180,true,20],[1280,800,false,30]]){
   assert.equal(defaultSize(w,h,touch),expected)
   assert.equal(defaultSize(h,w,touch),expected)
 }
 assert.notEqual(preferenceKey('a','bank'),preferenceKey('b','bank'))
 assert.notEqual(preferenceKey('a','flow'),preferenceKey('a','requests'))
})
test('positive integers only for page and size',()=>{
 for(const v of ['0','-1','1.5','101','1e1','','abc'])assert.equal(validNumber(v,100),false)
 for(const v of [...sizes,1,37])assert.equal(validNumber(v,100),true)
 assert.ok(validNumber(1161,1161))
})
test('size changes retain the first visible row, including the last partial page',()=>{
 for(const old of sizes)for(const size of [...sizes,1,37]){
   for(let page=1;page<=Math.ceil(1161/old);page++){
     const start=(page-1)*old,n=resizePage(page,old,size)
     assert.ok(start>=(n-1)*size&&start<n*size)
   }
 }
})
test('numbered buttons include active page and stay in bounds',()=>{
 for(const n of [1,2,5,12,117,1161])for(let p=1;p<=n;p++){
   const pages=pageWindow(p,n)
   assert.ok(pages.includes(p)&&pages[0]>=1&&pages.at(-1)<=n)
   assert.equal(pages.length,Math.min(n,5))
 }
})
