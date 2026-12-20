'use client'
import {useState,useEffect,useRef} from 'react'
import {applyHistory} from '../lib/history.mjs'
import {resumeDrafts} from '../components/useDraft'
import {smoothDetails} from '../components/smoothDetails'
import {useNavigation} from '../components/useNavigation'
import dynamic from 'next/dynamic'
import {House,Trophy,Calculator,Languages,BookOpenCheck,ClipboardList,NotebookPen,Award,Settings,LogOut,ChartNoAxesCombined,CalendarDays,FolderOpen,Users,UserRound,LockKeyhole,Eye,EyeOff,ArrowRight,Menu,Coins,RefreshCw,CheckCheck,History} from 'lucide-react'
import {uid,defaults,sound} from '../components/common'
import Landscape from '../components/Landscape'
import Learn from '../components/Learn'
import {SettingsPage,Wallet} from '../components/Extras'
import {AchievementHall,Celebration,Balance} from '../components/Awards'
import Practice from '../components/Practice'
import '../components/Shell.css'
const RewardRules=dynamic(()=>import('../components/RewardRules'))
const Admin=dynamic(()=>import('../components/Parent'),{loading:()=> <p>正在打开管理台…</p>})
const study=[['home','学习首页',House],['math','数学',Calculator],['english','英语',Languages],['review','复习与错题',BookOpenCheck],['exams','考试中心',ClipboardList],['wallet','段位与积分',Coins],['achievements','成就馆',Trophy]]
const adult=[['overview','学习概览',ChartNoAxesCombined],['history','学习记录',History],['plans','学习计划',CalendarDays],['grading','作业批改',CheckCheck],['papers','试卷管理',NotebookPen],['wallet','积分管理',Coins],['achievements','成就馆',Trophy],['bank','课程与题库',FolderOpen],['rules','积分规则',Award],['accounts','账号管理',Users]]
const linksFor=s=>[...(s?.user.role==='child'?study:s?.user.role==='admin'?adult:[]),['settings','设置',Settings]]
function Brand(){return <div className="brand"><img width="41" src="/leaf.svg" alt=""/>知芽<span>ZHIYA</span></div>}
function Login({act,demo}){
 const [show,setShow]=useState(false),[busy,setBusy]=useState(false)
 return <main className="login"><section><Landscape tall/><div className="slogan"><h1>每天一点，<br/>慢慢成长<span>。</span></h1></div></section>
 <form onSubmit={async e=>{e.preventDefault();setBusy(true);try{await act('login',Object.fromEntries(new FormData(e.target)))}catch{}finally{setBusy(false)}}}>
 <Brand/><h1>欢迎回来</h1>
 <label>账号<div className="field"><UserRound/><input required name="login" autoComplete="username" placeholder="请输入账号"/></div></label>
 <label>密码<div className="field"><LockKeyhole/><input type={show?'text':'password'} required name="password" autoComplete="current-password" placeholder="请输入密码"/><button type="button" aria-label="切换密码显示" className="link" onClick={()=>setShow(!show)}>{show?<EyeOff/>:<Eye/>}</button></div></label>
 <label className="row"><input type="checkbox" name="remember" defaultChecked/>记住此设备</label>
 <button className="primary" disabled={busy}>{busy?'正在登录…':'登录'}<ArrowRight/></button>
 {demo&&<p>独立预览，数据可能重置，请勿录入真实信息。<br/>student / Preview-Student<br/>admin / Preview-Admin</p>}
 </form></main>
}
export default function App(){
 const [s,set]=useState(),[demo,setDemo]=useState(false),[open,menu]=useState(false),[toast,tell]=useState('')
 const queue=useRef(Promise.resolve()),last=useRef(),timer=useRef()
 const prefs={...defaults,...s?.user.prefs}
 const msg=v=>{tell(v);clearTimeout(timer.current);timer.current=setTimeout(()=>tell(''),3200)}
 const {page,practice,selection,go,play,setSelection,setTab,restore,reset}=useNavigation(last,linksFor,menu)
 useEffect(()=>{
   if(!s)return
   const lesson=s.lessons.find(l=>l.id===selection.lessonId)
   const label=lesson?.title||linksFor(s).find(([id])=>id===page)?.[1]
   document.title=label?(practice?'第 '+(practice.start+1)+' 题 · ':'')+label+' · 知芽':'知芽'
 },[page,selection.lessonId,practice,s?.user.id])
 function act(action,p={}){
 const silent=['time','draft','rewardSeen'].includes(action)
 const token=uid()
 const send=async()=>{
 try{
 const payload=['free','answer','redeem','direct','useTime','adjust','hint','retake','exam'].includes(action)?{mutationId:token,...p}:p
 const r=await fetch('/api',{method:'POST',headers:{'X-Zhiya':'1','Content-Type':'application/json'},body:JSON.stringify({action,p:payload,cachedBank:last.current?.bankTag,cachedHistory:last.current?.historyTag}),signal:AbortSignal.timeout(25000)})
 const data=await r.json()
 if((action==='login'&&r.ok)||action==='logout'){clearTimeout(timer.current);tell('')}
 if(data.signedOut||r.status===401||action==='logout'){
 setDemo(data.demo||false);set(null);last.current=null;reset(action==='logout');if(r.status===401&&action!=='state')throw Error(data.error||'请重新登录');return
 }
 if(!r.ok)throw Error(data.error||'操作未完成')
 if(action==='draft'&&last.current&&!data.result?.expired){
   const current=last.current
   const merge=x=>x.id===p.id&&!x.done?{...x,draft:data.result?.draft??p.draft??x.draft,hasSketch:data.result?.hasSketch,draftRev:data.result?.rev}:x
   const saved={...current,tasks:current.tasks.map(merge),history:current.history.map(merge),
     exams:current.exams.map(e=>({...e,items:e.items.map(merge)}))}
   last.current=saved
   set(saved)
 }
 if(data.state){
 const next=data.state,prev=last.current
 if(!next.questions&&next.bankTag===prev?.bankTag){
   next.questions=prev.questions
   if(prev.versions)next.versions=prev.versions
   if(next.historyPatch){
     next.history=applyHistory(prev.history,next.historyPatch)
     next.lessons=prev.lessons;next.words=prev.words
     delete next.historyPatch
   }
 }
 last.current=next;set(next);setDemo(next.demo)
 if(next.user.role==='child')resumeDrafts(next,act)
 if(!prev||prev.user.id!==next.user.id||prev.user.role!==next.user.role)restore(next)
 if(next.user.role==='child'&&action==='answer')sound(prefs,data.result?.points?'gain':data.result?.correct===false?'no':'yes')
 }
 return data.result
 }catch(e){if(!silent)msg(e.name==='TypeError'||e.name==='TimeoutError'?'连接中断，请检查网络后重试':e.message);throw e}
 }
 const op=queue.current.then(send);queue.current=op.catch(()=>{});return op
 }
 useEffect(smoothDetails,[])
 useEffect(()=>{const init=()=>act('state').catch(()=>{if(!last.current)set(null)});init()
 if('serviceWorker' in navigator&&process.env.NODE_ENV==='production')navigator.serviceWorker.register('/sw.js').catch(()=>{})
 const refresh=()=>{if(!document.hidden&&last.current)init()}
 window.addEventListener('online',refresh);document.addEventListener('visibilitychange',refresh)
 return ()=>{window.removeEventListener('online',refresh);document.removeEventListener('visibilitychange',refresh)}},[])
 useEffect(()=>{const t=setInterval(()=>{if(last.current&&!document.hidden&&!practice)act('state').catch(()=>{})},60000);return()=>clearInterval(t)},[practice])
 useEffect(()=>{const root=document.documentElement;root.dataset.theme=prefs.theme;root.dataset.mode=prefs.mode;root.dataset.motion='full';root.style.fontSize=prefs.size+'px'},[prefs.theme,prefs.mode,prefs.size])
 useEffect(()=>{
   if(!open)return
   document.querySelector('.shell>aside button[aria-current]')?.focus({preventScroll:true})
   const close=e=>{if(e.key==='Escape'){menu(false);requestAnimationFrame(()=>document.querySelector('.top .mobile')?.focus({preventScroll:true}))}}
   const desktop=matchMedia('(min-width:941px) and (orientation:landscape)')
   const reset=()=>menu(false)
   desktop.addEventListener('change',reset)
   window.addEventListener('keydown',close)
   return ()=>{desktop.removeEventListener('change',reset);window.removeEventListener('keydown',close)}
 },[open])
 // Keep filters only during a review session, including a trip into practice.
 const reviewFilters=useRef({})
 useEffect(()=>{if(page!=='review')reviewFilters.current={}},[page])
 const child=s?.user.role==='child',links=linksFor(s)
 const active=page||links[0][0],shared={s,state:s,prefs,page:active,act,go,play,msg,selection,setSelection,tab:selection.tab,setTab}
 return <div onPointerDown={e=>{if(e.target.closest('button'))sound(prefs,'tap')}}>
 {s===undefined?<div className="loading"><Brand/></div>:!s?<Login act={act} demo={demo}/>:practice?<Practice {...shared} session={practice}/>:<div className="shell">
 {open&&<div className="veil" onClick={()=>menu(false)}/>}
 <aside className={open?'shown':''}><Brand/>
 <nav>{links.map(([id,label,I])=><button key={id} data-page={id} aria-current={active===id?'page':undefined} className={active===id?'selected':''} onClick={()=>go(id)}><I/>{label}</button>)}</nav>
 <button className="link logout" onClick={()=>act('logout').catch(()=>{})}><LogOut/>退出登录</button></aside>
 <main className="content" inert={open} onFocus={e=>{
   const field=e.target
   if(!field.matches('input,textarea,select')||field.closest('dialog'))return
   const dock=document.querySelector('.shell>.dock')
   if(!dock?.offsetHeight)return
   requestAnimationFrame(()=>{
     if(field!==document.activeElement)return
     const overlap=field.getBoundingClientRect().bottom-dock.getBoundingClientRect().top+10
     if(overlap>0)window.scrollBy({top:overlap,behavior:'instant'})
   })
 }}>
 <header className="top"><button className="mobile link" aria-expanded={open} aria-label="打开导航" onClick={()=>menu(true)}><Menu/></button><b>{links.find(x=>x[0]===active)?.[1]}</b>
 <div className="grow"/>{!child&&<button className="link" aria-label="刷新数据" onClick={()=>act('state').then(()=>{if(last.current)msg('进度已更新')}).catch(()=>{})}><RefreshCw/></button>}
 <Balance s={s} go={go}/>
 <button className="link account" aria-label="个人设置" onClick={()=>go('settings')}><span className="avatar">{s.user.name[0]}</span><span className="display-name">{s.user.name}</span></button></header>
 <div className="inner" key={active}>{demo&&<small>预览环境 · 仅使用模拟数据</small>}
 {active==='rules'&&s.user.role==='admin'?<RewardRules {...shared}/>:active==='settings'?<SettingsPage {...shared}/>:active==='wallet'?<Wallet {...shared}/>:active==='achievements'?<AchievementHall {...shared}/>:child?<Learn {...shared} reviewFilters={reviewFilters}/>:<Admin {...shared}/>}</div>
 </main>
 <div className="dock" inert={open}>{links.slice(0,4).map(([id,label,I])=><button className={active===id?'selected':''} key={id} onClick={()=>go(id)}><I/>{({review:'复习',grading:'批改'})[id]||label.replace(/^学习/,'')}</button>)}<button className={links.slice(4).some(([id])=>active===id)?'selected':''} onClick={()=>menu(true)}><Menu/>更多</button></div></div>}
 {toast&&<div className="toast" role="status">{toast}</div>}
 {child&&<Celebration {...shared} practicing={!!practice}/>}
 </div>
}

