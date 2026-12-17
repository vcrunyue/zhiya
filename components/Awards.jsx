import {useState,useRef,useEffect} from 'react'
import {Award,BookOpen,BookMarked,CalendarCheck,CalendarDays,ChartNoAxesColumn,Check,ChevronDown,Clock3,Coins,Crown,Diamond,Feather,Flame,Footprints,Gamepad2,Gem,GraduationCap,Headphones,Hourglass,Languages,Leaf,Lightbulb,Map,Medal,Mountain,NotebookPen,Puzzle,RefreshCw,Repeat2,Shapes,ShieldCheck,Sparkles,Sprout,Star,Sun,Target,Timer,Trophy,Waypoints,Calculator,Compass,Infinity as InfinityIcon,SquareCheckBig,TrendingUp,X} from 'lucide-react'
import {remainingMinutes} from '../lib/minutes.mjs'
import {Badge} from './Extras'
import {Stars,Bar,sound} from './common'
import './Awards.css'

const categories=[
 ['steps','足迹',Footprints,[Sprout,Footprints,TrendingUp,ShieldCheck,Compass,Map,Shapes,Coins]],
 ['habits','坚持',Flame,[Hourglass,CalendarDays,Flame,CalendarCheck,Timer,Clock3,Languages,Target]],
 ['review','复习',RefreshCw,[RefreshCw,BookOpen,ShieldCheck,CalendarCheck,Repeat2,Lightbulb,Feather,Sun]],
 ['challenge','挑战',Mountain,[Coins,Leaf,Star,Mountain,Diamond,Crown,Sun,Gem]],
 ['tests','测试',Award,[BookMarked,SquareCheckBig,NotebookPen,GraduationCap,Trophy,Medal,Award,Crown]],
 ['subjects','学科',GraduationCap,[Calculator,Languages,ChartNoAxesColumn,Puzzle,Waypoints,Shapes,InfinityIcon,Headphones]]
]
const stages=['待点亮','初芽','新叶','青枝','繁花','硕果','星光','珍藏']
const fmt=n=>n.toLocaleString('zh-CN')
export function Balance({s,go}){
 const remaining=remainingMinutes(s.wallet),points=s.wallet.balance,minutes=Math.floor(points/s.rules.rate)
 return <button className="balance" aria-label={'已兑剩余 '+remaining+' 分钟，可兑换约 '+minutes+' 分钟，可用积分 '+points+' 分'} onClick={()=>go('wallet')}>
   <span className="played"><Gamepad2/>已兑剩余 {fmt(remaining)} 分钟</span>
   <span>可兑 {fmt(minutes)} 分钟</span>
   <b key={points}><Coins/>{fmt(points)} 分</b>
 </button>
}
function tokenIcon(s,award){
 const [,name,,icons]=categories.find(x=>x[1]===award.group)||categories[0]
 const i=s.badgeGroups[name].findIndex(card=>card.name===award.name)
 return icons[i]||Award
}
function Token({stage,Icon}){
 return <span className="honor-token" data-stage={stage} aria-hidden="true">
   <i/><span><Icon strokeWidth={1.8}/></span>{!!stage&&<Star className="token-star" fill="currentColor"/>}
 </span>
}
function MedalCard({card,Icon,badges}){
 const {name,goal,value,stage,steps,unit,bonuses}=card
 const index=Math.min(stage,steps.length-1),target=steps[index],full=stage===steps.length
 const ref=useRef(null)
 function close(){
   const el=ref.current
   if(!el||el.dataset.leaving)return
   el.dataset.leaving='yes'
   const finish=()=>{el.close();delete el.dataset.leaving}
   const anim=el.getAnimations()[0]
   if(anim)anim.finished.then(finish,finish)
   else finish()
 }
 return <>
   <button type="button" className={'honor-card panel'+(stage?' lit':'')} aria-haspopup="dialog" onClick={()=>ref.current.showModal()}>
     <Token Icon={Icon} stage={stage}/>
     <div className="honor-body">
       <div className="zy-split"><b>{name}</b><span className="honor-bonus">{full?<><Check size={15}/>已达成</>:'+'+fmt(bonuses[index])+' 分'}</span></div>
       <small>{goal}</small>
       <Bar v={full?100:value*100/target}/>
       <div className="honor-line"><span>{full?fmt(value):fmt(value)+' / '+fmt(target)} {unit}</span><span>{stage} / {steps.length} 档<ChevronDown size={15} style={{transform:"rotate(-90deg)"}}/></span></div>
     </div>
   </button>
   <dialog ref={ref} className="medal-focus" aria-label={name} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
    <section>
     <button className="link reward-close" aria-label="关闭详情" onClick={close}><X/></button>
     <Token Icon={Icon} stage={stage}/>
     <h2>{name}</h2><small>{card.band} · {goal}</small>
     <div className="medal-meter"><Bar v={full?100:value*100/target}/><b>{fmt(value)} {unit}</b></div>
   <ol className="honor-steps" aria-label={card.band+'奖励'}>{steps.map((n,k)=>{
     const paid=badges?.[name+':'+n]?.points
     return <li data-tier={k+1} key={n} className={stage>k?'done':stage===k?'next':''}>
     <span>{stage>k?<Check size={14}/>:k+1}</span><b>{stages[k+1]}</b><span>{fmt(n)} {unit}</span><strong>{paid!=null&&paid!==bonuses[k]?'实发 ':''}+{fmt(paid??bonuses[k])} 分</strong>
   </li>})}</ol>
 </section></dialog></>
}
export function AchievementHall({s,tab,setTab}){
 const groups=s.badgeGroups,cards=Object.values(groups).flat()
 const [,name,,icons]=categories.find(([key])=>tab===key)||categories[0]
 const earned=Object.values(s.wallet.badges||{})
 const lit=cards.filter(c=>c.stage).length
 const best=[...earned].sort((a,b)=>b.at-a.at||b.stage-a.stage||b.points-a.points)[0]
 const total=cards.reduce((n,c)=>n+c.steps.length,0)
 return <div className="honors stack">
   <section className="honor-banner panel">
     <div>
       <div className="honor-heading"><Trophy/>已点亮</div>
       <strong>{lit}<small> / {cards.length} 枚</small></strong>
       <Bar v={100*lit/cards.length}/>
     </div>
     <div className="honor-stats"><div><small>达成档位</small><b>{earned.length} / {total}</b></div>
     <div><small>奖励积分</small><b>+{fmt(s.wallet.bonusTotal||0)}</b></div></div>
     <div className="honor-feature"><Token stage={best?.stage||1} Icon={best?tokenIcon(s,best):Sprout}/>
       <div><small>{best?'最近点亮':'第一枚成就'}</small><b>{best?.name||'第一片叶'}</b></div>
     </div>
   </section>
   <div className="honor-tabs" role="group" aria-label="成就分类">
     {categories.map(([key,label,Icon])=><button key={key} aria-pressed={name===label} onClick={()=>setTab(key)}><Icon/>{label}</button>)}
   </div>
   <div className="honor-grid" key={name}>
     {groups[name].map((card,i)=><MedalCard badges={s.wallet.badges} card={card} Icon={icons[i]} key={card.name}/>)}
   </div>
 </div>
}
function RewardDialog({notice,s,close,prefs,view}){
 const ref=useRef()
 const {badges,rankUp,starUp,rank,daily}=notice
 const featured=[...badges].sort((a,b)=>b.stage-a.stage||b.points-a.points)[0]
 const sum=badges.reduce((t,c)=>t+c.points,0)
 const title=rankUp?'晋升'+rank.name:starUp?rank.name+' · '+rank.stars+' 星':featured?featured.name:'今日任务完成'
 const label=rankUp?'段位晋升':starUp?'点亮新星':featured?featured.stage===1?'解锁成就':'成就进阶':'今日达成'
 useEffect(()=>{
   const el=ref.current,old=document.body.style.overflow
   el.showModal();document.body.style.overflow='hidden'
   sound(prefs,rankUp||daily?'win':'star')
   return ()=>{el.close();document.body.style.overflow=old}
 },[])
 return <dialog ref={ref} className="reward-dialog" data-tier={featured?.stage} aria-labelledby="win-title" onCancel={e=>{e.preventDefault();close()}}
   onClick={e=>{if(e.target===ref.current)close()}}>
   <section>
    <button className="link reward-close" aria-label="关闭庆祝" onClick={close}><X/></button>
    <div className="reward-label"><Sparkles/>{label}</div>
    <div className="reward-emblem">
     <span className="reward-halo"/>
     {featured?.stage>=4&&<div className="reward-wreath" aria-hidden="true">{[0,1].map(side=><span key={side}>{[0,1,2,3,4].map(n=><i key={n} style={{'--leaf':n}}/>)}</span>)}</div>}
     {starUp?<Badge index={rank.index}/>:<Token stage={featured?.stage||5} Icon={featured?tokenIcon(s,featured):CalendarCheck}/>}
     {Array.from({length:prefs.motion==='full'?28:14},(_,n)=>
       <i className="glint" key={n} style={{'--turn':n*137.5+'deg','--delay':(n%4)*.07+'s','--reach':98+(n%5)*12+'px'}}/>)}
    </div>
    <h1 id="win-title">{title}</h1>
    {featured?.stage>=4&&<div className="reward-tier"><Crown size={17}/>{starUp?featured.name+' · ':''}{stages[featured.stage]} · 第 {featured.stage} 档</div>}
    {starUp&&<Stars n={rank.stars}/>}
    {daily&&!!(starUp||featured)&&<div className="reward-daily"><Check size={16}/>今日任务全部完成</div>}
    {!!sum&&<>
      <div className="reward-amount"><Coins/>+{fmt(sum)} 分</div>
      {badges.length>3&&<small>本次共达成 {badges.length} 档</small>}
      <div className="reward-lines">{badges.map(c=><div key={c.name+c.stage}>
        <span>{c.name} · 第 {c.stage} 档</span><b>+{fmt(c.points)}</b>
      </div>)}
      </div>
    </>}
    <div className="reward-actions">{!!sum&&<button onClick={view}>查看成就</button>}<button className="primary" onClick={close}>收下啦</button></div>
   </section>
 </dialog>
}
export function Celebration({s,act,prefs,practicing,go}){
 const [closed,set]=useState('')
 const notice=s.celebration,key=notice&&JSON.stringify(notice.receipt)
 function dismiss(){
   set(key)
   act('rewardSeen',notice.receipt).catch(()=>{})
 }
 useEffect(()=>{
   if(notice&&key!==closed&&!prefs.celebrate)dismiss()
 },[key,prefs.celebrate,closed])
 if(!notice||closed===key||practicing||!prefs.celebrate)return null
 return <RewardDialog {...{notice,s,prefs}} close={dismiss} view={()=>{dismiss();go('achievements')}}/>
}
