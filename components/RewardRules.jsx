import {useState} from 'react'
import {Coins,RotateCcw,Star,Check} from 'lucide-react'
import {initialRules,score,validateRules} from '../lib/rewards.mjs'

const fields=[
 ['hint','使用提示后保留','%',0,100],
 ['daily','每日挑战','倍',0.01,10],
 ['weekly','每周压轴','倍',0.01,10],
 ['rate','兑换 1 分钟','分',1,10000]
]
function formValues(r){
 return {...r,daily:r.daily/100,weekly:r.weekly/100}
}
function percentage(v){
 const scaled=Number(v)*100
 return Math.abs(scaled-Math.round(scaled))<1e-8?Math.round(scaled):NaN
}
export default function RewardRules({s,act,msg}){
 const [draft,set]=useState(()=>formValues(s.rules))
 const [busy,lock]=useState(false)
 const rules={...draft,stars:draft.stars.map(Number),hint:draft.hint===''?NaN:+draft.hint,rate:+draft.rate,daily:percentage(draft.daily),weekly:percentage(draft.weekly)}
 const error=validateRules(rules)
 const changed=JSON.stringify(rules.stars)!==JSON.stringify(s.rules.stars)||fields.some(([k])=>rules[k]!==s.rules[k])
 const stale=draft.revision!==s.rules.revision
 const preview=(level,kind,hint=false)=>error?'—':score({eligible:true,kind,question:{level}},rules,hint)
 async function save(e){
  e.preventDefault()
  if(error||busy||stale||!changed)return
  lock(true)
  try{
   await act('saveRules',rules)
   set({...draft,revision:draft.revision+1})
   msg('积分规则已保存')
  }catch{}finally{lock(false)}
 }
 return <form className="stack rewards-form" onSubmit={save}>
  <section className="panel stack">
   <div className="row"><h2 className="grow">每题分值</h2>
    <button type="button" className="link" disabled={busy} onClick={()=>set(formValues({...initialRules,revision:draft.revision}))}><RotateCcw/>恢复默认</button>
   </div>
   <div className="reward-grid">
    <b>难度</b><b>首答正确</b><b>提示后</b>
    {draft.stars.map((value,j)=><div className="score-rule-row" key={j}>
      <label htmlFor={'points-'+j}><Star size={17} fill="currentColor"/>{j+1} 星</label>
      <input id={'points-'+j} aria-label={(j+1)+' 星分值'} type="number" inputMode="numeric" min="1" max="10000" required disabled={busy} value={value} onChange={e=>set({...draft,stars:draft.stars.map((x,k)=>j===k?e.target.value:x)})}/>
      <span>{preview(j+1,'daily',true)} 分</span>
    </div>)}
   </div>
  </section>
  <section className="panel stack">
   <h2>提示、挑战与兑换</h2>
   <div className="reward-options">{fields.map(([key,title,unit,min,max])=><label key={key}>{title}
    <span><input required aria-label={title} disabled={busy} type="number" min={min} max={max} inputMode={min===0.01?'decimal':'numeric'} step={min===0.01?0.01:1} value={draft[key]} onChange={e=>set({...draft,[key]:e.target.value})}/>{unit}</span>
   </label>)}</div>
   <div className="note reward-example" aria-live="polite">{error||<>
    <b className="row"><Coins/>得分预览</b>
    <div>四星每日挑战可得 {preview(4,'dailyChallenge')} 分，提示后 {preview(4,'dailyChallenge',true)} 分。</div>
    <div>五星每周压轴可得 {preview(5,'weeklyChallenge')} 分，可兑换 {Math.floor(preview(5,'weeklyChallenge')/rules.rate)} 分钟。</div>
   </>}</div>
   <small>保存后，未开始的题目按新规则计分。历史积分、在做的题、已开考的试卷和已提交的兑换申请保持不变。</small>
   {stale?<button type="button" onClick={()=>set(formValues(s.rules))}>其他设备已修改规则，载入最新设置</button>:
   <div className="row"><button type="button" disabled={busy||!changed} onClick={()=>set(formValues(s.rules))}>撤销修改</button>
   <button className="primary grow" disabled={busy||!!error||!changed}><Check/>{busy?'保存中…':'保存规则'}</button></div>}
  </section>
 </form>
}
