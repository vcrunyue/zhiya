'use client'
import {Diagram,Parts} from './MathGuide'
import Select from './Select'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, FolderOpen, X } from 'lucide-react'
import { Rich } from './common'
import { subjects, types, states } from './ParentTools.mjs'

export function LessonOptions({lessons}){
  return Object.entries(subjects).map(([s,name])=><optgroup key={s} label={name}>
    {lessons.filter(l=>l.subject===s).map(l=><option key={l.id} value={l.id}>{l.page?'P'+l.page+' · ':''}{l.title}{l.hidden?'（隐藏）':''}</option>)}
  </optgroup>)
}

export function Preview({q,compact=false}){
  return <div className="p-stack p-tight">
    {!compact&&<><small>{types[q.type]} · {q.level} 星 · {q.minutes} 分钟 {q.version?' · v'+q.version:''}</small>
    <div className="p-text"><Rich text={q.prompt}/></div></>}
    <Diagram data={q.diagram}/><Parts q={q}/>
    {q.image&&<img src={q.image} alt="题目配图"/>}
    {q.audio&&<audio controls preload="none" src={q.audio}/>}
    {q.speak&&<small>朗读文本 · {q.speak}</small>}
    {q.options?.map((x,i)=><div key={i}>{i+1}. <Rich text={x}/></div>)}
    {q.rights?.length>0 && <div>右列 · {q.rights.join(' ｜ ')}</div>}
    {q.hints?.map((h,i)=><small key={i}>提示 {i+1} · {h}</small>)}
    {compact?<div className="pq-solution">
      <div><b>参考答案</b> <Rich text={q.answer.split('|').join(' ｜ ')}/></div>
      {q.explanation&&<p><b>解题思路</b><Rich text={q.explanation}/></p>}
    </div>:<div className="p-sub p-stack p-tight">
      <strong>参考答案</strong>
      <Rich text={q.answer}/>
      <Rich text={q.explanation}/>
    </div>}
  </div>
}

export function useCatalog(db, exam=false){
  const [f,set]=useState({s:'',u:'',l:'',word:'',level:'',type:'',status:exam?'published':''})
  const bind=k=>({value:f[k],onChange:e=>set({...f,[k]:e.target.value,...(k==='s'?{l:'',u:''}:k==='u'?{l:''}:{})})})
  const catalog=db.lessons.filter(l=>(!f.s||l.subject===f.s)&&(!exam||!l.hidden))
  const units=[...new Set(catalog.map(l=>l.unit))]
  const lessons=catalog.filter(l=>!f.u||l.unit===f.u)
  const lessonMap=new Map(lessons.map(l=>[l.id,l]))
  const visible=db.questions.filter(q=>{
    const lesson=lessonMap.get(q.lessonId)
    return lesson&&(!f.l||f.l===q.lessonId)&&(!f.type||f.type===q.type)&&(!f.level||+f.level===q.level)
        &&(!f.status||q.status===f.status)&&[q.id,q.prompt,...q.parts||[],lesson.unit,lesson.title].join(' ').toLowerCase().includes(f.word.toLowerCase().trim())
  })
  const [ids,setIds]=useState([])
  const flip=id=>setIds(list=>list.includes(id)?list.filter(x=>x!==id):[...list,id])
  const fields=<div className="p-row catalog-filters">
    <input className="p-grow" type="search" placeholder="题干、知识点或编号" aria-label="搜索题目" {...bind('word')}/>
    <Select aria-label="学科" {...bind('s')}><option value="">全部学科</option><option value="math">数学</option><option value="english">英语</option></Select>
    <Select aria-label="单元" className="p-grow" {...bind('u')}><option value="">全部单元</option>{units.map(u=><option key={u}>{u}</option>)}</Select>
    <Select className="p-grow" aria-label="课时" {...bind('l')}><option value="">全部课时</option><LessonOptions lessons={lessons}/></Select>
    <Select aria-label="题型" {...bind('type')}><option value="">全部题型</option>{Object.entries(types).map(([v,k])=><option key={v} value={v}>{k}</option>)}</Select>
    <Select aria-label="难度" {...bind('level')}><option value="">全部难度</option>{[1,2,3,4,5].map(i=><option value={i} key={i}>{i} 星</option>)}</Select>
    {!exam&&<Select aria-label="题目状态" {...bind('status')}><option value="">全部状态</option>{Object.entries(states).map(([v,k])=><option key={v} value={v}>{k}</option>)}</Select>}
  </div>
  const clear=()=>setIds([])
  const toolbar=<div className="p-row"><small>共 {visible.length} 题 · 已选 {ids.length} 题</small>
    <button type="button" className="p-plain" onClick={()=>setIds([...new Set([...ids,...visible.map(q=>q.id)])])}>选中筛选结果</button>
    {!!ids.length&&<button type="button" onClick={clear}>清空选择</button>}
  </div>
  const row=q=><label className="p-row p-grow">
    <input type="checkbox" checked={ids.includes(q.id)} onChange={()=>flip(q.id)}/>
    <span className="p-grow"><strong>{q.prompt}{q.parts?' '+q.parts[0]+'（共 '+q.parts.length+' 问）':''}</strong>
      <small>{db.lessons.find(l=>l.id===q.lessonId)?.title} · {types[q.type]} · {q.level} 星 · {q.minutes} 分钟{!exam?' · '+states[q.status]:''}</small>
    </span>
  </label>
  return {fields,toolbar,row,ids,visible,key:JSON.stringify(f),clear,setIds,f}
}

export function Tabs({items, value, onChange}){
  return <div className="p-tabs">{Object.entries(items).map(([key,name])=><button type="button" key={key} aria-pressed={value===key} onClick={()=>onChange(key)}>{name}</button>)}</div>
}

export function Box({title, action, children, className=''}) {
  return <section className={'p-box '+className}>
    {(title || action) && <div className="p-row p-split"><h3>{title}</h3>{action}</div>}
    {children}
  </section>
}

export function Field({title, children}) {
  return <label className="p-field"><span>{title}</span>{children}</label>
}

export function Blank({children}){
  return <div className="p-blank"><FolderOpen size={26} strokeWidth={1.6}/>{children}</div>
}

export function Modal({title,close,children}){
  const dialog=useRef(null)
  useEffect(()=>{
    const el=dialog.current
    el.showModal()
    return ()=>el.close()
  },[])
  return <dialog className="p-dialog" ref={dialog} aria-label={title} onCancel={e=>{e.preventDefault();close()}}>
    <div className="p-dialog-head p-row p-split"><h3>{title}</h3><button type="button" aria-label="关闭" onClick={close}><X size={18}/></button></div>
    <div className="p-dialog-content p-stack">{children}</div>
  </dialog>
}

export function Pages({rows, children, size=10, empty='暂无记录'}){
  const [n,set]=useState(0)
  if(!rows.length) return <Blank>{empty}</Blank>
  const count=Math.ceil(rows.length/size), page=Math.min(n,count-1)
  return <div className="p-list">
    {rows.slice(page*size,(page+1)*size).map(children)}
    {count>1 && <div className="p-row p-split p-paging">
      <button type="button" disabled={!page} onClick={()=>set(page-1)}><ArrowLeft size={16}/>上一页</button>
      <small>{page+1} / {count} 页 · {rows.length} 条</small>
      <button type="button" disabled={page===count-1} onClick={()=>set(page+1)}>下一页<ArrowRight size={16}/></button>
    </div>}
  </div>
}

export const dateLabel = d=> d ? new Date(d).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}) : '—'
export const duration = s=>s>=60 ? Math.floor(s/60)+' 分 '+Math.round(s%60)+' 秒' : (Math.round(s)||0)+' 秒'
export const pct = (n,total)=>total?Math.round(n/total*100)+'%':'—'
export function Stat({label,value,icon:Icon,caption}){
  return <div className="p-metric"><span>{Icon&&<Icon size={16}/>}{label}</span><strong>{value}</strong>{caption&&<small>{caption}</small>}</div>
}

