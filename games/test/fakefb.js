// 測試用：假的 Firebase（compat 版用到的那幾個函式），資料走 mock.cjs，照 firestore.rules 檢查
(function () {
  const subs = {}; let n = 0; window.__fire = (id, v) => { const s = subs[id]; if (s) s(v); };
  const cp = d => d == null ? d : JSON.parse(JSON.stringify(d));
  const snapDoc = (path, d) => ({ exists: !!d, data: () => cp(d), id: path.split('/')[1] });
  const snapQ = q => ({ docs: q.map(x => ({ id: x.id, data: () => cp(x.d) })) });
  const sub = (a, ok) => { const id = 's' + (++n); subs[id] = ok; window.__fs('sub', { id, ...a }).then(ok); return () => { delete subs[id]; window.__fs('unsub', id); }; };
  const docRef = path => ({
    onSnapshot(ok) { return sub({ doc: path }, v => ok(snapDoc(path, v.d))); },
    get() { return window.__fs('get', { doc: path }).then(v => snapDoc(path, v.d)); },
    set(data, o) { return window.__fs('set', { doc: path, data: cp(data), merge: !!(o && o.merge) }).then(r => { if (r && r.err) throw Object.assign(new Error(r.err), { code: r.err }); }); }
  });
  const colRef = (col, w = []) => ({ where(f, op, v) { return colRef(col, w.concat([[f, v]])); }, onSnapshot(ok) { return sub({ col, w }, v => ok(snapQ(v.q))); }, get() { return window.__fs('get', { col, w }).then(v => snapQ(v.q)); } });
  const fs = { settings() { }, doc: docRef, collection: c => colRef(c) };
  let user = window.CAMP_TEST_USER || null;
  const auth = { onAuthStateChanged(cb) { setTimeout(() => cb(user), 0); }, signInWithEmailAndPassword(m, p) { return window.__fs('login', { m, p }).then(ok => { if (!ok) throw Object.assign(new Error('bad'), { code: 'auth/wrong-password' }); user = { email: m }; }); } };
  window.firebase = { initializeApp() { }, firestore: () => fs, auth: () => auth };
})();
