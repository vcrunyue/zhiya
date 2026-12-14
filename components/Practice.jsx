import {score} from '../lib/rewards.mjs'
import {Diagram,Guide,Parts} from './MathGuide'
import Select from './Select'
import {useState,useEffect,useRef} from 'react'
import {ArrowLeft,ArrowRight,NotebookPen,Lightbulb,Undo,Redo,Trash2,CheckCircle2,ChevronLeft,ChevronRight,Clock,Delete,Palette,Check} from 'lucide-react'
import {Rich,Stars,items,types,lesson,Speak,Recorder,Bar} from './common'
function Sketch({initial,save}){
 const ref=useRef(),stroke=useRef(),[lines,set]=useState(()=>initial?JSON.parse(initial):[]),[redo,back]=useState([]),[color,pen]=useState('#433a30'),[width,thick]=useState(4)
 function draw(all){
 const ctx=ref.current.getContext('2d');ctx.clearRect(0,0,800,700)
 for(const l of all){ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=l.width;ctx.strokeStyle=l.color;ctx.beginPath();ctx.moveTo(...l.points[0]);l.points.forEach(p=>ctx.lineTo(...p));ctx.stroke()}
 }
 useEffect(()=>draw(lines),[lines])
 function point(e){const b=ref.current.getBoundingClientRect();return [Math.round((e.clientX-b.left)*800/b.width),Math.round((e.clientY-b.top)*700/b.height)]}
 function update(l,r=[]){set(l);back(r);save(JSON.stringify(l))}
 function end(){if(stroke.current){update([...lines,stroke.current]);stroke.current=null}}
 return <div className="panel paper"><div className="row">
 {['#433a30','#ce5031','#317794'].map(c=><button aria-label={'笔色'+c} key={c} onClick={()=>pen(c)} style={{background:c,color:'white',borderRadius:'50%',padding:0,width:34,height:34,minHeight:34}}>{color===c&&<Check/>}</button>)}<input type="range" min="2" max="12" aria-label="笔宽" style={{width:70}} value={width} onChange={e=>thick(+e.target.value)}/>
 <button className="link" disabled={!lines.length} onClick={()=>update(lines.slice(0,-1),[...redo,lines.at(-1)])} aria-label="撤销"><Undo/></button><button className="link" disabled={!redo.length} onClick={()=>update([...lines,redo.at(-1)],redo.slice(0,-1))} aria-label="重做"><Redo/></button><button className="link" onClick={()=>update([],[...lines].reverse())} aria-label="清空"><Trash2/></button></div>
 <canvas width="800" height="700" ref={ref} onPointerDown={e=>{if(!e.isPrimary)return;ref.current.setPointerCapture(e.pointerId);stroke.current={color,width,points:[point(e)]}}} onPointerMove={e=>{if(e.isPrimary&&stroke.current){stroke.current.points.push(point(e));draw([...lines,stroke.current])}}} onPointerUp={end} onPointerCancel={end}/></div>
}
function Input({q,value,onChange,math,prefs}){
 const a=value?value.split('|'):[],opt=q.options||[]
 const update=(i,x,n=opt.length)=>onChange(Array.from({length:n},(_,j)=>j===i?x:a[j]||'').join('|'))
 if(['single','judge','multiple','sort'].includes(q.type)){
 const many=['sort','multiple'].includes(q.type)
 return <div className="stack">{q.type==='sort'&&<div className="note">{a.join('　→　')||'按顺序点击，点击已选项可撤回'}</div>}{opt.map((x,i)=><button key={x} className={'choice '+(a.includes(x)?'selected':'')} onClick={()=>onChange(many?(a.includes(x)?a.filter(y=>x!==y):[...a,x]).join('|'):x)}><b>{q.type==='sort'&&a.includes(x)?a.indexOf(x)+1:String.fromCharCode(65+i)}</b><Rich text={x}/></button>)}</div>
 }
 if(q.type==='multipart')return <ol className="math-parts">{q.parts.map((part,j)=><li key={j}><label><Rich text={part}/><input value={a[j]||''} placeholder={'第 '+(j+1)+' 问'} onChange={e=>update(j,e.target.value.replaceAll('|',''),q.parts.length)}/></label></li>)}</ol>
 if(q.type==='match')return <div className="stack">{opt.map((x,i)=><div key={x} className="row match-row"><b className="grow">{x}</b>→<Select aria-label={x+' 的配对'} value={a[i]||''} onChange={e=>update(i,e.target.value)}><option value="">选择配对</option>{q.rights?.map(y=><option key={y} disabled={a.includes(y)&&a[i]!==y}>{y}</option>)}</Select></div>)}</div>
 if(['blanks','reading','cloze'].includes(q.type)){
 const n=q.prompt.match(/_{2,}/g)?.length||q.blankCount||2
 return <div className="stack">{Array.from({length:n},(_,i)=><input key={i} placeholder={'第 '+(i+1)+' 空'} value={a[i]||''} onChange={e=>update(i,e.target.value,n)}/>)}</div>
 }
 if(q.type==='speaking')return <Recorder value={value} onChange={onChange}/>
 if(['writing','steps','translation'].includes(q.type))return <textarea value={value} rows="5" placeholder="写下你的答案，提交后由家长批改" onChange={e=>onChange(e.target.value)}/>
 return <div className="stack"><input autoComplete="off" placeholder="输入答案" value={value} onChange={e=>onChange(e.target.value)}/>{math&&<div className="keys">{['7','8','9','/','4','5','6','%','1','2','3','-','0','.','清空','退格'].map(x=><button key={x} onClick={()=>onChange(x==='退格'?value.slice(0,-1):x==='清空'?'':value+x)}>{x==='退格'?<Delete/>:x}</button>)}</div>}</div>
}
function Exercise({s,act,msg,prefs,i,exam,next,last,finish}){
 const q=i.question, math=lesson(s,q).subject==='math',key='draft:'+i.id
 const data=useRef(null)
 if(!data.current)data.current=(!i.done&&JSON.parse(sessionStorage.getItem(key)||'null'))||{id:i.id,draft:i.draft||'',sketch:i.sketch||''}
 const [v,set]=useState(data.current.draft),[writing,show]=useState(!!data.current.sketch),[busy,wait]=useState(false),[dirty,flag]=useState(false)
 const nextRef=useRef(next);nextRef.current=next
 const root=useRef(),advance=useRef();useEffect(()=>()=>clearTimeout(advance.current),[]);const timer=useRef(),lastTouch=useRef(Date.now()),secs=useRef(0)
 function sync(){
 clearTimeout(timer.current)
 if(i.done||!sessionStorage.getItem(key))return Promise.resolve()
 const payload={...data.current}
 return act('draft',payload).then(()=>{if(JSON.stringify(payload)===sessionStorage.getItem(key)){sessionStorage.removeItem(key);flag(false)}})
 }
 function change(x){
 if(x.draft!==undefined)set(x.draft)
 Object.assign(data.current,x)
 sessionStorage.setItem(key,JSON.stringify(data.current));flag(true)
 clearTimeout(timer.current);timer.current=setTimeout(()=>sync().catch(()=>msg('暂存本机，联网后会重试')),450)
 }
 function tick(){if(secs.current>0){act('time',{id:i.id,seconds:secs.current}).catch(()=>{});secs.current=0}}
 useEffect(()=>{
 if(i.done){sessionStorage.removeItem(key);return}
 const tap=()=>lastTouch.current=Date.now(),online=()=>sync().catch(()=>{})
 const interval=setInterval(()=>{if(!document.hidden&&Date.now()-lastTouch.current<60000)secs.current++;if(secs.current>=15)tick()},1000)
 window.addEventListener('pointerdown',tap);window.addEventListener('keydown',tap);window.addEventListener('online',online)
 online()
 return ()=>{clearInterval(interval);window.removeEventListener('pointerdown',tap);window.removeEventListener('keydown',tap);window.removeEventListener('online',online);online();tick()}
 },[i.done])
 async function submit(){
 if(!v.trim()||v.split('|').some(x=>!x.trim())||q.type==='sort'&&v.split('|').length!==q.options.length)return msg('请先完成作答')
 wait(true)
 try{
 tick();await sync()
 const r=await act('answer',{id:i.id,answer:v,attempt:i.attempts.length+1})
 set('');data.current.draft=''
 if(prefs.autoNext&&!q.parts&&r?.correct&&!last&&root.current)advance.current=setTimeout(()=>nextRef.current(),900)
 }catch{}finally{wait(false)}
 }
 const wrong=!i.done&&i.attempts.length>0
 return <div ref={root} className={writing?'work drawing':'work'}><section className="panel stack question" key={i.attempts.length}>
 <div className="row"><span className="pill">{types[q.type]}</span><Stars n={q.level}/><div className="grow"/><small>{exam?'交卷后结算':i.done?'已提交':i.eligible&&!i.attempts.length?score(i,s.rules)+(i.sharedHint||i.hints.length?' 积分 · 已用提示':' 积分'):i.mode||i.kind==='daily'||i.kind==='test'?'已作答 · 不重复计分':'本题不计分'}</small>
 <button className={writing?'selected':''} onClick={()=>show(!writing)}><NotebookPen/>草稿纸</button></div>
 {i.mode!=='quiz'&&(i.coaching||s.adaptive?.[q.lessonId]?.step<0)&&!exam&&!i.done&&math&&<details open className="note"><summary>先复习一下</summary><Rich text={lesson(s,q).note}/></details>}
 <h2><Rich text={q.prompt}/></h2>
 {(!i.done||!math)&&<Diagram data={q.diagram}/>}
 {q.parts&&!i.done&&<small>共 {q.parts.length} 问 · 一起提交{i.eligible?'，分问计分':''}</small>}
 {q.image&&<img className="media" src={q.image} alt="题目配图"/>}
 {q.audio&&<audio controls src={q.audio} ref={el=>{if(el)el.volume=prefs.volume?prefs.speech/100:0}}/>}
 {q.speak&&<Speak prefs={prefs} text={q.speak} label="播放发音"/>}
 {wrong&&<div className="feedback fail">再试一次吧 · 还剩 {3-i.attempts.length} 次机会</div>}
 {!exam&&i.hints.map((h,n)=><div key={n} className="note"><Lightbulb size={16}/> <Rich text={h}/></div>)}
 {i.done?<><div className={'feedback '+(!i.pending&&!i.correct?'fail':'')}><div className="row"><b className="grow">{i.pending?'已提交，等待批改':i.correct?'回答正确！':i.partResults?'答对 '+i.partResults.filter(Boolean).length+' / '+i.partResults.length+' 问':'看看解题思路'}</b>{(i.points>0||i.eligible)&&!i.pending&&<strong>+{i.points} 分</strong>}</div>
 {q.parts?<Parts q={q} item={i}/>:<p>我的答案　{q.type==='speaking'?<audio controls src={i.attempts.at(-1)?.answer}/>:i.attempts.map(a=>a.answer).join(' → ')}</p>}{!i.pending&&<>{!q.parts&&<p>参考答案　<Rich text={q.answer}/></p>}{math?<Guide q={q}/>:<Rich text={q.explanation}/>}</>}{i.comment&&<p>{i.comment}</p>}</div>
 <button className="primary" onClick={next}>{last?'查看小结':'下一题'} <ArrowRight/></button></>:<>
 <Input q={q} value={v} prefs={prefs} math={math} onChange={draft=>change({draft})}/>
 <div className="row">
 {!exam&&i.mode!=='quiz'&&<button disabled={busy||i.hints.length>=q.hintCount} onClick={()=>act('hint',{id:i.id})}><Lightbulb/>提示{i.eligible&&!i.attempts.length&&!i.hints.length?' · 答对得 '+score(i,s.rules,true)+' 分':''}</button>}
 <div className="grow"/>{dirty&&<small>保存中…</small>}
 {exam?<button className="primary" disabled={busy} onClick={async()=>{wait(true);try{await sync();if(root.current)last?await finish():next()}catch{msg("暂未同步，请联网后重试")}finally{wait(false)}}}>{last?'交卷':'下一题'}</button>:<button disabled={busy} className="primary" onClick={submit}>提交答案<ArrowRight/></button>}</div></>}
 </section>{writing&&<Sketch initial={data.current.sketch} save={sketch=>!i.done&&change({sketch})}/>}</div>
}

function numberState(item,prior){
 if(item.pending)return ['pending','待批改','…']
 if(item.done)return item.correct?['right','已答对','✓']:['miss','答错','×']
 if(item.attempts.length)return ['miss','待订正','!']
 if(item.draft||item.sketch||item.hints.length||sessionStorage.getItem('draft:'+item.id))return ['draft','作答中','•']
 if(prior)return ['past','以前做过','↺']
 return ['','未做','']
}
export default function Practice(props){
 const {session,s,play,act,msg}=props
 const exam=s.exams.find(e=>e.id===session.examId)
 const all=items(s),list=exam?exam.items:(session.ids||[]).map(id=>all.find(i=>i.id===id)).filter(Boolean)
 const prior=new Set(session.mode?all.filter(x=>x.attempts.length&&x.round!==session.round).map(x=>x.question.id+':'+x.question.version):[])
 const past=x=>!!session.mode&&prior.has(x.question.id+':'+x.question.version)
 const [index,jump]=useState(session.start||0),[now,set]=useState(Date.now()),[summary,end]=useState(false)
 const i=list[index],last=index===list.length-1,progress=list.filter(x=>x.done).length
 const left=exam?Math.max(0,Math.ceil((exam.startedAt+exam.minutes*60000-now)/1000)):0
 function move(j){jump(j);window.scrollTo(0,0)}
 function advance(){
   const direction=s.adaptive?.[i.question.lessonId]
   if(direction&&!exam&&i.kind==='daily'&&lesson(s,i.question).subject==='math'){
    const candidates=list.slice(index+1).filter(t=>!t.done&&t.kind==='daily'&&t.question.lessonId===i.question.lessonId)
    const best=candidates.sort((a,b)=>Math.abs(a.question.level-direction.level)-Math.abs(b.question.level-direction.level))[0]
    if(best&&best!==list[index+1]){
     const ids=list.map(t=>t.id),k=ids.indexOf(best.id)
     ids.splice(k,1);ids.splice(index+1,0,best.id)
     play({...session,ids})
    }
   }
   if(last){window.scrollTo(0,0);end(true)}else move(index+1)
 }
 function leave(){play(null);window.scrollTo(0,0)}
 async function finish(){
 if(!confirm('确认交卷？未填写的题目将按空白处理。'))return
 try{
 for(const x of list){const d=sessionStorage.getItem('draft:'+x.id);if(d)await act('draft',JSON.parse(d))}
 await act('submitExam',{id:exam.id});leave()
 }catch{}
 }
 useEffect(()=>{
 if(!exam){if(session.examId)leave();return}
 if(exam.status!=='running'){msg('试卷已提交');leave();return}
 const t=setInterval(()=>set(Date.now()),1000)
 if(!left)act('state')
 return ()=>clearInterval(t)
 },[exam?.status,!!left])
 if(!i||summary)return <div className="inner panel stack"><h1>学习小结</h1><p>完成 {progress} / {list.length} 题　答对 {list.filter(x=>x.correct).length} 题{list.some(x=>x.points>0||x.eligible)&&'　获得 '+list.reduce((a,i)=>a+i.points,0)+' 分'}</p>
 {list.map(x=><div key={x.id}>{x.pending?'待批':x.correct?'✓':x.done?'再练':'未做'}　{lesson(s,x.question).title}</div>)}
 {progress<list.length&&<button onClick={()=>{move(list.findIndex(x=>!x.done));end(false)}}>继续未完成的题</button>}<button className="primary" onClick={leave}>返回</button></div>
 return <main className="inner stack practice"><div className="row"><button className="link" onClick={leave}><ArrowLeft/>返回</button><b className="grow">{session.mode==='quiz'?'知识点测试 · ':session.mode==='practice'?'专项练习 · ':''}{exam?.title||(i.period?(i.kind==='weeklyChallenge'?'每周压轴':'每日一题')+' · ':'')+lesson(s,i.question).title}</b>
 {exam&&<><Clock/>{Math.floor(left/60)}分{left%60}秒<button onClick={finish}>交卷</button></>}
 <small>第 {index+1} / {list.length} 题{session.mode?' · 已完成 '+progress+' 题':''}{!i.done&&past(i)?' · 以前做过':''}</small></div>
 <Bar v={100*(exam?index+1:progress)/list.length}/>
 <Exercise {...props} i={i} key={i.id} exam={exam} next={advance} last={last} finish={finish}/>
 {list.length>1&&<><div className="row"><button disabled={!index} onClick={()=>move(index-1)}><ChevronLeft/>上一题</button><div className="grow"/><button disabled={last} onClick={()=>move(index+1)}>{i.done?'下一题':'暂时跳过'}<ChevronRight/></button></div>
 <div className="row question-numbers" role="group" aria-label="跳转到题目">{list.map((x,j)=>{
 const [state,label,mark]=numberState(x,past(x))
 return <button aria-current={index===j?'step':undefined} data-state={state} aria-label={'第 '+(j+1)+' 题，'+label} title={label} key={x.id} onClick={()=>move(j)}>{j+1}{mark&&<span aria-hidden="true">{mark}</span>}</button>
 })}</div>{session.mode&&list.some(x=>past(x)&&!x.done)&&<small>↺ 以前做过</small>}</>}</main>
}

