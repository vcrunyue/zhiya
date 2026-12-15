'use client'
import {useState,useEffect} from 'react'
import {createPortal} from 'react-dom'
import {Rich} from './common'
import {Diagram,Parts} from './MathGuide'
import {Field,Modal} from './ParentCommon'
import {types} from './ParentTools.mjs'

export async function api(action,p={},signal){
 const r=await fetch('/api',{method:'POST',headers:{'X-Zhiya':'1','Content-Type':'application/json'},body:JSON.stringify({action,p}),signal})
 const data=await r.json()
 if(!r.ok)throw Error(data.error||'无法连接组卷接口')
 return data.result
}
export function Config({close,info,update}){
 const [base,B]=useState(info.base||'https://api.openai.com/v1')
 const [model,M]=useState(info.model||'gpt-4o-mini')
 const [key,K]=useState(''),[error,E]=useState('')
 async function save(clear){
   try{
     const next=await api(clear?'paperClear':'paperSave',clear?{}:{base:base.trim(),model:model.trim(),key:key.trim()})
     update(next);K('');close()
   }catch(e){E(e.message)}
 }
 return <Modal title="组卷接口" close={close}>
   <small>兼容 Chat Completions。只在点击生成或换题时调用。</small>
   <Field title="API 地址"><input type="url" autoComplete="off" value={base} onChange={e=>B(e.target.value)}/></Field>
   <Field title="模型"><input value={model} onChange={e=>M(e.target.value)}/></Field>
   <Field title="API Key"><input autoComplete="new-password" type="password" value={key} placeholder={info.configured?'已加密保存，修改时重新填写':'粘贴密钥'} onChange={e=>K(e.target.value)}/></Field>
   <small>累计请求 {info.calls||0} 次 · 已报告 {info.tokens||0} tokens {info.missing>0&&' · '+info.missing+' 次未报告用量'}</small>
   {error&&<p role="alert">{error}</p>}
   <div className="p-row">{!!info.configured&&<button onClick={()=>confirm('清除已保存的密钥？')&&save(true)}>清除密钥</button>}
   <button className="p-main" disabled={!key.trim()} onClick={()=>save(false)}>保存并启用</button></div>
 </Modal>
}

export function PrintPaper({rows,title,minutes}){
 const [mode,set]=useState('')
 useEffect(()=>{
   if(!mode)return
   let stop=false
   const done=()=>set('')
   window.addEventListener('afterprint',done)
   const root=document.querySelector('.zy-print')
   Promise.all([document.fonts.ready,...Array.from(root.querySelectorAll('img'),i=>i.decode().catch(()=>{}))]).then(()=>{if(!stop)window.print()})
   return ()=>{stop=true;window.removeEventListener('afterprint',done)}
 },[mode])
 return <div className="p-row"><button onClick={()=>set('test')}>试卷 PDF</button><button onClick={()=>set('key')}>答案 PDF</button>
 {mode&&createPortal(<article className="zy-print">
 <h1>{title} · {mode==='key'?'答案与解析':'试卷'}</h1>
 <p>{rows.length} 题　{minutes} 分钟　{mode==='test'&&'姓名 ______________　日期 __________'}</p>
 {rows.map((q,i)=><section key={q.id}>
 <b>{i+1}. {types[q.type]}　</b>
 {mode==='key'?<><Rich text={q.answer.replaceAll('|',' ｜ ')}/><p><Rich text={q.explanation}/></p>{q.speak&&<p>朗读材料　{q.speak}</p>}</>:<>
 <Rich text={q.prompt}/><Diagram data={q.diagram}/><Parts q={q}/>
 {q.image&&<img src={q.image} alt="题目配图"/>}
 {q.options?.map((x,j)=><p key={j}>{String.fromCharCode(65+j)}. <Rich text={x}/></p>)}
 {q.rights&&<p>{q.rights.join('　')}</p>}
 <div style={{height:q.level>2?'25mm':'10mm'}}/>
 </>}</section>)}
 </article>,document.body)}
 </div>
}
