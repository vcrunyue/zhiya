// Stable source IDs keep card membership independent of question order.
export const branches=[
 ['字母与发音',[1,2,3]],['词汇与搭配',[4,16,17,18]],
 ['词性与用法',[5,6,7,8,9,13,14]],['句子与时态',[10,11,12,15,24]],
 ['听说读写',[19,20,21,22,23]]
]
export const topics={}
let topic
for(const line of `1 字母入门
大小写配对|同一个字母有两种写法，先把它们认成一对。|A a, B b, C c.|大写在前，小写在后。|p1 p2 p3 0 5 p4 p5 p6 p7 9
字母的邻居|26 个字母按固定顺序排，背一小段就能找邻居。|H, I, J.|I 在 H 和 J 中间。|p1 p2 1 4 6 7 p3 p4 p5 11
五个元音字母|先认这五个常用元音字母，再找它们的小写。|A E I O U.|小写是 a e i o u。|p1 p2 p3 8 p4 p5 p6 p7 p8 10
单词怎么排序|先比首字母，相同再比第二个字母。|bag, bed, bus.|书包、床、公交车。|p1 p2 p3 p4 p5 p6 p7 2 14 17
什么时候大写|句首、人名、地名、星期的首字母要大写，单独的 I 也要大写。|I am Sam.|我是萨姆。|p1 p2 p3 3 12 13 15 16 18 19
2 元音与拼读
短元音听辨|听词中间的声音，先跟读，再找同音。|cat, bed, fish, cup.|猫、床、鱼、杯子。|p1 p2 p3 0 4 6 10 p4 p5 16
字母 a 的两种声音|比较 cap 和 cape，末尾不发音的 e 常让 a 读字母名。|cap, cape, cake.|帽子、披风、蛋糕。|p1 p2 p3 5 p4 p5 p6 2 7 11
字母 i 的两种声音|pin 中的 i 短促，pine 中的 i 读字母名。|pin, pine, bike.|别针、松树、自行车。|p1 p2 p3 p4 p5 p6 3 12 13 15
词尾不发音的 e|试着加上 e 再读。这个规律很常见，也有例外。|hop, hope, home.|跳、希望、家。|p1 p2 p3 1 8 9 14 17 18 19
3 相近的声音
短音 /ɪ/|嘴放松，声音短促，听听 sit 中间的音。|sit, big, kid.|坐、大的、小孩。|p1 p2 0 4 7 p3 p4 9 12 15
长音 /iː/|嘴角稍向两边拉，ee 和 ea 常发这个音。|tree, feet, team.|树、双脚、队伍。|p1 p2 p3 5 p4 p5 1 11 13 16
相近单词辨音|先听中间的元音，别只看开头和结尾。|ship, sheep, sit, seat.|船、绵羊、坐、座位。|p1 p2 p3 6 p4 p5 2 8 10 19
放进句子里听|边听边想意思。sit 是动作，seat 可以指座位。|Please sit in your seat.|请坐到你的座位上。|p1 p2 p3 p4 p5 p6 3 14 17 18
4 日常生活
三餐怎么说|从早到晚记三个餐名。|breakfast, lunch, dinner.|早餐、午餐、晚餐。|p1 p2 0 1 4 7 2 12 13 3
食物与饮料|用 have 加食物说吃什么、喝什么。|I have milk and bread.|我喝牛奶、吃面包。|p1 p2 5 p3 p4 p5 14 15 16 p6
一天里的时间|noon 是正午，half past 表示几点半。|It's half past seven.|现在七点半。|p1 p2 p3 6 p4 p5 8 9 p6 19
说说用餐习惯|先说谁吃哪一餐，再说时间或地点。|We have lunch at school.|我们在学校吃午餐。|p1 p2 p3 p4 p6 10 11 p5 17 18
16 常用短语
每天做的事|把动词和后面的词一起记。|I do my homework.|我做家庭作业。|p1 p2 p3 0 3 p4 p5 13 14 p6
短语小尾巴|同一个动词，搭配不同的小词，意思就会变。|Look at the cat.|看这只猫。|p1 p2 4 p3 p4 1 7 8 9 18
上学和爱好|go to school 表示上学，球类前通常不用 the，乐器前常用 the。|I play the piano.|我弹钢琴。|p1 p2 p3 6 p4 p5 10 11 12 p6
搭配中的介词|先整组读。介词后面接动作时，常用动词的 ing 形式。|I am good at drawing.|我擅长画画。|p1 p2 p3 5 p4 2 15 16 17 19
17 四种「说」
说了什么用 say|say 后面先说内容，过去式是 said。|Say hello to Lily.|向莉莉问好。|p1 p2 p3 3 p4 p6 9 11 p5 15
告诉谁用 tell|tell 后面常先接人，再接内容。|Tell me a story.|给我讲个故事。|p1 p2 4 6 p3 1 10 12 17 18
语言和交谈|说某种语言用 speak，和人聊天常用 talk to。|I speak English.|我说英语。|p1 p2 p3 0 5 p4 7 8 p5 16
选对说话动词|先找后面的线索，是话的内容、听话的人、语言还是交谈？|We talk about books.|我们聊书。|p1 p2 p3 p4 2 13 14 p5 p6 19
18 拆词记忆
再来一次 re-|在一些动作前加 re 表示再做一次。|read, reread.|读、重读。|p1 p2 p3 0 3 p4 p5 p6 12 18
相反的意思|un 和 im 放在一些词前面表示「不」。|happy, unhappy.|开心的、不开心的。|p1 p2 p3 4 6 p4 p5 1 p6 15
做这件事的人|许多动词后加 er 就能表示做这件事的人，注意拼写。|teach, teacher.|教、老师。|p1 p2 p3 5 p4 p5 p6 7 13 16
看词尾猜意思|ful 常表示「有」，less 常表示「没有」，ly 常说明怎么做。|careful, careless.|细心的、粗心的。|p1 p2 2 8 9 10 11 14 17 19
5 词的工作
名词是名字|人、地方、动物和物品都能用名词来称呼。|Tom has a cat.|汤姆有一只猫。|p1 p2 p3 3 6 p4 p5 p6 p7 9
动词说动作|先问一句「在做什么」，试着找动作。|The dog runs.|小狗跑。|p1 p2 0 4 p3 p4 p5 14 16 18
形容词和副词|形容词说什么样，副词常说动作怎么做。|A tall boy runs quickly.|一个高个子男孩跑得快。|p1 p2 1 5 p3 p4 7 10 11 17
在句中认词性|代词代替名字，介词可表示位置。结合前后词判断。|It is under the desk.|它在书桌下面。|p1 p2 p3 p4 2 8 12 13 15 19
6 一个和多个
一般加 s|一个用单数，两个或更多通常在可数名词词尾加 s。|one pen, two pens.|一支笔、两支笔。|p1 p2 0 4 5 6 7 p3 p4 15
加 es 还是 ies|box 加 es，辅音字母加 y 结尾时常把 y 变成 ies，boy 直接加 s。|boxes, cities, boys.|盒子、城市、男孩的复数。|p1 p2 p3 p4 p5 1 8 9 10 13
特殊复数|有些词换了中间的字母，有些整个词都变了。|one child, two children.|一个孩子、两个孩子。|p1 p2 p3 p4 p5 p6 11 12 14 19
跟着数量选形式|先圈出数量，再看跟着它的计数单位要不要变复数。|two pieces of paper.|两张纸。|p1 p2 p3 p4 2 p5 3 16 17 18
7 冠词与数量
a 和 an|听紧跟着的第一个音。元音音素前用 an，辅音音素前用 a。|a dog, an egg.|一只狗、一个鸡蛋。|p1 0 3 4 5 6 7 8 9 10
再次提到用 the|第一次说一个，第二次已知道是哪个，用 the。|I see a dog. The dog is big.|我看到一只狗。这只狗很大。|p1 p2 p3 p4 p5 p6 1 p7 16 19
一些和多少|some 表示一些。能一个个数的用 many，水这类用 much。|How much milk do you need?|你需要多少牛奶？|p1 p2 p3 p4 p5 12 13 14 p6 18
一杯和两杯|量词放在 of 前，超过一份时量词要用复数。|two cups of tea.|两杯茶。|p1 p2 p3 p4 p5 2 11 15 p6 17
8 谁和谁的
谁做这件事|用 I、you、he、she、it、we、they 说谁做动作。|She likes cats.|她喜欢猫。|p1 p2 p3 0 3 4 5 6 p4 p5
动作给了谁|动词或介词后指人，常用 me、him、her、us、them。|Please help me.|请帮帮我。|p1 p2 p3 p4 1 7 9 11 12 15
后面有没有名词|my 后面要带名词，mine 已经包含「我的东西」。|This is my pen. It is mine.|这是我的笔。它是我的。|p1 p2 p3 p4 8 10 13 14 2 17
看上下文找指代|把代词换回前面的人或物，读一遍看看通不通。|Leo has a dog. He loves it.|利奥有只狗。他喜欢它。|p1 p2 p3 p4 p5 p6 p7 16 18 19
9 动词入门
选 am、is、are|I 配 am，单个他、她、它配 is，you、we、they 配 are。|I am happy. You are happy.|我很开心。你很开心。|p1 p2 p3 0 3 4 5 6 p4 10
平常做什么|一般现在时说习惯。主语是一个他、她、它时，动词常加 s。|I read. She reads.|我读书。她读书。|p1 p2 p3 p4 p7 8 11 p5 p6 17
动词的特殊变化|watch 加 es，study 变 studies，have 变 has。|He watches TV.|他看电视。|p1 p2 p3 p4 p5 1 7 12 13 p6
can 后面用原形|已经有 can 或 does 帮忙，后面动词用原形。|She can swim.|她会游泳。|p1 p2 p3 p4 p5 2 9 14 p6 18
状态还是动作|说状态可以用 be，说习惯动作直接用动作词。|He is tall. He plays ball.|他个子高。他打球。|p1 p2 p3 p4 p6 p7 p5 15 16 19
13 描述和比较
描述事物|形容词可以放在名词前，也可以放在 be 后。|The sky is blue.|天空是蓝色的。|p1 p2 p3 3 4 5 p4 p6 14 p5
动作怎么做|很多形容词加 ly 变成副词，也有 fast 这样不变的。|Walk slowly.|慢慢走。|p1 p2 p3 0 p4 p5 7 8 13 15
两者比较|短词常加 er，较长的词常在前面加 more，用 than 引出比较对象。|I am taller than Sam.|我比萨姆高。|p1 p2 p3 6 p4 p5 1 9 10 16
谁最突出|在一组里找最突出的，常用 the 加最高级。good 要特别记。|good, better, best.|好、更好、最好。|p1 p2 p3 p4 11 12 2 17 18 19
14 时间和位置
东西在哪里|in 在里面，on 在上面并接触，under 在下面。|The ball is under the chair.|球在椅子下面。|p1 p2 p3 0 3 4 p4 p5 p6 18
前后和中间|先找参照物，再看是在前面、后面还是两者之间。|I am behind Tom.|我在汤姆后面。|p1 p2 p3 p4 p5 2 8 9 12 14
什么时候|几点用 at，具体某天用 on，月份、年份常用 in。|We meet at six on Monday.|我们周一六点见。|p1 p2 5 6 1 7 11 13 15 19
介词小搭配|从家到学校用 from 和 to，在夜里用 at night，具体某个早晨用 on。|I walk from home to school.|我从家走去学校。|p1 p2 p3 p4 p7 10 16 p5 p6 17
10 搭出完整句子
找主语|先问「谁或什么」，再找句子讲的是谁。|My dog sleeps.|我的狗在睡觉。|p1 p2 p3 0 p4 p5 p6 p7 8 16
找动作和对象|先找动作，再问动作影响了谁或什么。|I love music.|我喜欢音乐。|p1 p2 p3 3 4 6 p4 p6 p5 15
用 be 连起来|说是谁、怎么样、在哪里时，别漏掉 am、is 或 are。|My bag is red.|我的书包是红色的。|p1 p2 p3 p4 p6 1 7 11 14 p5
检查句子是否完整|看有没有主语和谓语。英语里有些动作不需要接对象。|Birds fly.|鸟会飞。|p1 p2 p3 5 p4 p5 12 13 p6 18
加地点和时间|先说谁做什么，再加在哪里、什么时候。|We play football at school after class.|下课后我们在学校踢足球。|p1 p2 p3 p4 p5 2 9 10 17 19
11 否定和提问
把 be 提到前面|有 be 的陈述句变一般疑问句，把 be 放到主语前面。|You are ready. Are you ready?|你准备好了。你准备好了吗？|p1 p2 p3 0 3 5 p4 p5 9 p6
用 do 或 does 提问|一般现在时问动作，第三人称单数用 does，动作词用原形。|Does she like apples?|她喜欢苹果吗？|p1 p2 p3 p4 1 7 10 p5 14 19
怎样说不|be 或 can 后加 not。一般现在时的普通动作常用 don't 或 doesn't 加原形。|I do not like tea.|我不喜欢茶。|p1 p2 4 6 p3 p4 8 2 17 18
选疑问词|问人用 who，地点用 where，时间用 when，原因用 why，数量可用 how many。|Where is my bag?|我的包在哪里？|p1 p2 p3 p4 11 12 13 p5 15 16
12 时间和动作
经常做的事|every day 是习惯的线索，先看主语，再选动词形式。|She walks to school every day.|她每天走路上学。|p1 p2 p3 3 p4 p6 p7 14 p5 2
正在做的事|现在正在做，用 am、is 或 are 加动词 ing 形式。|I am reading now.|我现在正在看书。|p1 p2 4 p3 p4 1 9 12 13 16
过去的事|yesterday 提醒我们事情发生在过去。许多动词加 ed，be 变 was 或 were。|We played yesterday.|我们昨天玩了。|p1 p2 p3 5 p4 p6 7 8 p5 15
特殊过去式|把常用动词成对记，go 变 went，have 变 had。|I went home.|我回家了。|p1 p2 p3 0 p4 p5 p7 10 p6 18
将来要做的事|用 will 加动词原形，先找 tomorrow 等时间线索。|I will call you tomorrow.|明天我会给你打电话。|p1 p2 p3 6 p4 p5 11 p6 17 19
15 把话连起来
并列或转折|and 把两件事放一起，but 表示后面有转折。|It is small but strong.|它很小却很强壮。|p1 p2 p3 3 4 6 p4 17 18 2
选择用 or|or 表示或者，否定句里也常用它连接两样东西。|Tea or milk?|茶还是牛奶？|p1 p2 p3 0 5 p4 p5 12 13 14
说出原因|because 后面说为什么，先试着回答一个 why 问题。|I stay home because it rains.|我因为下雨待在家里。|p1 p2 p3 p4 p6 1 10 11 p5 p7
说出结果|so 后面说结果。同一对因果关系一般只用 because 和 so 中的一个。|It rains, so I stay home.|下雨了，所以我待在家里。|p1 p2 p3 p4 7 8 9 15 16 19
24 如果和结果
认识 if|把句子分成「如果怎样」和「接着怎样」两部分。|If you are tired, rest.|如果累了，就休息。|p1 p2 p3 3 4 6 p4 p5 12 17
如果发生什么|说将来的条件，if 这一半常用一般现在时。|If he comes, I will smile.|如果他来，我就会笑。|p1 p2 p3 5 p4 1 7 9 11 16
接下来会怎样|另一半说将来的结果时，可用 will 加动词原形。|If it rains, I will stay home.|如果下雨，我会待在家。|p1 p2 p3 p4 p5 0 8 p6 13 14
交换两半的位置|条件放句首时常用逗号分开，放在后面通常不用。|I will go if it is sunny.|如果天晴我就去。|p1 p2 p3 p4 10 p5 15 2 18 19
19 听力线索
听出关键词|听之前先看问题，要找物品、颜色还是星期？|My bag is blue.|我的包是蓝色的。|p1 p2 p3 3 4 6 p4 1 9 p5
听人物和地点|先确定是谁，再听地名或位置，注意有没有改口。|Meet me at the gate.|在门口见。|p1 p2 p3 0 p4 8 11 12 p5 19
听清数字|先想要找时间还是数量，记下数字和单位。|I need three apples.|我需要三个苹果。|p1 p2 p3 p4 7 10 p5 2 13 15
听变化和顺序|留意 but 后的变化，听到 after 时想想哪件事先发生。|After lunch, I read.|午饭后我读书。|p1 p2 p3 5 p4 p5 14 16 17 18
20 日常对话
见面打招呼|听到问候，先回应，再介绍自己。|Nice to meet you.|很高兴见到你。|p1 p2 p3 3 5 p4 p5 p6 2 16
感谢和道歉|听清对方在感谢还是道歉，再选合适的回应。|Thank you. You're welcome.|谢谢你。不客气。|p1 p2 p3 0 4 6 p4 p5 8 10
礼貌地请求|想要东西试试 May I，想请别人帮忙试试 Could you。|May I use your pen?|我可以用你的笔吗？|p1 p2 p3 p4 1 7 9 12 13 18
根据情景回应|先判断是在邀请、购物还是表达感受，再接话。|I'd love to, but I'm busy.|我很想去，可我很忙。|p1 p2 p3 p4 p5 11 14 15 17 19
21 阅读找依据
定位信息|从问题里挑一个关键词，回到原文找到它所在的句子。|Mia has a cat.|米娅养了一只猫。|p1 p2 p3 0 5 6 p4 1 7 2
看清是谁的|找到人名和物品，再核对它们属于谁。|It is Tom's dog.|这是汤姆的狗。|p1 p2 p3 3 4 p4 p5 9 10 15
理清事情顺序|按实际发生的先后排，画出时间、地点和数字。|I eat before I leave.|我吃完再离开。|p1 p2 p3 p4 p5 p6 11 12 16 18
根据线索推断|分清原文直接说了什么，哪些只是可能。|There are dark clouds. It may rain.|有乌云，可能会下雨。|p1 p2 p3 p4 p5 8 13 14 17 19
22 中英换着说
谁做什么|先说主语，再补动作或状态，别逐字照搬中文顺序。|I like apples.|我喜欢苹果。|p1 p2 p3 0 3 4 5 6 p4 p5
放好时间地点|先搭好句子主干，再把地点、时间放到合适的位置。|We read at home after school.|放学后我们在家读书。|p1 p2 p3 p4 9 11 p5 1 13 2
留意动词变化|先看动作发生的时间，再看是谁在做。|They are drawing now.|他们正在画画。|p1 p2 p3 p4 7 8 10 14 15 18
表达完整意思|遇到问句、固定表达或因果关系，先弄懂整句再翻译。|It's time for bed.|该睡觉了。|p1 p2 p3 p4 p5 p6 12 16 17 19
23 写一小段话
写好第一句|句首大写，结尾选句号、问号或感叹号。|Where is my bag?|我的包在哪里？|p1 p2 p3 3 4 5 6 p4 p5 13
围绕一个主题|先说明想写谁或什么，再补上相关的细节。|I have a cat. It is white.|我有一只猫。它是白色的。|p1 p2 p3 p4 7 9 12 p5 15 16
按顺序写|用 first、then、finally 把三件事连起来。|First I wash. Then I eat.|我先洗漱，再吃饭。|p1 p2 p3 0 p4 10 11 p5 14 2
说出自己的想法|先写自己的喜好或经历，再解释原因。|I like dogs because they are friendly.|我喜欢狗，因为它们很友好。|p1 p2 p3 p4 8 p5 1 17 18 19`.split('\n')){
 if(!line.includes('|')){
   const [n,name]=line.split(' ')
   topic={id:'e'+n,name,cards:[]}
   topics[topic.id]=topic
   continue
 }
 const [title,note,example,meaning,index]=line.split('|')
 const id=topic.id+'-'+(topic.cards.length+1)
 const ids=index.split(' ').map(token=>{
   if(token.startsWith('p'))return 'ext-'+topic.id+'-path-'+(topic.cards.length+1)+'-'+token.slice(1)
   const i=Number(token)
   return (i<3||i===3&&['e1','e2','e3','e4','e6'].includes(topic.id))?topic.id+'-'+(i+1):'ext-'+topic.id+'-studio-'+(i+1)
 })
 topic.cards.push({title,note,example,meaning,ids,id})
}
export const cards=Object.values(topics).flatMap(t=>t.cards)
export function progress(records){
 const latest=new Map()
 for(const item of records){
   const at=item.attempts.at(-1)?.at
   if(at!=null&&at>=(latest.get(item.question.id)?.at??0))latest.set(item.question.id,{at,ok:item.done&&!item.pending&&item.correct})
 }
 return ids=>ids.length&&ids.every(id=>latest.get(id)?.ok)?2:ids.some(id=>latest.has(id))?1:0
}
