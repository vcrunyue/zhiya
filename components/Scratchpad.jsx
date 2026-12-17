import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {PenLine,Eraser,Shapes,Square,Circle,Triangle,Minus,Undo2,Redo2,Trash2,Maximize2,Minimize2,Check,Settings2,X,CloudCheck,CloudOff,RefreshCw} from 'lucide-react'
import {boardTransform,drawStroke,readStrokes} from '../lib/sketch.mjs'
import {readDraft,pollDelay} from './useDraft'
import {uid,Rich} from './common'
import './Scratchpad.css'

const shapeTools=[['line','直线',Minus],['rect','矩形',Square],['circle','圆形',Circle],['triangle','三角形',Triangle]]
const colors=[['#433a30','墨色'],['#c3472d','朱红'],['#246f93','湖蓝'],['#227054','松绿'],['#80559f','紫色']]
function Surface({lines,tool,color,size,locked,commit}){
 const ref=useRef(),transform=useRef(),active=useRef(),layer=useRef(),frame=useRef()
 const strokes=useRef(lines);strokes.current=lines
 function render(){
   const paper=ref.current
   if(!paper?.width||!transform.current)return
   const ctx=paper.getContext('2d'),{scale,x,y}=transform.current
   ctx.resetTransform();ctx.clearRect(0,0,paper.width,paper.height)
   ctx.drawImage(layer.current,0,0)
   if(active.current){
     ctx.setTransform(scale,0,0,scale,x,y)
     drawStroke(ctx,active.current.stroke)
   }
 }
 function paint(){
   if(frame.current)return
   frame.current=requestAnimationFrame(()=>{frame.current=null;render()})
 }
 function redraw(){
   const canvas=ref.current
   if(!canvas)return
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return
   const dpi=Math.min(2.5,window.devicePixelRatio||1,3200/Math.max(w,h))
   const width=Math.round(w*dpi),height=Math.round(h*dpi)
   if(canvas.width!==width||canvas.height!==height){
     canvas.width=width;canvas.height=height
     active.current=null
   }
   const base=layer.current??=document.createElement('canvas')
   base.width=width;base.height=height
   if(!active.current)transform.current=boardTransform(strokes.current,width,height)
   const {x,y,scale}=transform.current,ctx=base.getContext('2d')
   ctx.setTransform(scale,0,0,scale,x,y)
   for(const s of strokes.current)drawStroke(ctx,s)
   render()
 }
 useLayoutEffect(()=>{
   const observer=new ResizeObserver(redraw)
   const el=ref.current
   // A fast pen/finger drag can be interpreted as a fling, swallowing the
   // next toolbar tap on Android. Cancel touch scrolling only on the paper.
   const preventPan=e=>{if(el.dataset.tool!=='preview'&&e.cancelable)e.preventDefault()}
   el.addEventListener('touchmove',preventPan,{passive:false})
   observer.observe(el)
   return ()=>{el.removeEventListener('touchmove',preventPan);observer.disconnect();cancelAnimationFrame(frame.current);frame.current=null}
 },[])
 useLayoutEffect(()=>{redraw()},[lines])
 function position(e){
   const el=ref.current,b=el.getBoundingClientRect(),{x,y,scale}=transform.current
   const coord=(p,length,pixels,offset)=>Math.round((Math.min(length,Math.max(0,p))*pixels/length-offset)/scale)
   return [coord(e.clientX-b.left,b.width,el.width,x),coord(e.clientY-b.top,b.height,el.height,y)]
 }
 function begin(e){
   if(locked||active.current||!transform.current||!e.isPrimary||e.button!==0)return
   e.preventDefault()
   ref.current.setPointerCapture(e.pointerId)
   const pos=position(e)
   active.current={pointer:e.pointerId,stroke:{id:uid(),tool,color,width:tool==='erase'?14+size*3:size,points:[pos]}}
   paint()
 }
 function track(e){
   const cur=active.current
   if(!cur||e.pointerId!==cur.pointer)return
   const s=cur.stroke,p=position(e),last=s.points.at(-1)
   if(last[0]===p[0]&&last[1]===p[1])return
   if(s.tool==='pen'||s.tool==='erase'){
     if(s.points.length<25000)s.points.push(p)
   }else s.points[1]=p
   paint()
 }
 function finish(e){
   if(e.pointerId!==active.current?.pointer)return
   if(e.type==='pointerup')track(e)
   const stroke=active.current.stroke
   if(!['pen','erase'].includes(stroke.tool)){
     const [[x,y],p]=stroke.points
     if(!p||Math.hypot(p[0]-x,p[1]-y)<6)stroke.points[1]=[x+120,stroke.tool==='line'?y:y+(stroke.tool==='circle'?120:85)]
     else if(stroke.tool==='circle'&&Math.min(Math.abs(p[0]-x),Math.abs(p[1]-y))<4){
       const d=Math.max(Math.abs(p[0]-x),Math.abs(p[1]-y));stroke.points[1]=[x+(p[0]<x?-d:d),y+(p[1]<y?-d:d)]
     }
   }
   active.current=null
   commit?.(stroke)
 }
 return <canvas ref={ref} aria-label={locked?'草稿预览':'草稿画布'} data-tool={locked?'preview':tool}
   onPointerDown={begin} onPointerMove={track} onPointerUp={finish} onPointerCancel={finish}
   onLostPointerCapture={finish} onContextMenu={e=>e.preventDefault()}/>
}
function FullPage({children,close}){
 const ref=useRef()
 useLayoutEffect(()=>{
   const dialog=ref.current,old=document.body.style.overflow
   document.body.style.overflow='hidden';dialog.showModal()
   return ()=>{document.body.style.overflow=old;dialog.close()}
 },[])
 return createPortal(<dialog className="scratch-full" aria-label="全屏草稿纸" ref={ref} onCancel={e=>{e.preventDefault();close()}}>{children}</dialog>,document.body)
}
export function Scratchpad({lines,change,ready,dirty,error,prompt,readOnly=false,close}){
 const [tool,setTool]=useState('pen'),[color,setColor]=useState(colors[0][0]),[size,setSize]=useState(4)
 const [full,expand]=useState(false),[popup,pop]=useState(''),[history,update]=useState({undo:[],redo:[]})
 const bar=useRef()
 useEffect(()=>{
   if(!popup)return
   const outside=e=>{if(!bar.current?.contains(e.target))pop('')}
   const escape=e=>{if(e.key==='Escape'){e.preventDefault();pop('')}}
   document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape)
   return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)}
 },[popup])
 const shape=shapeTools.find(([id])=>id===tool)
 const Shape=shape?.[2]||Shapes,Sync=error?CloudOff:dirty||!ready?RefreshCw:CloudCheck
 const status=error||(dirty?'保存中':!ready?'同步中':'已同步')
 const button=(name,Icon,action,selected=false,disabled=false)=><button key={name} type="button" title={name} aria-label={name}
   aria-pressed={['画笔','橡皮擦','快捷图形'].includes(name)?selected:undefined} className={selected?'selected':''} disabled={disabled} onClick={action}><Icon/></button>
 const choose=key=>{setTool(key);pop('')}
 function apply({add=[],remove=[]},remember=true){
   if(readOnly||!ready)return
   change({op:{add,remove:remove.map(l=>l.id)}})
   if(remember)update(({undo})=>({undo:[...undo.slice(-49),{add,remove}],redo:[]}))
   pop('')
 }
 function replay(reverse){
   const {undo,redo}=history
   const op=(reverse?undo:redo).at(-1)
   if(!op)return
   apply(reverse?{add:op.remove,remove:op.add}:op,false)
   update(reverse?{undo:undo.slice(0,-1),redo:[...redo,op]}:{undo:[...undo,op],redo:redo.slice(0,-1)})
 }
 const content=<section className={'scratch panel'+(readOnly?' readonly':'')}>
   {full&&prompt&&<div className="scratch-prompt"><Rich text={prompt}/></div>}
   <div className="scratch-tools" ref={bar}>
    {!readOnly&&<>
     {button('画笔',PenLine,()=>choose('pen'),tool==='pen')}
     {button('橡皮擦',Eraser,()=>choose('erase'),tool==='erase')}
     {button('快捷图形',Shape,()=>pop(popup==='shapes'?'':'shapes'),!!shape||popup==='shapes')}
     <button type="button" aria-label="笔色和粗细" title="笔色和粗细" className="swatch" onClick={()=>pop(popup==='color'?'':'color')}><i style={{background:color}}/><Settings2/></button>
     <span className="scratch-divider"/>
     {button('撤销',Undo2,()=>replay(true),false,!history.undo.length)}
     {button('重做',Redo2,()=>replay(false),false,!history.redo.length)}
     <span className="scratch-clear">{button('清空草稿',Trash2,()=>pop('clear'),false,!lines.length)}</span>
    </>}
    <span className="grow"/>
    <span className={'scratch-sync'+(error?' failed':'')} role="status" aria-label={status} title={status}><Sync size={17}/>{(full||readOnly)&&status}</span>
    {button(full?'退出全屏':'全屏草稿纸',full?Minimize2:Maximize2,()=>{pop('');expand(!full)})}
    {!full&&close&&button('收起草稿纸',X,close)}
    {popup==='shapes'&&<div className="scratch-options shape-choices">
     {shapeTools.map(([id,label,Icon])=><button type="button" aria-pressed={tool===id} key={id} onClick={()=>choose(id)}><Icon/>{label}</button>)}
    </div>}
    {popup==='color'&&<div className="scratch-options">
      <div className="scratch-colors">{colors.map(([c,name])=><button type="button" aria-label={name} aria-pressed={c===color} key={c} onClick={()=>{setColor(c);if(tool==='erase')setTool('pen')}}><i style={{background:c}}>{c===color&&<Check/>}</i></button>)}</div>
      <label>粗细<input type="range" min="2" max="12" step="1" value={size} onChange={e=>setSize(+e.target.value)}/><i style={{background:color,height:size,width:size}}/></label>
      <button className="color-clear" type="button" onClick={()=>pop('clear')} disabled={!lines.length}><Trash2/>清空草稿</button>
    </div>}
    {popup==='clear'&&<div className="scratch-options scratch-warning"><b>清空这张草稿？</b><button type="button" onClick={()=>pop('')}>取消</button><button type="button" className="primary" onClick={()=>apply({remove:lines})}>清空</button></div>}
   </div>
   {error&&!full&&!readOnly&&<small role="status">{error}</small>}
   <div className="scratch-surface">
     <Surface {...{tool,color,size,lines}} locked={readOnly||!ready} commit={s=>apply({add:[s]})}/>
   </div>
 </section>
 return full?<FullPage close={()=>expand(false)}>{content}</FullPage>:content
}
// Follow the learner between questions without continuously downloading
// the entire family history or any drawings that haven't been opened.
export function useLatestSketch(initial,enabled){
 const [item,update]=useState(initial)
 useEffect(()=>{
   if(!enabled)return
   let timer,controller,active=true,id=null,rev=-1
   async function load(){
     clearTimeout(timer)
     if(document.hidden){controller?.abort();return}
     if(!active||controller)return
     controller=new AbortController()
     let delay=pollDelay(3000)
     try{
       const recent=await readDraft(id,rev,controller.signal,true)
       if(active){
         if(rev<0||id!==recent.id)update(recent.id?recent:null)
         id=recent.id;rev=0
       }
     }catch{delay=controller.signal.aborted?100:3000}
     finally{controller=null;if(active&&!document.hidden)timer=setTimeout(load,delay)}
   }
   load()
   document.addEventListener('visibilitychange',load)
   return ()=>{active=false;clearTimeout(timer);controller?.abort();document.removeEventListener('visibilitychange',load)}
 },[enabled])
 return item
}
export function WatchSketch({item}){
 const [frame,update]=useState({lines:[],ready:false})
 useEffect(()=>{
   let timer,rev=-1,active=true,pending
   update({lines:[],ready:false})
   async function load(){
     clearTimeout(timer)
     if(document.hidden){pending?.abort();return}
     if(!active||pending)return
     pending=new AbortController()
     let delay=pollDelay(1100)
     try{
       const r=await readDraft(item.id,rev,pending.signal)
       if(!active)return
       if(r.expired){update({lines:[],error:'未找到草稿'});active=false;return}
       rev=r.rev
       update(prev=>({lines:r.same?prev.lines:readStrokes(r.sketch),ready:true}))
       if(r.done)active=false
      }catch{if(active&&!pending.signal.aborted){delay=2700;update(prev=>({...prev,error:'连接中断，正在重试'}))}}
     finally{pending=null;if(active&&!document.hidden)timer=setTimeout(load,delay)}
   }
   load()
   document.addEventListener('visibilitychange',load)
   return ()=>{active=false;clearTimeout(timer);pending?.abort();document.removeEventListener('visibilitychange',load)}
 },[item.id])
 return <Scratchpad {...frame} prompt={item.question.prompt} readOnly/>
}
