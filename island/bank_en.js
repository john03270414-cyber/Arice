/* 五上英語・期末考範圍題庫：翰林 Here We Go 5（U3、U4、Festivals）、何嘉仁 Super 5（L3、L4、Culture）。
   依據：115 上良品測驗卷（翰版 5）、115 上何嘉仁 Super 5 測驗卷。選擇題正確答案放第一個，畫面會自動打亂。 */
(function(){
const B=window.BANK=window.BANK||{};
const M=(id,q,opts,exp,skill)=>({id,type:'mc',q,opts,a:0,exp,skill});
const L=(id,say,opts,exp,skill)=>({id,type:'listen',say,opts,a:0,exp,skill});
const W=(id,word,zh,chunks,extra,exp,skill)=>({id,type:'spell',word,zh,chunks,extra,exp,skill});
const R=(id,zh,tiles,extra,exp,skill,accept)=>({id,type:'tiles',g:'sent',q:'排出正確的句子：'+zh,tiles,extra,exp,skill,accept});

const HL3=[
 L('a1','library',['library','bank','park','museum'],'library 圖書館。','地點'),
 L('a2','post office',['post office','hospital','supermarket','bank'],'post office 郵局。','地點'),
 L('a3','supermarket',['supermarket','museum','hospital','library'],'supermarket 超市。','地點'),
 L('a4','boat',['boat','boot','bait','bat'],'oa 唸長音 /o/：boat。','長音 o（oa）'),
 L('a5','note',['note','not','nut','net'],'o_e 唸長音 /o/：note；not 是短音。','長音 o（o_e）'),
 L('a6','goat',['goat','gate','got','gut'],'oa 唸長音 /o/：goat 山羊。','長音 o（oa）'),
 L('a7','row',['row','rye','raw','rue'],'ow 也可以唸長音 /o/：row、low、tow。','長音 o（ow）'),
 W('a8','bank','銀行',['b','a','nk'],['n','ck'],'拿袋子 bag 去 bank 存錢：都是 ba 開頭。','地點拼字'),
 W('a9','park','公園',['p','ar','k'],['er','c'],'park 也有「停車」的意思：開 car 去公園停車，ar 一樣。','地點拼字'),
 W('a10','museum','博物館',['mu','se','um'],['mi','am'],'博物館裡有木乃伊 mummy！嚇得「um…」說不出話：mu－se－um。','地點拼字'),
 W('a11','library','圖書館',['li','brar','y'],['bra','ie'],'分三段唸 li－brar－y。中間 brar 前後都是 r，像書架兩邊的書擋。','地點拼字'),
 W('a12','hospital','醫院',['hos','pi','tal'],['pe','tel'],'分三段唸 hos－pi－tal。打針「好痛」，快去醫院。','地點拼字'),
 W('a13','boat','船',['b','oa','t'],['ow','o'],'oa 唸長音 /o/。','長音 o（oa）'),
 R('a14','你要去哪裡？',['Where','are','you','going','?'],['is'],'主詞 you 搭配 are。','Where are you going?'),
 R('a15','我要去圖書館。',["I'm",'going','to','the','library','.'],['at'],'going to + 地點。','I\'m going to the ___.'),
 R('a16','公園在哪裡？',['Where','is','the','park','?'],['are'],'問一個地方在哪裡：Where is the ___?','Where is the ___?'),
 R('a17','它在綠街上。',["It's",'on','Green','Street','.'],['in'],'在某條街上用 on。','It\'s on ___ Street.'),
 R('a18','我們去超市吧。',["Let's",'go','to','the','supermarket','.'],['going'],"Let's 後面接原形動詞 go。",'Let\'s go to ___.'),
 R('a19','你要去銀行嗎？',['Are','you','going','to','the','bank','?'],['Do'],'going 的問句用 Are，不用 Do。','Are you going to ___?'),
 M('a20','A: Where are you going?　B: ______',["I'm going to the museum.","It's on Green Street.",'Yes, I am.','I like museum.'],'問「去哪裡」就回答 I\'m going to + 地點。','Where are you going?'),
 M('a21',"A: Where's the post office?　B: ______","It's on Blue Street.".split('|').concat(['It is Apple Street.',"I'm going to the post office.",'Yes, it is.']),'問位置：It\'s on ___ Street.，要有 on。','Where is the ___?'),
 M('a22','A: Is it ______ Red Street?　B: Yes.',['on','in','at','to'],'在某條街上用 on。','介系詞 on'),
 M('a23','______ are you going?',['Where','What','Which','How'],'問「去哪裡」用 Where。','疑問詞'),
 M('a24','______ you going to the bank?',['Are','Is','Do','Does'],'you 搭配 are：Are you going ...?','be 動詞'),
 M('a25',"Let's take a picture. Say ______!",['cheese','pears','lemons','apples'],'拍照時說 Say cheese!','日常用語'),
 M('a26','A: Where is she going?　B: ______',["She's going to the library.",'Yes, she is.',"No, she isn't.","It's on Red Street."],'問去哪裡，要回答地點，不是 Yes/No。','Where is she going?'),
 M('a27',"I'm sick. I'm going to the ______.",['hospital','bank','museum','park'],'生病要去 hospital 醫院。','地點'),
 M('a28','哪一個字的 o 唸長音 /o/？',['note','not','hot','dog'],'o_e 的 o 唸長音：note。其他都是短音。','長音 o'),
 L('a29','bookstore',['bookstore','bank','museum','library'],'bookstore 書店。','地點'),
 W('a30','bookstore','書店',['book','st','ore'],['buk','or'],'book 書＋store 商店＝書店。','地點拼字'),
 L('a31','rose',['rose','rise','ran','rush'],'o_e 唸長音 /o/：rose 玫瑰。','長音 o（o_e）'),
 L('a32','low',['low','law','lie','loud'],'ow 唸長音 /o/：low 低的。','長音 o（ow）'),
 M('a33','A: Where are you going?　B: ______ going to the supermarket.',["We're",'We','Our','We is'],"we 搭配 are：We're = We are。",'Where are you going?'),
 W('a34','post office','郵局',['post',' of','fice'],['pos','ofis'],'post 寄信＋office 辦公室＝寄信的地方（郵局）。','地點拼字'),
 W('a35','supermarket','超市',['su','per','mar','ket'],['sa','kit'],'super 超級＋market 市場＝超級市場（超市）。','地點拼字'),
];
const HL4=[
 L('b1','zebra',['zebra','tiger','koala','turtle'],'zebra 斑馬。','動物'),
 L('b2','elephant',['elephant','monkey','horse','bear'],'elephant 大象。','動物'),
 L('b3','turtle',['turtle','tiger','koala','lion'],'turtle 烏龜。','動物'),
 L('b4','cute',['cute','cut','cat','coat'],'u_e 唸長音 /ju/：cute；cut 是短音。','長音 u（u_e）'),
 L('b5','blue',['blue','blow','black','bee'],'ue 唸長音 /u/：blue、glue、true。','長音 u（ue）'),
 L('b6','juice',['juice','jeans','jacket','job'],'ui 唸長音 /u/：juice、fruit、suit。','長音 u（ui）'),
 W('b7','tiger','老虎',['ti','g','er'],['ar','a'],'老虎很兇，字尾 er 像牠生氣「呃！」一聲。','動物拼字'),
 W('b8','zebra','斑馬',['ze','br','a'],['zi','er'],'斑馬身上的條紋像一個一個 Z 字，所以 z 開頭。','動物拼字'),
 W('b9','monkey','猴子',['mon','k','ey'],['man','y'],'猴子偷了一把鑰匙 key！mon－key。','動物拼字'),
 W('b10','turtle','烏龜',['tur','t','le'],['ter','el'],'烏龜有兩個 t，像殼下面的兩隻腳：tur－tle。','動物拼字'),
 W('b11','cube','立方體',['c','u','b','e'],['oo','k'],'u_e：c-u-b-e。','長音 u（u_e）'),
 W('b12','fruit','水果',['fr','ui','t'],['oo','ue'],'ui 唸長音 /u/：fr-ui-t。','長音 u（ui）'),
 R('b13','你看到什麼？',['What','do','you','see','?'],['does'],'you 搭配 do。','What do you see?'),
 R('b14','我看到三隻熊。',['I','see','three','bears','.'],['bear'],'三隻要用複數 bears。','I see ___.'),
 R('b15','有幾隻獅子？',['How','many','lions','are','there','?'],['is'],'How many + 複數名詞 + are there?','How many ___ are there?'),
 R('b16','有一隻無尾熊。',['There','is','one','koala','.'],['are'],'一隻用 There is。','There is / There are'),
 R('b17','她喜歡大象嗎？',['Does','she','like','elephants','?'],['Do'],'she 搭配 Does，like 用原形。','Does she like ___?'),
 R('b18','牠們是老虎。',['They','are','tigers','.'],['is'],'They 搭配 are，tigers 用複數。','They are ___.'),
 M('b19','A: How many zebras are there?　B: ______',['There are two zebras.','I see zebras.','Yes, there are.',"They're zebras."],'問幾隻，要回答數量。','How many ___ are there?'),
 M('b20',"A: Do you like tigers?　B: No, ______ don't.",['I','you','they','she'],'問 you，回答用 I。','Do you like ___?'),
 M('b21','A: Does she like elephants?　B: Yes, she ______.',['does','do','is','likes'],'Does 問句，用 does 回答。','Does she like ___?'),
 M('b22','Look! There ______ four monkeys.',['are','is','am','do'],'四隻是複數，用 are。','There is / There are'),
 M('b23','Tina ______ dogs.',['likes','like','liking','are'],'Tina 是第三人稱單數，like 要加 s。','動詞加 s'),
 M('b24',"A: Run! It's a bear.　B: ______",['Calm down.','Here you are.','I like tigers.','Me, too.'],'Calm down. 冷靜一點。','日常用語'),
 M('b25','They are gray. They are big. They have a long nose and big ears. 牠們是什麼？',['elephants','zebras','turtles','monkeys'],'灰色、很大、長鼻子大耳朵：大象。','閱讀'),
 M('b26','A: I like horses.　B: Me, too.　——「Me, too.」是什麼意思？',['我也是','我不喜歡','謝謝你','冷靜一點'],'Me, too. 我也是。','日常用語'),
 M('b27','下面哪一個字和 blue 的 ue 唸一樣？',['true','cut','bus','sun'],'ue 唸長音 /u/：blue、true、glue。','長音 u'),
 L('b28','flute',['flute','fruit','flat','float'],'u_e 唸長音 /u/：flute 長笛。','長音 u（u_e）'),
 L('b29','glue',['glue','glow','gift','go'],'ue 唸長音 /u/：glue 膠水。','長音 u（ue）'),
 L('b30','suit',['suit','seat','sit','soup'],'ui 唸長音 /u/：suit 西裝。','長音 u（ui）'),
 L('b31','fuse',['fuse','fuss','face','fox'],'u_e 唸長音 /ju/：fuse 保險絲。','長音 u（u_e）'),
 M('b32','A: How many lions are there?　B: ______ one lion.',["There's",'There are',"They're","It's"],"一隻用 There's（= There is）。",'There is / There are'),
 M('b33',"A: Does she like horses?　B: No, she doesn't. She ______ zebras.",['likes','like','liking','is like'],'she 後面的 like 要加 s。','動詞加 s'),
 W('b34','elephant','大象',['e','le','phant'],['fant','li'],'e－le 像大象的長鼻子甩兩下，最後 phant 很重（ph 唸 f）。','動物拼字'),
 W('b35','koala','無尾熊',['ko','a','la'],['co','ra'],'像在叫牠的名字：ko－a－la。','動物拼字'),
 W('b36','lion','獅子',['li','on'],['ly','an'],'獅子趴在石頭上（on），字尾就是 on。','動物拼字'),
 W('b37','horse','馬',['hor','se'],['ho','us'],'跟 house 房子只差一個字母：馬住進房子，把 u 換成 r。','動物拼字'),
];
const HF=[
 L('c1','star',['star','store','stay','start'],'star 星星。','聖誕節'),
 L('c2','bell',['bell','ball','bill','belt'],'bell 鈴鐺。','聖誕節'),
 L('c3','gift',['gift','give','lift','gate'],'gift 禮物。','聖誕節'),
 L('c4','stocking',['stocking','stopping','sticking','socks'],'stocking 聖誕襪。','聖誕節'),
 W('c5','star','星星',['st','ar'],['er','or'],'倒過來寫是 rats 老鼠！','聖誕節拼字'),
 W('c6','bell','鈴鐺',['b','e','ll'],['a','l'],'兩個 l 像掛著兩個鈴鐺。','聖誕節拼字'),
 W('c7','gift','禮物',['g','i','ft'],['e','ve'],'g-i-ft。','聖誕節拼字'),
 W('c8','stocking','聖誕襪',['st','o','ck','ing'],['a','k'],'裡面藏著 sock 襪子（多一個 t）＋ing。','聖誕節拼字'),
 W('c9','candy','糖果',['c','an','dy'],['k','die'],'candy cane 拐杖糖。','聖誕節拼字'),
 R('c10','聖誕快樂！',['Merry','Christmas','!'],['New'],'Merry Christmas! 聖誕快樂。','節慶用語'),
 R('c11','把星星放在最上面！',['Put','the','star','on','the','top','!'],['in'],'在最上面：on the top。','節慶用語'),
 R('c12','我們把鈴鐺掛在這裡吧。',["Let's",'hang','a','bell','here','.'],['bells'],'a 後面用單數 bell。','節慶用語'),
 R('c13','謝謝你的禮物。',['Thank','you','for','your','gifts','.'],['to'],'Thank you for ___. 謝謝你的 ___。','節慶用語'),
 R('c14','看我的拐杖糖！',['Look','at','my','candy','cane','!'],['in'],'Look at ___! 看 ___！','節慶用語'),
 M('c15','Santa ______',['Claus','Clause','Close','Class'],'Santa Claus 聖誕老公公。','聖誕節'),
 M('c16',"Let's decorate the ______. （我們來裝飾聖誕樹）",['tree','star','gift','bell'],'decorate the tree 裝飾聖誕樹。','聖誕節'),
 M('c17','聖誕襪的英文是哪一個？',['stocking','star','bell','sleigh'],'stocking 聖誕襪；sleigh 雪橇。','聖誕節'),
 M('c18','The gifts are ______. （禮物準備好了）',['ready','read','red','reading'],'ready 準備好的。','節慶用語'),
 M('c19','「Merry Christmas!」是什麼意思？',['聖誕快樂','新年快樂','生日快樂','謝謝你'],'Merry Christmas 聖誕快樂。','節慶用語'),
 L('c20','Christmas tree',['Christmas tree','Christmas card','candy cane','stocking'],'Christmas tree 聖誕樹。','聖誕節'),
 L('c21','candy cane',['candy cane','Christmas tree','Santa Claus','stocking'],'candy cane 拐杖糖。','聖誕節'),
 L('c22','Santa Claus',['Santa Claus','candy cane','Christmas tree','star'],'Santa Claus 聖誕老公公。','聖誕節'),
 M('c23','聖誕老公公出現時會說什麼？',['Ho, ho, ho! Merry Christmas!','Calm down.','Say cheese!','Me, too.'],'課本 p.79：Ho, ho, ho! Merry Christmas!','節慶用語'),
 W('c24','candy cane','拐杖糖',['can','dy',' cane'],['ken','di'],'candy 糖果＋cane 拐杖＝拐杖糖。','聖誕節拼字'),
 W('c25','Christmas tree','聖誕樹',['Christ','mas',' tree'],['Cris','tri'],'Christmas 開頭大寫；tree 有兩個 e，像樹上掛兩顆球。','聖誕節拼字'),
 W('c26','Santa Claus','聖誕老公公',['San','ta',' Claus'],['Sen','Clos'],'是名字，S 和 C 都大寫。','聖誕節拼字'),
];
/* 文法加強：主詞＋be 動詞（老師 12/8：英語加強課學生 am / is / are 分不清楚）。用加強講義的口訣和 U3、U4 的單字 */
const HG=[
 M('g18','找主詞：My sister is going to the park. 這句的主詞是？',['My sister','is','going','the park'],'主詞就是「誰」：My sister（一個人）→ is。先抓主詞，再選動詞。','找主詞'),
 M('g19','找主詞：Are the koalas cute? 這句的主詞是？',['the koalas','Are','cute','koala'],'主詞是 the koalas（很多隻）→ 所以用 Are。','找主詞'),
 M('g1','I ___ going to the park.',['am','is','are','do'],'主詞 I → am。口訣：我用 am。','be 動詞：I'),
 M('g5','You ___ my friend.',['are','is','am','do'],'主詞 you → are。口訣：你用 are。','be 動詞：you'),
 M('g2','She ___ my sister.',['is','are','am','do'],'主詞 she → is。口訣：他她它用 is。','be 動詞：he / she / it'),
 M('g6','It ___ a zebra.',['is','are','am','do'],'主詞 it → is。口訣：他她它用 is。','be 動詞：he / she / it'),
 M('g4','Tom ___ going to the bank.',['is','are','am','do'],'Tom 是一個人名 → is。','be 動詞：人名'),
 M('g8','My brother ___ going to the hospital.',['is','are','am','do'],'my brother＝一個人 → is。','be 動詞：一個人'),
 M('g11','The elephant ___ big.',['is','are','am','do'],'the elephant 一隻（沒有 s）→ is。','be 動詞：一個'),
 M('g3','They ___ tigers.',['are','is','am','do'],'主詞 they → are。口訣：兩個以上通通 are。','be 動詞：we / they'),
 M('g7','We ___ going to the museum.',['are','is','am','do'],'主詞 we → are。口訣：兩個以上通通 are。','be 動詞：we / they'),
 M('g9','Amy and Ben ___ going to the library.',['are','is','am','do'],'Amy and Ben 是兩個人 → are。','be 動詞：兩個以上'),
 M('g10','The monkeys ___ cute.',['are','is','am','do'],'monkeys 有 s＝很多隻 → are。','be 動詞：兩個以上'),
 M('g12','___ you going to the supermarket?',['Are','Is','Am','Do'],'問句也一樣先抓主詞：you → Are。','be 動詞問句'),
 M('g13','___ she going to the post office?',['Is','Are','Am','Do'],'主詞 she → Is。','be 動詞問句'),
 M('g14','Where ___ they going?',['are','is','am','do'],'主詞 they → are。','be 動詞問句'),
 M('g15','Where ___ your mom going?',['is','are','am','do'],'your mom＝一個人 → is。','be 動詞問句'),
 M('g16','Where ___ the bookstore?',['is','are','am','do'],'the bookstore 一個地方 → is。','be 動詞問句'),
 M('g17','哪一句是對的？',['They are lions.','They is lions.','They am lions.','They be lions.'],'They → are。','be 動詞：we / they'),
 M('g20','There ___ three lions.',['are','is','am','do'],'three lions 三隻 → There are。口訣：一個用 is，兩個以上用 are。','There is / are'),
 M('g21','There ___ one horse.',['is','are','am','do'],'one horse 一隻 → There is。','There is / are'),
 R('g22','我要去公園。',['I','am','going','to','the','park','.'],['is'],'I → am。','be 動詞句子'),
 R('g23','他們是猴子。',['They','are','monkeys','.'],['is'],'They → are。','be 動詞句子'),
 R('g24','Tom 要去銀行。',['Tom','is','going','to','the','bank','.'],['are'],'Tom 一個人 → is。','be 動詞句子'),
 R('g25','你要去超市嗎？',['Are','you','going','to','the','supermarket','?'],['Is'],'問句：Are 放第一個，主詞 you。','be 動詞句子'),
 R('g26','她要去哪裡？',['Where','is','she','going','?'],['are'],'Where 放第一個，she → is。','be 動詞句子'),
 R('g27','這隻大象很大。',['The','elephant','is','big','.'],['are'],'一隻大象 → is。','be 動詞句子'),
];
const JL3=[
 L('d1','sunny',['sunny','Sunday','Sammy','funny'],'sunny 晴朗的。','天氣'),
 L('d2','windy',['windy','Wendy','weather','window'],'windy 颳風的。','天氣'),
 L('d3','cloudy',['cloudy','cold','crowd','could'],'cloudy 多雲的。','天氣'),
 L('d4','rainy',['rainy','runny','rain','ready'],'rainy 下雨的。','天氣'),
 L('d5','city',['city','Kitty','pity','kitten'],'c 後面接 i，唸 /s/：city。','c 的發音'),
 L('d6','cool',['cool','cold','could','cook'],'cool 涼爽的。','天氣'),
 W('d7','weather','天氣',['w','ea','th','er'],['ee','f'],'w-ea-th-er，ea 唸短音 /ɛ/。','天氣拼字'),
 W('d8','cloudy','多雲的',['cl','ou','dy'],['ow','di'],'cl-ou-dy。','天氣拼字'),
 W('d9','windy','颳風的',['w','in','dy'],['en','di'],'wind + y。','天氣拼字'),
 W('d10','rainy','下雨的',['r','ai','ny'],['ay','ni'],'rain + y，ai 在字中間。','天氣拼字'),
 W('d11','city','城市',['c','i','ty'],['s','ti'],'c 後面接 i 唸 /s/，但拼字還是用 c。','c 的發音'),
 W('d12','cold','冷的',['c','o','ld'],['k','oa'],'c-o-ld。','天氣拼字'),
 R('d13','天氣怎麼樣？',["How's",'the','weather','?'],['What'],"How's = How is。",'How\'s the weather?'),
 R('d14','天氣晴朗又炎熱。',["It's",'sunny','and','hot','.'],['is'],"It's + 天氣。",'It\'s ___ and ___.'),
 R('d15','今天下雨嗎？',['Is','it','rainy','today','?'],['Are'],'it 搭配 Is。','Is it ___ today?'),
 R('d16','這裡又冷又颳風。',["It's",'cold','and','windy','here','.'],['wind'],'windy 是形容詞「颳風的」；wind 是名詞「風」。','It\'s ___ and ___.'),
 R('d17','我們去海邊吧。',["Let's",'go','to','the','beach','.'],['going'],"Let's + 原形動詞。",'Let\'s go to ___.'),
 M('d18',"A: How's the weather in Taichung?　B: ______","It's cloudy.|I'm fine.|It's Monday.|Yes, it is.".split('|'),'問天氣要回答天氣。','How\'s the weather?'),
 M('d19','「涼爽的」英文是哪一個？',['cool','cold','cloudy','hot'],'cool 涼爽的；cold 冷的。','天氣'),
 M('d20',"35°C，出大太陽。It's sunny and ______.",['hot','cold','cool','rainy'],'35 度很熱：hot。','天氣'),
 M('d21',"−8°C，在下雪。It's very ______.",['cold','hot','warm','sunny'],'零下 8 度很冷：cold。','天氣'),
 M('d22','city 的 c 唸什麼音？',['/s/','/k/','/tʃ/','/g/'],'c 後面是 e、i、y 時唸 /s/。','c 的發音'),
 M('d23','candy 的 c 唸什麼音？',['/k/','/s/','/tʃ/','/dʒ/'],'c 後面是 a、o、u 時唸 /k/。','c 的發音'),
 M('d24',"「I can't wait.」是什麼意思？",['我等不及了','我不能等你','我不喜歡等','我在等公車'],"I can't wait. 我等不及了（很期待）。",'日常用語')
];
const JL4=[
 L('e1','music',['music','math','mice','mouse'],'music 音樂。','科目'),
 L('e2','science',['science','social','seesaw','sister'],'science 自然科學。','科目'),
 L('e3','class',['class','close','grass','glass'],'class 課。','科目'),
 L('e4','gym',['gym','game','gum','jam'],'g 後面接 y，唸 /dʒ/：gym。','g 的發音'),
 L('e5','English',['English','Chinese','PE','art'],'English 英文。','科目'),
 W('e6','music','音樂',['m','u','s','ic'],['oo','k'],'m-u-s-ic，字尾 ic。','科目拼字'),
 W('e7','science','自然科學',['sc','i','en','ce'],['s','se'],'sc-i-en-ce，開頭 sc。','科目拼字'),
 W('e8','class','課；班級',['cl','a','ss'],['gl','s'],'class 字尾兩個 s。','科目拼字'),
 W('e9','English','英文',['En','gl','ish'],['In','sh'],'En-gl-ish，第一個字母大寫。','科目拼字'),
 W('e10','Chinese','國語',['Ch','i','nese'],['Sh','ee'],'Ch-i-nese，第一個字母大寫。','科目拼字'),
 R('e11','你喜歡什麼科目？',['What','subject','do','you','like','?'],['does'],'you 搭配 do。','What subject do you like?'),
 R('e12','我喜歡體育。',['I','like','PE','.'],['likes'],'I 後面 like 不加 s。','I like ___.'),
 R('e13','你今天有數學課嗎？',['Do','you','have','math','class','today','?'],['Does'],'you 搭配 Do。','Do you have ___ class?'),
 R('e14','Andy 星期一有音樂課。',['Andy','has','music','class','on','Monday','.'],['have'],'Andy 是第三人稱單數，用 has。','has / have'),
 R('e15','快點！我們遲到了。',['Hurry','!','We','are','late','.'],['is'],'We 搭配 are。','日常用語'),
 M('e16','Mary ______ have Chinese class on Monday.',["doesn't","don't","isn't",'not'],"Mary 是單數，否定用 doesn't + 原形 have。",'has / doesn\'t have'),
 M('e17','Andy ______ music class today.',['has','have','is','are'],'Andy 是第三人稱單數：has。','has / have'),
 M('e18','gym 的 g 唸什麼音？',['/dʒ/','/g/','/k/','/ʒ/'],'g 後面是 e、i、y 時常唸 /dʒ/。','g 的發音'),
 M('e19','gum 的 g 唸什麼音？',['/g/','/dʒ/','/k/','/j/'],'g 後面是 a、o、u 時唸 /g/。','g 的發音'),
 M('e20','「國語」的英文是哪一個？',['Chinese','English','China','chicken'],'Chinese 國語（中文）。','科目'),
 M('e21','「Let me show you.」是什麼意思？',['我示範給你看','讓我看看你','給我看你的','我們走吧'],'Let me show you. 我示範給你看。','日常用語'),
 M('e22','A: Do you like art class?　B: No, I don\'t. I like ______.',['music class','yes','do','Monday'],'回答喜歡的科目。','Do you like ___ class?')
];
const JC=[
 L('f1','tangerine',['tangerine','tiger','telephone','tomorrow'],'tangerine 橘子。','中國新年'),
 L('f2','rice cake',['rice cake','rice','raise','race car'],'rice cake 年糕。','中國新年'),
 L('f3','lion dance',['lion dance','lion','line dance','light'],'lion dance 舞獅。','中國新年'),
 L('f4','luck',['luck','lake','lock','look'],'luck 運氣。','中國新年'),
 W('f5','luck','運氣',['l','u','ck'],['a','k'],'l-u-ck，ck 在字尾。','新年拼字'),
 W('f6','eat','吃',['ea','t'],['ee','d'],'ea 唸長音 /i/。','新年拼字'),
 W('f7','red','紅色',['r','e','d'],['a','t'],'r-e-d。','新年拼字'),
 W('f8','dinner','晚餐',['d','in','n','er'],['ar','en'],'din-ner，中間兩個 n。','新年拼字'),
 W('f9','tangerine','橘子',['tan','ger','ine'],['gar','een'],'tan-ger-ine。','新年拼字'),
 R('f10','紅色是好運的顏色。',['Red','is','the','color','of','good','luck','.'],['are'],'Red 是單數，用 is。','閱讀句型'),
 R('f11','家人一起吃團圓飯。',['Families','have','a','big','dinner','together','.'],['has'],'Families 是複數，用 have。','閱讀句型'),
 R('f12','他們貼春聯。',['They','put','up','spring','couplets','.'],['on'],'put up 張貼。','閱讀句型'),
 R('f13','父母給孩子壓歲錢。',['Parents','give','children','lucky','money','.'],['gives'],'Parents 是複數，give 不加 s。','閱讀句型'),
 M('f14','「年糕」的英文是哪一個？',['rice cake','rice','cake','dumplings'],'rice cake 年糕。','中國新年'),
 M('f15','「舞獅」的英文是哪一個？',['lion dance','lion','dance party','dragon boat'],'lion dance 舞獅。','中國新年'),
 M('f16','「紅包」的英文是哪一個？',['red envelope','red money','red paper','red bag'],'red envelope 紅包。','中國新年'),
 M('f17',"「Chinese New Year's Eve」是什麼？",['除夕','大年初一','元宵節','端午節'],"New Year's Eve 除夕。",'中國新年'),
 M('f18','You can see red decorations everywhere ______ Chinese New Year.',['during','under','up','color'],'during 在……期間。','閱讀'),
 M('f19','「春聯」的英文是哪一個？',['spring couplets','spring rolls','spring days','spring flowers'],'spring couplets 春聯；spring rolls 是春捲。','中國新年')
];

/* 主詞動詞抓抓樂（12/26 10:00 上線；老師「試玩新版本」先看得到）：句子切成卡片，s＝主詞那張、v＝動詞那張。
   原則：只放直述句和 be 動詞問句，不放縮寫（It's 拆成 It is），避免小朋友抓不到。 */
const EN2=Date.now()>=Date.UTC(2026,11,26,2)||!!window.ARPV;window.EN2_ON=EN2;
const SV=(id,line,s,v,zh,exp)=>{const parts=line.split('|');return {id,type:'sv',parts,s,v,zh,exp,skill:'主詞＋動詞',q:'抓出主詞和動詞：'+parts.join(' ')}};
const SV_HL3=[
 SV('s1','I|am going|to|the library.',0,1,'我要去圖書館。','主詞 I（我）→ be 動詞用 am；am going 一起當動詞「要去」。'),
 SV('s2','My sister|is going|to|the park.',0,1,'我姊姊要去公園。','My sister 是一個人 → is going。'),
 SV('s3','We|are going|to|the museum.',0,1,'我們要去博物館。','We 是兩個人以上 → are going。'),
 SV('s4','Tom|is going|to|the bank.',0,1,'Tom 要去銀行。','Tom 是一個人 → is going。'),
 SV('s5','The park|is|on|Green Street.',0,1,'公園在綠街上。','主詞是 the park（一個地方）→ is。'),
 SV('s6','The post office|is|on|Blue Street.',0,1,'郵局在藍街上。','主詞是 the post office → is。'),
 SV('s7','They|are going|to|the supermarket.',0,1,'他們要去超市。','They → are going。'),
 SV('s8','Mom|is going|to|the hospital.',0,1,'媽媽要去醫院。','Mom 是一個人 → is going。'),
 SV('s9','Ben and Amy|are going|to|the bookstore.',0,1,'Ben 和 Amy 要去書店。','Ben and Amy 是兩個人 → are going。'),
 SV('s10','The library|is|on|Red Street.',0,1,'圖書館在紅街上。','主詞是 the library → is。'),
 SV('s11','Where|is|the park?',2,1,'公園在哪裡？','問句的動詞 is 跑到主詞 the park 前面了。'),
 SV('s12','Is|the bank|on|Green Street?',1,0,'銀行在綠街上嗎？','問句：動詞 Is 放最前面，主詞是 the bank。')
];
const SV_HL4=[
 SV('s1','I|see|three bears.',0,1,'我看到三隻熊。','主詞 I；動詞 see（看到）。'),
 SV('s2','They|are|tigers.',0,1,'牠們是老虎。','They → are。'),
 SV('s3','The elephant|is|big.',0,1,'這隻大象很大。','一隻大象 → is。'),
 SV('s4','Tina|likes|zebras.',0,1,'Tina 喜歡斑馬。','Tina 是一個人 → like 要加 s：likes。'),
 SV('s5','The monkeys|are|cute.',0,1,'這些猴子很可愛。','monkeys 有 s，很多隻 → are。'),
 SV('s6','We|see|two koalas.',0,1,'我們看到兩隻無尾熊。','主詞 We；動詞 see。'),
 SV('s7','My brother|likes|lions.',0,1,'我哥哥喜歡獅子。','My brother 是一個人 → likes。'),
 SV('s8','The turtle|is|small.',0,1,'這隻烏龜很小。','一隻烏龜 → is。'),
 SV('s9','I|like|horses.',0,1,'我喜歡馬。','主詞 I → like 不加 s。'),
 SV('s10','She|likes|elephants.',0,1,'她喜歡大象。','She → likes（加 s）。'),
 SV('s11','The zebras|are|black and white.',0,1,'斑馬是黑白色的。','zebras 很多隻 → are。'),
 SV('s12','Are|the lions|big?',1,0,'這些獅子很大嗎？','問句：動詞 Are 放最前面，主詞是 the lions。')
];
const SV_HF=[
 SV('s1','Santa Claus|is|here!',0,1,'聖誕老公公來了！','Santa Claus 是一個人 → is。'),
 SV('s2','The star|is|on the top.',0,1,'星星在最上面。','一顆星星 → is。'),
 SV('s3','We|hang|a bell|here.',0,1,'我們把鈴鐺掛在這裡。','主詞 We；動詞 hang（掛）。'),
 SV('s4','The gifts|are|ready.',0,1,'禮物準備好了。','gifts 很多個 → are。'),
 SV('s5','I|like|candy canes.',0,1,'我喜歡拐杖糖。','主詞 I；動詞 like。'),
 SV('s6','My mom|puts|the star|on the top.',0,1,'媽媽把星星放在最上面。','My mom 是一個人 → put 加 s：puts。'),
 SV('s7','They|decorate|the Christmas tree.',0,1,'他們裝飾聖誕樹。','主詞 They；動詞 decorate（裝飾）。'),
 SV('s8','The stocking|is|red.',0,1,'這隻聖誕襪是紅色的。','一隻襪子 → is。'),
 SV('s9','Tom|likes|the gifts.',0,1,'Tom 喜歡這些禮物。','Tom 是一個人 → likes。'),
 SV('s10','The bells|are|gold.',0,1,'鈴鐺是金色的。','bells 很多個 → are。')
];
const SV_HG=[
 SV('s1','She|is|my sister.',0,1,'她是我的姊姊。','口訣：他她它用 is。'),
 SV('s2','It|is|a zebra.',0,1,'牠是一隻斑馬。','It → is。'),
 SV('s3','They|are|tigers.',0,1,'牠們是老虎。','口訣：兩個以上通通 are。'),
 SV('s4','You|are|my friend.',0,1,'你是我的朋友。','口訣：你用 are。'),
 SV('s5','I|am|a student.',0,1,'我是學生。','口訣：我用 am。'),
 SV('s6','My brother|is going|to|the hospital.',0,1,'我哥哥要去醫院。','My brother 一個人 → is going。'),
 SV('s7','Amy and Ben|are going|to|the library.',0,1,'Amy 和 Ben 要去圖書館。','兩個人 → are going。'),
 SV('s8','The monkeys|are|cute.',0,1,'這些猴子很可愛。','monkeys 很多隻 → are。'),
 SV('s9','The elephant|is|big.',0,1,'這隻大象很大。','一隻 → is。'),
 SV('s10','Are|the koalas|cute?',1,0,'這些無尾熊可愛嗎？','問句：Are 在最前面，主詞是 the koalas。'),
 SV('s11','Is|it|a lion?',1,0,'牠是獅子嗎？','問句：Is 在最前面，主詞是 it。'),
 SV('s12','Where|is|the bookstore?',2,1,'書店在哪裡？','問句：動詞 is 在主詞 the bookstore 前面。')
];
const SV_JL3=[
 SV('s1','It|is|sunny|today.',0,1,'今天天氣晴朗。','說天氣用 It 當主詞 → It is。'),
 SV('s2','It|is|cold and windy.',0,1,'天氣又冷又颳風。','It → is。'),
 SV('s3','The weather|is|cool|today.',0,1,'今天天氣很涼爽。','主詞 the weather → is。'),
 SV('s4','We|go|to|the beach.',0,1,'我們去海邊。','主詞 We；動詞 go。'),
 SV('s5','I|like|rainy days.',0,1,'我喜歡下雨天。','主詞 I；動詞 like。'),
 SV('s6','It|is|cloudy|in Taipei.',0,1,'台北是陰天。','It → is。'),
 SV('s7','My dad|likes|sunny days.',0,1,'我爸爸喜歡晴天。','My dad 一個人 → likes。'),
 SV('s8','They|are|at|the beach.',0,1,'他們在海邊。','They → are。'),
 SV('s9','The city|is|hot|in summer.',0,1,'這個城市夏天很熱。','主詞 the city → is。'),
 SV('s10','Is|it|rainy|today?',1,0,'今天下雨嗎？','問句：Is 在最前面，主詞是 it。')
];
const SV_JL4=[
 SV('s1','I|like|PE.',0,1,'我喜歡體育。','主詞 I → like 不加 s。'),
 SV('s2','Andy|has|music class|on Monday.',0,1,'Andy 星期一有音樂課。','Andy 一個人 → has（不是 have）。'),
 SV('s3','We|have|math class|today.',0,1,'我們今天有數學課。','We → have。'),
 SV('s4','Mary|likes|science.',0,1,'Mary 喜歡自然。','Mary 一個人 → likes。'),
 SV('s5','You|have|English class|today.',0,1,'你今天有英文課。','You → have。'),
 SV('s6','My brother|likes|art class.',0,1,'我哥哥喜歡美術課。','My brother → likes。'),
 SV('s7','They|have|Chinese class|on Friday.',0,1,'他們星期五有國語課。','They → have。'),
 SV('s8','We|are|late!',0,1,'我們遲到了！','We → are。'),
 SV('s9','She|has|PE|today.',0,1,'她今天有體育課。','She → has。'),
 SV('s10','The class|is|fun.',0,1,'這堂課很好玩。','主詞 the class → is。')
];
const SV_JC=[
 SV('s1','Red|is|the color of good luck.',0,1,'紅色是好運的顏色。','主詞 Red → is。'),
 SV('s2','Families|have|a big dinner|together.',0,1,'家人一起吃團圓飯。','Families 很多家 → have。'),
 SV('s3','They|put up|spring couplets.',0,1,'他們貼春聯。','put up 一起當動詞「張貼」。'),
 SV('s4','Parents|give|children|lucky money.',0,1,'父母給孩子壓歲錢。','Parents 很多人 → give 不加 s。'),
 SV('s5','Grandma|gives|me|a red envelope.',0,1,'奶奶給我一個紅包。','Grandma 一個人 → gives。'),
 SV('s6','We|eat|rice cake.',0,1,'我們吃年糕。','主詞 We；動詞 eat。'),
 SV('s7','My dad|likes|the lion dance.',0,1,'我爸爸喜歡舞獅。','My dad → likes。'),
 SV('s8','I|eat|tangerines.',0,1,'我吃橘子。','主詞 I；動詞 eat。'),
 SV('s9','The lion dance|is|fun.',0,1,'舞獅很好玩。','主詞 the lion dance → is。'),
 SV('s10','Kids|get|red envelopes.',0,1,'小孩拿到紅包。','Kids 很多人 → get。')
];

/* 🧺 發音分類籃（12/26 上線）：依課本 Phonics。翰林 U3＝長音 o（o_e/oa/ow，例字 note rose boat goat low row），U4＝長音 u（u_e/ue/ui，例字 cute fuse Luke flute blue glue juice suit），
   另外放短音字對照；何嘉仁 L3＝c 的兩種唸法、L4＝g 的兩種唸法（只用規則字，gift/girl/get 這種例外字不放） */
const SO=(id,title,cats,words,exp)=>({id,type:'sort',q:'發音分類：'+title,title,cats,words,exp,skill:'字母拼讀'});
const LO='長音 o',SOo='短音 o',LU='長音 u',SU='短音 u';
const SORT_HL3=[
 SO('p1','長音 o 還是短音 o？',[LO,SOo],[['note',0],['rose',0],['boat',0],['low',0],['not',1],['hot',1],['dog',1],['box',1]],'長音 o 唸字母 O 的名字 /o/；短音 o 像 hot 的 /ɑ/。'),
 SO('p2','長音 o 有三種拼法',['o_e','oa','ow'],[['note',0],['rose',0],['home',0],['boat',1],['goat',1],['coat',1],['low',2],['row',2],['snow',2]],'o_e、oa、ow 都唸長音 /o/。'),
 SO('p3','四個籃子挑戰',['o_e','oa','ow',SOo],[['hope',0],['bone',0],['soap',1],['road',1],['slow',2],['grow',2],['hop',3],['pot',3]],'hope 有 e 唸長音；hop 沒有 e 唸短音。'),
 SO('p4','長音、短音大混合',['o_e','oa','ow',SOo],[['nose',0],['rose',0],['boat',1],['coat',1],['show',2],['low',2],['top',3],['fox',3]],'字尾有不發音的 e，前面的 o 就唸長音。')
];
const SORT_HL4=[
 SO('p1','長音 u 還是短音 u？',[LU,SU],[['cute',0],['flute',0],['blue',0],['juice',0],['cut',1],['bus',1],['sun',1],['cup',1]],'長音 u 唸 /ju/ 或 /u/；短音 u 像 cup 的 /ʌ/。cute 和 cut 只差一個 e！'),
 SO('p2','長音 u 有三種拼法',['u_e','ue','ui'],[['cute',0],['fuse',0],['flute',0],['blue',1],['glue',1],['true',1],['juice',2],['suit',2],['fruit',2]],'u_e、ue、ui 都唸長音 u。'),
 SO('p3','四個籃子挑戰',['u_e','ue','ui',SU],[['Luke',0],['cube',0],['glue',1],['clue',1],['suit',2],['fruit',2],['bus',3],['hug',3]],'cube 有 e 唸長音；bus、hug 沒有 e 唸短音。'),
 SO('p4','長音、短音大混合',['u_e','ue','ui',SU],[['tube',0],['mule',0],['blue',1],['true',1],['juice',2],['suit',2],['mud',3],['run',3]],'字尾有不發音的 e，前面的 u 就唸長音。')
];
const CK='c 唸 /k/',CS='c 唸 /s/（ce ci cy）',GG='g 唸 /g/',GJ='g 唸 /dʒ/（ge gi gy）';
const SORT_JL3=[
 SO('p1','c 的兩種聲音',[CK,CS],[['cat',0],['cake',0],['cold',0],['cup',0],['city',1],['cell',1],['ice',1],['rice',1]],'c 後面是 e、i、y 唸 /s/；後面是 a、o、u 唸 /k/。'),
 SO('p2','再分一次',[CK,CS],[['candy',0],['cool',0],['cut',0],['cloudy',0],['cent',1],['face',1],['mice',1],['pencil',1]],'face、mice 的 c 後面是 e → /s/；pencil 的 c 後面是 i → /s/。'),
 SO('p3','c 大挑戰',[CK,CS],[['cap',0],['coat',0],['cute',0],['cook',0],['center',1],['dance',1],['juice',1],['city',1]],'看 c 後面那個字母：e、i、y → /s/。')
];
const SORT_JL4=[
 SO('p1','g 的兩種聲音',[GG,GJ],[['game',0],['gate',0],['gum',0],['go',0],['gym',1],['gem',1],['giant',1],['page',1]],'g 後面是 e、i、y 常唸 /dʒ/；後面是 a、o、u 唸 /g/。'),
 SO('p2','再分一次',[GG,GJ],[['goat',0],['gas',0],['good',0],['gold',0],['cage',1],['giraffe',1],['orange',1],['huge',1]],'cage、orange、huge 的 g 後面是 e → /dʒ/。'),
 SO('p3','g 大挑戰',[GG,GJ],[['bag',0],['dog',0],['big',0],['leg',0],['large',1],['age',1],['stage',1],['gym',1]],'g 在字尾（bag、dog）唸 /g/；ge 唸 /dʒ/。')
];
/* 💬 對話聊天室（12/26 上線）：課本句型的一問一答，對方先說，小朋友用字卡排出回答 */
const CH=(id,who,a,azh,tiles,extra,zh,exp,accept)=>({id,type:'chat',who,a,say:a,azh,tiles,extra,zh,exp,accept,q:'對話：'+a,skill:'對話句型'});
const CHAT_HL3=[
 CH('t1','Amy','Where are you going?','你要去哪裡？',["I'm",'going','to','the','library','.'],['at','is'],'我要去圖書館。','問 Where are you going? 用 I\'m going to the ___. 回答。'),
 CH('t2','Ben','Where are you going?','你要去哪裡？',["I'm",'going','to','the','post office','.'],['in','go'],'我要去郵局。','going to the + 地點。'),
 CH('t3','Mom',"Where's the park?",'公園在哪裡？',["It's",'on','Blue','Street','.'],['in','at'],'它在藍街上。','在某條街上用 on。'),
 CH('t4','Tom',"Where's the museum?",'博物館在哪裡？',["It's",'on','Green','Street','.'],['in','go'],'它在綠街上。','在某條街上用 on。'),
 CH('t5','Amy','Are you going to the bank?','你要去銀行嗎？',['Yes',',','I','am','.'],['is','do'],'是的，我是。','Are you ...? 用 Yes, I am. 回答。'),
 CH('t6','Ben','Is the hospital on Red Street?','醫院在紅街上嗎？',['Yes',',','it','is','.'],['are','am'],'是的，它是。','Is it ...? 用 Yes, it is. 回答。'),
 CH('t7','Tina','Where is she going?','她要去哪裡？',["She's",'going','to','the','bookstore','.'],["I'm",'are'],'她要去書店。','問 she，就用 She\'s going to ___. 回答。'),
 CH('t8','Dad',"Let's take a picture.",'我們來拍照吧。',['Say','cheese','!'],['apples'],'說「起司」！','拍照時說 Say cheese!')
];
const CHAT_HL4=[
 CH('t1','Ben','How many lions are there?','有幾隻獅子？',['There','are','nine','lions','.'],['is','lion'],'有九隻獅子。','很多隻用 There are，lions 要加 s。'),
 CH('t2','Amy','How many koalas are there?','有幾隻無尾熊？',["There's",'one','koala','.'],['are','koalas'],'有一隻無尾熊。',"一隻用 There's（= There is）。"),
 CH('t3','Tina','Does she like horses?','她喜歡馬嗎？',['Yes',',','she','does','.'],['do','is'],'是的，她喜歡。','Does 問句用 does 回答。'),
 CH('t4','Tom','Does he like tigers?','他喜歡老虎嗎？',['No',',','he',"doesn't",'.','He','likes','zebras','.'],["don't",'like'],'不，他不喜歡。他喜歡斑馬。','he 後面的 like 要加 s：likes。'),
 CH('t5','Mom','Do you like monkeys?','你喜歡猴子嗎？',['Yes',',','I','do','.'],['does','am'],'是的，我喜歡。','Do you ...? 用 Yes, I do. 回答。'),
 CH('t6','Ben','What do you see?','你看到什麼？',['I','see','three','bears','.'],['bear','sees'],'我看到三隻熊。','三隻要用複數 bears。'),
 CH('t7','Amy',"Run! It's a bear!",'快跑！是熊！',['Calm','down','.'],['up'],'冷靜一點。','Calm down. 冷靜一點。'),
 CH('t8','Dad','How many turtles are there?','有幾隻烏龜？',['There','are','two','turtles','.'],['is','turtle'],'有兩隻烏龜。','兩隻用 There are。')
];
const CHAT_HF=[
 CH('t1','Amy','Merry Christmas!','聖誕快樂！',['Merry','Christmas','!'],['Happy'],'聖誕快樂！','別人說 Merry Christmas! 也回 Merry Christmas!'),
 CH('t2','Grandma','Here is a gift for you.','這是給你的禮物。',['Thank','you','for','your','gift','.'],['to'],'謝謝你的禮物。','Thank you for ___. 謝謝你的 ___。'),
 CH('t3','Ben',"Where's the star?",'星星在哪裡？',["It's",'on','the','top','.'],['in'],'它在最上面。','在最上面：on the top。'),
 CH('t4','Mom',"Let's decorate the tree.",'我們來裝飾聖誕樹吧。',['OK','!',"Let's",'hang','a','bell','here','.'],['bells'],'好！我們把鈴鐺掛在這裡吧。','a 後面用單數 bell。')
];
const CHAT_JL3=[
 CH('t1','Amy',"How's the weather?",'天氣怎麼樣？',["It's",'sunny','and','hot','.'],['is'],'天氣晴朗又炎熱。',"回答天氣用 It's ___."),
 CH('t2','Ben',"How's the weather in Taipei?",'台北天氣怎麼樣？',["It's",'cloudy','.'],['cloud'],'是陰天。','cloudy 是形容詞「多雲的」。'),
 CH('t3','Tina','Is it rainy today?','今天下雨嗎？',['Yes',',','it','is','.'],['am','are'],'是的。','Is it ...? 用 Yes, it is. 回答。'),
 CH('t4','Mom','Is it cold today?','今天冷嗎？',['No',',','it',"isn't",'.',"It's",'warm','.'],["aren't"],'不冷，很溫暖。',"No, it isn't. 後面再說真正的天氣。"),
 CH('t5','Dad',"How's the weather today?",'今天天氣怎麼樣？',["It's",'cold','and','windy','.'],['wind'],'又冷又颳風。','windy 是「颳風的」；wind 是「風」。'),
 CH('t6','Ben',"Let's go to the beach!",'我們去海邊吧！',['I',"can't",'wait','!'],['go'],'我等不及了！',"I can't wait! 我等不及了（很期待）。")
];
const CHAT_JL4=[
 CH('t1','Amy','What subject do you like?','你喜歡什麼科目？',['I','like','PE','.'],['likes'],'我喜歡體育。','I 後面 like 不加 s。'),
 CH('t2','Ben','What subject do you like?','你喜歡什麼科目？',['I','like','science','.'],['likes'],'我喜歡自然。','I like ___. 回答喜歡的科目。'),
 CH('t3','Mom','Do you have math class today?','你今天有數學課嗎？',['Yes',',','I','do','.'],['does','have'],'有，我有。','Do you ...? 用 Yes, I do. 回答。'),
 CH('t4','Tina','Do you like art class?','你喜歡美術課嗎？',['No',',','I',"don't",'.','I','like','music','class','.'],["doesn't",'likes'],'不，我不喜歡。我喜歡音樂課。',"No, I don't. 後面再說喜歡的科目。"),
 CH('t5','Tom','Does Andy have music class on Monday?','Andy 星期一有音樂課嗎？',['Yes',',','he','does','.'],['do','has'],'有，他有。','Does 問句用 does 回答。')
];
const SVX=(L,...a)=>EN2?L.concat(...a):L;
const U=(id,name,badge,items)=>({id,name,badge,items});
B.英語=B.英語||{};
B.英語.翰林={units:[U('U3','第3課 Unit 3 去哪裡（地點）',null,SVX(HL3,SV_HL3,SORT_HL3,CHAT_HL3)),U('U4','第4課 Unit 4 看動物',null,SVX(HL4,SV_HL4,SORT_HL4,CHAT_HL4)),U('F1','Festivals 聖誕節','🎄',SVX(HF,SV_HF,CHAT_HF)),U('G1','文法加強 主詞＋be 動詞（am / is / are）','✏️',SVX(HG,SV_HG))]};
B.英語.何嘉仁={units:[U('L3','第3課 Lesson 3 Weather',null,SVX(JL3,SV_JL3,SORT_JL3,CHAT_JL3)),U('L4','第4課 Lesson 4 I Like Science',null,SVX(JL4,SV_JL4,SORT_JL4,CHAT_JL4)),U('C1','Culture 中國新年','🧧',SVX(JC,SV_JC))]};
})();
