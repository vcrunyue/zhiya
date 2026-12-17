// The threshold, not the displayed order, identifies an award across releases.
const curves={
 普通:[10,20,40,80,150],
 进阶:[20,40,80,150,300],
 困难:[30,60,120,250,500],
 长期:[50,100,200,500,1000],
 传说:[100,200,500,1000,2000],
 里程碑:[50,150,300,600,1200]
}
// Ordered by hall category. Reward sustained effort more than repeatable actions.
export const rewardBands={
 第一片叶:'普通',百题里程:'里程碑',稳扎稳打:'长期',独当一面:'困难',
 开拓者:'进阶',知识地图:'长期',多面手:'普通',积少成多:'困难',
 时间收藏家:'长期',学习日历:'长期',七日坚持:'传说',今日事毕:'困难',
 心无旁骛:'困难',一小时约定:'长期',双科同行:'进阶',十题小目标:'进阶',
 回头看:'进阶',温故知新:'传说',攻克难点:'长期',按时赴约:'困难',
 记忆加固:'困难',再想一步:'普通',举一反三:'普通',复习习惯:'困难',
 五分积累:'普通',基础扎实:'普通',渐入佳境:'进阶',迎难而上:'困难',
 高阶突破:'困难',勇攀高峰:'长期',初露锋芒:'进阶',压轴高手:'传说',
 专项通关:'进阶',小试身手:'普通',单元过关:'进阶',考场历练:'困难',
 满分答卷:'传说',小测全对:'进阶',单元全对:'困难',满分收藏家:'长期',
 数学小能手:'困难',英语小达人:'困难',计算能手:'普通',生活数学:'进阶',
 环环相扣:'困难',图形观察员:'进阶',方程解谜:'进阶',单词侦探:'普通'
}
export const tierKey=(name,n)=>name+':'+n
export function tierPoints(name,steps,index){
 return curves[rewardBands[name]][index]
}
// Derived from saved attempts. A resumed round has the same id and counts once.
export function achievements(s){
 const exams=s.exams.filter(e=>e.status==='finished'&&!e.retake)
 const work=[...s.history,...s.tasks]
 const all=[...work,...exams.flatMap(e=>e.items)]
 const done=all.filter(i=>i.done&&!i.pending&&i.attempts.some(a=>a.answer?.trim()))
 const right=done.filter(i=>i.correct)
 const independent=i=>i.correct&&i.attempts.length===1&&!i.hints.length&&!i.sharedHint
 const solo=right.filter(independent)
 const subjects=new Map(s.lessons.map(l=>[l.id,l.subject]))
 const subject=i=>subjects.get(i.question.lessonId)
 const count=(list,fn)=>list.filter(fn).length
 const unique=(list,key=i=>i.question.id)=>new Set(list.map(key)).size
 const type=(...types)=>count(right,i=>types.includes(i.question.type))
 const group=(list,key)=>{
   const map=new Map()
   for(const i of list){
     const k=key(i)
     if(!map.has(k))map.set(k,[])
     map.get(k).push(i)
   }
   return [...map.values()]
 }
 const date=i=>i.attempts.at(-1)?.at!=null?new Date(i.attempts.at(-1).at+28800000).toISOString().slice(0,10):i.date
 const days=group(done,date).sort((a,b)=>date(a[0]).localeCompare(date(b[0])))
 let longest=0,streak=0,last=0
 for(const day of days){
   const d=Date.parse(date(day[0]))
   streak=d-last===86400000?streak+1:1
   last=d
   longest=Math.max(longest,streak)
 }
 const minutes=list=>Math.floor(list.reduce((t,i)=>t+(i.seconds||0),0)/60)
 const tasks=group(work.filter(i=>['daily','review'].includes(i.kind)),i=>i.date)
 const rounds=group(work.filter(i=>i.round),i=>i.round).filter(r=>r.every(i=>i.done&&!i.pending))
 const tests=rounds.filter(r=>r[0].kind==='test')
 const perfect=r=>r.length>0&&r.every(i=>independent(i)&&i.attempts[0].answer?.trim())
 const full=count(exams,e=>perfect(e.items))
 const reviews=done.filter(i=>i.kind==='review')
 const mistakes=new Set(),revisited=[],fixed=[]
 const timeline=all.filter(i=>!i.pending&&i.attempts.length).sort((a,b)=>a.attempts[0].at-b.attempts[0].at)
 for(const i of timeline){
   const id=i.question.id
   if(mistakes.has(id)&&i.done){
     revisited.push(i)
     if(independent(i))fixed.push(i)
   }
   if(i.attempts.some(a=>a.correct===false&&a.answer?.trim()))mistakes.add(id)
 }
 const passed=Math.max(unique(fixed.filter(i=>i.kind==='review')),s.reviews.filter(r=>r.wrong&&r.stage>=1).length)
 const small=[1,5,10,25,50], medium=[5,10,30,60,120], big=[10,50,100,250,500]
 const levels=[100,300,500,1000,2000]
 const card=(name,goal,value,steps=[1],unit='题')=>({
   name,goal,value,steps,unit,band:rewardBands[name],bonuses:steps.map((_,k)=>tierPoints(name,steps,k)),
   stage:count(steps,n=>value>=n||!!s.wallet.badges?.[tierKey(name,n)])
 })
 const times=(name,goal,value,steps=small)=>card(name,goal,value,steps,'次')
 const bySubject=key=>right.filter(i=>subject(i)===key)
 return {
   足迹:[
     card('第一片叶','完成第一题',done.length),
     card('百题里程','累计完成',done.length,levels),
     card('稳扎稳打','累计答对',right.length,levels),
     card('独当一面','无提示一次答对',solo.length,big),
     card('开拓者','完成不同单元的练习',unique(done,i=>s.lessons.find(l=>l.id===i.question.lessonId)?.unit),[2,5,10,20,30],'个'),
     card('知识地图','答对不同知识点的题',unique(right,i=>i.question.lessonId),[1,5,15,30,60],'个'),
     card('多面手','答对不同题型',unique(right,i=>i.question.type),[3,5,8,12,15],'种'),
     card('积少成多','累计答题积分',Math.max(0,s.wallet.total-(s.wallet.bonusTotal||0)),[100,500,2000,8000,20000],'分')
   ],
   坚持:[
     card('时间收藏家','累计专注',minutes(done),[60,300,900,2400,4800],'分钟'),
     card('学习日历','累计学习',days.length,[1,7,30,90,180],'天'),
     card('七日坚持','最长连续学习',longest,[7,14,30,60,100],'天'),
     card('今日事毕','完成当天全部任务',count(tasks,r=>r.every(i=>i.done&&!i.pending)),small,'天'),
     card('心无旁骛','每天专注满 30 分钟',count(days,r=>minutes(r)>=30),small,'天'),
     card('一小时约定','每天专注满 60 分钟',count(days,r=>minutes(r)>=60),small,'天'),
     card('双科同行','同一天学习数学和英语',count(days,r=>r.some(i=>subject(i)==='math')&&r.some(i=>subject(i)==='english')),small,'天'),
     card('十题小目标','一天独立答对至少 10 题',count(days,r=>count(r,independent)>=10),small,'天')
   ],
   复习:[
     card('回头看','复练错题的天数',unique(revisited,date),[1,5,10,20,40],'天'),
     card('温故知新','通过到期复习的不同错题',passed,[30,50,100,200,500]),
     card('攻克难点','重新独立答对不同错题',unique(fixed),medium),
     card('按时赴约','完成到期复习',reviews.length,big),
     card('记忆加固','独立答对到期复习',count(reviews,independent),medium),
     card('再想一步','首次答错后本题改对',count(right,i=>i.attempts.length>1),small),
     card('举一反三','借助提示后答对',count(right,i=>i.hints.length||i.sharedHint),small),
     card('复习习惯','有复习记录的天数',unique(reviews,date),small,'天')
   ],
   挑战:[
     card('五分积累','单题实得 5 分',count(done,i=>i.points===5),[1,10,30,60,100]),
     ...['基础扎实','渐入佳境','迎难而上','高阶突破','勇攀高峰'].map((name,k)=>
       card(name,'独立答对'+'一二三四五'[k]+'星题',count(solo,i=>i.question.level===k+1),k<3?[1,10,50,150,300]:small)),
     card('初露锋芒','答对每日挑战',count(right,i=>i.kind==='dailyChallenge'),small),
     card('压轴高手','答对每周挑战',count(right,i=>i.kind==='weeklyChallenge'),[1,3,8,16,32])
   ],
   测试:[
     times('专项通关','完成整轮专项练习',count(rounds,r=>r[0].mode==='practice')),
     times('小试身手','完成知识点测试',count(tests,r=>r[0].mode==='quiz')),
     times('单元过关','完成单元自测',count(tests,r=>r[0].mode==='unit')),
     times('考场历练','完成正式考试',exams.length),
     times('满分答卷','正式考试满分',full),
     times('小测全对','知识点测试独立全对',count(tests,r=>r[0].mode==='quiz'&&perfect(r))),
     times('单元全对','单元自测独立全对',count(tests,r=>r[0].mode==='unit'&&perfect(r))),
     times('满分收藏家','测试与正式考试独立全对',full+count(tests,perfect),[1,5,15,30,60])
   ],
   学科:[
     card('数学小能手','答对数学题',bySubject('math').length,big),
     card('英语小达人','答对英语题',bySubject('english').length,big),
     card('计算能手','答对计算题',type('calculate'),medium),
     card('生活数学','答对应用题',type('application'),big),
     card('环环相扣','一题多问全部答对',type('multipart'),medium),
     card('图形观察员','答对图形题',type('geometry'),small),
     card('方程解谜','答对方程题',type('equation'),small),
     card('单词侦探','答对听写或拼写题',type('dictation','spell'),small)
   ]
 }
}
