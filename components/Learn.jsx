import EnglishMap from './EnglishMap'
import {currentRound,quizSize} from '../lib/rounds.mjs'
import {Guide,Parts} from './MathGuide'
import Select from './Select'
import {useState,useEffect,useRef} from 'react'
import {ArrowRight,ChevronDown,ChevronRight,ChevronLeft,Clock,BookOpen,CalendarDays,Calculator,Languages,RefreshCw,CheckCircle2,GraduationCap,Sparkles,Headphones,Target,ClipboardList,Ellipsis} from 'lucide-react'
import {items,lesson,Bar,Speak,Rich,when} from './common'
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
 <div className="row"><h2 className="grow">数学挑战</h2><Sparkles/></div>
 <div className="challenge-row">{['day','week'].map((key,j)=>{
  const item=rows.find(i=>i.kind===(j?'weeklyChallenge':'dailyChallenge')&&i.period===(j?s.week:s.today))
  return <button key={key} disabled={busy} onClick={()=>open(key)}><b>{j?'每周压轴':'每日一题'}</b><span>{item?.done?'查看解析 · +'+item.points+' 分':item?'继续挑战':'开始挑战 →'}</span></button>
 })}</div>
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
 <div className="dashboard"><div className="stack">
 <section className="panel stack"><div className="row"><h2 className="grow">今日任务</h2><span className="muted">完成 {done} / {t} 题</span></div>
 <Bar v={t?done*100/t:0}/>
 {['review','math','english'].map((id,k)=>{
 const list=s.tasks.filter(i=>i.kind==='review'?id==='review':lesson(s,i.question).subject===id)
 if(!list.length)return null
 const Icon=[RefreshCw,Calculator,Languages][k],next=list.find(i=>!i.done),n=list.filter(i=>i.done).length
 return <button key={id} className="task" onClick={()=>start(play,list)}><span className={'tile '+id}><Icon/></span><div className="grow"><b>{subject[id]} · {next?lesson(s,next.question).title:'已完成'}</b><small>{n} / {list.length} 题　约 {list.reduce((a,i)=>a+(i.done?0:i.question.minutes),0)} 分钟</small></div>{next?<ChevronRight/>:<CheckCircle2/>}</button>
 })}
 {!t&&<p>暂无安排，去课程中自由练习吧。</p>}
 </section>
 <Challenges s={s} act={act} play={play}/>
 </div>
 <div className="stack"><section className="panel stack"><div className="row"><h2 className="grow">学习时长</h2><Clock/></div>
 <div className="row"><div className="ring" style={{'--pct':Math.min(100,seconds*100/(s.target*60||1))+'%'}}><b>{Math.floor(seconds/60)}<small>分钟</small></b></div>
 <div className="grow"><b>目标 {s.target} 分钟</b><small>今日获得 {s.wallet.ledger.filter(l=>l.earn&&new Date(l.at+28800000).toISOString().slice(0,10)===s.today).reduce((a,l)=>a+l.delta,0)} 分</small></div></div></section>
 <Rank s={s} go={go}/>
 {upcoming>0&&<button onClick={()=>go('exams')}><ClipboardList/>考试中心 · {upcoming} 场待完成<ChevronRight/></button>}
 </div></div></div>
}
function Words({s,prefs,index=0,set}){
 const [show,flip]=useState(false)
 const w=s.words[index]
 if(!w)return <p>暂无单词</p>
 const next=n=>{set((index+n+s.words.length)%s.words.length);flip(false)}
 return <div className="panel stack"><div className="row word-turn"><button onClick={()=>next(-1)}><ChevronLeft/>上一个</button><b className="grow">{index+1} / {s.words.length}</b><button onClick={()=>next(1)}>下一个<ChevronRight/></button></div>
 <div className="word" key={index}><h1>{w.word}</h1><p>{w.ipa}</p><Speak text={w.word} prefs={prefs}/></div>
 <button onClick={()=>flip(!show)}>{show?'隐藏释义':'看看意思'}</button>
 {show&&<><h2>{w.meaning}</h2><p>{w.forms}</p><b>常用搭配　{w.phrase}</b><p>{w.example}</p><Speak prefs={prefs} text={w.example} label="朗读例句"/></>}
 </div>
}
function Course({s,page,prefs,free,selection,setSelection,act,play,go,tab,setTab}){
 const l=s.lessons.find(x=>x.subject===page&&x.id===selection.lessonId)
 const select=value=>setSelection(prev=>({...prev,lessonId:value?.id}))
 const mode=tab||'course',change=setTab,[opening,setOpening]=useState(false)
 async function openRound(mode,restart){
   if(opening)return
   setOpening(true)
   try{
     const result=await act('free',{mode,lessonId:l.id,restart})
     play(result);window.scrollTo(0,0)
   }catch{}finally{setOpening(false)}
 }
 const eng=page==='english',ls=s.lessons.filter(i=>i.subject===page),units=[...new Set(ls.map(i=>i.unit))]
 const unit=Math.max(0,units.indexOf(selection[page]))
 const setUnit=i=>setSelection(prev=>({...prev,[page]:units[i]}))
 const qs=l=>s.questions.filter(q=>q.lessonId===l.id)
 const diag=ls.map(l=>qs(l).find(q=>!['speaking','steps','translation','writing'].includes(q.type))).filter(Boolean)
 const tests=s.history.filter(i=>i.kind==='diagnostic'&&i.done)
 const selectedUnit=useRef(),extra=useRef()
 useEffect(()=>{
   const row=selectedUnit.current
   if(row)row.parentElement.scrollTop=Math.max(0,row.offsetTop-row.parentElement.offsetTop-10)
 },[unit,l?.id,mode])
 useEffect(()=>{
   const close=e=>{if(extra.current&&(e.key==='Escape'||e.type==='pointerdown'&&!extra.current.contains(e.target)))extra.current.open=false}
   document.addEventListener('pointerdown',close);document.addEventListener('keydown',close)
   return ()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',close)}
 },[])
 if(eng&&mode==='course')return <EnglishMap {...{s,prefs,selection,setSelection,act,play,free,diag,ls,qs,change}}/>
 if(l)return <div className="stack"><div><button onClick={()=>select(null)}><ChevronLeft/>返回目录</button></div><section className="panel stack lesson-page">
 <small>{l.unit} {l.page&&' · 教材第 '+l.page+' 页'}</small><h1>{l.title}</h1><p><Rich text={l.note}/></p>
 <div className="note"><h3>看个例子</h3><Rich text={l.example}/></div>
 {eng&&<Speak prefs={prefs} text={(l.example||'').replace(/[^a-zA-Z .!?’,']/g,' ')} label="朗读英文"/>}
 <p><b>容易出错的地方　</b><Rich text={l.pitfall}/></p>
 <div className="lesson-actions">{['practice','quiz'].map(mode=>{
 const quiz=mode==='quiz',questions=qs(l),round=currentRound(s.history,questions,mode)
 const total=quiz?round.length||Math.min(quizSize,questions.length):questions.length
 const done=round.filter(i=>i.done).length
 const finished=total>0&&done===total
 return <div className="lesson-mode" key={mode}>
 <button disabled={!total||opening} onClick={()=>openRound(mode)} className={!quiz?'primary':''}>
 {quiz?<Target/>:<BookOpen/>}{quiz?'知识点测试':'专项练习'} · {finished?'查看结果':round.length?done+'/'+total:total+' 题'}</button>
 {finished?<button className="link" disabled={opening} onClick={()=>openRound(mode,round[0].round)}>{quiz?'重新测试':'再练一轮'}</button>:<small>{quiz?'抽题独立作答 · 每题一次':'全课练习 · 可用提示'}</small>}
 </div>
 })}</div>
 <small>同一题首次答对得分，换入口不重复计分。</small>
 </section></div>
 return <div className="stack">
 <div className="course-heading"><h1>{eng?'英语基础课':'五年级数学 · 上册'}</h1>
 <div className="course-actions">
 {eng&&<button onClick={()=>change(mode==='words'?'course':'words')}><Headphones/>{mode==='words'?'返回课程':'单词卡'}</button>}
 {!eng&&mode==='course'&&<button className="unit-test" onClick={()=>free(ls.filter(l=>l.unit===units[unit]).flatMap(qs).sort(()=>Math.random()-.5).slice(0,12),'test')}><Target/>单元自测</button>}
 {eng?<details ref={extra} className="course-more">
   <summary aria-label="更多练习" title="更多练习"><Ellipsis/></summary>
   <div className="panel stack">
     <button onClick={()=>free(diag,'diagnostic')}>起点测评</button>
     <button onClick={()=>free(ls.flatMap(qs).sort(()=>Math.random()-.5).slice(0,10))}>自由练习 · 不计分</button>
   </div>
 </details>:<button onClick={()=>free(ls.flatMap(qs).sort(()=>Math.random()-.5).slice(0,10))}>自由练习 · 不计分</button>}
 </div></div>
 {mode==='words'?<Words s={s} prefs={prefs} index={selection.word} set={word=>setSelection(prev=>({...prev,word}),true)}/>:<>
 <div className="catalog"><div className="stack units">{units.map((name,i)=><button key={name} ref={unit===i?selectedUnit:null} aria-pressed={unit===i} className={unit===i?'selected':''} onClick={()=>setUnit(i)}>{String(i+1).padStart(2,'0')}　{name}{tests.findLast(t=>lesson(s,t.question).unit===name)?.correct&&<CheckCircle2/>}</button>)}</div>
 <section key={units[unit]} className="panel stack unit-lessons">
 <div className="row unitTitle"><h2 className="grow">{units[unit]}</h2>
 <Select className="unitSelect" aria-label={eng?'切换英语模块':'切换数学单元'} value={unit} onChange={e=>setUnit(+e.target.value)}>{units.map((u,i)=><option key={u} value={i}>{String(i+1).padStart(2,'0')}　{u}</option>)}</Select>
 </div>
 {ls.filter(l=>l.unit===units[unit]).map(l=><button key={l.id} className="task" onClick={()=>{select(l);window.scrollTo(0,0)}}><span className={'tile '+page}><GraduationCap/></span><span className="grow"><b>{l.title}</b><small>{qs(l).length} 题{s.mastery[l.id]==null?'':' · 掌握度 '+s.mastery[l.id]+'%'} {tests.findLast(t=>t.question.lessonId===l.id)?.correct?' · 测评通过':''}</small></span><ChevronRight/></button>)}
 {eng&&<div className="note"><b>本课要点</b><p>{ls.find(l=>l.unit===units[unit])?.note}</p></div>}
 </section></div></>}
 </div>
}
function Review({s,free,play,tab:section,setTab}){
 const names=['mistakes','due'],tab=Math.max(0,names.indexOf(section)),set=i=>setTab(names[i])
 const [search,filter]=useState(''),[level,setLevel]=useState(0),[sub,subjectFilter]=useState('')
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
 <div className="row review-filters"><input className="grow" placeholder="搜索题目或知识点" value={search} onChange={e=>filter(e.target.value)}/><Select aria-label="筛选学科" value={sub} onChange={e=>subjectFilter(e.target.value)}><option value="">全部学科</option><option value="math">数学</option><option value="english">英语</option></Select><Select aria-label="筛选难度" value={level} onChange={e=>setLevel(+e.target.value)}>{[0,1,2,3,4,5].map(n=><option value={n} key={n}>{n?n+' 星':'全部难度'}</option>)}</Select></div>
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
 return <details className="review-card" key={i.id}><summary>
 <span className="review-caption"><b>{l.title}</b><em data-warm="true">{status}</em></span>
 <span className="review-prompt"><Rich text={q.prompt}/></span>
 <span className="review-caption"><small>{subject[l.subject]} · {q.level} 星　{when(time(i))}</small><ChevronDown size={18}/></span></summary>
 <div className="review-detail">
 {i.done&&l.subject==='math'&&!q.parts&&<p>参考答案　<Rich text={q.answer}/></p>}{q.parts?<Parts q={q} item={i}/>:<p>我的作答　{q.type==="speaking"?<audio controls src={i.attempts.at(-1).answer}/>:i.attempts.map(a=>a.answer).join(' → ')}</p>}{i.done&&l.subject==='math'?<Guide q={q}/>:i.done&&<p>参考答案　<Rich text={q.answer}/>　<Rich text={q.explanation}/></p>}<p>{i.comment}</p><button onClick={()=>free([q])}>重新练习 · 不计分</button></div></details>
 })}</div>
 {rows.length>limit&&<button onClick={()=>show(n=>n+18)}>加载更多</button>}
 {!rows.length&&<p className="empty-review">{search||level||sub?'没有匹配的题目':'还没有错题'}</p>}</>}</div>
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
 {s.exams.map(e=><div className="row panel" key={e.id}><ClipboardList/><div className="grow"><h3>{e.title}{e.retake?' · 重考':''}</h3><small>{e.date}　{e.minutes} 分钟　{e.items.length} 题</small></div>
 {e.status==='pending'?'待批改':e.status==='finished'?<><b>+{e.points} 分</b><button onClick={()=>start(play,e.items)}>查看试卷</button><button onClick={async()=>play({examId:(await act('retake',{id:e.id})).id})}>重考 · 不计分</button></>:<button disabled={s.today<e.date} className="primary" onClick={async()=>{if(e.status==='ready'){if(!confirm('考试限时 '+e.minutes+' 分钟，离开页面仍会计时。确定开考？'))return;await act('startExam',{id:e.id})}play({examId:e.id})}}>{e.status==='ready'?'开始考试':'继续考试'}</button>}</div>)}</div>
 return <Course key={page} {...props} free={free}/>
}
