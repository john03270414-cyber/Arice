/* AI 老師的伺服器。
   - 保管 Claude 金鑰（放在 Cloudflare 的 Secret，學生的瀏覽器永遠拿不到）。
   - 確認身分：驗 Firebase 登入憑證，再用學生自己的憑證去讀 members/{uid}，拿到學生代號；家長不能用。
   - 限制：每人每天幾題、每題最多追問幾次、每月最多花多少錢，全部在這裡擋，改網頁也繞不過去。
   - 紀錄：對話存在 Durable Object（SQLite），只有本人和老師看得到，照片 14 天、文字 90 天後自動刪掉。
   - 送給 Claude 的只有題目和對話，不送學生的名字、代號、學校。 */
import { DurableObject } from 'cloudflare:workers';
import { system, ACT, TEACHERS, HOWS, SUBJ } from './prompt.js';

const DAY = 864e5, TZ = 8 * 36e5, FOLLOW = 8, IMG = 700e3, KEEP_IMG = 14, KEEP = 90;
/* 每百萬 token 的美元價格（輸入、輸出），2026/12 官方價目 */
const PRICE = { 'claude-haiku-5-5': [0.1, 0.5], 'claude-sonnet-5-6': [2, 10], 'claude-opus-5-6': [4, 20] };
const DEF = { open: false, perDay: 10, usd: 5, off: [] };
const day = t => new Date((t || Date.now()) + TZ).toISOString().slice(0, 10);
const cut = (s, n) => String(s == null ? '' : s).slice(0, n);
class Bad extends Error { constructor(code, msg, st) { super(msg); this.code = code; this.st = st || 400; } }

export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin') || '', okO = o === env.ORIGIN || (env.DEV && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o));
    const cors = { 'Access-Control-Allow-Origin': okO ? o : env.ORIGIN, 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (new URL(req.url).pathname === '/') return new Response('AI 老師的伺服器正常運作中。' + (env.ANTHROPIC_API_KEY ? '' : '（還沒放金鑰）'), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    /* 呼叫 Claude 的地方固定在美西：臺灣連線有時會被分到香港機房，那裡不能用 */
    const r = await env.HUB.get(env.HUB.idFromName('main'), { locationHint: 'wnam' }).fetch(req);
    const h = new Headers(r.headers); for (const k in cors) h.set(k, cors[k]);
    return new Response(r.body, { status: r.status, headers: h });
  }
};

export class Hub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.mem = new Map(); this.busy = new Set(); this.keys = null;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS th(id TEXT PRIMARY KEY, sid TEXT, name TEXT, who TEXT, how TEXT, subj TEXT DEFAULT '', q TEXT, pic INTEGER DEFAULT 0, at INTEGER, last INTEGER, d TEXT, n INTEGER DEFAULT 1, again INTEGER DEFAULT 0, ok INTEGER DEFAULT 0, care INTEGER DEFAULT 0, seen INTEGER DEFAULT 0, usd REAL DEFAULT 0);
      CREATE INDEX IF NOT EXISTS th_s ON th(sid, last); CREATE INDEX IF NOT EXISTS th_l ON th(last); CREATE INDEX IF NOT EXISTS th_d ON th(d, sid);
      CREATE TABLE IF NOT EXISTS ms(id INTEGER PRIMARY KEY AUTOINCREMENT, tid TEXT, r TEXT, t TEXT, act TEXT DEFAULT '', at INTEGER); CREATE INDEX IF NOT EXISTS ms_t ON ms(tid);
      CREATE TABLE IF NOT EXISTS im(tid TEXT PRIMARY KEY, mt TEXT, b TEXT, at INTEGER);
      CREATE TABLE IF NOT EXISTS cost(m TEXT PRIMARY KEY, usd REAL, n INTEGER); CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT);`);
  }
  one(q, ...a) { return this.sql.exec(q, ...a).toArray()[0]; }
  all(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  cfg() { const r = this.one("SELECT v FROM kv WHERE k='cfg'"); return { ...DEF, ...(r ? JSON.parse(r.v) : {}) }; }
  month() { return day().slice(0, 7); }
  spent() { const r = this.one('SELECT usd FROM cost WHERE m=?', this.month()); return r ? r.usd : 0; }

  async fetch(req) {
    const J = (d, s) => new Response(JSON.stringify(d), { status: s || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    try {
      const u = new URL(req.url), p = u.pathname, me = await this.who(req), c = this.cfg();
      if (p.startsWith('/t/')) { if (!me.t) throw new Bad('no', '只有老師可以看。', 403); return J(await this.teacher(p.slice(3), req, u)); }
      if (!me.t && !c.open) throw new Bad('closed', 'AI 老師還沒開放，等老師打開就可以問了。', 403);
      if (p === '/me') return J({ left: this.left(me, c), perDay: c.perDay, off: c.off, follow: FOLLOW, list: this.all('SELECT id,who,subj,q,pic,at,ok,n FROM th WHERE sid=? ORDER BY last DESC LIMIT 30', me.sid) });
      if (p === '/thread') return J(this.thread(u.searchParams.get('id'), me));
      if (p === '/ok' && req.method === 'POST') { const b = await req.json(); this.sql.exec('UPDATE th SET ok=1 WHERE id=? AND sid=?', cut(b.id, 40), me.sid); return J({ ok: 1 }); }
      if (p === '/ask' && req.method === 'POST') return await this.ask(req, me, c);
      throw new Bad('404', '沒有這個功能。', 404);
    } catch (e) { if (!(e instanceof Bad)) console.error(e); return J({ err: e.code && e.st ? e.code : 'oops', msg: e.st ? e.message : '伺服器出了點問題，請再試一次。' }, e.st || 500); }
  }
  left(me, c) { return me.t ? c.perDay : Math.max(0, c.perDay - this.one('SELECT count(*) n FROM th WHERE d=? AND sid=?', day(), me.sid).n); }

  /* ---- 身分 ---- */
  async who(req) {
    const tk = (/^Bearer (.+)$/.exec(req.headers.get('Authorization') || '') || [])[1]; if (!tk || tk.length > 4000) throw new Bad('login', '請先登入。', 401);
    const hit = this.mem.get(tk); if (hit && hit.exp > Date.now()) return hit.me;
    const bad = () => new Bad('login', '登入過期了，請重新整理再試一次。', 401); let h, b, sig, data;
    const dec = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0));
    try { const a = tk.split('.'); if (a.length !== 3) throw 0; const js = s => JSON.parse(new TextDecoder().decode(dec(s))); h = js(a[0]); b = js(a[1]); sig = dec(a[2]); data = new TextEncoder().encode(a[0] + '.' + a[1]); } catch { throw bad(); }
    const P = this.env.PROJECT, now = Date.now() / 1000;
    if (h.alg !== 'RS256' || b.aud !== P || b.iss !== 'https://securetoken.google.com/' + P || !b.sub || !(b.exp > now) || !(b.iat < now + 300)) throw bad();
    const jwk = await this.jwk(h.kid); if (!jwk) throw bad();
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig, data)) throw bad();
    let me;
    if (String(b.email || '').toLowerCase() === this.env.TEACHER) me = { t: true, sid: '_t', name: '老師試問' };
    else {
      const r = await fetch(`${this.env.FS_URL || 'https://firestore.googleapis.com'}/v1/projects/${P}/databases/(default)/documents/members/${encodeURIComponent(b.sub)}`, { headers: { Authorization: 'Bearer ' + tk } });
      if (r.status >= 500) throw new Bad('oops', '讀不到帳號資料，請再試一次。', 503);
      const f = r.ok ? (await r.json()).fields || {} : {}, s = k => (f[k] && f[k].stringValue) || '';
      if (!s('sid') || s('role') === 'parent') throw new Bad('no', '這個帳號不能用 AI 老師。', 403);
      me = { t: false, sid: s('sid'), name: s('name') };
    }
    if (this.mem.size > 300) this.mem.clear();
    this.mem.set(tk, { me, exp: Math.min(b.exp * 1000, Date.now() + 6e5) }); return me;
  }
  async jwk(kid) {
    if (!this.keys || this.keys.exp < Date.now() || (!this.keys.m[kid] && this.keys.at < Date.now() - 6e4)) {
      const r = await fetch(this.env.JWK_URL || 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'); if (!r.ok) throw new Bad('oops', '暫時沒辦法確認登入，請再試一次。', 503);
      const m = {}; for (const k of (await r.json()).keys) m[k.kid] = k; this.keys = { m, at: Date.now(), exp: Date.now() + 36e5 };
    } return this.keys.m[kid];
  }

  /* ---- 學生 ---- */
  thread(id, me) {
    const t = this.one('SELECT * FROM th WHERE id=?', cut(id, 40)); if (!t || (!me.t && t.sid !== me.sid)) throw new Bad('404', '找不到這一題。', 404);
    const im = this.one('SELECT mt,b FROM im WHERE tid=?', t.id);
    if (!me.t) { delete t.care; delete t.seen; delete t.usd; }
    return { t, img: im ? `data:${im.mt};base64,${im.b}` : '', ms: this.all('SELECT r,t,act,at FROM ms WHERE tid=? ORDER BY id', t.id) };
  }
  async ask(req, me, c) {
    if (!this.env.ANTHROPIC_API_KEY) throw new Bad('nokey', 'AI 老師還沒接上，請老師先放金鑰。', 503);
    if (+req.headers.get('content-length') > 1.2e6) throw new Bad('big', '照片太大了，請框小一點再試。', 413);
    let b; try { b = await req.json(); } catch { throw new Bad('bad', '資料壞掉了，請再試一次。'); }
    const act = Object.hasOwn(ACT, b.act) ? b.act : '', text = cut(b.text, 1000).trim(), now = Date.now();
    const who = TEACHERS.includes(b.who) && !c.off.includes(b.who) ? b.who : TEACHERS.find(x => !c.off.includes(x)) || 'liu', how = HOWS.includes(b.how) ? b.how : 'both';
    if (this.spent() >= c.usd) throw new Bad('money', 'AI 老師這個月的額度用完了，請先問補習班的老師。', 429);
    if (this.busy.has(me.sid)) throw new Bad('busy', '上一題還在回答，等它說完再問。', 429);
    let id = b.id ? cut(b.id, 40) : '', img = null;
    if (id) {
      const t = this.one('SELECT sid,n FROM th WHERE id=?', id); if (!t || t.sid !== me.sid) throw new Bad('404', '找不到這一題，請重新問一次。', 404);
      if (t.n > FOLLOW) throw new Bad('follow', '這一題已經問很多次了，拿去問補習班的老師，會更快懂喔！', 429);
      if (!act && !text) throw new Bad('empty', '還沒有寫問題。');
    } else {
      if (b.img) { const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(b.img); if (!m || m[2].length > IMG) throw new Bad('img', '這張照片讀不到，請重拍一張。'); img = m; }
      if (!img && !text) throw new Bad('empty', '還沒有放題目。');
      if (!me.t && this.left(me, c) <= 0) throw new Bad('limit', `今天的 ${c.perDay} 題都問完了，明天再來！急的話先問補習班的老師。`, 429);
    }
    this.busy.add(me.sid);
    const isNew = !id; let mid;
    try {
      if (isNew) {
        id = crypto.randomUUID();
        this.sql.exec('INSERT INTO th(id,sid,name,who,how,q,pic,at,last,d) VALUES(?,?,?,?,?,?,?,?,?,?)', id, me.sid, me.name, who, how, text, img ? 1 : 0, now, now, day());
        if (img) this.sql.exec('INSERT INTO im VALUES(?,?,?,?)', id, img[1], img[2], now);
      } else this.sql.exec('UPDATE th SET last=?,n=n+1,who=?,how=?,again=again+?,ok=0 WHERE id=?', now, who, how, act === 'again' ? 1 : 0, id);
      this.sql.exec('INSERT INTO ms(tid,r,t,act,at) VALUES(?,?,?,?,?)', id, 'u', text, act, now); mid = this.one('SELECT last_insert_rowid() i').i;
      const msgs = this.history(id); if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + DAY);
      const up = await this.claude(who, how, msgs);
      return this.stream(up, id, me, isNew, mid, c);
    } catch (e) { this.undo(id, isNew, mid); this.busy.delete(me.sid); throw e; }
  }
  /* 沒回答成功就不算一題 */
  undo(id, isNew, mid) { if (isNew) for (const q of ['DELETE FROM th WHERE id=?', 'DELETE FROM ms WHERE tid=?', 'DELETE FROM im WHERE tid=?']) this.sql.exec(q, id); else { if (mid) this.sql.exec('DELETE FROM ms WHERE id=?', mid); this.sql.exec('UPDATE th SET n=max(1,n-1) WHERE id=?', id); } }
  history(id) {
    const im = this.one('SELECT mt,b FROM im WHERE tid=?', id);
    return this.all('SELECT r,t,act FROM ms WHERE tid=? ORDER BY id', id).map((m, i) => {
      if (m.r === 'a') return { role: 'assistant', content: m.t };
      const s = [m.act ? ACT[m.act] : '', m.t].filter(Boolean).join('\n') || '這一題我不會，請教我。';
      return { role: 'user', content: i === 0 && im ? [{ type: 'image', source: { type: 'base64', media_type: im.mt, data: im.b } }, { type: 'text', text: s }] : s };
    });
  }
  async claude(who, how, messages) {
    const body = JSON.stringify({ model: this.env.MODEL, max_tokens: 6000, stream: true, output_config: { effort: 'medium' }, system: system(who, how), messages });
    for (let k = 0; ; k++) {
      let r; try { r = await fetch((this.env.AI_URL || 'https://api.anthropic.com') + '/v1/messages', { method: 'POST', headers: { 'x-api-key': this.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(9e4) }); } catch { r = null; }
      if (r && r.ok) return r;
      const s = r ? r.status : 0, t = r ? await r.text().catch(() => '') : ''; console.error('claude', s, cut(t, 300));
      if ((!s || s === 429 || s >= 500) && k < 2) { await new Promise(f => setTimeout(f, 1200 * (k + 1))); continue; }
      if (s === 401 || s === 403) throw new Bad('key', 'AI 老師的金鑰不能用，請老師檢查一下。', 503);
      if (/credit|billing/i.test(t)) throw new Bad('money', 'AI 老師的儲值用完了，請老師加值。', 503);
      throw new Bad('ai', s === 429 || s === 529 || !s ? '現在問的人太多了，等一下再按一次。' : '這一題 AI 老師讀不到，請重拍或改用打字。', 503);
    }
  }
  stream(up, id, me, isNew, mid, c) {
    const enc = new TextEncoder(), self = this; let full = '', head = '', opened = false, subj = '', care = 0, inp = 0, out = 0, stop = '', gone = false;
    const { readable, writable } = new TransformStream(), w = writable.getWriter();
    const send = o => gone ? 0 : w.write(enc.encode('data: ' + JSON.stringify(o) + '\n\n')).catch(() => { gone = true; });
    /* 最前面的 [[…]] 是給系統看的標記，拿掉再給學生 */
    const strip = end => { for (;;) { const m = /^\s*\[\[(.{1,12}?)\]\][ \t]*\n?/.exec(head); if (!m) break; if (m[1] === '請老師關心') care = 1; else if (/^科[:：]/.test(m[1])) { const s = m[1].slice(2); if (SUBJ.includes(s)) subj = s; } head = head.slice(m[0].length); }
      return end || !/^\s*(\[(\[[^\]]{0,12}\]?)?)?$/.test(head); };
    const give = (t, end) => { if (opened) { full += t; return t ? send({ x: t }) : 0; } head += t; if (strip(end)) { opened = true; head = head.replace(/^\s+/, ''); full = head; if (head) return send({ x: head }); } };
    const run = async () => {
      let ok = false;
      try {
        await send({ id, left: self.left(me, c) });
        const rd = up.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = '';
        for (;;) {
          const { done, value } = await rd.read(); if (done) break; buf += value; let i;
          while ((i = buf.indexOf('\n')) >= 0) {
            const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!l.startsWith('data:')) continue; const e = JSON.parse(l.slice(5));
            if (e.type === 'message_start') { const g = e.message.usage || {}; inp = (g.input_tokens || 0) + (g.cache_read_input_tokens || 0) + (g.cache_creation_input_tokens || 0); out = g.output_tokens || 0; }
            else if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') await give(e.delta.text);
            else if (e.type === 'message_delta') { if (e.usage) out = e.usage.output_tokens || out; stop = (e.delta && e.delta.stop_reason) || stop; }
            else if (e.type === 'error') throw new Error('stream ' + JSON.stringify(e.error));
          }
        }
        await give('', true); ok = !!full.trim();
        if (!ok && stop === 'refusal') { full = '這個我不能回答。換一題功課問我吧！如果有心事，可以去找補習班的老師或爸媽聊聊。'; ok = true; await send({ x: full }); }
      } catch (e) { console.error(e); }
      const pr = PRICE[self.env.MODEL] || PRICE['claude-opus-5-6'], usd = (inp * pr[0] + out * pr[1]) / 1e6;
      self.sql.exec('INSERT INTO cost VALUES(?,?,1) ON CONFLICT(m) DO UPDATE SET usd=usd+excluded.usd,n=n+1', self.month(), usd);
      if (ok) { self.sql.exec('INSERT INTO ms(tid,r,t,at) VALUES(?,?,?,?)', id, 'a', full, Date.now()); self.sql.exec("UPDATE th SET last=?,usd=usd+?,subj=CASE WHEN subj='' OR subj='其他' THEN ? ELSE subj END,care=max(care,?),seen=CASE WHEN ?=1 THEN 0 ELSE seen END WHERE id=?", Date.now(), usd, subj, care, care, id); await send({ end: 1, subj, left: self.left(me, c), cutoff: stop === 'max_tokens' ? 1 : 0 }); }
      else { self.undo(id, isNew, mid); await send({ err: 'ai', msg: '說到一半斷線了，這次不算，請再按一次。', left: self.left(me, c) }); }
      self.busy.delete(me.sid); w.close().catch(() => { });
    };
    this.ctx.waitUntil(run());
    return new Response(readable, { headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store' } });
  }

  /* ---- 老師後台 ---- */
  async teacher(p, req, u) {
    const L = 'id,sid,name,who,subj,q,pic,at,last,n,again,ok,care,seen,usd';
    if (p === 'home') {
      const m = this.one('SELECT usd,n FROM cost WHERE m=?', this.month()) || { usd: 0, n: 0 };
      return { cfg: this.cfg(), key: !!this.env.ANTHROPIC_API_KEY, model: this.env.MODEL, month: m, today: this.one("SELECT count(*) n, count(DISTINCT sid) k FROM th WHERE d=? AND sid<>'_t'", day()),
        care: this.all(`SELECT ${L} FROM th WHERE care=1 AND seen=0 ORDER BY last DESC LIMIT 20`), live: this.all(`SELECT ${L} FROM th ORDER BY last DESC LIMIT 40`),
        kids: this.all("SELECT sid,max(name) name,sum(d=?) today,sum(at>?) week,count(*) total,sum(again) again,sum(ok) ok,max(last) last FROM th WHERE sid<>'_t' GROUP BY sid ORDER BY last DESC", day(), Date.now() - 7 * DAY),
        subj: this.all("SELECT subj,count(*) n,sum(again) again FROM th WHERE at>? AND sid<>'_t' AND subj<>'' GROUP BY subj ORDER BY n DESC", Date.now() - 7 * DAY) };
    }
    if (p === 'kid') return { list: this.all(`SELECT ${L} FROM th WHERE sid=? ORDER BY last DESC LIMIT 100`, cut(u.searchParams.get('sid'), 40)) };
    if (req.method !== 'POST') throw new Bad('404', '沒有這個功能。', 404);
    const b = await req.json();
    if (p === 'cfg') { const c = this.cfg(); if (typeof b.open === 'boolean') c.open = b.open; if (b.perDay != null) c.perDay = Math.min(100, Math.max(1, Math.round(+b.perDay) || 10)); if (b.usd != null) c.usd = Math.min(100, Math.max(0, +b.usd || 0)); if (Array.isArray(b.off)) c.off = TEACHERS.filter(x => b.off.includes(x)).slice(0, TEACHERS.length - 1); this.sql.exec("INSERT INTO kv VALUES('cfg',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", JSON.stringify(c)); return { cfg: c }; }
    if (p === 'seen') { this.sql.exec('UPDATE th SET seen=1 WHERE id=?', cut(b.id, 40)); return { ok: 1 }; }
    if (p === 'del') { const id = cut(b.id, 40); this.undo(id, true); return { ok: 1 }; }
    throw new Bad('404', '沒有這個功能。', 404);
  }
  async alarm() {
    const n = Date.now(); this.sql.exec('DELETE FROM im WHERE at<?', n - KEEP_IMG * DAY);
    this.sql.exec('DELETE FROM ms WHERE tid IN (SELECT id FROM th WHERE last<?)', n - KEEP * DAY); this.sql.exec('DELETE FROM th WHERE last<?', n - KEEP * DAY);
    if (this.one('SELECT 1 x FROM th LIMIT 1')) await this.ctx.storage.setAlarm(n + DAY);
  }
}
