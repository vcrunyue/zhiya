// Board coordinates are independent of screen density, canvas width and zoom.
// Old drawings had no IDs. Their stable IDs allow them to participate in undo.
export const tools=['pen','erase','line','rect','circle','triangle']
const validId=id=>typeof id==='string'&&/^[\w.-]{1,96}$/.test(id)
function validStroke(s){
 return !!s&&validId(s.id)&&tools.includes(s.tool)&&/^#[0-9a-f]{6}$/i.test(s.color)&&
   Number.isFinite(s.width)&&s.width>=1&&s.width<=80&&Array.isArray(s.points)&&
   s.points.length>=1&&s.points.length<=25000&&s.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=50000))
}
export function readStrokes(raw,strict=false){
 if(!raw)return []
 try{
   const data=typeof raw==='string'?JSON.parse(raw):raw
   if(!Array.isArray(data)||data.length>5000)throw Error()
   const strokes=data.map((line,i)=>({id:'old-'+i,tool:'pen',...line}))
   if(strokes.some(s=>!validStroke(s))||new Set(strokes.map(s=>s.id)).size!==strokes.length)throw Error()
   return strokes
 }catch{
   if(strict)throw Error('草稿数据无效，请重新打开')
   return []
 }
}
export function mergeStrokes(lines,ops,check=false){
 const map=new Map(lines.map(line=>[line.id,line]))
 if(!Array.isArray(ops)||ops.length>5000)throw Error('草稿变更过多，请分批同步')
 for(const op of ops){
   const {add=[],remove=[]}=op||{}
   if(!Array.isArray(add)||!Array.isArray(remove)||check&&(!remove.every(validId)||!add.every(validStroke)))throw Error('无效的笔迹')
   // Clearing removes the strokes the author saw. Concurrent additions survive.
   for(const id of remove)map.delete(id)
   for(const s of add)if(!map.has(s.id))map.set(s.id,s)
 }
 if(map.size>5000)throw Error('草稿笔画太多了，请清理部分笔迹')
 return [...map.values()]
}
export function boardTransform(lines,width,height){
 let radiusX=400,radiusY=350
 for(const line of lines)for(const [x,y] of line.points){
   radiusX=Math.max(radiusX,Math.abs(x-400))
   radiusY=Math.max(radiusY,Math.abs(y-350))
 }
 const scale=Math.min(width/(radiusX*2),height/(radiusY*2))||1
 return {scale,x:width/2-400*scale,y:height/2-350*scale}
}
export function drawStroke(ctx,s){
 const [a,b=a]=s.points
 const [x,y]=a,[u,v]=b
 ctx.globalCompositeOperation=s.tool==='erase'?'destination-out':'source-over'
 ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=s.width;ctx.strokeStyle=s.color
 ctx.beginPath()
 if(s.tool==='rect')ctx.rect(x,y,u-x,v-y)
 else if(s.tool==='circle')ctx.arc((x+u)/2,(y+v)/2,Math.min(Math.abs(u-x),Math.abs(v-y))/2,0,2*Math.PI)
 else if(s.tool==='triangle'){
   ctx.moveTo((x+u)/2,y);ctx.lineTo(x,v);ctx.lineTo(u,v);ctx.closePath()
 }else{
   ctx.moveTo(x,y)
   if(s.points.length===1)ctx.lineTo(x+.01,y)
   else for(let j=1;j<s.points.length;j++)ctx.lineTo(...s.points[j])
 }
 ctx.stroke()
 ctx.globalCompositeOperation='source-over'
}
export function draftFrame(item,rev){
 const version=item.draftRev||0
 const meta={rev:version,version:item.question?.version,done:item.done,attempts:item.attempts.length,hasSketch:!!item.sketch}
 return rev===version?{...meta,same:true}:{...meta,sketch:item.sketch||'',draft:item.draft||''}
}
export function changeDraft(i,p,now){
 const previous=i.draftRev||0
 if(p.batch&&!validId(p.batch))throw Error('无效的批次')
 // A submitted exercise accepts only fresh stroke operations, never answer text or a replacement canvas.
 if(i.done&&(i.kind==='exam'||p.afterSubmit!==true||p.version!==i.question.version||
   p.attempts!==i.attempts.length||p.draft!==undefined||p.sketch!==undefined||!Array.isArray(p.ops)||!p.ops.length))return {expired:true}
 if(!i.done&&p.afterSubmit)return {expired:true}
 if(p.attempts!==undefined&&p.attempts!==i.attempts.length)return {expired:true}
 if(p.batch&&i.draftBatches?.includes(p.batch))return draftFrame(i)
 if(p.draft!==undefined){
   if(typeof p.draft!=='string'||p.draft.length>100000)throw Error('草稿过长')
   i.draft=p.draft
 }
 if(p.ops!==undefined||p.sketch!==undefined){
   if(p.ops===undefined&&previous&&p.rev!==previous)throw Error('草稿已更新，请刷新页面')
   const lines=p.ops===undefined?readStrokes(p.sketch,true):mergeStrokes(readStrokes(i.sketch,true),p.ops,true)
   const encoded=lines.length?JSON.stringify(lines):''
   if(encoded.length>2000000)throw Error('草图过大，请清理部分笔迹')
   i.sketch=encoded
   i.sketchAt=now
 }
 if(p.batch)i.draftBatches=[p.batch,...i.draftBatches||[]].slice(0,5)
 i.draftRev=previous+1
 // Except when another device has changed the base, acknowledge tiny deltas.
 return draftFrame(i,p.rev===previous?i.draftRev:null)
}
