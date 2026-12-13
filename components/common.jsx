import katex from 'katex'
import {useState,useRef,useEffect} from 'react'
import {Volume2,Mic,Square,Star} from 'lucide-react'
export function Rich({text=''}){return <span style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{String(text).split('$').map((v,i)=>i%2?<span key={i} dangerouslySetInnerHTML={{__html:katex.renderToString(v,{throwOnError:false,trust:false,maxSize:10})}}/>:v)}</span>}
export async function upload(file){
 const r=await fetch('/api',{method:'POST',headers:{'X-Zhiya':'1','Content-Type':file.type.split(';')[0]},body:file})
 const data=await r.json();if(!data.url)throw Error(data.error||'上传失败');return data.url
}
export const defaults={theme:0,mode:'auto',motion:'light',volume:50,speech:90,rate:0.9,size:16,tap:true,result:true,prize:true,celebrate:true}
let ac
export function sound(prefs,kind){
 const p={...defaults,...prefs}
 if(!p.volume||!p[kind==='tap'?'tap':['yes','no'].includes(kind)?'result':'prize'])return
 try{
 ac??=new AudioContext()
 if(ac.state==='suspended')ac.resume()
 const notes=({tap:[510],yes:[659,988],no:[320,260],gain:[784,1047,1319],star:[523,659,784,1047],win:[392,523,659,784,1047,1319]})[kind]
 notes.forEach((n,i)=>{
 const a=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.105
 a.frequency.value=n;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p.volume*(kind==='tap'?.00035:.0014),t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+(kind==='tap'?.085:.39));a.connect(g).connect(ac.destination);a.start(t);a.stop(t+.4)
 })
 }catch{}
}
export function Speak({text,prefs,label='美式朗读'}){
 const [error,set]=useState(false)
 function play(){
 try{
 const s=window.speechSynthesis;s.cancel()
 const v=new SpeechSynthesisUtterance(text);v.lang='en-US';v.rate=prefs.rate;v.volume=prefs.volume===0?0:prefs.speech/100
 const voice=s.getVoices().find(x=>x.lang==='en-US');if(voice)v.voice=voice
 v.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))set(true)}
 set(false);s.speak(v)
 }catch{set(true)}
 }
 return <><button onClick={play}><Volume2/>{label}</button>{error&&<small>设备未提供可用语音，请检查美式英语语音包</small>}</>
}

export function Recorder({onChange,value}){
 const ref=useRef(),[status,set]=useState('')
 useEffect(()=>()=>{if(ref.current){ref.current.onstop=null;ref.current.stream.getTracks().forEach(t=>t.stop())}},[])
 async function record(){
 try{
 const stream=await navigator.mediaDevices.getUserMedia({audio:true}), rec=new MediaRecorder(stream)
 ref.current=rec;let data=[]
 rec.ondataavailable=e=>data.push(e.data)
 rec.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());set('上传中');try{onChange(await upload(new Blob(data,{type:rec.mimeType})));set('')}catch(e){set(e.message)}}
 rec.start();set('录音中');setTimeout(()=>{if(rec.state==='recording')rec.stop()},60000)
 }catch{set('请在本机或 HTTPS 页面允许使用麦克风')}
 }
 return <div className="row">{status==='录音中'?<button onClick={()=>ref.current?.stop()}><Square/>结束录音</button>:<button disabled={status==='上传中'} onClick={record}><Mic/>录制跟读</button>}<small>{status||'最长 60 秒'}</small>{value&&<audio controls src={value}/>}</div>
}
export function Bar({v}){return <div className="bar"><i style={{width:Math.max(0,Math.min(100,v||0))+'%'}}/></div>}
export function Stars({n}){return <span className="stars">{[1,2,3,4,5].map(i=><Star key={i} size={17} color={i<=n?'#e1a33b':'var(--line)'} fill={i<=n?'#ffc45e':'var(--line)'}/>)}</span>}
export const lesson=(s,q)=>s.lessons.find(l=>l.id===q.lessonId)||{title:'历史课程'}
export const items=s=>[...s.tasks,...s.history,...s.exams.flatMap(e=>e.items)]
export const when=t=>new Date(t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
export const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random()
export const types={multipart:'一题多问',single:'单选',multiple:'多选',judge:'判断',fill:'填空',blanks:'多空填空',sort:'排序',match:'连线配对',calculate:'计算',equation:'方程',application:'应用',geometry:'图形',dictation:'听写',spell:'拼写',cloze:'完形填空',reading:'阅读理解',translation:'翻译',writing:'写作',speaking:'跟读',steps:'过程题'}

