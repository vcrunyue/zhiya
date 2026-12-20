import {cards} from '../lib/englishMap.mjs'
import {score} from '../lib/rewards.mjs'
import {Diagram,Guide,Parts} from './MathGuide'
import Select from './Select'
import {useState,useEffect,useRef,useLayoutEffect} from 'react'
import {ArrowLeft,ArrowRight,NotebookPen,Lightbulb,Keyboard,ChevronLeft,ChevronRight,Clock,Delete} from 'lucide-react'
import {answerText,Rich,Stars,items,types,lesson,Speak} from './common'
import {Scratchpad} from './Scratchpad'
import {useDraft,flushPaper,queuedDraft} from './useDraft'
function Entry({value,onChange,math}){
 const [keypad,show]=useState(()=>math&&matchMedia('(pointer: coarse)').matches)
 return <div className="stack">
   <div className="answer-entry">
     <input aria-label="输入答案" autoComplete="off" enterKeyHint="done" inputMode={keypad?'none':'text'} placeholder="输入答案" value={value} onChange={e=>onChange(e.target.value)}/>
     {math&&<button aria-label="数字键盘" aria-pressed={keypad} title="切换数字键盘" className={keypad?'selected':'link'} onClick={()=>show(!keypad)}><Keyboard/></button>}
   </div>
   {keypad&&<div className="keys">{['7','8','9','/','4','5','6','%','1','2','3','-','0','.','清空','退格'].map(x=>
     <button key={x} aria-label={x} onClick={()=>onChange(x==='退格'?value.slice(0,-1):x==='清空'?'':value+x)}>{x==='退格'?<Delete/>:x}</button>)}</div>}
 </div>
}
function Input({q,value,onChange,math}){
 const a=value?value.split('|'):[],opt=q.options||[]
 const update=(i,x,n=opt.length)=>onChange(Array.from({length:n},(_,j)=>j===i?x:a[j]||'').join('|'))
 if(['single','judge','multiple','sort'].includes(q.type)){
 const many=['sort','multiple'].includes(q.type)
 return <div className="stack">{q.type==='sort'&&<div className="note">{a.join('　→　')||'按顺序点击，点击已选项可撤回'}</div>}{opt.map((x,i)=><button key={x} aria-pressed={a.includes(x)} className={'choice '+(a.includes(x)?'selected':'')} onClick={()=>onChange(many?(a.includes(x)?a.filter(y=>x!==y):[...a,x]).join('|'):x)}><b>{q.type==='sort'&&a.includes(x)?a.indexOf(x)+1:String.fromCharCode(65+i)}</b><Rich text={x}/></button>)}</div>
 }
 if(q.type==='multipart')return <ol className="math-parts">{q.parts.map((part,j)=><li key={j}><label><Rich text={part}/><input inputMode={math?'decimal':'text'} value={a[j]||''} placeholder={'第 '+(j+1)+' 问'} onChange={e=>update(j,e.target.value.replaceAll('|',''),q.parts.length)}/></label></li>)}</ol>
 if(q.type==='match')return <div className="stack">{opt.map((x,i)=><div key={x} className="row match-row"><b className="grow">{x}</b>→<Select aria-label={x+' 的配对'} value={a[i]||''} onChange={e=>update(i,e.target.value)}><option value="">选择配对</option>{q.rights?.map(y=><option key={y} disabled={a.includes(y)&&a[i]!==y}>{y}</option>)}</Select></div>)}</div>
 if(['blanks','reading','cloze'].includes(q.type)){
 const n=q.prompt.match(/_{2,}/g)?.length||q.blankCount||2
 return <div className="stack">{Array.from({length:n},(_,i)=><input key={i} inputMode={math?'decimal':'text'} aria-label={'第 '+(i+1)+' 空'} placeholder={'第 '+(i+1)+' 空'} value={a[i]||''} onChange={e=>update(i,e.target.value,n)}/>)}</div>
 }
 if(['writing','steps','translation'].includes(q.type))return <textarea value={value} rows="5" placeholder="写下你的答案，提交后由管理员批改" onChange={e=>onChange(e.target.value)}/>
 return <Entry {...{value,onChange,math}}/>
}
function PadDivider(){
 const ref=useRef(null),drag=useRef(null)
 const key='zhiya.scratchSplit'
 function resize(value,save=true){
   const el=ref.current,work=el.parentElement,w=work.clientWidth-el.offsetWidth
   if(!el.offsetWidth)return
   const min=360/w,max=1-410/w
   const ratio=Math.min(max,Math.max(min,value))
   work.style.setProperty('--split',ratio)
   for(const [name,n] of Object.entries({min,max,now:ratio}))el.setAttribute('aria-value'+name,Math.round(n*100))
   if(save)try{localStorage.setItem(key,ratio)}catch{}
 }
 useLayoutEffect(()=>{
   const el=ref.current,work=el.parentElement
   const restore=()=>{
     let ratio=.42
     try{ratio=Number(localStorage.getItem(key))||ratio}catch{}
     resize(ratio,false)
   }
   restore()
   let width=work.clientWidth
   const observer=new ResizeObserver(()=>{
     if(width!==work.clientWidth){width=work.clientWidth;restore()}
   })
   observer.observe(work)
   return ()=>observer.disconnect()
 },[])
 return <div className="pad-divider" ref={ref} role="separator" tabIndex={0} aria-label="调整题目与草稿纸宽度" aria-orientation="vertical"
   onPointerDown={e=>{
     if(e.button!==0||!e.isPrimary)return
     const el=e.currentTarget
     el.setPointerCapture(e.pointerId)
     drag.current={id:e.pointerId,start:e.clientX,left:el.getBoundingClientRect().left-el.parentElement.getBoundingClientRect().left}
   }}
   onPointerMove={e=>{
     const d=drag.current,el=e.currentTarget
     if(d?.id===e.pointerId)resize((d.left+e.clientX-d.start)/(el.parentElement.clientWidth-el.offsetWidth),false)
   }}
   onLostPointerCapture={e=>{
     if(drag.current?.id!==e.pointerId)return
     drag.current=null
     resize(Number(e.currentTarget.parentElement.style.getPropertyValue('--split'))||.42)
   }}
   onDoubleClick={()=>resize(.42)}
   onKeyDown={e=>{
     const ratio=Number(e.currentTarget.parentElement.style.getPropertyValue('--split'))||.42
     const value={ArrowLeft:ratio-.02,ArrowRight:ratio+.02,Home:0,End:1,Enter:.42}[e.key]
     if(typeof value==='number'){e.preventDefault();resize(value)}
   }}/>
}
function Exercise({s,act,msg,prefs,i,exam,next,last,finish}){
 const q=i.question,math=lesson(s,q).subject==='math'
 const guide=!math&&!exam&&i.kind!=='exam'&&cards.find(c=>c.ids.includes(q.id))
 const locked=i.done&&i.kind==='exam'
 const [writing,show]=useState(!!i.hasSketch),[busy,wait]=useState(false)
 const draft=useDraft(i,act,writing),{value:v,change,flush:sync,dirty}=draft
 const seen=useRef(false),root=useRef(),advance=useRef(),nextRef=useRef(next)
 const previous=useRef(null)
 function togglePad(open){
   previous.current=root.current.querySelector('.question').getBoundingClientRect()
   show(open)
 }
 useLayoutEffect(()=>{
   const from=previous.current
   previous.current=null
   if(!from||matchMedia('(prefers-reduced-motion: reduce)').matches)return
   const card=root.current.querySelector('.question'),pad=root.current.querySelector('.scratch')
   if(!card.animate)return
   const timing={duration:380,easing:'cubic-bezier(.22,.72,.22,1)'}
   const animations=[]
   if(matchMedia('(min-width:930px)').matches){
     const to=card.getBoundingClientRect()
     animations.push(card.animate([
       {transform:'translateX('+(from.left-to.left)+'px)',width:from.width+'px',zIndex:1,position:'relative'},
       {transform:'translateX(0)',width:to.width+'px',zIndex:1,position:'relative'}
     ],timing))
     if(pad){
       const box=pad.getBoundingClientRect()
       const start=from.left+(from.width-box.width)/2-box.left
       animations.push(pad.animate([{transform:'translateX('+start+'px)',opacity:0},{transform:'translateX(0)',opacity:1}],timing))
     }
   }else if(pad){
     animations.push(pad.animate([{transform:'translateX(-24px)',opacity:0},{transform:'translateX(0)',opacity:1}],timing))
   }
   return ()=>animations.forEach(a=>a.cancel())
 },[writing])
 nextRef.current=next
 useEffect(()=>{
   if(draft.lines.length&&!seen.current)show(true)
   seen.current=!!draft.lines.length
 },[draft.lines.length])
 const secs=useRef(0),lastTouch=useRef(Date.now())
 function tick(){
   if(!secs.current)return
   const elapsed=secs.current;secs.current=0
   act('time',{id:i.id,seconds:elapsed,version:q.version}).catch(()=>{secs.current+=elapsed})
 }
 useEffect(()=>{
   if(i.done)return
   const tap=()=>lastTouch.current=Date.now()
   const interval=setInterval(()=>{
     if(!document.hidden&&Date.now()-lastTouch.current<60000)secs.current++
     if(secs.current>=20)tick()
   },1000)
   const hide=()=>{if(document.hidden)tick()}
   window.addEventListener('pointerdown',tap);window.addEventListener('keydown',tap)
   document.addEventListener('visibilitychange',hide)
   return ()=>{
     clearInterval(interval);window.removeEventListener('pointerdown',tap);window.removeEventListener('keydown',tap)
     document.removeEventListener('visibilitychange',hide);tick()
   }
 },[i.done])
 useEffect(()=>()=>clearTimeout(advance.current),[])
 async function submit(){
   if(!v.trim()||v.split('|').some(x=>!x.trim())||q.type==='sort'&&v.split('|').length!==q.options.length)return msg('请先完成作答')
   wait(true)
   try{
     tick();await sync()
     const r=await act('answer',{id:i.id,answer:v,version:q.version,attempt:i.attempts.length+1})
     if(prefs.autoNext&&!q.parts&&r?.correct&&!last&&root.current)advance.current=setTimeout(()=>nextRef.current(),900)
   }catch(e){if(root.current)msg(e.message||'提交未完成，请重试')}finally{wait(false)}
 }
 const wrong=!i.done&&i.attempts.length>0
 return <div ref={root} className={writing?'work drawing':'work'}><section className="panel stack question" key={i.attempts.length}>
 <div className="row question-meta"><span className="pill">{types[q.type]}</span><Stars n={q.level}/><div className="grow"/><small>{exam?'交卷后结算':i.done?'已提交':i.eligible&&!i.attempts.length?score(i,s.rules)+(i.sharedHint||i.hints.length?' 积分 · 已用提示':' 积分'):i.mode||i.kind==='daily'||i.kind==='test'?'已作答 · 不重复计分':'本题不计分'}</small>
 {(!locked||i.hasSketch||draft.lines.length>0)&&<button className={writing?'selected':''} title="草稿纸" aria-label="草稿纸" aria-pressed={writing} onClick={()=>togglePad(!writing)}><NotebookPen/><span>草稿纸</span></button>}</div>
 {(i.coaching||s.adaptive?.[q.lessonId]?.step<0)&&!exam&&!i.done&&math&&<details open className="note"><summary>先复习一下</summary><Rich text={lesson(s,q).note}/></details>}
 {guide&&<details className="note english-guide" key={q.id}>
 <summary>知识讲解 · {guide.title}</summary>
 <div className="stack"><p>{guide.note}</p><b lang="en">{guide.example}</b><p>{guide.meaning}</p>
 <div><Speak prefs={prefs} text={guide.example}/></div></div>
 </details>}
 <h2><Rich text={q.prompt}/></h2>
 {(!i.done||!math)&&<Diagram data={q.diagram}/>}
 {q.parts&&!i.done&&<small>共 {q.parts.length} 问 · 一起提交{i.eligible?'，分问计分':''}</small>}
 {q.image&&<img className="media" src={q.image} alt="题目配图"/>}
 {q.audio&&<audio controls src={q.audio} ref={el=>{if(el)el.volume=prefs.volume?prefs.speech/100:0}}/>}
 {!i.done&&q.speak&&(q.type==='dictation'||q.lessonId==='e19'||/听音|听一听|听句子|听对话|听写|听录音|听短文|听单词|听力/.test(q.prompt))&&<Speak prefs={prefs} text={q.speak} label="播放听力"/>}
 {wrong&&<div className="feedback fail">再试一次吧 · 还剩 {3-i.attempts.length} 次机会</div>}
 {!exam&&i.hints.map((h,n)=><div key={n} className="note"><Lightbulb size={16}/> <Rich text={h}/></div>)}
 {i.done?<><div className={'feedback '+(!i.pending&&!i.correct?'fail':'')}><div className="row"><b className="grow">{i.pending?'已提交，等待批改':i.correct?'回答正确！':i.partResults?'答对 '+i.partResults.filter(Boolean).length+' / '+i.partResults.length+' 问':'看看解题思路'}</b>{(i.points>0||i.eligible)&&!i.pending&&<strong>+{i.points} 分</strong>}</div>
 {q.parts?<Parts q={q} item={i}/>:<p>我的答案　{q.type==='speaking'?<audio controls src={i.attempts.at(-1)?.answer}/>:i.attempts.map(a=>answerText(q,a.answer)).join(' → ')}</p>}{!i.pending&&<>{!q.parts&&<p>参考答案　<Rich text={answerText(q,q.answer)}/></p>}{math?<Guide q={q}/>:<Rich text={q.explanation}/>}</>}{i.comment&&<p>{i.comment}</p>}</div>
 <button className="primary" onClick={next}>{last?'查看小结':'下一题'} <ArrowRight/></button></>:<>
 <Input q={q} value={v} math={math} onChange={draft=>change({draft})}/>
 <div className="row answer-actions">
 {!exam&&<button disabled={busy||i.hints.length>=q.hintCount} onClick={()=>act('hint',{id:i.id,version:q.version}).catch(()=>{})}><Lightbulb/>提示{i.eligible&&!i.attempts.length&&!i.hints.length?' · '+score(i,s.rules,true)+' 分':''}</button>}
 <div className="grow"/>{dirty&&!writing&&<small>{draft.error||'保存中…'}</small>}
 {exam?<button className="primary" disabled={busy} onClick={async()=>{wait(true);try{await sync();if(root.current)last?await finish():next()}catch{msg("暂未同步，请联网后重试")}finally{wait(false)}}}>{last?'交卷':'下一题'}</button>:<button disabled={busy} className="primary" onClick={submit}>提交答案<ArrowRight/></button>}</div></>}
 </section>{writing&&<PadDivider/>}{writing&&<Scratchpad {...draft} prompt={[q.prompt,...q.parts||[]].join('　')} readOnly={locked} close={()=>togglePad(false)}/>}</div>
}

function numberState(item,prior){
 if(item.pending)return ['pending','待批改']
 if(item.done)return item.correct?['right','已答对']:['miss','答错']
 if(item.attempts.length)return ['miss','待订正']
 if(item.draft||item.hasSketch||item.hints.length||queuedDraft(item.id))return ['draft','作答中']
 if(prior)return prior.correct?['right','以前答对']:['miss','以前答错']
 return ['','未做']
}
export default function Practice(props){
 const {session,s,play,act,msg}=props
 const exam=s.exams.find(e=>e.id===session.examId)
 const all=items(s),list=exam?exam.items:(session.ids||[]).map(id=>all.find(i=>i.id===id)).filter(Boolean)
 const prior=new Map()
 if(session.mode)for(const x of all){
   if(!x.attempts.length||x.pending||x.round===session.round)continue
   const old=prior.get(x.question.id)
   if(!old||old.attempts.at(-1).at<=x.attempts.at(-1).at)prior.set(x.question.id,x)
 }
 const index=session.start||0,[now,set]=useState(Date.now()),summary=session.summary
 const i=list[index],last=index===list.length-1,progress=list.filter(x=>x.done).length
 const left=exam?Math.max(0,Math.ceil((exam.startedAt+exam.minutes*60000-now)/1000)):0
 useEffect(()=>{
   if(!i||i.mode!=='practice')return
   if(lesson(s,i.question).subject==='math'){
     const key='zhiya.math.path.'+s.user.id
     try{localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)||'{}'),last:i.question.lessonId,item:i.id}))}catch{}
     return
   }
   if(!cards.some(c=>c.ids.includes(i.question.id)))return
   const key='zhiya.english.map.1.'+s.user.id
   try{localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)||'{}'),at:Date.now(),question:i.question.id}))}catch{}
 },[i?.id,s.user.id])
 function move(j){play({...session,start:j,summary:false})}
 function advance(){
   const direction=s.adaptive?.[i.question.lessonId]
   if(direction&&!exam&&i.kind==='daily'&&lesson(s,i.question).subject==='math'){
    const candidates=list.slice(index+1).filter(t=>!t.done&&t.kind==='daily'&&t.question.lessonId===i.question.lessonId)
    const best=candidates.sort((a,b)=>Math.abs(a.question.level-direction.level)-Math.abs(b.question.level-direction.level))[0]
    if(best&&best!==list[index+1]){
     const ids=list.map(t=>t.id),k=ids.indexOf(best.id)
     ids.splice(k,1);ids.splice(index+1,0,best.id)
     play({...session,ids,start:index+1});return
    }
   }
   if(last)play({...session,summary:true});else move(index+1)
 }
 function leave(){play(null);window.scrollTo(0,0)}
 async function finish(){
 if(!confirm('确认交卷？未填写的题目将按空白处理。'))return
 try{
 await flushPaper(list,act)
 await act('submitExam',{id:exam.id});leave()
 }catch{msg('交卷未完成，请检查同步状态后重试')}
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
 {progress<list.length&&<button onClick={()=>{move(list.findIndex(x=>!x.done))}}>继续未完成的题</button>}<button className="primary" onClick={leave}>返回</button></div>
 return <main className="inner stack practice"><div className="row practice-header"><button className="link" onClick={leave}><ArrowLeft/>返回</button><b className="grow">{session.mode==='practice'?'专项练习 · ':''}{exam?.title||(i.period?(i.kind==='weeklyChallenge'?'每周压轴':'每日一题')+' · ':'')+lesson(s,i.question).title}</b>
 {exam&&<><span className="exam-clock"><Clock/>{Math.floor(left/60)}分{String(left%60).padStart(2,'0')}秒</span><button onClick={finish}>交卷</button></>}
 <small>第 {index+1} / {list.length} 题{session.mode&&<span> · 已完成 {progress} 题</span>}</small></div>
 <Exercise {...props} i={i} key={i.id} exam={exam} next={advance} last={last} finish={finish}/>
 {list.length>1&&<><div className="row question-nav"><button disabled={!index} onClick={()=>move(index-1)}><ChevronLeft/>上一题</button><div className="grow"/>{!i.done&&!last&&!exam&&<button className="link" onClick={()=>move(index+1)}>暂时跳过<ChevronRight/></button>}</div>
 <div className="row question-numbers" role="group" aria-label="跳转到题目">{list.map((x,j)=>{
 const [state,label]=numberState(x,prior.get(x.question.id))
 return <button aria-current={index===j?'step':undefined} data-state={state} aria-label={'第 '+(j+1)+' 题，'+label} title={label} key={x.id} onClick={()=>move(j)}>{j+1}</button>
 })}</div></>}</main>
}

