import {LessonMeter} from './MathPath'
import {useState,useRef,useLayoutEffect} from 'react'
import {ChevronDown,ChevronRight,ChevronLeft,Shuffle,Minus,Plus,ArrowRight} from 'lucide-react'
import {branches,topics,progress} from '../lib/englishMap.mjs'
import {items} from './common'
import {currentRound} from '../lib/rounds.mjs'
import './EnglishMap.css'

const states=['未学习','学习中','已掌握']
const colors=['#62ae91','#e99a53','#779ed9','#ae8ac5','#d3a74c']
function read(key){
 try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
function save(key,v){
 try{localStorage.setItem(key,JSON.stringify({...read(key),...v}))}catch{}
}
function MapTree({storage,groups,select,recommend}){
 const box=useRef(),chart=useRef(),gesture=useRef(new Map()),drag=useRef(false)
 const [open,setOpen]=useState(()=>read(storage).open??recommend?.branch??0)
 const [scale,setScale]=useState(()=>read(storage).zoom||1)
 function remember(){
   const el=box.current
   if(el)save(storage,{x:el.scrollLeft,y:el.scrollTop})
 }
 useLayoutEffect(()=>{
   const {x,y}=read(storage)
   box.current.scrollTo(x||0,y||0)
 },[storage])
 function zoom(value,x,y){
   const el=box.current,r=el.getBoundingClientRect()
   const old=Number(chart.current.style.zoom)||1,z=Math.max(.8,Math.min(2,value))
   const dx=x==null?el.clientWidth/2:x-r.left,dy=y==null?el.clientHeight/2:y-r.top
   const left=(el.scrollLeft+dx)*z/old-dx,top=(el.scrollTop+dy)*z/old-dy
   chart.current.style.zoom=z
   el.scrollTo(left,top)
   setScale(z);save(storage,{zoom:z});remember()
 }
 function down(e){
   if(e.button!==0)return
   if(!gesture.current.size)drag.current=false
   gesture.current.set(e.pointerId,[e.clientX,e.clientY])
   e.target.setPointerCapture(e.pointerId)
 }
 function move(e){
   const pts=gesture.current,old=pts.get(e.pointerId)
   if(!old)return
   const dx=e.clientX-old[0],dy=e.clientY-old[1]
   if(!drag.current&&Math.hypot(dx,dy)<6)return
   drag.current=true
   const other=[...pts.values()].find(p=>p!==old)
   if(other){
     const dist=p=>Math.max(1,Math.hypot(p[0]-other[0],p[1]-other[1]))
     zoom((Number(chart.current.style.zoom)||1)*dist([e.clientX,e.clientY])/dist(old),(e.clientX+other[0])/2,(e.clientY+other[1])/2)
   }else{
     const el=box.current,top=el.scrollTop
     el.scrollBy(-dx,-dy)
     if(e.pointerType==='touch'&&top===el.scrollTop)window.scrollBy(0,-dy)
   }
   pts.set(e.pointerId,[e.clientX,e.clientY])
 }
 function end(e){gesture.current.delete(e.pointerId);if(!gesture.current.size)remember()}
 return <div className="em-board">
 <div className="em-bar"><div className="em-key">{states.map((t,n)=><span key={t} data-stage={n}>{t}</span>)}</div>
 <div className="em-controls"><button aria-label="缩小地图" disabled={scale<=.8} onClick={()=>zoom(scale-.15)}><Minus/></button>
 <button aria-label="还原地图" onClick={()=>{zoom(1);box.current.scrollTo(0,0);remember()}}>{Math.round(scale*100)}%</button>
 <button aria-label="放大地图" disabled={scale>=2} onClick={()=>zoom(scale+.15)}><Plus/></button></div></div>
 <div ref={box} className="em-window" aria-label="英语知识地图" role="region" tabIndex={0}
 onScroll={remember} onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
 onClickCapture={e=>{if(drag.current&&e.detail){e.stopPropagation();drag.current=false}}}>
 <div className="em-chart" ref={chart} style={{zoom:scale}}>
 <b className="em-root">英语</b><div className="em-list">
 {groups.map(({name,lessons,all},i)=>{
   const done=all.filter(c=>c.state===2).length
   return <div key={name} className="em-branch" style={{'--branch':colors[i]}}>
   <button className="em-main" aria-expanded={open===i} onClick={()=>{
     const next=open===i?-1:i;setOpen(next);save(storage,{open:next})
     const el=box.current
     if(next>=0)setTimeout(()=>{if(el?.isConnected)el.scrollTo({top:el.querySelectorAll('.em-branch')[i].getBoundingClientRect().top-el.getBoundingClientRect().top+el.scrollTop-12,behavior:'smooth'})},310)
   }}><b>0{i+1}</b><span className="grow">{name}<small>{i<4?'基础':'应用'} · {done} / {all.length}</small></span><ChevronDown/></button>
   <div className="em-fold" inert={open!==i}><div><div className="em-leaves">
   {lessons.map(l=><div key={l.id} className="em-leaf">
     <button onClick={()=>{remember();select(l.id)}}>
       <span className="em-name" data-stage={l.done===l.cards.length?2:l.cards.some(c=>c.state)?1:0}>{l.name}</span>
       <span className="em-progress" title={'已完成 '+l.count+' / '+l.total+' 题'}><LessonMeter percent={l.percent}/></span>
       <span className="em-count"><small title="已掌握的知识点">{l.done}/{l.cards.length}</small><ChevronRight/></span>
     </button>
   </div>)}
   </div></div></div></div>
 })}
 </div></div></div></div>
}
export default function EnglishMap({s,selection,setSelection,act,play,free,ls,qs}){
 const [busy,setBusy]=useState(false)
 const storage='zhiya.english.map.1.'+s.user.id
 const history=items(s)
 const finished=new Set(history.filter(i=>i.done&&!i.pending).map(i=>i.question.id))
 const status=progress(history),available=new Set(s.questions.map(q=>q.id))
 const groups=branches.map(([name,nums],branch)=>{
   const lessons=nums.map(n=>{
     const topic=topics['e'+n]
     const cards=topic.cards.map(c=>{
       const ids=c.ids.filter(id=>available.has(id))
       return {...c,ids,branch,lesson:topic.id,state:status(ids)}
     })
     const ids=[...new Set(cards.flatMap(c=>c.ids))]
     const count=ids.filter(id=>finished.has(id)).length
     const percent=Math.floor(100*count/(ids.length||1))
     return {...topic,cards,count,total:ids.length,percent,done:cards.filter(c=>c.state===2).length}
   })
   return {name,lessons,all:lessons.flatMap(l=>l.cards)}
 })
 const all=groups.flatMap(g=>g.all),recommend=all.find(c=>c.state!==2&&c.ids.length)
 const lesson=ls.find(l=>l.id===selection.lessonId)
 const whole=lesson&&currentRound(s.history,qs(lesson),'practice')
 const repeat=whole?.length&&whole.length===qs(lesson).length&&whole.every(i=>i.done)
 const topic=topics[lesson?.id]
 const cards=all.filter(c=>c.lesson===lesson?.id)
 const saved=read(storage)
 const recent=s.history.filter(i=>i.mode==='practice'&&topics[i.question.lessonId]&&i.attempts.length).sort((a,b)=>b.attempts.at(-1).at-a.attempts.at(-1).at)[0]
 const resume=all.find(c=>c.ids.includes(recent&&recent.attempts.at(-1).at>saved.at?recent.question.id:saved.question))||all.find(c=>c.ids.includes(recent?.question.id))
 const next=resume&&!completed(resume)?resume:all.find(c=>c.ids.length&&!completed(c))||recommend||all[0]
 function select(id){
   setSelection(prev=>({...prev,lessonId:id,focus:undefined,english:ls.find(l=>l.id===id)?.unit||ls[0]?.unit}))
   window.scrollTo(0,0)
 }
 function completed(card){
   const source=ls.find(l=>l.id===card.lesson)
   if(!source||!card.ids.length)return false
   const round=currentRound(s.history,qs(source),'practice')
   return card.ids.every(id=>round.some(i=>i.done&&i.question.id===id))
 }
 async function start(card,continueHere=false){
   if(busy)return
   setBusy(true)
   try{
     const source=card?ls.find(l=>l.id===card.lesson):lesson
     if(card&&completed(card)){
       await free(card.ids.map(id=>s.questions.find(q=>q.id===id)))
       return
     }
     const restart=!card&&repeat?whole[0].round:undefined
     const session=await act('free',{lessonId:source.id,mode:'practice',restart,focus:card?.id})
     const position=continueHere&&card===resume?session.ids.findIndex(id=>s.history.some(i=>i.id===id&&i.question.id===saved.question&&!i.done)):-1
     play(position<0?session:{...session,start:position})
     window.scrollTo(0,0)
   }catch{}finally{setBusy(false)}
 }
 if(lesson){
   const questions=qs(lesson)
   return <div className="em stack">
   <div className="row em-lesson-actions">
     <button onClick={()=>select()}><ChevronLeft/>返回地图</button>
     <button disabled={busy||!questions.length} onClick={()=>start()}>{repeat?'再练全课':'全课练习'}<span>· {questions.length} 题</span></button>
   </div>
   <h1>{topic?.name||lesson.title}</h1>
   <div className="em-grid">{cards.map(c=>
     <button key={c.id} className="em-card" disabled={busy||!c.ids.length} onClick={()=>start(c)}>
     <small data-stage={c.state}>{c.state?'已学习':'未学习'}</small><b>{c.title}</b>
     <LessonMeter percent={Math.floor(100*c.ids.filter(id=>finished.has(id)).length/(c.ids.length||1))}/>
     </button>)}</div>
   {!topic&&<section className="panel stack"><p>{lesson.note}</p><p>{lesson.example}</p></section>}
   </div>
 }
 return <div className="em mp">
 <div className="mp-header"><h1>英语地图</h1><button onClick={()=>free(ls.flatMap(qs).sort(()=>Math.random()-.5).slice(0,10))}><Shuffle/>自由练习</button></div>
 {next&&<section className="mp-intro">
 <div><small>继续学习　·　{groups[next.branch].name}</small><h2>{next.title}</h2>
 <button className="primary" disabled={busy} onClick={()=>start(next,true)}>{next===resume?'继续练习':'开始练习'}<ArrowRight/></button></div>
 <svg className="mp-art" viewBox="0 0 310 152" aria-hidden="true">
 <ellipse cx="154" cy="110" rx="131" ry="29" fill="#9ac49e" opacity=".25"/>
 <g transform="rotate(-9 116 80)" stroke="#496e5a" strokeWidth="2.5" strokeLinejoin="round">
 <path d="M59 38 Q105 24 149 49 Q190 24 239 38 V125 Q192 112 149 135 Q103 112 59 125Z" fill="#86bca9"/>
 <path d="M66 29 Q108 18 149 42 Q190 18 232 29 V114 Q190 103 149 126 Q108 103 66 114Z" fill="#fff9e6"/>
 <path d="M149 42V126M165 65H214M165 78H212M165 91H199" fill="none"/>
 <text x="80" y="89" fontFamily="Georgia,serif" fontSize="40" fill="#496e5a" stroke="none">Aa</text>
 <path d="M191 26V55L201 48 211 55V24Z" stroke="#a56a43" fill="#ffc17b"/></g></svg>
 </section>}
 <MapTree {...{storage,groups,select,recommend}}/>
 {ls.filter(l=>!topics[l.id]).map(l=><button key={l.id} onClick={()=>select(l.id)}>{l.title}</button>)}
 </div>
}
