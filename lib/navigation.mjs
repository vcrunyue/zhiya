// The hash is local to the browser. Only stable page and work identifiers go
// into a URL. No answers, scores, credentials or personal names are persisted.
const tabs={
 english:['course','words'], review:['mistakes','due'],
 wallet:['growth','flow','requests'], achievements:['steps','habits','review','challenge','tests','subjects'],
 bank:['questions','lessons'], papers:['list','new'], grading:['pending','graded'],
 overview:['day','week','month']
}
const courses=['math','english']
const unitsOf=(s,page)=>[...new Set(s.lessons.filter(l=>l.subject===page).map(l=>l.unit))]
const records=s=>[...s.tasks,...s.history,...s.exams.flatMap(e=>e.items)]
export function routeHash({page,selection={},practice}){
 const path=[page]
 const params=new URLSearchParams()
 if(courses.includes(page)){
   if(selection.lessonId)path.push(selection.lessonId)
   else if(selection.unitId)params.set('unit',selection.unitId)
 }
 if(tabs[page]?.includes(selection.tab)&&selection.tab!==tabs[page][0])params.set('tab',selection.tab)
 if(page==='english'&&selection.tab==='words'&&selection.word)params.set('word',String(selection.word+1))
 if(page==='english'&&selection.focus)params.set('focus',selection.focus)
 if(practice){
   if(practice.examId)params.set('exam',practice.examId)
   const id=practice.ids?.[practice.start||0]
   if(id)params.set('q',id)
   if(practice.summary)params.set('summary','1')
 }
 return '#/'+path.map(encodeURIComponent).join('/')+(params.size?'?'+params:'')
}
export function normalizeSelection(s,page,selection){
 const next={...selection}
 if(!courses.includes(page)){delete next.lessonId;delete next.unitId}
 else{
   const lesson=s.lessons.find(l=>l.id===next.lessonId&&l.subject===page)
   const units=unitsOf(s,page)
   if(!lesson)delete next.lessonId
   next[page]=lesson?.unit||(units.includes(next[page])?next[page]:units[0])
   const unit=units.indexOf(next[page])
   next.unitId=unit>0?unit+1:undefined
 }
 if(!tabs[page]?.includes(next.tab)||next.lessonId)delete next.tab
 if(page!=='english'||!next.lessonId||!/^e\d+-[1-5]$/.test(next.focus)||!next.focus.startsWith(next.lessonId+'-'))delete next.focus
 if(next.tab!=='words')delete next.word
 return next
}
export function practiceGroup(s,item,stored){
 const exam=s.exams.find(e=>e.items.some(i=>i.id===item.id))
 if(exam){
   if(!['running','finished'].includes(exam.status))return null
   return {examId:exam.status==='running'?exam.id:undefined,ids:exam.items.map(i=>i.id)}
 }
 let group=[item]
 if(item.round)group=s.history.filter(i=>i.round===item.round&&item.mode===i.mode)
 else if(item.bundle)group=s.history.filter(i=>i.bundle===item.bundle)
 else if(['daily','review'].includes(item.kind)){
   if(!s.tasks.some(i=>i.id===item.id))return null
   group=s.tasks
 }
 const ids=group.map(i=>i.id)
 const valid=Array.isArray(stored)&&stored.includes(item.id)&&new Set(stored).size===stored.length&&stored.every(id=>ids.includes(id))
 return {ids:valid?stored:ids,round:item.round,mode:item.mode}
}
export function readRoute(hash,s,links,stored){
 let [path,search]=hash.slice(1).split('?')
 const [name,id]=path.replace(/^\//,'').split('/')
 const page=links.some(([key])=>key===name)?name:links[0][0]
 const params=new URLSearchParams(search)
 let lessonId
 try{if(id)lessonId=decodeURIComponent(id)}catch{}
 const selection=normalizeSelection(s,page,{
   lessonId,[page]:courses.includes(page)?unitsOf(s,page)[Number(params.get('unit'))-1]:undefined,
   tab:params.get('tab'),word:Math.max(0,Math.min(s.words.length-1,Math.trunc(Number(params.get('word'))-1)||0))
 })
 if(page==='english'&&selection.lessonId&&params.get('focus')?.startsWith(selection.lessonId+'-')&&/^e\d+-[1-5]$/.test(params.get('focus')))selection.focus=params.get('focus')
 const route={page,selection,practice:null}
 if(page!==name||s.user.role!=='child'||!['home','math','english','review','exams'].includes(page))return route
 const q=params.get('q')
 if(!q)return route
 const item=records(s).find(i=>i.id===q)
 if(!item||selection.lessonId&&item.question.lessonId!==selection.lessonId)return route
 const p=practiceGroup(s,item,stored)
 if(!p||params.has('exam')&&params.get('exam')!==p.examId)return route
 if(!item.done&&['speaking','steps','photo','recording'].includes(item.question.type))return route
 route.practice={...p,start:p.ids.indexOf(q),summary:!p.examId&&params.get('summary')==='1'}
 return route
}
