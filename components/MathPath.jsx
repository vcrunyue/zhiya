import {useState,useLayoutEffect,useRef} from 'react'
import {Calculator,Coins,ChartColumn,MapPinned,TriangleRight,Volleyball,Network,Blocks,BookMarked,ChevronDown,ArrowRight,Target,Shuffle} from 'lucide-react'
import {items} from './common'
import {currentRound} from '../lib/rounds.mjs'
import './MathPath.css'

const art=[Calculator,Coins,ChartColumn,MapPinned,TriangleRight,Volleyball,Network,Blocks,BookMarked]
const tones=['#43846c','#c17442','#5988ab','#9980b0','#498d95','#c2863d','#777eb3','#b86d72','#648450']
function read(key){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify({...read(key),...value}))}catch{}}

function Drawing(){
 return <svg className="mp-art" viewBox="0 0 310 152" aria-hidden="true">
 <path d="M29 135C12 73 83 10 176 19S310 85 287 141" fill="#9ac49e" opacity=".24"/>
 <g transform="rotate(-14 123 85)" stroke="#496e5a" strokeWidth="2.4" strokeLinejoin="round">
 <rect x="77" y="19" width="96" height="123" rx="12" fill="#83b5a1"/>
 <rect x="77" y="14" width="96" height="123" rx="12" fill="#fff9e6"/>
 <rect x="88" y="26" width="74" height="28" rx="5" fill="#d3e7d4"/>
 <text x="150" y="46" textAnchor="end" fontFamily="monospace" fontSize="18" stroke="none" fill="#365849">1.25</text>
 {Array.from({length:9},(_,i)=><rect key={i} x={89+i%3*26} y={64+Math.floor(i/3)*22} width="20" height="16" rx="4" fill={i===8?'#f7aa69':'#badecb'} strokeWidth="1.6"/>)}
 <path d="M145 113h11m-11 5h11" strokeWidth="1.5"/>
 </g>
 <g transform="translate(230 25) rotate(31)" stroke="#865938" strokeWidth="2.3" strokeLinejoin="round">
 <path d="M0 7Q0 0 6 0H16Q22 0 22 7V93L11 117L0 93Z" fill="#ffdb94"/>
 <path d="M0 93L11 117L22 93Z" fill="#fff4d5"/><path d="M6 106L11 117L16 106Z" fill="#745342"/>
 <path d="M0 15V7Q0 0 6 0H16Q22 0 22 7V15Z" fill="#f7aa94"/><path d="M0 22H22M7 22V93M15 22V93" opacity=".7"/></g>
 <path d="M45 47h16m-8-8v16m198 13 12 12m-12 0 12-12M37 104h15" fill="none" stroke="#cf9054" strokeWidth="4" strokeLinecap="round"/>
 <circle cx="205" cy="14" r="4" fill="#80ae93"/><circle cx="270" cy="109" r="8" fill="none" stroke="#7fae94" strokeWidth="3"/>
 </svg>
}
export function LessonMeter({percent}){
 return <span className="lesson-meter"><span><i style={{width:percent+'%'}}/></span>{percent}%</span>
}
export default function MathPath({s,ls,qs,units,play,free,act,selection}){
 const key='zhiya.math.path.'+s.user.id
 const [saved]=useState(()=>read(key))
 const [open,toggle]=useState(()=>saved.expanded?.filter(u=>units.includes(u))??[selection.unitId?selection.math:saved.unit??units[0]])
 const root=useRef(null)
 const [busy,wait]=useState(false)
 const pending=useRef(false)
 const latest=new Map(),completed=new Set()
 for(const i of items(s)){
   if(i.done&&!i.pending)completed.add(i.question.id)
   const at=i.attempts.at(-1)?.at
   if(at!=null&&!i.pending&&i.correct!=null&&at>=(latest.get(i.question.id)?.at||0))latest.set(i.question.id,{at,ok:i.done&&i.correct})
 }
 const lessons=ls.map(l=>{
   const questions=qs(l),seen=questions.map(q=>latest.get(q.id)).filter(Boolean)
   const round=currentRound(s.history,questions,'practice')
   const done=seen.filter(x=>x.ok).length
   const count=questions.filter(q=>completed.has(q.id)).length
   const mastered=questions.length>0&&done===questions.length
   return {...l,questions,round,mastered,seen:seen.length,count,last:Math.max(0,...seen.map(x=>x.at)),complete:round.length===questions.length&&round.length>0&&round.every(x=>x.done)}
 })
 const chapters=units.map(name=>{
   const group=lessons.filter(l=>l.unit===name)
   const questions=group.flatMap(l=>l.questions)
   const count=group.reduce((sum,l)=>sum+l.count,0)
   return {name,group,questions,count,pct:Math.floor(100*count/(questions.length||1))}
 })
 const active=lessons.filter(l=>l.questions.length)
 const last=active.find(l=>l.id===saved.last)||[...active].sort((a,b)=>b.last-a.last).find(l=>l.last)
 const next=last&&!last.complete?last:active.find(l=>!l.complete&&!l.mastered)||last||active[0]
 useLayoutEffect(()=>{
   const el=root.current
   if(saved.y){
     el.style.minHeight=Math.max(0,saved.y+innerHeight-el.getBoundingClientRect().top)+'px'
     window.scrollTo({top:saved.y,behavior:'instant'})
   }
   const store=()=>save(key,{y:window.scrollY})
   const trim=()=>{if(el.style.minHeight)el.style.minHeight=Math.max(0,innerHeight-el.getBoundingClientRect().top)+'px'}
   window.addEventListener('pagehide',store)
   window.addEventListener('scroll',trim)
   return ()=>{window.removeEventListener('pagehide',store);window.removeEventListener('scroll',trim)}
 },[])
 function remember(l){
   save(key,{expanded:open,y:window.scrollY,...(l?{last:l.id}:{})})
 }
 async function begin(l){
   if(pending.current)return
   pending.current=true;wait(true);remember(l)
   try{
     const r=await act('free',{mode:'practice',byLevel:true,lessonId:l.id,restart:l.complete?l.round[0].round:undefined})
     const pos=r.ids.findIndex(id=>l.round.some(i=>i.id===id&&!i.done&&i.id===saved.item))
     play(pos<0?r:{...r,start:pos})
   }catch{}finally{pending.current=false;wait(false)}
 }
 function sample(list,kind='free'){
   remember()
   free([...list].sort(()=>Math.random()-.5).slice(0,kind==='test'?12:10),kind)
 }
 return <div ref={root} className="mp">
  <header className="mp-header"><h1>五年级数学 · 上册</h1><button onClick={()=>sample(active.flatMap(l=>l.questions))}><Shuffle/>自由练习</button></header>
  {next&&<section className="mp-intro">
   <div><small>{next===last&&!next.complete?'继续学习':next.complete?'再练一轮':'建议下一课'}　·　教材第 {next.page} 页</small>
   <h2>{next.title}</h2>
   <button className="primary" disabled={busy} onClick={()=>begin(next)}>{next===last&&!next.complete?'继续练习':'开始练习'}<ArrowRight/></button></div>
   <Drawing/>
  </section>}
  <div className="mp-title"><h2>单元目录</h2><small>{chapters.length} 个单元 · {ls.length} 个课时</small></div>
  {chapters.map(({name,group,questions,count,pct},j)=>{
   const Icon=art[j%art.length],expanded=open.includes(name)
   return <section key={name} className="mp-unit" style={{'--unit':tones[j%tones.length]}}>
   <div className="mp-head">
    <button className="mp-toggle" aria-expanded={expanded} aria-controls={'math-unit-'+j} onClick={()=>{
      const el=root.current
      el.style.minHeight=Math.max(0,innerHeight-el.getBoundingClientRect().top)+'px'
      const expandedUnits=expanded?open.filter(u=>u!==name):[...open,name]
      save(key,{expanded:expandedUnits,y:window.scrollY})
      toggle(expandedUnits)
    }}>
    <i><Icon/></i><span className="mp-label"><small>第 {j+1} 单元 · {group.length} 课时</small><b>{name}</b></span>
    <span className="mp-progress" aria-label={'已做 '+count+' / '+questions.length+' 题'}><span><span style={{width:pct+'%'}}/></span>{pct}%</span>
    <ChevronDown className="mp-arrow"/></button>
    <button className="mp-test" disabled={!questions.length} onClick={()=>sample(questions,'test')}><Target/>单元自测</button>
   </div>
   <div className="mp-fold" inert={!expanded} id={'math-unit-'+j}><div>
    <div className="mp-cards">{group.map(l=>{
     const percent=Math.floor(100*l.count/(l.questions.length||1))
     return <article key={l.id} data-state={l.seen?'done':'new'}>
     <button className="mp-start" disabled={busy||!l.questions.length} onClick={()=>begin(l)}>
     <small><span>{l.seen?'已学习':'未学习'}</span>{l.page?'教材第 '+l.page+' 页':''}</small>
     <b>{l.title}</b>
     <LessonMeter percent={percent}/>
     </button>
    </article>})}</div>
   </div></div>
   </section>
  })}
 </div>
}
