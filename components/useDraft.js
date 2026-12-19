import {useState,useEffect,useRef} from 'react'
import {mergeStrokes,readStrokes} from '../lib/sketch.mjs'
import {uid} from './common'

const key=id=>'draft:'+id
export function queuedDraft(id){
 try{return JSON.parse(sessionStorage.getItem(key(id))||'null')}catch{return null}
}
function remember(id,value){
 try{
   if(value)sessionStorage.setItem(key(id),JSON.stringify(value))
   else sessionStorage.removeItem(key(id))
   return true
 }catch{return false}
}
// Let a busy drawing wake the other screen immediately. If a gateway limits
// long requests, temporarily fall back to short version checks.
let shortUntil=0
export async function readDraft(id,rev,signal,latest=false){
 const wait=rev>=0&&Date.now()>=shortUntil
 try{
 const response=await fetch('/api',{method:'POST',headers:{'X-Zhiya':'1','Content-Type':'application/json'},
   body:JSON.stringify({action:'draftRead',p:{id,rev,wait,latest}}),
   signal:signal&&AbortSignal.any?AbortSignal.any([signal,AbortSignal.timeout(13000)]):AbortSignal.timeout(13000)})
 if(!response.ok)throw Error('同步连接中断')
 return (await response.json()).result
 }catch(e){if(wait&&!signal?.aborted)shortUntil=Date.now()+60000;throw e}
}
export const pollDelay=delay=>Date.now()<shortUntil?delay:35
// A channel survives navigating away while a save is in flight. Writes for
// the same item are serialized. Reads never wait behind a whole-page refresh.
const channels=new Map()
function createChannel(item,act){
 let mounted=false,listener,writing,reading,saveTimer,pollTimer,evict,retry=0,expired=false
 let pending=queuedDraft(item.id)
 if(item.done&&!pending?.afterSubmit)pending=null
 if(pending&&(pending.version&&pending.version!==item.question.version||pending.attempts!=null&&pending.attempts!==item.attempts.length))pending=null
 if(pending?.sketch!==undefined){
   // Upgrade a tab left open with an unsent legacy full-board save.
   const old=readStrokes(pending.sketch).map(line=>({...line,id:uid()}))
   pending={id:item.id,draft:pending.draft,ops:old.length?[{add:old}]:[]}
 }
 let rev=-1,base=[],text=item.draft||'',ready=!item.hasSketch,error='',fast=false
 let snapshot={}
 function publish(){
   snapshot={lines:mergeStrokes(base,pending?.ops||[]),value:pending?.draft??text,ready,dirty:!!pending,error}
   listener?.(snapshot)
 }
 publish()
 function nextRead(ms){
   clearTimeout(pollTimer)
   if(mounted&&!expired&&!document.hidden&&(!item.done||rev<0||fast&&item.kind!=='exam'))pollTimer=setTimeout(pull,ms)
 }
 function invalid(){
   if(expired)return
   expired=true;pending=null;remember(item.id,null);clearTimeout(saveTimer)
   if(mounted)act('state').catch(()=>{expired=false;nextRead(3000)})
 }
 async function pull(){
   if(!mounted||document.hidden||expired)return
   if(writing||reading){nextRead(350);return}
   const controller=reading=new AbortController()
   const since=rev
   try{
     const frame=await readDraft(item.id,since,controller.signal)
     if(since!==rev||writing||expired)return
     if(frame.expired||frame.version!==item.question.version||frame.done!==item.done||frame.attempts!==item.attempts.length){invalid();return}
     if(!frame.same){
       rev=frame.rev;base=readStrokes(frame.sketch);text=frame.draft;ready=true
     }
     if(!frame.same||error&&!pending){if(!pending)error='';publish()}
     retry=0
    }catch{if(!controller.signal.aborted){error='连接中断，正在重试';retry=Math.min(retry+1,4);publish()}}
   finally{reading=null;nextRead(retry?2000*retry:pollDelay(fast?950:1800))}
 }
 function schedule(ms){
   if(!saveTimer)saveTimer=setTimeout(()=>flush().catch(()=>{}),ms)
 }
 function change(delta){
   if(expired||item.done&&(!delta.op||item.kind==='exam'))return
   const op={...pending,id:item.id,version:item.question.version,attempts:item.attempts.length}
   if(item.done)op.afterSubmit=true
   else if(delta.draft!==undefined)op.draft=delta.draft
   if(delta.op)op.ops=[...op.ops||[],delta.op]
   op.batch=uid()
   pending=op
   if(!remember(item.id,pending))error='本机空间不足，请保持联网'
   publish()
   schedule(delta.op?32:220)
 }
 async function flush(){
   clearTimeout(saveTimer);saveTimer=null
   if(writing){await writing;return flush()}
   if(!pending||expired)return
   const sent=pending
   writing=(async()=>{
     try{
       const frame=await act('draft',{...sent,rev})
       if(!frame||frame.expired){invalid();throw Error('题目进度已更新')}
       if(frame.same){
         base=mergeStrokes(base,sent.ops||[]);text=sent.draft??text
       }else{base=readStrokes(frame.sketch);text=frame.draft}
       rev=frame.rev;ready=true
       if(pending===sent)pending=null
       else if(pending){
         const remaining={...pending,ops:pending.ops?.slice(sent.ops?.length||0)}
         if(remaining.draft===sent.draft)delete remaining.draft
         pending=remaining
       }
       remember(item.id,pending)
       retry=0;error='';publish()
     }catch(e){
       if(!expired){
         error=/草图|草稿|笔迹/.test(e.message)?e.message:'暂存本机，联网后同步'
         publish();retry=Math.min(4,retry+1)
         if(mounted)schedule(1800*retry)
       }
       throw e
     }finally{writing=null}
   })()
   await writing
   if(pending&&!expired)return flush()
 }
 function resume(){
   if(document.hidden){clearTimeout(pollTimer);reading?.abort();flush().catch(()=>{});return}
   if(!mounted)return
   flush().catch(()=>{});nextRead(0)
 }
 function hide(){
   if(!pending||expired)return
   const body=JSON.stringify({action:'draft',p:{...pending,rev}})
   if(new Blob([body]).size<60000&&!writing)fetch('/api',{method:'POST',keepalive:true,
     headers:{'X-Zhiya':'1','Content-Type':'application/json'},body}).catch(()=>{})
 }
 function release(){
   if(!mounted)evict=setTimeout(()=>{if(!mounted&&channels.get(item.id)===channel)channels.delete(item.id)},3000)
 }
 function retryDetached(){
   if(mounted||writing||expired)return
   clearTimeout(evict)
   flush().catch(()=>{}).finally(release)
 }
 function attach(fn){
   mounted=true;listener=fn;clearTimeout(evict)
   if(!pending)remember(item.id,null)
   publish();resume()
   window.addEventListener('online',resume)
   window.addEventListener('pagehide',hide)
   document.addEventListener('visibilitychange',resume)
   return ()=>{
     mounted=false;listener=null;clearTimeout(pollTimer);reading?.abort()
     window.removeEventListener('online',resume)
     window.removeEventListener('pagehide',hide)
     document.removeEventListener('visibilitychange',resume)
     flush().catch(()=>{}).finally(release)
   }
 }
 const channel={item,attach,change,flush,retryDetached,speed:v=>{fast=v;if(v)nextRead(0)}}
 return channel
}
function channelFor(item,act){
 let ch=channels.get(item.id)
 if(!ch||ch.item.done!==item.done||ch.item.attempts.length!==item.attempts.length||ch.item.question.version!==item.question.version){
   ch=createChannel(item,act);channels.set(item.id,ch)
 }
 return ch
}
// A learner can leave the page or turn to another question while offline.
// Only replay this tab's unsent changes to the same item and attempt.
export function resumeDrafts(state,act){
 let keys
 try{keys=Object.keys(sessionStorage).filter(k=>k.startsWith('draft:'))}catch{return}
 if(!keys.length)return
 const byId=new Map([...state.tasks,...state.history,...state.exams.filter(e=>e.status==='running').flatMap(e=>e.items)].map(i=>[i.id,i]))
 for(const name of keys){
   const id=name.slice(6),item=byId.get(id)
   if(!item)continue
   const p=queuedDraft(id)
   if(!p||p.id!==id||item.done&&!p.afterSubmit||p.version&&p.version!==item.question.version||p.attempts!=null&&p.attempts!==item.attempts.length){
     remember(id,null);continue
   }
   channelFor(item,act).retryDetached()
 }
}
export function useDraft(item,act,writing){
 const [state,set]=useState({lines:[],value:item.draft||'',ready:!item.hasSketch,dirty:false})
 const ref=useRef()
 useEffect(()=>{
   const ch=channelFor(item,act)
   ref.current=ch
   return ch.attach(set)
 },[item.id,item.done,item.attempts.length,item.question.version])
 useEffect(()=>{ref.current?.speed(writing)},[writing,item.done,item.attempts.length])
 return {...state,change:delta=>ref.current?.change(delta),flush:()=>ref.current?.flush()}
}
export async function flushPaper(list,act){
 for(const item of list){
   const ch=channels.get(item.id)
   if(ch||queuedDraft(item.id))await channelFor(item,act).flush()
 }
}
