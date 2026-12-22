// 全班比賽 and practice records, over the site's own Firebase. Loaded only where the page declares window.CAMP.
// Room: camp_rooms/{T} — only the teacher writes: {sess, mode:'boat', st:'lobby'|'go'|'end', go, top:[{i,n,s,z}], fog:{pid:{k,by}}, cnt}
// Player: camp_players/{T}_{pid} — {t,sess,name,sc,ok,n,ans,at}; sc = arrows drawn on the boat (×66 = 枝); ans[question] = 1/0, ans.f = fogs sent, ans.z = finished
// Pupils listen to the room only; the teacher's screen adds everything up, so a whole class stays well inside the free quota.
const CAMP = window.CAMP, T = CAMP && CAMP.t;
export const net = { on: !!CAMP, ready: false, teacher: false, room: null, pid: '', players: [], err: '' };
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
export const myName = () => ls.get('camp-name') || '';
export const setName = v => ls.set('camp-name', v);
let fb = null, fs = null, onRoom = () => { }, onPlayers = () => { }, un = null, unS = 0;
const R = () => fs.doc('camp_rooms/' + T), D = (s = '') => fs.doc('camp_players/' + T + '_' + net.pid + s);
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.appendChild(s); });

export async function connect(roomCb, playersCb) {
  if (!CAMP) return; onRoom = roomCb; onPlayers = playersCb;
  net.pid = ls.get('camp-pid') || ''; if (!/^[a-z0-9]{10}$/.test(net.pid)) { net.pid = Array.from({ length: 10 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.random() * 36 | 0]).join(''); ls.set('camp-pid', net.pid); }
  if (CAMP.pid) net.pid = CAMP.pid;
  try {
    const L = CAMP.lib; await script(L + 'firebase-app-compat.js'); await Promise.all([script(L + 'firebase-auth-compat.js'), script(L + 'firebase-firestore-compat.js'), script(L + 'config.js?v=1794384737'), script(L + 'qrcode.js?v=1')]);
    fb = window.firebase; fb.initializeApp(window.ARICE_FIREBASE); if (window.CAMP_TEST) window.CAMP_TEST(fb);
    fs = fb.firestore(); try { fs.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) { }
    await new Promise(ok => { const u = window.CAMP_TEST_USER !== undefined ? (ok(window.CAMP_TEST_USER), null) : fb.auth().onAuthStateChanged(u => { ok(u); }); net.unauth = u; }).then(u => { net.teacher = !!u && (u.email || '').toLowerCase() === String(window.ARICE_TEACHER).toLowerCase() && !CAMP.play; });
    R().onSnapshot(s => { net.room = s.exists ? s.data() : null; net.ready = true; net.err = ''; if (net.teacher) watch(); onRoom(net.room); }, () => { net.err = '連不上網路'; onRoom(null); });
  } catch (e) { net.err = '連不上網路'; onRoom(null); }
}
// the teacher can sign in right here; the browser remembers it
export async function signIn(pw) { await fb.auth().signInWithEmailAndPassword(window.ARICE_TEACHER, pw); net.teacher = true; watch(); onRoom(net.room); }
export const live = () => {
  const r = net.room; return r && r.mode === 'boat' && r.sess && Date.now() - r.sess < 108e5 ? r : null;                 // a room left open is forgotten after three hours
 };
// ———— pupil ————
export const put = (d, solo) => fs ? D(solo ? 's' : '').set({ t: T, name: myName().slice(0, 12) || '沒有名字', at: Date.now(), sc: 0, ok: 0, n: 0, ans: {}, ...d }).then(() => true, () => false) : Promise.resolve(false);
export const mine = () => D().get().then(s => s.exists ? s.data() : null, () => null);
// ———— teacher ————
export const open = () => R().set({ sess: Date.now(), mode: 'boat', st: 'lobby', top: [], fog: {}, cnt: 0, go: 0 });
export const upd = d => R().set(d, { merge: true });
function watch() {
  const r = live(), s = r ? r.sess : 0; if (s === unS) return; unS = s; if (un) un(); un = null; net.players = []; if (!s) return;
  un = fs.collection('camp_players').where('t', '==', T).where('sess', '==', s).onSnapshot(q => { net.players = q.docs.map(d => ({ pid: d.id.slice(T.length + 1), ...d.data() })); onPlayers(net.players); }, () => { });
}
export const practice = day => fs.collection('camp_players').where('t', '==', T).where('sess', '==', day).get().then(q => q.docs.map(d => ({ pid: d.id.slice(T.length + 1), ...d.data() })));
export const today = () => { const d = new Date(Date.now() + 8 * 36e5); return d.getUTCFullYear() * 1e4 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
