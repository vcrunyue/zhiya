'use client'
import {useEffect,useRef,useState} from 'react'
import {ChevronFirst,ChevronLast,ChevronLeft,ChevronRight} from 'lucide-react'
import Select from './Select'
import {sizes,defaultSize,validNumber,preferenceKey,resizePage,pageWindow} from '../lib/pagination.mjs'
import './Pagination.css'

function initial(key){
 if(typeof window==='undefined')return 20
 try{
   const saved=localStorage.getItem(key)
   if(validNumber(saved,100))return Number(saved)
 }catch{}
 return defaultSize(screen.width||innerWidth,screen.height||innerHeight,matchMedia('(pointer: coarse)').matches)
}

function NumberEntry({label,max,current,save,close}){
 const modal=useRef(null),input=useRef(null)
 const [error,warn]=useState(false)
 useEffect(()=>{
   const el=modal.current
   el.showModal()
   input.current.select()
   return ()=>el.close()
 },[])
 function submit(){
   const value=input.current.value.trim()
   if(!validNumber(value,max)){warn(true);input.current.focus();return}
   close()
   save(Number(value))
 }
 return <dialog className="page-entry" ref={modal} aria-label={label} onCancel={e=>{e.preventDefault();close()}}>
   <label>{label}<input ref={input} inputMode="numeric" defaultValue={current} onChange={()=>warn(false)}
     onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();submit()}}}/></label>
   <small role="alert" className={error?'p-bad':''}>请输入 1 到 {max} 的整数</small>
   <div><button type="button" onClick={close}>取消</button><button type="button" className="primary p-main" onClick={submit}>确定</button></div>
 </dialog>
}

function Controls({where,length,unit,page,total,size,go,resize,ask}){
 const more=total>1
 return <div className="page-tools" role="group" aria-label={where+'分页'}>
   <div className="page-amount">
     <small>共 {length} {unit}</small>
     <Select aria-label="每页数量" value={size} onChange={e=>e.target.value==='custom'?ask('size'):resize(+e.target.value)}>
       {(sizes.includes(size)?sizes:[...sizes,size].sort((a,b)=>a-b)).map(n=><option key={n} value={n}>每页 {n} {unit}</option>)}
       <option value="custom">自定义…</option>
     </Select>
   </div>
   {more&&<div className="page-jump">
     <button type="button" aria-label="首页" disabled={page===1} onClick={()=>go(1)}><ChevronFirst size={18}/></button>
     <button type="button" aria-label="上一页" disabled={page===1} onClick={()=>go(page-1)}><ChevronLeft size={18}/></button>
     <button type="button" className="page-current" aria-label={'跳转页码，当前第 '+page+' 页，共 '+total+' 页'} onClick={()=>ask('page')}>{page} / {total}</button>
     <div className="page-numbers">
       {pageWindow(page,total).map(n=><button type="button" key={n} aria-current={n===page?'page':undefined}
         aria-label={n===page?'跳转页码，当前第 '+page+' 页':'第 '+n+' 页'} onClick={()=>n===page?ask('page'):go(n)}>{n}</button>)}
       <small>共 {total} 页</small>
     </div>
     <button type="button" aria-label="下一页" disabled={page===total} onClick={()=>go(page+1)}><ChevronRight size={18}/></button>
     <button type="button" aria-label="末页" disabled={page===total} onClick={()=>go(total)}><ChevronLast size={18}/></button>
   </div>}
 </div>
}

export default function Pagination({account,scope,...props}){
 const id=preferenceKey(account,scope)
 return <Listing key={id} storage={id} {...props}/>
}
function Listing({rows,storage,children,unit='条',empty}){
 const [size,setSize]=useState(()=>initial(storage)),[requested,setPage]=useState(1),[entry,ask]=useState('')
 const top=useRef(null)
 const total=Math.max(1,Math.ceil(rows.length/size)),page=Math.min(requested,total)
 useEffect(()=>{if(requested>total)setPage(total)},[requested,total])
 function go(n){
   setPage(n)
   requestAnimationFrame(()=>{
     const el=top.current
     if(!el)return
     el.scrollIntoView({block:'start',behavior:'instant'})
     el.focus({preventScroll:true})
   })
 }
 function resize(n){
   if(n===size)return
   try{localStorage.setItem(storage,String(n))}catch{}
   setSize(n)
   go(resizePage(page,size,n))
 }
 if(!rows.length)return empty
 const controls={length:rows.length,unit,page,total,size,go,resize,ask}
 return <div className="page-listing" ref={top} tabIndex={-1}>
   <Controls where="顶部" {...controls}/>
   <div className="p-list">{rows.slice((page-1)*size,page*size).map(children)}</div>
   <Controls where="底部" {...controls}/>
   {entry&&<NumberEntry label={entry==='size'?'每页数量':'跳转到页码'} max={entry==='size'?100:total}
     current={entry==='size'?size:page} save={entry==='size'?resize:go} close={()=>ask('')}/>}
 </div>
}
