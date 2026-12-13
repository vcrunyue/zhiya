'use client'
import {Parts} from './MathGuide'
import Select from './Select'
import { useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, ChevronRight, CircleCheck, Clock3, Coins, Plus, Target, Trash2, Shuffle } from 'lucide-react'
import { Bar, BarChart, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts'
import { Blank, Box, Field, Pages, Preview, Modal, Tabs, Stat, pct, duration, dateLabel, useCatalog } from './ParentCommon'
import { subjects, kindLabels } from './ParentTools.mjs'

const shift=(date,days)=>new Date(Date.parse(date)+days*86400000).toISOString().slice(0,10)
const weekday=date=>(new Date(date).getUTCDay()+6)%7
const last=i=>i.attempts.at(-1)?.at||0
const allItems=db=>[...db.tasks,...db.history,...db.exams.flatMap(e=>e.items.map(i=>({...i,paper:e.title})))]
  .map(i=>last(i)?{...i,date:new Date(last(i)+28800000).toISOString().slice(0,10)}:i)
  .sort((a,b)=>last(b)-last(a))
const first=i=>i.attempts[0]?.correct
const summary=(rows)=>{
  const marks=rows.filter(i=>i.done&&!i.pending), started=rows.filter(i=>i.attempts.length&&!i.pending)
  return {
    done:rows.filter(i=>i.done).length,
    score:rows.reduce((sum,i)=>sum+(i.points||0),0),
    seconds:rows.reduce((sum,i)=>sum+i.seconds,0),
    first:pct(started.filter(first).length,started.length),
    final:pct(marks.filter(i=>i.correct).length,marks.length),
    hints:started.filter(i=>i.hints.length).length
  }
}
const lessonOf=(db,i)=>db.lessons.find(l=>l.id===i.question.lessonId)
const verdict=i=>i.pending?'待批改':!i.done?(i.attempts.length?'重试中':'未提交'):i.correct?'正确':'错误'

function Details({db,item:i}){
  return <div className="p-stack">
    <div className="p-row p-split">
      <small>{i.paper||kindLabels[i.kind]} · {lessonOf(db,i)?.title}</small>
      <small>{i.date} · {duration(i.seconds)} · {i.points} 分</small>
    </div>
    <Preview q={i.question}/>
    {i.hints.length>0&&<div>使用过的提示<div className="p-sub">{i.hints.join(' / ')}</div></div>}
    {i.attempts.map((a,n)=><div className="p-stack p-tight" key={n}>
      <strong>第 {n+1} 次作答 · {dateLabel(a.at)}</strong>
      {i.question.parts?<Parts q={i.question} item={i}/>:i.question.type==='speaking'&&/^\/api\?media=/.test(a.answer)?<audio controls src={a.answer}/>:<div className="p-text">{a.answer||'未作答'}</div>}
      <span className={a.correct?'p-ok':'p-bad'}>{a.correct===null?'待批改':a.correct?'正确':'错误'}</span>
    </div>)}
    {i.sketch&&<Sketch value={i.sketch}/>}
    {i.grader&&<div className="p-sub">由 {i.grader} 批改 · {dateLabel(i.gradedAt)}<div>{i.comment}</div></div>}
  </div>
}
function Sketch({value}){
  try{
    return <details><summary>查看草稿纸</summary>
      <svg viewBox="0 0 800 700" style={{width:'100%',background:'#fff'}}>
        {JSON.parse(value).map((s,i)=><polyline key={i} points={s.points.map(p=>p.join(',')).join(' ')} fill="none" stroke={/^#[0-9a-f]{3,8}$/i.test(s.color)?s.color:'#333'} strokeWidth={s.width} strokeLinecap="round"/>)}
      </svg>
    </details>
  }catch{return <small>暂时无法显示草稿。</small>}
}
function Records({db,items,grade}){
  const [show,set]=useState(null),[comment,note]=useState(''),[error,warn]=useState(''),[saving,busy]=useState(false)
  const mark=async correct=>{
    busy(true)
    try{
      await grade('grade',{id:show.id,correct,comment})
      set(null)
    }catch(e){warn(e.message)}finally{busy(false)}
  }
  return <>
    <Pages rows={items} empty={grade?'所有作业已批改':'这段时间还没有答题记录'}>{i=>
      <div key={i.id} className="p-row p-item">
        <div className="p-grow">
          <h4>{i.question.prompt}</h4>
          <small>{i.paper||kindLabels[i.kind]} · {lessonOf(db,i)?.title} · {dateLabel(last(i))}</small>
          <div><small>{duration(i.seconds)} · {i.attempts.length} 次作答 · {i.hints.length} 次提示 · {i.points} 分</small></div>
        </div>
        <span className={'p-tag '+(i.correct?'p-ok':i.pending?'':'p-bad')}>{verdict(i)}</span>
        <button onClick={()=>{set(i);note('');warn('')}}>{grade?'批改':'详情'}</button>
      </div>
    }</Pages>
    {show&&<Modal title={grade?'批改作业':'答题详情'} close={()=>set(null)}>
      <Details db={db} item={show}/>
      {grade&&<>
        <Field title="点评（选填）"><textarea maxLength={2000} placeholder="说说哪里做得好，哪一步还可以改进" value={comment} onChange={e=>note(e.target.value)}/></Field>
        {error&&<p className="p-bad">{error}</p>}
        <div className="p-duo"><button disabled={saving} onClick={()=>mark(false)}>需要订正</button><button disabled={saving} className="p-main" onClick={()=>mark(true)}>判为正确</button></div>
      </>}
    </Modal>}
  </>
}
export function Grading({state:db,act}){
  const [filter,select]=useState('pending')
  const rows=allItems(db).filter(i=>filter==='pending'?i.pending:i.grader)
  return <Box title={'作业批改 · '+rows.length} action={<Tabs value={filter} items={{pending:'待批改',graded:'已批改'}} onChange={select}/>}>
    <small>主观题批完后统一结算。</small>
    <Records key={filter} db={db} items={rows} grade={filter==='pending'?act:null}/>
  </Box>
}

function Calendar({db,days,day,select}){
  const month=day.slice(0,7),firstDate=month+'-01'
  const next=shift(firstDate,32).slice(0,7)+'-01'
  const length=+shift(next,-1).slice(8)
  return <div className="p-stack p-tight">
    <div className="p-row p-split"><button aria-label="上月" onClick={()=>select(shift(firstDate,-1))}><ArrowLeft size={16}/></button>
      <strong>{month.replace('-',' 年 ')} 月</strong>
      <button aria-label="下月" disabled={next>db.today} onClick={()=>select(next)}><ArrowRight size={16}/></button></div>
    <div className="p-cal">
      {Array.from('一二三四五六日').map(k=><small key={k}>{k}</small>)}
      {Array.from({length:weekday(firstDate)},(_,i)=><span key={'b'+i}/>)}
      {Array.from({length},(_,i)=>{
        const date=shift(firstDate,i)
        return <button key={date} disabled={date>db.today} aria-pressed={day===date} data-count={days.has(date)} onClick={()=>select(date)}>{i+1}</button>
      })}
    </div>

  </div>
}
export function History({state:db}){
  const [day,select]=useState(db.today),[result,set]=useState('all'),[subject,filter]=useState('all')
  const items=allItems(db).filter(i=>i.attempts.length),days=new Set(items.map(i=>i.date))
  const [full,range]=useState(false)
  const rows=items.filter(i=>(full||i.date===day)&&(subject==='all'||lessonOf(db,i)?.subject===subject)&&
    (result==='all'||(result==='miss'?first(i)===false:result==='hint'?i.hints.length:i.pending)))
  const stats=summary(rows)
  return <div className="p-aside p-history">
    <Box title={full?'全部日期':day} action={<button className="p-plain" onClick={()=>range(!full)}><CalendarDays size={16}/>{full?'按日期查看':'查看全部'}</button>}>
      <div className="p-row p-split">
        <Tabs items={{all:'全部',...subjects}} value={subject} onChange={filter}/>
        <Select aria-label="筛选答题记录" value={result} onChange={e=>set(e.target.value)}>
          <option value="all">全部记录</option><option value="miss">首次答错</option><option value="hint">用过提示</option><option value="pending">待批改</option>
        </Select>
      </div>
      <small>共 {rows.length} 题 · 首答正确率 {stats.first} · 最终正确率 {stats.final}</small>
      <Records key={day+result+subject+full} db={db} items={rows}/>
    </Box>
    <div className="p-stack">
      <Box title="学习日历" action={<button className="p-plain" onClick={()=>{select(db.today);range(false)}}>今天</button>}>
        <Calendar db={db} days={days} day={day} select={date=>{select(date);range(false)}}/>
      </Box>
    </div>
  </div>
}

function Mastery({db}){
  const [subject,select]=useState('math')
  const units=new Map()
  for(const l of db.lessons.filter(l=>l.subject===subject&&!l.hidden)){
    if(!units.has(l.unit))units.set(l.unit,[])
    units.get(l.unit).push(l)
  }
  const levels=db.mastery
  return <Box title="知识掌握" action={<Tabs items={subjects} value={subject} onChange={select}/>}>

    <Pages key={subject} rows={[...units]} size={9}>{([unit,ls])=>{
      const done=ls.filter(l=>levels[l.id]!==undefined)
      const n=done.length?Math.round(done.reduce((s,l)=>s+levels[l.id],0)/done.length):0
      return <details key={unit} className="p-item">
        <summary>{unit}　<small>{done.length?'已学 '+done.length+'/'+ls.length+' · '+n+'%':'未学习'}</small></summary>
        <div className="p-stack p-tight p-sub">{ls.map(l=><div key={l.id} className="p-row p-split">
          <span>{l.title}</span><small>{levels[l.id]===undefined?'待学习':(levels[l.id]>=90?'稳定掌握':levels[l.id]>=80?'熟练运用':levels[l.id]>=60?'基本理解':levels[l.id]>=40?'学习中':'需加强')+' · '+levels[l.id]+'%'}</small>
        </div>)}</div>
      </details>
    }}</Pages>
  </Box>
}

function Breakdown({items}){
  const [choice,set]=useState('level')
  const groups=choice==='level'?['1 星','2 星','3 星','4 星','5 星']:Object.values(kindLabels)
  return <Box title="作答分析" action={<Tabs items={{level:'按难度',kind:'按任务'}} value={choice} onChange={set}/>}>
    <div className="p-list">
      {groups.map(name=>{
        const group=items.filter(i=>i.attempts.length&&(choice==='level'?i.question.level+' 星':kindLabels[i.kind])===name)
        const s=summary(group)
        return <div key={name} className="p-item p-stack p-tight">
          <div className="p-row p-split">
            <strong>{name}</strong>
            <small>{group.length} 题 · 首答正确率 {s.first}</small>
          </div>
          {!!group.length&&<>
            <progress value={parseInt(s.first)||0} max="100"/>
            <small>平均用时 {duration(s.seconds/group.length)} · 使用提示 {s.hints} 题 · 获得 {s.score} 分</small>
          </>}
        </div>
      })}
    </div>
  </Box>
}

export function Overview({state:db,go}){
  const [period,select]=useState('day'),[date,setDate]=useState(db.today)
  const day=period==='day'?db.today:date
  const start=period==='week'?shift(day,-weekday(day)):period==='month'?day.slice(0,7)+'-01':day
  const nextMonth=shift(start,32).slice(0,7)+'-01'
  const end=period==='week'?shift(start,6):period==='month'?shift(nextMonth,-1):day
  const totalDays=period==='week'?7:period==='day'?1:+end.slice(-2)
  const all=allItems(db),items=all.filter(i=>i.date>=start&&i.date<=end)
  const stats=summary(items),done=db.tasks.filter(i=>i.done).length
  const lastAt=all.find(last)
  const pending=all.filter(i=>i.pending).length
  const days=Array.from({length:totalDays},(_,i)=>shift(start,i))
  const trend=(totalDays===1?Array.from({length:7},(_,i)=>shift(db.today,i-6)):days).map(d=>{
    const entries=all.filter(i=>i.date===d&&i.done)
    return {name:d.slice(5).replace('-','/'),数学:entries.filter(i=>lessonOf(db,i)?.subject==='math').length,英语:entries.filter(i=>lessonOf(db,i)?.subject==='english').length}
  })
  const weak=new Map()
  for(const i of items.filter(i=>first(i)===false)){
    const l=lessonOf(db,i)
    if(l)weak.set(l.title,(weak.get(l.title)||0)+1)
  }
  const weakList=[...weak].sort((a,b)=>b[1]-a[1]).slice(0,5)
  const correctAfterRetry=items.filter(i=>i.correct&&first(i)===false).length
  const exams=db.exams.filter(e=>e.status==='finished'&&e.items.some(i=>i.date>=start&&i.date<=end))
  const due=db.reviews.filter(r=>r.due<=db.today).length
  return <div className="p-stack">
    <div className="p-row p-split">
      <Tabs items={{day:'今日',week:'学习周报',month:'学习月报'}} value={period} onChange={k=>{setDate(db.today);select(k)}}/>
      {period!=='day'&&<div className="p-row">
        <button aria-label="上一期" onClick={()=>setDate(shift(start,-1))}><ArrowLeft size={15}/></button>
        <strong>{start} 至 {end.slice(5)}</strong>
        <button aria-label="下一期" disabled={end>=db.today} onClick={()=>setDate(shift(end,1))}><ArrowRight size={15}/></button>
      </div>}

    </div>
    <div className="p-metrics">
      <Stat label="已完成" icon={CircleCheck} value={stats.done+' 题'} caption={'共获 '+stats.score+' 积分'}/>
      <Stat label="有效学习" icon={Clock3} value={stats.seconds>59?Math.floor(stats.seconds/60)+' 分钟':stats.seconds+' 秒'} caption={'学习 '+new Set(items.filter(last).map(i=>i.date)).size+' 天'}/>
      <Stat label="首次正确率" icon={Target} value={stats.first} caption={'最终正确率 '+stats.final}/>
      <Stat label="可用积分" icon={Coins} value={db.wallet.balance} caption={'可兑换 '+Math.floor(db.wallet.balance/db.rules.rate)+' 分钟'}/>
    </div>
    {period!=='day'&&<Box title={period==='week'?'本周小结':'本月小结'}>
      {stats.done?<p>完成 {stats.done} 题，参加 {exams.length} 次已结算考试。{correctAfterRetry?'其中 '+correctAfterRetry+' 题在重试后答对了。':''}
        {weakList.length?'建议优先复习「'+weakList[0][0]+'」，本期首答出错 '+weakList[0][1]+' 次。':stats.first==='—'?'题目仍待批改。':'本期已批改的题目都一次答对了，可以尝试进阶练习。'}
      </p>:<small>本期还没有完成的题目。</small>}
      {exams.map(e=><div key={e.id} className="p-row p-split"><span>{e.title}{e.retake?' · 重考':''}</span>
        <small>{e.items[0]?.date} · 正确率 {summary(e.items).final} · {e.points} 分</small>
      </div>)}
    </Box>}
    <div className="p-aside">
      <Box title={period==='day'?'近七日完成题数':'每日完成题数'} action={<small><span style={{color:'var(--accent)'}}>● 数学</span>　<span className="p-ok">● 英语</span></small>}>
        {!trend.some(d=>d.数学||d.英语)?<small>暂无答题记录</small>:<>
        <div style={{height:185,minWidth:0}}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={trend} barSize={period==='month'?9:21} margin={{left:0,right:4,top:8,bottom:0}}>
              <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} tick={{fill:'var(--muted)'}}/>
              <YAxis width={28} tickLine={false} axisLine={false} allowDecimals={false} fontSize={11} tick={{fill:'var(--muted)'}}/>
              <Tooltip cursor={{fill:'var(--soft)'}} contentStyle={{background:'var(--card)',border:'1px solid var(--line)',borderRadius:12}}/>
              <Bar stackId="count" dataKey="数学" fill="var(--accent)" isAnimationActive={false}/>
              <Bar stackId="count" dataKey="英语" fill="var(--green)" radius={[5,5,0,0]} isAnimationActive={false}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
        {Object.entries(subjects).map(([k,v])=>{
          const s=summary(items.filter(i=>lessonOf(db,i)?.subject===k))
          return <div key={k} className="p-row p-split"><strong>{v}</strong><small>{s.done} 题 · {duration(s.seconds)} · 首答 {s.first}</small></div>
        })}</>}
      </Box>
      <Box title="今日任务" action={<button className="p-plain" onClick={()=>go('plans')}>调整计划<ChevronRight size={16}/></button>}>
        <div className="p-row p-split"><strong>{done} / {db.tasks.length} 题</strong><small>目标 {db.target} 分钟</small></div>
        <progress max={db.tasks.length||1} value={done}/>
        {db.plan.dates[db.today]?.goal&&<p>{db.plan.dates[db.today].goal}</p>}
        {lastAt&&<small>最近答题　{dateLabel(last(lastAt))}</small>}
        <details><summary>今日明细</summary><div className="p-overflow p-list">
          {db.tasks.map(i=><div className="p-item p-row p-split" key={i.id}>
            <span className="p-grow">{i.question.prompt}</span><small>{verdict(i)}</small>
          </div>)}
        </div></details>
        <button onClick={()=>go('grading')} className={pending?'p-main':''}>待批改作业 · {pending} 题</button>
        <button onClick={()=>go('wallet')}>待处理兑换 · {db.wallet.requests.filter(x=>x.status==='pending').length} 笔</button>
      </Box>
    </div>
    <div className="p-duo">
      <div className="p-stack">
        <Mastery db={db}/>
        <Breakdown items={items}/>
      </div>
      <div className="p-stack">
        <Box title="需要巩固" action={<button className="p-plain" onClick={()=>go('history')}>答题记录<ChevronRight size={16}/></button>}>
          {weakList.length?weakList.map(([l,n])=><div key={l} className="p-row p-split"><span>{l}</span><small>首答出错 {n} 次</small></div>):<Blank>这段时间还没有首答错误</Blank>}

        </Box>
        <Box title="复习安排" action={<small>已到期 {due} 题</small>}>
          <Pages rows={db.reviews.slice().sort((a,b)=>a.due.localeCompare(b.due))} size={5} empty="完成任务后自动生成复习安排">
            {r=><div className="p-item" key={r.questionId}>
              <small>{r.due} · 累计答错 {r.wrong} 次</small>
              <div>{db.questions.find(q=>q.id===r.questionId)?.prompt}</div>
            </div>}
          </Pages>
        </Box>
      </div>
    </div>
  </div>
}

const paperStatus={ready:'未开考',running:'进行中',pending:'待批改',finished:'已完成'}
function Composer({db,act,close}){
  const cat=useCatalog(db,true)
  const [count,setCount]=useState(10),[error,warn]=useState(''),[busy,lock]=useState(false)
  const [name,rename]=useState('单元测试')
  const [preview,setPreview]=useState(false)
  const map=new Map(db.questions.map(q=>[q.id,q]))
  const selected=cat.ids.map(id=>map.get(id)).filter(Boolean)
  const [partial,setPartial]=useState(false)
  const draw=()=>{
    if(cat.ids.length&&!confirm("重新抽题会替换已选题目，继续吗？"))return
    const pool=cat.visible.slice()
    for(let i=pool.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[pool[i],pool[j]]=[pool[j],pool[i]]
    }
    cat.setIds(pool.slice(0,Math.min(200,Math.max(1,+count))).map(q=>q.id))
    setPreview(true)
    setPartial(+count>pool.length);warn("")
  }
  const submit=async e=>{
    e.preventDefault()
    const fields=new FormData(e.target)
    lock(true)
    try{
      await act('exam',{title:name,date:fields.get('date'),minutes:+fields.get('minutes'),questionIds:cat.ids})
      close()
    }catch(ex){warn(ex.message)}finally{lock(false)}
  }
  return <form className="p-stack" onSubmit={submit}>
    <Box title="组建试卷" action={<button type="button" onClick={close}>返回考试列表</button>}>
      <div className="p-trio">
        <Field title="试卷名称"><input list="paperNames" value={name} onChange={e=>rename(e.target.value)} maxLength={100} required/></Field>
        <datalist id="paperNames">{['单元测试','专项测试','期中模拟','期末模拟','综合模拟'].map(n=><option key={n} value={n}/>)}</datalist>
        <Field title="考试日期"><input name="date" type="date" min={db.today} defaultValue={db.today} required/></Field>
        <Field title="限时（分钟）"><input type="number" name="minutes" min="1" max="300" defaultValue={30} required/></Field>
      </div>
      <small>到时自动交卷，主观题需家长批改。</small>
      {cat.fields}
      <div className="p-row">
        <label className="p-row">抽取<input aria-label="抽取题数" style={{width:80}} type="number" value={count} onChange={e=>setCount(e.target.value)}/>题</label>
        <button type="button" onClick={draw} disabled={!cat.visible.length||!Number.isInteger(+count)||+count<1||+count>200}><Shuffle size={16}/>随机组卷</button>
        <small>{partial&&cat.ids.length===cat.visible.length?"已选全部 "+cat.ids.length+" 道符合条件的题":"随机组卷会替换已选题目。"}</small>
      </div>
      {cat.toolbar}
      <Tabs items={{all:'筛选结果',chosen:'试卷预览'}} value={preview?'chosen':'all'} onChange={k=>setPreview(k==='chosen')}/>
      <Pages rows={preview?selected:cat.visible} key={cat.key+preview} size={7} empty={preview?'先在筛选结果中勾选题目':'没有匹配的已发布题目'}>
        {q=><div className="p-item p-stack p-tight" key={q.id}>
          {cat.row(q)}
          <details><summary>查看答案与解析</summary><Preview q={q}/></details>
        </div>}
      </Pages>
      {!!cat.ids.length&&<div className="p-sticky">
        {error&&<p role="alert" className="p-bad">{error}</p>}
        <div className="p-row p-split">
          <small>{cat.ids.length>200?'最多可选 200 题，请减少选择。':'已选 '+cat.ids.length+' 题'} · 预计 {selected.reduce((s,q)=>s+q.minutes,0)} 分钟 · 最多 {selected.reduce((s,q)=>s+db.rules.stars[q.level-1],0)} 分</small>
          <button disabled={!cat.ids.length||cat.ids.length>200||busy} className="p-main">发布试卷</button>
        </div>
      </div>}
    </Box>
  </form>
}
export function Papers({state:db,act,go}){
  const [compose,set]=useState(false),[show,open]=useState(null)
  if(compose)return <Composer db={db} act={act} close={()=>set(false)}/>
  return <Box title="考试安排" action={<button className="p-main" onClick={()=>set(true)}><Plus size={16}/>新建试卷</button>}>
    <Pages rows={db.exams} empty="可从发布的题库选择考题，或按知识点筛选后随机组卷">
      {e=><div key={e.id} className="p-item p-row">
        <div className="p-grow">
          <h4>{e.title} {e.retake?' · 重考':''} <span className="p-tag">{paperStatus[e.status]}</span></h4>
          <small>{e.date} · {e.items.length} 题 · 限时 {e.minutes} 分钟</small>
          {e.status==='finished'&&<div>正确率 {summary(e.items).final} · 获得 {e.points} 分</div>}
        </div>
        {e.status==='pending'&&<button onClick={()=>go('grading')}>去批改</button>}
        <button onClick={()=>open(e)}>详情</button>
        {e.status==='ready'&&<button aria-label="撤销考试" onClick={()=>{if(confirm('确定撤销这场考试吗？'))act('deleteExam',{id:e.id}).catch(()=>{})}}><Trash2 size={16}/></button>}
      </div>}
    </Pages>
    {show&&<Modal title={show.title} close={()=>open(null)}>
      <small>{show.date} · {paperStatus[show.status]} · 限时 {show.minutes} 分钟</small>
      <Pages rows={show.items}>{i=><details key={i.id} className="p-item">
        <summary>{verdict(i)} · {i.question.prompt}</summary><Details db={db} item={i}/>
      </details>}</Pages>
    </Modal>}
  </Box>
}

