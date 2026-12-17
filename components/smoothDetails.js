// Older tablet browsers cannot transition ::details-content to its intrinsic height.
export function smoothDetails(){
 if(CSS.supports('selector(details::details-content)')&&CSS.supports('interpolate-size:allow-keywords'))return
 const pending=new WeakMap()
 function toggle(e){
  const summary=e.target.closest('summary'),el=summary?.parentElement
  if(!el?.matches('details:not(.course-more)')||e.defaultPrevented||e.target.closest('a,button,input,select,textarea'))return
  if(!el.animate||document.documentElement.dataset.motion==='off'||matchMedia('(prefers-reduced-motion:reduce)').matches)return
  e.preventDefault()
  const last=pending.get(el),opening=!(last?.opening??el.open)
  const from=el.offsetHeight
  last?.animation.cancel()
  el.open=opening
  const to=el.offsetHeight
  el.open=true
  const animation=el.animate([{height:from+'px',overflow:'hidden'},{height:to+'px',overflow:'hidden'}],{duration:300,easing:'cubic-bezier(.22,.8,.27,1)'})
  pending.set(el,{animation,opening})
  animation.onfinish=()=>{
   if(pending.get(el)?.animation===animation){
    el.open=opening
    pending.delete(el)
   }
  }
 }
 document.addEventListener('click',toggle)
 return ()=>document.removeEventListener('click',toggle)
}
