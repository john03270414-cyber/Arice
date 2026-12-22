// A stand-in for Firestore shared by several browser pages; every write goes through the same limits as firestore.rules
const store=new Map(),subs=[];let writes=0,reads=0,denied=[];
const isInt=v=>Number.isInteger(v);
function campPlayer(id,d){const g=(k,x)=>k in d?d[k]:x;return /^[a-z0-9]{1,12}_[a-z0-9]{6,16}$/.test(id)&&d.t===id.split('_')[0]&&Object.keys(d).every(k=>['t','sess','name','sc','ok','n','ans','at'].includes(k))&&isInt(d.sess)&&isInt(d.at)&&typeof d.name==='string'&&d.name.length>=1&&d.name.length<=12&&isInt(g('sc',0))&&g('sc',0)>=0&&g('sc',0)<=50000&&isInt(g('ok',0))&&g('ok',0)>=0&&isInt(g('n',0))&&g('n',0)>=g('ok',0)&&g('n',0)<=3000&&typeof g('ans',{})==='object'&&Object.keys(g('ans',{})).length<=30}
const merge=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k])?merge(o[k],b[k]):b[k];return o};
const match=(s,path,d)=>s.doc?s.doc===path:path.startsWith(s.col+'/')&&s.w.every(([f,v])=>d&&d[f]===v);
const view=s=>s.doc?{d:store.get(s.doc)||null}:{q:[...store].filter(([p,d])=>match(s,p,d)).map(([p,d])=>({id:p.split('/')[1],d}))};
const push=s=>{reads+=s.doc?1:1;s.page.evaluate(([id,v])=>window.__fire(id,v),[s.id,view(s)]).catch(()=>{})};
exports.stats=()=>({writes,reads,denied});exports.store=store;
exports.attach=async(ctx,{teacher})=>{await ctx.exposeBinding('__fs',async({page},op,a)=>{
  if(op==='login'){if(a.m==='john03270414@gmail.com'&&a.p==='right-pass'){teacher=true;return true}return false}
  if(op==='sub'){const s={...a,page};subs.push(s);reads+=a.doc?1:view(s).q.length;return view(s)}
  if(op==='unsub'){const i=subs.findIndex(s=>s.page===page&&s.id===a);if(i>=0)subs.splice(i,1);return}
  if(op==='get'){reads+=1;return view(a)}
  if(op==='set'){writes++;const cur=store.get(a.doc),next=a.merge&&cur?merge(cur,a.data):a.data,[col,id]=a.doc.split('/');
    const ok=col==='camp_rooms'?teacher:col==='camp_players'?campPlayer(id,next):false;if(!ok){denied.push([a.doc,JSON.stringify(a.data).slice(0,200)]);return{err:'permission-denied'}}
    store.set(a.doc,JSON.parse(JSON.stringify(next)));for(const s of subs)if(match(s,a.doc,next)||(!s.doc&&cur&&match(s,a.doc,cur)))push(s);return{}}});
 await ctx.addInitScript(u=>{window.CAMP_TEST_USER=u?{email:'john03270414@gmail.com'}:null},teacher)};
