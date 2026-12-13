'use client'
import {useState} from 'react'
import {CalendarPlus, UserPlus, X, User, ChevronRight} from 'lucide-react'
import {Box, Modal, Field, LessonOptions} from './ParentCommon'
import ParentBank from './ParentBank'
import {Overview, History, Grading, Papers} from './ParentStudy'
import './Parent.css'

function Plans({state:db,act,go}){
  const [plan,set]=useState(db.plan), [day,date]=useState(db.today)
  const [message,say]=useState(''),[busy,lock]=useState(false)
  const update=delta=>{set({...plan,...delta});say('')}
  const edit=(d,delta)=>{
    const dates={...plan.dates}
    if(!delta) delete dates[d]
    else dates[d]={...dates[d],...delta}
    update({dates})
  }
  const addDate=()=>{
    if(!day||plan.dates[day])return
    const weekend=[0,6].includes(new Date(day).getUTCDay())
    edit(day,{minutes:weekend?plan.weekend:plan.weekday,goal:''})
  }
  const save=async e=>{
    e.preventDefault();lock(true)
    const dates=Object.fromEntries(Object.entries(plan.dates).map(([d,x])=>[d,{...x,minutes:+x.minutes}]))
    try{
      await act('plan',{...plan,weekday:+plan.weekday,weekend:+plan.weekend,ratio:+plan.ratio,dates})
      say('计划已保存，已开始的任务会保留。')
    }catch(e){say(e.message)}finally{lock(false)}
  }
  return <form className="p-stack" onSubmit={save}>
    <Box title="日常安排" action={<button type="button" className="p-plain" onClick={()=>go('papers')}>安排考试 <ChevronRight size={16}/></button>}>
      <div className="p-duo">{['weekday','weekend'].map((k,i)=><Field title={(i?'周末':'工作日')+'每日时长（分钟）'} key={k}>
        <input type="number" min="0" max="720" required value={plan[k]} onChange={e=>update({[k]:e.target.value})}/>
      </Field>)}</div>
      <div className="p-stack p-tight">
        <div className="p-row p-split"><strong>数学 {plan.ratio}%</strong><strong>英语 {100-plan.ratio}%</strong></div>
        <input aria-label="数学用时比例" type="range" min="0" max="100" value={plan.ratio} onChange={e=>update({ratio:+e.target.value})}/>
        <small>工作日约安排数学 {Math.round(plan.weekday*plan.ratio/100)} 分钟，英语 {plan.weekday-Math.round(plan.weekday*plan.ratio/100)} 分钟。设为 0 分钟即可休息。</small>
      </div>
      <div className="p-duo">{['math','english'].map((k,i)=><Field key={k} title={(i?'英语':'数学')+'新课起点'}>
        <select value={plan[k+'LessonId']||''} onChange={e=>update({[k+'LessonId']:e.target.value})}>
          <option value="">从头开始</option><LessonOptions lessons={db.lessons.filter(l=>l.subject===k&&!l.hidden)}/>
        </select>
      </Field>)}</div>
      <small>起点之前的内容不安排新题，到期复习照常进行。题目不足时自动缩短任务。</small>
    </Box>
    <Box title="指定日期" action={<div className="p-row">
      <input type="date" aria-label="指定日期" value={day} min={db.today} onChange={e=>date(e.target.value)}/>
      <button type="button" onClick={addDate} disabled={!day||day<db.today||!!plan.dates[day]}><CalendarPlus size={16}/>添加日期</button>
    </div>}>
      <small>特定日期优先于日常安排。添加日期后，可以单独设置时长或学习目标。</small>
      {Object.keys(plan.dates).sort().map(d=><div className="p-row p-sub" key={d}>
        <strong>{d}</strong>
        <label className="p-row"><input aria-label={d+'时长'} style={{width:76}} type="number" min="0" max="720" required value={plan.dates[d].minutes} onChange={e=>edit(d,{minutes:e.target.value})}/>分钟</label>
        <input aria-label={d+'学习目标'} className="p-grow" maxLength={200} placeholder="当日目标（选填）" value={plan.dates[d].goal||''} onChange={e=>edit(d,{goal:e.target.value})}/>
        <button type="button" title="移除日期" onClick={()=>edit(d,null)}><X size={16}/></button>
      </div>)}
    </Box>
    <div className="p-row p-split"><span role="status">{message}</span><button disabled={busy} className="p-main">保存计划</button></div>
  </form>
}

function Accounts({state,act}){
  const [editing,set]=useState(null),[error,warn]=useState('')
  const open=user=>{set(user);warn('')}
  const save=async e=>{
    e.preventDefault()
    try{
      await act('account',{id:editing.id,...Object.fromEntries(new FormData(e.target))})
      set(null)
    }catch(ex){warn(ex.message)}
  }
  const remove=u=>{
    if(confirm('移除家长账号“'+u.name+'”？该账号将无法继续登录。'))act('removeUser',{id:u.id}).catch(()=>{})
  }
  return <Box title="家庭成员" action={<button className="p-main" onClick={()=>open({})}><UserPlus size={16}/>新增家长</button>}>
    <small>家长可查看学习数据，布置计划和考试，批改作业并处理兑换。题库和账号由管理员维护。</small>
    <div className="p-list">{state.users.map(u=><div className="p-item p-row" key={u.id}>
      <User size={21}/>
      <div className="p-grow"><h4>{u.name} <span className="p-tag">{{admin:'管理员',parent:'家长',child:'学生'}[u.role]}</span></h4>
        <small>{u.login}{u.id===state.user.id?' · 当前账号':''}</small>
      </div>
      <button onClick={()=>open(u)}>编辑</button>
      {u.role==='parent'&&<button onClick={()=>remove(u)}>移除</button>}
    </div>)}</div>
    {editing&&<Modal title={editing.id?'编辑账号':'新增家长'} close={()=>set(null)}>
      <form onSubmit={save} className="p-stack" autoComplete="off">
        <Field title="显示名称"><input name="name" required maxLength={24} defaultValue={editing.name}/></Field>
        <Field title="登录账号"><input name="login" required minLength={2} maxLength={50} defaultValue={editing.login}/></Field>
        <Field title={'密码（8 至 128 位'+(editing.id?'，留空保留当前密码':'')+'）'}><input name="password" autoComplete="new-password" type="password" required={!editing.id} minLength={8} maxLength={128}/></Field>
        {editing.id&&<small>修改密码后，该账号需要重新登录。</small>}
        {error&&<p role="alert" className="p-bad">{error}</p>}
        <button className="p-main">保存账号</button>
      </form>
    </Modal>}
  </Box>
}

const pages={overview:Overview,history:History,plans:Plans,grading:Grading,papers:Papers,bank:ParentBank,accounts:Accounts}
export default function Parent(props){
  const adminOnly=['bank','accounts'].includes(props.page)
  const Page=adminOnly&&props.state.user.role!=='admin'?Overview:pages[props.page]||Overview
  return <div className="pz"><Page {...props}/></div>
}
