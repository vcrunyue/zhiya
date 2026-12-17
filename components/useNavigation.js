import {useState,useEffect,useRef} from 'react'
import {normalizeSelection,readRoute,routeHash} from '../lib/navigation.mjs'

const initial={page:'',selection:{},practice:null}
export function useNavigation(last,linksFor,menu){
 const [route,update]=useState(initial)
 const current=useRef(initial)
 const at=useRef('')
 function show(next,replace=false,scroll=true){
   const hash=routeHash(next)
   const same=location.hash===hash
   const state={...history.state,zyFrom:replace||same?history.state?.zyFrom:location.hash,zyList:next.practice?.ids}
   history[replace||same?'replaceState':'pushState'](state,'',hash)
   at.current=hash
   current.current=next
   update(next);menu(false)
   if(scroll)window.scrollTo(0,0)
 }
 function restore(s){
   const next=readRoute(location.hash,s,linksFor(s),history.state?.zyList)
   show(next,true)
 }
 function reset(logout){
   if(logout)history.replaceState({...history.state,zyList:null,zyFrom:null},'',location.pathname+location.search)
   at.current=''
   current.current=initial;update(initial);menu(false)
 }
 useEffect(()=>{
   const back=()=>{if(last.current&&location.hash!==at.current)restore(last.current)}
   window.addEventListener('popstate',back)
   window.addEventListener('hashchange',back)
   return ()=>{window.removeEventListener('popstate',back);window.removeEventListener('hashchange',back)}
 },[])
 function go(page){
   const s=last.current
   if(!s||!linksFor(s).some(([id])=>id===page))return
   const {math,english}=current.current.selection
   show({page,selection:normalizeSelection(s,page,{math,english}),practice:null})
 }
 function setSelection(updater,replace=false){
   const old=current.current
   const next={...old,selection:normalizeSelection(last.current,old.page,updater(old.selection))}
   const up=old.selection.lessonId&&!next.selection.lessonId
   if(up&&history.state?.zyFrom===routeHash(next)){history.back();return}
   show(next,replace||!!up,!!up||!!next.selection.lessonId||old.selection.tab!==next.selection.tab)
 }
 function play(session){
   const old=current.current
   if(!session){
     if(!old.practice)return
     const next={...old,practice:null}
     if(history.state?.zyFrom===routeHash(next)){history.back();return}
     show(next,true)
     return
   }
   const ids=session.ids||last.current.exams.find(e=>e.id===session.examId)?.items.map(i=>i.id)
   if(!ids?.length)return
   show({...old,practice:{...session,ids,start:session.start||0}},!!old.practice)
 }
 return {...route,restore,reset,go,play,setSelection,setTab:tab=>setSelection(prev=>({...prev,tab}))}
}
