import {useState,useEffect} from 'react'
import {Play,Pause,ChevronLeft,ChevronRight} from 'lucide-react'
import {Rich} from './common'

export function Diagram({data:d,step=-1}){
 if(!d)return null
 if(d.kind==='estimate')return <svg className="math-diagram" viewBox={'-0.4 -0.4 '+(d.x+.8)+' '+(d.h+1.8)} role="img" aria-label="整格及半格估测图">
 {Array.from({length:d.x},(_,x)=><g key={x} transform={'translate('+x+' 0)'}>
 <path d="M0 1L1 0V1Z" fill="var(--accent)" opacity={step>=1?1:.4}/>
 {Array.from({length:d.h},(_,y)=><rect key={y} y={y+1} width="1" height="1" fill="var(--green)" stroke="var(--card)" strokeWidth=".05"/>)}
 </g>)}</svg>
 const bars=d.kind==='bars',frame=d.kind==='frame',grid=d.kind==='grid'
 const paths={triangle:'M38 151H278L112 32Z',parallelogram:'M28 151H235L288 32H81Z',trapezoid:'M24 151H296L248 32H72Z',frame:'M32 26H288V154H32Z M52 46V134H268V46Z',grid:'M32 26H288V154H32Z'}
 const points={triangle:112,parallelogram:81,trapezoid:72}
 return <svg className="math-diagram" viewBox="0 0 320 190" role="img" aria-label={bars?d.labels.map((s,j)=>s+d.values[j]).join('，'):frame?'长方形阴影边框示意图':'面积示意图，尺寸以题干为准'}>
 {bars?<>
 <path d="M14 150H306" stroke="currentColor" opacity=".5"/>
 {d.values.map((n,j)=>{
 const x=20+280*(j+.5)/d.values.length,h=110*n/Math.max(...d.values)
 return <g key={j}><rect x={x-20} y={150-h} width="40" height={h} rx="5" fill="var(--accent)" opacity={step<0||j<=step?.85:.48}/>
 <text x={x} y={143-h}>{n}</text><text x={x} y="172">{d.labels[j]}</text></g>
 })}
 </>:<>
 <path d={paths[d.kind]} stroke="var(--accent)" fill="var(--accent)" fillRule="evenodd" fillOpacity={frame?.4:.15} strokeWidth="2"/>
 {grid&&<g stroke="currentColor" opacity=".25">{Array.from({length:d.x-1},(_,j)=><path key={j} d={'M'+(32+256*(j+1)/d.x)+' 26v128'}/>)}{Array.from({length:d.h-1},(_,j)=><path key={j} d={'M32 '+(26+128*(j+1)/d.h)+'h256'}/>)}</g>}
 <text x="160" y="174">{frame||grid?'长':d.kind==='trapezoid'?'下底':'底'}</text>
 {d.kind==='trapezoid'&&<text x="160" y="23">上底</text>}
 {points[d.kind]?<g transform={'translate('+points[d.kind]+' 0)'}><path d="M0 32V151m0 -10h10v10" stroke="currentColor" strokeDasharray="5 3" fill="none"/><text x="15" y="95">高</text></g>:<text x="304" y="94">宽</text>}
 {step>=0&&<path key={step} className="math-trace" pathLength="1" d={frame?'M52 46H268V134H52Z':d.kind==='triangle'?'M38 151V32H278V151':paths[d.kind]} stroke="var(--green)" strokeWidth="3" strokeDasharray="1" fill="none"/>}
 </>}
 </svg>
}

export function Parts({q,item}){
 if(!q.parts)return null
 const answers=item?.attempts.at(-1)?.answer?.split('|')
 return <ol className="math-parts">{q.parts.map((part,j)=><li key={j}><Rich text={part}/>{answers&&<div className={item.partResults?.[j]?'right':'wrong'}>{item.partResults?.[j]?'✓':'×'} {answers[j]||'未填'}　正确答案 {q.answer.split('|')[j]}</div>}</li>)}</ol>
}
export function Guide({q}){
 const [step,seek]=useState(0),[playing,play]=useState(false)
 const lines=[['思路',q.hints?.[0]],...(q.explanation||"").split(/(?<=。)|\n/).filter(x=>x.trim()).map((x,j)=>['第 '+(j+1)+' 步',x]),['易错点',q.hints?.length>1?q.hints.at(-1):null]].filter(x=>x[1])
 const last=lines.length-1
 useEffect(()=>{
 if(!playing)return
 if(step>=last){play(false);return}
 const t=setTimeout(()=>seek(n=>n+1),3600)
 return ()=>clearTimeout(t)
 },[playing,step,last])
 if(!lines.length)return null
 return <section className="math-guide">
 {q.diagram&&<Diagram data={q.diagram} step={step}/>}
 <div className="row"><b className="grow">{lines[step][0]}</b><span>{step+1} / {lines.length}</span></div>
 <p aria-live="polite" key={step}><Rich text={lines[step][1]}/></p>
 <div className="row"><button aria-label="上一步" disabled={!step} onClick={()=>{play(false);seek(step-1)}}><ChevronLeft/></button>
 <button className="grow" onClick={()=>{if(step===last)seek(0);play(!playing)}}>{playing?<Pause/>:<Play/>}{playing?'暂停':step===last?'重播':'播放解析'}</button>
 <button aria-label="下一步" disabled={step===last} onClick={()=>{play(false);seek(step+1)}}><ChevronRight/></button></div>
 <details><summary>完整解析</summary><Rich text={q.explanation}/></details>
 </section>
}
