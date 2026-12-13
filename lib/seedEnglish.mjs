export const english=[]

english.push(
[1,'字母顺序与大小写','英语有 26 个字母。人名、句子开头和代表“我”的 I 要大写。','My name is Amy. 在句首用 M，人名用 A。','填空时注意题目要求大写还是小写。',[
[1,'single','大写字母 R 对应哪个小写字母？','r','R 的小写是 r。','n|r|v'],
[1,'fill','填出字母 H 与 J 之间的大写字母。','I','依次是 H、I、J。',null,{strict:true}],
[2,'sort','按字母表先后顺序排列。','b|d|p|q','b 和 d 在开头，p 紧接着 q 之前。','q|b|p|d'],
[2,'blanks','补全句子，注意大小写。___ am ___eo.（我叫 Leo。）','I|L','第一人称 I 和人名 Leo 的开头要用大写。',null,{strict:true}]
]],
[2,'听出短元音与长元音','在 cap 中 a 读 /æ/；在 cape 中末尾 e 不单独发音，中间 a 读 /eɪ/。','hat /hæt/，hate /heɪt/。末尾多个 e，读音和意思都变了。','先看单词的结尾，再试着把整组字母拼起来。',[
[1,'single','哪个单词中的 a 与 cat 中的 a 发音相同？','map','map 和 cat 中间都是 /æ/。','cake|map|name'],
[1,'match','将单词和元音的读音对应起来（均看第一个元音字母）。','/æ/|/eɪ/|/aɪ/','hat 短音，cake 和 kite 中间的元音分别读字母名。','hat|cake|kite'],
[2,'dictation','听一听，写出这个表示食物的单词。','cake','首尾辅音都是 /k/，中间是 /eɪ/，末尾有不发音的 e。',null,{speak:'cake'}],
[3,'multiple','选出字母 i 发 /aɪ/ 音的单词。','bike|kite','bike 和 kite 中的 i 都读 /aɪ/，sit 和 milk 中的 i 读 /ɪ/。','sit|bike|kite|milk']
]],
[3,'分辨 /ɪ/ 与 /iː/','音标记录声音。发 /ɪ/ 时舌头较放松，发 /iː/ 时嘴角向两侧拉，舌位更高。','ship /ʃɪp/ 是船，sheep /ʃiːp/ 是绵羊。','听清元音的音色，单靠发音长短不够。',[
[1,'single','哪个词的读音是 /sɪt/？','sit','sit 表示坐下。seat 的元音是 /iː/。','seat|sit|set'],
[1,'single','听音选择单词。','sheep','听到的是 /ʃiːp/。','ship|sheep|shop',{speak:'sheep'}],
[2,'match','请将单词和音标配对。','/sɪt/|/siːt/|/ʃɪp/','注意 sit 与 seat 中间的元音，以及 ship 开头的 /ʃ/。','sit|seat|ship'],
[3,'speaking','录音跟读。This sheep is on a ship.','读完整句，sheep 和 ship 两个元音能清楚区分。','先单独练习两个词，再放进整句。',null,{speak:'This sheep is on a ship.'}]
]],
[4,'一日三餐与时间','按场景学词。早餐 breakfast、午餐 lunch、晚餐 dinner，表示吃某一餐常用 have 加餐名。','I have lunch at noon. 我中午吃午饭。','把动词和名词打包记。说吃早餐，通常直接在 have 后面加餐名。',[
[1,'match','将三餐和英文名称对应起来。','dinner|breakfast|lunch','早、中、晚依次是 breakfast、lunch、dinner。','晚餐|早餐|午餐'],
[1,'spell','拼出“午餐”，以 l 开头，共 5 个字母。','lunch','l-u-n-c-h，末尾 ch 读 /tʃ/。'],
[2,'dictation','听写餐名。','dinner','dinner 中有两个 n。',null,{speak:'dinner'}],
[3,'cloze','按一天的顺序填入三餐。I have ___ at seven in the morning, ___ at noon and ___ at six in the evening.','breakfast|lunch|dinner','morning 是上午，noon 是正午，evening 是傍晚。']
]],
[5,'找出词在句子里的工作','名词给人或事物起名字，动词表示动作或状态，形容词描述特点。','A little bird sings. bird 是名词，sings 是动词，little 描述鸟。','一个词可以有不同工作，要联系整句判断。',[
[1,'single','The dog runs. 哪个词表示动作？','runs','runs 表示跑。','The|dog|runs'],
[1,'single','a red apple 中，red 的词性是什么？','形容词','red 说明苹果的颜色。','名词|形容词|动词'],
[3,'match','读 The sweet bird sings. 匹配各词的词性。','形容词|名词|动词','sweet 描述特点，bird 是事物名称，sings 是动作。','sweet|bird|sings']
]],
[6,'名词的单数与复数','普通名词加 s，许多以 x、sh 或 ch 结尾的名词加 es。辅音字母加 y 结尾时，变 y 为 i 再加 es。','one box → two boxes；one city → two cities。','元音字母加 y 后直接加 s，如 boys。child 的复数要单独记。',[
[1,'fill','one book → three ___','books','在 book 后加 s。'],
[2,'spell','写出 city 的复数形式。','cities','t 是辅音字母，city 去掉 y 再加 ies。'],
[3,'blanks','填入正确的复数。two ___ (box) and five ___ (child)','boxes|children','box 后加 es；child 的复数是 children。'],
[3,'multiple','哪些复数形式是正确的？','boys|watches|sheep','sheep 单复数相同。baby 的复数是 babies。','boys|babys|watches|sheep']
]])


english.push(
[7,'a、an、the 与数量词','首次提到一个可数事物，用 a 或 an。大家已经知道指哪一个时用 the。','I have an egg. The egg is small. 前一句介绍，后一句特指。','a 和 an 要看紧接着的发音；不可数名词可以借助容器计量。',[
[1,'single','It is ___ umbrella.','an','umbrella 以元音音素开头。','a|an|two'],
[2,'blanks','用 a、an 或 the 填空。I see ___ cat. ___ cat is black.','a|The','首次提到一只猫用 a，第二次特指这只猫用 the。'],
[3,'single','哪一项能表示两杯水？','two glasses of water','water 不可数，表示两杯要把 glass 变为复数。','two water|two glass of water|two glasses of water']
]],
[8,'谁做、给谁和谁的','主格放在主语位置，宾格跟在动词或介词后。名词前可以用形容词性物主代词。','He gives me his pen. 他把他的笔给我。','名词前用 my，代替“我的东西”时用 mine。',[
[1,'single','___ is my sister.','She','这里缺主语，要用主格。','Her|She|Hers'],
[2,'fill','Please help ___ (we).','us','help 后面接宾格 us。'],
[3,'blanks','用 I 的适当形式填空。This is ___ kite. That one is also ___.','my|mine','my 后跟名词，mine 可以独立使用。']
]],
[9,'be 动词与实义动词','描述身份或状态时常用 am、is、are。表示做什么则选实义动词，一般现在时第三人称单数要变形。','She is a student. She plays tennis.','在 can 后，实义动词用原形。',[
[1,'match','为主语选择正确的 be 动词。','am|are|is','I am，you are，he is。','I|you|he'],
[2,'fill','Leo ___ (study) English every day.','studies','Leo 是第三人称单数，study 变为 studies。'],
[3,'judge','She can plays tennis. 这句话的语法正确。','错误','can 后用动词原形，应该写 She can play tennis.']
]],
[10,'拼出一条完整的句子','先找谁做，再找做了什么，最后补充对象。也可以用 be 动词连接主语与特点。','Ben reads books. 本读书。Ben is happy. 本很开心。','描述感受时，英语句子里通常需要 am、is、are 等连接词。',[
[1,'single','Mia likes apples. 哪个词是主语？','Mia','Mia 是喜欢苹果的人。','apples|likes|Mia'],
[2,'sort','连词成句，表达“小狗很高兴”。','The|dog|is|happy','先写主语 The dog，再写 is happy。','happy|The|is|dog'],
[3,'match','在 Lily reads stories. 中标出句子成分。','主语|谓语动词|宾语','谁读？Lily。做什么？reads。读什么？stories。','Lily|reads|stories']
]],
[11,'陈述、否定和提问','含 be 动词的句子，提问时把 be 提到前面。一般现在时的普通动词问句用 do 或 does 开头。','He runs. → Does he run? → He does not run.','does 已经表示第三人称单数，后面的动词用原形。',[
[1,'single','___ you a student?','Are','主语是 you，应选 are。','Am|Is|Are'],
[2,'sort','把 She likes milk. 改成一般疑问句。','Does|she|like|milk','Does 在前，like 用原形。','like|she|milk|Does'],
[3,'blanks','改为否定句，每空一词。Tom plays chess. → Tom ___ not ___ chess.','does|play','Tom 用 does，实义动词还原为 play。']
]],
[12,'过去、现在和将来','经常发生用一般现在时；此刻正在做用 be + 动词 ing；已发生用过去式；将来的计划可用 will + 动词原形。','I walk to school every day. I walked home yesterday.','先看时间线索，再想动词形式，进行时不能漏掉 be 动词。',[
[1,'single','Yesterday I ___ to the park.','went','yesterday 表示过去，go 的过去式是 went。','go|goes|went'],
[2,'fill','Look! Sam is ___ (swim).','swimming','swim 双写 m，加 ing。'],
[3,'cloze','用 visit 的适当形式填空。She ___ me every week. She ___ me yesterday. She will ___ me tomorrow.','visits|visited|visit','习惯、过去、将来对应 visits、visited、will visit。']
]],
[13,'描述特点和比较','形容词描述人或事物，副词修饰动作。比较两者常用比较级加 than。','a careful girl；She reads carefully. 她读得认真。','有些词作形容词和副词拼法相同，如 fast。',[
[1,'single','Please listen ___.','carefully','这里表示听的方式，用副词。','careful|carefully'],
[2,'fill','This bus is ___ (slow) than that one.','slower','两者比较，slow 加 er。'],
[3,'blanks','用 good 的适当形式。My score is ___ than his and is the ___ in class.','better|best','比较级 better，最高级 best。']
]],
[14,'时间和位置介词','时间点常用 at，具体某天常用 on，月份或年份常用 in。位置可以用 in、on、under 等表示。','at six，on Friday，in June。','in the morning 指早晨，具体到某一天早晨要用 on。',[
[1,'single','The ball is ___ the table. 球在桌子下面。','under','under 表示在下方。','in|on|under'],
[2,'blanks','填入时间介词。___ seven o’clock, ___ Monday, ___ May','at|on|in','分别为时刻、星期和月份。'],
[3,'sort','组成一句话，表示“猫在盒子后面”。','The cat|is|behind|the box','用 behind 表示后方。','behind|the box|is|The cat']
]],
[15,'表达并列、转折与原因','and 添加信息，but 表示转折，or 给出选择，because 引出原因。','I like the coat, but it is too big. 我喜欢这件外套，可是它太大了。','在同一句里，用 because 引出原因时，主句通常不再用 so。',[
[1,'single','Tea ___ milk? 你选哪一种？','or','or 连接两个选择。','because|or|but'],
[2,'fill','从 but 和 because 选词。I stayed home ___ it was raining.','because','下雨是留在家里的原因。'],
[3,'translation','用 but 把这句话译成英文。它很小，但是很强壮。','It is small but strong. 或意思准确且使用 but 的同义句。','用 but 连接意思形成反差的 small 和 strong。']
]],
[16,'把常用搭配当作整体','记住动词短语和它的搭档，例如 do homework、look after 和 be good at。','I am good at drawing. 我擅长画画。','be good at 后接名词或动词 ing 形式。',[
[1,'single','I ___ my homework after dinner.','do','做作业用 do homework。','make|do|take'],
[2,'match','连出正确的搭配。','起床|照顾|关掉','get up 起床，look after 照顾，turn off 关掉。','get up|look after|turn off'],
[3,'fill','My sister is good at ___ (dance).','dancing','dance 去掉末尾 e，再加 ing。']
]],
[17,'say、tell、speak 和 talk','say 后接说的内容，tell 常带被告知的人，speak 可以接语言，talk 常指交谈。','Say hello to Jane. Tell Jane a story.','要表达“告诉我”，直接用 tell me。',[
[1,'single','Can you ___ English?','speak','说某种语言用 speak。','say|talk|speak'],
[2,'fill','从 say 和 tell 中选词。Please ___ me your name.','tell','tell 后面可以直接接人。'],
[3,'match','完成这三组常用搭配。','hello|me a story|about school','打招呼 say hello；讲故事 tell me a story；谈论 talk about school。','say|tell|talk']
]],
[18,'前后缀和词根','保留核心词根，在前面加 re- 可以表示再次，加 un- 常表示相反；后缀 -ful 可以构成形容词。','read → reread，happy → unhappy，help → helpful。','词缀会改变含义或词性，要结合上下文验证。',[
[1,'single','rewrite 的意思最接近哪一项？','重写','re- 表示再次。','重写|写错|作家'],
[2,'spell','用前缀写出 happy 的反义词。','unhappy','un- 加在 happy 的前面。'],
[3,'blanks','在 teach 和 help 后加后缀，分别写出新单词。“教师” ___，“有帮助的” ___。','teacher|helpful','teach + er 表示人；help + ful 表示特点。']
]])


english.push(
[19,'听懂时间、地点与数字','第一遍听人物和地点，第二遍抓数字与时间。遇到改口，要记住最后确认的信息。','fifteen 是 15，fifty 是 50。听清词尾有没有 /n/。','听到的第一个数字未必是问题所问的数字。',[
[1,'single','听录音。他们约在哪里见面？','车站','at the station 表示在车站。','学校|车站|图书馆',{speak:'Let us meet at the station at ten.'}],
[2,'dictation','听录音，用英文写下这个单词。','ticket','ticket 表示票。',null,{speak:'ticket'}],
[3,'fill','听通知，列车从几号站台出发？填写数字。','5','先说时间 9 点，后来将站台由 3 号改为 5 号。',null,{speak:'The nine o’clock train leaves from platform three. Sorry, that is platform five.'}]
]],
[20,'礼貌问答与跟读','提出请求时，可以说 Can I have …, please? 对方帮助你以后，记得道谢。','Can I have some water, please? Here you are. Thank you.','分意群朗读，在关键词上稍重读。',[
[1,'single','别人说 Thank you. 时，合适的回答是什么？','You’re welcome.','You’re welcome. 表示不客气。','I’m ten.|You’re welcome.|Good night.'],
[2,'speaking','跟读并录音。Can I have some water, please?','表达完整，water 发音清楚，语气礼貌。','可以分成 Can I have / some water / please 三段练。',null,{speak:'Can I have some water, please?'}],
[3,'speaking','录一段自我介绍。说出一个英文昵称和一项爱好。','至少说两句，包含昵称和爱好，表达清楚。','可以说 My name is Mia. I like reading. 不需要说真实姓名。']
]],
[21,'阅读时回到原文找证据','先看问题，再带着 who、where、when 等线索读原文，找答案所在的句子。','Leo reads in the library. 问 Where，就找地点 in the library。','人名首字母要大写，按照要求抄写原词。',[
[1,'single','Mia has a cat. Its name is Coco. What is Coco?','A cat.','Its 指代前一句里的猫。','A dog.|A cat.|A bird.'],
[2,'reading','Sam visits the library on Friday. He borrows two books.\n从原文各取一词。Sam goes to the ___ on ___.','library|Friday','地点在 visits 后，时间在 on 后。'],
[3,'reading','Lily gets a red bike from her dad. Her brother Tom rides a blue bike. They ride together in the park.\n根据短文填单词。Lily’s bike is ___. The blue bike belongs to ___. They ride in the ___.','red|Tom|park','先分清两个人和两种颜色，再找共同活动的地点。']
]],
[22,'翻译中的语序','先找主语和谓语，再补地点、方式和时间等信息。usually 通常放在实义动词前。','我通常步行上学。I usually walk to school.','表示骑自行车出行可以用 by bike，bike 前不加 a。',[
[1,'sort','排出“我喜欢苹果”。','I|like|apples','主语 I 在前，接动作和宾语。','apples|I|like'],
[2,'translation','翻译成中文。We usually ride bikes in the park.','我们通常在公园骑自行车。意思准确即可。','usually 表示通常，in the park 表示在公园。'],
[3,'translation','用 by bus 翻译成英文。她每天乘公交车去上学。','She goes to school by bus every day. 也可将时间置于句首。','主语 she，go 变成 goes，别忘了 every day。']
]],
[23,'用顺序词写一个小段落','确定一个主题，用 First、Then、Finally 把步骤串起来。每句话都要有明确的意思。','First, I wash an apple. Then I cut it. Finally, I eat it.','句首大写，句末加标点，前后时态保持一致。',[
[1,'sort','把三个顺序词按先后排列。','First|Then|Finally','先、然后、最后。','Finally|First|Then'],
[2,'writing','用 I like … 写一句话，再用 because 说明原因。','喜好和原因均清楚，语句通顺。','I like summer because I can swim.'],
[5,'writing','以 My Morning 为题，用英语写三至五句，按顺序介绍早晨的活动。','包含至少三项活动；顺序清楚，句首、时态和句末标点正确。','先列出起床、早餐、上学三个动作，再用顺序词串联。']
]],
[24,'用 if 表达将来的条件','说将来可能发生的事，if 引出的条件常用一般现在时，主句常用 will 加动词原形。','If it rains tomorrow, we will read at home.','主语是 it 时，别忘记给条件从句里的动词加相应的词尾。',[
[1,'single','If it is sunny tomorrow, I ___ play outside.','will','主句说的是将来的计划。','will|was|did'],
[2,'fill','If she ___ (come) tomorrow, we will play chess.','comes','if 条件从句用一般现在时，主语为 she。'],
[3,'translation','用 if 翻译。假如明天下雨，我们就待在家。','If it rains tomorrow, we will stay home. 或正确的同义表达。','if 后用 rains，主句使用 will stay。']
]])


