'use client'
import {useId,useRef,useState} from 'react'
import {Check,ChevronDown,ChevronRight,Coins,Gamepad2,Sun,Moon,Monitor,Volume2,VolumeX,Star,Flame,Sprout,NotebookPen,GraduationCap,Award,Timer,CalendarCheck,SlidersHorizontal,Wind,Palette,History,RotateCcw} from 'lucide-react'
import {Stars,Bar,items,uid,when,Speak,sound,defaults} from './common'
import './Extras.css'

const metals=[
  ['黑铁',250,'#28343e','#526577','#b2c1cd'],
  ['青铜',500,'#773819','#c9783e','#ffc689'],
  ['白银',900,'#475d86','#8cafe1','#e1f2ff'],
  ['黄金',1400,'#ac591a','#f4ad32','#ffec9b'],
  ['铂金',2000,'#0d665f','#49bfa7','#b6fff0'],
  ['钻石',2800,'#464092','#8b8cf8','#bff5ff']
]
const fmt=n=>Number(n).toLocaleString('zh-CN')
function clock(m){
  return (m>=60?Math.floor(m/60)+' 小时':'')+(m%60 || !m?(m>=60?' ':'')+m%60+' 分钟':'')
}

export function Badge({index=0}){
  const id='medal'+useId().replace(/[^a-z0-9]/gi,'')
  const [name,,deep,mid,light]=metals[index]
  const shield='M64 9 104 26 100 66 Q96 92 64 111 Q32 92 28 66 L24 26Z'
  const jewel=(x,y,r)=> <path transform={'translate('+x+' '+y+') scale('+r+')'} d="M0-1 .9-.2 .48.8-.48.8-.9-.2Z" fill="#fff6d6" stroke={deep} strokeWidth=".15"/>
  return <svg className="zy-badge" viewBox="0 0 128 120" width="112" role="img" aria-label={name+'段位徽章'}>
    <defs>
      <linearGradient id={id} x2=".3" y2="1">
        {['#fffce9',light,mid,deep,mid,light].map((v,i)=><stop key={i} offset={i/5} stopColor={v}/>)}
      </linearGradient>
      <linearGradient id={id+'m'} x2=".8" y2="1">
        {[deep,mid,deep].map((v,i)=><stop key={i} offset={i/2} stopColor={v}/>)}
      </linearGradient>
    </defs>
    {[false,true].map(mirror=><g key={String(mirror)} transform={mirror?'translate(128 0) scale(-1 1)':''} fill={'url(#'+id+')'} stroke={deep} strokeLinejoin="round" strokeWidth="1.4">
      <path d="M5 38 Q17 44 36 42L43 83 Q27 84 19 70L24 70Q13 64 11 55H17Q9 51 5 38Z"/>
      <path d="M11 45 30 51M17 60 35 63M24 73 38 75" stroke={light}/>
      {index>=2&&<path d="M9 17 31 28 30 46 Q12 40 9 17Z"/>}
      {index>=4&&<path d="M7 76 Q29 88 49 80L56 98 Q25 102 7 76Z"/>}
    </g>)}
    <path d={shield} fill={'url(#'+id+')'} stroke={deep} strokeWidth="2.5" strokeLinejoin="round"/>
    <path d={shield} transform="translate(8 7) scale(.875)" fill={'url(#'+id+'m)'} stroke={deep} strokeWidth="2.5"/>
    <path d="M33 31 64 18 95 31 64 75Z" fill={light} opacity=".28"/>
    <path d="M33 31 34 60 64 100 64 75Z" fill={deep} opacity=".26"/>
    <path d="M95 31 94 60 64 100 64 75Z" fill={light} opacity=".19"/>
    <path d="M64 22 91 34 88 62Q85 80 64 94Q43 80 40 62L37 34Z" fill="none" stroke={light} opacity=".8" strokeWidth="1.5"/>
    <g fill="#fff8dd">
      <path d="M62 58Q44 60 44 41Q61 42 62 58 M66 58Q66 36 85 36Q85 57 66 58"/>
      <path d="M63 72Q63 57 55 50M64 63Q68 54 76 46" fill="none" stroke="#fff8dd" strokeWidth="3"/>
      <path d="M44 62Q55 62 64 70Q73 62 84 62L83 70Q73 71 64 79Q55 71 45 70Z" fill={light}/>
    </g>
    {index>=1&&jewel(64,15,6)}
    {index>=3&&<>{jewel(37,28,4)}{jewel(91,28,4)}</>}
    {index===5&&<path d="M64 0 76 9 64 23 52 9Z M52 9H76 M64 0V23" fill="#d6faff" stroke={deep} strokeWidth="1.6"/>}
  </svg>
}

export function Rank({s,go}){
  const r=s.rank
  return <section className="panel zy-rank">
    <div className="zy-rank-summary">
      <Badge index={r.index}/>
      <div>
        <small className="muted">当前段位</small>
        <h2>{r.name}{r.stars>0?' · '+r.stars+' 星':''}</h2>
        <Stars n={r.stars}/>
      </div>
    </div>
    <div className="zy-split">
      <small>{r.max?'已点亮全部星星':r.stars===5?'晋升'+metals[r.index+1][0]:'下一颗星'}</small>
      <small>{fmt(r.progress)} / {fmt(r.required)}</small>
    </div>
    <Bar v={100*r.progress/r.required}/>
    {go?<button className="link zy-rank-go" onClick={()=>go('wallet')}><small className="muted">累计学习积分 {fmt(s.wallet.total)} 分</small><ChevronRight size={15}/></button>:<small className="muted">累计学习积分 {fmt(s.wallet.total)} 分</small>}
  </section>
}

function Growth({s}){
  const entries=items(s).filter(i=>i.done&&!i.pending)
  const dates=new Set(entries.map(i=>i.date))
  let longest=0,current=0,last=0
  for(const date of [...dates].sort()){
    const d=Date.parse(date)
    current=d-last===86400000?current+1:1
    last=d;longest=Math.max(longest,current)
  }
  const exams=s.exams.filter(e=>e.status==='finished'&&!e.retake)
  const days=[...s.tasks,...s.history].filter(i=>['daily','review'].includes(i.kind))
  const daily=[...new Set(days.map(i=>i.date))].some(d=>days.filter(i=>i.date===d).every(i=>i.done))
  const medals=[
    [Star,'初露锋芒',entries.some(i=>i.kind==='dailyChallenge'&&i.correct),'答对每日挑战'],
    [Award,'压轴高手',entries.some(i=>i.kind==='weeklyChallenge'&&i.correct),'答对每周挑战'],
    [Sprout,'第一片叶',entries.length,'独立提交第 1 题'],
    [CalendarCheck,'今日事毕',daily,'完成一天的全部任务'],
    [Flame,'七日坚持',longest>=7,'连续学习 7 天'],
    [Star,'勇攀高峰',entries.some(i=>i.correct&&i.question.level===5&&!i.hints.length&&i.attempts.length===1),'首次独立答对五星题'],
    [NotebookPen,'温故知新',s.reviews.filter(r=>r.wrong&&r.stage>=1).length>=30,'通过 30 道错题的复习'],
    [GraduationCap,'满分答卷',exams.some(e=>e.items.every(i=>i.correct)),'在正式考试中获得满分'],
    [Award,'百题里程',entries.length>=100,'累计完成 100 道题'],
    [Timer,'时间收藏家',entries.reduce((t,i)=>t+i.seconds,0)>=3600,'累计专注 60 分钟']
  ]
  return <>
    <h3>段位之路</h3>
    <div className="zy-tiers">{metals.map(([name,cost],i)=>
      <div key={name} className={'zy-tier'+(i===s.rank.index?' active':'')}>
        <Badge index={i}/><b>{name}</b><small>{fmt(cost)} 分 / 星</small>
        <Stars n={i<s.rank.index?5:i===s.rank.index?s.rank.stars:0}/>
      </div>)}</div>
    <small className="muted">兑换不影响段位。</small>
    <div className="zy-split"><h3>成就收藏</h3><small>{medals.filter(m=>m[2]).length} / {medals.length} 已点亮</small></div>
    <div className="zy-medals">{medals.map(([Icon,title,earned,goal])=>
      <div className={'zy-medal'+(earned?' active':'')} key={title}>
        <span><Icon size={22}/></span><div><b>{title}</b><small>{goal}</small></div>
      </div>)}</div>
  </>
}


const labels={approved:'已兑换',rejected:'已拒绝',cancelled:'已撤销',pending:'待审核'}
function Ledger({rows,kind}){
  const [limit,set]=useState(12)
  if(!rows.length)return <small className="muted">{kind==='flow'?'暂无积分记录':'还没有兑换记录。'}</small>
  return <div>
    {rows.slice(0,limit).map(r=><div key={r.id} className="zy-movement">
      <span className="zy-icon">{kind==='flow'?<Coins/>:<Gamepad2/>}</span>
      <div className="grow">
        <b>{kind==='flow'?r.reason:clock(r.minutes)+' · '+fmt(r.points)+' 分'}</b>
        <small>{when(r.at)} · {r.actor}{r.resolvedBy?' · '+r.resolvedBy+' 于 '+when(r.resolvedAt)+' 处理':''}</small>
      </div>
      {kind==='flow'?<div className="zy-numeric">
        <b style={{color:r.delta>0?'var(--green)':'var(--ink)'}}>{r.delta>0?'+':''}{fmt(r.delta)}</b>
        <small>余 {fmt(r.balance)}</small>
      </div>:<b>{labels[r.status]}</b>}
    </div>)}
    {rows.length>limit&&<button className="link" onClick={()=>set(n=>n+24)}>查看更多<ChevronDown/></button>}
  </div>
}

export function Wallet({s,act,msg,go}){
  const [page,setPage]=useState('growth'), [op,choose]=useState('')
  const [busy,lock]=useState(false), [amount,input]=useState(''), [reason,write]=useState('')
  const ticket=useRef()
  const {wallet:w,user}=s,child=user.role==='child'
  const pending=w.requests.filter(v=>v.status==='pending')
  const {rate,stars,hint,daily,weekly}=s.rules
  const available=Math.floor(w.balance/rate)
  const valid=Number.isSafeInteger(+amount)&&(op==='adjust'?+amount!==0 && +amount>=-w.balance:+amount>=1&&+amount<=available)
  function open(mode){
    input('');write('');choose(mode);ticket.current=null
  }
  async function send(action,p,notice){
    if(busy)return
    lock(true)
    try{
      await act(action,p)
      msg(notice)
      open('')
      if(action!=='adjust')setPage('requests')
      else setPage('flow')
    }catch{}finally{lock(false)}
  }
  function submit(e){
    e.preventDefault()
    if(!valid || (!child&&!reason.trim()))return
    const payload=op==='adjust'?{delta:+amount,reason}:{minutes:+amount,reason,rate}
    const key=JSON.stringify([op,payload])
    if(ticket.current?.key!==key)ticket.current={key,id:uid()}
    send(op,{...payload,mutationId:ticket.current.id},op==='redeem'?'已提交兑换申请':op==='adjust'?'积分已调整':'兑换已登记')
  }
  const names={adjust:'调整积分',direct:'登记兑换',redeem:'申请兑换'}
  const earned=w.ledger.filter(l=>l.earn && new Date(l.at+28800000).toISOString().slice(0,10)===s.today).reduce((t,l)=>t+l.delta,0)
  return <div className="stack zy-wallet">
    <div className="zy-summary">
      <section className="panel zy-funds">
        <div className="row"><Gamepad2/> 可兑换游戏时间</div>
        <strong>{clock(available)}</strong>
        <div className="zy-balance">
          {[['可用积分',w.balance],['今日获得',earned],['冻结中',w.frozen]].map(([title,v])=>
            <div key={title}><small>{title}</small><b>{fmt(v)}</b></div>)}
        </div>
        <div className="row">
          <button className="primary" disabled={!available||busy} onClick={()=>open(child?'redeem':'direct')}>
            {names[child?'redeem':'direct']}<ChevronRight size={16}/>
          </button>
          {user.role==='admin'&&<button disabled={busy} onClick={()=>open('adjust')}><SlidersHorizontal size={16}/>调整积分</button>}
          <small className="muted">{rate} 分 = 1 分钟</small>
        </div>
      </section>
      <Rank s={s}/>
    </div>
    {op&&<form className="panel stack zy-redeem" onSubmit={submit}>
      <div className="zy-split"><h3>{names[op]}</h3><button className="link" disabled={busy} type="button" onClick={()=>open('')}>取消</button></div>
      <div className="row">
        {op!=='adjust'&&[15,30,60].map(n=><button key={n} type="button" aria-pressed={+amount===n} disabled={available<n} onClick={()=>input(String(n))}>{n} 分钟</button>)}
        <input autoFocus name="amount" type="number" step="1" required min={op==='adjust'?-w.balance:1}
          max={op==='adjust'?undefined:available} value={amount} onChange={e=>input(e.target.value)}
          aria-label={op==='adjust'?'调整分数':'兑换分钟数'} placeholder={op==='adjust'?'分数（可为负）':'自定义分钟数'}/>
      </div>
      {!child&&<input placeholder="请填写原因" aria-label="原因" maxLength="200" required value={reason} onChange={e=>write(e.target.value)}/>}
      <div className="zy-split">
        <small className="muted">
          {op==='adjust'?'只改变可用积分，不影响段位。':child?'家长同意前，积分暂时冻结。':'直接登记已使用的游戏时间，立即扣除积分。'}
          {valid&&<b> {op==='adjust'?'调整后还剩 '+fmt(w.balance+Number(amount))+' 分。':(child?'冻结 ':'扣除 ')+fmt(amount*rate)+' 分，剩余 '+fmt(w.balance-amount*rate)+' 分。'}</b>}
        </small>
        <button className="primary" disabled={!valid||busy||(!child&&!reason.trim())}>{child?'提交申请':op==='adjust'?'确认调整':'确认兑换'}</button>
      </div>
    </form>}
    {!!pending.length&&<section className="panel">
      <h3>待审核的兑换申请 · {pending.length}</h3>
      {pending.map(r=><div className="zy-movement" key={r.id}>
        <div className="grow"><b>{clock(r.minutes)} · {fmt(r.points)} 分</b><small>{when(r.at)} · {r.actor}</small></div>
        {child?<button disabled={busy} onClick={()=>send('cancel',{id:r.id},'已撤销申请，积分已退回')}>撤销申请</button>:<>
          <button disabled={busy} onClick={()=>send('reject',{id:r.id},'已拒绝，积分已退回')}>拒绝</button>
          <button disabled={busy} className="primary" onClick={()=>send('approve',{id:r.id},'兑换成功')}>同意</button>
        </>}
      </div>)}
    </section>}
    <section className="panel stack">
      <div className="zy-tabs">
        {[['growth','成长记录',Award],['flow','积分明细',History],['requests','兑换记录',Gamepad2]].map(([value,name,Icon])=>
          <button key={value} aria-pressed={page===value} onClick={()=>setPage(value)}><Icon size={17}/>{name}</button>)}
      </div>
      {page==='growth'?<Growth s={s}/>:<Ledger key={page} kind={page} rows={page==='flow'?w.ledger:w.requests}/>}
    </section>
    {user.role==='admin'&&<button onClick={()=>go('rules')}><SlidersHorizontal/>积分规则<ChevronRight/></button>}
    <details className="panel zy-rules">
      <summary>积分是怎样计算的？</summary>
      <ul>
        <li>每日任务、数学挑战、到期复习和正式考试可以获得积分。自由练习、测评和重考不计分。</li>
        <li>一至五星分别为 {stars.join('、')} 分。首答正确得全分，提示后保留 {hint}%。答错后本轮不得分。</li>
        <li>每日挑战 {daily/100} 倍，每周压轴 {weekly/100} 倍。最终得分向下取整。</li>
        <li>一题多问按答对比例计分，向下取整。每期挑战只能得分一次。</li>
        <li>交卷后统一结算考试积分。有主观题时，等待家长批改完毕再入账。</li>
        <li>按整分钟申请兑换，零头和未用积分会一直保留。家长拒绝或撤销申请后，冻结的积分会退回余额。</li>
      </ul>
    </details>
  </div>
}


const palettes=[
 ['奶杏','#c37448','#f6d49b','#fdf2df'],
 ['鼠尾草','#54775b','#c1d5aa','#f0f5eb'],
 ['蜜桃','#c06567','#ffbfa8','#fff0eb'],
 ['雾蓝','#567993','#abcbe6','#ebf3fa'],
 ['香芋','#8569a4','#cdc0e9','#f5effb'],
 ['燕麦','#8a7055','#e2c6a1','#f8f2e6']
]

function Switch({label,value,onChange}){
  return <button className="zy-switch" role="switch" aria-checked={!!value} aria-label={label} onClick={()=>onChange(!value)}><span/></button>
}
function Range({label,value,onChange,min=0,max=100,step=1,unit='%'}) {
  const [drag,set]=useState(null)
  const commit=e=>{set(null);onChange(+e.currentTarget.value)}
  return <label className="zy-range">
    <span className="zy-split">{label}<b>{drag??value}{unit}</b></span>
    <input type="range" min={min} max={max} step={step} value={drag??value}
      onChange={e=>set(+e.target.value)} onPointerUp={commit} onKeyUp={commit}
      onBlur={e=>{if(drag!=null)commit(e)}} onPointerCancel={()=>set(null)}/>
  </label>
}

export function SettingsPage({s,prefs,act,go}){
  const [p,set]=useState({...defaults,...prefs}), [status,notify]=useState('')
  const serial=useRef(0)
  const update=async delta=>{
    const version=++serial.current
    const next={...p,...delta}
    set(next)
    notify('正在保存…')
    try{
      await act('prefs',next)
      if(version===serial.current)notify('已保存')
    }catch{
      if(version===serial.current){
        set(prefs)
        notify('未能保存，请重试')
      }
    }
  }
  const toggle=(key,label)=> <div className="zy-split" key={key}>
    <span>{label}</span><Switch label={label} value={p[key]} onChange={v=>update({[key]:v})}/>
  </div>
  const options=(key,list)=> <div className="zy-tabs">{list.map(([v,name,Icon])=>
    <button key={v} onClick={()=>update({[key]:v})} aria-pressed={p[key]===v}>
      {Icon&&<Icon size={16}/>}{name}
    </button>)}</div>
  return <div className="stack zy-settings">
    <div className="zy-split">
      <b>{s.user.name}</b>
      <div className="row">
        <small role="status" className="muted">{status}</small>
        <button className="link" onClick={()=>update(defaults)}><RotateCcw size={16}/>恢复默认</button>
      </div>
    </div>
    {s.user.role==='admin'&&<button className="task" onClick={()=>go('rules')}><SlidersHorizontal/><span className="grow">积分规则</span><ChevronRight/></button>}
    <section className="panel stack">
      <h3 className="row"><Palette size={20}/>外观</h3>
      <div className="zy-palettes">
        {palettes.map(([name,main,b,c],theme)=>
          <button key={name} aria-pressed={p.theme===theme} onClick={()=>update({theme})}>
            <span style={{background:'linear-gradient(130deg,'+main+' 0 38%,'+b+' 38% 67%,'+c+' 67%)'}}>
              {theme===p.theme&&<Check size={17}/>}
            </span>
            {name}
          </button>)}
      </div>
      <div className="zy-split">明暗模式
        {options('mode',[['light','浅色',Sun],['dark','深色',Moon],['auto','跟随系统',Monitor]])}
      </div>
      <div className="zy-split">文字大小
        {options('size',[[16,'标准'],[18,'较大'],[20,'大字']])}
      </div>
    </section>
    <div className="zy-preferences">
      <section className="panel stack">
        <div className="zy-split">
          <h3 className="row">{p.volume?<Volume2 size={20}/>:<VolumeX size={20}/>}声音</h3>
          <div className="row">静音<Switch label="静音" value={p.volume===0} onChange={mute=>update(mute?{lastVolume:p.volume,volume:0}:{volume:p.lastVolume||50})}/></div>
        </div>
        <Range label="音效音量" value={p.volume} onChange={volume=>update({volume})}/>
        {[['tap','操作音效','tap'],['result','答题音效','yes'],['prize','奖励音效','star']].map(([key,label,kind])=>
          <div className="zy-split" key={key}>
            <span>{label}</span>
            <div className="row">
              <button className="link" disabled={!p.volume||!p[key]} onClick={()=>sound(p,kind)} aria-label={'试听'+label}>试听</button>
              <Switch label={label} value={p[key]} onChange={v=>update({[key]:v})}/>
            </div>
          </div>)}
        <small className="muted">静音会同时关闭朗读。</small>
      </section>
      <div className="stack">
        <section className="panel stack">
          <h3 className="row"><Wind size={20}/>动画</h3>
          {options('motion',[['full','完整'],['light','轻量'],['off','关闭']])}
          {toggle('celebrate','庆祝特效')}{toggle('autoNext','答对后自动下一题')}
        </section>
        <section className="panel stack">
          <div className="zy-split"><h3>美式英语</h3>
            <Speak prefs={p} label="试听" text="A little practice every day makes a big difference."/>
          </div>
          <Range label="朗读音量" value={p.speech} onChange={speech=>update({speech})}/>
          <Range label="语速" value={p.rate} min={0.5} max={1.5} unit=" ×" step={0.1} onChange={rate=>update({rate})}/>
        </section>
      </div>
    </div>
    <div className="zy-split">
      {s.user.role==='admin'&&<button onClick={()=>go('accounts')}>管理家庭账号 <ChevronRight size={16}/></button>}
      <button onClick={()=>act('logout').catch(()=>{})}>退出登录</button>
    </div>
  </div>
}

