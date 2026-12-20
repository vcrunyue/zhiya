import {score} from '../lib/rewards.mjs'
import MathPath from './MathPath'
import EnglishMap from './EnglishMap'
import {Guide,Parts} from './MathGuide'
import Select from './Select'
import {useState,useEffect,useRef} from 'react'
import {Maximize2,X,Sun,Trophy,RefreshCw,Calculator,Languages,ArrowRight,ChevronDown,ChevronRight,CalendarDays,CheckCircle2,ClipboardList} from 'lucide-react'
import {answerText,items,lesson,Rich,when} from './common'
import Cover from './Cover'
import {Rank} from './Extras'
const subject={math:'数学',english:'英语',review:'到期复习'}
const start=(play,list)=>{if(list.length){play({ids:list.map(i=>i.id),start:Math.max(0,list.findIndex(i=>!i.done))});window.scrollTo(0,0)}}
function Challenges({s,act,play}){
 const [busy,set]=useState(false)
 const rows=s.history.filter(i=>i.period).reverse()
 async function open(period){
   if(busy)return
   set(true)
   try{const session=await act('challenge',{period});play(session);window.scrollTo(0,0)}catch{}finally{set(false)}
 }
 return <section className="panel stack">
 <h2>数学挑战</h2>
 {['day','week'].map((key,j)=>{
  const item=rows.find(i=>i.kind===(j?'weeklyChallenge':'dailyChallenge')&&i.period===(j?s.week:s.today))
  const Icon=j?Trophy:Sun
  const detail=item?.done?'查看解析 · +'+item.points+' 分':item?'继续挑战 · '+item.question.level+' 星 · '+score(item,s.rules)+' 分':'开始挑战'
  return <button key={key} className="task" disabled={busy} onClick={()=>open(key)}>
    <span className={'tile '+(j?'english':'math')}><Icon/></span>
    <div className="grow"><b>{j?'每周压轴':'每日一题'}</b><small>{detail}</small></div>
    {item?.done?<CheckCircle2/>:<ChevronRight/>}
  </button>
 })}
 {rows.some(i=>i.done)&&<details><summary>挑战记录</summary>{rows.filter(i=>i.done).map(i=><button key={i.id} className="task" onClick={()=>start(play,[i])}>{i.date} · {i.kind==='weeklyChallenge'?'周挑战':'日挑战'} · {i.points} 分<ChevronRight/></button>)}</details>}
 </section>
}
function Home({s,go,play,act}){
 const done=s.tasks.filter(i=>i.done).length,t=s.tasks.length,all=items(s)
 const seconds=all.filter(i=>i.date===s.today).reduce((a,i)=>a+i.seconds,0)
 const upcoming=s.exams.filter(e=>['ready','running'].includes(e.status)).length
 const day=new Date(s.today).toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long',timeZone:'Asia/Shanghai'})
 const goal=s.plan.dates[s.today]?.goal
 return <div className="stack">
 <section className="hero"><Cover s={s} act={act}/><div><span className="row"><CalendarDays size={17}/>{day}</span>
 <h1>你好，{s.user.name}！</h1><p>{goal||(done===t?(t?'今天的任务全部完成啦！':'今天可以自由探索喜欢的课程。'):'今天也一起进步一点点吧。')}</p>
 <button className="primary" onClick={()=>done===t?go('math'):start(play,s.tasks)}>{done===t?'探索课程':done?'继续学习':'开始学习'}<ArrowRight/></button></div></section>
 <div className="dashboard"><div className="stack home-tasks">
 <section className="panel stack"><div className="row"><h2 className="grow">今日任务</h2><span className="muted">完成 {done} / {t} 题</span></div>
 {['review','math','english'].map((id,k)=>{
 const list=s.tasks.filter(i=>i.kind==='review'?id==='review':lesson(s,i.question).subject===id)
 if(!list.length)return null
 const Icon=[RefreshCw,Calculator,Languages][k],next=list.find(i=>!i.done),n=list.filter(i=>i.done).length
 return <button key={id} className="task" onClick={()=>start(play,list)}><span className={'tile '+id}><Icon/></span><div className="grow"><b>{subject[id]} · {next?lesson(s,next.question).title:'已完成'}</b><small>{n} / {list.length} 题　<span>约 {list.reduce((a,i)=>a+(i.done?0:i.question.minutes),0)} 分钟</span></small></div>{next?<ChevronRight/>:<CheckCircle2/>}</button>
 })}
 {!t&&<p>暂无安排，去课程中自由练习吧。</p>}
 </section>
 <Challenges s={s} act={act} play={play}/>
 </div>
 <div className="stack home-stats"><section className="panel study-time">
 <h2>学习时长</h2>
 <div className="ring" style={{'--pct':Math.min(100,seconds*100/(s.target*60||1))+'%'}}><b>{Math.floor(seconds/60)}/{s.target}<small>分钟</small></b></div>
 </section>
 <Rank s={s} go={go}/>
 {upcoming>0&&<button onClick={()=>go('exams')}><ClipboardList/>考试中心 · {upcoming} 场待完成<ChevronRight/></button>}
 </div></div></div>
}
function Course({s,page,free,selection,setSelection,act,play}){
 const ls=s.lessons.filter(l=>l.subject===page)
 const qs=l=>s.questions.filter(q=>q.lessonId===l.id)
 const props={s,selection,act,play,free,ls,qs}
 if(page==='english')return <EnglishMap {...props} setSelection={setSelection}/>
 return <MathPath {...props} units={[...new Set(ls.map(l=>l.unit))]}/>
}
function ReviewReader({title,q,children,close}){
 const ref=useRef(null)
 useEffect(()=>{
   const el=ref.current
   el.showModal()
   return ()=>el.close()
 },[])
 return <dialog ref={ref} className="review-reader" aria-label="错题详解" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
   <div>
    <header><b>{title}</b><button aria-label="关闭详解" onClick={close}><X size={21}/></button></header>
    <div className="review-reading" tabIndex={0}>
     <h3><Rich text={q.prompt}/></h3>
     {children}
    </div>
   </div>
 </dialog>
}
function MistakeCard({i,l,status,date,free}){
 const [back,flip]=useState(false)
 const frontButton=useRef(null),returnButton=useRef(null),body=useRef(null)
 const q=i.question
 const [long,setLong]=useState(false),[reading,open]=useState(false)
 const expand=useRef(null)
 useEffect(()=>{
   if(!back)return
   const el=body.current
   const measure=()=>setLong(el.scrollHeight>el.clientHeight+1)
   const observer=new ResizeObserver(measure)
   observer.observe(el)
   observer.observe(el.firstElementChild)
   measure()
   return ()=>observer.disconnect()
 },[back])
 function read(){
   if(!long||window.getSelection()?.toString())return
   expand.current?.focus({preventScroll:true})
   open(true)
 }
 const details=<>
     <p><b>我的作答</b>　{q.type==='speaking'?<audio controls src={i.attempts.at(-1).answer}/>:i.attempts.map(a=>answerText(q,a.answer)).join(' → ')}</p>
     {i.done&&!i.pending&&<>
       {q.parts?<Parts q={q} item={i}/>:<p><b>参考答案</b>　<Rich text={answerText(q,q.answer)}/></p>}
       {l.subject==='math'?<Guide q={q}/>:<Rich text={q.explanation}/>}
     </>}
     {i.comment&&<p>{i.comment}</p>}
 </>
 function turn(value){
   flip(value)
   requestAnimationFrame(()=>{
     if(value&&body.current)body.current.scrollTop=0
     ;(value?returnButton:frontButton).current?.focus({preventScroll:true})
   })
 }
 return <article className="review-card" data-back={back} onKeyDown={e=>{if(back&&!reading&&e.key==='Escape')turn(false)}}>
  <div className="review-turn">
   <section className="review-front" inert={back}>
    <div className="review-caption"><b>{l.title}</b>
     <button ref={frontButton} aria-label={status+'，查看错题解析'} onClick={()=>turn(true)}>{status}</button>
    </div>
    <div className="review-prompt" tabIndex={0}><Rich text={q.prompt}/></div>
    <small>{subject[l.subject]} · {q.level} 星　{date}</small>
   </section>
   <section className="review-back" inert={!back}>
    <div className="review-caption"><b>{l.title}</b>{long&&<button ref={expand} className="review-expand" aria-label="放大解析" onClick={read}><Maximize2 size={17}/></button>}<button ref={returnButton} onClick={()=>turn(false)}>看题目</button></div>
    <div ref={body} className="review-detail" tabIndex={0} aria-label="错题解析" data-long={long} onClick={e=>{if(!e.target.closest('audio,button,a'))read()}} onKeyDown={e=>{if(e.target===body.current&&e.key==='Enter')read()}}>
     <div className="review-copy">{details}</div>
    </div>
    <button className="review-retry" onClick={()=>free([q])}>重新练习 · 不计分</button>
   </section>
  </div>
  {reading&&<ReviewReader title={l.title} q={q} close={()=>open(false)}>{details}</ReviewReader>}
 </article>
}
function Review({s,free,play,tab:section,setTab,reviewFilters}){
 const names=['mistakes','due'],tab=Math.max(0,names.indexOf(section)),set=i=>setTab(names[i])
 const saved=reviewFilters.current
 const [search,filter]=useState(saved.search||''),[level,setLevel]=useState(saved.level||0),[sub,subjectFilter]=useState(saved.sub||'')
 useEffect(()=>{reviewFilters.current={search,level,sub}},[search,level,sub,reviewFilters])
 const [limit,show]=useState(18)
 useEffect(()=>show(18),[tab,level,sub,search])
 const time=i=>i.attempts.at(-1).at
 const all=items(s).filter(i=>i.attempts.length&&!i.pending).sort((a,b)=>time(b)-time(a))
 const byId=new Map(s.reviews.map(r=>[r.questionId,r]))
 const latest=new Map(),wrong=new Map()
 for(const i of all){
   const id=i.question.id
   if(!latest.has(id))latest.set(id,i)
   if(!wrong.has(id)&&i.attempts.some(a=>a.correct===false))wrong.set(id,i)
 }
 const matches=q=>{
   const l=lesson(s,q)
   return (!sub||l.subject===sub)&&(!level||q.level===level)&&(q.prompt+l.title+l.unit).toLowerCase().includes(search.trim().toLowerCase())
 }
 const rows=[...wrong.values()].filter(i=>matches(i.question))
 const due=s.tasks.filter(i=>i.kind==='review'&&!i.done&&matches(i.question))
 const todays=new Set(s.tasks.filter(i=>i.kind==='review').map(i=>i.question.id))
 const schedule=new Map()
 if(tab===1){
   for(const r of [...s.reviews].sort((a,b)=>a.due.localeCompare(b.due))){
     const i=latest.get(r.questionId)
     if(!i||!matches(i.question)||(r.due<=s.today&&todays.has(r.questionId)))continue
     const day=r.due<=s.today?'待安排':r.due
     if(!schedule.has(day))schedule.set(day,[])
     schedule.get(day).push(i)
   }
 }
 function topics(list){
   const groups=new Map()
   for(const i of list){
     const title=lesson(s,i.question).title
     groups.set(title,(groups.get(title)||0)+1)
   }
   return [...groups].map(([name,count])=><div key={name}><span>{name}</span><b>{count} 题</b></div>)
 }
 return <div className="stack review-space">
 <div className="row review-top"><div className="review-tabs">{['错题本','复习计划'].map((t,i)=><button aria-pressed={tab===i} className={tab===i?'selected':''} key={t} onClick={()=>set(i)}>{t}</button>)}</div>
 </div>
 <div className="row review-filters"><input className="grow" type="search" aria-label="搜索题目或知识点" placeholder="搜索题目或知识点" value={search} onChange={e=>filter(e.target.value)}/><Select aria-label="筛选学科" value={sub} onChange={e=>subjectFilter(e.target.value)}><option value="">全部学科</option><option value="math">数学</option><option value="english">英语</option></Select><Select aria-label="筛选难度" value={level} onChange={e=>setLevel(+e.target.value)}>{[0,1,2,3,4,5].map(n=><option value={n} key={n}>{n?n+' 星':'全部难度'}</option>)}</Select></div>
 <div className="stack review-pane" key={tab}>
 {tab===1?<div className="study-agenda">
   <section className="agenda-now panel">
     <div className="row"><CalendarDays/><h2 className="grow">今日复习</h2>
     {!!due.length&&<button className="primary" onClick={()=>start(play,due)}>开始复习 · {due.length} 题<ArrowRight size={17}/></button>}</div>
     {due.length?topics(due):<p>{search||sub||level?'今天没有匹配的复习任务':'今天没有待完成的复习任务'}</p>}
   </section>
   {[...schedule].map(([date,list])=><details className="panel" key={date}>
     <summary><CalendarDays size={18}/>{date==='待安排'?'后续安排':Number(date.slice(5,7))+' 月 '+Number(date.slice(8))+' 日'}<span className="grow"/>{list.length} 题<ChevronDown size={18}/></summary>
     {date==='待安排'&&<small>已到复习时间，将按每天的题量分批安排。</small>}
     {topics(list)}
   </details>)}
 </div>:<>
 <div className="review-intro"><b>最近一次错答</b><span>{rows.length} 题</span></div>
 <div className="review-cards" key={[tab,sub,level,search].join(':')}>
 {rows.slice(0,limit).map(i=>{
 const q=i.question,l=lesson(s,q),r=byId.get(q.id)
 const status='错 '+(r?.wrong||1)+' 次'
 return <MistakeCard key={i.id} i={i} l={l} status={status} date={when(time(i))} free={free}/>
 })}</div>
 {rows.length>limit&&<button onClick={()=>show(n=>n+18)}>加载更多</button>}
 {!rows.length&&<p className="empty-review">{search||level||sub?'没有匹配的题目':'还没有错题'}</p>}</>}</div></div>
}
export default function Learn(props){
 const {page,s,act,play,msg}=props
 const free=async(qs,kind='free')=>{
 if(!qs.length)return msg('还没有可用题目')
 try{const r=await act('free',{questionIds:qs.map(q=>q.id),kind});play(r);window.scrollTo(0,0)}catch{}
 }
 if(page==='home')return <Home {...props}/>
 if(page==='review')return <Review {...props} free={free}/>
 if(page==='exams')return <div className="stack">
 {!s.exams.length&&<div className="panel">暂时没有试卷，管理员可以在试卷管理中创建。</div>}
 {s.exams.map(e=><div className="panel exam-entry" key={e.id}><div className="exam-info"><ClipboardList/><div className="grow"><h3>{e.title}{e.retake?' · 重考':''}</h3><small>{e.date}　{e.minutes} 分钟　{e.items.length} 题</small></div></div>
 <div className="exam-actions">{e.status==='pending'?'待批改':e.status==='finished'?<><b>+{e.points} 分</b><button onClick={()=>start(play,e.items)}>查看试卷</button><button onClick={async()=>play({examId:(await act('retake',{id:e.id})).id})}>重考 · 不计分</button></>:<button disabled={s.today<e.date} className="primary" onClick={async()=>{if(e.status==='ready'){if(!confirm('考试限时 '+e.minutes+' 分钟，离开页面仍会计时。确定开考？'))return;await act('startExam',{id:e.id})}play({examId:e.id})}}>{e.status==='ready'?'开始考试':'继续考试'}</button>}</div></div>)}</div>
 return <Course key={page} {...props} free={free}/>
}
