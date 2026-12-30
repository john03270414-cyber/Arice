/* 學習島新版內頁（12/26 10:00 對學生開放；老師開「試玩新版本」可以先看）
   科目＝航線圖（每個單元是一座小島，學會愈多，島愈熱鬧）、單元＝看動畫→重點卡→練習→玩遊戲、
   練習、結果、學習檔案、地理動畫館的入口。
   只負責「畫面」：出題、對答案、存成績都還是 index.html 原本的程式（用 init 傳進來）。
   圖在 assets/ui/（紙雕小島、橫幅、地圖），樣式在 ui3.css。改了這兩個檔，index.html 的 ?v= 要一起換。 */
window.UI3=(function(){
'use strict';
let X=null,S=null,A=null,esc=null;
const GEOV='20261225a';
/* 數學、自然的教學動畫：12/26 10:00 對學生開放（老師 12/25 說先上線），老師開「試玩新版本」可以先看 */
const EDU_FROM=Date.UTC(2026,11,26,2),eduOn=()=>Date.now()>=EDU_FROM||!!window.ARPV;
/* ---------- 小圖示 ---------- */
const sv=(d,x)=>`<svg class="ic3" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}${x||''}</svg>`;
const IC={back:sv('<path d="M15 5l-7 7 7 7"/>'),go:sv('<path d="M9 5l7 7-7 7"/>'),x:sv('<path d="M6 6l12 12M18 6L6 18"/>'),ok:sv('<path d="M5 12.5l4.500 4.500L19 7.500"/>'),film:sv('<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><path d="M10 9.200v5.600l4.800-2.800z" fill="currentColor"/>'),card:sv('<rect x="7" y="4" width="13" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h9M11 9h5M11 13h5"/>'),pen:sv('<path d="M4 20l1.200-4.800L16.500 4a1.800 1.800 0 0 1 2.600 0l.9.900a1.800 1.800 0 0 1 0 2.600L8.800 18.800z"/><path d="M14.500 6.200l3.300 3.300"/>'),game:sv('<path d="M7.500 7h9a5 5 0 0 1 4.900 6l-.7 3.300a2.300 2.300 0 0 1-4 1L15 15.500H9l-1.700 1.800a2.300 2.300 0 0 1-4-1L2.600 13a5 5 0 0 1 4.900-6z"/><path d="M8 9.800v3.400M6.300 11.500h3.400"/><circle cx="16" cy="10.500" r=".6" fill="currentColor"/><circle cx="18" cy="12.500" r=".6" fill="currentColor"/>'),lock:sv('<rect x="5" y="10.500" width="14" height="9.500" rx="2"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>'),star:'<svg class="ic3" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.800l2.800 5.900 6.400.8-4.700 4.400 1.200 6.300L12 17.100l-5.700 3.100 1.200-6.300L2.800 9.500l6.400-.8z" fill="currentColor"/></svg>',tape:sv('<rect x="3" y="8" width="18" height="8" rx="1.500" fill="currentColor" stroke="none" opacity=".35"/><path d="M3 8h18v8H3z"/>')};

/* ---------- 教學動畫：哪個單元配哪幾支、題目和重點卡怎麼對到動畫 ----------
   社會、自然用單元代號（各版本不會重複）；數學兩個版本的代號一樣，前面加 K（康軒）或 N（南一）。 */
const EPT={plates:'臺灣島怎麼長出來的',rivers:'臺灣的河為什麼又短又陡',landa:'山地、丘陵、台地',landb:'盆地和平原',coast4:'四種海岸繞一圈',sand:'沙岸：沙子堆出來的海岸',cape:'岬灣海岸：海浪雕刻師',fault:'斷層海岸：又高又陡的東部',coral:'珊瑚礁海岸：海底花園',lagoon:'滄海變桑田：台江內海',slope:'山坡地亂開發，會怎麼樣？',sink:'地下水抽太多，地會往下掉',dam:'石門水庫為什麼變淺了？',farm:'平原種稻，丘陵種茶',fish:'臺灣的海和漁業',mine:'山裡的寶藏：大樹和礦產',live:'原住民族怎麼和自然一起生活',deer:'梅花鹿為什麼不見了？',sites:'史前的人住在哪裡',routes:'歐洲人怎麼坐船來臺灣',hub:'今天的臺灣：海上的十字路口',forts:'荷蘭在南，西班牙在北',early:'水圳來了，田變多了',ports:'開港以後，臺灣往北發展'};
const EPT2={mfadd:'分母不一樣，怎麼加？',mfsub:'分數不夠減，怎麼辦？',mcalc:'一長串的算式，要先算哪裡？',mquick:'聰明算：湊成 100 最好算',mtime:'時間乘一乘、分一分',msym:'對摺一下，兩邊一樣嗎？',mpara:'歪歪的四邊形，面積怎麼算？',mtri:'三角形的面積為什麼要 ÷ 2？',mtrap:'梯形的面積公式，其實很好記',mcube:'紙盒有幾個面、幾條邊？',mprism:'柱體、錐體和球，怎麼分？',sdiss:'鹽放進水裡，跑到哪裡去了？',sacid:'誰是酸的？誰是鹼的？',srain:'雨水也會酸酸的？',selec:'手溼溼的，為什麼不能碰插座？',sgrav:'蘋果為什麼一定往下掉？',shill:'從高的地方滑下來，會比較快嗎？',sspring:'彈簧為什麼可以秤重量？',stug:'拔河的時候，繩子會往哪邊跑？',sfric:'球為什麼會愈滾愈慢？',ssun:'影子為什麼有長有短？',sseason:'夏天的太陽，為什麼特別高？',splanet:'太陽的一家人：八大行星',snorth:'迷路了，找北極星就對了',sstar4:'春夏秋冬，看到的星星不一樣',sburn:'火要燒起來，需要什麼？',soxy:'空氣裡面有什麼？',sfire:'滅火三招，還有油鍋起火怎麼辦',srust:'鐵為什麼會生鏽？'};Object.assign(EPT,EPT2);
const EPU={H31:[['early',/水圳|瑠公|八堡|曹公|一府|二鹿|三艋舺|艋舺|鹿港|開墾|稻米|蔗糖|藥材|布匹/g]],
 H32:[['ports',/開港|通商|口岸|淡水|安平|打狗|雞籠|樟腦|陶德|大稻埕|重心|洋行|臺灣茶|出口/g]],
 H41:[['plates',/板塊|隆起|侵蝕作用|地震|浮出|海岸山脈/g],['rivers',/河川|溪|上游|下游|淡水河|蓄存|發源/g],['landa',/山地|丘陵|台地|太平山|北埔|埤塘|林場|伐木|階梯式|茶園/g],['landb',/盆地|平原|臺北|捷運|蓮霧|池上|甘蔗|河港|縱谷/g]],
 H42:[['cape',/岬|海灣|野柳|女王頭|良港|基隆|深澳|北部|奇岩|海蝕/g],['fault',/斷層|斷崖|東部|梯田|陡|階地|豐濱/g],['sand',/沙岸|沙洲|潟湖|沙灘|鹽|牡蠣|蚵|西部|堆積/g],['coral',/珊瑚|墾丁|浮潛|南部|熱帶/g],['coast4',/四種海岸|海岸類型/g]],
 H43:[['slope',/山坡|土石流|山崩|廬山|水土|滑動/g],['sink',/地下水|下陷|高腳屋|高粱|莫拉克|溼地|陸化/g],['dam',/石門|水庫|淤積|蓄水/g]],
 K31:[['sites',/八仙洞|卑南|十三行|豐田玉|史前|石器|遺址|陶|金屬器|煉鐵|考古/g]],
 K32:[['live',/巴拉告|獵|賽德克|阿美族|馬太鞍|與自然共存|共存|竹子/g]],
 K41:[['hub',/高雄港|貨櫃|東北亞|東南亞|臺灣海峽|樞紐|四面環海|今日/g],['routes',/航線|好望角|巴達維亞|馬尼拉|澳門|福爾摩沙|荷蘭|西班牙|大航海|香料|瓷器|絲綢|印度洋|陸上/g]],
 K42:[['forts',/城|紅毛|赤崁|安平|和平島|荷蘭|西班牙|1624|1626|1642|1653/g],['lagoon',/台江|內海/g]],
 K43:[['deer',/梅花鹿|鹿皮|鹿肉|鹿角|鹿群|捕鹿|獵鹿/g]],
 N31:[['fish',/漁|魚|海域|海流|養殖|海底|產卵/g],['farm',/稻|茶|糖|農|虎尾|三星|白河|作物|蓮|丘陵|平原/g]],
 N32:[['mine',/礦|煤|金瓜石|林場|禁伐|木材|森林|阿里山|山城|鐵路|大理石|瑞芳|九份|伐/g]],
 N41:[['lagoon',/台江|大員|安平|內海|填平|滄海|西推進/g],['sand',/沙岸|沙灘|河口|泥沙|沙洲|潟湖/g],['fish',/烏魚|福建漁民/g]],
 N42:[['forts',/堡|城|大員|淡水|雞籠|1624|1626|1642|宜蘭/g],['routes',/航線|香料|葡萄牙|福爾摩沙|澎湖|馬尼拉|巴達維亞|澳門|航路|大航海/g]],
 SH31:[['sdiss',/溶|蒸發|食鹽|重量/g]],
 SH32:[['sacid',/酸|鹼|中性|石蕊|試紙|高麗菜|指示劑/g]],
 SH33:[['selec',/導電|LED|電線|電池|觸電|發亮|不亮|插座/g],['srain',/pH|酸雨|雨水/g]],
 SH41:[['sgrav',/引力|接觸力|超距|磁力|掉|落下|作用點|支撐/g],['shill',/位能|動能|速度|快|滑|高處|秒/g]],
 SH42:[['sspring',/彈簧|伸長|砝碼|彈性|刻度|掛/g],['stug',/拔河|靜止|相等|兩個力|兩力|方向相反|較大/g],['sgrav',/形狀|運動狀態/g]],
 SH43:[['sfric',/摩擦|砂紙|卡紙|止滑|流線|粗糙|光滑|潤滑/g]],
 SK31:[['ssun',/方位|影子|棉線|吸管|竿|量角器|指北針|觀測/g],['sseason',/夏至|冬至|春分|秋分|四季|升起|落下|晝|季/g]],
 SK32:[['splanet',/恆星|行星|衛星|星|太陽系|月球/g]],
 SK33:[['snorth',/北極星|北斗|仙后|逆時針|星等|亮/g],['sstar4',/大三角|四邊形|季|光年|星座|織女|牛郎|宿|河/g]],
 SK41:[['soxy',/變因|氮氣|氧氣|雙氧水|金針菇|線香|二氧化碳|78|21/g],['sburn',/蠟燭|燃燒需要|搧|熄滅|瓶/g]],
 SK42:[['sfire',/滅火|油鍋|鍋蓋|灑水|防火|隔絕|移除|降低溫度|火災|爐火|澆水/g],['sburn',/三要素|可燃物|助燃物|燃點|木炭|紙/g]],
 SK43:[['srust',/鏽|防鏽|油漆|鋼絲絨|暖暖包|不鏽鋼/g]],
 SN11:[['ssun',/方位|影子|高度角|相反|竿|中午/g],['sseason',/夏至|冬至|春分|秋分|四季|晝|窗|季/g]],
 SN31:[['sdiss',/溶|蒸發|食鹽|重量|攪拌/g]],
 SN32:[['sacid',/酸|鹼|中性|石蕊|試紙|高麗菜|指示劑/g]],
 SN33:[['selec',/導電|LED|發光二極體|電線|電池|觸電|發亮|不亮/g]],
 SN41:[['sgrav',/引力|重力|接觸力|磁力|落下|掉/g],['sspring',/彈簧|伸長|砝碼|彈性|刻度|歸零/g],['stug',/拔河|平衡|靜止|相反/g]],
 SN42:[['sfric',/摩擦|砂紙|粗糙|光滑|平滑|止滑|潤滑|滾|鎂粉/g]],
 N43:[['deer',/梅花鹿|鹿皮|鹿肉|鹿角|鹿群|捕鹿|獵鹿/g],['forts',/遮堡|赤崁|紅毛井|外牆/g],['routes',/瓷器|絲綢|香料|日本的銀|轉賣/g]]};
/* 數學：由上往下，第一個對到的就是 */
const EPM={frac:[['mfsub',/借|不夠減/],['mfadd',/./]],sym:[['msym',/./]],calc:[['mquick',/簡便|最快|分配律|交換|結合|合併|\) × \d+ = (100|1500)|= 100 × /],['mcalc',/./]],area:[['mtrap',/梯形/],['mtri',/三角形/],['mpara',/./]],solid:[['mprism',/./]],time:[['mtime',/./]],box:[['mcube',/./]]};
const EPMU={KU6:'frac',KU7:'sym',KU8:'calc',KU9:'area',KU10:'solid',NU6:'frac',NU7:'calc',NU8:'area',NU9:'time',NU10:'box'};
const EPML={frac:['mfadd','mfsub'],sym:['msym'],calc:['mcalc','mquick'],area:['mpara','mtri','mtrap'],solid:['mprism'],time:['mtime'],box:['mcube']};
const ek=(uid,subj,pub)=>subj==='數學'?(pub==='康軒'?'K':pub==='南一'?'N':'?')+uid:subj==='社會'||subj==='自然'?uid:'';
const epsOf=(uid,subj,pub)=>{if(subj!=='社會'&&!eduOn())return [];const k=ek(uid,subj,pub);return subj==='數學'?EPML[EPMU[k]]||[]:(EPU[k]||[]).map(x=>x[0])};
/* 用題目（或重點卡）的字找最像的那一支；地理題對到一個關鍵字就算，其他類要兩個以上，免得牛頭不對馬嘴 */
function epFor(uid,txt,cat,subj,pub){if(subj!=='社會'&&!eduOn())return '';if(subj==='數學'){for(const[id,re]of EPM[EPMU[ek(uid,subj,pub)]]||[])if(re.test(txt))return id;return ''}let b='',n=0;for(const[id,re]of EPU[ek(uid,subj,pub)]||[]){const m=(String(txt).match(re)||[]).length;if(m>n){n=m;b=id}}return n>=(cat==='地理'?1:subj==='自然'?2:3)?b:''}
const itText=it=>[it.q,it.q,(it.opts||[])[it.a],(it.pairs||[]).flat().join(' '),(it.steps||[]).join(' '),(it.spots||[]).map(p=>p.a).join(' '),(it.items||[]).map(x=>Array.isArray(x)?x[0]:x).join(' '),it.exp].filter(Boolean).join(' ');
/* 用字對不準的題目，直接指定（空的＝不放動畫） */
const EPQ={SH41:{n1:'',n2:''},SH42:{m7:'stug',c1:'stug',p3:'stug',m1:'sgrav',c2:'sgrav'},SK31:{m13:'',e1:''},SK41:{m2:'sburn',m3:'sburn',m9:'soxy',e1:'sburn',o1:''},SK42:{m11:'sfire',m12:'sfire',m14:'',e1:''},H32:{m17:'',c2:'',x2:'',m3:''},H41:{m14:'landb'},H42:{k1:'coast4',p1:'coast4',o3:'coast4'},K31:{m1:'',m2:'',k3:'',x2:''},K32:{m3:'',m12:''},K41:{m10:'routes',m9:'routes'},K42:{m6:'',c2:'',k2:''},K43:{p3:'routes',c1:'',x2:''},N31:{m3:'',m8:'slope',o2:'slope',m9:'',m10:'',m11:'',m14:'',o1:'',k2:'',k3:'',c1:'',x1:'',p3:''},N32:{p3:'',x1:''},N41:{m15:''},N42:{m2:'',m9:'',m18:'',k2:'',k3:'',x1:''},N43:{m1:'deer',x2:''}};
const itEp=(uid,it,subj,pub)=>{if(subj!=='社會'&&!eduOn())return '';const q=EPQ[ek(uid,subj,pub)||'-'];return q&&q[it.id]!=null?q[it.id]:epFor(uid,itText(it),it.cat,subj,pub)};
const geoRec=sid=>X.stuDoc(sid).geo||{};
const geoDone=sid=>{const g=geoRec(sid);return Object.keys(g).filter(k=>g[k]&&g[k].n)};
/* 打開動畫館：ep 直接放那一支；list 是課本有教的（沒給就用學生社會科的版本） */
const allEps=(sid,only)=>[...new Set(['社會','數學','自然'].filter(j=>!only||j===only).flatMap(j=>{const pub=X.pubOf(sid,j);return pub?X.unitsOf(j,pub).flatMap(u=>epsOf(u.id,j,pub)):[]}))];
function geoOpen(o){if(S.geo||S.mg)return;o=o||{};const sid=o.sid||(S.sess&&S.sess.sid)||(S.view&&S.view.sid);let list=o.list;if(!list&&sid)list=allEps(sid);
  const q=new URLSearchParams({embed:'1',v:GEOV});if(o.ep)q.set('ep',o.ep);if(list&&list.length)q.set('list',list.join());const dn=sid?geoDone(sid):[];if(dn.length)q.set('done',dn.join());if(o.prac)q.set('prac','1');const sj={數學:'math',自然:'sci'}[o.subj]||(o.ep&&EPT2[o.ep]?o.ep[0]==='m'?'math':'sci':'');if(sj)q.set('sj',sj);if(eduOn())q.set('all','1');
  const el=document.createElement('div');el.className='mgov geov';el.innerHTML=`<iframe title="動畫館" allow="autoplay" src="geo.html?${q}"></iframe>`;document.body.appendChild(el);document.documentElement.classList.add('mgon');S.geo={el,sid,uid:o.uid||'',subj:o.subj||'',trial:!sid||X.isTrialSid(sid)};try{X.XBGM.sync('play')}catch(e){}const f=el.firstChild;f.onload=()=>{try{f.contentWindow.focus()}catch(e){}}}
function geoClose(){const F=S.geo;if(!F)return;S.geo=null;F.el.remove();document.documentElement.classList.remove('mgon');X.render()}
function geoMsg(d){const F=S.geo;if(!F)return;if(d.ev==='quit')return geoClose();
  if(d.ev==='practice'){const u=F.uid;geoClose();if(u&&S.view&&S.view.n==='unit')A.startPractice({dataset:S.view.subj==='社會'?{u,cat:'地理'}:{u}});return}
  if((d.ev!=='seen'&&d.ev!=='quiz')||F.trial||!EPT[d.ep]||(S.db&&!S.stuReady))return;const doc=X.stuDoc(F.sid),g=doc.geo=doc.geo||{},r=g[d.ep]=Object.assign({n:0},g[d.ep]);r.t=Date.now();if(d.ev==='seen')r.n++;else{r.q=Math.max(r.q||0,Math.max(0,Math.min(9,Math.round(+d.ok)||0)));r.qn=Math.max(1,Math.min(9,Math.round(+d.n)||1));if(!r.n)r.n=1}S.stu[F.sid]=doc;X.saveStu(F.sid,1)}
/* 老師後台：誰看過哪幾支 */
function tGeo(){const ks=X.kids(),on=eduOn(),SJ=on?['社會','數學','自然']:['社會'],seen=(g,k)=>!!(g[k]&&g[k].n),fmt=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()}`};
  const rows=ks.map(st=>{const g=geoRec(st.id),L=SJ.map(j=>allEps(st.id,j)),all=Object.values(g).filter(r=>r&&r.n),last=Math.max(0,...all.map(r=>r.t||0)),n=L.map(a=>a.filter(k=>seen(g,k)).length);return {st,g,L,n,sum:n.reduce((a,b)=>a+b,0),last}}).sort((a,b)=>b.sum-a.sum||b.last-a.last);
  const cnt={};rows.forEach(r=>{for(const k in r.g)if(seen(r.g,k)){const c=cnt[k]=cnt[k]||{n:0,q:0,qn:0};c.n++;if(r.g[k].qn){c.q+=r.g[k].q||0;c.qn+=r.g[k].qn}}});const sj=k=>EPT2[k]?k[0]==='m'?'數學':'自然':'社會';
  return `<div class="stack"><div class="card stack"><div class="spread"><h3>🎬 ${on?'教學動畫':'地理動畫'}</h3><button class="btn sm" data-act="u3Geo">打開動畫館</button></div><p class="small muted">單元頁、重點卡、答錯的題目和地圖上的動畫館都能打開。看完一支、或做完「考考你」就會記錄；不算進題數、點數和學習之星。${on&&Date.now()<EDU_FROM?'<br>數學和自然的動畫 12/26 10:00 才對學生開放，現在只有老師看得到。':''}</p></div>
  <div class="tbl"><table><thead><tr><th>學生</th>${SJ.map(j=>`<th>${j}</th>`).join('')}<th>還沒看的</th><th>最近一次</th></tr></thead><tbody>${rows.map(r=>{const left=r.L.flat().filter(k=>!seen(r.g,k)).map(k=>esc(EPT[k]));return `<tr class="click" data-act="openStuT" data-id="${esc(r.st.id)}"><td style="white-space:nowrap"><b>${esc(r.st.name)}</b><div class="small muted">${esc(r.st.school||'')}</div></td>${r.L.map((a,i)=>`<td style="white-space:nowrap">${a.length?`<b>${r.n[i]}</b> / ${a.length}`:'—'}</td>`).join('')}<td class="small">${left.length?left.slice(0,3).join('、')+(left.length>3?`……還有 ${left.length-3} 部`:''):'全部看完'}</td><td class="small">${r.last?fmt(r.last):'—'}</td></tr>`}).join('')}</tbody></table></div>
  <div class="tbl"><table><thead><tr><th>動畫</th><th>科目</th><th>看過的人</th><th>考考你答對率</th></tr></thead><tbody>${Object.keys(EPT).filter(k=>on||!EPT2[k]).map(k=>[k,cnt[k]||{n:0}]).sort((a,b)=>b[1].n-a[1].n).map(([k,c])=>`<tr><td>${esc(EPT[k])}</td><td>${sj(k)}</td><td>${c.n} 人</td><td>${c.qn?Math.round(c.q/c.qn*100)+'%':'—'}</td></tr>`).join('')}</tbody></table></div></div>`}

/* ---------- 科目：航線圖 ---------- */
const stageOf=s=>{if(!s)return 0;if(s.st==='done')return 3;const p=s.tot?s.c.done/s.tot:0;return s.st==='new'?0:p>=.4?2:1};
const noOf=(u,i)=>u.badge||(String(u.name).match(/第\s*(\d+)/)||[])[1]||i+1;
const shortN=n=>String(n).replace(/^第\s*[\d一二三四五六七八九十]+\s*(單元|課)\s*/,'').replace(/^第\s*\d+\s*課\s*/,'').replace(/^活動\s*\d+\s*/,'')||String(n);
function subj(v){const{sid,subj}=v,ss=X.subjState(sid,subj),z=X.SM[subj].z,all=X.unitsOf(subj,ss.pub);let done=0,tot=0;
  const U=all.map((u,i)=>{const open=X.isOpen(subj,ss.pub,u.id),s=open?X.unitSummary(sid,subj,ss.pub,u):null;if(s){done+=s.c.done;tot+=s.tot}return{u,no:noOf(u,i),open,s}});
  const rk={weak:0,learn:1,new:2};let cur=null;U.forEach(x=>{if(!x.open||x.s.st==='done')return;if(!cur||rk[x.s.st]<rk[cur.s.st])cur=x});const fo=X.isOpen(subj,ss.pub,'__final');
  const isl=U.map(x=>{const s=x.s;if(!x.open)return `<button type="button" class="isl lock" data-act="lockedUnit"><span class="u3ia"><img src="assets/ui/isl-${z}-0.webp" width="340" height="258" alt=""></span><span class="u3ip"><span class="u3in"><i>${esc(x.no)}</i><b>${esc(shortN(x.u.name))}</b></span><span class="u3is">${IC.lock}老師還沒開放</span></span></button>`;
    const p=s.tot?s.c.done/s.tot:0;return `<button type="button" class="isl s-${s.st}${x===cur?' cur':''}" data-act="openUnit" data-u="${esc(x.u.id)}" data-done="${s.st==='done'?1:0}"><span class="u3ia"><img src="assets/ui/isl-${z}-${stageOf(s)}.webp" width="340" height="258" alt="">${s.st==='weak'?'<img class="u3rc" src="assets/ui/rainc.webp" width="170" height="150" alt="">':''}</span><span class="u3ip"><span class="u3in"><i>${esc(x.no)}</i><b>${esc(shortN(x.u.name))}</b></span><span class="u3is">${s.st==='done'?`${IC.star}學會了`:s.st==='new'?'還沒開始':`<span class="u3mb"><u style="width:${Math.max(4,p*100).toFixed(0)}%"></u></span>${s.st==='weak'?'<em>要加強</em>':''}學會 ${s.c.done}／${s.tot} 題`}</span></span></button>`}).join('');
  const when=((S.cfg&&S.cfg.open)||{})[X.ukey(subj,ss.pub,'__final')]===undefined?'12/28 開放':'老師還沒開放';
  const fin=`<button type="button" class="isl fin${fo?'':' lock'}${!cur&&fo?' cur':''}" data-act="${fo?'startFinal':'lockedFinal'}"><span class="u3ia"><img src="assets/ui/isl-final-${fo?1:0}.webp" width="340" height="258" alt=""></span><span class="u3ip"><span class="u3in"><b>總複習</b></span><span class="u3is">${fo?'所有單元混合出 20 題':IC.lock+when}</span></span></button>`;
  const a=X.avatar(sid);
  return `<div class="u3p u3s z-${z}"><header class="u3h"><button type="button" class="u3b" data-act="backStu">${IC.back}地圖</button><div class="u3t"><h1>${subj}島</h1><p>${esc(ss.pub)}版，已經學會 <b>${done}</b> 題，共 ${tot} 題</p></div><div class="u3f" aria-hidden="true"><b>${tot?Math.round(done/tot*100):0}</b>%</div></header>
  <div class="chart"><svg class="route" aria-hidden="true"></svg>${isl}${fin}<div class="boat" aria-hidden="true"><span class="u3bs">從這裡出發</span><span class="av" style="--av:${a.c}">${a.e}</span><img src="assets/ui/hull.webp" width="180" height="70" alt=""></div></div></div>`}
/* 島排成來回彎的航線，再把線連起來 */
function chart(){const c=document.querySelector('.chart');if(!c)return;const L=[...c.querySelectorAll('.isl')],W=c.clientWidth,n=L.length;if(!W)return;const cols=W<560?2:W<840?3:n<=6?3:4;c.style.setProperty('--cols',cols);const k0=W<560?.45:1;
  L.forEach((e,i)=>{const r=Math.floor(i/cols),k=i%cols,col=r%2?cols-1-k:k;e.style.gridRow=r+1;e.style.gridColumn=col+1;e.style.marginTop=[4,34,10,40][(col*3+r)%4]*k0+'px'});
  const box=c.getBoundingClientRect(),P=L.map(e=>{const a=e.querySelector('.u3ia').getBoundingClientRect();return [a.left-box.left+a.width/2,a.top-box.top+a.height*.80,a.width]});
  const seg=(i)=>{const a=P[Math.max(0,i-1)],b=P[i],d=P[i+1],e=P[Math.min(n-1,i+2)];return `M${b[0].toFixed(1)} ${b[1].toFixed(1)}C${(b[0]+(d[0]-a[0])/6).toFixed(1)} ${(b[1]+(d[1]-a[1])/6).toFixed(1)} ${(d[0]-(e[0]-b[0])/6).toFixed(1)} ${(d[1]-(e[1]-b[1])/6).toFixed(1)} ${d[0].toFixed(1)} ${d[1].toFixed(1)}`};
  const sv=c.querySelector('.route');sv.setAttribute('viewBox',`0 0 ${W} ${c.clientHeight}`);sv.innerHTML=P.slice(0,-1).map((_,i)=>`<path d="${seg(i)}" class="${L[i].dataset.done==='1'?'dn':''}"/>`).join('');
  const b=c.querySelector('.boat'),ci=L.findIndex(e=>e.classList.contains('cur'));if(ci<0)b.hidden=true;else{const p=P[ci],bw=b.offsetWidth;b.style.left=Math.max(0,Math.min(W-bw,p[0]-p[2]*.5-bw*.34))+'px';b.style.top=(p[1]-b.offsetHeight*.62)+'px'}}

/* ---------- 單元 ---------- */
function unit(v){const{sid,subj,uid}=v,pub=X.pubOf(sid,subj),un=X.unitsOf(subj,pub).find(u=>u.id===uid),z=X.SM[subj].z;if(!un||!X.isOpen(subj,pub,uid))return subj3(v);const s=X.unitSummary(sid,subj,pub,un),k=X.ukey(subj,pub,uid),passed=!!(X.stuDoc(sid).pass||{})[k];const sosc=subj==='社會'||subj==='自然';
  const st=[],eps=epsOf(uid,subj,pub),g=geoRec(sid);
  if(eps.length){const sn=eps.filter(e=>g[e]&&g[e].n).length;st.push(`<button type="button" class="stp" data-act="${eps.length>1?'u3Eps':'u3Geo'}" data-ep="${eps.length>1?'':eps[0]}" data-u="${esc(uid)}"><span class="u3sa ph"><img src="geo/thumb/${eps.find(e=>!(g[e]&&g[e].n))||eps[0]}.webp" width="480" height="270" alt="">${IC.film}</span><b>看動畫</b><small>${sn>=eps.length?`${eps.length} 部都看過了`:eps.length>1?`${eps.length} 部${sn?`，看過 ${sn} 部`:'，每部一分鐘左右'}`:'一分鐘左右'}</small></button>`)}
  if(s3(subj,un))st.push(`<a class="stp" href="solid.html?s=${/錐|柱/.test(un.name)?'prism':'box'}"><span class="u3sa cube" aria-hidden="true"><svg viewBox="0 0 120 110"><path d="M60 8l44 24v46L60 102 16 78V32z" fill="#7DB6E4"/><path d="M60 54l44-22v46L60 102z" fill="#3D70A3"/><path d="M60 54L16 32v46l44 24z" fill="#5B97CE"/><path d="M60 8l44 24-44 22-44-22z" fill="#A9D2F2"/></svg></span><b>3D 模型</b><small>轉一轉，數一數面、邊、頂點</small></a>`);
  const nt=un.notes||[];if(nt.length)st.push(`<button type="button" class="stp" data-act="u3Notes" data-u="${esc(uid)}"><span class="u3sa"><img class="ca" src="assets/ui/cards-${z}.webp" width="320" height="216" alt=""></span><b>重點卡</b><small>${nt.length} 張，還能遮住考自己</small></button>`);
  const pc=s.tot?s.c.done/s.tot:0;st.push(`<button type="button" class="stp main" data-act="startPractice" data-u="${esc(uid)}"><span class="u3sa dn3"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="48" class="bg"/><circle cx="60" cy="60" r="48" class="fg" stroke-dasharray="${(pc*301.6).toFixed(1)} 302"/></svg><span><b>${s.c.done}</b><i>／${s.tot} 題</i></span></span><b>${s.n?'繼續練習':'開始練習'}</b><small>一次 10 題，沒學會的先出</small></button>`);
  /* 遊戲 */const mg=X.MG[subj+'|'+pub+'|'+uid];let gb='';
  if(mg){const trial=X.isTrialSid(sid),lock=X.mgGateOn()&&!trial&&s.n<X.MG_NEED,r=X.mgRec(sid,X.mgKey(mg[0]));st.push(`<button type="button" class="stp${lock?' lk':''}" data-act="${lock?'u3GameLock':'mgOpen'}" data-u="${esc(uid)}" data-n="${X.MG_NEED-s.n}"><span class="u3sa gm"><img src="assets/games/${mg[0].split('&')[0]}.png" width="128" height="128" alt="">${lock?`<em>${IC.lock}</em>`:''}</span><b>${esc(mg[2])}</b><small>${lock?`再練 ${X.MG_NEED-s.n} 題就能玩`:r&&r.n?`最高 ${r.b||0} 分 ${'★'.repeat(r.s||0)}${'☆'.repeat(3-(r.s||0))}`:esc(mg[3])}</small></button>`)}
  else{const L=X.gamesOf(subj,un).map(gm=>{const n=X.gameItemsLoose(un,gm).length,best=(X.stuDoc(sid).best||{})[k+'|'+gm.k];if(n<3)return '';const ok=passed||gm.free;return `<button type="button" class="gt3${ok?'':' lk'}" ${ok?`data-act="startGame" data-g="${gm.k}"`:'data-act="u3PassLock"'} data-u="${esc(uid)}"><span class="ge">${(X.COVER[gm.k]||{}).h||gm.ic}</span><span class="gx"><b>${esc(gm.n)}</b><small>${ok?best?'★'.repeat(best)+'☆'.repeat(3-best):esc(gm.d):'練習對 9 題就打開'}</small></span>${ok?IC.go:IC.lock}</button>`}).filter(Boolean);
    if(L.length){gb=`<section class="bx3" id="u3Games"><h2>遊戲</h2><div class="gts3">${L.join('')}</div></section>`;st.push(`<button type="button" class="stp" data-act="u3Games"><span class="u3sa em">${((L.length>2?X.gamesOf(subj,un):[]).slice(0,3).map(gm=>`<i>${gm.ic}</i>`).join(''))||'<i>🎮</i>'}</span><b>玩遊戲</b><small>${L.length} 種可以選</small></button>`)}}
  const cs=X.SO_CATS.map(c=>[c,un.items.filter(it=>it.cat===c).length]).filter(x=>x[1]>=3);const lg=[['done','已經學會'],['learn','還在練'],['weak','錯很多'],['new','還沒做']].map(([c,n])=>`<span class="l-${c}"><b>${s.c[c]}</b>${n}</span>`).join('');
  const tl=un.timeline||[];
  return `<div class="u3p u3u z-${z}"><section class="sc3" style="background-image:url(assets/ui/ban-${z}.webp)"><button type="button" class="u3b" data-act="backSubj">${IC.back}${subj}島</button><div class="tt3"><p>${esc(pub)}版 ${subj}${sosc&&un.badge?' '+esc(un.badge):''}</p><h1>${esc(sosc?shortN(un.name):un.name)}</h1></div></section>
  <ol class="stps n${st.length}">${st.map((h,i)=>`<li><i class="u3sn">${i+1}</i>${h}</li>`).join('')}</ol>
  <section class="bx3 pg3"><div class="lg3">${lg}</div>${X.barHTML(s.c,s.tot)}${s.xt?`<p class="xt3">其中加強題學會 ${s.xd}／${s.xt} 題</p>`:''}${sosc&&cs.length>1?`<div class="ct3"><span>只練一類：</span>${cs.map(([c,n])=>`<button type="button" data-act="startPractice" data-u="${esc(uid)}" data-cat="${c}">${c}<small>${n} 題</small></button>`).join('')}</div>`:''}</section>
  ${gb}${subj==='國語'?`<section class="bx3">${X.charBlock(sid,subj,pub,[un])}</section>`:''}
  ${tl.length?`<section class="bx3"><div class="sp3"><h2>時間軸</h2><button type="button" class="lk3" data-act="soPlay">再播一次</button></div><div class="tl play" id="soTL">${tl.map((e,i)=>`<div class="ev" style="animation-delay:${.15+i*.45}s"><span class="dot">${esc(e.ic||'•')}</span><div><b class="y">${esc(e.y)}</b><b>${esc(e.t)}</b></div>${e.d?`<div class="d">${esc(e.d)}</div>`:''}</div>`).join('')}</div></section>`:''}</div>`}
const subj3=v=>subj(v);const s3=(subj,un)=>X.s3dOn()&&subj==='數學'&&/柱|錐|正方體|長方體/.test(un.name);

/* ---------- 重點卡：一次一張、字大，還能把重點遮起來考自己 ---------- */
/* 重點字＝這個單元題目的正確答案裡出現過的詞 */
const KW={};function kwOf(un){if(KW[un.id])return KW[un.id];const T=new Set(),add=t=>{String(t==null?'':t).split(/[（(）)、，；：→／/]|\s+/).forEach(w=>{w=w.replace(/^[「『]|[」』]$/g,'').trim();if(/和/.test(w)&&w.length>7){const q=w.split('和');if(q.every(a=>a.length>=3))q.forEach(a=>T.add(a))}if(w.length>=2&&w.length<=9&&!/^(正確|錯誤|以上|都|不|沒有|可以|只有|所有|因為|因此|例如)/.test(w)&&/[\u4e00-\u9fff]/.test(w))T.add(w)})};
  un.items.forEach(it=>{if(it.opts&&it.a!=null)add(it.opts[it.a]);(it.pairs||[]).forEach(p=>{add(p[0]);add(p[1])});(it.spots||[]).forEach(p=>add(p.a));if(it.type==='multi')(it.ans||[]).forEach(i=>add(it.items[i]))});
  return KW[un.id]=[...T].sort((a,b)=>b.length-a.length)}
function markKw(t,L){let h=esc(t);const used=[];let n=0;for(const w of L){if(n>=4)break;const e=esc(w),i=h.indexOf(e);if(i<0||used.some(([a,b])=>i<b&&i+e.length>a))continue;used.push([i,i+e.length]);n++}
  used.sort((a,b)=>b[0]-a[0]).forEach(([a,b])=>{h=h.slice(0,a)+'<mark>'+h.slice(a,b)+'</mark>'+h.slice(b)});return h}
let N=null;
function notes(un,sid,at){if(N||!un||!(un.notes||[]).length)return;const subj=un.subj||S.view.subj;N={un,sid,subj,pub:X.pubOf(sid,subj),z:X.SM[subj].z,i:0,cat:'',tape:false,el:document.createElement('div')};if(at!=null)N.i=at;N.el.className='nv3 z-'+N.z;N.el.setAttribute('role','dialog');N.el.setAttribute('aria-label','重點卡');document.body.appendChild(N.el);document.documentElement.classList.add('mgon');draw();N.el.addEventListener('click',nclick);N.key=e=>{if(S.geo)return;if(e.key==='ArrowRight')mv(1);else if(e.key==='ArrowLeft')mv(-1);else if(e.key==='Escape')nclose()};document.addEventListener('keydown',N.key);
  let x0=null,y0=0;N.el.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});N.el.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.6)mv(dx<0?1:-1)},{passive:true})}
const nl=()=>N.un.notes.map((n,i)=>({n,i})).filter(x=>!N.cat||x.n.cat===N.cat);
function nclose(){if(!N)return;document.removeEventListener('keydown',N.key);N.el.remove();N=null;if(!S.geo&&!S.mg)document.documentElement.classList.remove('mgon')}
function mv(d){const L=nl(),j=L.findIndex(x=>x.i===N.i)+d;if(j<0||j>=L.length)return;N.i=L[j].i;X.SFX.tap();draw(d)}
function draw(dir){const L=nl(),j=Math.max(0,L.findIndex(x=>x.i===N.i)),n=L[j].n,K=kwOf(N.un),cats=X.SO_CATS.filter(c=>N.un.notes.some(q=>q.cat===c)),ep=epFor(N.un.id,n.t+' '+n.t+' '+(n.pts||[]).join(' '),n.cat,N.subj,N.pub),rhyme=/口訣/.test(n.t);
  N.el.innerHTML=`<header><button type="button" class="nx3" data-n="x" aria-label="關閉">${IC.x}</button><b>重點卡</b>${cats.length>1?`<nav>${['',...cats].map(c=>`<button type="button" data-n="cat" data-c="${c}" class="${N.cat===c?'on':''}">${c||'全部'}</button>`).join('')}</nav>`:'<span class="gr3"></span>'}<button type="button" class="tp3${N.tape?' on':''}" data-n="tape" aria-pressed="${N.tape}">${IC.tape}${N.tape?'打開重點':'遮住重點'}</button></header>
  <main><button type="button" class="ar3" data-n="prev" ${j===0?'disabled':''} aria-label="上一張">${IC.back}</button><article class="nc3${N.tape?' taped':''}${rhyme?' rhy':''} ${dir>0?'fr':dir<0?'fl':''}"><span class="ct">${esc(n.cat)}</span><h2>${esc(n.t)}</h2><ul>${(n.pts||[]).map(t=>{const w=/^⚠️?\s*(易錯|判斷法)?[：:]?/.exec(t);return w&&/⚠/.test(t)?`<li class="wn"><b>${w[1]==='判斷法'?'這樣判斷':'容易錯'}</b><span>${markKw(t.replace(w[0],''),K)}</span></li>`:`<li>${markKw(t,K)}</li>`}).join('')}</ul></article><button type="button" class="ar3" data-n="next" ${j===L.length-1?'disabled':''} aria-label="下一張">${IC.go}</button></main>
  <footer><span class="nd3">${L.map((x,i)=>`<i class="${i===j?'on':''}"></i>`).join('')}</span>${ep?`<button type="button" class="ep3" data-n="ep" data-ep="${ep}"><img src="geo/thumb/${ep}.webp" width="480" height="270" alt=""><span><small>看動畫</small>${esc(EPT[ep])}</span></button>`:''}${j===L.length-1?`<button type="button" class="pr3" data-n="prac">${IC.pen}開始練習</button>`:`<button type="button" class="pr3 gh" data-n="next">下一張${IC.go}</button>`}</footer>`}
function nclick(e){const m=e.target.closest('mark');if(m&&N.tape){m.classList.toggle('open');X.SFX.tap();return}const b=e.target.closest('[data-n]');if(!b||b.disabled)return;const k=b.dataset.n;
  if(k==='x')return nclose();if(k==='prev')return mv(-1);if(k==='next')return mv(1);if(k==='tape'){N.tape=!N.tape;X.SFX.tap();return draw()}if(k==='cat'){N.cat=b.dataset.c;const L=nl();N.i=L[0].i;X.SFX.tap();return draw()}
  if(k==='ep')return geoOpen({ep:b.dataset.ep,sid:N.sid,list:epsOf(N.un.id,N.subj,N.pub),uid:N.un.id,subj:N.subj});if(k==='prac'){const u=N.un.id;nclose();if(S.view.n==='unit')A.startPractice({dataset:{u}})}}

/* ---------- 選哪一支動畫 ---------- */
function epsSheet(uid){const sid=S.view.sid,subj=S.view.subj,g=geoRec(sid),L=epsOf(uid,subj,X.pubOf(sid,subj));const el=document.createElement('div');el.className='ps3';el.setAttribute('role','dialog');el.setAttribute('aria-label','選一部動畫');el.innerHTML=`<div class="pp3"><div class="sp3"><h2>選一部動畫</h2><button type="button" class="nx3" aria-label="關閉">${IC.x}</button></div><div class="pg33">${L.map(e=>`<button type="button" data-e="${e}"><img src="geo/thumb/${e}.webp" width="480" height="270" alt=""><b>${esc(EPT[e])}</b>${g[e]&&g[e].n?`<i>${IC.ok}看過了</i>`:''}</button>`).join('')}</div></div>`;document.body.appendChild(el);const close=()=>el.remove();el.addEventListener('click',e=>{const b=e.target.closest('[data-e]');if(b){close();return geoOpen({ep:b.dataset.e,list:L,uid,prac:1,subj})}if(e.target===el||e.target.closest('.nx3'))close()})}

/* ---------- 練習 ---------- */
const CN='①②③④⑤⑥⑦⑧';
const shortA=t=>String(t).replace(/（[^）]*）/g,'').replace(/：.*$/,'').trim()||String(t);
/* 地圖題：直接在真的臺灣地圖（或東亞地圖）上貼名稱 */
function mapPos(it){const M=window.SO_MAPS||{};if(it.svg===M.TW)return{k:'tw',f:p=>[2+p.x,-1.316+p.y*.71447]};
  if(it.svg===M.EA){const D=Math.PI/180,my=a=>Math.log(Math.tan(Math.PI/4+a*D/2)),t=my(42),h=t-my(-11);return{k:'ea',f:p=>[((95+p.x*.55)-98)/48*100,(t-my(45-p.y*.40714))/h*100]}}return{k:'fg3',f:p=>[p.x,p.y/1.4]}}
function labelView(it,q,locked){const m=mapPos(it),n=it.spots.length;if(!locked&&(q.sel==null||q.sel<0)){const f=[...q.left.keys()].find(i=>q.map[i]==null);if(f!=null)q.sel=f}const all=Object.keys(q.map).length===n;
  const pins=it.spots.map((p,i)=>{const[x,y]=m.f(p),j=q.map[i],has=j!=null,ok=locked&&q.right[j]===p.a,t=locked?p.a:has?q.right[j]:'';const side=m.k==='fg3'?y>84?'t':'b':x<46?'l':'r';return `<button type="button" class="pin3 ${side}${has?' has':''}${!locked&&q.sel===i?' on':''}${locked?ok?' ok':' no':''}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%" ${locked?'disabled':''} data-act="mL" data-i="${i}" aria-label="圖上的 ${CN[i]}"><i>${CN[i]}</i>${t?`<span>${esc(shortA(t))}</span>`:''}</button>`}).join('');
  const chips=q.right.map((t,j)=>{const li=Object.keys(q.map).find(k=>q.map[k]===j);let c='';if(locked){const right=it.spots.findIndex(p=>p.a===t);c=right>=0?li==right?' ok':' rt':li!=null?' no':' off'}return `<button type="button" class="ch3${li!=null?' used':''}${c}" ${locked?'disabled':''} data-act="mR" data-j="${j}">${li!=null?`<i>${CN[li]}</i>`:''}<span>${esc(t)}</span></button>`}).join('');
  return `<div class="qtext">${esc(it.q)}</div><div class="mp3 ${m.k}"><div class="mapb"><div class="mapi">${m.k==='fg3'?it.svg:''}${pins}</div></div><div class="mpr">${locked?'':`<p class="ask">${q.sel!=null?`圖上亮起來的 <b>${CN[q.sel]}</b> 是哪一個？`:'都放好了，再看一次就可以檢查。'}</p>`}<div class="chs">${chips}</div>${locked?'':`<button type="button" class="btn" data-act="check" ${all?'':'disabled'}>檢查</button>`}</div></div>`}
function body(it,q,locked){if(it.type==='label')return labelView(it,q,locked);let h=X.qBody(it,q,locked);
  if(it.type==='order')h=h.replace('<div class="lane col">','<div class="od3"><div class="lane col">').replace(/(<div class="pool col">[\s\S]*?<\/div>)/,'$1</div>');
  if(it.type==='evidence')h=h.replace(/^(<div class="passage">[\s\S]*?<\/div>)([\s\S]*)$/,'<div class="ev3">$1<div class="evr">$2</div></div>');return h}
/* 配對、分類、地圖題：只列出錯的那幾個，才看得懂自己哪裡錯 */
function diff(it,q){const L=[];const row=(a,b,c)=>L.push(`<li><span>${esc(a)}</span><b>${esc(b)}</b><small>你放的是 ${esc(c)}</small></li>`);
  if(it.type==='label')it.spots.forEach((p,i)=>{const a=q.right[q.map[i]];if(a!==p.a)row('圖上的 '+CN[i],p.a,a)});
  else if(it.type==='match')it.pairs.forEach((p,i)=>{const a=q.right[q.map[i]];if(a!==p[1])row(p[0],p[1],a)});
  else if(it.type==='classify')it.items.forEach((x,i)=>{if(q.map[i]!==x[1])row(x[0],it.cats[x[1]],it.cats[q.map[i]])});else return '';
  return L.length?`<ul class="df3">${L.join('')}</ul>`:''}
/* 🧑‍🏫 AI 老師（tutor/）：答錯時可以把這一題帶過去問。老師在 AI 老師後台打開「開放給學生」才出現；老師開「試玩新版本」可以先看 */
const TUT={on:false,p:null,el:null};
function tutInit(){if(TUT.p||!window.ARICE||!ARICE.raw||!ARICE.raw())return;TUT.p=ARICE.raw().doc('tut_cfg/main').get().then(s=>{const d=s.exists?s.data():{};TUT.on=!!(d.api&&d.open&&!d._uid)||!!(window.ARPV&&ARICE.me.role==='teacher')}).catch(()=>{TUT.p=null})}
function tutOpen(){if(TUT.el||S.geo||S.mg)return;const s=S.sess,f=s&&s.fb;if(!f)return;const it=s.items[s.i].it,cl=t=>String(t==null?'':t).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(),op=(it.opts||[]).map(cl).filter(Boolean);
  const q=[cl(it.q||X.qLabel(it)),op.length?'選項：'+op.join('、'):'',(it.steps||[]).map((x,i)=>'第 '+(i+1)+' 步：'+cl(x)).join('\n'),f.right?'正確答案是「'+cl(f.right)+'」':'',f.ans?'我寫的是「'+cl(f.ans)+'」':'','為什麼？'].filter(Boolean).join('\n');
  try{sessionStorage.setItem('ar-ask',JSON.stringify({q}))}catch(e){}
  const el=document.createElement('div');el.className='mgov tutv';el.innerHTML='<iframe title="AI 老師" allow="camera; autoplay" src="../tutor/?embed=1"></iframe>';document.body.appendChild(el);document.documentElement.classList.add('mgon');TUT.el=el;try{X.XBGM.sync('play')}catch(e){}}
function tutClose(){if(!TUT.el)return;TUT.el.remove();TUT.el=null;document.documentElement.classList.remove('mgon');X.render()}
function play(){const s=S.sess;if(!s)return null;tutInit();const w=s.items[s.i],it=w.it,z=X.SM[w.subj].z,locked=s.phase==='fb',a=s.sid?X.avatar(s.sid):{c:'#D6E8FF',e:'🙂'};const fresh=s._in!==s.i;s._in=s.i;
  const tr=s.items.map((_,i)=>{const r=s.res[i];return `<i class="${r?r.ok?'ok':'no':''}${i===s.i?' on':''}">${i===s.i?`<span class="av" style="--av:${a.c}">${a.e}</span>`:''}</i>`}).join('');
  const mode=s.game?s.game.n:s.mode==='review'?'救回錯題':s.mode==='final'?'總複習':s.cat?s.cat+'題練習':'練習';
  const head=`<header class="ph3"><button type="button" class="u3b" data-act="quit">${IC.x}結束</button><div class="tr3${s.items.length>14?' many':''}" role="img" aria-label="第 ${s.i+1} 題，共 ${s.items.length} 題">${tr}</div>${s.lives!=null?`<span class="hp3" aria-label="剩下 ${Math.max(0,s.lives)} 顆愛心">${[0,1,2].map(i=>`<i class="${i<s.lives?'':'off'}">♥</i>`).join('')}</span>`:''}${s.game?`<b class="sc3n">${s.score} 分</b>`:`<b class="sc3n">${s.i+1}／${s.items.length}</b>`}<button type="button" class="u3b mu3 dr3" data-act="u3Scr">${IC.pen}<span>${w.subj==='數學'?'計算紙':'草稿紙'}</span></button><button type="button" class="u3b mu3" data-act="mute" aria-label="音效開關">${X.SFX.label.split(' ')[0]}</button></header>`;
  const tt=`<div class="qm3"><span>${esc(mode)}</span><span class="un">${esc(shortN(w.uname))}</span>${s.combo>=2?`<span class="cb3">連對 ${s.combo} 題</span>`:''}${s.game&&s.game.board?`<span class="sk3">貼紙 ${s.stickers} 張</span>`:''}${s.trial?'<span class="pill p-warn">老師試玩，不記錄</span>':''}</div>`;
  let fb='';if(locked){const f=s.fb,wait=f.ok?0:Math.max(0,Math.ceil((f.until-Date.now())/1000)),gk=s.game&&s.game.k,ep=!s.game&&itEp(w.uid,it,w.subj,w.pub),d=f.ok?'':diff(it,s.qs),last=s.i+1>=s.items.length||(s.lives!=null&&s.lives<=0);const en=/[A-Za-z]/.test((it.tiles||[]).join(''));
    fb=`<section class="fb3 ${f.ok?'ok':'no'}${s._fb!==s.i?' in':''}" aria-live="polite"><div class="fi3"><span class="fk">${f.ok?IC.ok:IC.x}</span><div class="ft3"><h3>${gk==='rec'?f.ok?'唸得很棒！':'再多練幾次':gk==='flip'?f.ok?'過關了！':'配完了，但翻太多次':f.ok?'答對了！':'再想想看'}</h3>${f.ok?'':d||`<p class="an3">正確答案：<b>${esc(f.right)}</b></p>${['mc','listen','write'].includes(it.type)?'':`<p class="yo3">你的答案：${esc(f.ans)}</p>`}`}${f.note?`<p><b>${esc(f.note)}</b></p>`:''}${it.exp?`<p>${esc(it.exp)}</p>`:''}${window.ENP?ENP.fbExtra(it):''}${f.move?`<p class="mv3"><span class="die roll">🎲 ${f.move}</span>前進 ${f.move} 格${f.cell?'，'+esc(f.cell):''}</p>`:''}
    ${it.type==='tiles'&&en?'<button type="button" class="ls3" data-act="saySent">🔊 再聽一次句子</button>':''}${it.type==='spell'?'<button type="button" class="ls3" data-act="sayWord">🔊 再聽一次</button>':''}${TUT.on&&!f.ok&&!s.game?'<button type="button" class="ls3" data-act="u3Tut">🧑‍🏫 看不懂，問 AI 老師</button>':''}${ep&&!f.ok?`<button type="button" class="ep3" data-act="u3Geo" data-ep="${ep}" data-u="${esc(w.uid)}" data-s="${esc(w.subj)}" data-p="${esc(w.pub)}"><img src="geo/thumb/${ep}.webp" width="480" height="270" alt=""><span><small>看動畫就懂</small>${esc(EPT[ep])}</span></button>`:''}</div><button type="button" class="btn nb3" id="nextBtn" data-act="next" ${wait?'disabled':''}>${wait?`先看解析（${wait}）`:last?'看結果':'下一題 →'}</button></div></section>`;s._fb=s.i;if(wait)setTimeout(X.tick,250)}
  return `<div class="u3p pl3 z-${z}">${head}<main class="qc3 t-${it.type}${fresh?' in':''}${locked&&!s.fb.ok?' fx-no':''}">${locked&&s.fb.ok&&s.fb.gain?`<span class="plus">+${s.fb.gain}</span>`:''}${s.game&&s.game.board?board3(s,tt+body(it,s.qs,locked),a):tt+body(it,s.qs,locked)}</main>${fb}</div>`}

/* 大富翁：棋盤圍在題目外面，答對了棋子一格一格跳過去 */
const BI={'🏁':sv('<path d="M6 21V4M6 5h11l-2.500 4L17 13H6" fill="currentColor"/>'),'⭐':IC.star,'🎁':sv('<rect x="4" y="10" width="16" height="10" rx="1.500"/><path d="M3 7.500h18V10H3zM12 7.500V20M12 7.500C9 7.500 7 6.400 7.600 4.700 8.300 3 11.300 4 12 7.500 12.700 4 15.700 3 16.400 4.700 17 6.400 15 7.500 12 7.500z"/>'),'🔁':sv('<path d="M5 11a7 7 0 0 1 12-4.200L20 9.500M20 4.500v5h-5M19 13a7 7 0 0 1-12 4.200L4 14.500M4 19.500v-5h5"/>')},BK={'🏁':'go','⭐':'st','🎁':'gf','🔁':'re'};
const board3=(s,inner,a)=>`<div class="bd3">${X.CELLS.map((c,i)=>{const[r,k]=i<7?[1,i+1]:i<10?[i-5,7]:i<17?[5,17-i]:[21-i,1];return `<span class="bc3 ${BK[c]||'no'}" style="grid-area:${r}/${k}">${BI[c]||'<i></i>'}</span>`}).join('')}<div class="bq3">${inner}</div><span class="tk3" id="tk3" style="--av:${a.c}">${a.e}</span></div>`;
let hopT=0;
function token(){clearTimeout(hopT);const t=document.getElementById('tk3'),s=S.sess;if(!t||!s)return;const C=[...document.querySelectorAll('.bc3')],put=(n,h)=>{const c=C[((n%20)+20)%20];if(!c)return;t.style.transform=`translate(${c.offsetLeft+c.offsetWidth/2}px,${c.offsetTop+c.offsetHeight/2}px)`;C.forEach(x=>x.classList.toggle('me',x===c));if(h){t.classList.remove('hop');void t.offsetWidth;t.classList.add('hop')}};
  const mv=s.phase==='fb'&&s.fb&&s.fb.move;if(!mv||s._hop===s.i){t.classList.add('nt');return put(s.pos)}s._hop=s.i;let n=s.pos-mv;t.classList.add('nt');put(n);void t.offsetWidth;t.classList.remove('nt');const go=()=>{if(!t.isConnected)return;n++;put(n,1);X.SFX.tap();if(n<s.pos)hopT=setTimeout(go,230)};hopT=setTimeout(go,700)}
/* 共用小遊戲的封面 */
const NOE=t=>String(t).replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F\u200D]/gu,'').replace(/\s+/g,' ').trim();
function cover(){const s=S.sess;if(!s||!s.game)return null;const g=s.game,z=X.SM[s.subj].z,c=X.COVER[g.k]||{h:g.ic,t:g.d},best=s.trial?0:((X.stuDoc(s.sid).best||{})[X.ukey(s.subj,s.pub,s.uid)+'|'+g.k]||0);
  const R=g.board?['答對才能擲骰子前進','走到星星和禮物，可以拿貼紙','走到轉圈圈，會遇到以前錯過的題目']:g.k==='rec'?['先聽標準發音','錄下自己唸的','聽聽看，像不像']:g.k==='flip'?['一共 3 關，牌會越來越多','翻太多次會少 1 顆愛心','每一關都達標，就有 3 顆星']:['答錯會少 1 顆愛心，一共 3 顆','連續答對，分數越加越多','答對九成以上，就有 3 顆星'];
  return `<div class="u3p cg3 z-${z}"><header class="ph3"><button type="button" class="u3b" data-act="quit">${IC.back}${s.trial?'回去':'回單元'}</button><span class="gr3"></span><button type="button" class="u3b mu3" data-act="mute" aria-label="音效開關">${X.SFX.label.split(' ')[0]}</button></header>
  <main class="cgc"><div class="cgb" style="background-image:url(assets/ui/ban-${z}.webp)"></div><div class="cge" aria-hidden="true">${c.h}</div><p class="cgu">${esc(shortN(s.items[0].uname))}</p><h1>${esc(g.n)}</h1><p class="cgt">${g.board?'答對一題，就能擲骰子往前走！':esc(NOE(c.t))}</p><ul class="cgr">${R.map(r=>`<li>${r}</li>`).join('')}</ul>
  <div class="cgs"><button type="button" class="btn" data-act="goPlay">開始</button><p>一共 ${s.items.length} ${g.k==='flip'?'關':g.k==='rec'?'個單字':'題'}${s.trial?'，老師試玩不記錄':''}</p>${best?`<p class="cgx" role="img" aria-label="最佳紀錄 ${best} 顆星">最佳紀錄${[0,1,2].map(i=>`<i class="${i<best?'on':''}">${IC.star}</i>`).join('')}</p>`:''}</div></main></div>`}

/* ---------- 結果 ---------- */
function result(){const s=S.sess;if(!s)return null;const ok=s.res.filter(r=>r.ok).length,n=s.res.length,subj=s.subj||s.items[0].subj,z=X.SM[subj].z,wrong=s.res.map((r,i)=>({r,w:s.items[i]})).filter(x=>!x.r.ok),gk=s.game&&s.game.k;
  let msg='';if(s.mode==='practice')msg=s.newPass?'過關了！這一課的遊戲打開了。':n<s.items.length?'練習還沒做完，做完全部題目才知道能不能過關。':ok/n>=.85?'這一課過關，可以去玩遊戲了。':`答對 9 題就過關，還差 ${Math.max(1,Math.ceil(s.items.length*.85)-ok)} 題，再練一次吧！`;
  if(s.mode==='review')msg='同一題答對兩次就學會了，錯的會再排進下一次複習。';if(s.mode==='final')msg=ok/n>=.85?`總複習 ${Math.round(ok/n*100)} 分，準備好考試了！`:`總複習 ${Math.round(ok/n*100)} 分，看完下面的錯題再挑戰一次！`;if(s.game&&s.lives<=0)msg='愛心用完了，看一下錯的題目再挑戰一次！';
  let st=s.stars||0,un=null;if(!s.trial&&s.mode==='practice'&&s.uid){un=X.unitsOf(s.subj,s.pub).find(u=>u.id===s.uid);if(un)st=stageOf(X.unitSummary(s.sid,s.subj,s.pub,un))}const sm=un&&X.unitSummary(s.sid,s.subj,s.pub,un);
  const eps=[...new Set(wrong.map(x=>itEp(x.w.uid,x.w.it,x.w.subj,x.w.pub)).filter(Boolean))].slice(0,3);const h=gk==='rec'?`${ok} 個唸得很像`:gk==='flip'?`${ok} 關達標`:`答對 ${ok} 題`;
  return `<div class="u3p rs3 z-${z}"><section class="rt3"><div class="ri3"><img src="assets/ui/isl-${s.mode==='final'?'final-1':z+'-'+Math.max(0,Math.min(3,st))}.webp" width="340" height="258" alt=""></div><div class="sr3" role="img" aria-label="${s.stars} 顆星">${[0,1,2].map(i=>`<span class="${i<s.stars?'on':''}" style="--d:${.15+i*.22}s">${IC.star}</span>`).join('')}</div>${X.XMAS()&&!(s.game&&s.lives<=0)&&s.stars>=2?'<div class="xm-gift" aria-hidden="true">🎁</div>':''}<h1>${h}<small>共 ${n} ${gk==='rec'?'個':gk==='flip'?'關':'題'}${s.game?`，${s.score} 分`:''}</small></h1><p>${msg}</p>${sm?`<p class="pr33">這座島已經學會 <b>${sm.c.done}</b>／${sm.tot} 題</p>`:''}${s.trial?'<span class="pill p-warn">老師試玩，不記錄成績</span>':''}
  <div class="rb3">${s.trial&&!X.isTrialSid(s.sid)?'<button type="button" class="btn" data-act="backTeacher">回老師後台</button>':`<button type="button" class="btn" data-act="again">再練一次</button><button type="button" class="btn ghost" data-act="afterResult">${X.isTrialSid(s.sid)||s.mode==='review'?'回島上':s.mode==='final'?`回${subj}島`:'回單元'}</button>`}</div></section>
  ${eps.length?`<section class="bx3"><h2>這幾題可以看動畫</h2><div class="pg33">${eps.map(e=>`<button type="button" data-act="u3Geo" data-ep="${e}"><img src="geo/thumb/${e}.webp" width="480" height="270" alt=""><b>${esc(EPT[e])}</b></button>`).join('')}</div></section>`:''}
  ${wrong.length?`<section class="bx3"><h2>這次錯的 ${wrong.length} 題</h2><ol class="wr3">${wrong.map(x=>{const it=x.w.it;return `<li><b>${esc(gk==='rec'?'多練幾次：'+it.word+'（'+it.zh+'）':X.qLabel(it)||X.TYPE_NAME[it.type])}</b>${gk==='rec'?'':`<p class="g">${esc(X.rightText(it))}</p>`}${it.exp?`<p>${esc(it.exp)}</p>`:''}</li>`}).join('')}</ol></section>`:n?'<section class="bx3 pf33"><b>全部答對，沒有錯題！</b></section>':''}</div>`}

/* ---------- 學習檔案 ---------- */
function profile(v){const sid=v.sid,st=X.stuById(sid);if(!st)return null;const d=X.stuDoc(sid),days=Object.keys(d.days||{}).length,total=Object.values(d.days||{}).reduce((a,b)=>a+b,0),a=X.avatar(sid),due=X.dueList(sid).length,ms=X.masteredCount(sid);
  const bl=X.SUBJS.map(subj=>{const ss=X.subjState(sid,subj),z=X.SM[subj].z;if(ss.lock)return `<section class="bx3 sj3 z-${z}"><h2>${subj}</h2><p class="muted">${esc(ss.lock)}</p></section>`;let dn=0,tt=0;const rows=ss.units.map((u,i)=>{const s=X.unitSummary(sid,subj,ss.pub,u);dn+=s.c.done;tt+=s.tot;return `<li class="s-${s.st}"><i>${esc(noOf(u,i))}</i><span>${esc(shortN(u.name))}</span>${X.barHTML(s.c,s.tot)}<b>${s.st==='done'?'學會了':s.st==='new'?'還沒開始':`${s.c.done}／${s.tot}`}</b></li>`}).join('');
    const weak=Object.entries(d.m||{}).filter(([q,r])=>q.startsWith(subj+'|'+ss.pub+'|')&&r.w&&(r.ok||0)<2).sort((x,y)=>y[1].w-x[1].w).slice(0,3).map(([q,r])=>{const f=X.findQ(q);return f?`<li>${esc(X.qLabel(f.it)||X.TYPE_NAME[f.it.type])}<small>錯 ${r.w} 次</small></li>`:''}).join('');
    return `<section class="bx3 sj3 z-${z}"><div class="sp3"><h2>${subj}<small>${esc(ss.pub)}版</small></h2><b class="pc3">${tt?Math.round(dn/tt*100):0}%</b></div><ul class="ur3">${rows}</ul>${weak?`<h3>最常錯的題目</h3><ul class="wk3">${weak}</ul>`:''}${subj==='國語'?`<details class="cd3"><summary>我的生字</summary>${X.charBlock(sid,subj,ss.pub,ss.units,'我的生字')}</details>`:''}</section>`}).join('');
  return `<div class="u3p pf3"><header class="u3h"><button type="button" class="u3b" data-act="backStu">${IC.back}地圖</button><span class="av" style="--av:${a.c}">${a.e}</span><div class="u3t"><h1>${esc(st.name)}</h1><p>學習檔案</p></div></header>
  <div class="nm3"><span><b>${ms}</b>題學會了</span><span><b>${total}</b>題做過</span><span><b>${days}</b>天有練習</span><span class="${due?'w':''}"><b>${due}</b>題要救回來</span></div>
  <p class="lgd3"><span><i class="g"></i>學會了：同一題答對兩次，中間隔 20 分鐘以上</span><span><i class="y"></i>還在練</span><span><i class="r"></i>錯很多</span></p><div class="pfs3">${bl}</div></div>`}

/* ---------- 接到 index.html ---------- */
const VIEWS={subj,unit,cover,play,result,profile};
function init(x){X=x;S=x.S;A=x.A;esc=x.esc;
  Object.assign(A,{u3Tut:()=>{X.SFX.tap();tutOpen()},u3Geo:e=>{const d=e.dataset,j=d.s||(S.view.n==='unit'?S.view.subj:''),pub=d.p||(j&&S.view.sid?X.pubOf(S.view.sid,j):'');X.SFX.tap();geoOpen({ep:d.ep||'',uid:d.u||'',subj:j,list:d.u&&j?epsOf(d.u,j,pub):null,prac:d.u&&S.view.n==='unit'?1:0})},u3Eps:e=>{X.SFX.tap();epsSheet(e.dataset.u)},
    u3Notes:e=>{const{sid,subj}=S.view,un=X.unitsOf(subj,X.pubOf(sid,subj)).find(u=>u.id===e.dataset.u);X.SFX.tap();notes(un,sid)},u3Scr:()=>{const b=document.getElementById('scratchBtn');if(b)b.click()},u3Games:()=>{const g=document.getElementById('u3Games');if(g)g.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'})},
    u3GameLock:e=>X.toast(`先在這個單元練習 ${X.MG_NEED} 題，還差 ${e.dataset.n} 題`),u3PassLock:()=>X.toast('練習 10 題答對 9 題，這個遊戲就會打開')});
  window.addEventListener('message',e=>{const F=S.geo;if(!F||e.origin!==location.origin||!e.data||e.data.geo!==1)return;const f=F.el.querySelector('iframe');if(!f||e.source!==f.contentWindow)return;geoMsg(e.data)});
  window.addEventListener('message',e=>{if(!TUT.el||e.origin!==location.origin||!e.data||e.data.tut!==1||e.source!==TUT.el.firstChild.contentWindow)return;if(e.data.ev==='quit')tutClose()});
  let t=0;window.addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>{chart();token()},120)})}
/* 回傳新版畫面；沒有就回傳 null，index.html 會用舊版 */
function view(v){document.documentElement.classList.toggle('u3',!!VIEWS[v.n]);const f=VIEWS[v.n];if(N&&v.n!=='unit')nclose();const p=document.querySelector('.ps3');if(p&&v.n!=='unit')p.remove();if(!f)return null;if(v.n==='subj'&&X.subjState(v.sid,v.subj).lock)return null;return f(v)}
function after(v){if(v.n==='play'&&S.sess&&S.sess.game&&S.sess.game.board)token();if(v.n==='subj'){chart();const c=document.querySelector('.chart');if(c)c.querySelectorAll('img').forEach(i=>{if(!i.complete)i.addEventListener('load',chart,{once:true})})}}
return{eduOn,init,view,after,geoOpen,geoClose,tGeo,epsOf,itEp,epFor,EPT,EPU,kwOf,profile:v=>profile(v)}
})();
