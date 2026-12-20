'use client'
import {useEffect,useState,useRef,useId} from 'react'
import {Shuffle,Sparkles,ChevronDown} from 'lucide-react'
import {types,subjects} from './ParentTools.mjs'
import {Box,Field,Tabs,Pages,Preview} from './ParentCommon'
import Select from './Select'
import {QuestionForm} from './ParentBank'
import {Config,PrintPaper,api} from './PaperExtras'
import {history,plan,signature,sources} from '../lib/papers.mjs'
import {uid,Rich} from './common'
import './Papers.css'

function PaperQuestion({q,number,lesson,checked,onToggle,children}){
 const [open,setOpen]=useState(false),[visited,setVisited]=useState(false)
 const panel=useId()
 const region=useRef(null)
 function toggleAnswer(){
   if(open)region.current?.querySelectorAll('audio').forEach(audio=>audio.pause())
   setVisited(true)
   setOpen(!open)
 }
 return <article className="paper-question" data-selected={checked}>
   <div className="pq-head">
     <label className="pq-select">
       <input type="checkbox" checked={checked} onChange={onToggle}/>
       <span className="pq-number">{String(number).padStart(2,'0')}</span>
       <span className="pq-copy">
         <strong><Rich text={q.prompt}/>{q.parts?'（共 '+q.parts.length+' 问）':''}</strong>
         <small>{lesson} · {types[q.type]} · {q.level} 星{q.source?' · '+q.source:''}{q.draft?' · 卷内新题':''}</small>
       </span>
     </label>
     <button type="button" className="pq-toggle" aria-expanded={open} aria-controls={panel} aria-label={(open?'收起':'查看')+'第 '+number+' 题解析'} onClick={toggleAnswer}>
       {open?'收起':'解析'}<ChevronDown size={16} aria-hidden="true"/>
     </button>
   </div>
   <div id={panel} ref={region} className="pq-panel" inert={!open} aria-hidden={!open}>
     <div>{visited&&<Preview q={q} compact/>}</div>
   </div>
   {children}
 </article>
}

const defaults={subject:'',unit:'',lessons:[],types:[],level:'',word:'',count:10,unseen:true,distribute:false,weights:[25,35,30,5,5],
 focus:true,days:30,ratio:[20,50,20,10],original:50,note:''}
function Picker({label,items,value,set}){
 return <details className="paper-picker"><summary>{label} · {value.length?'已选 '+value.length:'全部'}</summary>
 <button className="p-plain" onClick={()=>set([])}>不限</button>
 <div>{items.map(([id,name])=><label key={id}><input type="checkbox" checked={value.includes(id)} onChange={()=>set(value.includes(id)?value.filter(v=>v!==id):[...value,id])}/>{name}</label>)}</div>
 </details>
}
function Ratios({names,values,set}){
 return <div className="paper-grid">{names.map((name,i)=><Field key={name} title={name+' %'}><input type="number" min={0} max={100} value={values[i]} onChange={e=>set(values.map((v,j)=>i===j?+e.target.value:v))}/></Field>)}</div>
}
const fresh=q=>({...q,id:'new-'+uid().replaceAll('.','-'),draft:true})
const draftKey=db=>'zhiya:paper:v1:'+(db.demo?'demo:':'')+db.user.id
function readDraft(db){
 try{
   const data=JSON.parse(localStorage.getItem(draftKey(db)))
   if(!data||!Array.isArray(data.rows)||data.rows.length>200||!data.f)return null
   const f={...defaults,...data.f}
   if(!['lessons','types','weights','ratio'].every(k=>Array.isArray(f[k]))||typeof f.word!=='string')return null
   return {...data,f}
 }catch{return null}
}
export function hasPaperDraft(db){return !!readDraft(db)}
function restore(db){
 const data=readDraft(db)
 if(!data)return null
 const bank=new Map(db.questions.filter(q=>q.status==='published').map(q=>[q.id,q]))
 const rows=[]
 let changed=0
 for(const ref of data.rows){
   const q=ref?.draft||ref?.snapshot?ref:bank.get(ref?.id)
   if(!q||typeof q.prompt!=='string'||!Number.isInteger(q.level))continue
   if(q.version!==ref.version)changed++
   rows.push(ref.source?{...q,source:ref.source}:q)
 }
 const removed=data.rows.length-rows.length
 const expired=data.date<db.today
 const notice=[removed&&('已跳过 '+removed+' 道不可用题目'),changed&&(changed+' 道题已更新，请核对'),expired&&'考试日期已改为今天'].filter(Boolean).join('，')
 return {...data,rows,date:expired?db.today:data.date,notice}
}
export default function Composer({db,act,close}){
 const admin=db.user.role==='admin',ai=admin&&!db.demo
 const [draft]=useState(()=>restore(db))
 const [f,set]=useState(draft?.f??defaults),[rows,select]=useState(draft?.rows??[]),[chosen,preview]=useState(!!(draft?.chosen&&draft.rows.length))
 const [name,rename]=useState(draft?.name??'单元测试'),[date,D]=useState(draft?.date??db.today),[minutes,M]=useState(draft?.minutes??30)
 const [busy,B]=useState(''),[err,E]=useState(''),[reason,R]=useState(draft?.reason??''),[editing,edit]=useState(null)
 const [info,I]=useState({}),[config,C]=useState(false),[mode,change]=useState(ai&&draft?.mode==='ai'?'ai':'bank'),[template,T]=useState('')
 const key=draftKey(db)
 const [saveError,fail]=useState(false)
 const dirty=!!(rows.length||name!=='单元测试'||date!==db.today||+minutes!==30||mode!=='bank'||JSON.stringify(f)!==JSON.stringify(defaults))
 const finished=useRef(false)
 useEffect(()=>{
   if(finished.current)return
   try{
     if(dirty){
       const refs=rows.map(q=>q.draft||q.snapshot?q:{id:q.id,version:q.version,source:q.source})
       localStorage.setItem(key,JSON.stringify({name,date,minutes,mode,f,rows:refs,reason,chosen}))
     }else localStorage.removeItem(key)
     fail(false)
   }catch{fail(true)}
 },[key,dirty,name,date,minutes,mode,f,rows,reason,chosen])
 function finish(){
   finished.current=true
   try{localStorage.removeItem(key)}catch{}
   close()
 }
 const controller=useRef(),result=useRef()
 const reveal=()=>{preview(true);requestAnimationFrame(()=>result.current?.scrollIntoView({block:'start'}))}
 const refresh=()=>api('paperInfo').then(I).catch(e=>E(e.message))
 useEffect(()=>{if(ai)refresh();return ()=>controller.current?.abort()},[ai])
 const update=o=>{set({...f,...o});E('')}
 const bind=(key,reset={})=>({value:f[key],onChange:e=>update({[key]:e.target.value,...reset})})
 const catalog=db.lessons.filter(l=>!l.hidden&&(!f.subject||l.subject===f.subject))
 const ls=catalog.filter(l=>!f.unit||l.unit===f.unit)
 const scope=ls.filter(l=>!f.lessons.length||f.lessons.includes(l.id))
 const ids=new Set(scope.map(l=>l.id))
 const matches=q=>ids.has(q.lessonId)&&(!f.types.length||f.types.includes(q.type))&&(!f.level||q.level===+f.level)&&
   [q.prompt,q.id,...q.parts||[],scope.find(l=>l.id===q.lessonId)?.title].join(' ').toLowerCase().includes(f.word.trim().toLowerCase())
 const pool=db.questions.filter(q=>q.status==='published'&&matches(q))
 const h=history(db,+f.days)
 const weak=scope.filter(l=>h.weak.has(l.id)).sort((a,b)=>h.weak.get(b.id)-h.weak.get(a.id))
 const selected=new Set(rows.map(signature))
 const toggle=q=>{
   const remove=selected.has(signature(q))||rows.some(x=>x.id===q.id)
   if(!remove&&rows.length>=200)return E('每卷最多 200 题')
   E('');select(remove?rows.filter(x=>x.id!==q.id&&signature(x)!==signature(q)):[...rows,q])
 }
 const replace=(old,next)=>select(rows.map(x=>x.id===old.id?next:x))
 const stats=[1,2,3,4,5].map(n=>rows.filter(q=>q.level===n).length)
 const total=rows.reduce((n,q)=>n+db.rules.stars[q.level-1],0)
 const covered=new Set(rows.map(q=>q.lessonId).filter(id=>ids.has(id))).size
 function draw(append){
   try{
     if(!append&&rows.length&&!confirm('替换当前已选题目？'))return
     const chosen=append?rows:[]
     if(chosen.length+(+f.count)>200)throw Error('每卷最多 200 题')
     const slots=plan(pool.filter(q=>!append||(!selected.has(signature(q))&&!rows.some(x=>x.id===q.id))),h,f)
     select([...chosen,...slots.map(s=>s.q)]);reveal();E('');R('')
   }catch(e){E(e.message)}
 }
 async function generate(old){
   if(!info.configured)return C(true)
   const cancel=new AbortController()
   controller.current=cancel
   try{
     E('')
     const extra=[...h.wrong.values()].filter(q=>matches(q)&&!db.questions.some(b=>b.id===q.id)&&db.exams.some(e=>e.status==='finished'&&e.items.some(i=>i.question.id===q.id)))
     const bank=[...pool,...(f.focus?extra:[])]
     const original=old?.draft?old.seed:old?.id
     const slots=old?[{q:{...old,id:original},make:true,source:'换一道同类型新题'}]:plan(bank,h,f,true)
     const batches=Math.ceil(slots.length/6)
     const distribution=!old&&f.focus?sources.map(k=>k+' '+slots.filter(s=>s.source===k).length+' 题').join('，')+'。':''
     if(!confirm(distribution+'将向 '+new URL(info.base).hostname+' 发送候选题、薄弱程度和组卷要求，预计调用 '+batches*2+' 次。'+(!old&&rows.length?'成功后替换当前试卷。':'')+'继续吗？'))return
     const next=[],notes=[]
     for(let k=0;k<slots.length;k+=6){
       B('生成与复核中 '+(1+k/6)+' / '+batches)
       const part=slots.slice(k,k+6)
       const result=await api('paperGenerate',{note:f.note,slots:part.map(({q,alternatives,make,source,weight})=>({id:q.id,snapshot:q.snapshot,alternatives:alternatives?.map(x=>x.id),make,source,weight}))},cancel.signal)
       notes.push(result.reason)
       result.questions.forEach((x,j)=>{
         const {q,make,alternatives=[],source}=part[j]
         const pick=make?fresh({...x,seed:q.id}):[q,...alternatives].find(a=>a.id===x.id)
         if(!pick||next.some(b=>signature(b)===signature(pick))||(make&&(db.questions.some(b=>signature(b)===signature(pick))||rows.some(b=>signature(b)===signature(pick)))))throw Error('新题与已有题目重复，请重新生成')
         next.push({...pick,source})
       })
     }
     if(old)replace(old,next[0]);else select(next)
     R(notes.filter(Boolean).join('\n'));if(!old)reveal()
   }catch(e){E(cancel.signal.aborted?'已取消，原选择保留':e.message)}
   finally{B('');refresh()}
 }
 async function submit(){
   B('发布中');E('')
   try{
     await act('exam',{title:name,date,minutes:+minutes,questionIds:rows.map(q=>q.id),drafts:rows.filter(q=>q.draft),snapshots:rows.filter(q=>q.snapshot).map(q=>[q.id,q.snapshot])})
     finish()
   }catch(e){E(e.message)}finally{B('')}
 }
 async function saveTemplate(remove){
   const title=template.trim()
   if(!title)return E('请填写模板名称')
   if(db.templates.some(t=>t.name===title)&&!confirm((remove?'删除':'覆盖')+'模板「'+title+'」？'))return
   try{
     await act('paperTemplate',{name:title,settings:{...f,minutes,mode},remove})
     if(remove)T('')
     E('')
   }catch(e){E(e.message)}
 }
 return <div className="p-stack paper">
 <Box title="组建试卷" action={<button disabled={!!busy} onClick={()=>{if(!saveError||confirm("草稿未保存，仍要离开吗？"))close()}}>返回考试列表</button>}>
 <fieldset disabled={!!busy} className="p-stack">
 {dirty&&<div className="p-row p-split paper-draft">
 <small role="status" className={saveError?'p-bad':''}>{saveError?'未能保存，请检查浏览器存储':draft?'已恢复本机草稿 · 自动保存中':'已自动保存到本机'}</small>
 <button className="p-plain" onClick={()=>{if(confirm('放弃本机草稿并返回考试列表？'))finish()}}>放弃草稿</button>
 </div>}
 {draft?.notice&&<small role="status">{draft.notice}</small>}
 <div className="p-trio">
 <Field title="试卷名称"><input value={name} maxLength={100} onChange={e=>rename(e.target.value)}/></Field>
 <Field title="考试日期"><input type="date" min={db.today} value={date} onChange={e=>D(e.target.value)}/></Field>
 <Field title="限时（分钟）"><input type="number" min={1} max={300} value={minutes} onChange={e=>M(e.target.value)}/></Field>
 </div>
 <details><summary>组卷模板</summary><div className="p-row">
 <input className="p-grow" placeholder="模板名称" maxLength={50} value={template} onChange={e=>T(e.target.value)}/>
 <button onClick={()=>saveTemplate(false)}>保存当前设置</button>
 {db.templates.some(t=>t.name===template)&&<button onClick={()=>saveTemplate(true)}>删除</button>}
 </div><div className="p-row">{db.templates.map(t=><button key={t.name} onClick={()=>{T(t.name);set({...defaults,...t.settings});M(t.settings.minutes);change(ai?t.settings.mode:'bank');E('')}}>{t.name}</button>)}</div></details>
 {ai&&<div className="p-row p-split"><Tabs items={{bank:'题库选题',ai:'AI 组卷'}} value={mode} onChange={v=>{change(v);E('')}}/><button className="p-plain" onClick={()=>C(true)}>接口设置</button></div>}
 <div className="paper-filters">
 <Select aria-label="学科" {...bind('subject',{unit:'',lessons:[]})}><option value="">全部学科</option>{Object.entries(subjects).map(([v,n])=><option key={v} value={v}>{n}</option>)}</Select>
 <Select aria-label="单元" {...bind('unit',{lessons:[]})}><option value="">全部单元</option>{[...new Set(catalog.map(l=>l.unit))].map(u=><option key={u}>{u}</option>)}</Select>
 <Select aria-label="难度" {...bind('level',{distribute:false})}><option value="">全部难度</option>{stats.map((_,i)=><option key={i} value={i+1}>{i+1} 星</option>)}</Select>
 <input type="search" placeholder="题干、知识点或编号" {...bind('word')}/>
 </div>
 <div className="p-duo">
 <Picker label="知识点" value={f.lessons} set={lessons=>update({lessons})} items={ls.map(l=>[l.id,l.title])}/>
 <Picker label="题型" value={f.types} set={types=>update({types})} items={Object.entries(types)}/>
 </div>
 <div className="p-row"><label className="p-row">抽取<input aria-label="抽取题数" style={{width:80}} type="number" min="1" max="200" {...bind('count')}/>题</label>
 <label className="p-row"><input type="checkbox" checked={f.unseen} onChange={()=>update({unseen:!f.unseen})}/>优先未做</label></div>
 <details><summary>难度配比{f.distribute?' · 已启用':''}</summary>
 <label className="p-row"><input type="checkbox" checked={f.distribute} onChange={()=>update({distribute:!f.distribute,level:''})}/>按比例抽题</label>
 {f.distribute&&<Ratios names={stats.map((_,i)=>i+1+' 星')} values={f.weights} set={weights=>update({weights})}/>}</details>
 {mode==='ai'&&ai?<div className="p-stack p-sub">
 <Tabs items={{weak:'错题专项卷',custom:'自定义卷'}} value={f.focus?'weak':'custom'} onChange={k=>update({focus:k==='weak'})}/>
 {f.focus&&<>
 <Select aria-label="分析周期" {...bind('days')}>{[7,30,90,0].map(n=><option key={n} value={n}>{n?'最近 '+n+' 天':'全部历史'}</option>)}</Select>
 <small>匹配错题 {[...h.wrong.values()].filter(matches).length} 道 · {weak.length?'优先巩固 '+weak.slice(0,3).map(l=>l.title).join('、'):'暂无薄弱记录'}</small>
 <details><summary>错题来源配比</summary><small>历史原题不足时，缺额转为同类变式。</small><Ratios names={sources} values={f.ratio} set={ratio=>update({ratio})}/></details></>}
 <Field title={'AI 新题 '+f.original+'% · 题库选题 '+(100-f.original)+'%'}><input type="range" min={0} max={100} step={5} {...bind('original')}/></Field>
 <textarea maxLength={600} placeholder="补充要求（选填）" rows={2} {...bind('note')}/>
 <button className="p-main" onClick={()=>generate()}><Sparkles size={17}/>{info.configured?'生成并复核':'配置组卷接口'}</button>
 </div>:<div className="p-row"><button className="p-main" onClick={()=>draw(false)}><Shuffle size={16}/>随机组卷</button>
 {!!rows.length&&<button onClick={()=>draw(true)}>追加抽取</button>}</div>}
 <div className="p-row"><small>匹配 {pool.length} 题</small>
 <button className="p-plain" onClick={()=>{
 const map=new Map(rows.map(q=>[signature(q),q]))
 for(const q of pool)if(!map.has(signature(q))&&!rows.some(x=>x.id===q.id))map.set(signature(q),q)
 if(map.size>200)return E('最多 200 题，请缩小筛选范围')
 select([...map.values()]);E('')
 }}>选中筛选结果</button>
 {!!rows.length&&<button onClick={()=>{if(!confirm('清空已选题目？'))return;select([]);R('');E('');preview(false)}}>清空选择</button>}</div>
 </fieldset>
 {busy&&<div className="p-row" role="status">{busy}{busy.includes('复核')&&<button onClick={()=>controller.current.abort()}>取消</button>}</div>}
 {err&&<p role="alert" className="p-bad">{err}</p>}
 </Box>
 <Box>
 <div ref={result} style={{scrollMarginTop:90}}><Tabs items={{all:'筛选结果',chosen:'试卷预览 · '+rows.length}} value={chosen?'chosen':'all'} onChange={k=>preview(k==='chosen')}/></div>
 {chosen&&!!rows.length&&<>
 <div className="p-row p-split"><strong>预计 {rows.reduce((s,q)=>s+q.minutes,0)} 分钟 · 满分 {total} 积分</strong>
 <small>当前范围覆盖 {covered} / {ids.size} 个知识点 {ids.size?'· '+Math.round(100*covered/ids.size)+'%':''}</small></div>
 <div className="paper-chart">{stats.map((n,i)=><span key={i}>{i+1} 星<i><b style={{width:100*n/rows.length+'%'}}/></i>{n} 题</span>)}</div>
 {reason&&<details><summary>组卷理由与薄弱点</summary><p className="p-text">{reason}</p></details>}
 <PrintPaper rows={rows} title={name} minutes={minutes}/>
 </>}
 <fieldset disabled={!!busy}>
 <Pages account={db.user.id} scope={chosen?'paperPreview':'paperPool'} unit="题" rows={chosen?rows:pool}
   key={chosen?'preview':JSON.stringify([f.subject,f.unit,f.lessons,f.types,f.level,f.word])} empty={chosen?'先从题库选题或生成试卷':'没有匹配题目'}>
 {q=><PaperQuestion key={q.id} q={q} number={(chosen?rows:pool).indexOf(q)+1}
    lesson={db.lessons.find(l=>l.id===q.lessonId)?.title}
    checked={selected.has(signature(q))||rows.some(x=>x.id===q.id)} onToggle={()=>toggle(q)}>
 {chosen&&admin&&<div className="p-row pq-actions">
 <button onClick={()=>edit(q)}>编辑</button>
 {ai&&<button onClick={()=>generate(q)}>AI 换题</button>}
 {q.draft&&<label className="p-row"><input type="checkbox" checked={!!q.collect} onChange={()=>replace(q,{...q,collect:!q.collect})}/>发布时收录</label>}
 </div>}
 </PaperQuestion>}
 </Pages>
 </fieldset>
 {!!rows.length&&<div className="p-sticky">
 {err&&<p className="p-bad">{err}</p>}
 <div className="p-row p-split"><small>已选 {rows.length} 题 · {total} 分</small>
 <button disabled={!!busy||rows.length>200} className="p-main" onClick={submit}>发布试卷</button></div></div>}
 </Box>
 {config&&<Config info={info} update={I} close={()=>C(false)}/>}
 {editing&&<QuestionForm paper db={db} source={editing} close={()=>edit(null)} save={async ([q])=>{
 if(rows.some(x=>x!==editing&&signature(x)===signature(q)))throw Error('卷内已有相同题目')
 replace(editing,fresh({...q,seed:editing.seed||editing.id,collect:editing.collect}));edit(null)
 }}/>}
 </div>
}
