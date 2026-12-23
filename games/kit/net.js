// ———— 全班比賽和練習成績（網站自己的 Firebase），頁面宣告 window.CAMP 才會連 ————
// 房間 camp_rooms/{T}：只有老師寫 {sess, mode, st:'lobby'|'go'|'end', go, top:[{i,n,s,z}], hit:{pid:{k,by}}, cnt}
// 玩家 camp_players/{T}_{pid}：{t,sess,name,sc,ok,n,ans,at}；ans[題號]=1/0，ans.f=送出的干擾次數，ans.z=玩完了
// 學生只聽房間，不互相讀資料；老師的畫面統計名次再寫回房間，一班人也在免費額度內
const CAMP = window.CAMP, T = CAMP && CAMP.t;
const net = { on: !!CAMP, ready: false, teacher: false, room: null, pid: '', players: [], err: '' };
const nls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
const myName = () => nls.get('camp-name') || '', setName = v => nls.set('camp-name', v);
let fb = null, fs = null, onRoom = () => { }, onPlayers = () => { }, unP = null, unS = 0;
const RM = () => fs.doc('camp_rooms/' + T), PD = (s = '') => fs.doc('camp_players/' + T + '_' + net.pid + s);
const loadJS = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.appendChild(s); });
async function connect(roomCb, playersCb) {
  if (!CAMP) return; onRoom = roomCb; onPlayers = playersCb;
  net.pid = nls.get('camp-pid') || ''; if (!/^[a-z0-9]{10}$/.test(net.pid)) { net.pid = Array.from({ length: 10 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.random() * 36 | 0]).join(''); nls.set('camp-pid', net.pid); }
  if (CAMP.pid) net.pid = CAMP.pid;
  try {
    const L = CAMP.lib; await loadJS(L + 'firebase-app-compat.js'); await Promise.all([loadJS(L + 'firebase-auth-compat.js'), loadJS(L + 'firebase-firestore-compat.js'), loadJS(L + 'config.js?v=1794384737'), loadJS(L + 'qrcode.js?v=1')]);
    fb = window.firebase; fb.initializeApp(window.ARICE_FIREBASE); if (window.CAMP_TEST) window.CAMP_TEST(fb);
    fs = fb.firestore(); try { fs.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) { }
    await new Promise(ok => { if (window.CAMP_TEST_USER !== undefined) return ok(window.CAMP_TEST_USER); fb.auth().onAuthStateChanged(u => ok(u)); }).then(u => { net.teacher = !!u && (u.email || '').toLowerCase() === String(window.ARICE_TEACHER).toLowerCase() && !CAMP.play; });
    RM().onSnapshot(s => { net.room = s.exists ? s.data() : null; net.ready = true; net.err = ''; if (net.teacher) watchP(); onRoom(net.room); }, () => { net.err = '連不上網路'; onRoom(null); });
  } catch (e) { net.err = '連不上網路'; onRoom(null); }
}
async function signIn(pw) { await fb.auth().signInWithEmailAndPassword(window.ARICE_TEACHER, pw); net.teacher = true; watchP(); onRoom(net.room); }
const live = () => { const r = net.room; return r && r.mode === CFG.mode && r.sess && Date.now() - r.sess < 108e5 ? r : null; };   // 三小時沒關的房間就當作沒有
const putP = (d, solo) => fs ? PD(solo ? 's' : '').set({ t: T, name: myName().slice(0, 12) || '沒有名字', at: Date.now(), sc: 0, ok: 0, n: 0, ans: {}, ...d }).then(() => true, () => false) : Promise.resolve(false);
const mineP = () => PD().get().then(s => s.exists ? s.data() : null, () => null);
const openRoom = () => RM().set({ sess: Date.now(), mode: CFG.mode, st: 'lobby', top: [], hit: {}, cnt: 0, go: 0 });
const updRoom = d => RM().set(d, { merge: true });
function watchP() {
  const r = live(), s = r ? r.sess : 0; if (s === unS) return; unS = s; if (unP) unP(); unP = null; net.players = []; if (!s) return;
  unP = fs.collection('camp_players').where('t', '==', T).where('sess', '==', s).onSnapshot(q => { net.players = q.docs.map(d => ({ pid: d.id.slice(T.length + 1), ...d.data() })); onPlayers(net.players); }, () => { });
}
const practice = day => fs.collection('camp_players').where('t', '==', T).where('sess', '==', day).get().then(q => q.docs.map(d => ({ pid: d.id.slice(T.length + 1), ...d.data() })));
const today = () => { const d = new Date(Date.now() + 8 * 36e5); return d.getUTCFullYear() * 1e4 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
