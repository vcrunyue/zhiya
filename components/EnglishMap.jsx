import {useState,useRef,useLayoutEffect} from 'react'
import {ChevronDown,ChevronRight,ChevronLeft,Headphones,Minus,Plus,Target,ArrowRight} from 'lucide-react'
import {branches,topics,progress} from '../lib/englishMap.mjs'
import {items,Speak,types} from './common'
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
   {lessons.map(l=><button key={l.id} onClick={()=>{remember();select(l.id)}} data-stage={l.done===l.cards.length?2:l.cards.some(c=>c.state)?1:0}><span className="grow">{l.name}</span><small>{l.done}/{l.cards.length}</small><ChevronRight/></button>)}
   </div></div></div></div>
 })}
 </div></div></div></div>
}
export default function EnglishMap({s,prefs,selection,setSelection,act,play,free,diag,ls,qs,change}){
 const [busy,setBusy]=useState(false)
 const storage='zhiya.english.map.1.'+s.user.id
 const status=progress(items(s)),available=new Set(s.questions.map(q=>q.id))
 const groups=branches.map(([name,nums],branch)=>{
   const lessons=nums.map(n=>{
     const topic=topics['e'+n]
     const cards=topic.cards.map(c=>{
       const ids=c.ids.filter(id=>available.has(id))
       return {...c,ids,branch,lesson:topic.id,state:status(ids)}
     })
     return {...topic,cards,done:cards.filter(c=>c.state===2).length}
   })
   return {name,lessons,all:lessons.flatMap(l=>l.cards)}
 })
 const all=groups.flatMap(g=>g.all),recommend=all.find(c=>c.state!==2&&c.ids.length)
 const lesson=ls.find(l=>l.id===selection.lessonId)
 const whole=lesson&&currentRound(s.history,qs(lesson),'practice')
 const repeat=whole?.length&&whole.length===qs(lesson).length&&whole.every(i=>i.done)
 const topic=topics[lesson?.id]
 const cards=all.filter(c=>c.lesson===lesson?.id),focus=cards.find(c=>c.id===selection.focus)
 function select(id,c){
   if(c)save(storage,{open:c.branch})
   setSelection(prev=>({...prev,lessonId:id,focus:c?.id,english:ls.find(l=>l.id===id)?.unit||ls[0]?.unit}))
   window.scrollTo(0,0)
 }
 function completed(card){
   const source=ls.find(l=>l.id===card.lesson)
   if(!source||!card.ids.length)return false
   const round=currentRound(s.history,qs(source),'practice')
   return card.ids.every(id=>round.some(i=>i.done&&i.question.id===id))
 }
 async function start(mode,card,index){
   if(busy)return
   setBusy(true)
   try{
     const source=card?ls.find(l=>l.id===card.lesson):lesson
     if(card&&index==null&&completed(card)){
       await free(card.ids.map(id=>s.questions.find(q=>q.id===id)))
       return
     }
     const round=currentRound(s.history,qs(source),mode)
     const restart=!card&&(mode==='quiz'||repeat)&&round.length&&round.every(i=>i.done)?round[0].round:undefined
     const session=await act('free',{lessonId:source.id,mode,restart,focus:card?.id})
     play(index==null?session:{...session,start:index})
     window.scrollTo(0,0)
   }catch{}finally{setBusy(false)}
 }
 if(lesson){
   const questions=qs(lesson),part=focus?focus.ids.map(id=>questions.find(q=>q.id===id)).filter(Boolean):[]
   const finished=focus&&completed(focus)
   const next=all.slice(all.indexOf(focus)+1).find(c=>c.ids.length)
   return <div className="em stack">
   <div className="row"><button onClick={()=>select()}><ChevronLeft/>返回地图</button>{focus&&<button onClick={()=>select(lesson.id)}>全部知识卡</button>}</div>
   <h1>{topic?.name||lesson.title}</h1>
   {focus?<section className="stack panel">
    <small>{groups[focus.branch].name} · 第 {cards.indexOf(focus)+1} / {cards.length} 张</small>
    <h2>{focus.title}</h2><p>{focus.note}</p>
    <div className="note stack"><h2 lang="en">{focus.example}</h2><p>{focus.meaning}</p><div><Speak prefs={prefs} text={focus.example}/></div></div>
    <div className="row"><button className="primary" disabled={busy||!part.length} onClick={()=>start('practice',focus)}>{finished?'再练一次 · 不计分':'开始练习 · '+part.length+' 题'}<ArrowRight/></button>
    {next&&<button onClick={()=>select(next.lesson,next)}>下一张<ChevronRight/></button>}</div>
    <div className="em-questions">{part.map((q,k)=><button key={q.id} disabled={busy} onClick={()=>start('practice',focus,k)} data-stage={status([q.id])}><b>{k+1}</b><span>{types[q.type]||'练习'} · {q.level} 星</span><ChevronRight/></button>)}</div>
   </section>:<>
   <div className="em-grid">{cards.map(c=><article className="em-tile" key={c.id}>
     <button className="em-card" disabled={busy||!c.ids.length} onClick={()=>start('practice',c)}>
     <small data-stage={c.state}>{states[c.state]} · {c.ids.length} 题</small><b>{c.title}</b><span>{c.example}</span>
     <strong>{completed(c)?'再练一次 · 不计分':c.state?'继续练习':'开始练习'}<ArrowRight size={17}/></strong></button>
     <button className="em-guide" aria-label={c.title+'讲解与选题'} onClick={()=>select(lesson.id,c)}>讲解与选题</button>
   </article>)}</div>
   {!topic&&<section className="panel stack"><p>{lesson.note}</p><p>{lesson.example}</p></section>}
   <div className="row"><button disabled={busy||!questions.length} onClick={()=>start('practice')}>{repeat?'再练全课':'全课练习'} · {questions.length} 题</button><button disabled={busy||!questions.length} onClick={()=>start('quiz')}><Target/>知识点测试</button><button disabled={!questions.length} onClick={()=>free([...questions].sort(()=>Math.random()-.5).slice(0,12),'test')}>单元自测</button></div>
   </>}
   </div>
 }
 return <div className="em stack">
 <div className="row"><h1 className="grow">英语地图</h1><button onClick={()=>change('words')}><Headphones/>单词卡</button></div>
 <button className="em-next" disabled={busy} onClick={()=>start('practice',recommend||all[0])}><span className="grow"><small>{recommend?'建议下一步':'全部掌握 · 回顾'}　{all.filter(c=>c.state===2).length} / {all.length}</small><b>{(recommend||all[0]).title}</b></span><ArrowRight/></button>
 <MapTree {...{storage,groups,select,recommend}}/>
 <div className="row"><button onClick={()=>free(diag,'diagnostic')}>起点测评</button><button onClick={()=>free(ls.flatMap(qs).sort(()=>Math.random()-.5).slice(0,10))}>自由练习 · 不计分</button>
 {ls.filter(l=>!topics[l.id]).map(l=><button key={l.id} onClick={()=>select(l.id)}>{l.title}</button>)}</div>
 </div>
}
