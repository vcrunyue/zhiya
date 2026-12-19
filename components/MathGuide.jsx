import {Rich} from './common'

export function Diagram({data:d}){
 if(!d)return null
 if(d.kind==='estimate')return <svg className="math-diagram" viewBox={'-0.4 -0.4 '+(d.x+.8)+' '+(d.h+1.8)} role="img" aria-label="整格及半格估测图">
 {Array.from({length:d.x},(_,x)=><g key={x} transform={'translate('+x+' 0)'}>
 <path d="M0 1L1 0V1Z" fill="var(--accent)" opacity=".4"/>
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
 return <g key={j}><rect x={x-20} y={150-h} width="40" height={h} rx="5" fill="var(--accent)" opacity=".85"/>
 <text x={x} y={143-h}>{n}</text><text x={x} y="172">{d.labels[j]}</text></g>
 })}
 </>:<>
 <path d={paths[d.kind]} stroke="var(--accent)" fill="var(--accent)" fillRule="evenodd" fillOpacity={frame?.4:.15} strokeWidth="2"/>
 {grid&&<g stroke="currentColor" opacity=".25">{Array.from({length:d.x-1},(_,j)=><path key={j} d={'M'+(32+256*(j+1)/d.x)+' 26v128'}/>)}{Array.from({length:d.h-1},(_,j)=><path key={j} d={'M32 '+(26+128*(j+1)/d.h)+'h256'}/>)}</g>}
 <text x="160" y="174">{frame||grid?'长':d.kind==='trapezoid'?'下底':'底'}</text>
 {d.kind==='trapezoid'&&<text x="160" y="23">上底</text>}
 {points[d.kind]?<g transform={'translate('+points[d.kind]+' 0)'}><path d="M0 32V151m0 -10h10v10" stroke="currentColor" strokeDasharray="5 3" fill="none"/><text x="15" y="95">高</text></g>:<text x="304" y="94">宽</text>}
 </>}
 </svg>
}

export function Parts({q,item}){
 if(!q.parts)return null
 const answers=item?.attempts.at(-1)?.answer?.split('|')
 return <ol className="math-parts">{q.parts.map((part,j)=><li key={j}><Rich text={part}/>{answers&&<div className={item.partResults?.[j]?'right':'wrong'}>{item.partResults?.[j]?'✓':'×'} {answers[j]||'未填'}　正确答案 {q.answer.split('|')[j]}</div>}</li>)}</ol>
}
export function Guide({q}){
 return <section className="math-guide">
 {q.diagram&&<Diagram data={q.diagram}/>}
 <Rich text={q.explanation}/>
 </section>
}
