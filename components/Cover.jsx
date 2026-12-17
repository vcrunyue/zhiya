import {useRef,useState} from 'react'
import {X,LockKeyhole} from 'lucide-react'
import {Bear} from './Landscape'
import {covers} from '../lib/covers.mjs'

function Reader({id,fur}){
 if(id==='bear')return <g transform="translate(0 81) scale(.59)"><Bear/></g>
 const bunny=id==='rabbit',dog=id==='dog',ice=id==='penguin',lime=id==='lime',cat=id==='cat',panda=id==='panda'
 const ink=ice?'#344461':lime?'#476d45':'#684234'
 return <g stroke={ink} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" fill={fur}>
 {lime&&<path d="M25 44C119 91 109 4 80 22S90 59 89 34" fill="none" stroke={fur} strokeWidth="16"/>}
 <ellipse cy="40" rx="54" ry="43"/>
 {[-1,1].map(n=><g key={n} transform={'scale('+n+' 1)'}>
 {!ice&&!lime&&(bunny?<><ellipse cx="28" cy="-76" rx="15" ry="39" transform="rotate(10 28 -76)"/><ellipse cx="28" cy="-80" rx="7" ry="25" fill="#ffb5a9" stroke="none" transform="rotate(10 28 -76)"/></>:dog?<ellipse cx="53" cy="-23" rx="20" ry="34" fill="#af714a" transform="rotate(-25 53 -23)"/>:<><path d="M17 -51Q57 -97 57 -70L54 -26Z"/><path d="M30 -50L49 -67L48 -38Z" fill="#f4a08b" stroke="none"/></>)}
 <ellipse cx="42" cy="68" rx="19" ry="15"/>
 </g>)}
 <path d="M-61 -15Q-59 -64 0 -64T61 -15C74 43 -74 43 -61 -15Z"/>
 {cat&&<path d="M-16 -60l4 10M0 -61v14M16 -60l-4 10" stroke="#df904f" strokeWidth="6"/>}
 {[-1,1].map(n=><g key={n} transform={'scale('+n+' 1)'}>
 {ice?<ellipse cx="19" cy="-10" rx="30" ry="32" fill="ivory" stroke="none"/>:(panda||id==='fox')?<path d="M-1 7Q38 -13 61 -14Q64 24 -1 25Z" fill="#fff5dc" stroke="none"/>:null}
 {(dog&&n===1||panda)&&<ellipse cx="25" cy="-21" rx="17" ry="18" stroke="none" fill={dog?'#d79661':'#7a3729'}/>}
 {lime&&<circle cx="28" cy="-44" r="23" fill="#ffffd9"/>}
 <g transform={lime?'translate(5 -24) scale(1.1)':''}>
 <ellipse cx="22" cy="-18" rx="5" ry="6.6" fill="#412f30" stroke="none"/><circle cx="21" cy="-20" r="1.9" fill="white" stroke="none"/></g>
 <ellipse cx="39" cy="-3" rx="9" ry="5" stroke="none" fill="#fa8f81" opacity=".68"/>
 {cat&&<path d="M49 -5l20 -4M49 1l20 5" strokeWidth="1.5"/>}
 </g>)}
 {ice?<path d="M-10 -5Q0 -13 10 -5L0 4Z" fill="#f5af45"/>:<>{!lime&&<path d="M-5 -8Q0 -11 5 -8L0 -4Z" fill={ink}/>}<path d="M-10 -2Q-5 5 0 -2Q5 5 10 -2" fill="none"/></>}
 <path d="M0 32Q-21 20 -46 22V66Q-20 65 0 76Q20 65 46 66V22Q21 20 0 32Z" fill="#fff9e5"/>
 <path d="M0 37L-48 27V70L0 79L48 70V27Z" fill={lime||ice?'#eb9760':'#68aa98'}/><path d="M0 37V78"/>
 <path d="M20 56Q11 42 28 43Q31 54 20 56" fill="#ffebac" stroke="none"/>
 {[-1,1].map(n=><ellipse key={n} cx={47*n} cy="49" rx="12" ry="10"/>)}
 </g>
}
function Scene({animal}){
 const {id,sky,land}=animal
 return <svg aria-hidden="true" viewBox="0 0 440 250" preserveAspectRatio="xMidYMax meet">
 <rect width="440" height="250" fill={sky}/>
 <circle cx="131" cy="56" r="32" fill="#fff7d1"/>
 {id==='cat'&&<circle cx="144" cy="46" r="30" fill={sky}/>}
 <path d="M35 90q-8-14 14-14q10-34 35-8q22-5 25 22ZM317 65q-2-20 17-17q20-37 42 2q25-2 24 15Z" fill="white" opacity=".68"/>
 <path d="M0 170Q105 83 246 151Q372 95 440 117V250H0Z" fill={land} opacity=".65"/>
 {[83,134,348,402].map((x,i)=><g key={x} transform={'translate('+x+' '+(169+i%2*13)+') scale('+(i===3?1.3:.88)+')'}>
 {id==='penguin'?<path d="M-70 0L0 -84L75 0" fill="white"/>:id==='cat'?<path d="M-23 0V-50L0 -72L23 -50V0" fill="#7779a5"/>:id==='lime'||id==='panda'?<path d="M0 0V-118M0 -70Q-36 -68 -31 -96Q-3 -94 0 -70M0 -44Q32 -46 28 -66Q0 -56 0 -44" stroke="#498768" strokeWidth="5" fill="#6da970"/>:<><path d="M0 0V-60" stroke="#89664e" strokeWidth="5"/><path d={id==='fox'?'M0 -105L-35 -20H35Z':'M0 -95C-35 -96 -55 -16 0 -16S35 -96 0 -95'} fill={id==='rabbit'?'#efacaa':i%2?'#72ad84':'#599674'}/></>}
 </g>)}
 {id==='dog'&&<path d="M322 130Q378 111 362 40L379 19L395 44L367 63L362 40" fill="#ff9674" stroke="#bd784d"/>}
 <path d="M0 181Q120 134 258 175Q347 158 440 155V250H0Z" fill={land}/>
 <ellipse cx="239" cy="222" rx="94" ry="11" fill="#365547" opacity=".16"/>
 <g transform="translate(239 144)"><g className="reader"><Reader {...animal}/></g></g>
 {[105,129,157,323,356,398].map((x,i)=><g key={x} transform={'translate('+x+' '+(219+i%3*9)+')'}><path d="M0 8V-9M0 4L-7 -2" stroke="#649468" strokeWidth="3"/><path d="M-9 -14H9M0 -23V-5" stroke={i%2?'#fff9dc':'#ffc580'} strokeWidth="8" strokeLinecap="round"/><circle cy="-14" r="4" fill="#e7944f"/></g>)}
 </svg>
}
export default function Cover({s,act}){
 const dialog=useRef(null),[busy,setBusy]=useState(false)
 const current=covers.find(c=>c.id===s.user.prefs.cover&&c.rank<=s.rank.index)||covers[0]
 async function pick(id){
  setBusy(true)
  try{if(id!==current.id)await act('cover',{id});dialog.current?.close()}
  catch{/* The shared request handler shows the error. */}
  finally{setBusy(false)}
 }
 return <>
 <button className="cover-art" style={{'--sky':current.sky}} aria-label={'更换封面，当前是'+current.name} onClick={()=>dialog.current.showModal()}><Scene key={current.id} animal={current}/></button>
 <dialog className="covers" ref={dialog} aria-label="选择封面" onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
 <section><header className="row"><h2 className="grow">选择封面</h2><button aria-label="关闭" onClick={()=>dialog.current.close()}><X size={18}/></button></header>
 <div>{covers.map(c=><button key={c.id} aria-pressed={current===c} disabled={busy||c.rank>s.rank.index} onClick={()=>pick(c.id)}>
 <Scene animal={c}/><strong>{c.name}</strong>
 {c.rank>s.rank.index&&<small><LockKeyhole size={12}/>{['黑铁','青铜','白银','黄金','铂金','钻石'][c.rank]}解锁</small>}
 </button>)}</div></section></dialog>
 </>
}
